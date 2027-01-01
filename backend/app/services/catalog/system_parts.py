"""The catalog facts a System Builder view needs, read in one pass.

Given the MPNs on a system's boards and its device revisions, :func:`gather`
returns, as plain JSON-ready data:

- ``parts``: ``lower(mpn) -> part`` for every MPN that names exactly one active
  part (board connectors and the ``Prism.<conn>.Part`` of each device
  connector), with its category, whether it files as a connector, its mount,
  its datum (or why the datum cannot be read) and, when it has any, its
  datums per footprint (``footprintDatums``, :mod:`footprint_datums`);
- ``devices``: ``component_id|revision_id -> device`` with the stored interface and its
  release-blocking errors, or ``found: False`` when the revision is not on the
  component the system names; ``latestReleased`` is the component's released
  revision, the candidate for a change review;
- ``pairs``: ``"<a>|<b>" -> pair data seen from a`` for every catalog pair
  among those parts, in both directions.

For a system with a harness, ``parts`` also holds the parts the harness names, the
cable-side partners of its connectors, and every contact of the families its housings
take; each harness part has its ``harness`` facts.
"""

from __future__ import annotations

from typing import Any, Iterable

from app.services.catalog import connector_datum, device_interface as di, device_store, footprint_datums, harness_fields, harness_parts, mates
from app.services.catalog.normalization import json_loads

#: A part whose category starts with this (casefolded) files as a connector.
CONNECTOR_CATEGORY = "connector"


_PART_SELECT = """
    SELECT c.id, r.name, r.mpn, r.manufacturer, r.category, r.extra_fields, lower(r.mpn) AS key
    FROM components c JOIN component_revisions r ON r.id = c.current_revision_id
    WHERE c.is_active = 1 AND c.kind = 'part' AND {where}
"""


def _part(row: Any) -> dict[str, Any]:
    extra = json_loads(row["extra_fields"], {})
    datum, datum_error = None, None
    try:
        parsed = connector_datum.part_datum(extra)
        if parsed is not None:
            datum = {"origin": list(parsed.origin), "normal": list(parsed.normal), "key": list(parsed.key)}
    except connector_datum.DatumError as error:
        datum_error = str(error)
    part = {
        **mates.summary(row),
        "category": str(row["category"] or ""),
        "connector": str(row["category"] or "").strip().casefold().startswith(CONNECTOR_CATEGORY),
        "mount": connector_datum.part_mount(extra),
        "datum": datum,
        "datumError": datum_error,
    }
    if (harness := harness_fields.harness_facts(extra)) is not None:
        part["harness"] = harness
    return part


def _unique(rows: Iterable[Any]) -> dict[str, dict[str, Any]]:
    grouped: dict[str, list[Any]] = {}
    for row in rows:
        grouped.setdefault(str(row["key"]), []).append(row)
    # an MPN shared by several parts is ambiguous, as in mates.parts_by_mpn
    return {key: _part(items[0]) for key, items in grouped.items() if len(items) == 1}


def _parts(conn: Any, mpns: Iterable[str]) -> dict[str, dict[str, Any]]:
    wanted = sorted({m.strip().lower() for m in mpns if m and m.strip()})
    if not wanted:
        return {}
    return _unique(conn.execute(_PART_SELECT.format(where="lower(r.mpn) = ANY(%s)"), (wanted,)).fetchall())


def _partners(conn: Any, parts: dict[str, dict[str, Any]]) -> dict[str, dict[str, Any]]:
    """The cable-side parts the catalog pairs with ``parts``."""
    ids = {p["componentId"] for p in parts.values()}
    others = sorted({x for pair in mates.pairs_among(conn, ids) for x in pair} - ids)
    if not others:
        return {}
    found = _unique(conn.execute(_PART_SELECT.format(where="c.id = ANY(%s)"), (others,)).fetchall())
    wired = harness_parts.engine_pinouts(conn, others)
    return {key: part for key, part in found.items()
            if (part.get("harness") or {}).get("role") in ("housing", harness_fields.PREWIRED) or part.get("mount") == "cable" or part["componentId"] in wired}


def _contacts(conn: Any, parts: dict[str, dict[str, Any]]) -> dict[str, dict[str, Any]]:
    """Every contact of a family that one of ``parts`` takes or is of."""
    def family(part: dict[str, Any]) -> str:
        return str((part.get("harness") or {}).get("contactFamily") or "").strip().casefold()

    families = {family(p) for p in parts.values()} - {""}
    if not families:
        return {}
    patterns = [f"%{fam}%" for fam in sorted(families)]
    rows = conn.execute(
        _PART_SELECT.format(where="r.extra_fields LIKE %s AND r.extra_fields ILIKE ANY(%s)"),
        ("%harness_contact_family%", patterns),
    ).fetchall()
    return {key: part for key, part in _unique(rows).items()
            if part.get("harness", {}).get("role") == "contact" and family(part) in families}


def device_key(component_id: str, revision_id: str) -> str:
    """The ``devices`` key of one device source."""
    return f"{component_id}|{revision_id}"


def _devices(conn: Any, sources: Iterable[tuple[str, str]]) -> dict[str, dict[str, Any]]:
    wanted = {(str(c), str(r)) for c, r in sources if c and r}
    if not wanted:
        return {}
    owned = {
        str(row["id"]): str(row["component_id"])
        for row in conn.execute("SELECT id, component_id FROM component_revisions WHERE id = ANY(%s)",
                                (sorted({r for _c, r in wanted}),)).fetchall()
    }
    released = {
        str(row["id"]): str(row["released_revision_id"] or "") or None
        for row in conn.execute("SELECT id, released_revision_id FROM components WHERE id = ANY(%s)",
                                (sorted({c for c, _r in wanted}),)).fetchall()
    }
    real = [r for c, r in wanted if owned.get(r) == c]
    stored = device_store.ensure(conn, real)
    devices: dict[str, dict[str, Any]] = {}
    for component_id, revision_id in wanted:
        key = device_key(component_id, revision_id)
        row = stored.get(revision_id) if owned.get(revision_id) == component_id else None
        if row is None:
            devices[key] = {"found": False, "latestReleased": released.get(component_id)}
            continue
        errors = [f for f in row["findings"] if f["severity"] == di.ERROR] if row["is_device"] else []
        devices[key] = {"found": True, "componentId": component_id, "isDevice": row["is_device"],
                        "interface": row["interface"], "errors": errors,
                        "latestReleased": released.get(component_id)}
    return devices


def gather(conn: Any, *, mpns: Iterable[str], device_sources: Iterable[tuple[str, str]],
           harness_mpns: Iterable[str] | None = None) -> dict[str, Any]:
    """Catalog facts for one system view; ``device_sources`` are ``(component_id, revision_id)``, and
    ``harness_mpns`` the parts its harnesses name, or None when it has no harness."""
    devices = _devices(conn, device_sources)
    device_parts = [c.get("part") or "" for d in devices.values() if d.get("interface")
                    for c in d["interface"].get("connectors") or []]
    if harness_mpns is not None:  # what the devices' own ICDs put on the harness side
        device_parts += [mpn for d in devices.values() if d.get("interface") for c in d["interface"].get("connectors") or []
                         for mpn in (*c.get("matingParts", ()), *c.get("contacts", ()))]
    parts = _parts(conn, [*mpns, *device_parts, *(harness_mpns or ())])
    if harness_mpns is not None:
        parts = {**_partners(conn, parts), **parts}
        parts = {**_contacts(conn, parts), **parts}
    ids = {p["componentId"] for p in parts.values()}
    by_footprint = footprint_datums.engine_datums(conn, ids)
    for part in parts.values():
        if part["componentId"] in by_footprint:
            part["footprintDatums"] = by_footprint[part["componentId"]]
    if harness_mpns is not None:
        sets, pinouts = harness_parts.engine_sets(conn, ids), harness_parts.engine_pinouts(conn, ids)
        for part in parts.values():
            if part["componentId"] in sets:
                part["partSets"] = sets[part["componentId"]]
            if part["componentId"] in pinouts:
                part["pinout"] = pinouts[part["componentId"]]
    pairs = mates.pair_data_among(conn, ids)
    return {"parts": parts, "devices": devices, "pairs": pairs}


__all__ = ["CONNECTOR_CATEGORY", "device_key", "gather"]
