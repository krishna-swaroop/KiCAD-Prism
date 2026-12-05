"""A harness's exchange package for mechanical CAD (D-H13, HB-6a).

Prism owns connectivity; Siemens NX owns the harness geometry, routing and
lengths. This lays out what NX needs from a derived view (nothing is derived
here): every port's connector with its parts, cavities and pose, every wire, and
the BOM. The format is neutral JSON, with CSV connection and component lists for
spreadsheets; an NX-native list format waits on EAIT naming the one they import.

A pose is the board connector's mating datum in the system's root frame, in mm:
``origin``, ``normal`` (z, out of the mating face) and ``key`` (x). The harness
connector mates there. It is null while the occurrence is unplaced or the part
has no datum; the view's ``harness.unplaced`` finding names those.
"""

from __future__ import annotations

import io
import json
import zipfile
from typing import Any, Mapping

from app.systems import harness_docs

FORMAT = "prism-harness-exchange"
VERSION = 1
FRAME = "system root frame, right-handed, mm; pose z = mating normal, x = key"

COMPONENT_COLUMNS = (
    "end", "ref", "occurrence", "connector", "subport", "status", "board_mpn", "housing", "contact", "backshell",
    "assembly", "origin_x", "origin_y", "origin_z", "normal_x", "normal_y", "normal_z", "key_x", "key_y", "key_z",
)


def _pose(end: Mapping[str, Any]) -> dict[str, list[float]] | None:
    pose = end.get("pose")
    if not pose:
        return None
    return {k: [float(v) for v in pose[k]] for k in ("origin", "normal", "key")}


def connectors(h: Mapping[str, Any]) -> list[dict[str, Any]]:
    """One entry per port: its connector, parts and accessories, pose, and cavities with their wires and
    each wired cavity's contact."""

    out = []
    for end in h.get("ends") or []:
        bound = end.get("status") != "unbound"
        out.append({
            "end": end["id"],
            "ref": harness_docs.ref(h, end["id"]),
            "occurrence": (end.get("occurrence") or end.get("occ")) if bound else None,
            "connector": end.get("conn") if bound else None,
            "subport": end.get("subport"),
            "status": end.get("status"),
            "board_mpn": end.get("mpn"),
            "housing": end.get("housing"),
            "contact": end.get("contact"),
            "backshell": end.get("backshell"),
            "assembly": end.get("assembly") or None,
            "pose": _pose(end),
            "accessories": [{"kind": a["kind"], "mpn": a["mpn"], "qty": a["qty"]}
                            for a in end.get("accessories") or []],
            "cavities": [{
                "cavity": c["number"], "pin_name": c.get("name"), "net": c.get("net"), "wire": c.get("wire"),
                "contact": (c.get("contact") or end.get("contact")) if c.get("wire") else None,
            } for c in end.get("cavities") or []],
        })
    return out


def package(h: Mapping[str, Any], *, system_id: str, release: int | None) -> dict[str, Any]:
    """The exchange document for one harness."""

    return {
        "format": FORMAT, "version": VERSION, "system": system_id, "release": release,
        "harness": h["id"], "name": h["name"], "frame": FRAME,
        "connectors": connectors(h), "wires": harness_docs.wire_rows(h), "parts": harness_docs.bom_rows(h),
    }


def component_rows(document: Mapping[str, Any]) -> list[dict[str, Any]]:
    """The connectors flattened for CSV: the pose as nine columns, blank when unplaced."""

    rows = []
    for c in document["connectors"]:
        row = {k: c.get(k) for k in COMPONENT_COLUMNS[:11]}
        pose = c.get("pose") or {}
        for name in ("origin", "normal", "key"):
            values = pose.get(name) or [None, None, None]
            row.update({f"{name}_{axis}": v for axis, v in zip("xyz", values)})
        rows.append(row)
    return rows


def archive(document: Mapping[str, Any]) -> bytes:
    """``harness.json``, ``connections.csv`` (the wire list) and ``components.csv`` in one zip."""

    out = io.BytesIO()
    with zipfile.ZipFile(out, "w", compression=zipfile.ZIP_DEFLATED) as zf:
        zf.writestr("harness.json", json.dumps(document, indent=2) + "\n")
        zf.writestr("connections.csv", harness_docs.csv_text(harness_docs.WIRE_COLUMNS, document["wires"]))
        zf.writestr("components.csv", harness_docs.csv_text(COMPONENT_COLUMNS, component_rows(document)))
    return out.getvalue()
