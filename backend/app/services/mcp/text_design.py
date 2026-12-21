"""Compact text for the design reads: ``get_component``, ``get_components``, ``find_in_design``, ``get_nets``, ``get_bom``,
``run_design_checks``, ``get_design_checks``, ``audit_bom``, ``get_3d_model_diagnostics``.

Identity (CONVENTIONS): a part is ``REF``, and ``REF[id]`` when the reference is
not unique in the result; a pin is ``REF.PIN``; a net is its name. A viewer link
appears once per result, and the revision is the one handle every follow-up needs.
``get_net`` and ``get_neighborhood`` have their own renderers.
"""

from __future__ import annotations

import json
from typing import Any, Iterable

from app.api.pagination import decode_cursor, encode_cursor
from app.services.mcp import compact
from app.services.mcp.compact import Output, items

#: A net's pins in one cell: a power rail can have hundreds; ``get_net`` lists them all.
NET_PINS_SHOWN = 40
#: References in one BOM row.
BOM_REFS_SHOWN = 120

#: Symbol fields that are columns or flags of their own, or KiCad bookkeeping.
_FIELD_SKIP = {
    "reference", "value", "footprint", "dnp", "in bom", "sheetfile", "sheetname", "datasheet_", "_source_cad",
}


def _bookkeeping(name: str) -> bool:
    """A symbol field that is a column or flag of its own, or KiCad's own bookkeeping."""

    lowered = name.lower()
    return lowered in _FIELD_SKIP or lowered.startswith(("kicad_", "ki_", "_"))


def _revision(structured: dict[str, Any]) -> Any:
    revision = structured.get("revision")
    return revision.get("commit") if isinstance(revision, dict) else revision


def _head(out: Output, arguments: dict[str, Any], structured: dict[str, Any], *, query: Any = None) -> None:
    out.scalar("rev", compact.revision_line(arguments, _revision(structured) or structured.get("commit")))
    out.scalar("query", query)


def _flags(component: dict[str, Any]) -> str:
    flags = ["dnp"] if component.get("dnp") else []
    assembly = component.get("assembly")
    if isinstance(assembly, dict):
        flags += [key for key, value in assembly.items() if value is True and key != "dnp"]
    if component.get("inBom") is False:
        flags.append("noBom")
    return ",".join(flags)


def _component_pins(components: list[dict[str, Any]], dup: set[str]) -> list[list[Any]]:
    rows: list[list[Any]] = []
    for component in components:
        reference = component.get("reference")
        uid = component.get("componentUid") if str(reference or "") in dup else None
        for entry in component.get("pins") or []:
            if isinstance(entry, dict):
                rows.append([compact.pin(reference, entry.get("pin"), uid), entry.get("pinName"), entry.get("net")])
    return rows


def _fields(components: list[dict[str, Any]], dup: set[str], *, single: bool) -> list[list[Any]]:
    rows: list[list[Any]] = []
    for component in components:
        reference = component.get("reference")
        label = compact.part(reference, component.get("componentUid") if str(reference or "") in dup else None)
        for name, value in (component.get("fields") or {}).items():
            if _bookkeeping(name) or compact.empty(value):
                continue
            rows.append([name, value] if single else [label, name, value])
    return rows


def _component_rows(components: list[dict[str, Any]], dup: set[str]) -> list[list[Any]]:
    rows: list[list[Any]] = []
    for component in components:
        reference = component.get("reference")
        rows.append(
            [
                reference,
                component.get("componentUid") if str(reference or "") in dup else None,
                component.get("value"),
                component.get("footprint"),
                component.get("libraryRef"),
                component.get("sheet"),
                _flags(component),
            ]
        )
    return rows


def _prune(header: list[str], rows: list[list[Any]]) -> tuple[list[str], list[list[Any]]]:
    """Drop the columns that are empty in every row."""

    keep = [index for index in range(len(header)) if any(not compact.empty(row[index]) for row in rows)]
    return [header[index] for index in keep], [[row[index] for index in keep] for row in rows]


def _is_floating_net(net: Any) -> bool:
    if not net:
        return True
    return str(net).casefold().startswith("unconnected-")


def _components_output(arguments: dict[str, Any], structured: dict[str, Any], components: list[dict[str, Any]], *, single: bool) -> Output:
    out = Output()
    _head(out, arguments, structured)
    out.scalar("link", structured.get("link"))
    dup = compact.duplicates(component.get("reference") for component in components)
    header, rows = _prune(["ref", "id", "value", "footprint", "lib", "sheet", "flags"], _component_rows(components, dup))
    if single and rows:
        for key, value in zip(header, rows[0]):
            out.scalar(key, value)
    else:
        out.table("components", header, rows, primary=True)
    fields = _fields(components, dup, single=single)
    out.table("fields", ["name", "value"] if single else ["part", "name", "value"], fields) if fields else None
    pins = _component_pins(components, dup)
    if pins:
        if single:
            total_pins = len(pins)
            floating = sum(1 for row in pins if _is_floating_net(row[2]))
            connected = total_pins - floating
            if total_pins > 20 or floating > 0:
                out.scalar("pin_counts", f"{total_pins} total, {connected} connected, {floating} floating")
            pin_filter = str(arguments.get("pin_filter") or "").strip()
            if pin_filter:
                needle = pin_filter.casefold()
                out.scalar("pin_filter", pin_filter)
                pins = [
                    row
                    for row in pins
                    if (
                        needle in str(row[0] or "").rpartition(".")[2].casefold()
                        or ("." in needle and needle in str(row[0] or "").casefold())
                        or needle in str(row[1] or "").casefold()
                        or needle in str(row[2] or "").casefold()
                    )
                ]
        if pins:
            out.table("pins", ["pin", "name", "net"], pins) if any(row[1] for row in pins) else out.table(
                "pins", ["pin", "net"], [[row[0], row[2]] for row in pins]
            )
        elif single and arguments.get("pin_filter"):
            out.table("pins", ["pin", "net"], [])
        if single:
            ref = str((components[0].get("reference") if components else "") or arguments.get("reference") or "")
            out.more = f"get_component(reference={ref}, pin_filter=...) / get_neighborhood(reference={ref})"
    return out


def _component(arguments: dict[str, Any], structured: dict[str, Any]) -> Output:
    found = structured.get("component")
    return _components_output(arguments, structured, [found] if isinstance(found, dict) else [], single=True)


compact.renders("get_component", _component)


def _components(arguments: dict[str, Any], structured: dict[str, Any]) -> Output:
    out = _components_output(arguments, structured, [item for item in structured.get("components") or [] if isinstance(item, dict)], single=False)
    missing = structured.get("missing")
    if missing:
        out.scalar("missing", items(missing, cap=50))
    out.more = "get_component(reference=...) for the rest"
    return out


compact.renders("get_components", _components)


def _search_rows(results: Iterable[dict[str, Any]]) -> list[list[Any]]:
    rows = []
    for row in results:
        key = row.get("reference") if row.get("kind") == "component" else row.get("name")
        rows.append([row.get("kind"), key or row.get("reference") or row.get("name"), row.get("value"), row.get("footprint"), row.get("matched"), row.get("field")])
    return rows


def _search(arguments: dict[str, Any], structured: dict[str, Any]) -> Output:
    out = Output()
    _head(out, arguments, structured, query=structured.get("query"))
    results = [row for row in structured.get("results") or [] if isinstance(row, dict)]
    links = [row.get("link") for row in results if row.get("link")]
    out.scalar("link", links[0] if links else None)
    header, rows = _prune(["kind", "name", "value", "footprint", "matched", "field"], _search_rows(results))
    out.table("results", header, rows)
    out.more = "narrow the query"
    return out


compact.renders("find_in_design", _search)


def _nets(arguments: dict[str, Any], structured: dict[str, Any]) -> Output:
    out = Output()
    _head(out, arguments, structured)
    rows: list[list[Any]] = []
    for net in structured.get("nets") or []:
        if not isinstance(net, dict):
            continue
        pins = [
            compact.pin(entry.get("reference"), entry.get("pin"))
            for entry in net.get("pins") or []
            if isinstance(entry, dict)
        ]
        rows.append([net.get("name"), net.get("netClass"), len(pins), items(pins, cap=NET_PINS_SHOWN), items(net.get("aliases") or [])])
    header, shaped = _prune(["name", "class", "pinCount", "pins", "aliases"], rows)
    if len(shaped) > 3 and "class" in header:
        classes = {row[header.index("class")] for row in shaped}
        if classes == {"Default"}:
            index = header.index("class")
            header = header[:index] + header[index + 1 :]
            shaped = [row[:index] + row[index + 1 :] for row in shaped]
    out.table("nets", header, shaped)
    missing = structured.get("missing")
    if missing:
        out.scalar("missing", items(missing, cap=50))
    out.more = "get_net(net=...) for every pin of one net"
    return out


compact.renders("get_nets", _nets)


def _bom(arguments: dict[str, Any], structured: dict[str, Any]) -> Output:
    out = Output()
    out.scalar("rev", compact.revision_line(arguments, structured.get("commit")))
    out.scalar("link", structured.get("link"))
    query = str(arguments.get("query") or "").strip()
    matched_lines = structured.get("matchedLines")
    if query:
        out.scalar("query", query)
    if matched_lines is not None and structured.get("totalLines") is not None:
        out.scalar("total_bom_lines", structured.get("totalLines"))
    parts = compact.bom_parts(structured, refs_cap=BOM_REFS_SHOWN)
    for key, value in parts.scalars:
        out.scalar(key, value)
    table_total = matched_lines if matched_lines is not None else structured.get("totalLines")
    out.table("bom", parts.header, parts.rows, total=table_total, keep=parts.keep)
    if parts.extras:
        out.text("extra", parts.extras)
    cursor = structured.get("nextCursor")
    page = arguments.get("cursor")
    design_key = structured.get("designKey")
    assembly = str(arguments.get("assembly") or "all")
    a_extra = f", assembly={json.dumps(assembly)}" if assembly != "all" else ""
    q_extra = f", query={json.dumps(query, ensure_ascii=False)}" if query else ""
    extras = f"{a_extra}{q_extra}"

    def more(shaped: Output) -> str | None:
        cut = shaped.cut.get("bom")
        if cut:
            if design_key:
                scope = f"bom:{design_key}:{assembly}" + (f":q={query.casefold()}" if query else "")
                start: int | None = 0
                if page:
                    try:
                        start = decode_cursor(str(page), scope)
                    except Exception:
                        start = None
                if start is not None:
                    next_cur = encode_cursor(scope, start + cut[0])
                    hint = f"get_bom(cursor={next_cur}{extras})"
                    return hint if query else f"{hint} or get_bom(query=...{a_extra})"
            return f"get_bom(limit={cut[0]}" + (f", cursor={page}" if page else "") + f"{extras})"
        return f"get_bom(cursor={cursor}{extras})" if cursor else None

    out.more = more
    return out


compact.renders("get_bom", _bom)


# ------------------------------------------------------------ release gates

#: References in one audit finding.
AUDIT_REFS_SHOWN = 40
#: References and nets in one violation row.
VIOLATION_NAMES_SHOWN = 8


def _pending(out: Output, structured: dict[str, Any]) -> bool:
    """A revision whose design data is still being built answers with that, not with an empty result."""

    if structured.get("status") != "pending" or "retryAfterSeconds" not in structured:
        return False
    out.scalar("status", "pending")
    out.line("The design data of this revision is being prepared; call again shortly.")
    return True


def _counts(values: dict[str, Any]) -> str:
    return " ".join(f"{key}={value}" for key, value in values.items())


def _checks(arguments: dict[str, Any], structured: dict[str, Any], tool: str) -> Output:
    out = Output()
    if _pending(out, structured):
        return out
    _head(out, arguments, structured)
    out.scalar("status", structured.get("status"))
    out.scalar("job_id", structured.get("jobId") if structured.get("status") != "completed" else None)
    out.scalar("error", structured.get("error"))
    out.scalar("sources", _counts(structured.get("sources") or {}))
    summary = structured.get("summary")
    if not isinstance(summary, dict):
        if structured.get("status") != "completed":
            out.line("Checks are running; call run_design_checks again, or get_design_checks when done.")
        return out
    if structured.get("status") != "completed" and not structured.get("kinds"):
        out.line("Checks are running; call run_design_checks again, or get_design_checks when done.")
        return out
    out.scalar("total", summary.get("total"), keep=True)
    out.scalar("by_kind", _counts(summary.get("byKind") or {}))
    out.scalar("by_severity", _counts(summary.get("bySeverity") or {}))
    rules = [
        [row.get("kind"), row.get("rule"), *((row.get("bySeverity") or {}).get(name, 0) for name in ("error", "warning", "exclusion"))]
        for row in summary.get("byRule") or []
        if isinstance(row, dict)
    ]
    if rules:
        out.table("rules", ["kind", "rule", "error", "warning", "excluded"], rules, limit=20)
    matched = structured.get("matched")
    if matched is not None and matched != summary.get("total"):
        out.scalar("matched", matched, keep=True)
    rows = []
    for violation in structured.get("violations") or []:
        if not isinstance(violation, dict):
            continue
        x, y = violation.get("x"), violation.get("y")
        rows.append(
            [
                violation.get("kind"),
                violation.get("severity"),
                violation.get("rule"),
                items(violation.get("references") or [], cap=VIOLATION_NAMES_SHOWN),
                items(violation.get("nets") or [], cap=VIOLATION_NAMES_SHOWN),
                f"{compact.number(x)},{compact.number(y)}" if x is not None and y is not None else None,
                violation.get("sheet"),
                violation.get("description"),
            ]
        )
    header, shaped = _prune(["kind", "severity", "rule", "refs", "nets", "at_mm", "sheet", "description"], rows)
    out.table("violations", header, shaped, total=matched, primary=False)
    cursor = structured.get("nextCursor")
    if tool == "get_design_checks":
        out.more = compact.page_more(tool, "violations", arguments, cursor)
    else:
        out.more = lambda shaped_output: "get_design_checks(project_id, severity=…, rule=…, cursor=…)" if cursor or shaped_output.cut else None
    return out


compact.renders("run_design_checks", lambda arguments, structured: _checks(arguments, structured, "run_design_checks"))
compact.renders("get_design_checks", lambda arguments, structured: _checks(arguments, structured, "get_design_checks"))


def _audit(arguments: dict[str, Any], structured: dict[str, Any]) -> Output:
    out = Output()
    if _pending(out, structured):
        return out
    _head(out, arguments, structured)
    out.scalar("assembly", structured.get("assembly"))
    limits = structured.get("limits") or {}
    out.scalar("temp_required_c", _counts({key: compact.number(value) for key, value in limits.items() if value is not None}))
    if not structured.get("placementsAvailable"):
        out.line("No board placements: schematic-to-PCB checks were skipped.")
    out.scalar("counts", _counts(structured.get("counts") or {}))
    out.scalar("stats", _counts({key: value for key, value in (structured.get("stats") or {}).items() if value is not None}))
    out.table(
        "groups",
        ["code", "severity", "findings", "parts"],
        [[row.get("code"), row.get("severity"), row.get("findings"), row.get("parts")] for row in structured.get("groups") or []],
    )
    wanted = str(arguments.get("severity") or "")
    findings = [
        finding
        for finding in structured.get("findings") or []
        if isinstance(finding, dict) and (not wanted or finding.get("severity") == wanted)
    ]
    header, rows = _prune(
        ["severity", "code", "refs", "value", "message"],
        [
            [
                finding.get("severity"),
                finding.get("code"),
                items(finding.get("references") or [], cap=AUDIT_REFS_SHOWN),
                finding.get("value"),
                finding.get("message"),
            ]
            for finding in findings
        ],
    )
    out.table("findings", header, rows)
    hint = "GET /bom/audit holds every finding" if wanted else "audit_bom(project_id, severity=error)"
    out.more = lambda shaped: hint if shaped.cut else None
    return out


compact.renders("audit_bom", _audit)


def _model_diagnostics(arguments: dict[str, Any], structured: dict[str, Any]) -> Output:
    out = Output()
    if _pending(out, structured):
        return out
    _head(out, arguments, structured)
    if not structured.get("boardAvailable"):
        out.line("This revision has no board.")
    out.scalar("models", structured.get("models"), keep=True)
    out.scalar("issues", sum((structured.get("counts") or {}).values()), keep=True)
    out.scalar("by_reason", _counts(structured.get("counts") or {}))
    entries = [entry for entry in structured.get("entries") or [] if isinstance(entry, dict)]
    header, rows = _prune(
        ["ref", "reason", "path", "detail"],
        [[entry.get("reference"), entry.get("reason"), entry.get("raw_path"), entry.get("detail")] for entry in entries],
    )
    out.table("models", header, rows, total=structured.get("matched"))
    out.more = compact.page_more("get_3d_model_diagnostics", "models", arguments, structured.get("nextCursor"))
    return out


compact.renders("get_3d_model_diagnostics", _model_diagnostics)
