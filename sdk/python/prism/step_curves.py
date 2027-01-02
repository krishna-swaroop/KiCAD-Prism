"""The sketch curves of a STEP file SolidCraft wrote, as points along them.

It writes a straight piece as a trimmed line, an arc as a trimmed circle and a spline as a B-spline,
each named for its curve in the sketch, in millimetres.
"""

from __future__ import annotations

import math
import re
from typing import Sequence

Point = list[float]
#: Points from one knot of a spline to the next, as many as SolidCraft draws it with.
_SAMPLES = 24
_ENTITY = re.compile(r"^#(\d+)=([A-Z0-9_]+)\((.*)\);$", re.M)


def _arguments(text: str) -> list[str]:
    """What an entity is given, split at the commas outside brackets and quotes."""
    out, depth, quoted, start = [], 0, False, 0
    for at, char in enumerate(text):
        if char == "'":
            quoted = not quoted
        elif not quoted:
            depth += (char == "(") - (char == ")")
            if char == "," and depth == 0:
                out.append(text[start:at])
                start = at + 1
    return [*out, text[start:]]


def _numbers(text: str) -> list[float]:
    return [float(v) for v in re.findall(r"[-+]?\d+\.?\d*(?:E[-+]?\d+)?", text)]


def _refs(text: str) -> list[int]:
    return [int(v) for v in re.findall(r"#(\d+)", text)]


def _spline(degree: int, controls: Sequence[Point], knots: Sequence[float]) -> list[Point]:
    """Points along a B-spline, by de Boor's rule."""
    out = []
    for k in range(degree, len(knots) - degree - 1):
        low, high = knots[k], knots[k + 1]
        if high <= low:
            continue
        for step in range(1 if out else 0, _SAMPLES + 1):
            u = low + (high - low) * step / _SAMPLES
            d = [list(controls[k - degree + j]) for j in range(degree + 1)]
            for r in range(1, degree + 1):
                for j in range(degree, r - 1, -1):
                    i = k - degree + j
                    share = (u - knots[i]) / (knots[i + degree - r + 1] - knots[i])
                    d[j] = [p + (q - p) * share for p, q in zip(d[j - 1], d[j])]
            out.append(d[degree])
    return out


def _cross(a: Point, b: Point) -> Point:
    return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]


def read(text: str) -> dict[str, list[Point]]:
    """The points along each named curve. ``ValueError`` on one of another kind."""
    entities = {int(n): (kind, _arguments(body)) for n, kind, body in _ENTITY.findall(text)}

    def of(ref: int, kind: str) -> list[str]:
        found = entities.get(ref)
        if found is None or found[0] != kind:
            raise ValueError(f"#{ref} is not a {kind}")
        return found[1]

    def point(ref: int, kind: str = "CARTESIAN_POINT") -> Point:
        return _numbers(of(ref, kind)[1])

    def trimmed(args: list[str]) -> list[Point]:
        basis, senses = _refs(args[1])[0], args[4]
        if senses != ".T.":
            raise ValueError("a curve that runs backwards")
        if entities[basis][0] == "LINE":
            return [point(_refs(a)[0]) for a in args[2:4]]
        circle = of(basis, "CIRCLE")
        place = [_refs(a)[0] for a in of(_refs(circle[1])[0], "AXIS2_PLACEMENT_3D")[1:4]]
        centre, axis, x = point(place[0]), point(place[1], "DIRECTION"), point(place[2], "DIRECTION")
        y, radius = _cross(axis, x), _numbers(circle[2])[0]
        first, last = (_numbers(a.split("PARAMETER_VALUE")[1])[0] for a in args[2:4])
        if last <= first:
            last += math.tau
        count = max(_SAMPLES, math.ceil((last - first) / math.tau * 96))
        turns = [first + (last - first) * i / count for i in range(count + 1)]
        return [[c + radius * (p * math.cos(t) + q * math.sin(t)) for c, p, q in zip(centre, x, y)] for t in turns]

    found = {}
    for members in (args for kind, args in entities.values() if kind == "GEOMETRIC_CURVE_SET"):
        for ref in _refs(members[1]):
            if ref not in entities:
                raise ValueError("a curve of another kind")
            kind, args = entities[ref]
            if kind == "TRIMMED_CURVE":
                points = trimmed(args)
            elif kind == "B_SPLINE_CURVE_WITH_KNOTS":
                times, at = [int(v) for v in _numbers(args[6])], _numbers(args[7])
                points = _spline(int(args[1]), [point(r) for r in _refs(args[2])], [v for v, n in zip(at, times) for _ in range(n)])
            else:
                raise ValueError(f"a {kind}")
            found[args[0].strip("'")] = points
    return found
