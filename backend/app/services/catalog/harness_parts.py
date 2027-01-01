"""What the catalog knows of a part on a harness: its part sets, and its pinout.

A set is a housing, contacts, seals, cavity plugs and a backshell that belong
together. System Builder offers the sets of the part a harness end mates while the
end has no parts yet; using one copies its MPNs into the harness, so a set changed
later changes no harness.

A pinout is the wires a part is bought with: a pre-wired connector's, or with a
pin at both ends a ready-made cable's. System Builder checks the harness against it.

Both are stored in ``catalog_harness_parts`` (catalog migrations 30 and 31), one row
per part, beside the part like its "mates with" pairs and not in a revision.
"""

from __future__ import annotations

import json
import math
from typing import Any, Iterable, Mapping

#: Most sets a part has, and most contacts or seals a set names.
MAX_SETS = 50
MAX_CHOICES = 20
MAX_TEXT = 120
LISTS = ("contacts", "seals")
SINGLES = ("housing", "plug", "backshell")
FIELDS = ("name", "default", *SINGLES, *LISTS)
MAX_WIRES = 500
WIRE_FIELDS = ("pin", "to", "color", "stripe", "awg", "mm2")


class Changed(Exception):
    """Someone else changed them since they were read."""


def _text(value: Any, what: str) -> str:
    if not isinstance(value, str) or not value.strip():
        raise ValueError(f"{what} must be text")
    text = value.strip()
    if len(text) > MAX_TEXT:
        raise ValueError(f"{what} is at most {MAX_TEXT} characters")
    return text


def validate_sets(sets: Any) -> list[dict[str, Any]]:
    """The sets as stored, in the order given; raises ValueError naming the set and the field."""
    if not isinstance(sets, list):
        raise ValueError("items must be a list of part sets")
    if len(sets) > MAX_SETS:
        raise ValueError(f"a part has at most {MAX_SETS} part sets")
    checked: list[dict[str, Any]] = []
    names: set[str] = set()
    for given in sets:
        if not isinstance(given, Mapping) or set(given) - set(FIELDS):
            raise ValueError(f"a part set has {', '.join(FIELDS)}")
        name = _text(given.get("name"), "a part set's name")
        if name.casefold() in names:
            raise ValueError(f"two part sets are named {name}")
        names.add(name.casefold())
        kept: dict[str, Any] = {"name": name}
        if given.get("default"):
            if any(s.get("default") for s in checked):
                raise ValueError("only one part set is the default")
            kept["default"] = True
        for field in SINGLES:
            if given.get(field) not in (None, ""):
                kept[field] = _text(given[field], f"{name}: {field}")
        for field in LISTS:
            values = given.get(field) or []
            if not isinstance(values, list) or len(values) > MAX_CHOICES:
                raise ValueError(f"{name}: {field} is a list of at most {MAX_CHOICES} part numbers")
            unique = list(dict.fromkeys(_text(v, f"{name}: {field}") for v in values))
            if unique:
                kept[field] = unique
        if not any(field in kept for field in (*SINGLES, *LISTS)):
            raise ValueError(f"{name} has no parts")
        checked.append(kept)
    return checked


def _number(value: Any, what: str, most: float) -> float:
    if isinstance(value, bool) or not isinstance(value, (int, float)) or not math.isfinite(value) or not 0 < value <= most:
        raise ValueError(f"{what} is a number over 0, at most {most:g}")
    return value


def validate_pinout(pinout: Any) -> dict[str, Any] | None:
    """The pinout as stored; None for one without wires. Raises ValueError naming the wire and the field."""
    if pinout is None:
        return None
    if not isinstance(pinout, Mapping) or set(pinout) - {"lengthMm", "wires"}:
        raise ValueError("a pinout has lengthMm, wires")
    wires = pinout.get("wires")
    if not isinstance(wires, list) or len(wires) > MAX_WIRES:
        raise ValueError(f"wires is a list of at most {MAX_WIRES}")
    checked: list[dict[str, Any]] = []
    for n, given in enumerate(wires, 1):
        if not isinstance(given, Mapping) or set(given) - set(WIRE_FIELDS):
            raise ValueError(f"wire {n} has {', '.join(WIRE_FIELDS)}")
        kept = {f: _text(given[f], f"wire {n}: {f}") for f in ("pin", "to", "color", "stripe") if given.get(f) not in (None, "")}
        if "pin" not in kept:
            raise ValueError(f"wire {n} has no pin")
        if given.get("awg") is not None and given.get("mm2") is not None:
            raise ValueError(f"wire {n}: a size is awg or mm2, not both")
        if given.get("awg") is not None:
            if isinstance(given["awg"], bool) or not isinstance(given["awg"], int) or not -3 <= given["awg"] <= 50:
                raise ValueError(f"wire {n}: awg is a whole number from -3 to 50")
            kept["awg"] = given["awg"]
        if given.get("mm2") is not None:
            kept["mm2"] = _number(given["mm2"], f"wire {n}: mm2", 1000)
        checked.append(kept)
    if not checked:
        return None
    cable = "to" in checked[0]
    if any(("to" in w) != cable for w in checked):
        raise ValueError("every wire of a ready-made cable has a pin at both ends, and none of a pre-wired connector")
    runs = [(w["pin"], w.get("to")) for w in checked]
    if len(set(runs)) < len(runs):
        twice = next(r for r in runs if runs.count(r) > 1)
        raise ValueError(f"pin {' to '.join(filter(None, twice))} is there twice")
    length = pinout.get("lengthMm")
    return {**({} if length is None else {"lengthMm": _number(length, "lengthMm", 1_000_000)}), "wires": checked}


def _read(stored: Any) -> list[dict[str, Any]]:
    return json.loads(stored) if isinstance(stored, str) else list(stored or [])


def part_sets(conn: Any, component_id: str) -> dict[str, Any]:
    row = conn.execute(
        "SELECT part_sets, updated_by, updated_at FROM catalog_harness_parts WHERE component_id = %s", (component_id,)
    ).fetchone()
    if row is None:
        return {"items": [], "updatedBy": None, "updatedAt": None}
    return {"items": _read(row["part_sets"]), "updatedBy": str(row["updated_by"]) or None, "updatedAt": str(row["updated_at"]) or None}


def set_part_sets(conn: Any, component_id: str, checked: list[dict[str, Any]], *, seen: str | None, actor: str, now: str) -> bool:
    """Replace the part's sets; False when they already are so. ``seen`` is the ``updatedAt`` they were read with."""
    conn.execute(
        "INSERT INTO catalog_harness_parts (component_id, updated_at) VALUES (%s, '') ON CONFLICT (component_id) DO NOTHING",
        (component_id,))
    row = conn.execute(
        "SELECT part_sets, updated_at FROM catalog_harness_parts WHERE component_id = %s FOR UPDATE", (component_id,)
    ).fetchone()
    if _read(row["part_sets"]) == checked:
        return False
    if str(row["updated_at"]) != (seen or ""):
        raise Changed("Someone else changed these part sets. Read them again.")
    conn.execute(
        "UPDATE catalog_harness_parts SET part_sets = %s::jsonb, updated_by = %s, updated_at = %s WHERE component_id = %s",
        (json.dumps(checked, ensure_ascii=False), actor, now, component_id))
    return True


def _pinout(stored: Any) -> dict[str, Any] | None:
    return json.loads(stored) if isinstance(stored, str) else stored


def pinout(conn: Any, component_id: str) -> dict[str, Any]:
    row = conn.execute(
        "SELECT pinout, pinout_updated_by AS by, pinout_updated_at AS at FROM catalog_harness_parts WHERE component_id = %s", (component_id,)
    ).fetchone()
    stored = _pinout(row["pinout"]) if row else None
    return {"lengthMm": None, "wires": [], **(stored or {}), "updatedBy": (row and str(row["by"])) or None, "updatedAt": (row and str(row["at"])) or None}


def set_pinout(conn: Any, component_id: str, checked: dict[str, Any] | None, *, seen: str | None, actor: str, now: str) -> bool:
    """Replace the part's pinout; False when it already is so. ``seen`` is the ``updatedAt`` it was read with."""
    conn.execute(
        "INSERT INTO catalog_harness_parts (component_id, updated_at) VALUES (%s, '') ON CONFLICT (component_id) DO NOTHING",
        (component_id,))
    row = conn.execute(
        "SELECT pinout, pinout_updated_at AS at FROM catalog_harness_parts WHERE component_id = %s FOR UPDATE", (component_id,)
    ).fetchone()
    if _pinout(row["pinout"]) == checked:
        return False
    if str(row["at"]) != (seen or ""):
        raise Changed("Someone else changed this pinout. Read it again.")
    conn.execute(
        "UPDATE catalog_harness_parts SET pinout = %s::jsonb, pinout_updated_by = %s, pinout_updated_at = %s WHERE component_id = %s",
        (None if checked is None else json.dumps(checked, ensure_ascii=False), actor, now, component_id))
    return True


def engine_pinouts(conn: Any, component_ids: Iterable[str]) -> dict[str, dict[str, Any]]:
    """Component id → its pinout, for those that have one."""
    ids = sorted(set(component_ids))
    if not ids:
        return {}
    rows = conn.execute(
        "SELECT component_id, pinout FROM catalog_harness_parts WHERE component_id = ANY(%s) AND pinout IS NOT NULL", (ids,)
    ).fetchall()
    return {str(row["component_id"]): _pinout(row["pinout"]) for row in rows}


def engine_sets(conn: Any, component_ids: Iterable[str]) -> dict[str, list[dict[str, Any]]]:
    """Component id → its sets, the default first, for those that have any."""
    ids = sorted(set(component_ids))
    if not ids:
        return {}
    rows = conn.execute(
        "SELECT component_id, part_sets FROM catalog_harness_parts WHERE component_id = ANY(%s) AND part_sets <> '[]'::jsonb", (ids,)
    ).fetchall()
    return {str(row["component_id"]): sorted(_read(row["part_sets"]), key=lambda s: not s.get("default")) for row in rows}


__all__ = ["Changed", "engine_pinouts", "engine_sets", "part_sets", "pinout", "set_part_sets", "set_pinout", "validate_pinout", "validate_sets"]
