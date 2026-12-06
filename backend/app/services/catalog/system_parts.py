"""The catalog facts a System Builder view needs, read in one pass (System Builder V4, PHASE1-DESIGN §5).

Given the MPNs on a system's boards and its device revisions, :func:`gather`
returns, as plain JSON-ready data:

- ``parts``: ``lower(mpn) -> part`` for every MPN that names exactly one active
  part (board connectors and the ``Prism.<conn>.Part`` of each device
  connector), with its category, whether it files as a connector, its mount,
  its datum (or why the datum cannot be read) and, when it has any, its
  datums per footprint (``footprintDatums``, D61, :mod:`footprint_datums`);
- ``devices``: ``component_id|revision_id -> device`` with the stored interface and its
  release-blocking errors, or ``found: False`` when the revision is not on the
  component the system names; ``latestReleased`` is the component's released
  revision, the candidate for a change review;
- ``pairs``: ``"<a>|<b>" -> pair data seen from a`` for every catalog pair
  among those parts, in both directions;
- harness facts (PHASE2-DESIGN §5): each part's ``harness`` block when it has a
  harness role, the cable-side partners of those parts (housings, or parts whose
  mount is ``cable``) as parts too, and ``contacts``: ``lower(family) -> contact
  MPNs`` for every contact family a housing among them names.
"""

from __future__ import annotations

from typing import Any, Iterable

from app.services.catalog import connector_datum, device_interface as di, device_store, footprint_datums, harness_fields, mates
from app.services.catalog.normalization import json_loads

#: A part whose category starts with this (casefolded) files as a connector (design note §3.1 rule 4).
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
    harness = harness_fields.harness_facts(extra)
    if harness is not None:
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


def _partners(conn: Any, parts: dict[str, dict[str, Any]]) -> list[tuple[str, str]]:
    """Add the catalog partners of ``parts`` that a harness end could use; the pairs found."""
    ids = {p["componentId"] for p in parts.values()}
    found = [(a, b) for a, b in mates.pairs_among(conn, ids) if a in ids or b in ids]
    others = sorted({x for pair in found for x in pair} - ids)
    if others:
        rows = conn.execute(_PART_SELECT.format(where="c.id = ANY(%s)"), (others,)).fetchall()
        for key, part in _unique(rows).items():
            cable_side = (part.get("harness") or {}).get("role") == "housing" or part.get("mount") == "cable"
            if cable_side and key not in parts:
                parts[key] = part
    return found


def _contacts(conn: Any, parts: dict[str, dict[str, Any]]) -> dict[str, list[str]]:
    families = sorted({str(h["contactFamily"]).strip().lower() for p in parts.values()
                       for h in [p.get("harness") or {}] if h.get("role") == "housing" and h.get("contactFamily")})
    if not families:
        return {}
    rows = conn.execute(_PART_SELECT.format(where="r.extra_fields LIKE %s"), ("%harness_contact_family%",)).fetchall()
    contacts: dict[str, set[str]] = {}
    for row in rows:
        facts = harness_fields.harness_facts(json_loads(row["extra_fields"], {})) or {}
        family = str(facts.get("contactFamily") or "").strip().lower()
        if facts.get("role") == "contact" and family in families:
            contacts.setdefault(family, set()).add(str(row["mpn"]))
    return {family: sorted(mpns) for family, mpns in sorted(contacts.items())}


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
        # The model's box keeps suggested harness routes clear of the device (R3).
        box = device_store.model_box(conn, component_id, revision_id, (row["interface"] or {}).get("models") or []) \
            if row["is_device"] else None
        if box is not None:
            devices[key]["modelBoxMm"] = {"minMm": box[0], "maxMm": box[1]}
    return devices


def gather(conn: Any, *, mpns: Iterable[str], device_sources: Iterable[tuple[str, str]]) -> dict[str, Any]:
    """Catalog facts for one system view; ``device_sources`` are ``(component_id, revision_id)``."""
    devices = _devices(conn, device_sources)
    device_parts = [c.get("part") or "" for d in devices.values() if d.get("interface")
                    for c in d["interface"].get("connectors") or []]
    parts = _parts(conn, [*mpns, *device_parts])
    found = _partners(conn, parts)
    ids = {p["componentId"] for p in parts.values()}
    by_footprint = footprint_datums.engine_datums(conn, ids)
    for part in parts.values():
        if part["componentId"] in by_footprint:
            part["footprintDatums"] = by_footprint[part["componentId"]]
    pairs: dict[str, dict[str, Any]] = {}
    for a, b in found:
        if a in ids and b in ids:
            pairs[f"{a}|{b}"] = mates.pair_data(conn, a, b)
            pairs[f"{b}|{a}"] = mates.pair_data(conn, b, a)
    return {"parts": parts, "devices": devices, "pairs": pairs, "contacts": _contacts(conn, parts)}


__all__ = ["CONNECTOR_CATEGORY", "device_key", "gather"]
