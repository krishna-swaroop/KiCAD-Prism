"""The size of each part's case, from its 3D model in the commit's design bundle.

The thermal run cools a case by its own size (engine sim-adr-0026). A GLB's
JSON header holds the bounds of every surface, so no mesh is decoded. Leads
are left out: a case is the surfaces that reach near the model's top, seen
along the footprint's own axes.
"""

from __future__ import annotations

import json
import logging
import math
import struct
from typing import Any, Iterator, Mapping, NamedTuple, Optional

from app.services.design_bundle.archive import Archive

logger = logging.getLogger(__name__)

MODELS = "viewer/models/components.glb"
PLACEMENTS = "projections/placements.json"
STACKUP = "projections/stackup.json"
#: Surfaces that reach at least this share of the model's height are its case; gull-wing leads end near half.
_CASE = 0.75
#: glTF component types a normalized position is stored in, and the value that stands for 1.
_FULL_SCALE = {5120: 127.0, 5121: 255.0, 5122: 32767.0, 5123: 65535.0}
_IDENTITY = (1.0, 0.0, 0.0, 0.0, 0.0, 1.0, 0.0, 0.0, 0.0, 0.0, 1.0, 0.0, 0.0, 0.0, 0.0, 1.0)

Matrix = tuple[float, ...]
Point = tuple[float, float, float]


class Body(NamedTuple):
    """Millimetres along the footprint's own axes, and up from the board."""

    x_mm: float
    y_mm: float
    height_mm: float


def _times(a: Matrix, b: Matrix) -> Matrix:
    """``a`` after ``b``, both column-major as in glTF."""

    return tuple(sum(a[4 * k + row] * b[4 * column + k] for k in range(4)) for column in range(4) for row in range(4))


def _matrix(node: Mapping[str, Any]) -> Matrix:
    if "matrix" in node:
        return tuple(float(value) for value in node["matrix"])
    x, y, z, w = node.get("rotation", (0, 0, 0, 1))
    sx, sy, sz = node.get("scale", (1, 1, 1))
    tx, ty, tz = node.get("translation", (0, 0, 0))
    return (
        (1 - 2 * (y * y + z * z)) * sx, 2 * (x * y + z * w) * sx, 2 * (x * z - y * w) * sx, 0.0,
        2 * (x * y - z * w) * sy, (1 - 2 * (x * x + z * z)) * sy, 2 * (y * z + x * w) * sy, 0.0,
        2 * (x * z + y * w) * sz, 2 * (y * z - x * w) * sz, (1 - 2 * (x * x + y * y)) * sz, 0.0,
        tx, ty, tz, 1.0,
    )


def _header(glb: bytes) -> dict[str, Any]:
    magic, _version, _length, size, kind = struct.unpack_from("<4sIII4s", glb)
    if magic != b"glTF" or kind != b"JSON":
        raise ValueError("not a GLB")
    return json.loads(glb[20:20 + size])


def _surfaces(scene: Mapping[str, Any], index: int, parent: Matrix) -> Iterator[list[Point]]:
    """The corners of the bounds of every surface under a node, metres, y up."""

    node = scene["nodes"][index]
    here = _times(parent, _matrix(node))
    for primitive in scene["meshes"][node["mesh"]]["primitives"] if "mesh" in node else ():
        accessor = scene["accessors"][primitive["attributes"]["POSITION"]]
        if "min" not in accessor or "max" not in accessor:
            continue
        unit = _FULL_SCALE.get(accessor["componentType"], 1.0) if accessor.get("normalized") else 1.0
        low, high = accessor["min"], accessor["max"]
        yield [
            tuple(here[row] * x / unit + here[4 + row] * y / unit + here[8 + row] * z / unit + here[12 + row] for row in range(3))
            for x in (low[0], high[0]) for y in (low[1], high[1]) for z in (low[2], high[2])
        ]
    for child in node.get("children", ()):
        yield from _surfaces(scene, child, here)


def _body(surfaces: list[list[Point]], front: bool, rotation_deg: float, thickness_m: float) -> Optional[Body]:
    """The case among a part's ``surfaces``; ``None`` for a model that does not stand above the board."""

    def up(point: Point) -> float:
        return point[1] - thickness_m if front else -point[1]

    height = max((up(point) for surface in surfaces for point in surface), default=0.0)
    if height <= 0:
        return None
    case = [point for surface in surfaces if max(map(up, surface)) >= _CASE * height for point in surface]
    # KiCad turns a footprint counterclockwise with y down, which is the model's z.
    cos, sin = math.cos(math.radians(rotation_deg)), math.sin(math.radians(rotation_deg))
    along = [x * cos - z * sin for x, _, z in case]
    across = [x * sin + z * cos for x, _, z in case]
    sides = (max(along) - min(along), max(across) - min(across), height)
    return Body(*(round(1e3 * side, 2) for side in sides)) if min(sides) >= 5e-5 else None


def bodies(glb: bytes, placements: Mapping[str, Any], thickness_m: float) -> dict[str, Body]:
    """Refdes -> case, of every placed part with a model. A reference used twice is left out."""

    scene = _header(glb)
    placed: dict[str, list[Mapping[str, Any]]] = {}
    for footprint in placements["footprints"]:
        placed.setdefault(str(footprint.get("reference") or ""), []).append(footprint)
    found: dict[str, Body] = {}
    for root in scene["scenes"][scene.get("scene", 0)]["nodes"]:
        outer = _matrix(scene["nodes"][root])
        for index in scene["nodes"][root].get("children", ()):
            name = str(scene["nodes"][index].get("name") or "")
            footprints = placed.get(name, [])
            if len(footprints) != 1:
                continue
            body = _body(list(_surfaces(scene, index, outer)), footprints[0]["side"] != "back", float(footprints[0]["rotationDeg"]), thickness_m)
            if body:
                found[name] = body
    return found


def of_archive(archive: Archive) -> dict[str, Body]:
    """The cases of a design bundle's parts; empty while it has no models."""

    if any(archive.member(path) is None for path in (MODELS, PLACEMENTS, STACKUP)):
        return {}
    stackup = json.loads(archive.read(STACKUP))
    thickness_m = float(stackup.get("boardThicknessNm") or 0) * 1e-9
    try:
        return bodies(archive.read(MODELS), json.loads(archive.read(PLACEMENTS)), thickness_m)
    except (KeyError, IndexError, TypeError, ValueError, struct.error):
        # Case sizes sharpen the thermal run; a setup is still read without them.
        logger.warning("The 3D models of %s give no case sizes", archive.path, exc_info=True)
        return {}
