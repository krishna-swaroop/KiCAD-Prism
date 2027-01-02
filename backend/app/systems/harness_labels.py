"""Labels for a harness on the bench: one per connector and bundle, two per wire.

Each says what it is on by its whole number (``H1-W7``: every harness has a W7) and
carries a QR code. A wire's opens its trace; a connector's or bundle's opens the
harness with it selected. The code names the thing, not where it leads, so a
label stays right when the design changes.

Printed on A4 label sheets, or as CSV for a label printer.
"""

from __future__ import annotations

import io
from dataclasses import dataclass
from typing import Any, Iterable, Mapping
from urllib.parse import quote

import pikepdf
import segno

from app.core import errors
from app.release_studio.documents.layout import Rect, Rectangle, SheetBuilder, fit_text, text_width
from app.release_studio.documents.pdf import render_pdf_pages
from app.release_studio.documents.style import INK, MUTED
from app.systems.harness_drawing import _text
from app.systems.harness_formboard import PAPERS, _Page
from app.systems.harness_outputs import designators, in_order, own_part, place_names, wire_rows

KINDS = ("connectors", "bundles", "wires")
COLUMNS = ("kind", "label", "name", "detail", "harness", "part_number", "part_revision", "revision", "url")
_MOST = 5000
#: A line's height to its text's.
_LINE = 1.45


class NothingToLabel(errors.Invalid):
    code = "system_labels_empty"


@dataclass(frozen=True)
class _Stock:
    """An A4 sheet of labels, in millimetres."""

    width: float
    height: float
    columns: int
    rows: int
    left: float
    top: float
    #: From one label's left edge to the next one's.
    pitch: float
    text: float


#: The two common A4 label sheets: 65 and 21 to a sheet.
STOCKS = {
    "small": _Stock(38.1, 21.2, 5, 13, 4.65, 10.7, 40.65, 2.1),
    "large": _Stock(63.5, 38.1, 3, 7, 7.2, 15.15, 66.05, 3.2),
}


@dataclass(frozen=True)
class Label:
    kind: str
    code: str
    #: What a person calls it: the board and connector, the bundle's name or the signal.
    name: str
    detail: str
    url: str
    #: For a wire, ((near connector, near pin), (far connector, far pin)), kept apart so pins with spaces are not split.
    ends: tuple[tuple[str, str], tuple[str, str]] | None = None


def labels(h: Mapping[str, Any], system_id: str, base_url: str, kinds: Iterable[str],
           *, wired: Iterable[Mapping[str, Any]] | None = None) -> list[Label]:
    """In the harness's order; a wire's two labels follow each other, each with its own end first."""
    kinds = set(kinds)
    own, called, names = h["id"].upper(), designators(h), place_names(h)
    page = f"{base_url.rstrip('/')}/system/{quote(system_id)}?"

    def shown(item: str, view: str = "") -> str:
        return f"{page}harness={quote(h['id'])}{view}&select={quote(h['id'])}/{quote(item)}"

    out = []
    if "connectors" in kinds:
        out += [Label("Connector", f"{own}-{e['designator']}", names[e["id"]], own_part(e) or "", shown(e["id"])) for e in in_order(h["ends"])]
    if "bundles" in kinds:
        out += [Label("Bundle", f"{own}-{b['designator']}", b.get("label") or "", f"{called[b['a']]} – {called[b['b']]}", shown(b["id"], "&hview=layout"))
                for b in h["bundles"]]
    if "wires" in kinds:
        for wire, row in zip(h["wires"], wire_rows(h) if wired is None else wired):
            pair = ((row["from"], row["from_pin"]), (row["to"], row["to_pin"]))
            ends = [" ".join(filter(None, end)) for end in pair]
            name = " ".join(filter(None, (row["signal"], row["label"])))
            url = f"{page}item={quote(h['id'])}/{quote(wire['id'])}"
            out += [Label("Wire", f"{own}-{wire['designator']}", name, f"{near} → {far}", url, ends=(a, b))
                    for (near, far), (a, b) in ((ends, pair), (ends[::-1], pair[::-1]))]
    if not out:
        raise NothingToLabel("This harness has none of these to label")
    if len(out) > _MOST:
        raise NothingToLabel(f"That is {len(out)} labels; at most {_MOST} print at once")
    return out


def rows(found: Iterable[Label], h: Mapping[str, Any], revision: str) -> list[dict[str, Any]]:
    return [{"kind": x.kind, "label": x.code, "name": x.name, "detail": x.detail, "harness": h["name"],
             "part_number": h.get("partNumber"), "part_revision": h.get("partRevision"), "revision": revision, "url": x.url}
            for x in found]


def _code(builder: SheetBuilder, url: str, at: Rect, cache: dict[str, Any] | None = None) -> None:
    """The QR code, dark runs of each row as one bar."""
    matrix = cache.get(url) if cache is not None else None
    if matrix is None:
        matrix = segno.make(url, error="m", micro=False).matrix
        if cache is not None:
            cache[url] = matrix
    module = at.width / len(matrix)
    for y, row in enumerate(matrix):
        x = 0
        while x < len(row):
            end = x
            while end < len(row) and row[end]:
                end += 1
            if end > x:
                builder.add(Rectangle(Rect(at.x + x * module, at.y + y * module, (end - x) * module, module), width=0, colour="none", fill="#000000"))
            x = end + 1


def _wrap(text: str, room: float, size: float, most: int) -> list[str]:
    """``text`` over at most ``most`` lines, broken at spaces; what is left over stays on the last."""
    lines: list[str] = []
    for word in text.split():
        longer = f"{lines[-1]} {word}" if lines else word
        if lines and (len(lines) >= most or text_width(longer, size) <= room):
            lines[-1] = longer
        else:
            lines.append(word)
    return lines


def _wrap_chunks(text: str, room: float, size: float) -> list[str]:
    """Break ``text`` into lines fitting ``room`` at ``size``, splitting at spaces first and mid-word only when needed."""
    limit = room * 0.999
    lines: list[str] = []
    for word in text.split():
        parts: list[str] = []
        rest = word
        while text_width(rest, size) > limit and len(rest) > 1:
            cut = next((n for n in range(len(rest) - 1, 0, -1) if text_width(rest[:n], size) <= limit), 1)
            parts.append(rest[:cut])
            rest = rest[cut:]
        parts.append(rest)
        for part in parts:
            longer = f"{lines[-1]} {part}" if lines and part == parts[0] else ""
            if longer and text_width(longer, size) <= limit:
                lines[-1] = longer
            else:
                lines.append(part)
    return lines or [text]


def _wire_end_lines(prefix: str, connector: str, pin: str, room: float, size: float) -> list[tuple[str, float]]:
    """Format one wire end, keeping the arrow, connector designator, and full pin intact."""
    head = f"{prefix}{connector}"
    full = f"{head} {pin}" if pin else head
    wide = text_width(full, size)
    if wide <= room:
        return [(full, size)]
    min_size = size * 0.7
    shrunk = size * (room * 0.999) / wide
    if shrunk >= min_size:
        return [(full, shrunk)]
    # Never cut the connector or arrow: keep the designator on its own line and wrap the pin underneath at min_size.
    head_wide = text_width(head, min_size)
    head_size = min_size if head_wide <= room else min_size * (room * 0.999) / head_wide
    if not pin:
        return [(head, head_size)]
    return [(head, head_size), *((chunk, min_size) for chunk in _wrap_chunks(pin, room, min_size))]


def _wire_ends(label: Label) -> tuple[tuple[str, str], tuple[str, str]] | None:
    if label.ends is not None:
        return (
            (_text(label.ends[0][0], "sans"), _text(label.ends[0][1], "sans")),
            (_text(label.ends[1][0], "sans"), _text(label.ends[1][1], "sans")),
        )
    near, arrow, far = _text(label.detail, "sans").partition("→ ")
    if not arrow:
        return None
    n_conn, _, n_pin = near.strip().partition(" ")
    f_conn, _, f_pin = far.strip().partition(" ")
    return (n_conn, n_pin), (f_conn, f_pin)


def _numbered(number: str, revision: str, room: float, size: float) -> tuple[str, float]:
    """The harness's part number over its whole width, smaller if need be. Only the number is ever cut: the
    revision is what tells two labels apart."""
    after = f" rev {revision}" if revision else ""
    full_width = text_width(number + after, size)
    if full_width <= room:
        return number + after, size
    min_size = size * 0.7
    shrunk = size * (room * 0.999) / full_width
    if shrunk >= min_size:
        return number + after, shrunk
    after_width = text_width(after, min_size) if after else 0.0
    if after_width < room:
        return fit_text(number, room - after_width, min_size) + after, min_size
    # Even a very long revision stays whole rather than losing its distinguishing suffix.
    kept = f"…{after}" if number else after
    return kept, min(min_size, min_size * (room * 0.999) / text_width(kept, min_size))


def _draw(builder: SheetBuilder, label: Label, box: Rect, stock: _Stock, foot: str, number: tuple[str, str],
          codes: dict[str, Any] | None = None) -> None:
    # The quiet zone a reader needs round the code is the margin and the gap beside it.
    inner = box.inset(2.5)
    side = min(inner.height, inner.width * 0.45)
    _code(builder, label.url, Rect(inner.x, inner.y + (inner.height - side) / 2, side, side), codes)
    left = inner.x + side + 2.0
    room, size = inner.right - left, stock.text
    # Where a wire goes has its own lines: connector, arrow and pin stay whole.
    wire_ends = _wire_ends(label)
    if wire_ends is not None:
        (near_conn, near_pin), (far_conn, far_pin) = wire_ends
        below = [
            *_wire_end_lines("", near_conn, near_pin, room, size),
            *_wire_end_lines("→ ", far_conn, far_pin, room, size),
        ]
    else:
        detail = _text(label.detail, "sans")
        below = [(detail, size)] if detail else []
    spare = int((inner.height - (size * 1.5 + size * 0.8) * _LINE) / (size * _LINE)) - len(below)
    own = [(*_numbered(_text(number[0], "sans"), _text(number[1], "sans"), room, size * 0.8), False, INK)] if number[0] else []
    lines = [(label.code, size * 1.5, True, INK), *((text, size, False, INK) for text in _wrap(_text(label.name, "sans"), room, size, spare)),
             *((text, line_size, False, INK) for text, line_size in below), *own, (_text(foot, "sans"), size * 0.8, False, MUTED)]
    # A label can be full without the part number, so everything on it gives a little.
    scale = min(1.0, inner.height / (sum(tall for _, tall, _, _ in lines) * _LINE))
    y = inner.y
    for value, full, bold, colour in lines:
        tall = full * scale
        y += tall * 1.05
        builder.text(left, y, fit_text(value, room, tall, bold=bold), size=tall, bold=bold, colour=colour)
        y += tall * 0.4


def sheets(found: list[Label], stock: str, foot: str, number: tuple[str, str] = ("", "")) -> list[_Page]:
    """``number`` is the harness's part number and its revision."""
    s = STOCKS[stock]
    codes: dict[str, Any] = {}
    out = []
    for first in range(0, len(found), s.columns * s.rows):
        builder = SheetBuilder(f"labels-{len(out) + 1}", "Labels", "A4")
        for i, label in enumerate(found[first:first + s.columns * s.rows]):
            box = Rect(s.left + i % s.columns * s.pitch, s.top + i // s.columns * s.height, s.width, s.height)
            _draw(builder, label, box, s, foot, number, codes)
        out.append(_Page(key=builder.key, title=builder.title, size="A4", elements=builder.build().elements, paper=PAPERS["a4"]))
    return out


def pdf(found: list[Label], stock: str, foot: str, number: tuple[str, str] = ("", "")) -> bytes:
    # A code is hundreds of bars, which shrink to a tenth.
    out = io.BytesIO()
    with pikepdf.open(io.BytesIO(render_pdf_pages(sheets(found, stock, foot, number)))) as made:
        made.save(out, compress_streams=True, deterministic_id=True)
    return out.getvalue()


__all__ = ["COLUMNS", "KINDS", "Label", "NothingToLabel", "STOCKS", "labels", "pdf", "rows", "sheets"]
