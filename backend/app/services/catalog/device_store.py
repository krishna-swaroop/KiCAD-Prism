"""Stored device interfaces and "System device" readiness.

``catalog_device_interfaces`` (catalog migration 26) holds one row per revision:
whether its symbol declares device fields, the parsed interface and the
file-only findings (``device_interface``). Rows are written when a revision is
finalized and filled in on read for revisions saved before the table existed,
or by an older parser (``PARSER_VERSION``).

:func:`readiness` adds the warnings that depend on other catalog parts (the
connector part, its datum and position count, the mating part, the pair's gap
and key relation, and the origin against the 3D model's bounds), so they follow
those parts as they change. Only stored errors block a release.
"""

from __future__ import annotations

import json
import math
from pathlib import Path
from typing import Any, Iterable

from app.services.catalog import connector_datum, device_interface as di, device_record, mates, models as catalog_models
from app.services.catalog.normalization import json_loads, utc_now_iso

#: An origin further than this outside the model's bounding box is reported, mm.
ORIGIN_BOX_TOLERANCE_MM = 1.0


def _sources(conn: Any, revision_id: str) -> dict[str, Any] | None:
    row = conn.execute(
        """
        SELECT s.canonical_path AS symbol_path, s.target_name AS symbol_name, f.canonical_path AS footprint_path,
               EXISTS (SELECT 1 FROM revision_assets ra WHERE ra.revision_id = rr.revision_id
                       AND ra.asset_type = '3dmodel') AS has_model
        FROM revision_representations rr
        JOIN assets s ON s.id = rr.symbol_asset_id
        JOIN assets f ON f.id = rr.footprint_asset_id
        WHERE rr.revision_id = %s AND rr.is_default = 1
        LIMIT 1
        """,
        (revision_id,),
    ).fetchone()
    return dict(row) if row else None


def refresh(conn: Any, revision_id: str) -> dict[str, Any]:
    """Read the device's record, or the revision's default symbol and footprint, and store the result; returns the row."""
    recorded = conn.execute(
        """
        SELECT r.interface_json, EXISTS (SELECT 1 FROM revision_assets ra WHERE ra.revision_id = r.id
                                         AND ra.asset_type = '3dmodel') AS has_model
        FROM component_revisions r JOIN components c ON c.id = r.component_id
        WHERE r.id = %s AND c.kind = %s
        """,
        (revision_id, device_record.KIND),
    ).fetchone()
    sources = None if recorded else _sources(conn, revision_id)
    parsed = di.Parsed(False, None, [])
    if recorded:
        parsed = device_record.build(json_loads(recorded["interface_json"], {}), has_model=bool(recorded["has_model"]))
    elif sources and Path(str(sources["symbol_path"])).is_file() and Path(str(sources["footprint_path"])).is_file():
        try:
            parsed = di.parse(symbol_path=Path(str(sources["symbol_path"])), symbol_name=str(sources["symbol_name"] or ""),
                              footprint_path=Path(str(sources["footprint_path"])), has_model=bool(sources["has_model"]))
        except Exception:  # noqa: BLE001 - an unreadable symbol is not a device; KLC reports the file itself
            parsed = di.Parsed(False, None, [])
    row = {"revision_id": revision_id, "is_device": parsed.is_device, "interface": parsed.interface,
           "findings": parsed.findings, "parser_version": di.PARSER_VERSION, "parsed_at": utc_now_iso()}
    conn.execute(
        """
        INSERT INTO catalog_device_interfaces (revision_id, is_device, interface, findings, parser_version, parsed_at)
        VALUES (%s, %s, %s::jsonb, %s::jsonb, %s, %s)
        ON CONFLICT (revision_id) DO UPDATE SET is_device = EXCLUDED.is_device, interface = EXCLUDED.interface,
            findings = EXCLUDED.findings, parser_version = EXCLUDED.parser_version, parsed_at = EXCLUDED.parsed_at
        """,
        (revision_id, parsed.is_device, json.dumps(parsed.interface), json.dumps(parsed.findings),
         di.PARSER_VERSION, row["parsed_at"]),
    )
    return row


def forget(conn: Any, revision_id: str) -> None:
    """Drop a revision's row, to be parsed again on the next read."""
    conn.execute("DELETE FROM catalog_device_interfaces WHERE revision_id = %s", (revision_id,))


def _row(raw: Any) -> dict[str, Any]:
    return {"revision_id": str(raw["revision_id"]), "is_device": bool(raw["is_device"]),
            "interface": json_loads(raw["interface"], None), "findings": json_loads(raw["findings"], []),
            "parser_version": int(raw["parser_version"]), "parsed_at": str(raw["parsed_at"])}


def ensure(conn: Any, revision_ids: Iterable[str]) -> dict[str, dict[str, Any]]:
    """``revision_id -> row``, parsing revisions with no row or an older parser's row."""
    ids = sorted({str(r) for r in revision_ids if r})
    if not ids:
        return {}
    rows = conn.execute("SELECT * FROM catalog_device_interfaces WHERE revision_id = ANY(%s)", (ids,)).fetchall()
    found = {str(r["revision_id"]): _row(r) for r in rows if int(r["parser_version"]) == di.PARSER_VERSION}
    for revision_id in ids:
        if revision_id not in found:
            found[revision_id] = refresh(conn, revision_id)
    return found


def release_errors(conn: Any, revision_id: str) -> list[dict[str, Any]]:
    row = ensure(conn, [revision_id])[revision_id]
    return [f for f in row["findings"] if f["severity"] == di.ERROR] if row["is_device"] else []


def _part_extra_fields(conn: Any, component_id: str) -> dict[str, Any]:
    row = conn.execute(
        "SELECT r.extra_fields FROM components c JOIN component_revisions r ON r.id = c.current_revision_id "
        "WHERE c.id = %s",
        (component_id,),
    ).fetchone()
    return json_loads(row["extra_fields"], {}) if row else {}


def _rotation(axis: int, degrees: float) -> list[list[float]]:
    c, s = math.cos(math.radians(degrees)), math.sin(math.radians(degrees))
    i, j = [(1, 2), (2, 0), (0, 1)][axis]
    m = [[1.0 if r == k else 0.0 for k in range(3)] for r in range(3)]
    m[i][i], m[i][j], m[j][i], m[j][j] = c, -s, s, c
    return m


def placed(point: tuple[float, float, float], model: dict[str, Any]) -> tuple[float, float, float]:
    """A STEP point placed as KiCad places a footprint model, ``T·Rz(−z)·Ry(−y)·Rx(−x)·S``, in footprint
    coordinates (KiCad's 3D frame is Y up, the footprint's Y down)."""
    v = [point[i] * float(model["scale"][i]) for i in range(3)]
    for axis in (0, 1, 2):
        m = _rotation(axis, -float(model["rotate"][axis]))
        v = [sum(m[r][k] * v[k] for k in range(3)) for r in range(3)]
    x, y, z = (v[i] + float(model["offset"][i]) for i in range(3))
    return x, -y, z


def footprint_model(models: list[dict[str, Any]], asset_name: str) -> dict[str, Any] | None:
    """The footprint ``3D model`` that places this STEP: same file name, else the only one."""
    stem = Path(asset_name).stem.lower()
    named = [m for m in models if Path(str(m["file"]).replace("\\", "/")).stem.lower() == stem]
    if len(named) == 1:
        return named[0]
    return models[0] if len(models) == 1 else None


def model_box(conn: Any, component_id: str, revision_id: str,
               models: list[dict[str, Any]]) -> tuple[list[float], list[float]] | None:
    """The first converted STEP's bounding box in footprint coordinates, placed by its footprint model."""
    converter = catalog_models.converter_id()
    for asset in catalog_models.step_assets(conn, component_id, revision_id):
        model = footprint_model(models, str(asset["name"]))
        glb = catalog_models.cached(conn, [catalog_models.glb_key(str(asset["sha256"]), converter)])
        if model is None or not glb:
            continue
        bounds = json_loads(next(iter(glb.values()))["bounds_json"], {})
        lo, hi = bounds.get("minMm"), bounds.get("maxMm")
        if not lo or not hi:
            continue
        points = [placed((x, y, z), model) for x in (lo[0], hi[0]) for y in (lo[1], hi[1]) for z in (lo[2], hi[2])]
        return [min(p[i] for p in points) for i in range(3)], [max(p[i] for p in points) for i in range(3)]
    return None


def outside(point: list[float], box: tuple[list[float], list[float]]) -> float:
    lo, hi = box
    return math.sqrt(sum(max(lo[i] - point[i], 0.0, point[i] - hi[i]) ** 2 for i in range(3)))


def catalog_findings(conn: Any, component_id: str, revision_id: str, interface: dict[str, Any]) -> list[dict]:
    """The warnings that look at other catalog parts and the model bounds."""
    # Datums and gaps are how a symbol's device plugs into a board; an ICD does not give them.
    recorded = not interface.get("symbol")
    connectors = interface.get("connectors") or []
    mpns = [c["part"] for c in connectors if c.get("part")] + [m for c in connectors for m in c.get("matingParts", [])]
    parts = mates.parts_by_mpn(conn, mpns)
    box = model_box(conn, component_id, revision_id, interface.get("models") or [])
    found: list[dict[str, Any]] = []
    for conn_doc in connectors:
        name = conn_doc["name"]
        part = parts.get(conn_doc["part"].lower()) if conn_doc.get("part") else None
        if conn_doc.get("part") and part is None:
            found.append(di.finding("device.part-unresolved", di.WARNING, f"{conn_doc['part']} is not in the catalog", name))
        if part is not None:
            try:
                has_datum = connector_datum.part_datum(_part_extra_fields(conn, part["componentId"])) is not None
            except connector_datum.DatumError:
                has_datum = False
            if not has_datum and not recorded:
                found.append(di.finding("device.part-no-datum", di.WARNING, f"{part['mpn']} has no valid datum", name))
            positions = mates.part_pins(conn, part["componentId"])
            if positions is not None and len(positions) != len(conn_doc.get("pins") or []):
                found.append(di.finding("device.part-pin-count", di.WARNING,
                                        f"{part['mpn']} has {len(positions)} positions, {name} has "
                                        f"{len(conn_doc.get('pins') or [])} pins", name))
        for mpn in conn_doc.get("matingParts") or []:
            mating = parts.get(mpn.lower())
            if mating is None:
                found.append(di.finding("device.mating-part-unresolved", di.WARNING, f"{mpn} is not in the catalog", name))
            elif part is not None and not recorded:
                pair = mates.pair_data(conn, part["componentId"], mating["componentId"])
                if pair is None or pair.get("matedGapMm") is None or not pair.get("keyRelation"):
                    found.append(di.finding("device.pair-incomplete", di.WARNING,
                                            f"{part['mpn']} ↔ {mating['mpn']} has no mated gap or key relation", name))
        if box is not None and conn_doc.get("datum"):
            distance = outside(conn_doc["datum"]["origin"], box)
            if distance > ORIGIN_BOX_TOLERANCE_MM:
                found.append(di.finding("device.origin-off-model", di.WARNING,
                                        f"Origin is {distance:.1f} mm outside the 3D model", name))
    return found


def readiness(conn: Any, component_id: str, revision_id: str) -> dict[str, Any]:
    """The revision's device interface with every finding, stored and catalog-dependent."""
    row = ensure(conn, [revision_id])[revision_id]
    findings = list(row["findings"])
    if row["is_device"] and row["interface"]:
        findings += catalog_findings(conn, component_id, revision_id, row["interface"])
    return {
        "componentId": component_id,
        "revisionId": revision_id,
        "isDevice": row["is_device"],
        "interface": row["interface"],
        "findings": findings,
        "errorCount": sum(1 for f in findings if f["severity"] == di.ERROR),
        "warningCount": sum(1 for f in findings if f["severity"] == di.WARNING),
        "parsedAt": row["parsed_at"],
    }


def search(conn: Any, query: str, *, limit: int, waiting: bool = False) -> list[dict[str, Any]]:
    """Released parts whose released revision is a device with no errors, matching ``query``. With ``waiting``,
    then the devices never released, which have no ``revisionId``: a system cannot take one yet.
    """
    text = f"%{query.strip().lower()}%"
    rows = conn.execute(
        """
        SELECT c.id, c.released_revision_id, r.name, r.mpn, r.manufacturer
        FROM components c JOIN component_revisions r ON r.id = c.released_revision_id
        LEFT JOIN catalog_device_interfaces d ON d.revision_id = r.id AND d.parser_version = %s
        WHERE c.is_active = 1 AND c.released_revision_id <> '' AND r.release_status = 'released'
          AND (d.revision_id IS NULL OR d.is_device)
          AND (lower(r.name) LIKE %s OR lower(r.mpn) LIKE %s OR lower(r.manufacturer) LIKE %s
               OR lower(coalesce(r.description, '')) LIKE %s)
        ORDER BY lower(r.name), c.id
        """,
        (di.PARSER_VERSION, text, text, text, text),
    ).fetchall()
    stored = ensure(conn, [str(r["released_revision_id"]) for r in rows])
    items = []
    for raw in rows:
        row = stored[str(raw["released_revision_id"])]
        if not row["is_device"] or not row["interface"] or any(f["severity"] == di.ERROR for f in row["findings"]):
            continue
        items.append({**mates.summary(dict(raw)), "revisionId": str(raw["released_revision_id"]),
                      "connectors": [c["name"] for c in row["interface"]["connectors"]]})
        if len(items) >= limit:
            return items
    if not waiting:
        return items
    others = conn.execute(
        """
        SELECT c.id, r.name, r.mpn, r.manufacturer
        FROM components c JOIN component_revisions r ON r.id = c.current_revision_id
        WHERE c.is_active = 1 AND c.kind = 'device' AND c.released_revision_id = ''
          AND (lower(r.name) LIKE %s OR lower(r.mpn) LIKE %s OR lower(r.manufacturer) LIKE %s
               OR lower(coalesce(r.description, '')) LIKE %s)
        ORDER BY lower(r.name), c.id LIMIT %s
        """,
        (text, text, text, text, limit - len(items)),
    ).fetchall()
    return items + [{**mates.summary(dict(raw)), "revisionId": None, "connectors": []} for raw in others]


__all__ = ["catalog_findings", "ensure", "footprint_model", "outside", "placed", "readiness", "refresh", "release_errors",
           "search"]
