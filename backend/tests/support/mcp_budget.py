"""The MCP token-budget harness: what each tool's result costs an agent.

``tests/test_mcp_token_budget.py`` drives every registered tool through the real
``/mcp`` endpoint (bearer authentication, governance, the typed-route call, the
tool's presenter, the audit row) and measures what comes back. Design reads run
on the committed golden boards (the real routes read their semantic indexes);
every other tool's route is answered by ``RouteFake`` with a body generated from
the route's own OpenAPI response schema, so a fixture cannot drift from the API's
shape. ``BodyFaker`` fills every key the way the route does, and empties a share of the
values (``fill``) the way real records do; the worst case fills them all and
lists many items.

Result bytes are the JSON-RPC ``result`` as sent, less base64 image data (an
image costs its own tokens and is reported apart). Tokens are bytes / 4: no
tokenizer is a dependency of the backend.
"""

from __future__ import annotations

import contextlib
import hashlib
import json
import math
import re
import struct
import zlib
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any, Callable, Iterator
from unittest import mock

BUDGET_FILE = Path(__file__).resolve().parents[1] / "mcp_token_budgets.json"
#: A budget is the measured worst case plus this much; a tool added or grown later raises it on purpose.
HEADROOM = 1.05
#: A budget more than this far above the worst case is stale: lower it (the table is refreshed with ``MCP_BUDGET_WRITE=1``).
STALE_RATIO = 0.5


def tokens(byte_count: int) -> int:
    return math.ceil(byte_count / 4)


def round_budget(measured: int) -> int:
    """The measured worst case plus headroom, rounded up to 50 bytes."""

    return int(math.ceil(measured * HEADROOM / 50.0) * 50)


# ------------------------------------------------------------------ measuring


@dataclass
class Measure:
    """One tool call's result, sized."""

    bytes: int
    text_bytes: int
    structured_bytes: int
    image_bytes: int
    is_error: bool
    text: str

    @property
    def tokens(self) -> int:
        return tokens(self.bytes)


def _dump(value: Any) -> bytes:
    return json.dumps(value, ensure_ascii=False, separators=(",", ":")).encode("utf-8")


def measure(result: dict[str, Any]) -> Measure:
    """Size a JSON-RPC ``result`` (a ``CallToolResult``), image data apart."""

    content = result.get("content") or []
    images = sum(len(item.get("data") or "") for item in content if item.get("type") == "image")
    text = "".join(item.get("text", "") for item in content if item.get("type") == "text")
    stripped = {**result, "content": [
        {**item, "data": ""} if item.get("type") == "image" else item for item in content
    ]}
    structured = result.get("structuredContent")
    return Measure(
        bytes=len(_dump(stripped)),
        text_bytes=len(text.encode("utf-8")),
        structured_bytes=len(_dump(structured)) if structured is not None else 0,
        image_bytes=images,
        is_error=bool(result.get("isError")),
        text=text,
    )


# --------------------------------------------------------------------- bodies

_WORDS = (
    "clearance", "courtyard", "decoupling", "regulator", "footprint", "thermal", "supply", "review",
    "placement", "annotation", "connector", "differential", "impedance", "ground", "stackup", "silkscreen",
)
_SENTENCE = "Check the {a} near the {b} before the {c} is released to fabrication."
#: ``status`` values, most finished first: a job or render the tool waits on is done.
_STATUS = ("completed", "succeeded", "ready", "ok", "active", "approved", "open")


def _h(*parts: Any) -> int:
    return int.from_bytes(hashlib.sha256("|".join(str(part) for part in parts).encode()).digest()[:8], "big")


def _hex(seed: str, length: int) -> str:
    return (hashlib.sha256(seed.encode()).hexdigest() * 2)[:length]


def _uuid(seed: str) -> str:
    digest = _hex(seed, 32)
    return f"{digest[:8]}-{digest[8:12]}-4{digest[13:16]}-a{digest[17:20]}-{digest[20:32]}"


class BodyFaker:
    """A JSON body shaped by an OpenAPI schema, deterministic for one ``(seed, fill, list_size)``."""

    def __init__(
        self,
        schemas: dict[str, Any],
        *,
        fill: float,
        list_size: int,
        seed: str = "",
        sizes: dict[str, int] | None = None,
    ) -> None:
        self.schemas = schemas
        self.fill = fill
        self.list_size = list_size
        self.seed = seed
        #: Items per array, by the key it sits under (``{"comments": 10, "replies": 2}``); the rest use ``list_size``.
        self.sizes = sizes or {}

    def body(self, schema: dict[str, Any]) -> Any:
        return self._value(schema, "", "$", 0, required=True)

    def _filled(self, path: str) -> bool:
        return self.fill >= 1.0 or _h(self.seed, path) % 1000 < self.fill * 1000

    def _resolve(self, schema: dict[str, Any]) -> dict[str, Any]:
        while "$ref" in schema:
            schema = self.schemas[schema["$ref"].rsplit("/", 1)[-1]]
        return schema

    def _value(self, schema: dict[str, Any], key: str, path: str, depth: int, *, required: bool) -> Any:
        schema = self._resolve(schema)
        nullable = False
        for branch in ("anyOf", "oneOf"):
            if branch in schema:
                options = [self._resolve(option) for option in schema[branch]]
                nullable = any(option.get("type") == "null" for option in options)
                live = [option for option in options if option.get("type") != "null"]
                schema = live[0] if live else {}
                break
        if "allOf" in schema:
            merged: dict[str, Any] = {}
            for part in schema["allOf"]:
                part = self._resolve(part)
                merged.setdefault("properties", {}).update(part.get("properties", {}))
            schema = {**schema, "type": "object", **merged}
        kind = schema.get("type")
        if isinstance(kind, list):
            nullable = nullable or "null" in kind
            kind = next((item for item in kind if item != "null"), None)
        if depth > 6:
            return None if nullable else self._empty(kind)
        if key == "status":
            required = True  # a job or render a tool waits on is always finished
        if not required and not self._filled(path):
            return None if nullable else self._empty(kind)
        if "enum" in schema:
            options = list(schema["enum"])
            return next((item for item in _STATUS if item in options), options[0]) if key.endswith("status") else options[0]
        if kind == "object" or "properties" in schema:
            properties = schema.get("properties") or {}
            if not properties and isinstance(schema.get("additionalProperties"), dict):
                extra = schema["additionalProperties"]
                return {
                    f"{key or 'k'}{index}": self._value(extra, key, f"{path}.{index}", depth + 1, required=True)
                    for index in range(min(3, self.list_size))
                }
            required_keys = set(schema.get("required") or [])
            return {
                name: self._value(child, name, f"{path}.{name}", depth + 1, required=name in required_keys)
                for name, child in properties.items()
            }
        if kind == "array":
            item = schema.get("items") or {}
            count = self.sizes.get(key, self.list_size)
            return [self._value(item, key, f"{path}[{index}]", depth + 1, required=True) for index in range(count)]
        return self._scalar(kind, schema, key, path)

    @staticmethod
    def _empty(kind: Any) -> Any:
        return {"string": "", "array": [], "object": {}, "integer": 0, "number": 0, "boolean": False}.get(kind)

    def _scalar(self, kind: Any, schema: dict[str, Any], key: str, path: str) -> Any:
        seed = f"{self.seed}{path}"
        lowered = key.lower()
        if kind == "integer":
            return 1 + _h(seed) % 40
        if kind == "number":
            return round(1 + (_h(seed) % 4000) / 100, 2)
        if kind == "boolean":
            return True  # an empty flag is the ``fill`` share's, so a filled one is set
        if schema.get("format") == "date-time" or re.search(r"(_at|at|timestamp|date)$", lowered):
            return "2026-12-21T10:15:30.123456+00:00"
        if lowered.endswith(("sha", "hash", "digest")) or "sha256" in lowered:
            return _hex(seed, 64)
        if lowered == "status":
            return "completed"
        if lowered in {"commit", "base", "head", "basecommit", "comparecommit", "commit_sha"}:
            return _hex(seed, 40)
        if lowered.endswith(("id", "uid", "key")) or lowered == "slug":
            return _uuid(seed)
        if "url" in lowered or "uri" in lowered or "link" in lowered:
            return f"https://prism.example.test/p/{_hex(seed, 12)}/files/{_hex(seed, 8)}"
        if "email" in lowered:
            return f"person{_h(seed) % 90}@example.test"
        if lowered in {"description", "summary", "message", "content", "detail", "note", "reason", "error", "title", "label"}:
            a, b, c = (_WORDS[(_h(seed, n)) % len(_WORDS)] for n in range(3))
            return _SENTENCE.format(a=a, b=b, c=c)
        return f"{_WORDS[_h(seed) % len(_WORDS)]}-{_hex(seed, 6)}"


# ----------------------------------------------------------------- the routes


@dataclass(frozen=True)
class RouteAnswer:
    """What a faked route answers: a status and a JSON body (or raw bytes)."""

    status: int = 200
    body: Any = None
    raw: bytes | None = None


#: ``(method, OpenAPI path template) -> body``, a ``RouteAnswer``, or a callable
#: ``(faker, request) -> body | RouteAnswer`` for a route whose answer depends on the call.
Overrides = dict[tuple[str, str], Any]

def _png() -> bytes:
    """A 1x1 PNG, built rather than spelled as a hex literal."""

    def chunk(kind: bytes, data: bytes) -> bytes:
        body = kind + data
        return struct.pack(">I", len(data)) + body + struct.pack(">I", zlib.crc32(body))

    header = struct.pack(">IIBBBBB", 1, 1, 8, 6, 0, 0, 0)
    return b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", header) + chunk(b"IDAT", zlib.compress(b"\x00\xff\xff\xff\xff")) + chunk(b"IEND", b"")


_PNG = _png()


@dataclass
class FakeRequest:
    method: str
    path: str
    template: str
    query: str
    body: Any
    params: dict[str, str]
    fake: "RouteFake"


class RouteFake:
    """Stand-in for ``invoke._call_route``: answers a route from its OpenAPI response schema."""

    def __init__(self, oas: dict[str, Any], faker: BodyFaker, overrides: Overrides | None = None) -> None:
        self.oas = oas
        self.faker = faker
        self.overrides = overrides or {}
        self.calls: list[tuple[str, str]] = []
        self._routes = sorted(
            (
                (re.compile("^" + re.sub(r"\\\{[^}]+\\\}", r"([^/]+)", re.escape(path)) + "$"), path, re.findall(r"\{([^}]+)\}", path))
                for path in oas["paths"]
            ),
            key=lambda item: (len(item[2]), -len(item[1]), item[1]),
        )

    def match(self, path: str) -> tuple[str, dict[str, str]] | None:
        from urllib.parse import unquote

        for pattern, template, names in self._routes:
            found = pattern.match(path)
            if found:
                return template, dict(zip(names, (unquote(value) for value in found.groups())))
        return None

    def answer(self, method: str, path: str, query: str, body: Any) -> tuple[int, bytes]:
        self.calls.append((method.upper(), path))
        if path.endswith(".png"):
            return 200, _PNG
        matched = self.match(path)
        if matched is None:
            raise AssertionError(f"no OpenAPI route for {method.upper()} {path}")
        template, params = matched
        request = FakeRequest(method.upper(), path, template, query, body, params, self)
        override = self.overrides.get((method.upper(), template))
        if override is None:
            override = self._generated(method, template)
        if callable(override):
            override = override(self.faker, request)
        if isinstance(override, RouteAnswer):
            if override.raw is not None:
                return override.status, override.raw
            return override.status, _dump(override.body) if override.body is not None else b""
        return 200, _dump(override) if override is not None else b""

    def _generated(self, method: str, template: str) -> Any:
        operation = self.oas["paths"][template].get(method.lower())
        if operation is None:
            raise AssertionError(f"OpenAPI has no {method.upper()} {template}")
        responses = operation["responses"]
        ok = next((code for code in ("200", "201", "202") if code in responses), None)
        if ok is None:
            return None
        schema = ((responses[ok].get("content") or {}).get("application/json") or {}).get("schema")
        return self.faker.body(schema) if schema else None

    def generated(self, method: str, template: str) -> Any:
        """The body this route would answer with, for an override to adjust."""

        return self._generated(method, template)

    async def __call__(
        self,
        app: Any,
        method: str,
        path: str,
        query: str,
        authorization: str,
        body: dict[str, Any] | None = None,
        *,
        idempotency_key: str | None = None,
        if_match: str | None = None,
    ) -> tuple[int, bytes]:
        return self.answer(method, path, query, body)


# ---------------------------------------------------------------------- cases


@dataclass
class Case:
    """One measured call: the tool, its arguments and how its routes answer."""

    tool: str
    label: str  # "typical" or "worst"
    arguments: dict[str, Any]
    fill: float = 0.6
    list_size: int = 4
    sizes: dict[str, int] = field(default_factory=dict)
    overrides: Overrides = field(default_factory=dict)
    #: A live case runs the real routes under the patches ``live`` opens, and fakes nothing.
    live: Callable[[], contextlib.AbstractContextManager[Any]] | None = None
    #: A tool that hands the step to a person answers with a JSON-RPC error, not a tool result.
    handoff: bool = False

    @property
    def key(self) -> str:
        return f"{self.tool}/{self.label}"


def load_openapi() -> dict[str, Any]:
    """The committed document, which ``test_sdk_drift`` keeps current. The live one lacks the routes of a
    module that was off when the application was first imported."""

    return json.loads((Path(__file__).resolve().parents[3] / "sdk" / "python" / "openapi.json").read_text(encoding="utf-8"))


@contextlib.contextmanager
def faked_routes(oas: dict[str, Any], case: Case) -> Iterator[RouteFake]:
    from app.services.mcp import invoke

    faker = BodyFaker(
        oas["components"]["schemas"], fill=case.fill, list_size=case.list_size, seed=case.key, sizes=case.sizes
    )
    fake = RouteFake(oas, faker, case.overrides)
    with mock.patch.object(invoke, "_call_route", fake):
        yield fake


# --------------------------------------------------------------------- budgets


def read_budgets() -> dict[str, Any]:
    return json.loads(BUDGET_FILE.read_text(encoding="utf-8"))


def write_budgets(table: dict[str, Any]) -> None:
    BUDGET_FILE.write_text(json.dumps(table, indent=2, sort_keys=True) + "\n", encoding="utf-8")
