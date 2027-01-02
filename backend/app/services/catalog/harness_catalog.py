"""The catalog seen by harness: which parts are for harnesses, of what type, and how they go together.

A harness part is an ordinary ``part`` component whose harness role is set. It can be released
without a symbol and footprint; one that has them can be placed in KiCad like any other part.
"""

from __future__ import annotations

import math
import re
from typing import Any, Mapping

from app.services.catalog.harness_fields import ROLES, harness_facts, harness_type
from app.services.catalog.harness_parts import pinout_of
from app.services.catalog.normalization import json_loads
from app.services.catalog.revision_kernel import WORKFLOW_STAGES, normalize_workflow_stage

#: How far outside a part's range a wire may be, in gauges, as the engine has it (``size.rs``).
SLACK_AWG = 0.5

_ROLE_PATTERN = rf'"harness_role"\s*:\s*" *({"|".join(ROLES)}) *"'


def has_role(extra_fields_ref: str) -> str:
    """SQL predicate: the revision says what the part is on a harness. The argument is a column reference."""
    return f"{extra_fields_ref} ~ '{_ROLE_PATTERN}'"


def _gauge(text: Any) -> float | None:
    """``22``, or ``2/0`` for the sizes above 1/0."""
    match = re.fullmatch(r"(\d+)/0|(-?\d+(?:\.\d+)?)", str(text or "").strip())
    if match is None:
        return None
    return 1.0 - int(match[1]) if match[1] else float(match[2])


def _as_gauge(mm2: float) -> float:
    return 36.0 - 39.0 * math.log(math.sqrt(mm2 * 4 / math.pi) / 0.127, 92)


def read_size(text: str) -> float:
    """The gauge of a typed wire size, such as ``28 AWG`` or ``0.5 mm²``; raises ValueError."""
    number, unit = re.fullmatch(r"\s*([-\d./]*)\s*(.*?)\s*", text, re.DOTALL).groups()
    if unit.casefold() in ("mm2", "mm²"):
        area = _gauge(number)
        if area is not None and area > 0:
            return _as_gauge(area)
    elif unit.casefold() in ("", "awg") and (gauge := _gauge(number)) is not None:
        return gauge
    raise ValueError("size is a wire size, such as 28 AWG or 0.5 mm²")


def _range(facts: Mapping[str, Any], pinout: Mapping[str, Any] | None) -> tuple[float, float] | None:
    """The thickest and thinnest wire a part takes or has, in gauges; None when it does not say."""
    wires = [g for w in (pinout or {}).get("wires", ()) if (g := float(w["awg"]) if "awg" in w else _as_gauge(w["mm2"]) if "mm2" in w else None) is not None]
    if wires:
        return min(wires), max(wires)
    gauges = [g for key in ("gaugeMinAwg", "gaugeMaxAwg") if (g := _gauge(facts.get(key))) is not None]
    least, most = (None if facts.get(key) is None else _as_gauge(facts[key]) for key in ("areaMinMm2", "areaMaxMm2"))
    # An area alone is the limit it is called; where there is none, the gauges are the limit.
    thick = [*gauges, *([most] if most is not None else [] if gauges or least is None else [-math.inf])]
    thin = [*gauges, *([least] if least is not None else [] if gauges or most is None else [math.inf])]
    return (min(thick), max(thin)) if thick else None


def _takes(span: tuple[float, float] | None, gauge: float) -> bool:
    return span is not None and span[0] - SLACK_AWG <= gauge <= span[1] + SLACK_AWG


def _family(item: Mapping[str, Any]) -> str:
    return str(item["facts"].get("contactFamily") or "").strip().casefold()


_SELECT = """
    SELECT c.id, r.id AS revision_id, r.version, r.name, r.mpn, r.manufacturer, r.description, r.extra_fields,
           r.release_status, r.updated_at, r.created_by
    FROM components c JOIN component_revisions r ON r.id = c.current_revision_id
    WHERE c.is_active = 1 AND c.kind = 'part' AND {where}
    ORDER BY r.updated_at DESC, c.id
"""


def _items(conn: Any, where: str, params: tuple[Any, ...] = ()) -> list[dict[str, Any]]:
    items = []
    for row in conn.execute(_SELECT.format(where=f"{has_role('r.extra_fields')} AND {where}"), params).fetchall():
        extra = json_loads(row["extra_fields"], {})
        kind = harness_type(extra)
        if kind is None:
            continue
        facts = {k: v for k, v in (harness_facts(extra) or {}).items() if k != "role"}
        items.append({
            "componentId": str(row["id"]), "revisionId": str(row["revision_id"]), "revision": int(row["version"]),
            "type": kind, "name": str(row["name"] or ""), "mpn": str(row["mpn"] or ""), "manufacturer": str(row["manufacturer"] or ""),
            "description": str(row["description"] or ""), "facts": facts,
            "workflowStage": normalize_workflow_stage(str(row["release_status"])),
            "updatedAt": str(row["updated_at"]), "createdBy": str(row["created_by"] or ""),
        })
    return items


def _pinouts(conn: Any, items: list[dict[str, Any]]) -> dict[str, dict[str, Any] | None]:
    """Read pinouts only for the revisions that need them, skipping rows without one."""
    ids = [i["revisionId"] for i in items]
    if not ids:
        return {}
    rows = conn.execute(
        "SELECT id, interface_json FROM component_revisions WHERE id = ANY(%s) AND strpos(interface_json, '\"pinout\"') > 0",
        (ids,),
    ).fetchall()
    return {str(row["id"]): pinout_of(row) for row in rows}


def _summary(item: dict[str, Any], pinout: dict[str, Any] | None) -> dict[str, Any]:
    """An item as it is listed: how many wires it comes with, and not each of them."""
    wires = pinout["wires"] if pinout else []
    sizes = list(dict.fromkeys((w.get("awg"), w.get("mm2")) for w in wires if "awg" in w or "mm2" in w))
    return {**item, "wires": len(wires), "lengthMm": (pinout or {}).get("lengthMm"),
            "wireSizes": [{"awg": awg, "mm2": mm2} for awg, mm2 in sizes]}


def search(conn: Any, *, query: str = "", kind: str = "", size: str = "", family: str = "", stage: str = "",
           page: int = 1, page_size: int = 50) -> dict[str, Any]:
    """One page of harness parts, the last changed first, and the families there are to filter by."""
    if kind and kind not in ROLES:
        raise ValueError(f"type is one of {', '.join(ROLES)}")
    if stage and stage not in WORKFLOW_STAGES:
        raise ValueError("Unsupported workflow stage")
    gauge = read_size(size) if size.strip() else None
    everything = _items(conn, "TRUE")
    families = sorted({_family(i): i["facts"]["contactFamily"].strip() for i in everything if _family(i)}.values(), key=str.casefold)
    text = query.strip().casefold()
    wanted = family.strip().casefold()
    found = [
        i for i in everything
        if (not kind or i["type"] == kind) and (not stage or i["workflowStage"] == stage) and (not wanted or _family(i) == wanted)
        and (not text or any(text in i[k].casefold() for k in ("name", "mpn", "manufacturer", "description")))
    ]
    first = (page - 1) * page_size
    if gauge is not None:
        pinouts = _pinouts(conn, found)
        found = [i for i in found if _takes(_range(i["facts"], pinouts.get(i["revisionId"])), gauge)]
        shown = found[first:first + page_size]
    else:
        shown = found[first:first + page_size]
        pinouts = _pinouts(conn, shown)
    return {"items": [_summary(i, pinouts.get(i["revisionId"])) for i in shown], "total": len(found), "page": page, "page_size": page_size,
            "pages": max(1, -(-len(found) // page_size)), "families": families}


#: What goes together when it is of one contact family.
_TOGETHER = {"housing": ("contact", "seal"), "contact": ("housing",), "seal": ("housing",)}


def read(conn: Any, component_id: str) -> dict[str, Any]:
    """The part as a harness part, with the parts of its contact family that go with it; raises LookupError for any other."""
    item = next(iter(_items(conn, "c.id = %s", (component_id,))), None)
    if item is None:
        raise LookupError("Harness part not found")
    partners = _TOGETHER.get(item["type"], ())
    family = _family(item)
    # Most families are one word, so this leaves few to read.
    others = _items(conn, "c.id <> %s AND strpos(lower(r.extra_fields), %s) > 0", (component_id, family)) if partners and family.isascii() and family.isalnum() else \
        _items(conn, "c.id <> %s", (component_id,)) if partners and family else []
    together = sorted((i for i in others if i["type"] in partners and _family(i) == family), key=lambda i: (partners.index(i["type"]), i["mpn"].casefold()))
    pinouts = _pinouts(conn, [item, *together])
    return {**_summary(item, pinouts.get(item["revisionId"])), "goesWith": [_summary(i, pinouts.get(i["revisionId"])) for i in together]}


__all__ = ["has_role", "read", "read_size", "search"]
