"""What a connector part is usually finished with on a harness: its part sets.

A set is a housing, contacts, seals, cavity plugs and a backshell that belong
together. System Builder offers the sets of the part a harness end mates while the
end has no parts yet; using one copies its MPNs into the harness, so a set changed
later changes no harness.

Stored in ``catalog_harness_parts`` (catalog migration 30), one row per part,
beside the part like its "mates with" pairs and not in a revision: a new set says
nothing new of the connector itself.
"""

from __future__ import annotations

import json
from typing import Any, Iterable, Mapping

#: Most sets a part has, and most contacts or seals a set names.
MAX_SETS = 50
MAX_CHOICES = 20
MAX_TEXT = 120
LISTS = ("contacts", "seals")
SINGLES = ("housing", "plug", "backshell")
FIELDS = ("name", "default", *SINGLES, *LISTS)


class Changed(Exception):
    """Someone else changed the sets since they were read."""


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


def _read(stored: Any) -> list[dict[str, Any]]:
    return json.loads(stored) if isinstance(stored, str) else list(stored or [])


def part_sets(conn: Any, component_id: str) -> dict[str, Any]:
    row = conn.execute(
        "SELECT part_sets, updated_by, updated_at FROM catalog_harness_parts WHERE component_id = %s", (component_id,)
    ).fetchone()
    if row is None:
        return {"items": [], "updatedBy": None, "updatedAt": None}
    return {"items": _read(row["part_sets"]), "updatedBy": str(row["updated_by"]), "updatedAt": str(row["updated_at"])}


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


def engine_sets(conn: Any, component_ids: Iterable[str]) -> dict[str, list[dict[str, Any]]]:
    """Component id → its sets, the default first, for those that have any."""
    ids = sorted(set(component_ids))
    if not ids:
        return {}
    rows = conn.execute(
        "SELECT component_id, part_sets FROM catalog_harness_parts WHERE component_id = ANY(%s) AND part_sets <> '[]'::jsonb", (ids,)
    ).fetchall()
    return {str(row["component_id"]): sorted(_read(row["part_sets"]), key=lambda s: not s.get("default")) for row in rows}


__all__ = ["Changed", "engine_sets", "part_sets", "set_part_sets", "validate_sets"]
