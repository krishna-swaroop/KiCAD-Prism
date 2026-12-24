"""The MCP tool registry (ADR scripting-and-mcp §3.7).

A tool is declared once, beside the route it reads: its name, the JSON Schema
an MCP client sees, the typed ``/api/v1`` route it calls, and how its arguments
become that route's path and query. The registry is deliberately plain module
API — the supply tools register into the same list later — and ``tools()``
returns every read, then every write, then the ops tools, each group in
registration order, so ``tools/list`` is deterministic whichever module was
imported first. A tool's ``group`` is derived from its action and annotations,
and its optional ``present`` hook shapes results (bound with ``presenter``).

``tools/list`` advertises no ``outputSchema``: results are compact text, and the
route's ``200`` schema (most of the list's bytes) cost every client
tokens on every session. ``structuredContent`` is still returned; the MCP spec
makes ``outputSchema`` optional beside it. A tool's ``output_schema`` field is
kept as documentation of its result and is not listed.
"""

from __future__ import annotations

from dataclasses import dataclass, replace
from typing import Any, Awaitable, Callable, Protocol

class RouteRequest(Protocol):
    """How a multi-step tool calls one ``/api/v1`` route as its caller.

    ``(app, method, path, query, authorization, json_body)`` answers
    ``(status, body bytes)``. ``if_match`` is a guarded write's ETag. Bodies are
    JSON only: a file travels through an upload slot (ADR §12, D30).
    """

    def __call__(
        self,
        app: Any,
        method: str,
        path: str,
        query: str,
        authorization: str,
        body: dict[str, Any] | None,
        *,
        if_match: str | None = None,
    ) -> Awaitable[tuple[int, bytes]]: ...

#: Shapes one finished result: ``(arguments, result) -> result``. It sees error
#: results too, and returns the result (usually the same object) unchanged when
#: there is nothing to add.
Presenter = Callable[[dict[str, Any], dict[str, Any]], dict[str, Any]]

#: ``tools/list`` order: every read, then every write, then the ops tools
#: (ADR §10, §11). Within a group, tools keep their registration order.
GROUP_ORDER = ("read", "write", "ops")

#: A read tool says so rather than leaving a client to infer it.
READ_ONLY_ANNOTATIONS: dict[str, bool] = {
    "readOnlyHint": True,
    "idempotentHint": True,
    "openWorldHint": False,
}

#: Policy actions of the ops tools (ADR §11, D20).
OPS_ACTIONS = frozenset({"ops_read", "ops_act"})


#: Catalog tools only System Builder needs: how two connectors mate.
SYSTEMS_CATALOG = frozenset(
    {"list_catalog_mates", "set_catalog_pair", "list_catalog_footprint_datums", "set_catalog_footprint_datums",
     "get_catalog_device", "create_catalog_device", "write_catalog_device"}
)


def ops_enabled() -> bool:
    from app.core.config import settings  # registry stays import-light

    return bool(settings.PRISM_MCP_OPS_ENABLED)


#: The argument every write tool accepts (D13). Invoke sends it as the route's
#: ``Idempotency-Key`` header, so a client that retries a write with the same
#: key gets the first answer back instead of a second comment.
IDEMPOTENCY_KEY = "idempotencyKey"
IDEMPOTENCY_KEY_SCHEMA: dict[str, Any] = {
    "type": "string",
    "minLength": 1,
    "maxLength": 255,
    "description": "Reuse when retrying; the write happens once.",
}


def write_annotations(*, destructive: bool = False, idempotent: bool = False) -> dict[str, bool]:
    """Annotations for a tool that changes Prism (ADR §10, D13)."""

    return {
        "readOnlyHint": False,
        "destructiveHint": destructive,
        "idempotentHint": idempotent,
        "openWorldHint": False,
    }


@dataclass(frozen=True)
class Tool:
    """One task-level read or write, and the route that answers it."""

    name: str
    title: str
    description: str
    input_schema: dict[str, Any]
    #: ``(method, path template)`` under ``/api/v1``, template parameters
    #: filled from the ``path_params`` ``args`` returns.
    route: tuple[str, str]
    #: ``arguments -> (path_params, query)``, or the same plus a JSON ``body``;
    #: ``None`` values are dropped. A body is sent only for a ``post`` route.
    args: Callable[
        [dict[str, Any]],
        tuple[dict[str, Any], dict[str, Any]]
        | tuple[dict[str, Any], dict[str, Any], dict[str, Any]],
    ]
    annotations: dict[str, bool]
    output_schema: dict[str, Any] | None = None
    #: A tool that needs more than one route (start then poll, then fetch
    #: bytes) handles itself and returns the whole ``CallToolResult``.
    execute: Callable[[Any, dict[str, Any], str, RouteRequest], Awaitable[dict[str, Any]]] | None = None
    #: The policy action a write needs (``comment``, ``design``,
    #: ``catalog_write``). Set only on write tools: ``/mcp`` checks it before the
    #: route runs, so a client missing the scope is asked for it (D14).
    action: str | None = None
    #: Result shaping after invocation (filters, citation links); see ``presenter``.
    present: Presenter | None = None
    #: A compact tool answers with one text block: its ``present`` hook drops
    #: ``structuredContent`` and ``tools/list`` advertises no ``outputSchema``.
    #: Opt-in per tool (the MCP token-diet conventions); the default is unchanged.
    compact: bool = False

    @property
    def group(self) -> str:
        """``read``, ``write`` or ``ops``, from what the tool already declares."""
        if self.ops:
            return "ops"
        return "write" if self.write else "read"

    @property
    def write(self) -> bool:
        # An ops read declares its action (for the scope check) but changes nothing.
        return self.action is not None and not self.annotations.get("readOnlyHint", False)

    @property
    def ops(self) -> bool:
        """An ops diagnostic or action (ADR §11), listed only while ops is on."""
        return self.action in OPS_ACTIONS

    @property
    def supply(self) -> bool:
        """A Supply read or write, listed only while Supply is on (``PRISM_SUPPLY_ENABLED``)."""
        return self.route[1].startswith("/api/v1/supply/")

    @property
    def systems(self) -> bool:
        """A System Builder tool, listed only while it is on (``PRISM_SYSTEMS_ENABLED``)."""
        return self.route[1].startswith("/api/v1/systems") or self.name in SYSTEMS_CATALOG

    def advertised_input_schema(self) -> dict[str, Any]:
        """``input_schema`` as ``tools/list`` shows it: plus ``idempotencyKey`` on a write tool, minus noise."""

        schema = self.input_schema
        if self.write:
            schema = dict(schema)
            schema["properties"] = {
                **(schema.get("properties") or {}),
                IDEMPOTENCY_KEY: IDEMPOTENCY_KEY_SCHEMA,
            }
        return strip_schema_noise(schema)


def strip_schema_noise(schema: Any) -> Any:
    """``schema`` without what costs a client tokens and tells it nothing.

    A ``title`` repeats the property name (``tools/list`` has the tool's name and
    description), and an empty ``required`` list says nothing. Enums, constraints,
    defaults and real descriptions stay. The schema the arguments are validated
    against is not this one: it keeps everything.
    """

    if isinstance(schema, list):
        return [strip_schema_noise(item) for item in schema]
    if not isinstance(schema, dict):
        return schema
    return {
        key: strip_schema_noise(value) if key not in {"properties", "enum", "const", "default", "examples"} else _strip_names(key, value)
        for key, value in schema.items()
        if key != "title" and not (key == "required" and value == [])
    }


def _strip_names(key: str, value: Any) -> Any:
    """A ``properties`` map keeps every name (one may be called ``title``) and cleans each schema; other keys are data."""

    if key == "properties" and isinstance(value, dict):
        return {name: strip_schema_noise(child) for name, child in value.items()}
    return value


_TOOLS: list[Tool] = []


def register(tool: Tool) -> Tool:
    """Add ``tool`` to the registry. Duplicate names are a programming error."""

    if any(existing.name == tool.name for existing in _TOOLS):
        raise ValueError(f"a tool named {tool.name!r} is already registered")
    _TOOLS.append(tool)
    return tool


def presenter(name: str) -> Callable[[Presenter], Presenter]:
    """Attach the decorated function as the registered tool ``name``'s ``present`` hook.

    A module registers its tools first and defines their result shaping after,
    so the hook is bound by name rather than passed to ``Tool(...)``.
    """

    def bind(function: Presenter) -> Presenter:
        for index, tool in enumerate(_TOOLS):
            if tool.name == name:
                if tool.present is not None:
                    raise ValueError(f"tool {name!r} already has a presenter")
                _TOOLS[index] = replace(tool, present=function)
                return function
        raise ValueError(f"no tool named {name!r} is registered")

    return bind


def _chain(prior: Presenter, shape: Presenter) -> Presenter:
    """``shape`` applied to what ``prior`` returned."""

    def chained(arguments: dict[str, Any], result: dict[str, Any]) -> dict[str, Any]:
        return shape(arguments, prior(arguments, result))

    return chained


def compact(name: str, shape: Presenter) -> None:
    """Make the registered tool ``name`` compact: ``shape`` runs after any presenter it already has.

    ``shape`` turns the route's result (still with ``structuredContent``) into the
    one-text-block result (``services.mcp.compact``); the tool is marked ``compact`` so
    ``/mcp`` keeps the structured result for its audit and refusals read ``error: <code> <detail>``.
    """

    for index, tool in enumerate(_TOOLS):
        if tool.name == name:
            prior = tool.present
            chained: Presenter = shape if prior is None else _chain(prior, shape)
            _TOOLS[index] = replace(tool, present=chained, compact=True)
            return
    raise ValueError(f"no tool named {name!r} is registered")


def present(tool: Tool, arguments: dict[str, Any], result: dict[str, Any]) -> dict[str, Any]:
    """``result`` shaped by ``tool``'s hook, or unchanged when it has none."""

    return tool.present(arguments, result) if tool.present is not None else result


def tools() -> tuple[Tool, ...]:
    """Every available tool, grouped by ``GROUP_ORDER`` (ops, Supply and System Builder tools
    only while each is on).

    The sort is stable, so within a group the order is the registration order.
    """

    from app.core.policy import supply_enabled, systems_enabled

    enabled, supply, systems = ops_enabled(), supply_enabled(), systems_enabled()
    listed = [
        tool for tool in _TOOLS
        if (enabled or not tool.ops) and (supply or not tool.supply) and (systems or not tool.systems)
    ]
    return tuple(sorted(listed, key=lambda tool: GROUP_ORDER.index(tool.group)))


def tool_named(name: str) -> Tool | None:
    for tool in tools():
        if tool.name == name:
            return tool
    return None


def tool_definition(tool: Tool) -> dict[str, Any]:
    """The MCP ``tools/list`` entry for ``tool``: no ``outputSchema`` (see the module doc)."""

    return {
        "name": tool.name,
        "description": tool.description,
        "inputSchema": tool.advertised_input_schema(),
        "annotations": dict(tool.annotations),
    }


def tool_definitions() -> list[dict[str, Any]]:
    return [tool_definition(tool) for tool in tools()]


__all__ = [
    "GROUP_ORDER",
    "IDEMPOTENCY_KEY",
    "Presenter",
    "compact",
    "READ_ONLY_ANNOTATIONS",
    "Tool",
    "present",
    "presenter",
    "register",
    "tool_definition",
    "tool_definitions",
    "tool_named",
    "tools",
    "write_annotations",
]
