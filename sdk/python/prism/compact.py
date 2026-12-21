"""Compact text for scripts and agents: the grammar of the MCP tools, from SDK responses.

``render(tool, model)`` turns what a :class:`prism.Client` method returned into the
same compact text the MCP tools answer with (``key: value`` lines, ``|`` tables with
``shown/total``, one ``more:`` line), so a script ends with
``print(compact.render("bom", bom))`` instead of dumping the JSON::

    from prism import Client, compact

    client = Client()
    print(compact.render("bom", client.get_project_bom("p1", limit=25), project="p1"))

It is a presentation helper. ``Client`` methods keep returning the generated models,
and nothing here changes a model or a REST shape. The grammar is the vendored
``prism._compact_core`` (byte-identical to the backend's; ``test_sdk_drift`` checks it).

``more:`` carries the ``prism`` command that continues (``prism bom p1 --cursor c``),
not an MCP tool. Pass what the command needs as context: ``project``, ``revision``,
``query``, ``assembly``, ``cursor`` (the cursor of the page rendered) and ``limit``
(the page size asked for). Missing context only makes the command less exact.
"""

from __future__ import annotations

from typing import Any, Callable, Mapping

from . import _compact_core as core
from ._compact_core import DEFAULT_BUDGET, Output, Spec

__all__ = ["DEFAULT_BUDGET", "DEFAULT_LIMITS", "TOOLS", "continuation", "render"]

#: Pages the CLI shows in compact mode when ``--limit`` is not given (the MCP default pages).
#: The most results the search route returns in one call.
MAX_SEARCH = 200
DEFAULT_LIMITS = {"bom": 25, "comments": 10, "search": 20, "events": 25, "projects": 25}

Context = Mapping[str, Any]


def _quote(value: Any) -> str:
    text = str(value)
    return text if text and all(character.isalnum() or character in "-_./:@+=," for character in text) else "'" + text.replace("'", "'\\''") + "'"


def _command(*words: Any, **flags: Any) -> str:
    """``prism`` and its arguments; a flag is left out when its value is ``None``."""

    parts = ["prism", *(_quote(word) for word in words if word not in (None, ""))]
    for flag, value in flags.items():
        if value not in (None, ""):
            parts += [f"--{flag.replace('_', '-')}", _quote(value)]
    return " ".join(parts)


def _page_more(
    section: str,
    base: tuple[Any, ...],
    context: Context,
    next_cursor: Any,
    *,
    flags: Mapping[str, Any] | None = None,
) -> Callable[[Output], str | None]:
    """The continuation of a paged read.

    A cursor starts after the whole page, so rows the byte budget cut from the page would be skipped
    by it: then the line asks again for a page that fits (``--limit <shown>``, same cursor). Otherwise it
    names the next cursor, or nothing when this was the last page.
    """

    extra = dict(flags or {})

    def more(out: Output) -> str | None:
        cut = out.cut.get(section)
        if cut:
            return _command(*base, **extra, limit=cut[0], cursor=context.get("cursor"))
        return _command(*base, **extra, limit=context.get("limit"), cursor=next_cursor) if next_cursor else None

    return more


# ------------------------------------------------------------------ helpers


def _prune(header: list[str], rows: list[list[Any]], keep: int = 1) -> tuple[list[str], list[list[Any]]]:
    """Drop the columns that are empty in every row (the first ``keep`` stay)."""

    live = [index for index in range(len(header)) if index < keep or any(not core.empty(row[index]) for row in rows)]
    return [header[index] for index in live], [[row[index] for index in live] for row in rows]


def _dicts(values: Any) -> list[dict[str, Any]]:
    return [value for value in values or [] if isinstance(value, dict)]


def _revision(model: Mapping[str, Any]) -> Any:
    revision = model.get("revision")
    return revision.get("commit") if isinstance(revision, dict) else (revision or model.get("commit"))


def _head(out: Output, model: Mapping[str, Any], context: Context) -> None:
    """The revision, unless the caller pinned a full commit sha (then it is the one asked for)."""

    out.scalar("rev", core.revision_line({"revision": context.get("revision")}, _revision(model)))


# --------------------------------------------------------------------- bom

_BOM_SKIP = {"reference", "sheetfile", "sheetname"}
_BOM_FLAGS = {"DNP": ("dnp", "0"), "In BOM": ("bom", "1")}
_YES_NO = {"yes": "1", "true": "1", "1": "1", "no": "0", "false": "0", "0": "0"}
BOM_REFS_SHOWN = 120


def _bom_skipped(name: str) -> bool:
    lowered = name.lower()
    return lowered in _BOM_SKIP or lowered.startswith(("kicad_", "ki_", "_"))


def _bom_flag(line: Mapping[str, Any], name: str) -> str:
    value = (line.get("fields") or {}).get(name)
    return _YES_NO.get(str(value).strip().lower(), _BOM_FLAGS[name][1]) if value is not None else _BOM_FLAGS[name][1]


def _bom(model: Mapping[str, Any], context: Context) -> Output:
    out = Output()
    _head(out, model, context)
    lines = _dicts(model.get("lines"))
    declared = [str(name) for name in model.get("columns") or []]
    present: dict[str, bool] = {}
    for line in lines:
        for name, value in (line.get("fields") or {}).items():
            if not core.empty(value) and not _bom_skipped(name) and name not in {"Qty", "exclude_from_bom", *_BOM_FLAGS}:
                present[name] = True
    columns = [name for name in declared if name in present] + [name for name in present if name not in declared]
    flags: list[str] = []  # the yes/no fields that differ between lines: a column of 1/0 each
    for name, (label, default) in _BOM_FLAGS.items():
        values = {_bom_flag(line, name) for line in lines}
        if len(values) > 1:
            flags.append(name)
        elif values and values != {default}:
            out.scalar(label, values.pop())  # every line the same, and not the usual: said once
    rows = [
        [line.get("quantity"), core.items(line.get("references") or [], cap=BOM_REFS_SHOWN)]
        + [_bom_flag(line, name) for name in flags]
        + [core.cell((line.get("fields") or {}).get(name)) for name in columns]
        for line in lines
    ]
    out.table("bom", ["qty", "refs", *[_BOM_FLAGS[name][0] for name in flags], *columns], rows, total=model.get("totalLines"))
    base = ("bom", context.get("project"))
    flags_ = {"revision": context.get("revision"), "assembly": context.get("assembly") if context.get("assembly") != "all" else None}
    out.more = _page_more("bom", base, context, model.get("nextCursor"), flags=flags_)
    return out


# ------------------------------------------------------------------ design

_FIELD_SKIP = {"reference", "value", "footprint", "dnp", "in bom", "sheetfile", "sheetname", "datasheet_", "_source_cad"}


def _field_skipped(name: str) -> bool:
    lowered = name.lower()
    return lowered in _FIELD_SKIP or lowered.startswith(("kicad_", "ki_", "_"))


def _flags(component: Mapping[str, Any]) -> str:
    flags = ["dnp"] if component.get("dnp") else []
    assembly = component.get("assembly")
    if isinstance(assembly, dict):
        flags += [key for key, value in assembly.items() if value is True and key != "dnp"]
    if component.get("inBom") is False:
        flags.append("noBom")
    return ",".join(flags)


def _component(model: Mapping[str, Any], context: Context) -> Output:
    out = Output()
    _head(out, model, context)
    component = model.get("component") if isinstance(model.get("component"), dict) else {}
    header, rows = _prune(
        ["ref", "value", "footprint", "lib", "sheet", "flags"],
        [[component.get("reference"), component.get("value"), component.get("footprint"), component.get("libraryRef"), component.get("sheet"), _flags(component)]],
    )
    for key, value in zip(header, rows[0]):
        out.scalar(key, value)
    fields = [[name, value] for name, value in (component.get("fields") or {}).items() if not _field_skipped(name) and not core.empty(value)]
    if fields:
        out.table("fields", ["name", "value"], fields)
    pins = _dicts(component.get("pins"))
    if pins:
        named = any(entry.get("pinName") for entry in pins)
        header = ["pin", "name", "net"] if named else ["pin", "net"]
        out.table(
            "pins",
            header,
            [[entry.get("pin"), *([entry.get("pinName")] if named else []), entry.get("net")] for entry in pins],
        )
    return out


def _search(model: Mapping[str, Any], context: Context) -> Output:
    out = Output()
    _head(out, model, context)
    out.scalar("query", model.get("query"))
    rows = []
    for hit in _dicts(model.get("results")):
        key = hit.get("reference") if hit.get("kind") == "component" else hit.get("name")
        rows.append([hit.get("kind"), key or hit.get("reference") or hit.get("name"), hit.get("value"), hit.get("footprint"), hit.get("matched"), hit.get("field")])
    header, shaped = _prune(["kind", "name", "value", "footprint", "matched", "field"], rows)
    out.table("results", header, shaped)
    limit = context.get("limit")

    def more(shaped_out: Output) -> str | None:
        if shaped_out.cut:
            return "narrow the query"
        if isinstance(limit, int) and 0 < limit < MAX_SEARCH and len(rows) >= limit:  # the route has no cursor: a larger page
            return _command("design", "search", context.get("project"), context.get("query") or model.get("query"), revision=context.get("revision"), limit=min(limit * 2, MAX_SEARCH))
        return None

    out.more = more
    return out


def _net(model: Mapping[str, Any], context: Context) -> Output:
    out = Output()
    _head(out, model, context)
    net = model.get("net") if isinstance(model.get("net"), dict) else {}
    out.scalar("net", net.get("name"))
    if net.get("netClass") and net["netClass"] != "Default":
        out.scalar("class", net["netClass"])
    out.scalar("alias", core.items(net.get("aliases") or []))
    pins = _dicts(net.get("pins"))
    out.scalar("pins", len(pins), keep=True)
    grouped: dict[str, tuple[list[str], str]] = {}
    for entry in pins:  # one row per part, in reference order: its pins on the net and its value
        found = grouped.setdefault(str(entry.get("reference")), ([], str(entry.get("value") or "")))
        found[0].append(core.pin(entry.get("reference"), entry.get("pin")))
    rows = [[",".join(cells), value] for cells, value in grouped.values()]
    out.table("parts", ["pins", "value"], rows, primary=True)
    out.more = lambda shaped: _command("design", "net", context.get("project"), net.get("name"), "--json") if shaped.cut else None
    return out


# ---------------------------------------------------------------- comments

CONTENT_LIMIT = 4_000


def _reactions(entries: Any) -> str:
    return ",".join(f"{entry.get('reaction')}x{entry.get('count')}" for entry in _dicts(entries) if entry.get("reaction"))


def _author(entry: Mapping[str, Any]) -> str:
    name = entry.get("author") or entry.get("authorUserId")
    client = entry.get("authorClientName")
    return f"{name} via {client}" if client and name else str(name or client or "")


def _comment_commit(comment: Mapping[str, Any]) -> str:
    base, head = comment.get("baseCommit"), comment.get("compareCommit")
    if base and head:
        return f"{base}..{head}"
    anchor = comment.get("anchor")
    return str(comment.get("commit") or (anchor.get("commit") if isinstance(anchor, dict) else "") or "")


COMMENT_HEADER = ["id", "author", "status", "severity", "class", "ref", "element", "item", "domain", "commit", "at", "content", "reactions", "replies"]
REPLY_HEADER = ["of", "id", "author", "at", "content", "reactions"]


def _comments(model: Mapping[str, Any], context: Context) -> Output:
    out = Output()
    comments = _dicts(model.get("comments"))
    rows = []
    for comment in comments:
        replies = comment.get("replies")
        rows.append(
            [
                comment.get("id"), _author(comment), comment.get("status"), comment.get("severity"), comment.get("commentClass"),
                comment.get("elementRef"), comment.get("elementId"), comment.get("semanticItemId"), comment.get("comparisonDomain"),
                _comment_commit(comment), comment.get("timestamp"), core.long_text(comment.get("content"), CONTENT_LIMIT),
                _reactions(comment.get("reactions")), len(replies) if isinstance(replies, list) else None,
            ]
        )
    header, shaped = _prune(COMMENT_HEADER, rows)
    out.table("comments", header, shaped)
    reply_rows = [
        [comment.get("id"), reply.get("id"), _author(reply), reply.get("timestamp"), core.long_text(reply.get("content"), CONTENT_LIMIT), _reactions(reply.get("reactions"))]
        for comment in comments
        for reply in _dicts(comment.get("replies"))
    ]
    if reply_rows:
        reply_header, reply_body = _prune(REPLY_HEADER, reply_rows, keep=2)
        out.table("replies", reply_header, reply_body)
    out.more = _page_more("comments", ("comment", "list", context.get("project")), context, model.get("nextCursor"), flags={"revision": context.get("revision")})
    return out


# ------------------------------------------------------------ events, jobs

_EVENT_DROP = frozenset({"payload"})
_JOB_DROP = frozenset(
    {
        "available_at", "repository_id", "result_digest", "result_url", "created_at", "updated_at", "pipeline",
        "max_attempts", "cancel_requested_at", "result_metadata",
    }
)
_PROJECT_DROP = frozenset(
    {"total", "thumbnail_url", "thumbnail_source", "registered_at", "last_synced_at", "folder_id", "portfolio", "project_file", "sub_path", "parent_repo", "parent_repo_path"}
)


def _events(model: Mapping[str, Any], context: Context) -> Output:
    out = Output()
    rows = [[event.get("id"), event.get("kind"), event.get("topic"), event.get("projectId"), event.get("createdAt")] for event in _dicts(model.get("events"))]
    header, shaped = _prune(["id", "kind", "topic", "project", "at"], rows, keep=2)
    out.table("events", header, shaped)
    following = model.get("next")
    flags = {"after": following if isinstance(following, int) and rows else None, "limit": context.get("limit")}

    def more(shaped_out: Output) -> str | None:
        cut = shaped_out.cut.get("events")
        if cut:  # rows the budget cut: ask again from the same place with a page that fits
            return _command("events", after=context.get("after"), limit=cut[0])
        return _command("events", **flags) if flags["after"] is not None and context.get("limit") and len(rows) >= int(context["limit"]) else None

    out.more = more
    return out


def _job(model: Mapping[str, Any], context: Context) -> Output:
    return core.auto(model, Spec(drop=_JOB_DROP, first=("job_id", "kind", "status", "stage")))


def _projects(model: Any, context: Context) -> Output:
    projects = [item for item in model if isinstance(item, dict)] if isinstance(model, list) else []
    limit = context.get("limit")
    page = projects[: int(limit)] if isinstance(limit, int) and limit > 0 else projects
    body = {"projects": page, "total": len(projects)}  # the route lists every project: the limit is applied here
    spec = Spec(drop=_PROJECT_DROP, first=("id", "name", "display_name", "description"), totals={"projects": "total"})
    out = core.auto(body, spec)
    if len(page) < len(projects):
        command = _command("projects", "list", limit=min(int(limit) * 2, len(projects)))
        out.more = lambda _out: command  # the route held more than the page: always say so
    return out


def _project(model: Mapping[str, Any], context: Context) -> Output:
    return core.auto(model, Spec(drop=_PROJECT_DROP, first=("id", "name", "display_name")))


def _data(model: Any, context: Context) -> Output:
    """Any JSON body (a webhook event, a response with no renderer of its own): scalars and tables."""

    return core.auto(model, Spec())


Renderer = Callable[[Any, Context], Output]

#: Tools by their CLI name; an MCP tool name is accepted too (``ALIASES``).
TOOLS: dict[str, Renderer] = {
    "bom": _bom,
    "search": _search,
    "component": _component,
    "net": _net,
    "comments": _comments,
    "events": _events,
    "job": _job,
    "projects": _projects,
    "project": _project,
    "data": _data,
}
ALIASES = {
    "get_bom": "bom", "get_project_bom": "bom", "find_in_design": "search", "search_design": "search",
    "get_component": "component", "get_design_component": "component", "get_net": "net", "get_design_net": "net",
    "list_comments": "comments", "get_comments": "comments", "list_events": "events", "get_job": "job",
    "list_projects": "projects", "search_projects": "projects", "get_project": "project", "get_project_detail": "project",
}


def render(tool: str, model: Any, *, budget: int = DEFAULT_BUDGET, **context: Any) -> str:
    """``model`` (what a ``Client`` method returned) as compact text of at most about ``budget`` bytes of rows.

    ``tool`` is one of ``TOOLS`` (``bom``, ``search``, ``component``, ``net``, ``comments``, ``events``,
    ``job``, ``projects``, ``project``, or ``data`` for any JSON body) or the MCP tool name that answers the same question.
    ``context`` (``project``, ``revision``, ``query``, ``assembly``, ``cursor``, ``limit``, ``after``)
    only shapes the ``more:`` line. Tables are cut to the budget and say ``shown/total``.
    """

    name = ALIASES.get(tool, tool)
    renderer = TOOLS.get(name)
    if renderer is None:
        raise ValueError(f"no compact rendering for {tool!r}; one of {', '.join(sorted(TOOLS))}")
    return renderer(model or {}, context).render(budget)


def continuation(tool: str, model: Any, **context: Any) -> str | None:
    """The ``prism`` command that continues a list (its ``more:`` text), or ``None`` when it is whole.

    For a table printer that is not compact: the same command ``render`` would print, assuming the page was not cut.
    """

    name = ALIASES.get(tool, tool)
    renderer = TOOLS.get(name)
    if renderer is None:
        raise ValueError(f"no compact rendering for {tool!r}; one of {', '.join(sorted(TOOLS))}")
    out = renderer(model or {}, context)
    out.cut = {}
    return out.more(out) if callable(out.more) else None
