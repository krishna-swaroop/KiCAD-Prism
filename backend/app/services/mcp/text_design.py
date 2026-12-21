"""Compact text for the design reads: ``get_component``, ``get_components``, ``find_in_design``, ``get_nets``, ``get_bom``.

Identity (CONVENTIONS): a part is ``REF``, and ``REF[id]`` when the reference is
not unique in the result; a pin is ``REF.PIN``; a net is its name. A viewer link
appears once per result, and the revision is the one handle every follow-up needs.
``get_net`` and ``get_neighborhood`` have their own renderers.
"""

from __future__ import annotations

from typing import Any, Iterable

from app.services.mcp import compact
from app.services.mcp.compact import Output, cell, items

#: A net's pins in one cell: a power rail can have hundreds; ``get_net`` lists them all.
NET_PINS_SHOWN = 40
#: References in one BOM row.
BOM_REFS_SHOWN = 120

#: Symbol fields that are columns or flags of their own, or KiCad bookkeeping.
_FIELD_SKIP = {
    "reference", "value", "footprint", "dnp", "in bom", "sheetfile", "sheetname", "datasheet_", "_source_cad",
}


_BOM_SKIP = {"reference", "sheetfile", "sheetname"}


def _bookkeeping(name: str, *, bom: bool = False) -> bool:
    """A symbol field that is a column or flag of its own, or KiCad's own bookkeeping.

    A BOM row has no column for the value or footprint apart from its fields, so there they stay.
    """

    lowered = name.lower()
    skipped = _BOM_SKIP if bom else _FIELD_SKIP
    return lowered in skipped or lowered.startswith(("kicad_", "ki_", "_"))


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
        out.table("pins", ["pin", "name", "net"], pins) if any(row[1] for row in pins) else out.table(
            "pins", ["pin", "net"], [[row[0], row[2]] for row in pins]
        )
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
    out.more = "get_component(reference) for the rest"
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
    out.more = "get_net(net) for every pin of one net"
    return out


compact.renders("get_nets", _nets)


#: BOM fields that are yes/no flags: ``{field: (column, default)}``; a column prints ``1``/``0``.
_BOM_FLAGS = {"DNP": ("dnp", "0"), "In BOM": ("bom", "1")}
_YES_NO = {"yes": "1", "true": "1", "1": "1", "no": "0", "false": "0", "0": "0"}


def _bom_columns(lines: list[dict[str, Any]], declared: list[str]) -> list[str]:
    """The fields worth a column: in the project's column order, with a value somewhere, no bookkeeping."""

    present: dict[str, set[str]] = {}
    for line in lines:
        for name, value in (line.get("fields") or {}).items():
            if not compact.empty(value) and not _bookkeeping(name, bom=True) and name not in {"Qty", "exclude_from_bom", *_BOM_FLAGS}:
                present.setdefault(name, set()).add(str(value))
    ordered = [name for name in declared if name in present] + [name for name in present if name not in declared]
    return ordered


def _bom_flag(line: dict[str, Any], name: str) -> str:
    """``1`` or ``0``: the line's yes/no field, and the usual value where it has none."""

    value = (line.get("fields") or {}).get(name)
    return _YES_NO.get(str(value).strip().lower(), _BOM_FLAGS[name][1]) if value is not None else _BOM_FLAGS[name][1]


def _bom(arguments: dict[str, Any], structured: dict[str, Any]) -> Output:
    out = Output()
    out.scalar("rev", compact.revision_line(arguments, structured.get("commit")))
    out.scalar("link", structured.get("link"))
    lines = [line for line in structured.get("lines") or [] if isinstance(line, dict)]
    columns = _bom_columns(lines, [str(name) for name in structured.get("columns") or []])
    flags: list[str] = []  # the yes/no fields that differ between lines: a column of 1/0 each
    for name, (label, default) in _BOM_FLAGS.items():
        values = {_bom_flag(line, name) for line in lines}
        if len(values) > 1:
            flags.append(name)
        elif values and values != {default}:
            out.scalar(label, values.pop())  # every line the same, and not the usual: said once
    rows = [
        [line.get("quantity"), items(line.get("references") or [], cap=BOM_REFS_SHOWN)]
        + [_bom_flag(line, name) for name in flags]
        + [cell((line.get("fields") or {}).get(name)) for name in columns]
        for line in lines
    ]
    out.table("bom", ["qty", "refs", *[_BOM_FLAGS[name][0] for name in flags], *columns], rows, total=structured.get("totalLines"))
    cursor = structured.get("nextCursor")
    page = arguments.get("cursor")

    def more(shaped: Output) -> str | None:
        cut = shaped.cut.get("bom")
        if cut:  # a cursor starts after the whole page, so the cut rows need a smaller page
            return f"get_bom(limit={cut[0]}" + (f", cursor={page}" if page else "") + ")"
        return f"get_bom(cursor={cursor})" if cursor else None

    out.more = more
    return out


compact.renders("get_bom", _bom)
