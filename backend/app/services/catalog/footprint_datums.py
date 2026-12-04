"""A connector part's datum per footprint (System Builder V4, D61).

A datum is written in its footprint's library frame (:mod:`connector_datum`), but
one MPN is often drawn with different footprints on different boards, whose
origins differ. A part may therefore carry a datum per footprint: it wins over
the part datum for a board connector placed with that footprint, and the part
datum stays the fallback.

Stored in ``catalog_footprint_datums`` (catalog migration 26), one row per part
and footprint, beside the part like its "mates with" pair data, not in a
revision: the footprint, not the revision, decides which datum applies. The
three texts use the part datum's grammar and checks, perpendicularity included.

**Keys.** A key is the footprint id as the board's system-interface projection
names it (``Component.footprint``, KiCad's ``Lib:Name``), or the name alone. The
engine matches a board footprint against the keys by its full id first, then a
key that is only its name, then the one key whose name after the colon is the
same, so a board that renamed its library still matches. Several such keys are
ambiguous and match none (``prism_systems::sources::Part::footprint_datum``).
"""

from __future__ import annotations

from typing import Any, Iterable, Mapping

from app.services.catalog import connector_datum

#: Longest footprint id accepted, and most footprints one request may change.
MAX_FOOTPRINT = 255
MAX_CHANGES = 200
TEXTS = ("origin", "normal", "key")


def footprint_key(text: Any) -> str:
    """A footprint key, checked: ``Lib:Name`` or ``Name``; raises ValueError naming the problem."""

    if not isinstance(text, str):
        raise ValueError("a footprint is text")
    value = text.strip()
    if not value:
        raise ValueError("a footprint is required")
    if len(value) > MAX_FOOTPRINT:
        raise ValueError(f"a footprint is at most {MAX_FOOTPRINT} characters")
    if any(char in value for char in "\r\n\t"):
        raise ValueError(f"footprint {value!r} has a control character")
    parts = value.split(":")
    if len(parts) > 2 or not all(part.strip() for part in parts):
        raise ValueError(f"footprint {value!r} is not Lib:Name or Name")
    return value


def validate_changes(changes: Mapping[Any, Any]) -> dict[str, dict[str, str] | None]:
    """``{footprint: {origin, normal, key} | None}``, checked; ``None`` removes one.

    Raises ValueError naming the footprint and the field, with the part datum's messages.
    """

    if not isinstance(changes, Mapping):
        raise ValueError("datums maps each footprint to its datum")
    if len(changes) > MAX_CHANGES:
        raise ValueError(f"at most {MAX_CHANGES} footprints per request")
    checked: dict[str, dict[str, str] | None] = {}
    for raw, value in changes.items():
        footprint = footprint_key(raw)
        if footprint in checked:
            raise ValueError(f"footprint {footprint} is given twice")
        if value is None:
            checked[footprint] = None
            continue
        if not isinstance(value, Mapping) or set(value) - set(TEXTS):
            raise ValueError(f"footprint {footprint}: a datum has origin, normal and key")
        texts = {name: str(value.get(name) or "").strip() for name in TEXTS}
        missing = [name for name in TEXTS if not texts[name]]
        if missing:
            raise ValueError(f"footprint {footprint}: missing {', '.join(missing)}")
        try:
            connector_datum.datum(texts["origin"], texts["normal"], texts["key"])
        except connector_datum.DatumError as error:
            raise ValueError(f"footprint {footprint}: {error}") from None
        checked[footprint] = texts
    return checked


def _item(row: Mapping[str, Any]) -> dict[str, Any]:
    return {"footprint": str(row["footprint"]), "origin": str(row["origin"]), "normal": str(row["normal"]),
            "key": str(row["datum_key"]), "updatedBy": str(row["updated_by"] or ""),
            "updatedAt": str(row["updated_at"] or "")}


def list_datums(conn: Any, component_id: str) -> list[dict[str, Any]]:
    """The part's footprint datums as stored, in footprint order."""

    rows = conn.execute(
        "SELECT * FROM catalog_footprint_datums WHERE component_id = %s ORDER BY footprint", (component_id,)
    ).fetchall()
    return [_item(row) for row in rows]


def apply(conn: Any, component_id: str, checked: Mapping[str, dict[str, str] | None], *, actor: str,
          now: str) -> list[str]:
    """Write :func:`validate_changes` output; the footprints that changed, in order."""

    changed: list[str] = []
    for footprint, texts in sorted(checked.items()):
        if texts is None:
            cursor = conn.execute(
                "DELETE FROM catalog_footprint_datums WHERE component_id = %s AND footprint = %s",
                (component_id, footprint))
            if getattr(cursor, "rowcount", 1):
                changed.append(footprint)
            continue
        current = conn.execute(
            "SELECT origin, normal, datum_key FROM catalog_footprint_datums WHERE component_id = %s AND footprint = %s",
            (component_id, footprint)).fetchone()
        if current and (current["origin"], current["normal"], current["datum_key"]) == (
                texts["origin"], texts["normal"], texts["key"]):
            continue
        conn.execute(
            """
            INSERT INTO catalog_footprint_datums
                (component_id, footprint, origin, normal, datum_key, updated_by, updated_at)
            VALUES (%s, %s, %s, %s, %s, %s, %s)
            ON CONFLICT (component_id, footprint) DO UPDATE SET
                origin = EXCLUDED.origin, normal = EXCLUDED.normal, datum_key = EXCLUDED.datum_key,
                updated_by = EXCLUDED.updated_by, updated_at = EXCLUDED.updated_at
            """,
            (component_id, footprint, texts["origin"], texts["normal"], texts["key"], actor, now),
        )
        changed.append(footprint)
    return changed


def engine_datums(conn: Any, component_ids: Iterable[str]) -> dict[str, dict[str, dict[str, Any]]]:
    """``component_id -> footprint -> {"datum": ...} | {"datumError": ...}`` as the engine reads it."""

    ids = sorted({str(c) for c in component_ids if c})
    if not ids:
        return {}
    rows = conn.execute(
        "SELECT * FROM catalog_footprint_datums WHERE component_id = ANY(%s) ORDER BY component_id, footprint",
        (ids,)).fetchall()
    found: dict[str, dict[str, dict[str, Any]]] = {}
    for row in rows:
        try:
            parsed = connector_datum.datum(str(row["origin"]), str(row["normal"]), str(row["datum_key"]))
            entry: dict[str, Any] = {"datum": {"origin": list(parsed.origin), "normal": list(parsed.normal),
                                               "key": list(parsed.key)}}
        except connector_datum.DatumError as error:
            entry = {"datumError": str(error)}
        found.setdefault(str(row["component_id"]), {})[str(row["footprint"])] = entry
    return found


__all__ = ["MAX_CHANGES", "MAX_FOOTPRINT", "apply", "engine_datums", "footprint_key", "list_datums",
           "validate_changes"]
