"""What the catalog knows of a part on a harness beside its fields: its part sets, and its pinout.

A set is a housing, contacts, seals, cavity plugs and a backshell that belong
together. System Builder offers the sets of the part a harness end mates while the
end has no parts yet; using one copies its MPNs into the harness, so a set changed
later changes no harness.

A pinout is the wires a part is bought with: a pre-wired connector's, or with a
pin at both ends a ready-made cable's. System Builder checks the harness against it.

Part sets are stored in ``catalog_harness_parts`` (catalog migration 30), one row per part,
beside the part like its "mates with" pairs and not in a revision. A pinout is under ``pinout``
in a revision's ``interface_json``, as a device's connectors are, so it is versioned, reviewed and
released with the part. Its revision has the harness role it stands for (:func:`pinout_role`).
"""

from __future__ import annotations

import json
import math
from typing import Any, Iterable, Mapping

from app.services.catalog.harness_fields import PREWIRED, READY_MADE
from app.services.catalog.normalization import json_loads

#: Most sets a part has, and most contacts or seals a set names.
MAX_SETS = 50
MAX_CHOICES = 20
MAX_TEXT = 120
LISTS = ("contacts", "seals")
SINGLES = ("housing", "plug", "backshell")
FIELDS = ("name", "default", *SINGLES, *LISTS)
MAX_WIRES = 500
ROLE_FIXED = "Delete the pinout before changing the harness role"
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


def pinout_role(pinout: Mapping[str, Any]) -> str:
    """The harness role of a part with this pinout."""
    return READY_MADE if "to" in pinout["wires"][0] else PREWIRED


def pinout_of(revision: Mapping[str, Any]) -> dict[str, Any] | None:
    """The pinout of a revision row."""
    raw = revision.get("interface_json")
    if not raw or (isinstance(raw, str) and '"pinout"' not in raw):
        return None
    return json_loads(raw, {}).get("pinout")


def with_role(revision: Mapping[str, Any], extra_fields: Mapping[str, str]) -> dict[str, str]:
    """``extra_fields`` for the revision after this one, which keeps its pinout; raises ValueError for another role."""
    pinout = pinout_of(revision)
    if pinout is None:
        return dict(extra_fields)
    role = pinout_role(pinout)
    if extra_fields.get("harness_role") not in (None, "", role):
        raise ValueError(ROLE_FIXED)
    return {**extra_fields, "harness_role": role}


def engine_pinouts(conn: Any, component_ids: Iterable[str]) -> dict[str, dict[str, Any]]:
    """Component id → the pinout of its current revision, for those that have one."""
    ids = sorted(set(component_ids))
    if not ids:
        return {}
    rows = conn.execute(
        "SELECT c.id, r.interface_json FROM components c JOIN component_revisions r ON r.id = c.current_revision_id "
        "WHERE c.id = ANY(%s) AND c.kind = 'part' AND strpos(r.interface_json, '\"pinout\"') > 0", (ids,)
    ).fetchall()
    return {str(row["id"]): pinout for row in rows if (pinout := pinout_of(row))}


def engine_sets(conn: Any, component_ids: Iterable[str]) -> dict[str, list[dict[str, Any]]]:
    """Component id → its sets, the default first, for those that have any."""
    ids = sorted(set(component_ids))
    if not ids:
        return {}
    rows = conn.execute(
        "SELECT component_id, part_sets FROM catalog_harness_parts WHERE component_id = ANY(%s) AND part_sets <> '[]'::jsonb", (ids,)
    ).fetchall()
    return {str(row["component_id"]): sorted(_read(row["part_sets"]), key=lambda s: not s.get("default")) for row in rows}


__all__ = ["ROLE_FIXED", "Changed", "engine_pinouts", "engine_sets", "part_sets", "pinout_of", "pinout_role", "set_part_sets", "validate_pinout", "validate_sets", "with_role"]
