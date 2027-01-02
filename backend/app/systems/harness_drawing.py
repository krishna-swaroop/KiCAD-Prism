"""A harness's drawing: the formboard as it is laid out in Prism, then its tables, as one vector PDF.

The first sheet draws bundles, coverings, connectors and inner parts where the
Layout view has them (``layout["h1/c1"]`` holds ``lx`` and ``ly``). It is not to
scale: every length is written on it. The other sheets print the rows of
``harness_outputs``. Sheets are Release Studio's, so they share its look and its
PDF writer.
"""

from __future__ import annotations

import io
import math
from collections import defaultdict
from dataclasses import dataclass, replace
from typing import Any, Callable, Mapping, Sequence

from app.core import errors
from app.release_studio.documents.fonts import FontRole, unsupported_codepoints
from app.release_studio.documents.layout import (
    PRISM_STYLE, Image, Polyline, Rect, Sheet, SheetBuilder, Table, _wrap, draw_notes, draw_table, fit_text, text_width)
from app.release_studio.documents.pdf import render_pdf_pages
from app.release_studio.documents.sheets import body_rect
from app.release_studio.documents.style import INK, MUTED
from app.release_studio.documents.tables import _render_overbar
from app.release_studio.documents.worksheet import default_worksheet_elements
from app.systems import harness_outputs as outputs
from app.systems.harness_outputs import number

Point = tuple[float, float]

_PAPER = "#ffffff"
_TUBE = "#dfe2e7"
_WARN = "#b42318"
_TABLE_SIZE = "A3"
#: Millimetres of paper per layout unit: sheets grow until the drawing is at least the first, symbols stop at the second.
_LEAST, _MOST = 0.17, 0.3
#: Millimetres between assemblies at true lengths, which lie one under another.
_APART = 60.0
#: Room round the outermost places for their labels.
_SIDE, _ENDS = 42.0, 26.0
_GAP = 7.0


def _text(value: Any, role: FontRole = "mono", bold: bool = False) -> str:
    """``value`` with overbars drawn as text and each character the drawing's face lacks as ``?``."""
    text = _render_overbar("" if value is None else str(value), "geist-pixel-square")
    missing = set(unsupported_codepoints(text, role=role, bold=bold))
    return "".join("?" if ord(c) in missing else c for c in text)


@dataclass(frozen=True)
class Title:
    """What the title block says."""

    system: str
    #: ``None`` for the working copy.
    revision: int | None
    date: str
    #: The file's name, as downloaded.
    file: str
    label: str = ""
    partial: bool = False

    @property
    def status(self) -> str:
        if self.revision is None:
            return "Draft, not an exported revision"
        return "Exported" + (f", {self.label}" if self.label else "")


# ------------------------------------------------------------------------------------------------ geometry


@dataclass(frozen=True)
class _Place:
    id: str
    at: Point
    #: Unit vector along which the harness leaves.
    way: Point
    end: Mapping[str, Any] | None
    node: Mapping[str, Any] | None


def _unit(dx: float, dy: float) -> Point | None:
    size = math.hypot(dx, dy)
    return None if size < 1e-6 else (dx / size, dy / size)


def _places(layout: Mapping[str, Any], h: Mapping[str, Any]) -> dict[str, _Place]:
    """Where the Layout view shows everything; mirrors ``places`` and ``facings`` in ``layout-model.ts``."""
    rows, at = [0, 0, 0], {}
    for item, node in [*((e, False) for e in h["ends"]), *((n, True) for n in h["nodes"])]:
        own = layout.get(f"{h['id']}/{item['id']}") or {}
        column = 1 if node or item["kind"] == "patch" else 0 if rows[0] <= rows[2] else 2
        row, rows[column] = rows[column], rows[column] + 1
        x, y = own.get("lx"), own.get("ly")
        at[item["id"]] = (float(column * 360 if x is None else x), float(row * 150 + (70 if column == 1 else 0) if y is None else y))
    if not at:
        return {}
    middle = (sum(x for x, _ in at.values()) / len(at), sum(y for _, y in at.values()) / len(at))
    ways: dict[str, list[Point]] = defaultdict(list)
    for b in h["bundles"]:
        for here, far in ((b["a"], b["b"]), (b["b"], b["a"])):
            way = _unit(at[far][0] - at[here][0], at[far][1] - at[here][1])
            if way:
                ways[here].append(way)
    nodes = {n["id"]: n for n in h["nodes"]}
    ends = {e["id"]: e for e in h["ends"]}
    out = {}
    for key, (x, y) in at.items():
        mine = ways[key]
        along = (mine[0] if mine else None) if key in nodes else _unit(sum(w[0] for w in mine), sum(w[1] for w in mine))
        out[key] = _Place(key, (x, y), along or _unit(middle[0] - x, middle[1] - y) or (1.0, 0.0), ends.get(key), nodes.get(key))
    return out


def lay(h: Mapping[str, Any], layout: Mapping[str, Any], unknown: float | None = None) -> dict[str, _Place]:
    """Where everything lies at the bundles' true lengths, in millimetres, one without a length being ``unknown`` long;
    mirrors ``lay`` in ``formboard.ts``."""
    drawn = _places(layout, h)
    legs: dict[str, list[tuple[str, float, float]]] = defaultdict(list)
    for b in h["bundles"]:
        p, q = drawn[b["a"]].at, drawn[b["b"]].at
        own = (layout.get(f"{h['id']}/{b['id']}") or {}).get("turn")
        turn = math.atan2(q[1] - p[1], q[0] - p[0]) if own is None else math.radians(own)
        length = b["lengthMm"] if b.get("lengthMm") is not None else unknown
        if length is None:
            raise ValueError(f"{b['designator']} has no length")
        legs[b["a"]].append((b["b"], turn, length))
        legs[b["b"]].append((b["a"], turn, -length))
    at: dict[str, Point] = {}
    top = 0.0
    for start in drawn:
        if start in at:
            continue
        mine, waiting = {start: (0.0, 0.0)}, [start]
        for here in waiting:
            for far, turn, length in legs[here]:
                if far not in mine:
                    mine[far] = (mine[here][0] + math.cos(turn) * length, mine[here][1] + math.sin(turn) * length)
                    waiting.append(far)
        left, high = min(x for x, _ in mine.values()), min(y for _, y in mine.values())
        at |= {key: (x - left, y - high + top) for key, (x, y) in mine.items()}
        top += max(y for _, y in mine.values()) - high + _APART
    out = {}
    for key, place in drawn.items():
        ways = [way for far, _, _ in legs[key] if (way := _unit(at[far][0] - at[key][0], at[far][1] - at[key][1]))]
        way = (ways[0] if ways else None) if place.node else _unit(sum(w[0] for w in ways), sum(w[1] for w in ways))
        out[key] = replace(place, at=at[key], way=way or (1.0, 0.0))
    return out


def _to_scale(h: Mapping[str, Any], layout: Mapping[str, Any]) -> dict[str, _Place]:
    """The Layout view with To scale on, in its units; mirrors ``board`` in ``formboard.ts``."""
    known = sorted(b["lengthMm"] for b in h["bundles"] if b.get("lengthMm"))
    middling = known[len(known) // 2] if known else 100.0
    unit = 200 / middling
    return {key: replace(p, at=(p.at[0] * unit, p.at[1] * unit)) for key, p in lay(h, layout, middling).items()}


def _from_line(p: Point, a: Point, b: Point) -> float:
    """How far ``p`` is from the line between ``a`` and ``b``."""
    dx, dy = b[0] - a[0], b[1] - a[1]
    t = min(1.0, max(0.0, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / ((dx * dx + dy * dy) or 1.0)))
    return math.dist(p, (a[0] + dx * t, a[1] + dy * t))


def _half(end: Mapping[str, Any]) -> float:
    """Half a housing's height, by its cavities."""
    return min(42.0, max(13.0, math.ceil(len(end["pins"]) / 2) * 2.6 + 4))


def _girth(b: Mapping[str, Any]) -> float:
    if not b["wires"]:
        return 8.0
    return min(56.0, max(6.0, (b.get("diameterMm") or 1.7 * math.sqrt(len(b["wires"]))) * 4))


_CIRCLE_16 = tuple((math.cos(math.tau * i / 16), math.sin(math.tau * i / 16)) for i in range(16))
_CIRCLE_8 = tuple((math.cos(math.tau * i / 8), math.sin(math.tau * i / 8)) for i in range(8))
#: Pin-dot radius in mm below which adjacent pins merge into vertical strips per column.
_PIN_STRIP_MM = 0.15
#: Pin-dot radius in mm below which an 8-point octagon is indistinguishable from 16 points.
_PIN_OCTAGON_MM = 0.25


class _Pen:
    """Draws in layout units about a point and direction, onto the sheet."""

    def __init__(self, builder: SheetBuilder, at: Point, way: Point, scale: float) -> None:
        self.builder, self.at, self.way, self.scale = builder, at, way, scale

    def to(self, x: float, y: float) -> Point:
        (ux, uy), k = self.way, self.scale
        return self.at[0] + (x * ux - y * uy) * k, self.at[1] + (x * uy + y * ux) * k

    def path(self, *points: Point, fill: str = "none", close: bool = False, width: float = 0.3, colour: str = INK) -> None:
        self.builder.add(Polyline(tuple(self.to(*p) for p in points), width=width, colour=colour, fill=fill, close=close))

    def box(self, x: float, y: float, w: float, h: float, **style: Any) -> None:
        self.path((x, y), (x + w, y), (x + w, y + h), (x, y + h), close=True, **{"fill": _PAPER, **style})

    def dot(self, x: float, y: float, r: float, *, fill: str, width: float = 0.2, circle: Sequence[Point] = _CIRCLE_16) -> None:
        self.path(*((x + r * cx, y + r * cy) for cx, cy in circle), fill=fill, close=True, width=width)


def _housing(pen: _Pen, end: Mapping[str, Any]) -> None:
    half = _half(end)
    pen.path((-42, -half * 0.62), (-48, -half * 0.62), (-48, half * 0.62), (-42, half * 0.62), fill=_PAPER)
    pen.box(-42, -half, 42, 2 * half, width=0.4)
    pen.path((-6, -half), (-6, half), width=0.15)
    pins = end["pins"]
    columns = 4 if len(pins) > 60 else 3 if len(pins) > 30 else 2
    rows = max(1, math.ceil(len(pins) / columns))
    step = min(8.0, (2 * half - 8) / rows)
    radius = min(2.0, step * 0.36)
    paper_r = radius * pen.scale
    if paper_r < _PIN_STRIP_MM:
        # At 200-400 pins each dot is narrower than its stroke; merge contiguous wired/empty runs per column.
        for col in range(columns):
            start = col * rows
            if start >= len(pins):
                break
            cx = -24 - (col - (columns - 1) / 2) * 8
            col_pins = pins[start:start + rows]
            run_start = 0
            while run_start < len(col_pins):
                wired = bool(col_pins[run_start]["wires"])
                run_end = run_start + 1
                while run_end < len(col_pins) and bool(col_pins[run_end]["wires"]) == wired:
                    run_end += 1
                y0 = (run_start - (rows - 1) / 2) * step - radius
                y1 = (run_end - 1 - (rows - 1) / 2) * step + radius
                pen.box(cx - radius, y0, 2 * radius, y1 - y0, fill=INK if wired else _PAPER, width=0.12)
                run_start = run_end
        return
    circle = _CIRCLE_8 if paper_r < _PIN_OCTAGON_MM else _CIRCLE_16
    for i, pin in enumerate(pins):
        pen.dot(-24 - (i // rows - (columns - 1) / 2) * 8, (i % rows - (rows - 1) / 2) * step, radius,
                fill=INK if pin["wires"] else _PAPER, width=0.12, circle=circle)


def _fitted(pen: _Pen, end: Mapping[str, Any], girth: float) -> None:
    """Accessories behind a housing, in the order they sit on the harness."""
    kinds = {a["kind"] for a in end.get("accessories") or []}
    half, neck, at, behind = _half(end), girth / 2 + 5, 0.0, _half(end)
    if "backshell" in kinds:
        behind = min(half, neck + 3)
        pen.path((0, -half), (7, -half), (22, -behind), (22, behind), (7, half), (0, half), fill=_PAPER, close=True)
        at = 22
    if "boot" in kinds:
        start = max(behind, neck)
        pen.path((at, -start), (at + 8, -neck - (start - neck) * 0.25), (at + 26, -neck), (at + 26, neck),
                 (at + 8, neck + (start - neck) * 0.25), (at, start), fill=_TUBE, close=True)
        for x in (at + 12, at + 17, at + 22):
            pen.path((x, -neck), (x, neck), width=0.15)
        at += 26
    if "strain relief" in kinds:
        pen.box(at, -neck, 16, 2 * neck)
        pen.box(at + 3, -neck - 5, 10, 2 * neck + 10)
        at += 16
    if "label" in kinds:
        pen.box(at + 5, -neck, 20, 2 * neck)


def _shape(pen: _Pen, place: _Place, girth: float) -> None:
    if place.end:
        kind = place.end["kind"]
        if kind == "terminal":
            pen.box(-12, -5, 16, 10)
            pen.dot(-22, 0, 11, fill=_PAPER, width=0.3)
            pen.dot(-22, 0, 5, fill=_PAPER)
        elif kind == "lead":
            pen.box(-10, -4, 14, 8)
            for y in (-2, 0, 2):
                pen.path((-10, y), (-25, y))
        else:
            _housing(pen, place.end)
            _fitted(pen, place.end, girth)
        return
    kind = place.node["kind"] if place.node else "branch"
    if kind == "branch":
        return
    pen.box(-16, -7, 32, 14, width=0.4)
    bars = {"splice": ((-7, 0.3), (7, 0.3)), "resistor": ((-8, 0.6), (-2, 0.6), (8, 0.6)), "diode": ((9, 0.9),), "fuse": ()}[kind]
    if kind == "fuse":
        pen.path((-16, 0), (16, 0), width=0.4)
    for x, width in bars:
        pen.path((x, -7), (x, 7), width=width)


def _cover(pen: _Pen, kind: str, x: float, length: float, half: float) -> None:
    """A covering over ``length`` from ``x``, told apart by its hatch in black and white too."""
    pen.box(x, -half, length, 2 * half, fill=_PAPER)

    def hatch(lean: float, step: float) -> None:
        """Lines across, ``lean`` further on at the far edge, clipped to the covering."""
        for i in range(-int(abs(lean) / step) - 1, int((length + abs(lean)) / step) + 2):
            start = i * step
            t, u = 0.0, 1.0
            if lean:
                t, u = sorted((-start / lean, (length - start) / lean))
                t, u = max(t, 0.0), min(u, 1.0)
            if t < u and (lean or 0 < start < length):
                pen.path((x + start + lean * t, half * (2 * t - 1)), (x + start + lean * u, half * (2 * u - 1)), width=0.13)

    if kind == "braid":
        hatch(2 * half, 7)
        hatch(-2 * half, 7)
    elif kind == "tape":
        hatch(half * 0.8, 9)
    elif kind == "sleeve":
        for i in range(1, 4):
            pen.path((x, -half + i * half / 2), (x + length, -half + i * half / 2), width=0.1)
    elif kind == "boot":
        hatch(0, 5)


# ------------------------------------------------------------------------------------------------ formboard


def _title_case(kind: str) -> str:
    return kind[:1].upper() + kind[1:]


def _write(builder: SheetBuilder, at: Point, lines: Sequence[tuple[str, float, bool, str]], *, up: bool) -> None:
    """Centred lines, stacked away from ``at``."""
    lines = [line for line in lines if line[0]]
    y = at[1] - sum(size * 1.3 for _, size, _, _ in lines) if up else at[1]
    for value, size, bold, colour in lines:
        y += size * 1.3
        builder.text(at[0], y - size * 0.3, _text(value, "sans", bold), size=size, bold=bold, anchor="middle", colour=colour)


def _bundle_words(b: Mapping[str, Any]) -> tuple[list[str], list[str]]:
    """What is written over and under a bundle, longest first; the bundle table always has all of it."""
    length = f"{'~' if b.get('estimated') else ''}{number(b['lengthMm'])} mm" if b.get("lengthMm") is not None else "Length unknown"
    count = f"{len(b['wires'])} {'wire' if len(b['wires']) == 1 else 'wires'}"
    size = f"dia {number(b['diameterMm'])} mm" if b.get("diameterMm") is not None else ""
    covers = ", ".join(_title_case(c["kind"]) for c in b.get("coverings") or [])
    under = [", ".join(filter(None, words)) for words in ((count, size, covers), (count, size), (count,))]
    # With no room for both on one line, the length goes under the name.
    return [f"{b['designator']}  {length}", b["designator"]], [*dict.fromkeys(under), length]


def _along(builder: SheetBuilder, a: Point, b: Point, half: float, words: tuple[list[str], list[str]], room: float, warn: bool) -> None:
    angle = math.degrees(math.atan2(b[1] - a[1], b[0] - a[0]))
    angle = angle - 180 if angle > 90 else angle + 180 if angle <= -90 else angle
    turn = math.radians(angle)
    middle = ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)
    for choices, size, bold, off, colour in ((words[0], 2.6, True, -half - 1.2, _WARN if warn else INK),
                                             (words[1], 2.1, False, half + 2.8, MUTED)):
        fitting = [w for w in choices if text_width(_text(w, "sans", bold), size, bold=bold) <= room]
        value = _text(fitting[0] if fitting else choices[-1], "sans", bold)
        if choices is words[0]:
            short = value == _text(choices[-1], "sans", bold)
        elif short:
            value = _text(choices[-1], "sans", bold)
        elif not fitting:
            value = ""
        if value:
            builder.text(middle[0] - math.sin(turn) * off, middle[1] + math.cos(turn) * off, value, size=size, bold=bold,
                         anchor="middle", rotation=angle, colour=colour)


def _notes(h: Mapping[str, Any], scaled: bool, *, wired: Sequence[Mapping[str, Any]] | None = None) -> list[str]:
    given = h["defaults"]
    out = [f"{'Bundles are drawn in proportion to their lengths' if scaled else 'Not to scale'}. Lengths are in millimetres."]
    unknown = [b["designator"] for b in h["bundles"] if b.get("lengthMm") is None] if scaled else []
    if unknown:
        out.append(f"Not in proportion, having no length: {', '.join(unknown)}.")
    if any(b.get("lengthMm") is None for b in h["bundles"]) or any(w.get("cutMm") is None for w in h["wires"]):
        out.append("Some lengths are unknown. Do not cut wire from this drawing until they are given.")
    if any(b.get("estimated") for b in h["bundles"]):
        out.append("Lengths marked ~ are estimates nobody has measured.")
    if any(p.get("unchecked") for e in h["ends"] for p in e["pins"]):
        out.append("Contacts and seals marked * are not checked against their wire.")
    rows = outputs.wire_rows(h) if wired is None else wired
    if any(w.get("lengthBasis") == "bundles" and (term or {}).get("mm") for w in h["wires"] for end in ("a", "b")
           for key, term in ((w.get("lengths") or {}).get(end) or {}).items() if key != "strip"):
        out.append("Cut lengths taken from bundles include what each end takes: insertion depth, entry length and extra.")
    if any(r["not_in_catalog"] for r in rows):
        out.append("Cut lengths marked * leave out an insertion depth or entry length that the catalog does not have.")
    if given.get("bendRatio"):
        out.append(f"Minimum bend radius is {number(given['bendRatio'])} times the bundle diameter.")
    return [_text(note, "sans") for note in out]


def _sheathe(builder: SheetBuilder, at: Mapping[str, Point], key: str, bundles: Sequence[Mapping[str, Any]], kind: str, symbol: float,
             girth: Callable[[Mapping[str, Any]], float]) -> None:
    """A boot or covering on a branch: one piece with a leg along each bundle."""
    legs = [(_unit(at[far][0] - at[key][0], at[far][1] - at[key][1]) or (1.0, 0.0), girth(b) + 8)
            for b in bundles for here, far in ((b["a"], b["b"]), (b["b"], b["a"])) if here == key]
    for grow, colour in ((0.6, INK), (0.0, _PAPER)):
        for way, wide in legs:
            end = _Pen(builder, at[key], way, symbol).to(24, 0)
            builder.line(*at[key], *end, width=wide * symbol + grow, colour=colour)
    for way, wide in legs if kind == "boot" else []:
        for x in (18, 24, 30):
            _Pen(builder, at[key], way, symbol).path((x, -wide / 2), (x, wide / 2), width=0.13)


#: The radius of a note's number in its circle, mm.
_ROUND = 2.3


def _number(builder: SheetBuilder, at: Point, value: int) -> None:
    corners = [(at[0] + math.cos(math.tau * i / 32) * _ROUND, at[1] + math.sin(math.tau * i / 32) * _ROUND) for i in range(32)]
    builder.add(Polyline(tuple(corners), width=0.25, colour=INK, fill=_PAPER, close=True))
    builder.text(at[0], at[1] + 0.85, str(value), size=2.4 if value < 10 else 2.1, bold=True, anchor="middle", colour=INK)


#: The notes side by side on one thing.
_IN_ROW = 8


def _numbers(builder: SheetBuilder, at: Point, values: Sequence[int], on: Point) -> None:
    """The notes on one thing, side by side with their middle ``at`` a point, and more rows ``on`` from there."""
    step = 2 * _ROUND + 0.8
    for first in range(0, len(values), _IN_ROW):
        row, n = values[first:first + _IN_ROW], first // _IN_ROW
        for i, value in enumerate(row):
            _number(builder, (at[0] + (i - (len(row) - 1) / 2) * step + on[0] * n * step, at[1] + on[1] * n * step), value)


def _lines(text: str, width: float, size: float) -> list[str]:
    """``text`` in lines of at most ``width``; a word longer than one, such as a link, goes on in the next."""
    words = []
    for word in text.split():
        while text_width(word, size) > width:
            cut = next(n for n in range(len(word) - 1, 0, -1) if n == 1 or text_width(word[:n], size) <= width)
            words.append(word[:cut])
            word = word[cut:]
        words.append(word)
    return _wrap(" ".join(words), width, size) or [""]


def draw_harness(builder: SheetBuilder, h: Mapping[str, Any], places: Mapping[str, _Place], at: Mapping[str, Point], symbol: float,
                 girth: Callable[[Mapping[str, Any]], float] = _girth, noted: Mapping[str, Sequence[int]] | None = None) -> None:
    """Bundles, coverings, connectors and their names with each place ``at`` a point on the sheet, ``symbol`` millimetres
    to a symbol's unit. ``noted`` are the numbers of the notes on each item."""
    noted = noted or {}
    girths: dict[str, float] = defaultdict(float)
    for b in h["bundles"]:
        for key in (b["a"], b["b"]):
            girths[key] = max(girths[key], girth(b))

    # Every outline goes down before any fill, so bundles run into each other at a branch.
    for grow, colour in ((0.6, INK), (0.0, _TUBE)):
        for b in h["bundles"]:
            builder.line(*at[b["a"]], *at[b["b"]], width=girth(b) * symbol + grow, colour=colour)
    for b in h["bundles"]:
        a, z = at[b["a"]], at[b["b"]]
        way = _unit(z[0] - a[0], z[1] - a[1]) or (1.0, 0.0)
        full = math.dist(a, z) / symbol
        clear = min(30.0, full * 0.2)
        for i, c in enumerate(b.get("coverings") or []):
            share = min(1.0, c["lengthMm"] / b["lengthMm"]) if c.get("lengthMm") is not None and b.get("lengthMm") else 1.0
            length = max(8.0, (full - 2 * clear) * share - i * 16)
            _cover(_Pen(builder, a, way, symbol), c["kind"], (full - length) / 2, length, girth(b) / 2 + 3 + i * 2)

    loose: dict[tuple[str, str], int] = defaultdict(int)
    for w in h["wires"]:
        if not w["route"] and w["a"]["at"] != w["b"]["at"]:
            loose[tuple(sorted((w["a"]["at"], w["b"]["at"])))] += 1  # type: ignore[index]
    for (p, q), count in loose.items():
        a, z = at[p], at[q]
        dashes = max(1, int(math.dist(a, z) / 5))
        for i in range(dashes):
            t, u = i / dashes, (i + 0.6) / dashes
            builder.line(a[0] + (z[0] - a[0]) * t, a[1] + (z[1] - a[1]) * t, a[0] + (z[0] - a[0]) * u, a[1] + (z[1] - a[1]) * u,
                         width=0.35, colour=_WARN)
        _along(builder, a, z, 0, ([f"{count} not routed"], [""]), 1e9, True)

    for key, place in places.items():
        if place.node and place.node.get("coverings"):
            _sheathe(builder, at, key, h["bundles"], place.node["coverings"][0]["kind"], symbol, girth)
        _shape(_Pen(builder, at[key], place.way, symbol), place, girths[key])

    for b in h["bundles"]:
        a, z = at[b["a"]], at[b["b"]]
        grown = girth(b) / 2 + (3 + 2 * len(b["coverings"]) if b.get("coverings") else 0)
        _along(builder, a, z, grown * symbol, _bundle_words(b), math.dist(a, z) - 56 * symbol, b.get("lengthMm") is None)
        if b["id"] in noted:
            # Under its words.
            turn = math.atan2(z[1] - a[1], z[0] - a[0])
            side = 1 if math.cos(turn) > 1e-9 or (abs(math.cos(turn)) <= 1e-9 and math.sin(turn) > 0) else -1
            off = (grown * symbol + 2.8 + _ROUND + 1.6) * side
            _numbers(builder, ((a[0] + z[0]) / 2 - math.sin(turn) * off, (a[1] + z[1]) / 2 + math.cos(turn) * off), noted[b["id"]],
                     (-math.sin(turn) * side, math.cos(turn) * side))
    names = outputs.place_names(h)
    for key, place in places.items():
        item = place.end or place.node or {}
        part, x, y = item.get("part") or "", *at[key]
        if place.end:
            # Clear of the harness: beside the housing's middle, on the side it does not leave from.
            up = not (abs(place.way[1]) > abs(place.way[0]) and place.way[1] < 0)
            tall = abs(place.way[1]) > 0.7
            out = _half(place.end) * abs(place.way[0]) + (46 if tall else 24) * abs(place.way[1]) + (4 if tall else 3)
            lines = [(item["designator"], 3.4, True, INK), (names[key], 2.6, False, INK), (part, 2.1, False, MUTED)]
            x, y = (x, y) if tall else (x - place.way[0] * 21 * symbol, y - place.way[1] * 21 * symbol)
            if not tall:
                # The side a bundle of another connector passes is the worse one.
                others = [(at[b["a"]], at[b["b"]]) for b in h["bundles"] if key not in (b["a"], b["b"])]
                above, under = (min((_from_line((x, y + side * (out * symbol + 6)), *line) for line in others), default=math.inf) for side in (-1, 1))
                # Its own bundle runs up or down from here: the other side is clear of it.
                up = under < 14 <= above if place.way[1] < -0.25 else above >= 14 or above >= under
            spot = (x, y + (-out if up else out) * symbol)
        else:
            # Above, unless a bundle runs up from here and none runs down.
            runs = [_unit(at[far][0] - x, at[far][1] - y) or (1.0, 0.0) for b in h["bundles"] if key in (b["a"], b["b"])
                    for far in (b["b"] if b["a"] == key else b["a"],)]
            up, out = not any(r[1] < -0.35 for r in runs) or any(r[1] > 0.35 for r in runs), girths[key] / 2 + 8
            branch = item.get("kind") == "branch"
            lines = [(item["designator"], 2.4, not branch, MUTED if branch else INK), (item.get("value") or "", 2.2, False, INK),
                     (names[key], 2.2, False, INK), (part, 2.1, False, MUTED)]
            spot = (x, y + (-out if up else out) * symbol)
        _write(builder, spot, lines, up=up)
        if key in noted:
            # Across from its name.
            _numbers(builder, (spot[0], y + (out * symbol + _ROUND + 1) * (1 if up else -1)), noted[key], (0, 1 if up else -1))


def _formboard(h: Mapping[str, Any], layout: Mapping[str, Any], scaled: bool, *, wired: Sequence[Mapping[str, Any]] | None = None) -> SheetBuilder:
    places = _to_scale(h, layout) if scaled else _places(layout, h)
    xs, ys = [p.at[0] for p in places.values()] or [0.0], [p.at[1] for p in places.values()] or [0.0]
    span = max(max(xs) - min(xs), 1.0), max(max(ys) - min(ys), 1.0)
    notes = _notes(h, scaled, wired=wired)
    for size in ("A3", "A2", "A1"):
        body = body_rect(size)
        # To scale, short bundles need the whole sheet for their words; symbols keep their size.
        scale = min((body.width - 2 * _SIDE) / span[0], (body.height - 2 * _ENDS) / span[1], math.inf if scaled else _MOST)
        if scale >= _LEAST:
            break
    builder = SheetBuilder("formboard", h["name"], size, sheet_style=PRISM_STYLE)
    symbol = min(max(scale, _LEAST), _MOST)
    origin = (body.x + body.width / 2 - (min(xs) + max(xs)) / 2 * scale, body.y + body.height / 2 - (min(ys) + max(ys)) / 2 * scale)
    at = {k: (origin[0] + p.at[0] * scale, origin[1] + p.at[1] * scale) for k, p in places.items()}

    noted: dict[str, list[int]] = defaultdict(list)
    for i, note in enumerate(h.get("notes") or [], 1):
        for item in note.get("at") or []:
            noted[item].append(i)
    draw_harness(builder, h, places, at, symbol, noted=noted)
    # Two lists of notes would share their numbers.
    draw_notes(builder, notes, (body.x + 4, body.bottom + 4), width=body.width - 125, title="ABOUT THIS DRAWING" if h.get("notes") else "NOTES")
    return builder


# ------------------------------------------------------------------------------------------------ notes and pictures


_ACROSS, _CAPTION = 3, 9.0


def _note_sheets(h: Mapping[str, Any], picture: Callable[[str], bytes] | None) -> list[SheetBuilder]:
    """What the workshop has to know, then the pictures, three across."""
    notes, shown = h.get("notes") or [], (h.get("pictures") or []) if picture else []
    if not notes and not shown:
        return []
    called = outputs.designators(h)
    body = body_rect(_TABLE_SIZE)
    area = Rect(body.x + 4, body.y + 5, body.width - 8, body.height - 8)
    sheets: list[SheetBuilder] = []

    def sheet(title: str) -> float:
        sheets.append(SheetBuilder(f"notes-{len(sheets) + 1}", h["name"], _TABLE_SIZE, sheet_style=PRISM_STYLE))
        sheets[-1].text(area.x, area.y + 3.2, title, size=3.4, family="display", colour=INK)
        return area.y + 9.0

    y = sheet("BUILD NOTES" if notes else "PICTURES")
    size, left = 3.0, area.x + 2 * _ROUND + 4
    for i, note in enumerate(notes, 1):
        lines = [line for part in note["text"].splitlines() for line in _lines(_text(part, "sans"), 230.0, size)]
        about = ", ".join(called[item] for item in note.get("at") or [] if item in called)
        for first in range(0, len(lines), 50):
            some = lines[first:first + 50]
            tall = max(len(some) * size * 1.45, 2 * _ROUND) + 3.2
            if y + tall > area.bottom:
                y = sheet("BUILD NOTES, CONTINUED")
            if first == 0:
                _number(sheets[-1], (area.x + _ROUND, y + _ROUND), i)
                x = left + text_width(some[0], size) + 4
                sheets[-1].text(x, y + _ROUND + 1, fit_text(_text(about), area.right - x, 2.4), size=2.4, colour=MUTED)
            for n, line in enumerate(some):
                sheets[-1].text(left, y + _ROUND + 1 + n * size * 1.45, line, size=size, colour=INK)
            y += tall
    wide = (area.width - (_ACROSS - 1) * _GAP) / _ACROSS
    y += 3.0 if shown and notes else 0.0
    for start in range(0, len(shown), _ACROSS):
        row = [(one, _raster(one, picture)) for one in shown[start:start + _ACROSS]]  # type: ignore[arg-type]
        # As tall as its tallest picture at full width, within reason.
        tall = max(min(wide * (image.height_px / image.width_px if image else 0.5), wide * 0.75) for _, image in row)
        if y + tall + _CAPTION > area.bottom:
            y = sheet("PICTURES")
        for n, (one, image) in enumerate(row):
            _picture(sheets[-1], Rect(area.x + n * (wide + _GAP), y, wide, tall), one, image, called)
        y += tall + _CAPTION
    return sheets


def _raster(one: Mapping[str, Any], read: Callable[[str], bytes]) -> Image | None:
    """The picture, placed later; None when its file is gone or damaged."""
    from PIL import Image as Opened

    try:
        data = read(one["file"])
        with Opened.open(io.BytesIO(data)) as source:
            source.load()
            width, height = source.size
    except (errors.NotFound, OSError, SyntaxError):
        return None
    return Image(Rect(0, 0, 0, 0), data, width, height, source_digest=one["file"], label=one.get("caption") or "")


def _picture(builder: SheetBuilder, box: Rect, one: Mapping[str, Any], image: Image | None, called: Mapping[str, str]) -> None:
    if image:
        fitted = replace(image, rect=box).fitted()
        # Beside its caption's start, and down to it.
        box = Rect(box.x, box.bottom - fitted.height, fitted.width, fitted.height)
        builder.add(replace(image, rect=box))
    else:
        builder.text(box.x + box.width / 2, box.y + box.height / 2, "This picture is missing from storage", size=2.6, anchor="middle", colour=_WARN)
    builder.rect(box, colour=MUTED, width=0.18)
    about = fit_text(_text(", ".join(called[item] for item in one.get("at") or [] if item in called)), box.width / 2, 2.4)
    room = box.width - (text_width(about, 2.4) + 4 if about else 0)
    builder.text(box.x, box.bottom + 4.2, fit_text(_text(one.get("caption") or "", "sans"), room, 2.6), size=2.6, colour=INK)
    if about:
        builder.text(box.right, box.bottom + 4.2, about, size=2.4, anchor="end", colour=MUTED)



# ------------------------------------------------------------------------------------------------ tables


def _color(row: Mapping[str, Any]) -> str:
    return "/".join(filter(None, (row.get("color"), row.get("stripe"))))


def _table(title: str, columns: Sequence[tuple[str, float]], rows: Sequence[Sequence[Any]]) -> Table:
    """Columns nothing is in are left out, and a long cell wraps rather than being cut."""
    cells = [[_text(v) for v in row] for row in rows]
    kept = [i for i in range(len(columns)) if i < 2 or any(row[i] for row in cells)]
    return Table(columns=tuple(columns[i][0] for i in kept), widths=tuple(columns[i][1] for i in kept), title=_text(title, "display"),
                 rows=tuple(tuple(row[i] for i in kept) for row in cells), max_cell_lines=40)


def _others(item: Mapping[str, Any]) -> list[str]:
    """Ferrites, clips and the like, as printed."""
    return [f"{p['quantity']} × {p['part']}" if p.get("quantity", 1) > 1 else p["part"] for p in item.get("parts") or [] if p.get("part")]


def _connector_tables(h: Mapping[str, Any]) -> list[Table]:
    out, names = [], outputs.place_names(h)
    for end in outputs.in_order(h["ends"]):
        rows = outputs.end_rows(h, end)
        # The cavities before and after a wire's own row say nothing new, so each is named once.
        printed = [(r["pin"] if r["pin"] != p.get("pin") else "", r.get("signal") or r["net"] or "", r.get("wire") or r["status"],
                    r.get("awg"), r.get("mm2"), _color(r), f"{r['to']} {r['to_pin']}".strip() if r.get("to") else "", number(r.get("strip_mm")),
                    *(r[k] and r[k] + ("*" if k in r["not_checked"] else "") for k in ("contact", "seal")), r["plug"]) for p, r in zip([{}, *rows], rows)]
        fitted = [" ".join(filter(None, (_title_case(a["kind"]), a.get("part")))) for a in end.get("accessories") or []] + _others(end)
        name = names[end["id"]] or _title_case(end["kind"])
        title = "  ".join(filter(None, (end["designator"], name, outputs.own_part(end) or outputs.held(end, end.get("finish")) or "No housing chosen", *fitted)))
        out.append(_table(title, (("PIN", 13), ("SIGNAL", 36), ("WIRE", 15), ("AWG", 9), ("MM²", 9), ("COLOR", 20), ("TO", 20), ("STRIP MM", 15), ("CONTACT", 26),
                                  ("SEAL", 22), ("PLUG", 22)), printed))
    return out


def _inner_table(h: Mapping[str, Any]) -> list[Table]:
    rows = []
    for node in h["nodes"]:
        if node["kind"] == "branch" and not node.get("coverings"):
            continue
        on = [w["designator"] + (f" ({side['cavity'].upper()})" if side.get("cavity") else "")
              for w in h["wires"] for side in (w["a"], w["b"]) if side["at"] == node["id"]]
        rows.append((node["designator"], _title_case(node["kind"]), node.get("value"), " ".join(filter(None, (node.get("part"), node.get("fuse")))), " ".join(on),
                     ", ".join(" ".join(filter(None, (_title_case(c["kind"]), c.get("part")))) for c in node.get("coverings") or [])))
    return [_table("INSIDE THE HARNESS", (("ITEM", 14), ("KIND", 20), ("VALUE", 24), ("PART", 34), ("WIRES", 60), ("COVERING", 40)), rows)] if rows else []


def _wire_table(h: Mapping[str, Any], *, wired: Sequence[Mapping[str, Any]] | None = None) -> Table:
    def end(row: Mapping[str, Any], side: str) -> str:
        return " ".join(filter(None, (row[side], row[f"{side}_connector"])))

    return _table("WIRE LIST", (("WIRE", 13), ("SIGNAL", 42), ("FROM", 42), ("PIN", 17), ("TO", 42), ("PIN", 17), ("AWG", 10), ("MM²", 10), ("COLOR", 24),
                                ("GROUP", 18), ("LABEL", 26), ("PART", 36), ("CUT MM", 18), ("SOURCE", 18), ("NOTE", 40)), [
        (r["wire"], r["signal"], end(r, "from"), r["from_pin"], end(r, "to"), r["to_pin"], r["awg"], r["mm2"], _color(r),
         " ".join(filter(None, (r["cable"], r["core"], r["twist"]))), " / ".join(r["markers"]) or r["label"], r["part"] or r["comes_with"] and f"With {r['comes_with']}",
         (number(r["cut_length_mm"]) or "Unknown") + ("*" if r["not_in_catalog"] else ""), r["length_source"] if r["cut_length_mm"] is not None else "", r["note"])
        for r in (outputs.wire_rows(h) if wired is None else wired)])


def _length_source(bundle: Mapping[str, Any]) -> str:
    if bundle.get("lengthMm") is None:
        return ""
    if bundle.get("estimated"):
        return "Estimated"
    measured = bundle.get("measured")
    return outputs.TOOLS.get(measured["tool"], measured["tool"]) if measured else "Typed"


def _bundle_table(h: Mapping[str, Any]) -> list[Table]:
    called = outputs.designators(h)
    rows = [(b["designator"], b.get("label"), called[b["a"]], called[b["b"]], number(b.get("lengthMm")) or "Unknown", _length_source(b),
             len(b["wires"]), number(b.get("diameterMm")), number(b.get("minBendMm")),
             ", ".join([*(" ".join(filter(None, (_title_case(c["kind"]), c.get("part"), f"{number(c['lengthMm'])} mm" if c.get("lengthMm") else "")))
                         for c in b.get("coverings") or []), *_others(b)])) for b in h["bundles"]]
    return [_table("BUNDLES", (("BUNDLE", 16), ("NAME", 24), ("FROM", 14), ("TO", 14), ("LENGTH MM", 20), ("SOURCE", 20), ("WIRES", 13), ("DIA MM", 15),
                               ("MIN BEND MM", 23), ("COVERING AND PARTS", 50)), rows)] if rows else []


def _cable_table(h: Mapping[str, Any]) -> list[Table]:
    called = outputs.designators(h)
    rows = [(c["designator"], _title_case("ready-made cable" if c.get("bought") else c["kind"]) + (", shielded" if c.get("shielded") else ""), c.get("label"), c.get("part"),
             " ".join(called[w] for w in c["wires"]), number(c.get("cutMm")) or "Unknown") for c in h["cables"]]
    return [_table("CABLES AND TWISTS", (("ITEM", 14), ("KIND", 28), ("NAME", 24), ("PART", 34), ("WIRES", 50), ("CUT MM", 18)), rows)] if rows else []


def _mating_table(h: Mapping[str, Any]) -> list[Table]:
    """What it plugs into, where that is more than the boards its connector tables name."""
    rows = [(r["connector"], r["label"], r["part"], r["mates"], r["mates_part"], ", ".join(r["mates_harnesses"]), r["saver"], r["pins"])
            for r in outputs.mating_rows(h)]
    if not any(e["kind"] == "patch" or e.get("saver") for e in h["ends"]):
        return []
    return [_table("MATING LIST", (("PLUG", 14), ("NAME", 24), ("PART", 34), ("INTO", 32), ("PART", 34), ("FROM HARNESS", 40), ("SAVER", 30), ("PINS", 12)), rows)]


def _bom_table(h: Mapping[str, Any]) -> list[Table]:
    def length(r: Mapping[str, Any]) -> str:
        unknown = f"{r['unknown_lengths']} unknown" if r["unknown_lengths"] else ""
        return " + ".join(filter(None, (number(r.get("total_length_mm")), unknown)))

    rows = [(_title_case(r["kind"]), r["mpn"] or ("" if r["quantity"] == 0 else "Not chosen"), r.get("manufacturer"), r["description"], r["quantity"], length(r), " ".join(r["used_on"]))
            for r in outputs.bom_rows(h)]
    return [_table("BILL OF MATERIALS", (("ITEM", 24), ("MPN", 44), ("MANUFACTURER", 34), ("DESCRIPTION", 40), ("QTY", 12), ("TOTAL LENGTH MM", 28),
                                         ("USED ON", 70)), rows)] if rows else []


def _table_sheets(tables: Sequence[Table], title: str) -> list[SheetBuilder]:
    """The tables in order, down each column and then across, on as many sheets as they need."""
    body = body_rect(_TABLE_SIZE)
    area = Rect(body.x + 4, body.y + 5, body.width - 8, body.height - 8)
    sheets: list[SheetBuilder] = []
    x, y, wide = math.inf, area.y, 0.0
    for table in tables:
        if table.width() > area.width:
            table = table.scaled(area.width / table.width())
        rest: Table | None = table
        while rest is not None:
            if x + rest.width() > area.right + 1e-6:
                sheets.append(SheetBuilder(f"tables-{len(sheets) + 1}", title, _TABLE_SIZE, sheet_style=PRISM_STYLE))
                x, y, wide = area.x, area.y, 0.0
            head, tail = rest.split(area.bottom - y, sheet_style=PRISM_STYLE)
            # A few rows at the foot of a column read worse than a fresh one.
            if head is not None and tail is not None and len(head.rows) < 3 and y > area.y:
                head, tail = None, rest
            if head is None and y == area.y:
                raise ValueError(f"a row of {rest.title!r} is taller than a sheet")
            if head is not None:
                y = draw_table(sheets[-1], head, (x, y)) + _GAP
                wide = max(wide, head.width())
            rest = tail
            if rest is not None:
                x, y, wide = x + wide + _GAP, area.y, 0.0
    return sheets


def _finish(builder: SheetBuilder, index: int, count: int, h: Mapping[str, Any], title: Title) -> Sheet:
    comments = {"1": f"System: {_text(title.system, 'sans')}", "2": _text(", ".join(filter(None, (f"Harness: {h['designator']}", outputs.part_name(h)))), "sans"), "3": f"Status: {_text(title.status, 'sans')}",
                "4": "Some boards are hidden from whoever made this copy" if title.partial else ""}
    shell = default_worksheet_elements(
        width_mm=builder.width, height_mm=builder.height, paper_name=builder.size, title=_text(f"{h['id'].upper()} {h['name']}", "display"), key="harness", style=PRISM_STYLE,
        context={"title_comments": comments, "company": "Prism System Builder", "sheet_index": index, "sheet_count": count,
                 "document_name": title.file.removesuffix(".pdf"), "revision": "Draft" if title.revision is None else str(title.revision), "release_date": title.date})
    sheet = builder.build()
    return replace(sheet, elements=(*shell, *sheet.elements))


def sheets(h: Mapping[str, Any], layout: Mapping[str, Any], title: Title, scaled: bool = False, picture: Callable[[str], bytes] | None = None,
           *, wired: Sequence[Mapping[str, Any]] | None = None) -> list[Sheet]:
    """``picture`` reads one of the system's pictures by its name; without it none is printed."""
    h = {**h, "designator": h["id"].upper()}
    rows = outputs.wire_rows(h) if wired is None else wired
    tables = [*_connector_tables(h), *_inner_table(h), *([_wire_table(h, wired=rows)] if h["wires"] else []), *_cable_table(h), *_bundle_table(h), *_mating_table(h), *_bom_table(h)]
    drawn = [_formboard(h, layout, scaled, wired=rows), *_note_sheets(h, picture), *_table_sheets(tables, h["name"])]
    return [_finish(builder, i, len(drawn), h, title) for i, builder in enumerate(drawn, 1)]


def pdf(h: Mapping[str, Any], layout: Mapping[str, Any], title: Title, scaled: bool = False, picture: Callable[[str], bytes] | None = None,
        *, wired: Sequence[Mapping[str, Any]] | None = None) -> bytes:
    return render_pdf_pages(sheets(h, layout, title, scaled, picture, wired=wired))


__all__ = ["Title", "draw_harness", "pdf", "sheets"]
