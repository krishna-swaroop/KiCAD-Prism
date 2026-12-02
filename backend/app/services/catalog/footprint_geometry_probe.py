"""Measure one library footprint with KiCad's own geometry.

This module is the subprocess side of ``footprint_geometry``. It loads the
footprint with ``pcbnew`` and prints one JSON document with the measurements:
the courtyard state on each side, the distance from each pad and from the body
to the courtyard, and the pad centers and sizes that the pitch calculation
uses. It applies no limit and makes no finding; the parent does that.

``pcbnew`` runs only here, in its own process. It is a native module that can
end the process instead of raising: for example, ``Outline(0)`` on an empty
courtyard set kills the interpreter. Thus every courtyard read checks
``OutlineCount()`` first, and the parent treats a crash as a failed check.

All lengths in the output are millimetres. Coordinates are in the footprint
frame: a library footprint loads at the origin with orientation 0.
"""

from __future__ import annotations

import json
import math
import sys
from typing import Any

#: The maximum distance between an arc and the segments that replace it, in nm.
ARC_ERROR_NM = 1000

_PAD_TYPES = {
    "PTH": "thru_hole",
    "SMD": "smd",
    "CONN": "connect",
    "NPTH": "np_thru_hole",
}

_PAD_SHAPES = {
    "CIRCLE": "circle",
    "RECT": "rect",
    "RECTANGLE": "rect",
    "OVAL": "oval",
    "TRAPEZOID": "trapezoid",
    "ROUNDRECT": "roundrect",
    "CHAMFERED_RECT": "chamfered_rect",
    "CUSTOM": "custom",
}


def _enum_name(pcbnew: Any, prefix: str, value: int) -> str:
    for name in dir(pcbnew):
        if name.startswith(prefix) and getattr(pcbnew, name) == value:
            return name[len(prefix):]
    return str(value)


def _mm(pcbnew: Any, value: float) -> float:
    return round(pcbnew.ToMM(int(round(value))), 4)


def _chain_distance_sq(a: Any, b: Any) -> int:
    """Smallest squared distance between two chains that do not cross.

    The minimum distance between two polylines that do not intersect is at a
    vertex of one of them, so the vertices of each chain against the other
    chain give the exact value.
    """
    best: int | None = None
    for first, second in ((a, b), (b, a)):
        for index in range(first.PointCount()):
            value = second.SquaredDistance(first.CPoint(index), True)
            if best is None or value < best:
                best = value
    return best if best is not None else 0


def _outlines(polyset: Any) -> list[Any]:
    return [polyset.Outline(index) for index in range(polyset.OutlineCount())]


def _arc_points(pcbnew: Any, center: Any, radius: float, start_deg: float, sweep_deg: float) -> list[Any]:
    if radius <= 0:
        return [pcbnew.VECTOR2I(int(center.x), int(center.y))]
    ratio = max(-1.0, min(1.0, 1.0 - ARC_ERROR_NM / radius))
    step = 2 * math.acos(ratio) if ratio < 1.0 else math.pi / 180
    count = max(2, math.ceil(abs(math.radians(sweep_deg)) / step) + 1)
    points = []
    for index in range(count):
        angle = math.radians(start_deg + sweep_deg * index / (count - 1))
        points.append(
            pcbnew.VECTOR2I(
                int(round(center.x + radius * math.cos(angle))),
                int(round(center.y + radius * math.sin(angle))),
            )
        )
    return points


def _shape_chain(pcbnew: Any, shape: Any) -> Any | None:
    """The centerline of one graphic shape as a line chain."""
    kind = shape.GetShape()
    chain = pcbnew.SHAPE_LINE_CHAIN()
    if kind == pcbnew.SHAPE_T_SEGMENT:
        chain.Append(shape.GetStart())
        chain.Append(shape.GetEnd())
    elif kind in (pcbnew.SHAPE_T_RECT, pcbnew.SHAPE_T_RECTANGLE):
        for corner in shape.GetRectCorners():
            chain.Append(corner)
        chain.SetClosed(True)
    elif kind == pcbnew.SHAPE_T_CIRCLE:
        for point in _arc_points(pcbnew, shape.GetCenter(), shape.GetRadius(), 0.0, 360.0):
            chain.Append(point)
        chain.SetClosed(True)
    elif kind == pcbnew.SHAPE_T_ARC:
        center = shape.GetCenter()
        start = shape.GetStart()
        start_deg = math.degrees(math.atan2(start.y - center.y, start.x - center.x))
        for point in _arc_points(
            pcbnew, center, shape.GetRadius(), start_deg, shape.GetArcAngle().AsDegrees()
        ):
            chain.Append(point)
    elif kind == pcbnew.SHAPE_T_POLY:
        polyset = shape.GetPolyShape()
        if polyset.OutlineCount() == 0:
            return None
        chain = polyset.Outline(0)
    elif kind == pcbnew.SHAPE_T_BEZIER:
        for point in shape.GetBezierPoints():
            chain.Append(point)
    else:
        return None
    return chain if chain.PointCount() else None


def _graphic_shapes(footprint: Any, layer: int) -> list[Any]:
    return [
        item.Cast()
        for item in footprint.GraphicalItems()
        if item.GetClass() == "PCB_SHAPE" and item.GetLayer() == layer
    ]


def _graphic_chains(pcbnew: Any, footprint: Any, layer: int) -> list[Any]:
    chains = []
    for shape in _graphic_shapes(footprint, layer):
        chain = _shape_chain(pcbnew, shape)
        if chain is not None:
            chains.append(chain)
    return chains


def _graphics_on(footprint: Any, layer: int) -> bool:
    return any(item.GetLayer() == layer for item in footprint.GraphicalItems())


def _bounds_add(bounds: list[float] | None, x: float, y: float) -> list[float]:
    if bounds is None:
        return [x, y, x, y]
    return [min(bounds[0], x), min(bounds[1], y), max(bounds[2], x), max(bounds[3], y)]


def _chain_points(chain: Any) -> list[Any]:
    return [chain.CPoint(index) for index in range(chain.PointCount())]


def _distance_to(lines: list[Any], chains: list[Any]) -> int | None:
    values = [_chain_distance_sq(chain, line) for chain in chains for line in lines]
    return min(values) if values else None


def _polyset(pcbnew: Any, chains: list[Any]) -> Any:
    polyset = pcbnew.SHAPE_POLY_SET()
    for chain in chains:
        polyset.NewOutline()
        for point in _chain_points(chain):
            polyset.Append(int(point.x), int(point.y))
    return polyset


def _outside_area(pcbnew: Any, area: Any, courtyard: Any) -> bool:
    """True when part of ``area`` is not inside the courtyard area.

    The test is on areas, not on vertices: copper that bridges a notch in the
    courtyard, or two courtyard outlines, has all its vertices inside but is
    not inside. KiCad's courtyard area is a few micrometres inside the drawn
    lines, so copper that touches a line counts as outside, as it must.
    """
    rest = pcbnew.SHAPE_POLY_SET(area)
    rest.BooleanSubtract(courtyard)
    return rest.Area() > 0


def _closed_contours(pcbnew: Any, footprint: Any, layer: int) -> list[Any]:
    """The closed outlines that the graphics on ``layer`` make.

    Rectangles, circles and polygons are closed. Lines and arcs are joined end
    to end; only the loops count. An open mark (a pin 1 line, for example) is
    not a body outline, also when it touches one.
    """
    closed: list[Any] = []
    open_paths: list[list[tuple[int, int]]] = []
    for shape in _graphic_shapes(footprint, layer):
        chain = _shape_chain(pcbnew, shape)
        if chain is None:
            continue
        if chain.IsClosed():
            closed.append(chain)
            continue
        open_paths.append([(int(p.x), int(p.y)) for p in _chain_points(chain)])

    for path in _closed_paths(open_paths):
        chain = pcbnew.SHAPE_LINE_CHAIN()
        for x, y in path[:-1]:
            chain.Append(pcbnew.VECTOR2I(x, y))
        chain.SetClosed(True)
        closed.append(chain)
    return closed


Point = tuple[int, int]


def _closed_paths(paths: list[list[Point]]) -> list[list[Point]]:
    """The closed loops that open paths make when joined at their ends.

    Each path is an edge between its two end nodes; ends nearer than
    ``ARC_ERROR_NM`` are one node. Dangling branches (an open mark that
    touches a body outline, for example) are removed first, so they cannot
    hide the loop. Each returned path starts and ends at the same point.
    """
    nodes: list[Point] = []

    def node(point: Point) -> int:
        for index, other in enumerate(nodes):
            if abs(point[0] - other[0]) <= ARC_ERROR_NM and abs(point[1] - other[1]) <= ARC_ERROR_NM:
                return index
        nodes.append(point)
        return len(nodes) - 1

    loops: list[list[Point]] = []
    edges: dict[int, tuple[int, int, list[Point]]] = {}
    for path in paths:
        if len(path) < 2:
            continue
        a, b = node(path[0]), node(path[-1])
        if a == b:
            if len(path) > 2:
                loops.append(path)
            continue
        edges[len(edges)] = (a, b, path)

    def incident(at: int) -> list[int]:
        return [key for key, (a, b, _) in edges.items() if at in (a, b)]

    while edges:
        # Remove dangling branches: an edge with a free end is in no loop.
        pruned = True
        while pruned:
            pruned = False
            for key, (a, b, _) in list(edges.items()):
                if len(incident(a)) < 2 or len(incident(b)) < 2:
                    del edges[key]
                    pruned = True
        if not edges:
            break
        # Every node now has two or more edges, so a walk that never reuses
        # an edge comes back to a node it passed: that part is a loop.
        start = edges[next(iter(edges))][0]
        visited_nodes = [start]
        walked: list[int] = []
        at = start
        while True:
            key = next(k for k in incident(at) if k not in walked)
            a, b, _ = edges[key]
            walked.append(key)
            at = b if at == a else a
            if at in visited_nodes:
                first = visited_nodes.index(at)
                cycle = walked[first:]
                break
            visited_nodes.append(at)
        loop_start = at
        loop: list[Point] = [nodes[loop_start]]
        cursor = loop_start
        for key in cycle:
            a, b, path = edges[key]
            points = path if cursor == a else list(reversed(path))
            loop.extend(points[1:])
            cursor = b if cursor == a else a
        loops.append(loop)
        for key in cycle:
            del edges[key]
    return loops


def _pad_record(pcbnew: Any, pad: Any, copper: int, sides: list[str]) -> dict[str, Any]:
    size = pad.GetSize(copper)
    position = pad.GetPosition()
    return {
        "number": str(pad.GetNumber()),
        "type": _PAD_TYPES.get(_enum_name(pcbnew, "PAD_ATTRIB_", pad.GetAttribute()), "smd"),
        "shape": _PAD_SHAPES.get(_enum_name(pcbnew, "PAD_SHAPE_", pad.GetShape(copper)), "custom"),
        "x": _mm(pcbnew, position.x),
        "y": _mm(pcbnew, position.y),
        "size_x": _mm(pcbnew, size.x),
        "size_y": _mm(pcbnew, size.y),
        "rotation": round(pad.GetOrientationDegrees() % 360.0, 4),
        "sides": sides,
        "courtyard_distance": None,
        "inside": True,
        "measured": False,
    }


def measure(pcbnew: Any, footprint: Any) -> dict[str, Any]:
    """Measure a loaded footprint. The footprint must belong to a board.

    Each side is measured against its own courtyard. Copper on a side without
    a closed courtyard is not measured: KLC F5.3 asks for a back courtyard
    only when the part needs one, and a thermal land on the back of a front
    part does not. A footprint without any closed courtyard is a KLC F5.3
    error already.
    """
    footprint.BuildCourtyardCaches()
    sides = {
        "front": (pcbnew.F_CrtYd, pcbnew.F_Fab, pcbnew.F_Cu),
        "back": (pcbnew.B_CrtYd, pcbnew.B_Fab, pcbnew.B_Cu),
    }
    # The courtyard cache gives the closed area, for the state and the inside
    # test. KiCad builds it a few micrometres inside the drawn lines, so the
    # distances use the drawn lines themselves.
    areas: dict[str, Any] = {}
    courtyard_lines: dict[str, list[Any]] = {}
    states: dict[str, str] = {}
    for side, (courtyard_layer, _fab, _copper) in sides.items():
        polyset = footprint.GetCourtyard(courtyard_layer)
        if polyset.OutlineCount():
            areas[side] = polyset
            states[side] = "closed"
        elif _graphics_on(footprint, courtyard_layer):
            states[side] = "open"
        else:
            states[side] = "missing"
        courtyard_lines[side] = _graphic_chains(pcbnew, footprint, courtyard_layer)

    bounds: list[float] | None = None
    pads: list[dict[str, Any]] = []
    for pad in footprint.Pads():
        layers = pad.GetLayerSet()
        pad_sides = [side for side in sides if layers.Contains(sides[side][2])]
        if not pad_sides:
            # A pad without copper (an aperture on F.Paste only, for example)
            # is not part of the courtyard or pitch rules.
            pads.append(_pad_record(pcbnew, pad, pcbnew.F_Cu, []))
            continue
        record = _pad_record(pcbnew, pad, sides[pad_sides[0]][2], pad_sides)
        distance: int | None = None
        for side in pad_sides:
            # A padstack can have other copper on each side.
            polygon = pad.GetEffectivePolygon(sides[side][2], pcbnew.ERROR_OUTSIDE)
            chains = _outlines(polygon)
            for chain in chains:
                for point in _chain_points(chain):
                    bounds = _bounds_add(bounds, point.x, point.y)
            if side not in areas:
                continue
            record["measured"] = True
            if _outside_area(pcbnew, polygon, areas[side]):
                record["inside"] = False
                continue
            value = _distance_to(courtyard_lines[side], chains)
            if value is not None and (distance is None or value < distance):
                distance = value
        if record["inside"] and distance is not None:
            record["courtyard_distance"] = _mm(pcbnew, math.sqrt(distance))
        pads.append(record)

    body_distance: int | None = None
    body_inside = True
    body_measured = False
    body_bounds: list[float] | None = None
    for side, (_courtyard_layer, fab_layer, _copper) in sides.items():
        contours = _closed_contours(pcbnew, footprint, fab_layer)
        for chain in contours:
            for point in _chain_points(chain):
                body_bounds = _bounds_add(body_bounds, point.x, point.y)
        if not contours or side not in areas:
            continue
        body_measured = True
        if _outside_area(pcbnew, _polyset(pcbnew, contours), areas[side]):
            body_inside = False
            continue
        value = _distance_to(courtyard_lines[side], contours)
        if value is not None and (body_distance is None or value < body_distance):
            body_distance = value

    def size(box: list[float] | None) -> dict[str, float] | None:
        if box is None:
            return None
        return {"width": _mm(pcbnew, box[2] - box[0]), "height": _mm(pcbnew, box[3] - box[1])}

    return {
        "kicad_version": str(pcbnew.Version()),
        # The copper extent, and the closed body outline (None without one).
        "bounds": size(bounds) or {"width": 0.0, "height": 0.0},
        "body_bounds": size(body_bounds),
        "courtyard": {
            "front": states["front"],
            "back": states["back"],
            "body_measured": body_measured,
            "body_distance": (
                _mm(pcbnew, math.sqrt(body_distance)) if body_inside and body_distance is not None else None
            ),
            "body_inside": body_inside,
        },
        "pads": pads,
    }


def _main(argv: list[str]) -> int:
    """Subprocess entry point. Runs inside the KiCad runtime, never in the API process."""
    if len(argv) != 2:
        print("usage: footprint_geometry_probe <library.pretty> <name>", file=sys.stderr)
        return 2
    library, name = argv

    import pcbnew  # noqa: PLC0415 - deliberately loaded only in this subprocess

    # A footprint must belong to a board; pcbnew can crash on an orphan.
    board = pcbnew.CreateEmptyBoard()
    # Round pad shapes become polygons outside the true copper, within this
    # error, so the clearance is never more than the real clearance.
    board.GetDesignSettings().m_MaxError = ARC_ERROR_NM
    footprint = pcbnew.FootprintLoad(library, name)
    if footprint is None:
        print(f"could not load footprint {name}", file=sys.stderr)
        return 3
    board.Add(footprint)
    print(json.dumps(measure(pcbnew, footprint), sort_keys=True))
    return 0


if __name__ == "__main__":
    raise SystemExit(_main(sys.argv[1:]))
