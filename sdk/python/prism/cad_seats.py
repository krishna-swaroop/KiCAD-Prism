"""Where a harness starts out in a design: its ends on their connectors, its branches between them.

This only gives someone a drawing to pull into shape. A bundle leaves a connector straight
and then takes the shortest way, through whatever is there, so its length means nothing yet.
"""

from __future__ import annotations

import math
from typing import Any, Iterable, Mapping, Sequence

#: How far a bundle runs straight out of a connector.
EXIT_MM = 20.0
#: Points closer than this have no room for a bundle between them.
ROOM_MM = 5.0
_STEPS = 200

Point = list[float]
#: A connector's middle and the way out of it.
Seat = tuple[Point, Point]


def _turn(q: Sequence[float], v: Sequence[float]) -> Point:
    x, y, z, w = q
    t = [2 * (y * v[2] - z * v[1]), 2 * (z * v[0] - x * v[2]), 2 * (x * v[1] - y * v[0])]
    return [v[0] + w * t[0] + y * t[2] - z * t[1], v[1] + w * t[1] + z * t[0] - x * t[2], v[2] + w * t[2] + x * t[1] - y * t[0]]


def carried(seat: Seat, was: Mapping[str, Any], now: Mapping[str, Any]) -> Seat:
    """The seat once the part it is on has gone from one pose to another."""
    x, y, z, w = was["rotation"]
    back = (-x, -y, -z, w)
    point = _turn(back, [p - o for p, o in zip(seat[0], was["translationMm"])])
    out = _turn(now["rotation"], _turn(back, seat[1]))
    return [p + o for p, o in zip(_turn(now["rotation"], point), now["translationMm"])], out


def arrange(bundles: Iterable[tuple[str, str]], ends: set[str], known: Mapping[str, Point], flat: Mapping[str, Point]) -> dict[str, Point]:
    """A place for every point: what is ``known``, each branch amid what it joins, and an end nobody
    has placed as far from its neighbour as the ``flat`` layout has it."""
    if not known:
        return dict(flat)
    beside: dict[str, set[str]] = {p: set() for p in flat}
    for a, b in bundles:
        beside[a].add(b)
        beside[b].add(a)
    at = {p: list(v) for p, v in known.items()}
    middle = [sum(v) / len(known) for v in zip(*known.values())]
    branches = []
    reached = list(known)
    for p in reached:
        for q in sorted(beside.get(p, ())):
            if q not in at and q not in ends:
                at[q] = list(middle)
                branches.append(q)
                reached.append(q)
    for _ in range(_STEPS):
        for p in branches:
            near = [at[q] for q in beside[p] if q in at]
            at[p] = [sum(v) / len(near) for v in zip(*near)]
    for p in branches:
        while any(math.dist(at[p], at[q]) < ROOM_MM for q in beside[p] if q in at):
            at[p] = [at[p][0], at[p][1], at[p][2] + 2 * ROOM_MM]
    for p, place in flat.items():
        if p not in at:
            near = next((q for q in sorted(beside[p]) if q in at), None)
            at[p] = [a + v - u for a, u, v in zip(at[near], flat[near], place)] if near else list(place)
    return at


def exit_of(seat: Seat, to: Point) -> Point:
    """Where a bundle from a connector may first turn towards ``to``."""
    straight = min(EXIT_MM, math.dist(seat[0], to) / 3)
    return [p + n * straight for p, n in zip(*seat)]


def curve(a: Point, b: Point, seat_a: Seat | None, seat_b: Seat | None, by: Sequence[Point] | None = None) -> list[Point]:
    """The points a bundle is drawn through: five, or as someone shaped it in Prism through ``by``."""
    if by:
        leave = [[exit_of(seat, q)] if seat else [] for seat, q in ((seat_a, list(by[0])), (seat_b, list(by[-1])))]
        return [a, *leave[0], *map(list, by), *leave[1], b]
    out = [exit_of(seat, q) if seat else [p + (r - p) / 4 for p, r in zip(end, q)]
           for end, q, seat in ((a, b, seat_a), (b, a, seat_b))]
    return [a, out[0], [(p + q) / 2 for p, q in zip(*out)], out[1], b]
