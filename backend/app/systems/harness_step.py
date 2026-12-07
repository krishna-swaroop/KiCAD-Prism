"""Pure-Python ISO-10303-21 (STEP AP214) 3D harness geometry writer (Phase 5).

Emits deterministic STEP wireframe geometry (3D ``POLYLINE`` centerlines + circular
cross-section ``CIRCLE`` rings at bundle endpoints and inline connector stations, in
millimetres) with zero native OCCT dependencies so Siemens NX, SolidWorks, and FreeCAD
can import the routed 3D harness paths directly.
"""

from __future__ import annotations

import math
from typing import Any, Mapping, Sequence


def _step_str(value: str) -> str:
    return "'" + value.replace("'", "''") + "'"


def _unit_vec(v: Sequence[float], fallback: tuple[float, float, float]) -> tuple[float, float, float]:
    length = math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2])
    if length < 1e-9:
        return fallback
    return (v[0] / length, v[1] / length, v[2] / length)


def _ortho_ref(z: tuple[float, float, float]) -> tuple[float, float, float]:
    cand = (1.0, 0.0, 0.0) if abs(z[0]) < 0.9 else (0.0, 1.0, 0.0)
    # cross(cand, z)
    cx = cand[1] * z[2] - cand[2] * z[1]
    cy = cand[2] * z[0] - cand[0] * z[2]
    cz = cand[0] * z[1] - cand[1] * z[0]
    return _unit_vec((cx, cy, cz), (1.0, 0.0, 0.0))


class _StepBuilder:
    def __init__(self) -> None:
        self._lines: list[str] = []
        self._next = 1

    def add(self, entity: str) -> int:
        eid = self._next
        self._next += 1
        self._lines.append(f"#{eid}={entity};")
        return eid

    def point(self, x: float, y: float, z: float, name: str = "") -> int:
        return self.add(f"CARTESIAN_POINT({_step_str(name)},({x:.4f},{y:.4f},{z:.4f}))")

    def direction(self, x: float, y: float, z: float, name: str = "") -> int:
        return self.add(f"DIRECTION({_step_str(name)},({x:.6f},{y:.6f},{z:.6f}))")

    def circle_ring(self, center: Sequence[float], tangent: Sequence[float], radius_mm: float, name: str) -> int:
        z = _unit_vec(tangent, (0.0, 0.0, 1.0))
        x = _ortho_ref(z)
        pt = self.point(center[0], center[1], center[2])
        d_z = self.direction(*z)
        d_x = self.direction(*x)
        axis = self.add(f"AXIS2_PLACEMENT_3D('',#{pt},#{d_z},#{d_x})")
        return self.add(f"CIRCLE({_step_str(name)},#{axis},{max(radius_mm, 0.25):.4f})")

    def finish(self, *, name: str) -> str:
        header = (
            "ISO-10303-21;\n"
            "HEADER;\n"
            f"FILE_DESCRIPTION(('Prism 3D Routed Harness Centerlines & Sections'),'2;1');\n"
            f"FILE_NAME({_step_str(name + '.stp')},'2026-01-01T00:00:00',('KiCAD-Prism'),('KiCAD-Prism'),"
            "'prism-harness-step-v1','KiCAD-Prism','');\n"
            "FILE_SCHEMA(('AUTOMOTIVE_DESIGN { 1 0 10303 214 1 1 1 1 }'));\n"
            "ENDSEC;\n"
            "DATA;\n"
        )
        return header + "\n".join(self._lines) + "\nENDSEC;\nEND-ISO-10303-21;\n"


def build_harness_step(document: Mapping[str, Any]) -> str:
    """Serialize routed bundle centerlines and section rings as an ISO-10303-21 STEP file (mm)."""

    b = _StepBuilder()
    harness_name = str(document.get("name") or document.get("harness") or "harness")
    app = b.add("APPLICATION_CONTEXT('automotive design')")
    b.add(f"APPLICATION_PROTOCOL_DEFINITION('international standard','automotive_design',2000,#{app})")
    pctx = b.add(f"PRODUCT_CONTEXT('',#{app},'mechanical')")
    prod = b.add(f"PRODUCT({_step_str(harness_name)},{_step_str(harness_name)},'',(#{pctx}))")
    pdf = b.add(f"PRODUCT_DEFINITION_FORMATION('','',#{prod})")
    pdctx = b.add(f"PRODUCT_DEFINITION_CONTEXT('part definition',#{app},'design')")
    pdef = b.add(f"PRODUCT_DEFINITION('design','',#{pdf},#{pdctx})")
    pds = b.add(f"PRODUCT_DEFINITION_SHAPE('','',#{pdef})")

    u_len = b.add("(LENGTH_UNIT()NAMED_UNIT(*)SI_UNIT(.MILLI.,.METRE.))")
    u_ang = b.add("(NAMED_UNIT(*)PLANE_ANGLE_UNIT()SI_UNIT($,.RADIAN.))")
    u_sol = b.add("(NAMED_UNIT(*)SI_UNIT($,.STERADIAN.)SOLID_ANGLE_UNIT())")
    unc = b.add(f"UNCERTAINTY_MEASURE_WITH_UNIT(LENGTH_MEASURE(0.01),#{u_len},'distance_accuracy_value','mm')")
    gctx = b.add(
        f"(GEOMETRIC_REPRESENTATION_CONTEXT(3)GLOBAL_UNCERTAINTY_ASSIGNED_CONTEXT((#{unc}))"
        f"GLOBAL_UNIT_ASSIGNED_CONTEXT((#{u_len},#{u_ang},#{u_sol}))"
        "REPRESENTATION_CONTEXT('System Root','3D'))"
    )
    origin = b.point(0.0, 0.0, 0.0, "Origin")
    dz = b.direction(0.0, 0.0, 1.0)
    dx = b.direction(1.0, 0.0, 0.0)
    world_axis = b.add(f"AXIS2_PLACEMENT_3D('World',#{origin},#{dz},#{dx})")

    curve_ids: list[int] = []
    for bundle in document.get("bundles") or []:
        pts = bundle.get("points_mm") or []
        if len(pts) < 2:
            continue
        bid = str(bundle.get("id") or "bundle")
        od_mm = float(bundle.get("od_mm") or 3.0)
        radius = od_mm / 2.0
        pt_ids = [b.point(float(p[0]), float(p[1]), float(p[2])) for p in pts]
        ref_list = ",".join(f"#{pid}" for pid in pt_ids)
        curve_ids.append(b.add(f"POLYLINE({_step_str(f'CL_{bid}')},({ref_list}))"))
        # Emit circular cross-section rings at start and end so NX sees the packed bundle OD.
        t_start = [float(pts[1][k]) - float(pts[0][k]) for k in range(3)]
        t_end = [float(pts[-1][k]) - float(pts[-2][k]) for k in range(3)]
        curve_ids.append(b.circle_ring([float(v) for v in pts[0]], t_start, radius, f"OD_{bid}_START"))
        curve_ids.append(b.circle_ring([float(v) for v in pts[-1]], t_end, radius, f"OD_{bid}_END"))

    for node in document.get("nodes") or []:
        pose = node.get("pose")
        if not pose:
            continue
        nid = str(node.get("id") or "node")
        kind = str(node.get("kind") or "node")
        radius = 4.5 if kind == "patch" else 2.0
        curve_ids.append(
            b.circle_ring([float(pose["x"]), float(pose["y"]), float(pose["z"])], (1.0, 0.0, 0.0), radius, f"{kind.upper()}_{nid}")
        )

    rep_items = [world_axis]
    if curve_ids:
        curve_refs = ",".join(f"#{cid}" for cid in curve_ids)
        gset = b.add(f"GEOMETRIC_CURVE_SET('Harness_Centerlines',({curve_refs}))")
        rep_items.append(gset)
    items_ref = ",".join(f"#{rid}" for rid in rep_items)
    shape_rep = b.add(f"GEOMETRICALLY_BOUNDED_WIREFRAME_SHAPE_REPRESENTATION({_step_str(harness_name)},({items_ref}),#{gctx})")
    b.add(f"SHAPE_DEFINITION_REPRESENTATION(#{pds},#{shape_rep})")
    return b.finish(name=str(document.get("harness") or "harness"))
