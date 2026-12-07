"""A harness's exchange package for mechanical CAD / Siemens NX (D-H13, HB-6a, Phase 5).

Exports:
- ``harness.json``: full exchange document (connectors, poses, cavities, bundles with 3D
  centerlines & packed ODs, inline patch/breakout/splice nodes, wires, BOM)
- ``components.csv`` & ``connections.csv``: tabular connector & wire lists
- ``centerlines.json`` & ``centerlines.csv``: 3D centerline polylines, bundle ODs, and inline poses
- ``routing.cmp`` & ``routing.hrn``: Siemens NX Routing Electrical component & connection lists
- ``harness_3d.stp``: ISO-10303-21 AP214 3D STEP centerlines & section rings (mm)
"""

from __future__ import annotations

import io
import json
import zipfile
from typing import Any, Mapping

from app.systems import harness_docs
from app.systems.harness_step import build_harness_step

FORMAT = "prism-harness-exchange"
VERSION = 1
FRAME = "system root frame, right-handed, mm; pose z = mating normal, x = key"

COMPONENT_COLUMNS = (
    "end", "ref", "occurrence", "connector", "subport", "status", "board_mpn", "housing", "contact", "backshell",
    "assembly", "origin_x", "origin_y", "origin_z", "normal_x", "normal_y", "normal_z", "key_x", "key_y", "key_z",
)

CENTERLINE_COLUMNS = (
    "bundle", "point_index", "x_mm", "y_mm", "z_mm", "od_mm", "assembly", "covering",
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


def bundles(h: Mapping[str, Any]) -> list[dict[str, Any]]:
    """Each bundle's 3D centerline points, packed OD, covering, and length in system root frame (mm)."""

    out = []
    for b in h.get("bundles") or []:
        section = b.get("section") or {}
        packed = section.get("packedMm")
        points = b.get("pointsMm")
        pts = [[round(float(c), 4) for c in p[:3]] for p in points] if points else []
        cov = b.get("covering")
        out.append({
            "id": b["id"],
            "a": b.get("a"),
            "b": b.get("b"),
            "assembly": b.get("assembly"),
            "length_mm": b.get("usedMm") if b.get("usedMm") is not None else b.get("lengthMm"),
            "routed_mm": b.get("routedMm"),
            "od_mm": round(float(packed), 4) if packed else None,
            "covering": cov.get("kind") if isinstance(cov, Mapping) else None,
            "points_mm": pts,
            "wires": list(b.get("wires") or []),
        })
    return out


def nodes(h: Mapping[str, Any]) -> list[dict[str, Any]]:
    """Inline patch connectors, breakouts, and splices with 3D poses and catalog MPNs."""

    out = []
    for n in h.get("nodes") or []:
        raw_pose = n.get("pose")
        pose = (
            {k: round(float(raw_pose.get(k, 0.0)), 4) for k in ("x", "y", "z", "rx", "ry", "rz")}
            if isinstance(raw_pose, Mapping) and "x" in raw_pose
            else None
        )
        out.append({
            "id": n["id"],
            "kind": n.get("kind"),
            "name": n.get("name"),
            "ways": n.get("ways"),
            "plug": n.get("plug"),
            "receptacle": n.get("receptacle"),
            "mpn": n.get("mpn"),
            "pose": pose,
        })
    return out


def package(h: Mapping[str, Any], *, system_id: str, release: int | None) -> dict[str, Any]:
    """The exchange document for one harness (electrical connectivity + 3D routed geometry)."""

    return {
        "format": FORMAT, "version": VERSION, "system": system_id, "release": release,
        "harness": h["id"], "name": h["name"], "frame": FRAME,
        "connectors": connectors(h), "wires": harness_docs.wire_rows(h), "parts": harness_docs.bom_rows(h),
        "bundles": bundles(h), "nodes": nodes(h),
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


def centerline_rows(document: Mapping[str, Any]) -> list[dict[str, Any]]:
    """Each routed bundle's 3D centerline vertices flattened for CAD point-cloud / spline import."""

    rows = []
    for b in document.get("bundles") or []:
        for idx, pt in enumerate(b.get("points_mm") or []):
            rows.append({
                "bundle": b["id"],
                "point_index": idx,
                "x_mm": pt[0],
                "y_mm": pt[1],
                "z_mm": pt[2],
                "od_mm": b.get("od_mm"),
                "assembly": b.get("assembly"),
                "covering": b.get("covering"),
            })
    return rows


def _nx_token(value: Any, fallback: str = "-") -> str:
    text = str(value).strip() if value is not None else ""
    if not text:
        return fallback
    return f'"{text}"' if any(ch.isspace() for ch in text) else text


def nx_cmp_text(document: Mapping[str, Any]) -> str:
    """Siemens NX Routing Electrical Component List (``.cmp``)."""

    lines = [
        "! KiCAD-Prism Siemens NX Routing Electrical Component List",
        "FORMAT = NX_ROUTING_CMP_V1",
        "HEADER",
        "UNIQUE_ID PART_NAME REF_DES DEVICE_ID COMPONENT_TYPE",
        "DATA",
    ]
    for c in document.get("connectors") or []:
        uid = _nx_token(c.get("end"))
        part = _nx_token(c.get("housing") or c.get("board_mpn") or "CONNECTOR")
        ref = _nx_token(c.get("ref") or c.get("end"))
        occ = _nx_token(c.get("occurrence") or c.get("end"))
        lines.append(f"{uid} {part} {ref} {occ} CONNECTOR")
    for n in document.get("nodes") or []:
        if n.get("kind") == "patch":
            uid = _nx_token(n.get("id"))
            part = _nx_token(n.get("plug") or n.get("receptacle") or "INLINE_PATCH")
            ref = _nx_token(n.get("name") or n.get("id"))
            lines.append(f"{uid} {part} {ref} {uid} INLINE_CONNECTOR")
    return "\n".join(lines) + "\n"


def nx_hrn_text(document: Mapping[str, Any]) -> str:
    """Siemens NX Routing Electrical Connection List (``.hrn``)."""

    lines = [
        "! KiCAD-Prism Siemens NX Routing Electrical Connection List",
        "FORMAT = NX_ROUTING_HRN_V1",
        "HEADER",
        "WIRE_NAME SIGNAL FROM_COMP FROM_PIN TO_COMP TO_PIN GAUGE COLOR LENGTH_MM",
        "DATA",
    ]
    for w in document.get("wires") or []:
        name = _nx_token(w.get("ref") or w.get("wire"))
        sig = _nx_token(w.get("signal"))
        fc = _nx_token(w.get("from_connector") or w.get("from_occurrence"))
        fp = _nx_token(w.get("from_cavity"))
        tc = _nx_token(w.get("to_connector") or w.get("to_occurrence"))
        tp = _nx_token(w.get("to_cavity"))
        awg = _nx_token(f"AWG{w['awg']}" if w.get("awg") is not None else "-")
        col = _nx_token(w.get("colour"))
        length = _nx_token(w.get("length_mm"))
        lines.append(f"{name} {sig} {fc} {fp} {tc} {tp} {awg} {col} {length}")
    return "\n".join(lines) + "\n"


def archive(document: Mapping[str, Any]) -> bytes:
    """Complete NX 3D exchange zip: JSON, CSVs, 3D centerlines, NX ``.cmp``/``.hrn``, and 3D STEP."""

    out = io.BytesIO()
    centerlines_doc = {
        "format": "prism-harness-centerlines",
        "version": 1,
        "frame": document.get("frame", FRAME),
        "harness": document.get("harness"),
        "name": document.get("name"),
        "connectors": [{"end": c["end"], "ref": c["ref"], "pose": c["pose"]} for c in document.get("connectors") or []],
        "nodes": document.get("nodes") or [],
        "bundles": document.get("bundles") or [],
    }
    with zipfile.ZipFile(out, "w", compression=zipfile.ZIP_DEFLATED) as zf:
        zf.writestr("harness.json", json.dumps(document, indent=2) + "\n")
        zf.writestr("connections.csv", harness_docs.csv_text(harness_docs.WIRE_COLUMNS, document["wires"]))
        zf.writestr("components.csv", harness_docs.csv_text(COMPONENT_COLUMNS, component_rows(document)))
        zf.writestr("centerlines.json", json.dumps(centerlines_doc, indent=2) + "\n")
        zf.writestr("centerlines.csv", harness_docs.csv_text(CENTERLINE_COLUMNS, centerline_rows(document)))
        zf.writestr("routing.cmp", nx_cmp_text(document))
        zf.writestr("routing.hrn", nx_hrn_text(document))
        zf.writestr("harness_3d.stp", build_harness_step(document))
    return out.getvalue()
