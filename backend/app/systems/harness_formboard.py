"""A harness laid flat at its true lengths and printed 1:1, to build it on.

Every bundle is a straight run from the back of a housing to a branch or another
housing, at the angle someone turned it to, or else the way it runs in the Layout
view. ``formboard.ts`` lays out the same on screen; ``formboard.json`` in the
tests keeps the two alike. Printed over sheets that overlap, each with crosses to
line up by and a ruler to check the printer by. A bundle without a length would
make every place past it wrong, so nothing is printed until all have one.
"""

from __future__ import annotations

import math
from collections import defaultdict
from dataclasses import dataclass, replace
from typing import Any, Mapping

from app.core import errors
from app.release_studio.documents.layout import Line, Polyline, Sheet, SheetBuilder, Text, text_width
from app.release_studio.documents.pdf import render_pdf_pages
from app.release_studio.documents.style import INK, MUTED
from app.systems.harness_drawing import Point, Title, _places, _text, _unit, draw_harness

#: Paper as width and height, upright. ``None`` is one sheet as large as the harness, for a plotter.
PAPERS: dict[str, tuple[float, float] | None] = {"a4": (210.0, 297.0), "a3": (297.0, 420.0), "single": None}

#: Millimetres between assemblies, which lie one under another.
_APART = 60.0
#: Millimetres of paper per symbol unit. A bundle's unit is a quarter of its diameter, so bundles print at size.
_SYMBOL = 0.25
#: Most printers leave the first out; the second carries the ruler; the third is shared with the next sheet.
_EDGE, _FOOT, _LAP = 10.0, 14.0, 10.0
#: Round the harness, for housings and names.
_ROOM = 32.0
#: The PDF format's largest page.
_LARGEST = 5080.0
_MOST_SHEETS = 200
_WHITE = "#ffffff"
#: Millimetres between lines of the grid, and how each is drawn; the last is labelled.
_GRID = ((10, 0.08, "#dfe3e7"), (50, 0.12, "#c3cad1"), (100, 0.2, "#aab3bc"))


class FormboardBlocked(errors.Invalid):
    code = "system_formboard_blocked"


@dataclass(frozen=True)
class _Page(Sheet):
    """A sheet of any size."""

    paper: tuple[float, float] = (210.0, 297.0)

    @property
    def width(self) -> float:
        return self.paper[0]

    @property
    def height(self) -> float:
        return self.paper[1]


def lay(h: Mapping[str, Any], layout: Mapping[str, Any]) -> dict[str, Point]:
    """Where everything lies, in millimetres; mirrors ``lay`` in ``formboard.ts``."""
    drawn = {key: place.at for key, place in _places(layout, h).items()}
    legs: dict[str, list[tuple[str, float, float]]] = defaultdict(list)
    for b in h["bundles"]:
        p, q = drawn[b["a"]], drawn[b["b"]]
        own = (layout.get(f"{h['id']}/{b['id']}") or {}).get("turn")
        turn = math.atan2(q[1] - p[1], q[0] - p[0]) if own is None else math.radians(own)
        legs[b["a"]].append((b["b"], turn, b["lengthMm"]))
        legs[b["b"]].append((b["a"], turn, -b["lengthMm"]))
    out: dict[str, Point] = {}
    top = 0.0
    for start in drawn:
        if start in out:
            continue
        mine, waiting = {start: (0.0, 0.0)}, [start]
        for here in waiting:
            for far, turn, length in legs[here]:
                if far not in mine:
                    mine[far] = (mine[here][0] + math.cos(turn) * length, mine[here][1] + math.sin(turn) * length)
                    waiting.append(far)
        left, high = min(x for x, _ in mine.values()), min(y for _, y in mine.values())
        out |= {key: (x - left, y - high + top) for key, (x, y) in mine.items()}
        top += max(y for _, y in mine.values()) - high + _APART
    return out


def _girth(b: Mapping[str, Any]) -> float:
    return max(1.0, b.get("diameterMm") or 1.7 * math.sqrt(max(1, len(b["wires"])))) / _SYMBOL


def _listed(names: list[str]) -> str:
    return names[0] if len(names) == 1 else f"{', '.join(names[:-1])} and {names[-1]}"


def _drawn(h: Mapping[str, Any], layout: Mapping[str, Any]) -> tuple[list[Any], float, float]:
    """The harness at 1:1 with its room round it, and how large that is."""
    if not h["bundles"]:
        raise FormboardBlocked("This harness has no bundles yet")
    unknown = [b["designator"] for b in h["bundles"] if b.get("lengthMm") is None]
    if unknown:
        raise FormboardBlocked(f"{_listed(unknown)} {'has' if len(unknown) == 1 else 'have'} no length")
    flat = lay(h, layout)
    at = {key: (x + _ROOM, y + _ROOM) for key, (x, y) in flat.items()}
    ways: dict[str, list[Point]] = defaultdict(list)
    for b in h["bundles"]:
        for here, far in ((b["a"], b["b"]), (b["b"], b["a"])):
            way = _unit(at[far][0] - at[here][0], at[far][1] - at[here][1])
            if way:
                ways[here].append(way)
    places = {}
    for key, place in _places(layout, h).items():
        mine = ways[key]
        way = (mine[0] if mine else None) if place.node else _unit(sum(w[0] for w in mine), sum(w[1] for w in mine))
        places[key] = replace(place, at=at[key], way=way or (1.0, 0.0))
    builder = SheetBuilder("board", h["name"], "A4")
    draw_harness(builder, h, places, at, _SYMBOL, _girth)
    # The exact point a length is measured to, over whatever is drawn there.
    for x, y in at.values():
        builder.line(x - 2, y, x + 2, y, width=0.15)
        builder.line(x, y - 2, x, y + 2, width=0.15)
    return [*builder.build().elements], max(x for x, _ in at.values()) + _ROOM, max(y for _, y in at.values()) + _ROOM


def _box(element: Any) -> tuple[float, float, float, float]:
    if isinstance(element, Text):
        # Any way it is turned and anchored.
        reach = element.size * (len(element.value) + 1)
        return element.x - reach, element.y - reach, element.x + reach, element.y + reach
    points = element.points if isinstance(element, Polyline) else ((element.x1, element.y1), (element.x2, element.y2))
    xs, ys, half = [x for x, _ in points], [y for _, y in points], element.width / 2
    return min(xs) - half, min(ys) - half, max(xs) + half, max(ys) + half


def _moved(element: Any, dx: float, dy: float) -> Any:
    if isinstance(element, Text):
        return replace(element, x=element.x + dx, y=element.y + dy)
    if isinstance(element, Polyline):
        return replace(element, points=tuple((x + dx, y + dy) for x, y in element.points))
    return replace(element, x1=element.x1 + dx, y1=element.y1 + dy, x2=element.x2 + dx, y2=element.y2 + dy)


def _tiles(size: float, window: float) -> int:
    return max(1, math.ceil((size - _LAP) / (window - _LAP) - 1e-9))


def _grid(x: float, y: float, across: float, down: float) -> tuple[list[Any], list[Any]]:
    """The grid on a sheet whose window starts at ``x``, ``y`` of the board, and its labels. It counts from
    the leftmost and topmost points a length is measured to, as the Layout view's does."""
    lines: list[Any] = []
    labels: list[Any] = []

    def at(start: float, window: float, step: int) -> list[int]:
        first = math.ceil((start - _ROOM) / step)
        return [n * step for n in range(first, math.floor((start + window - _ROOM) / step) + 1)]

    for index, (step, width, colour) in enumerate(_GRID):
        coarser = _GRID[index + 1][0] if index + 1 < len(_GRID) else None
        for start, window, turned in ((x, across, False), (y, down, True)):
            for mm in at(start, window, step):
                if coarser and mm % coarser == 0:
                    continue
                here = _EDGE + mm + _ROOM - start
                lines.append(Line(_EDGE, here, _EDGE + across, here, width=width, colour=colour) if turned
                             else Line(here, _EDGE, here, _EDGE + down, width=width, colour=colour))
                if coarser is None:
                    labels.append(Text(_EDGE + 0.8, here - 0.8, str(mm), size=2.0, colour=MUTED) if turned
                                  else Text(here + 0.8, _EDGE + 2.6, str(mm), size=2.0, colour=MUTED))
    return lines, labels


def _foot(paper: tuple[float, float], cell: tuple[int, int], grid: tuple[int, int], number: int, count: int, h: Mapping[str, Any], title: Title) -> list[Any]:
    """The strip along the bottom: what this is, a ruler, and which sheet of the board it is."""
    wide, high = paper
    out: list[Any] = []
    y = high - _EDGE - 3.5
    out += [Line(_EDGE, y, _EDGE + 100, y, width=0.25)]
    out += [Line(_EDGE + i * 10, y, _EDGE + i * 10, y - (3 if i % 5 == 0 else 1.8), width=0.25) for i in range(11)]
    revision = "Draft" if title.revision is None else f"Revision {title.revision}"
    name, room = _text(f"{h['name']}  {title.system}", "sans", True), wide - 2 * _EDGE - 60
    while text_width(f"{revision}  {name}", 2.4, bold=True) > room:
        name = name[:-1]
    out.append(Text(_EDGE, y - 5, f"{revision}  {name}", size=2.4, bold=True, colour=INK))
    out.append(Text(_EDGE, y + 3.2, "100 mm at 1:1. Print at actual size and check this ruler. Grid 10 mm.", size=2.0, colour=MUTED))
    if count > 1:
        side = min(5.0, 10.0 / grid[1], 40.0 / grid[0])
        left, top = wide - _EDGE - side * grid[0], y - 6.5
        for row in range(grid[1]):
            for column in range(grid[0]):
                x0, y0 = left + column * side, top + row * side
                out.append(Polyline(((x0, y0), (x0 + side, y0), (x0 + side, y0 + side), (x0, y0 + side)), width=0.15, colour=MUTED,
                                    fill=INK if (column, row) == cell else "none", close=True))
        out.append(Text(left - 2, y - 2.5, f"Sheet {number} of {count}", size=2.4, bold=True, anchor="end", colour=INK))
        out.append(Text(left - 2, y + 0.8, f"Row {cell[1] + 1}, column {cell[0] + 1}", size=2.0, anchor="end", colour=MUTED))
    return out


def sheets(h: Mapping[str, Any], layout: Mapping[str, Any], title: Title, paper: str) -> list[Sheet]:
    elements, wide, high = _drawn(h, layout)
    size = PAPERS[paper]
    if size is None:
        size = (max(wide, 130.0) + 2 * _EDGE, high + 2 * _EDGE + _FOOT)
        if max(size) > _LARGEST:
            raise FormboardBlocked(f"At 1:1 this is {max(size) / 1000:.1f} m long, and one sheet can be {_LARGEST / 1000:.2f} m. Print it on A3 or A4")
    ways = [(w, t) for w, t in (size, size[::-1])]
    window = lambda s: (s[0] - 2 * _EDGE, s[1] - 2 * _EDGE - _FOOT)  # noqa: E731
    size = min(ways if PAPERS[paper] else [size], key=lambda s: _tiles(wide, window(s)[0]) * _tiles(high, window(s)[1]))
    (across, down), grid = window(size), (_tiles(wide, window(size)[0]), _tiles(high, window(size)[1]))
    count = grid[0] * grid[1]
    if count > _MOST_SHEETS:
        raise FormboardBlocked(f"This takes {count} sheets, and {_MOST_SHEETS} is the most. Choose a larger paper")
    step = across - _LAP, down - _LAP
    boxed = [(element, _box(element)) for element in elements]
    out: list[Sheet] = []
    for row in range(grid[1]):
        for column in range(grid[0]):
            x, y = column * step[0], row * step[1]
            lines, labels = _grid(x, y, across, down)
            held = lines + [_moved(e, _EDGE - x, _EDGE - y) for e, box in boxed if box[0] < x + across and box[2] > x and box[1] < y + down and box[3] > y] + labels
            # Paper outside the window is left white, so that a neighbour's lines do not run into the edge.
            for corners in (((0, 0), (size[0], _EDGE)), ((0, _EDGE + down), size), ((0, 0), (_EDGE, size[1])), ((_EDGE + across, 0), size)):
                (x0, y0), (x1, y1) = corners
                held.append(Polyline(((x0, y0), (x1, y0), (x1, y1), (x0, y1)), width=0.0, colour=_WHITE, fill=_WHITE, close=True))
            # Crosses stand in the middle of each overlap, so the same cross is on every sheet that meets there.
            for i, j in ((i, j) for i in (column, column + 1) for j in (row, row + 1)):
                if count > 1:
                    cx, cy = _EDGE + i * step[0] + _LAP / 2 - x, _EDGE + j * step[1] + _LAP / 2 - y
                    held += [Line(cx - 4, cy, cx + 4, cy, width=0.2), Line(cx, cy - 4, cx, cy + 4, width=0.2)]
            held += _foot(size, (column, row), grid, len(out) + 1, count, h, title)
            out.append(_Page(key=f"formboard-{len(out) + 1}", title=h["name"], size="A4", elements=tuple(held), paper=size))
    return out


def pdf(h: Mapping[str, Any], layout: Mapping[str, Any], title: Title, paper: str) -> bytes:
    return render_pdf_pages(sheets(h, layout, title, paper))


__all__ = ["FormboardBlocked", "PAPERS", "lay", "pdf", "sheets"]
