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
from app.services.catalog.workflow_policy import LEGACY_WORKFLOW_STAGE_MAP

#: How far outside a part's range a wire may be, in gauges, as the engine has it (``size.rs``).
SLACK_AWG = 0.5

_ROLES_SQL = ", ".join(f"'{role}'" for role in ROLES)
#: Every Unicode whitespace character Python's ``str.strip()`` removes, for Postgres ``btrim``.
_SQL_WS = (
    "E'\\u0009\\u000a\\u000b\\u000c\\u000d\\u001c\\u001d\\u001e\\u001f\\u0020\\u0085\\u00a0"
    "\\u1680\\u2000\\u2001\\u2002\\u2003\\u2004\\u2005\\u2006\\u2007\\u2008\\u2009\\u200a"
    "\\u2028\\u2029\\u202f\\u205f\\u3000'"
)
#: Prefix length indexed for contact families (at most 800 UTF-8 bytes, well below Postgres's 2,704-byte btree cap).
_FAMILY_INDEX_LEN = 200


def _field_expr(extra_fields_ref: str, key: str) -> str:
    return (
        f"COALESCE(CASE WHEN strpos({extra_fields_ref}, '\"{key}\"') > 0 "
        f"THEN prism_extra_field({extra_fields_ref}, '{key}') END, '')"
    )


def role_expr(extra_fields_ref: str) -> str:
    """SQL expression: trimmed ``harness_role`` from ``extra_fields`` JSON, or empty string."""
    return f"btrim({_field_expr(extra_fields_ref, 'harness_role')}, {_SQL_WS})"


def family_raw_expr(extra_fields_ref: str) -> str:
    """SQL expression: trimmed ``harness_contact_family`` from ``extra_fields`` JSON."""
    return f"btrim({_field_expr(extra_fields_ref, 'harness_contact_family')}, {_SQL_WS})"


def family_expr(extra_fields_ref: str) -> str:
    """SQL expression: trimmed, lowercased ``harness_contact_family`` from ``extra_fields`` JSON."""
    return f"lower({family_raw_expr(extra_fields_ref)})"


def family_index_expr(extra_fields_ref: str) -> str:
    """SQL expression: bounded prefix of ``family_expr`` indexed in ``idx_revisions_harness_family``."""
    return f"left({family_expr(extra_fields_ref)}, {_FAMILY_INDEX_LEN})"


def has_role(extra_fields_ref: str) -> str:
    """SQL predicate: the revision says what the part is on a harness. The argument is a column reference."""
    return f"{role_expr(extra_fields_ref)} IN ({_ROLES_SQL})"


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
           r.release_status, r.updated_at, r.created_by, r.interface_json
    FROM components c JOIN component_revisions r ON r.id = c.current_revision_id
    WHERE c.is_active = 1 AND c.kind = 'part' AND {where}
    ORDER BY r.updated_at DESC, c.id
"""


def _row_to_item(row: Any, *, load_pinout: bool = True) -> dict[str, Any] | None:
    extra = json_loads(row["extra_fields"], {})
    kind = harness_type(extra)
    if kind is None:
        return None
    facts = {k: v for k, v in (harness_facts(extra) or {}).items() if k != "role"}
    return {
        "componentId": str(row["id"]), "revisionId": str(row["revision_id"]), "revision": int(row["version"]),
        "type": kind, "name": str(row["name"] or ""), "mpn": str(row["mpn"] or ""), "manufacturer": str(row["manufacturer"] or ""),
        "description": str(row["description"] or ""), "facts": facts, "pinout": pinout_of(row) if load_pinout else None,
        "workflowStage": normalize_workflow_stage(str(row["release_status"])),
        "updatedAt": str(row["updated_at"]), "createdBy": str(row["created_by"] or ""),
    }


def _items(conn: Any, where: str, params: tuple[Any, ...] = (), *, tail: str = "", tail_params: tuple[Any, ...] = ()) -> list[dict[str, Any]]:
    sql = _SELECT.format(where=f"{has_role('r.extra_fields')} AND {where}") + (f" {tail}" if tail else "")
    items = []
    for row in conn.execute(sql, (*params, *tail_params)).fetchall():
        item = _row_to_item(row)
        if item is not None:
            items.append(item)
    return items


def _families(conn: Any) -> tuple[list[str], dict[str, list[str]]]:
    """Distinct contact families across active harness parts (and each casefold's lower() forms) without reading ``interface_json``."""
    raw = family_raw_expr("r.extra_fields")
    fam = family_expr("r.extra_fields")
    fam_idx = family_index_expr("r.extra_fields")
    rows = conn.execute(
        f"""
        SELECT DISTINCT ON ({fam}) {raw} AS family
        FROM components c JOIN component_revisions r ON r.id = c.current_revision_id
        WHERE c.is_active = 1 AND c.kind = 'part' AND {has_role('r.extra_fields')} AND {fam_idx} <> ''
        ORDER BY {fam}, r.updated_at ASC, c.id DESC
        """
    ).fetchall()
    shown: dict[str, str] = {}
    by_casefold: dict[str, set[str]] = {}
    for r in rows:
        value = str(r["family"])
        key = value.casefold()
        shown[key] = value
        by_casefold.setdefault(key, set()).add(value.lower())
    return sorted(shown.values(), key=str.casefold), {k: sorted(v) for k, v in by_casefold.items()}


def _summary(item: dict[str, Any]) -> dict[str, Any]:
    """An item as it is listed: how many wires it comes with, and not each of them."""
    pinout = item["pinout"]
    wires = pinout["wires"] if pinout else []
    sizes = list(dict.fromkeys((w.get("awg"), w.get("mm2")) for w in wires if "awg" in w or "mm2" in w))
    return {**{k: v for k, v in item.items() if k != "pinout"},
            "wires": len(wires), "lengthMm": (pinout or {}).get("lengthMm"),
            "wireSizes": [{"awg": awg, "mm2": mm2} for awg, mm2 in sizes]}


def _stage_values(stage: str) -> list[str]:
    return [stage, *(raw for raw, canonical in LEGACY_WORKFLOW_STAGE_MAP.items() if canonical == stage and raw != stage)]


def _matching_text_ids(conn: Any, where: str, params: tuple[Any, ...], text: str) -> list[str]:
    """Component ids matching ``text`` under full Python ``str.casefold()``, reading only the four text columns."""
    rows = conn.execute(
        f"""
        SELECT c.id, r.name, r.mpn, r.manufacturer, r.description
        FROM components c JOIN component_revisions r ON r.id = c.current_revision_id
        WHERE c.is_active = 1 AND c.kind = 'part' AND {has_role('r.extra_fields')} AND {where}
        ORDER BY r.updated_at DESC, c.id
        """,
        params,
    ).fetchall()
    return [
        str(row["id"]) for row in rows
        if any(text in str(row[k] or "").casefold() for k in ("name", "mpn", "manufacturer", "description"))
    ]


def search(conn: Any, *, query: str = "", kind: str = "", size: str = "", family: str = "", stage: str = "",
           page: int = 1, page_size: int = 50) -> dict[str, Any]:
    """One page of harness parts, the last changed first, and the families there are to filter by."""
    if kind and kind not in ROLES:
        raise ValueError(f"type is one of {', '.join(ROLES)}")
    if stage and stage not in WORKFLOW_STAGES:
        raise ValueError("Unsupported workflow stage")
    gauge = read_size(size) if size.strip() else None
    families, family_lowers = _families(conn)
    text = query.strip().casefold()
    wanted = family.strip().casefold()
    clauses: list[str] = ["TRUE"]
    params: list[Any] = []
    if kind:
        clauses.append(f"{role_expr('r.extra_fields')} = %s")
        params.append(kind)
    if stage:
        clauses.append(f"lower(btrim(r.release_status, {_SQL_WS})) = ANY(%s)")
        params.append(_stage_values(stage))
    if wanted:
        lowers = sorted(set(family_lowers.get(wanted, ())) | {wanted})
        clauses.append(f"{family_index_expr('r.extra_fields')} = ANY(%s) AND {family_expr('r.extra_fields')} = ANY(%s)")
        params.extend(([v[:_FAMILY_INDEX_LEN] for v in lowers], lowers))
    where = " AND ".join(clauses)
    first = (page - 1) * page_size
    if text:
        matched_ids = _matching_text_ids(conn, where, tuple(params), text)
        if gauge is None:
            total = len(matched_ids)
            page_ids = matched_ids[first:first + page_size]
            page_items = _items(conn, "c.id = ANY(%s)", (page_ids,)) if page_ids else []
            return {"items": [_summary(i) for i in page_items], "total": total, "page": page, "page_size": page_size,
                    "pages": max(1, -(-total // page_size)), "families": families}
        candidates = _items(conn, "c.id = ANY(%s)", (matched_ids,)) if matched_ids else []
        found = [i for i in candidates if _takes(_range(i["facts"], i["pinout"]), gauge)]
        return {"items": [_summary(i) for i in found[first:first + page_size]], "total": len(found), "page": page, "page_size": page_size,
                "pages": max(1, -(-len(found) // page_size)), "families": families}
    if gauge is None:
        total = int(conn.execute(
            f"SELECT COUNT(*) AS n FROM components c JOIN component_revisions r ON r.id = c.current_revision_id "
            f"WHERE c.is_active = 1 AND c.kind = 'part' AND {has_role('r.extra_fields')} AND {where}",
            tuple(params),
        ).fetchone()["n"])
        page_items = _items(conn, where, tuple(params), tail="LIMIT %s OFFSET %s", tail_params=(page_size, first)) if first < total else []
        return {"items": [_summary(i) for i in page_items], "total": total, "page": page, "page_size": page_size,
                "pages": max(1, -(-total // page_size)), "families": families}
    candidates = _items(conn, where, tuple(params))
    found = [i for i in candidates if _takes(_range(i["facts"], i["pinout"]), gauge)]
    return {"items": [_summary(i) for i in found[first:first + page_size]], "total": len(found), "page": page, "page_size": page_size,
            "pages": max(1, -(-len(found) // page_size)), "families": families}


#: What goes together when it is of one contact family.
_TOGETHER = {"housing": ("contact", "seal"), "contact": ("housing",), "seal": ("housing",)}


def read(conn: Any, component_id: str) -> dict[str, Any]:
    """The part as a harness part, with the parts of its contact family that go with it; raises LookupError for any other."""
    item = next(iter(_items(conn, "c.id = %s", (component_id,))), None)
    if item is None:
        raise LookupError("Harness part not found")
    partners = _TOGETHER.get(item["type"], ())
    raw_family = str(item["facts"].get("contactFamily") or "").strip()
    family = raw_family.casefold()
    if partners and family:
        if raw_family.lower() == family:
            others = _items(
                conn,
                f"c.id <> %s AND {family_index_expr('r.extra_fields')} = %s AND {family_expr('r.extra_fields')} = %s "
                f"AND {role_expr('r.extra_fields')} = ANY(%s)",
                (component_id, family[:_FAMILY_INDEX_LEN], family, list(partners)),
            )
        else:
            others = _items(conn, f"c.id <> %s AND {role_expr('r.extra_fields')} = ANY(%s)", (component_id, list(partners)))
    else:
        others = []
    together = sorted((i for i in others if i["type"] in partners and _family(i) == family), key=lambda i: (partners.index(i["type"]), i["mpn"].casefold()))
    return {**_summary(item), "goesWith": [_summary(i) for i in together]}


__all__ = ["family_expr", "family_index_expr", "family_raw_expr", "has_role", "read", "read_size", "role_expr", "search"]
