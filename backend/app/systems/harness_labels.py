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
from app.systems.harness_formboard import PAPERS, _Page
from app.systems.harness_outputs import designators, in_order, place_names, wire_rows

KINDS = ("connectors", "bundles", "wires")
COLUMNS = ("kind", "label", "name", "detail", "harness", "revision", "url")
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


def labels(h: Mapping[str, Any], system_id: str, base_url: str, kinds: Iterable[str]) -> list[Label]:
    """In the harness's order; a wire's two labels follow each other, each with its own end first."""
    kinds = set(kinds)
    own, called, names = h["id"].upper(), designators(h), place_names(h)
    page = f"{base_url.rstrip('/')}/system/{quote(system_id)}?"

    def shown(item: str, view: str = "") -> str:
        return f"{page}harness={quote(h['id'])}{view}&select={quote(h['id'])}/{quote(item)}"

    out = []
    if "connectors" in kinds:
        out += [Label("Connector", f"{own}-{e['designator']}", names[e["id"]], e.get("part") or "", shown(e["id"])) for e in in_order(h["ends"])]
    if "bundles" in kinds:
        out += [Label("Bundle", f"{own}-{b['designator']}", b.get("label") or "", f"{called[b['a']]} – {called[b['b']]}", shown(b["id"], "&hview=layout"))
                for b in h["bundles"]]
    if "wires" in kinds:
        for wire, row in zip(h["wires"], wire_rows(h)):
            ends = [" ".join(filter(None, (row[side], row[f"{side}_pin"]))) for side in ("from", "to")]
            name = " ".join(filter(None, (row["signal"], row["label"])))
            url = f"{page}item={quote(h['id'])}/{quote(wire['id'])}"
            out += [Label("Wire", f"{own}-{wire['designator']}", name, f"{near} → {far}", url) for near, far in (ends, ends[::-1])]
    if not out:
        raise NothingToLabel("This harness has none of these to label")
    if len(out) > _MOST:
        raise NothingToLabel(f"That is {len(out)} labels; at most {_MOST} print at once")
    return out


def rows(found: Iterable[Label], harness: str, revision: str) -> list[dict[str, Any]]:
    return [{"kind": x.kind, "label": x.code, "name": x.name, "detail": x.detail, "harness": harness, "revision": revision, "url": x.url}
            for x in found]


def _code(builder: SheetBuilder, url: str, at: Rect) -> None:
    """The QR code, dark runs of each row as one bar."""
    matrix = segno.make(url, error="m", micro=False).matrix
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


def _draw(builder: SheetBuilder, label: Label, box: Rect, stock: _Stock, foot: str) -> None:
    # The quiet zone a reader needs round the code is the margin and the gap beside it.
    inner = box.inset(2.5)
    side = min(inner.height, inner.width * 0.45)
    _code(builder, label.url, Rect(inner.x, inner.y + (inner.height - side) / 2, side, side))
    left = inner.x + side + 2.0
    room, size = inner.right - left, stock.text
    # Where a wire goes has its own line: cut short, it would lose the pin.
    near, arrow, far = label.detail.partition("→ ")
    below = [text for text in (near, arrow + far) if text]
    spare = int((inner.height - (size * 1.5 + size * 0.8) * _LINE) / (size * _LINE)) - len(below)
    lines = [(label.code, size * 1.5, True, INK), *((text, size, False, INK) for text in (*_wrap(label.name, room, size, spare), *below)),
             (foot, size * 0.8, False, MUTED)]
    y = inner.y
    for value, tall, bold, colour in lines:
        y += tall * 1.05
        builder.text(left, y, fit_text(value, room, tall, bold=bold), size=tall, bold=bold, colour=colour)
        y += tall * 0.4


def sheets(found: list[Label], stock: str, foot: str) -> list[_Page]:
    s = STOCKS[stock]
    out = []
    for first in range(0, len(found), s.columns * s.rows):
        builder = SheetBuilder(f"labels-{len(out) + 1}", "Labels", "A4")
        for i, label in enumerate(found[first:first + s.columns * s.rows]):
            box = Rect(s.left + i % s.columns * s.pitch, s.top + i // s.columns * s.height, s.width, s.height)
            _draw(builder, label, box, s, foot)
        out.append(_Page(key=builder.key, title=builder.title, size="A4", elements=builder.build().elements, paper=PAPERS["a4"]))
    return out


def pdf(found: list[Label], stock: str, foot: str) -> bytes:
    # A code is hundreds of bars, which shrink to a tenth.
    out = io.BytesIO()
    with pikepdf.open(io.BytesIO(render_pdf_pages(sheets(found, stock, foot)))) as made:
        made.save(out, compress_streams=True, deterministic_id=True)
    return out.getvalue()


__all__ = ["COLUMNS", "KINDS", "Label", "NothingToLabel", "STOCKS", "labels", "pdf", "rows", "sheets"]
