"""The v5.1 read tools (ADR scripting-and-mcp §3.7, §7).

Each declaration names one task an agent actually asks for and the typed
``/api/v1`` route that answers it. Results are pinned to the revision named in
``revision``; a full commit sha is immutable, any other ref resolves at call
time. None of these tools writes, starts a job or resolves a comment.

Each tool's ``present`` hook (bound with ``registry.presenter``) is the small
result step ``/mcp`` applies after invocation: comments can be filtered by
status, and a result that names a project, a revision and an element carries
both a browser ``link`` and a ``prism://`` ``uri``. Both are built by
``app.core.links``, never spelled here.

Importing this module registers every tool: it imports the other tool modules
at its end. ``registry.tools()`` lists reads, then writes, then ops tools;
import order only sets the order within each group.
"""

from __future__ import annotations

from typing import Any

from app.core.config import settings
from app.core.links import resource_uri, view_url
from app.services.design_query import index as design_index
from app.services.design_query import neighborhood_text, net_text
from app.services.mcp import invoke
from app.services.mcp.registry import READ_ONLY_ANNOTATIONS, Tool, presenter, register
from app.services.mcp.schema import object_schema as _object

# The render tool registers from its own module; importing it first keeps it
# first among the reads.
from app.services.mcp import tools_render as _tools_render  # noqa: E402,F401

_FULL_SHA = 40


_PROJECT_ID = {"type": "string"}
_REVISION = {
    "type": "string",
    "description": "Commit sha, branch or tag (default head).",
}
_LIMIT = {"type": "integer", "minimum": 1, "maximum": 500}


def _list_revisions_args(arguments: dict[str, Any]) -> tuple[dict[str, Any], dict[str, Any]]:
    return {"project_id": arguments["project_id"]}, {
        key: arguments.get(key) for key in ("limit",)
    }


def _search_projects_args(arguments: dict[str, Any]) -> tuple[dict[str, Any], dict[str, Any]]:
    return {}, {"q": arguments.get("query"), "limit": arguments.get("limit")}


def _find_in_design_args(arguments: dict[str, Any]) -> tuple[dict[str, Any], dict[str, Any]]:
    return {"project_id": arguments["project_id"]}, {
        "q": arguments["query"],
        "kind": arguments.get("kinds"),
        "revision": arguments.get("revision"),
        "limit": arguments.get("limit"),
    }


def _component_args(arguments: dict[str, Any]) -> tuple[dict[str, Any], dict[str, Any]]:
    return (
        {"project_id": arguments["project_id"], "ref": arguments["reference"]},
        {"revision": arguments.get("revision"), "id": arguments.get("id")},
    )


def _net_args(arguments: dict[str, Any]) -> tuple[dict[str, Any], dict[str, Any]]:
    return (
        {"project_id": arguments["project_id"], "name": arguments["net"]},
        {
            "revision": arguments.get("revision"),
            "follow_passives": arguments.get("follow_passives"),
            "follow_depth": arguments.get("follow_depth"),
        },
    )


#: Pins in one ``list_pins`` page. A row is about 70 bytes and the text renderer cuts a page to its
#: byte budget (and says how to ask for the rest), so a larger page only costs what it prints.
DEFAULT_PIN_ROWS = 100
MAX_PIN_ROWS = 500


def _pins_args(arguments: dict[str, Any]) -> tuple[dict[str, Any], dict[str, Any]]:
    return {"project_id": arguments["project_id"]}, {
        "reference": arguments.get("reference"),
        "pin_name": arguments.get("pin_name"),
        "pin_type": arguments.get("pin_type"),
        "net": arguments.get("net"),
        "sheet": arguments.get("sheet"),
        "floating_only": arguments.get("floating_only"),
        "limit": arguments.get("limit", DEFAULT_PIN_ROWS),
        "cursor": arguments.get("cursor"),
        "revision": arguments.get("revision"),
    }


def _board_summary_args(arguments: dict[str, Any]) -> tuple[dict[str, Any], dict[str, Any]]:
    return {"project_id": arguments["project_id"]}, {
        "nets": arguments.get("nets"),
        "top_nets": arguments.get("top_nets"),
        "revision": arguments.get("revision"),
    }


#: A tool result's text block is cut past 20 kB (``invoke.MAX_TEXT_BYTES``), and a
#: model reads the text. A list tool's default page is sized to its real per-item
#: bytes so that page fits, ``nextCursor`` included; ``tests/test_mcp_efficiency.py``
#: checks it. The routes page only when asked, so the default lives here.
DEFAULT_BOM_LINES = 25
DEFAULT_COMMENTS = 10
DEFAULT_CATALOG_HITS = 5
#: The most BOM lines one page may hold; a ``prism://`` BOM resource asks for this many.
MAX_BOM_LINES = 1000
#: The longest reference or net name one batch item may be (the single-item routes set no limit).
MAX_BATCH_ITEM = 256


def _bom_args(arguments: dict[str, Any]) -> tuple[dict[str, Any], dict[str, Any]]:
    return {"project_id": arguments["project_id"]}, {
        "commit": arguments.get("revision"),
        "assembly": arguments.get("assembly"),
        "query": arguments.get("query"),
        "limit": arguments.get("limit", DEFAULT_BOM_LINES),
        "cursor": arguments.get("cursor"),
    }


def _comments_args(arguments: dict[str, Any]) -> tuple[dict[str, Any], dict[str, Any]]:
    return {"project_id": arguments["project_id"]}, {
        "status": arguments.get("status"),
        "limit": arguments.get("limit", DEFAULT_COMMENTS),
        "cursor": arguments.get("cursor"),
    }


def _components_args(arguments: dict[str, Any]) -> tuple[dict[str, Any], dict[str, Any]]:
    return {"project_id": arguments["project_id"]}, {
        "references": arguments["references"],
        "revision": arguments.get("revision"),
    }


def _nets_args(arguments: dict[str, Any]) -> tuple[dict[str, Any], dict[str, Any]]:
    return {"project_id": arguments["project_id"]}, {
        "names": arguments["nets"],
        "revision": arguments.get("revision"),
    }


def _comparison_review_args(arguments: dict[str, Any]) -> tuple[dict[str, Any], dict[str, Any]]:
    return (
        {"project_id": arguments["project_id"], "job_id": arguments["job_id"]},
        {"domain": arguments["domain"]},
    )


def _search_catalog_args(arguments: dict[str, Any]) -> tuple[dict[str, Any], dict[str, Any]]:
    return {}, {
        "q": arguments["query"],
        "page_size": arguments.get("limit", DEFAULT_CATALOG_HITS),
        "page": arguments.get("page"),
    }


register(
    Tool(
        name="search_projects",
        title="Search projects",
        description=(
            "Find projects by name, description or repository. No query lists all."
        ),
        input_schema=_object(
            {
                "query": {
                    "type": "string",
                },
                "limit": _LIMIT,
            }
        ),
        route=("get", "/api/v1/projects/search"),
        args=_search_projects_args,
        annotations=dict(READ_ONLY_ANNOTATIONS),
    )
)

register(
    Tool(
        name="get_project",
        title="Get a project",
        description=(
            "One project's record: name, description, repository, path, last sync."
        ),
        input_schema=_object({"project_id": _PROJECT_ID}, ("project_id",)),
        route=("get", "/api/v1/projects/{project_id}"),
        args=lambda arguments: ({"project_id": arguments["project_id"]}, {}),
        annotations=dict(READ_ONLY_ANNOTATIONS),
    )
)

register(
    Tool(
        name="list_revisions",
        title="List revisions",
        description=(
            "Commit history, newest first. Each sha is a valid `revision` for the design tools."
        ),
        input_schema=_object({"project_id": _PROJECT_ID, "limit": _LIMIT}, ("project_id",)),
        route=("get", "/api/v1/projects/{project_id}/commits"),
        args=_list_revisions_args,
        annotations=dict(READ_ONLY_ANNOTATIONS),
    )
)

register(
    Tool(
        name="find_in_design",
        title="Find in a design",
        description=(
            "Search a revision's components and nets by reference, value, field or net name."
        ),
        input_schema=_object(
            {
                "project_id": _PROJECT_ID,
                "query": {"type": "string", "minLength": 1},
                "kinds": {
                    "type": "array",
                    "items": {"type": "string", "enum": ["component", "net"]},
                    "minItems": 1,
                    "description": "Default both.",
                },
                "revision": _REVISION,
                "limit": {"type": "integer", "minimum": 1, "maximum": 200},
            },
            ("project_id", "query"),
        ),
        route=("get", "/api/v1/projects/{project_id}/design/search"),
        args=_find_in_design_args,
        annotations=dict(READ_ONLY_ANNOTATIONS),
    )
)

register(
    Tool(
        name="get_component",
        title="Get a component",
        description=(
            "One component at a revision: value, footprint, sheet, assembly, fields, pins and their "
            "nets. Filter large pin lists with pin_filter."
        ),
        input_schema=_object(
            {
                "project_id": _PROJECT_ID,
                "reference": {"type": "string", "minLength": 1, "description": "For example U1, or REF[id] as printed for a duplicate."},
                "id": {
                    "type": "string",
                    "minLength": 1,
                    "description": "The id in REF[id] when the reference is shared.",
                },
                "pin_filter": {
                    "type": "string",
                    "minLength": 1,
                    "description": "Filter printed pins by pin number, name or net substring.",
                },
                "revision": _REVISION,
            },
            ("project_id", "reference"),
        ),
        route=("get", "/api/v1/projects/{project_id}/design/components/{ref}"),
        args=_component_args,
        annotations=dict(READ_ONLY_ANNOTATIONS),
    )
)

register(
    Tool(
        name="get_net",
        title="Get a net",
        description=(
            "One net: its parts with their pins on it, value, class and aliases. A name matches "
            "a/b or a{slash}b. A long net (GND) lists the first parts and says shown/total. "
            "follow_passives also traces through series R/L/FB."
        ),
        input_schema=_object(
            {
                "project_id": _PROJECT_ID,
                "net": {"type": "string", "minLength": 1},
                "follow_passives": {
                    "type": "boolean",
                    "description": "Add a through table: where the net leads across series R, L, FB, fuses and jumpers, to a rail or a part.",
                },
                "follow_depth": {
                    "type": "integer",
                    "minimum": 1,
                    "maximum": 2,
                    "description": "Passives crossed in a row with follow_passives (default 2).",
                },
                "revision": _REVISION,
            },
            ("project_id", "net"),
        ),
        route=("get", "/api/v1/projects/{project_id}/design/nets/{name}"),
        compact=True,
        args=_net_args,
        annotations=dict(READ_ONLY_ANNOTATIONS),
    )
)

register(
    Tool(
        name="get_components",
        title="Get several components",
        description=(
            "Fetch up to 100 known components by exact references list; use find_in_design to search. "
            "Unknown references are listed as missing."
        ),
        input_schema=_object(
            {
                "project_id": _PROJECT_ID,
                "references": {
                    "type": "array",
                    "items": {"type": "string", "minLength": 1, "maxLength": MAX_BATCH_ITEM},
                    "minItems": 1,
                    "maxItems": 100,
                    "description": "For example R1.",
                },
                "revision": _REVISION,
            },
            ("project_id", "references"),
        ),
        route=("get", "/api/v1/projects/{project_id}/design/components"),
        args=_components_args,
        annotations=dict(READ_ONLY_ANNOTATIONS),
    )
)

register(
    Tool(
        name="get_nets",
        title="Get several nets",
        description=(
            "Fetch up to 100 known nets by exact nets list; use find_in_design to search. "
            "Unknown names are listed as missing."
        ),
        input_schema=_object(
            {
                "project_id": _PROJECT_ID,
                "nets": {
                    "type": "array",
                    "items": {"type": "string", "minLength": 1, "maxLength": MAX_BATCH_ITEM},
                    "minItems": 1,
                    "maxItems": 100,
                },
                "revision": _REVISION,
            },
            ("project_id", "nets"),
        ),
        route=("get", "/api/v1/projects/{project_id}/design/nets"),
        args=_nets_args,
        annotations=dict(READ_ONLY_ANNOTATIONS),
    )
)

register(
    Tool(
        name="get_neighborhood",
        title="Get a part's circuit neighbourhood",
        description=(
            "The parts and nets around one part, filled by priority within a size budget: its rails "
            "(decoupling), own nets, neighbours, then depth 2. d = hops, out = parts beyond the "
            "radius, +N = cut. Every pin: get_component. Copper: render_copper connected_to."
        ),
        input_schema=_object(
            {
                "project_id": _PROJECT_ID,
                "reference": {"type": "string", "minLength": 1, "description": "Reference designator, for example U3, or REF[id] for a duplicated reference."},
                "depth": {"type": "integer", "enum": [1, 2], "description": "Hops from the part (default 1)."},
                "exclude_power_nets": {
                    "type": "boolean",
                    "description": "Do not walk power nets (default true).",
                },
                "revision": _REVISION,
            },
            ("project_id", "reference"),
        ),
        route=("get", "/api/v1/projects/{project_id}/design/components/{ref}/neighborhood"),
        compact=True,
        args=lambda arguments: (
            {"project_id": arguments["project_id"], "ref": arguments["reference"]},
            {
                "depth": arguments.get("depth"),
                "exclude_power_nets": arguments.get("exclude_power_nets"),
                "ranked": True,
                "revision": arguments.get("revision"),
            },
        ),
        annotations=dict(READ_ONLY_ANNOTATIONS),
    )
)

register(
    Tool(
        name="list_pins",
        title="List pins board-wide",
        description=(
            "Pins across the whole design, filtered by part, pin name, type (input, power_in ...), net, sheet "
            "or floating_only. One call finds every unconnected input. Paged with cursor."
        ),
        input_schema=_object(
            {
                "project_id": _PROJECT_ID,
                "reference": {"type": "string", "minLength": 1, "description": "Designator or pattern, for example U3 or U*."},
                "pin_name": {"type": "string", "minLength": 1, "maxLength": 100, "description": "Text in the pin name, for example EN|RESET; takes * ? ^ $."},
                "pin_type": {
                    "type": "string",
                    "minLength": 1,
                    "description": "One or more comma-separated: input, output, bidirectional, power_in, power_out, passive, no_connect.",
                },
                "net": {"type": "string", "minLength": 1, "description": "Exact net name."},
                "sheet": {"type": "string", "minLength": 1, "description": "Substring of the sheet path."},
                "floating_only": {
                    "type": "boolean",
                    "description": "Only pins with no net or alone on theirs; no_connect pins are left out unless pin_type names them.",
                },
                "limit": {"type": "integer", "minimum": 1, "maximum": MAX_PIN_ROWS, "description": "Rows per page (default 100)."},
                "cursor": {"type": "string", "description": "Previous page's cursor."},
                "revision": _REVISION,
            },
            ("project_id",),
        ),
        route=("get", "/api/v1/projects/{project_id}/design/pins"),
        compact=True,
        args=_pins_args,
        annotations=dict(READ_ONLY_ANNOTATIONS),
    )
)

register(
    Tool(
        name="get_board_summary",
        title="Get a board summary",
        description=(
            "A revision's board at a glance: outline size, layer count and stackup, part, net and via counts, "
            "net classes, and routed length, vias and layers per net."
        ),
        input_schema=_object(
            {
                "project_id": _PROJECT_ID,
                "nets": {
                    "type": "array",
                    "items": {"type": "string", "minLength": 1, "maxLength": MAX_BATCH_ITEM},
                    "minItems": 1,
                    "maxItems": 100,
                    "description": "Nets to give routing for. Default: the longest routes.",
                },
                "top_nets": {"type": "integer", "minimum": 0, "maximum": 200, "description": "Longest routes listed without nets (default 20)."},
                "revision": _REVISION,
            },
            ("project_id",),
        ),
        route=("get", "/api/v1/projects/{project_id}/design/board-summary"),
        compact=True,
        args=_board_summary_args,
        annotations=dict(READ_ONLY_ANNOTATIONS),
    )
)

register(
    Tool(
        name="get_bom",
        title="Get the BOM",
        description=(
            "A revision's engineering BOM, grouped as in the UI. Filter with query, or page with "
            "cursor."
        ),
        input_schema=_object(
            {
                "project_id": _PROJECT_ID,
                "revision": _REVISION,
                "assembly": {
                    "type": "string",
                    "enum": ["all", "assembly"],
                },
                "query": {
                    "type": "string",
                    "minLength": 1,
                    "description": "Substring match on reference, value, MPN or any BOM field.",
                },
                "limit": {"type": "integer", "minimum": 1, "maximum": MAX_BOM_LINES},
                "cursor": {"type": "string", "description": "Previous page's cursor."},
            },
            ("project_id",),
        ),
        route=("get", "/api/v1/projects/{project_id}/bom"),
        args=_bom_args,
        annotations=dict(READ_ONLY_ANNOTATIONS),
    )
)

register(
    Tool(
        name="get_comparison_review",
        title="Get a comparison review",
        description=(
            "Unfiltered review groups of one domain of a finished comparison. get_changes is the "
            "filterable, paged view."
        ),
        input_schema=_object(
            {
                "project_id": _PROJECT_ID,
                "job_id": {"type": "string", "description": "From compare_revisions."},
                "domain": {
                    "type": "string",
                    "enum": ["sch", "pcb"],
                },
            },
            ("project_id", "job_id", "domain"),
        ),
        route=("get", "/api/v1/projects/{project_id}/design-compare/{job_id}/review"),
        args=_comparison_review_args,
        annotations=dict(READ_ONLY_ANNOTATIONS),
    )
)

register(
    Tool(
        name="get_job",
        title="Get a job",
        description=(
            "A job's status, stage and message. Poll it for comparison, bundle and build jobs."
        ),
        input_schema=_object(
            {"job_id": {"type": "string"}},
            ("job_id",),
        ),
        route=("get", "/api/v1/jobs/{job_id}"),
        args=lambda arguments: ({"job_id": arguments["job_id"]}, {}),
        annotations=dict(READ_ONLY_ANNOTATIONS),
    )
)

register(
    Tool(
        name="list_comments",
        title="List comments",
        description=(
            "A project's comment threads with anchors and replies; filter by status. Paged: pass the "
            "result's cursor back as `cursor`."
        ),
        input_schema=_object(
            {
                "project_id": _PROJECT_ID,
                "status": {
                    "type": "string",
                    "enum": ["OPEN", "RESOLVED", "open", "resolved"],
                },
                "limit": {"type": "integer", "minimum": 1, "maximum": 500},
                "cursor": {"type": "string", "description": "Previous page's cursor."},
            },
            ("project_id",),
        ),
        route=("get", "/api/v1/projects/{project_id}/comments"),
        args=_comments_args,
        annotations=dict(READ_ONLY_ANNOTATIONS),
    )
)

register(
    Tool(
        name="search_catalog",
        title="Search the catalog",
        description=(
            "Search catalog components (not project placements) by part number, manufacturer or "
            "description. The result gives total and pages; ask for page + 1 while page < pages."
        ),
        input_schema=_object(
            {
                "query": {"type": "string"},
                "limit": _LIMIT,
                "page": {"type": "integer", "minimum": 1},
            },
            ("query",),
        ),
        route=("get", "/api/v1/catalog/components"),
        args=_search_catalog_args,
        annotations=dict(READ_ONLY_ANNOTATIONS),
    )
)

register(
    Tool(
        name="get_catalog_component",
        title="Get a catalog component",
        description=(
            "One catalog component: metadata, representations, assets, workflow stage, release state."
        ),
        input_schema=_object(
            {"component_id": {"type": "string"}},
            ("component_id",),
        ),
        route=("get", "/api/v1/catalog/components/{component_id}"),
        args=lambda arguments: ({"component_id": arguments["component_id"]}, {}),
        annotations=dict(READ_ONLY_ANNOTATIONS),
    )
)

register(
    Tool(
        name="get_release_status",
        title="Get release status",
        description=(
            "A project's Release Studio candidates, their builds and statuses."
        ),
        input_schema=_object({"project_id": _PROJECT_ID}, ("project_id",)),
        route=("get", "/api/v1/projects/{project_id}/release-studio/candidates"),
        args=lambda arguments: ({"project_id": arguments["project_id"]}, {}),
        annotations=dict(READ_ONLY_ANNOTATIONS),
    )
)


def _full_sha(value: Any) -> str | None:
    text = str(value or "").strip().lower()
    if len(text) == _FULL_SHA and all(character in "0123456789abcdef" for character in text):
        return text
    return None


def _link(
    project_id: str,
    commit: str | None,
    *,
    tab: str,
    sel: tuple[str, ...] = (),
    nets: tuple[str, ...] = (),
) -> str | None:
    base = settings.PUBLIC_BASE_URL.strip().rstrip("/")
    if not base:
        return None
    return view_url(base, project_id, tab=tab, commit=commit, sel=sel, nets=nets)


def _cite(
    structured: dict[str, Any],
    project_id: str,
    commit: str,
    kind: str,
    key: str | None,
    *,
    tab: str | None = None,
    sel: tuple[str, ...] = (),
    nets: tuple[str, ...] = (),
) -> None:
    """Add ``link``/``uri`` at the top level and, when given, on the element."""

    uri = resource_uri(project_id, commit, kind, key)
    link = _link(
        project_id,
        commit,
        tab=tab or {"component": "sch", "net": "pcb", "bom": "bom"}[kind],
        sel=sel,
        nets=nets,
    )
    structured["uri"] = uri
    if link:
        structured["link"] = link
    element = structured.get(kind)
    if isinstance(element, dict):
        element["uri"] = uri
        if link:
            element["link"] = link


def _view_tab(element: dict[str, Any]) -> str:
    """A component with a footprint opens on the board; a symbol-only one on its sheet."""

    return "pcb" if str(element.get("footprint") or "").strip() else "sch"


def _cite_search_hits(
    structured: dict[str, Any], project_id: str, commit: str
) -> None:
    """Give each search row the link that opens it in the viewer."""

    results = structured.get("results")
    if not isinstance(results, list):
        return
    for row in results:
        if not isinstance(row, dict):
            continue
        if row.get("kind") == "component":
            reference = str(row.get("reference") or "")
            link = _link(
                project_id,
                commit,
                tab=_view_tab(row),
                sel=(reference,) if reference else (),
            )
        elif row.get("kind") == "net":
            name = str(row.get("name") or "")
            link = _link(
                project_id,
                commit,
                tab="pcb",
                nets=(name,) if name else (),
            )
        else:
            continue
        if link:
            row["link"] = link


def _cited(arguments: dict[str, Any], result: dict[str, Any]) -> tuple[dict[str, Any], str] | None:
    """The result's structured content and project id, when it names a project to cite."""

    structured = result.get("structuredContent")
    if result.get("isError") or not isinstance(structured, dict):
        return None
    project_id = str(arguments.get("project_id") or "")
    return (structured, project_id) if project_id else None


def _revision_commit(structured: dict[str, Any]) -> str | None:
    revision = structured.get("revision") or {}
    return _full_sha(revision.get("commit") if isinstance(revision, dict) else None)


@presenter("get_component")
def _present_component(arguments: dict[str, Any], result: dict[str, Any]) -> dict[str, Any]:
    found = _cited(arguments, result)
    commit = _revision_commit(found[0]) if found else None
    if found and commit:
        structured, project_id = found
        reference = str(arguments.get("reference") or "")
        _cite(
            structured,
            project_id,
            commit,
            "component",
            reference or None,
            tab=_view_tab(structured.get("component") or {}),
            sel=(reference,) if reference else (),
        )
    return result


def _shown_commit(arguments: dict[str, Any], structured: dict[str, Any]) -> str | None:
    """The revision a compact answer states: only when the caller did not pin a full commit sha."""

    return None if _full_sha(arguments.get("revision")) else _revision_commit(structured)


def _collisions(structured: dict[str, Any]) -> frozenset[str]:
    """The net names two nets of this revision print alike (``a{slash}b`` beside ``a/b``)."""

    revision = structured.get("revision")
    return design_index.colliding_net_names_of(revision.get("designKey") if isinstance(revision, dict) else None)


@presenter("get_net")
def _present_net(arguments: dict[str, Any], result: dict[str, Any]) -> dict[str, Any]:
    """One compact text block and no ``structuredContent`` (``net_text``), with one viewer link."""

    found = _cited(arguments, result)
    if found is None or not isinstance(found[0].get("net"), dict):
        return result  # refusals are shaped by /mcp (a compact tool's errors are one line)
    structured, project_id = found
    commit = _revision_commit(structured)
    if commit:
        name = str(structured["net"].get("name") or arguments.get("net") or "")
        _cite(structured, project_id, commit, "net", name or None, tab="pcb", nets=(name,) if name else ())
    text = net_text.render(
        structured, _shown_commit(arguments, structured), structured.get("link"), collisions=_collisions(structured)
    )
    return {
        "content": [{"type": "text", "text": f"{invoke.DATA_PREFIX}\n{text}"}],
        "isError": False,
        "_meta": result.get("_meta") or dict(invoke.UNTRUSTED_META),
    }


@presenter("find_in_design")
def _present_search(arguments: dict[str, Any], result: dict[str, Any]) -> dict[str, Any]:
    found = _cited(arguments, result)
    commit = _revision_commit(found[0]) if found else None
    if found and commit:
        _cite_search_hits(found[0], found[1], commit)
    return result


@presenter("get_neighborhood")
def _present_neighborhood(arguments: dict[str, Any], result: dict[str, Any]) -> dict[str, Any]:
    """One compact text block and no ``structuredContent`` (``neighborhood_text``)."""

    structured = result.get("structuredContent")
    if result.get("isError"):
        return result  # refusals are shaped by /mcp (a compact tool's errors are one line)
    if not isinstance(structured, dict) or not isinstance(structured.get("neighborhood"), dict):
        return result
    text = neighborhood_text.render(
        structured["neighborhood"], _shown_commit(arguments, structured), collisions=_collisions(structured)
    )
    return {
        "content": [{"type": "text", "text": f"{invoke.DATA_PREFIX}\n{text}"}],
        "isError": False,
        "_meta": result.get("_meta") or dict(invoke.UNTRUSTED_META),
    }


@presenter("get_bom")
def _present_bom(arguments: dict[str, Any], result: dict[str, Any]) -> dict[str, Any]:
    found = _cited(arguments, result)
    if found is None:
        return result
    structured, project_id = found
    commit = _full_sha(structured.get("commit")) or _full_sha(arguments.get("revision"))
    if commit:
        _cite(structured, project_id, commit, "bom", None)
    else:
        link = _link(project_id, None, tab="bom")
        if link:
            structured["link"] = link
    return result


__all__: list[str] = []


# The other tool modules. The registry groups reads, writes and ops tools
# itself; this order is only the order within each group, which clients see.
from app.services.mcp import tools_compare as _tools_compare  # noqa: E402, F401
from app.services.mcp import tools_layout as _tools_layout  # noqa: E402, F401
from app.services.mcp import tools_review as _tools_review  # noqa: E402, F401
from app.services.mcp import tools_catalog_reads as _tools_catalog_reads  # noqa: E402, F401
from app.services.mcp import tools_writes as _tools_writes  # noqa: E402, F401
from app.services.mcp import tools_import as _tools_import  # noqa: E402, F401
from app.services.mcp import tools_comments as _tools_comments  # noqa: E402, F401
from app.services.mcp import tools_catalog_writes as _tools_catalog_writes  # noqa: E402, F401
from app.services.mcp import tools_supply as _tools_supply  # noqa: E402, F401
from app.services.mcp import tools_pi as _tools_pi  # noqa: E402, F401
from app.services.mcp import tools_pi_signoff as _tools_pi_signoff  # noqa: E402, F401
from app.services.mcp import tools_pi_setup as _tools_pi_setup  # noqa: E402, F401
from app.services.mcp import tools_ops_jobs as _tools_ops_jobs  # noqa: E402, F401
from app.services.mcp import tools_ops_runtime as _tools_ops_runtime  # noqa: E402, F401
from app.services.mcp import tools_ops_profile as _tools_ops_profile  # noqa: E402, F401
from app.services.mcp import tools_ops_requests as _tools_ops_requests  # noqa: E402, F401
from app.services.mcp import tools_ops_actions as _tools_ops_actions  # noqa: E402, F401
from app.services.mcp import text_design as _text_design  # noqa: E402, F401
from app.services.mcp import text_layout as _text_layout  # noqa: E402, F401
from app.services.mcp import text_pi as _text_pi  # noqa: E402, F401
from app.services.mcp import text_pi_tree as _text_pi_tree  # noqa: E402, F401
from app.services.mcp import text_comments as _text_comments  # noqa: E402, F401
from app.services.mcp import text_compare as _text_compare  # noqa: E402, F401
from app.services.mcp import text_catalog as _text_catalog  # noqa: E402, F401
from app.services.mcp import text_projects as _text_projects  # noqa: E402, F401
from app.services.mcp import text_supply as _text_supply  # noqa: E402, F401
from app.services.mcp import text_ops as _text_ops  # noqa: E402, F401
