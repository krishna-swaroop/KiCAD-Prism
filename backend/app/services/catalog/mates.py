"""Catalog "mates with": which parts mate with which.

A pair is stored once with ``part_a < part_b`` and read in both directions.
Only ``part`` components take part. Board connectors are matched to parts by
MPN, case-insensitively, against each part's current revision.
"""

from __future__ import annotations

from functools import lru_cache
import json
import math
from typing import Any, Iterable, Mapping

MPN_FIELDS = ("mpn", "manufacturer_part_number", "mfr_pn", "mfr. no.", "mfr no", "manufacturer part number")
#: How two keys relate when the pair is mated. Symmetric.
KEY_RELATIONS = ("aligned", "opposite", "either")
#: Pair data a caller may set; ``None`` clears one.
PAIR_FIELDS = ("matedGapMm", "matedGapTolMm", "keyRelation", "pinMap")


def ordered(a: str, b: str) -> tuple[str, str]:
    return (a, b) if a < b else (b, a)


def _part_row(conn: Any, component_id: str) -> dict | None:
    row = conn.execute(
        """
        SELECT c.id, c.kind, c.is_active, c.current_revision_id, r.name, r.mpn, r.manufacturer, r.value
        FROM components c LEFT JOIN component_revisions r ON r.id = c.current_revision_id
        WHERE c.id = %s
        """,
        (component_id,),
    ).fetchone()
    return dict(row) if row else None


def summary(row: dict) -> dict[str, Any]:
    return {"componentId": str(row["id"]), "name": str(row.get("name") or ""), "mpn": str(row.get("mpn") or ""),
            "manufacturer": str(row.get("manufacturer") or "")}


def require_modelled(conn: Any, component_id: str) -> dict:
    """An active part or device: what carries STEP models."""
    return require_part(conn, component_id, "only parts and devices carry models", kinds=("part", "device"))


def require_part(conn: Any, component_id: str, refusal: str = "only parts mate with parts",
                 kinds: tuple[str, ...] = ("part",)) -> dict:
    row = _part_row(conn, component_id)
    if row is None or not int(row["is_active"] or 0):
        raise LookupError("Component not found")
    if str(row["kind"] or "part") not in kinds:
        raise ValueError(refusal)
    return row


def _pin_map_from(stored: Any, *, reversed_: bool) -> dict[str, str] | None:
    """The stored ``{part_a pin: part_b pin}`` seen from one side of the pair."""
    if stored is None:
        return None
    mapping = stored if isinstance(stored, dict) else json.loads(stored)
    if reversed_:
        return {str(b): str(a) for a, b in mapping.items()}
    return {str(a): str(b) for a, b in mapping.items()}


def _pair_doc(row: Mapping[str, Any], component_id: str) -> dict[str, Any]:
    """The pair data as seen from ``component_id``: ``pinMap`` maps this part's pins to the partner's."""
    return {
        "matedGapMm": row.get("mated_gap_mm"),
        "matedGapTolMm": row.get("mated_gap_tol_mm"),
        "keyRelation": row.get("key_relation"),
        "pinMap": _pin_map_from(row.get("pin_map"), reversed_=str(row["part_b"]) == component_id),
        "updatedBy": row.get("updated_by"),
        "updatedAt": row.get("updated_at"),
    }


def list_mates(conn: Any, component_id: str) -> list[dict[str, Any]]:
    rows = conn.execute(
        """
        SELECT c.id, r.name, r.mpn, r.manufacturer, m.created_by, m.created_at, m.part_a, m.part_b,
               m.mated_gap_mm, m.mated_gap_tol_mm, m.key_relation, m.pin_map, m.updated_by, m.updated_at
        FROM catalog_mates_with m
        JOIN components c ON c.id = CASE WHEN m.part_a = %s THEN m.part_b ELSE m.part_a END
        LEFT JOIN component_revisions r ON r.id = c.current_revision_id
        WHERE (m.part_a = %s OR m.part_b = %s) AND c.is_active = 1
        ORDER BY lower(coalesce(r.mpn, '')), c.id
        """,
        (component_id, component_id, component_id),
    ).fetchall()
    return [{**summary(dict(row)), "createdBy": str(row["created_by"]), "createdAt": str(row["created_at"]),
             **_pair_doc(dict(row), component_id)}
            for row in rows]


def pair_data(conn: Any, a: str, b: str) -> dict[str, Any] | None:
    """The pair data seen from ``a``, or None when the two parts are not paired."""
    part_a, part_b = ordered(a, b)
    row = conn.execute(
        "SELECT * FROM catalog_mates_with WHERE part_a = %s AND part_b = %s", (part_a, part_b)
    ).fetchone()
    return None if row is None else _pair_doc(dict(row), a)


def validate_pair_data(changes: Mapping[str, Any]) -> dict[str, Any]:
    """The changes, checked; raises ValueError naming the field. ``None`` clears a field."""
    unknown = sorted(set(changes) - set(PAIR_FIELDS))
    if unknown:
        raise ValueError(f"unknown pair field: {', '.join(unknown)}")
    checked: dict[str, Any] = {}
    for name, value in changes.items():
        if value is None:
            checked[name] = None
        elif name in ("matedGapMm", "matedGapTolMm"):
            if isinstance(value, bool) or not isinstance(value, (int, float)) or not math.isfinite(value):
                raise ValueError(f"{name} must be a finite number in mm")
            if name == "matedGapTolMm" and value < 0:
                raise ValueError("matedGapTolMm must not be negative")
            checked[name] = float(value)
        elif name == "keyRelation":
            if value not in KEY_RELATIONS:
                raise ValueError(f"keyRelation must be one of {', '.join(KEY_RELATIONS)}")
            checked[name] = value
        else:
            if not isinstance(value, dict) or not value:
                raise ValueError("pinMap must map this part's pins to the partner's pins")
            if not all(isinstance(k, str) and k and isinstance(v, str) and v for k, v in value.items()):
                raise ValueError("pinMap pins must be non-empty strings")
            if len(set(value.values())) != len(value):
                raise ValueError("pinMap maps two pins to the same partner pin")
            checked[name] = dict(value)
    return checked


_COLUMNS = {"matedGapMm": "mated_gap_mm", "matedGapTolMm": "mated_gap_tol_mm", "keyRelation": "key_relation",
            "pinMap": "pin_map"}


def set_pair_data(conn: Any, a: str, b: str, changes: Mapping[str, Any], *, actor: str, now: str) -> bool:
    """Apply checked ``changes`` (seen from ``a``) to the pair, pairing the parts first if needed.

    Returns True when the pair did not exist and was created.
    """
    if a == b:
        raise ValueError("a part cannot mate with itself")
    created = add(conn, a, b, actor=actor, now=now)
    part_a, _part_b = ordered(a, b)
    assignments, values = [], []
    for name, value in changes.items():
        if name == "pinMap" and value is not None:
            stored = value if a == part_a else {partner: own for own, partner in value.items()}
            value = json.dumps(stored, sort_keys=True)
        assignments.append(f"{_COLUMNS[name]} = %s")
        values.append(value)
    conn.execute(
        f"UPDATE catalog_mates_with SET {', '.join([*assignments, 'updated_by = %s', 'updated_at = %s'])}"
        " WHERE part_a = %s AND part_b = %s",
        (*values, actor, now, *ordered(a, b)),
    )
    return created


def add(conn: Any, a: str, b: str, *, actor: str, now: str) -> bool:
    """Record the pair; False when it already existed."""
    if a == b:
        raise ValueError("a part cannot mate with itself")
    part_a, part_b = ordered(a, b)
    inserted = conn.execute(
        "INSERT INTO catalog_mates_with (part_a, part_b, created_by, created_at) VALUES (%s, %s, %s, %s)"
        " ON CONFLICT DO NOTHING RETURNING part_a",
        (part_a, part_b, actor, now),
    ).fetchone()
    return inserted is not None


def remove(conn: Any, a: str, b: str) -> bool:
    part_a, part_b = ordered(a, b)
    return conn.execute(
        "DELETE FROM catalog_mates_with WHERE part_a = %s AND part_b = %s RETURNING part_a", (part_a, part_b)
    ).fetchone() is not None


def parts_by_mpn(conn: Any, mpns: Iterable[str]) -> dict[str, dict[str, Any]]:
    """``lower(mpn) -> part summary`` for active parts; an MPN shared by several parts is left out (ambiguous)."""
    wanted = sorted({m.strip().lower() for m in mpns if m and m.strip()})
    if not wanted:
        return {}
    rows = conn.execute(
        """
        SELECT c.id, r.name, r.mpn, r.manufacturer, lower(r.mpn) AS key
        FROM components c JOIN component_revisions r ON r.id = c.current_revision_id
        WHERE c.is_active = 1 AND c.kind = 'part' AND lower(r.mpn) = ANY(%s)
        """,
        (wanted,),
    ).fetchall()
    found: dict[str, list[dict]] = {}
    for row in rows:
        found.setdefault(str(row["key"]), []).append(dict(row))
    return {key: summary(items[0]) for key, items in found.items() if len(items) == 1}


def pairs_among(conn: Any, component_ids: Iterable[str]) -> set[tuple[str, str]]:
    ids = sorted(set(component_ids))
    if not ids:
        return set()
    rows = conn.execute(
        "SELECT part_a, part_b FROM catalog_mates_with WHERE part_a = ANY(%s) OR part_b = ANY(%s)", (ids, ids)
    ).fetchall()
    return {(str(r["part_a"]), str(r["part_b"])) for r in rows}


def pair_data_among(conn: Any, component_ids: Iterable[str]) -> dict[str, dict[str, Any]]:
    """Both directions (`a|b` and `b|a`) of pair data for every mate pair whose ends are both in `component_ids`."""
    ids = sorted(set(component_ids))
    if not ids:
        return {}
    rows = conn.execute(
        "SELECT * FROM catalog_mates_with WHERE part_a = ANY(%s) AND part_b = ANY(%s)", (ids, ids)
    ).fetchall()
    out: dict[str, dict[str, Any]] = {}
    for raw in rows:
        row = dict(raw)
        a, b = str(row["part_a"]), str(row["part_b"])
        out[f"{a}|{b}"] = _pair_doc(row, a)
        out[f"{b}|{a}"] = _pair_doc(row, b)
    return out


def _natural(pin: str) -> tuple:
    head = pin.rstrip("0123456789")
    tail = pin[len(head):]
    return (head, int(tail) if tail else -1, pin)


def symbol_record(path: Any, name: str) -> tuple[str, dict[str, str], list[dict[str, str]]]:
    """The name, properties and pins of ``name`` in a ``.kicad_sym`` (else of its first symbol).

    Each pin is ``{number, name, type}``, once per number. The catalog's one
    kicad_monkey site reads it (R2); System Builder's device parser uses it.
    """
    from pathlib import Path

    from kicad_monkey.kicad_symbol_lib import KiCadSymbolLib

    library = KiCadSymbolLib.from_file(Path(path))
    symbol = (library.get_symbol(name) if name else None) or library.get_symbol(library.symbol_names()[0])
    properties = {str(p.key): str(p.value) for p in symbol.properties}
    pins: dict[str, dict[str, str]] = {}
    for pin in symbol.get_all_pins():
        number = str(pin.number or "").strip()
        if number and number not in pins:
            kind = getattr(pin.electrical_type, "value", pin.electrical_type)
            pins[number] = {"number": number, "name": str(pin.name or ""), "type": str(kind or "")}
    return str(symbol.name), properties, list(pins.values())


def footprint_record(path: Any) -> tuple[str, list[dict[str, Any]], list[dict[str, Any]]]:
    """The name, pads and 3D model placements of a ``.kicad_mod``.

    Pads are ``{number, x, y}`` in the footprint's library frame (mm), once per
    number; models are each 3D model placement ``{file, offset, rotate, scale}``.
    """
    from pathlib import Path

    from kicad_monkey import kicad_pcb_footprint, kicad_sexpr

    path = Path(path)
    footprint = kicad_pcb_footprint.Footprint.from_sexp(kicad_sexpr.parse_sexp(path.read_text(encoding="utf-8")))
    pads: dict[str, dict[str, Any]] = {}
    for pad in footprint.pads:
        number = str(pad.number or "").strip()
        if number and number not in pads:
            x, y = float(pad.at_x or 0.0), float(pad.at_y or 0.0)
            if math.isfinite(x) and math.isfinite(y):
                pads[number] = {"number": number, "x": round(x, 4), "y": round(y, 4)}
    models = [{"file": str(model.path), "offset": list(model.offset), "rotate": list(model.rotate),
               "scale": list(model.scale)} for model in footprint.models]
    return str(footprint.library_link or path.stem), list(pads.values()), models


@lru_cache(maxsize=2048)
def _cached_asset_pins(
    asset_type: str, sha256: str, target_name: str, canonical_path: str, mtime_ns: int, size: int,
) -> tuple[str, ...] | None:
    """Pin numbers of one symbol or footprint asset; invalidated automatically if sha256, path, mtime or size changes."""
    try:
        if asset_type == "symbol":
            items = symbol_record(canonical_path, target_name)[2]
        else:
            items = footprint_record(canonical_path)[1]
    except Exception:  # an unreadable asset leaves the pins unknown
        return None
    numbers = {item["number"] for item in items}
    return tuple(sorted(numbers, key=_natural)) if numbers else None


def parts_pins(conn: Any, component_ids: Iterable[str]) -> dict[str, list[str] | None]:
    """``component_id -> pin numbers`` in natural order (None when it has neither) in one batched query."""
    from pathlib import Path

    ids = sorted({str(c) for c in component_ids if c})
    if not ids:
        return {}
    rows = conn.execute(
        """
        SELECT c.id AS component_id, a.asset_type, a.canonical_path, a.target_name, a.sha256
        FROM components c JOIN revision_assets ra ON ra.revision_id = c.current_revision_id
        JOIN assets a ON a.id = ra.asset_id
        WHERE c.id = ANY(%s) AND a.asset_type IN ('symbol', 'footprint')
        ORDER BY c.id, a.asset_type DESC, a.id
        """,
        (ids,),
    ).fetchall()
    out: dict[str, list[str] | None] = {cid: None for cid in ids}
    for row in rows:
        cid = str(row["component_id"])
        if out[cid] is not None:
            continue
        path = Path(str(row["canonical_path"]))
        try:
            st = path.stat()
        except OSError:
            continue
        pins = _cached_asset_pins(
            str(row["asset_type"]), str(row["sha256"] or ""), str(row["target_name"] or ""),
            str(path), st.st_mtime_ns, st.st_size,
        )
        if pins:
            out[cid] = list(pins)
    return out


def part_pins(conn: Any, component_id: str) -> list[str] | None:
    """The part's pin numbers from its symbol (else its footprint pads), natural order; None when it has neither.

    A mating housing (CONTRACTS_P2 §17.2) replaces a Generic block's pins with these.
    """
    return parts_pins(conn, [component_id]).get(component_id)
