"""Reads a GLB's triangles and writes them back as one mesh in millimetre-true metres, Z up.

A board's parts arrive as thousands of nodes. A CAD tool makes a component of each
one, so what is sent to it is a single node with one primitive per colour.
"""

from __future__ import annotations

import contextlib
import json
import math
from typing import Any, Iterator, Mapping, Sequence

import numpy as np

from app.core import errors

_TYPES = {5121: np.uint8, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}
_WIDTH = {"SCALAR": 1, "VEC3": 3}
#: Extensions that change only how a surface looks, never where it is.
_LOOKS = ("KHR_materials_", "KHR_texture_", "EXT_texture_")
_GREY = (0.7, 0.7, 0.7, 1.0)
IDENTITY = (1.0, 0.0, 0.0, 0.0, 0.0, 1.0, 0.0, 0.0, 0.0, 0.0, 1.0, 0.0, 0.0, 0.0, 0.0, 1.0)
#: Column-major: a glTF file's Y up to Z up.
Y_UP = (1.0, 0.0, 0.0, 0.0, 0.0, 0.0, 1.0, 0.0, 0.0, -1.0, 0.0, 0.0, 0.0, 0.0, 0.0, 1.0)


#: The most points a model may have once each mesh is wherever its nodes put it.
MAX_POINTS = 30_000_000


class UnreadableModel(errors.Invalid):
    code = "model_unreadable"


def _matrix(columns: Sequence[float]) -> np.ndarray:
    return np.array(columns, dtype=np.float64).reshape(4, 4).T


def _local(node: Mapping[str, Any]) -> np.ndarray:
    if "matrix" in node:
        return _matrix(node["matrix"])
    x, y, z, w = node.get("rotation") or (0, 0, 0, 1)
    out = np.eye(4)
    out[:3, :3] = np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)],
                            [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)],
                            [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]]) * (node.get("scale") or (1, 1, 1))
    out[:3, 3] = node.get("translation") or (0, 0, 0)
    return out


@contextlib.contextmanager
def _damaged() -> Iterator[None]:
    """Turn any structural or type error while reading a GLB into :class:`UnreadableModel`."""
    try:
        yield
    except (AttributeError, KeyError, IndexError, TypeError, ValueError) as failure:
        raise UnreadableModel("This GLB is damaged") from failure


def _nonneg_int(value: Any) -> int:
    if isinstance(value, bool) or not isinstance(value, int) or value < 0:
        raise UnreadableModel("This GLB is damaged")
    return value


class Model:
    def __init__(self, data: bytes) -> None:
        try:
            if len(data) < 20 or data[:4] != b"glTF" or data[16:20] != b"JSON":
                raise ValueError("not a GLB file")
            size = int.from_bytes(data[12:16], "little")
            if 20 + size > len(data):
                raise ValueError("truncated GLB JSON chunk")
            parsed = json.loads(data[20:20 + size])
            if not isinstance(parsed, dict):
                raise ValueError("GLB JSON root must be an object")
            self._json = parsed
            if len(data) >= 28 + size:
                bin_size = int.from_bytes(data[20 + size:24 + size], "little")
                if data[24 + size:28 + size] != b"BIN\0":
                    raise ValueError("unexpected GLB binary chunk")
                self._bytes = data[28 + size:28 + size + bin_size]
            else:
                self._bytes = b""
        except (ValueError, UnicodeDecodeError, RecursionError, OverflowError) as failure:
            raise UnreadableModel("This file is not a GLB model") from failure
        extensions = self._json.get("extensionsRequired") or []
        if not isinstance(extensions, list) or not all(isinstance(e, str) for e in extensions):
            raise UnreadableModel("This GLB is damaged")
        needed = [e for e in extensions if not e.startswith(_LOOKS)]
        if needed:
            raise UnreadableModel(f"This GLB is compressed in a way Prism cannot read ({', '.join(needed)})")

    def _accessor(self, index: int) -> np.ndarray:
        accessor = self._json["accessors"][index]
        view = self._json["bufferViews"][accessor["bufferView"]]
        if view.get("buffer", 0) != 0 or "uri" in self._json["buffers"][0] or "sparse" in accessor:
            raise UnreadableModel("This GLB keeps its geometry somewhere Prism cannot read")
        kind, width = np.dtype(_TYPES[accessor["componentType"]]), _WIDTH[accessor["type"]]
        count = _nonneg_int(accessor["count"])
        view_offset = _nonneg_int(view.get("byteOffset", 0))
        view_length = _nonneg_int(view["byteLength"])
        acc_offset = _nonneg_int(accessor.get("byteOffset", 0))
        if view_offset + view_length > len(self._bytes):
            raise UnreadableModel("This GLB is damaged")
        elem_size = kind.itemsize * width
        raw_stride = view.get("byteStride")
        if raw_stride is None or raw_stride == 0:
            stride = elem_size
        else:
            stride = _nonneg_int(raw_stride)
            if stride < elem_size or stride % kind.itemsize != 0:
                raise UnreadableModel("This GLB is damaged")
        if count == 0:
            if acc_offset > view_length:
                raise UnreadableModel("This GLB is damaged")
            return np.empty((0, width), dtype=kind)
        end_in_view = acc_offset + (count - 1) * stride + elem_size
        if end_in_view > view_length:
            raise UnreadableModel("This GLB is damaged")
        start = view_offset + acc_offset
        if stride == elem_size:
            return np.frombuffer(self._bytes, kind, count * width, start).reshape(count, width)
        return np.ndarray((count, width), kind, self._bytes, start, (stride, kind.itemsize))

    def _colour(self, primitive: Mapping[str, Any]) -> tuple[float, ...]:
        if "material" not in primitive:
            return _GREY
        look = self._json["materials"][primitive["material"]].get("pbrMetallicRoughness") or {}
        factor = look.get("baseColorFactor") or (1, 1, 1, 1)
        if len(factor) != 4:
            raise ValueError("baseColorFactor must have four channels")
        return tuple(round(float(v), 3) for v in factor)

    def _placed(self) -> dict[int, list[np.ndarray]]:
        """Every mesh's world matrices."""
        nodes, found = self._json.get("nodes") or [], {}
        scenes = self._json.get("scenes") or [{"nodes": list(range(len(nodes)))}]
        waiting = [(n, np.eye(4)) for n in scenes[self._json.get("scene", 0)].get("nodes") or []]
        seen: set[int] = set()
        while waiting:
            index, parent = waiting.pop()
            # glTF nodes make a tree. One held twice could stand for more parts than there is time to place.
            if index in seen:
                raise UnreadableModel("This GLB holds a part inside two others")
            seen.add(index)
            world = parent @ _local(nodes[index])
            if "mesh" in nodes[index]:
                found.setdefault(nodes[index]["mesh"], []).append(world)
            waiting += [(child, world) for child in nodes[index].get("children") or []]
        return found

    def _check_points(self, placed: Mapping[int, list[np.ndarray]]) -> None:
        # A small file can place one mesh any number of times.
        points = sum(len(places) * _nonneg_int(self._json["accessors"][primitive["attributes"]["POSITION"]]["count"])
                     for mesh, places in placed.items() for primitive in self._json["meshes"][mesh]["primitives"])
        if points > MAX_POINTS:
            raise UnreadableModel(f"This model has over {MAX_POINTS // 10**6} million points")

    def positions(self, to: Sequence[float]) -> Iterator[np.ndarray]:
        """Each placed primitive's transformed positions, validating index accessors without building face arrays."""
        after, placed = _matrix(to), self._placed()
        self._check_points(placed)
        for mesh, places in placed.items():
            worlds = [after @ world for world in places]
            for primitive in self._json["meshes"][mesh]["primitives"]:
                if primitive.get("mode", 4) != 4:
                    continue
                if "indices" in primitive:
                    self._accessor(primitive["indices"])
                points = self._accessor(primitive["attributes"]["POSITION"]).astype(np.float64)
                for world in worlds:
                    yield points @ world[:3, :3].T + world[:3, 3]

    def triangles(self, to: Sequence[float]) -> Iterator[tuple[tuple[float, ...], np.ndarray, np.ndarray]]:
        """Each placed primitive's colour, points and triangle indices, its points through ``to``."""
        after, placed = _matrix(to), self._placed()
        self._check_points(placed)
        for mesh, places in placed.items():
            worlds = np.stack([after @ world for world in places])
            mirrored = np.linalg.det(worlds[:, :3, :3]) < 0
            for primitive in self._json["meshes"][mesh]["primitives"]:
                if primitive.get("mode", 4) != 4:
                    continue
                points = self._accessor(primitive["attributes"]["POSITION"]).astype(np.float64)
                order = (self._accessor(primitive["indices"]).reshape(-1) if "indices" in primitive
                         else np.arange(len(points))).astype(np.uint32)
                faces, colour = order[:len(order) // 3 * 3].reshape(-1, 3), self._colour(primitive)
                for world, flip in zip(worlds, mirrored):
                    yield colour, points @ world[:3, :3].T + world[:3, 3], faces[:, ::-1] if flip else faces


def _triangles(data: bytes, to: Sequence[float]) -> Iterator[tuple[tuple[float, ...], np.ndarray, np.ndarray]]:
    """``Model.triangles`` of a file that may be damaged or empty."""
    empty = True
    with _damaged():
        for part in Model(data).triangles(to):
            empty = False
            yield part
    if empty:
        raise UnreadableModel("This model has no surfaces")


def bounds_mm(data: bytes, to: Sequence[float]) -> dict[str, list[float]]:
    """The model's box in millimetres, its metres through ``to``."""
    low, high = np.full(3, np.inf), np.full(3, -np.inf)
    empty = True
    with _damaged():
        for points in Model(data).positions(to):
            empty = False
            if len(points):
                low, high = np.minimum(low, points.min(axis=0)), np.maximum(high, points.max(axis=0))
    if empty:
        raise UnreadableModel("This model has no surfaces")
    if not (np.isfinite(low).all() and np.isfinite(high).all()):
        raise UnreadableModel("This GLB is damaged")
    return {"minMm": [round(float(v) * 1000, 4) for v in low], "maxMm": [round(float(v) * 1000, 4) for v in high]}


#: The furthest a point may be from the origin, in steps of the detail, to fit three to a 64-bit key.
_REACH = 1 << 20


def _welded(points: np.ndarray, faces: np.ndarray, detail_mm: float) -> tuple[np.ndarray, np.ndarray]:
    """The mesh with its points on a grid that moves none by more than ``detail_mm``, each there once, and without the
    triangles that leaves flat. A mesh that is all smaller than that, or too far out, stays as it is."""
    # Halfway across a cell, corner to corner, is as far as a point goes.
    step = detail_mm / 1000 * 2 / math.sqrt(3)
    cells = np.round(points.astype(np.float64) / step)
    if not np.abs(cells).max() < _REACH:
        return points, faces
    x, y, z = (cells.astype(np.int64) + _REACH).T
    _, first, cell = np.unique(x << 42 | y << 21 | z, return_index=True, return_inverse=True)
    corners = cell[faces]
    a, b, c = corners.T
    corners = corners[(a != b) & (b != c) & (a != c)]
    if not len(corners):
        return points, faces
    used, order = np.unique(corners, return_inverse=True)
    return (cells[first[used]] * step).astype("<f4"), order.reshape(-1, 3).astype("<u4")


def merged(data: bytes, to: Sequence[float], *, detail_mm: float = 0.0) -> bytes:
    """The whole model as one node, a primitive per colour, its metres through ``to``. With ``detail_mm``,
    points may move by that much, and those that meet become one."""
    chunks: list[bytes] = []
    views: list[dict[str, Any]] = []
    accessors: list[dict[str, Any]] = []
    primitives, materials, offset = [], [], 0

    def add(array: np.ndarray, target: int, **facts: Any) -> int:
        nonlocal offset
        chunk = array.tobytes()
        chunks.append(chunk)
        views.append({"buffer": 0, "byteOffset": offset, "byteLength": len(chunk), "target": target})
        accessors.append({"bufferView": len(views) - 1, "count": len(array), **facts})
        offset += len(chunk)
        return len(accessors) - 1

    found: dict[tuple[float, ...], list[tuple[np.ndarray, np.ndarray]]] = {}
    with _damaged():
        for colour, points, faces in _triangles(data, to):
            found.setdefault(colour, []).append((points, faces))
        for colour, parts in found.items():
            starts = np.cumsum([0, *(len(p) for p, _ in parts[:-1])])
            points = np.concatenate([p for p, _ in parts]).astype("<f4")
            if len(points) == 0:
                raise ValueError("primitive has no points")
            faces = np.concatenate([f.astype("<u4") + np.uint32(s) for (_, f), s in zip(parts, starts)])
            if detail_mm and len(faces):
                points, faces = _welded(points, faces, detail_mm)
            faces = faces.reshape(-1)
            at = add(points, 34962, componentType=5126, type="VEC3", min=points.min(axis=0).tolist(), max=points.max(axis=0).tolist())
            order = add(faces, 34963, componentType=5125, type="SCALAR")
            primitives.append({"attributes": {"POSITION": at}, "indices": order, "material": len(materials)})
            materials.append({"pbrMetallicRoughness": {"baseColorFactor": list(colour), "metallicFactor": 0.1, "roughnessFactor": 0.7},
                              **({"alphaMode": "BLEND"} if colour[3] < 1 else {})})
    head = json.dumps({"asset": {"version": "2.0", "generator": "Prism"}, "scene": 0, "scenes": [{"nodes": [0]}],
                       "nodes": [{"mesh": 0, "name": "Parts"}], "meshes": [{"primitives": primitives}], "materials": materials,
                       "accessors": accessors, "bufferViews": views, "buffers": [{"byteLength": offset}]},
                      separators=(",", ":")).encode()
    head += b" " * (-len(head) % 4)
    total = 28 + len(head) + offset
    return b"".join([b"glTF", (2).to_bytes(4, "little"), total.to_bytes(4, "little"), len(head).to_bytes(4, "little"), b"JSON",
                     head, offset.to_bytes(4, "little"), b"BIN\0", *chunks])


__all__ = ["IDENTITY", "UnreadableModel", "Y_UP", "bounds_mm", "merged"]
