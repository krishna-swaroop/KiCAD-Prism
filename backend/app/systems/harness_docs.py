"""A system harness's outputs (PHASE2-DESIGN §5, D45, D46): the wire list, the BOM and the drawing.

Everything here is laid out from a view the engine derived (or a release
froze); nothing is derived. The wire list and the BOM are rows for JSON or CSV.
The drawing is a PDF of Release Studio sheets: the formboard (the bundle tree
with its ends, nodes and lengths), then one connector table per end, the wire
list and the BOM. :class:`DrawingOptions` picks the pages, the sheet size, extra
title-block fields and the nets whose wires are listed (F21). The ICD takes
:func:`icd_tables`, one table per harness.

Lengths (PHASE3-DESIGN D55): a typed length wins over the 3D routed one; the wire
list and the drawing name the source used (``typed``, ``routed`` or ``none``).
A view frozen before phase 3 has no source: its lengths were typed.
"""

from __future__ import annotations

import csv
import io
import math
from dataclasses import dataclass
from typing import Any, Iterable, Mapping, Sequence

from app.core import errors
from app.release_studio.documents.layout import Polyline, Rect, Table, TitleBlockField
from app.release_studio.documents.pdf import render_pdf_pages
from app.release_studio.documents.sheets import blank_sheet, continuation_sheet

#: Bumped when the drawing's layout or columns change, so a cached release drawing is redrawn.
VERSION = 6
#: The drawing's pages, in the order they print.
PAGES = ("formboard", "connectors", "wires", "bom")
#: Sheet sizes a drawing may take (landscape).
SIZES = ("A4", "A3", "A2")
FORMATS = ("json", "csv")
TITLE = "HARNESS DRAWING"

WIRE_COLUMNS = (
    "wire", "ref", "signal", "from_occurrence", "from_connector", "from_cavity", "from_pin_name",
    "to_occurrence", "to_connector", "to_cavity", "to_pin_name", "awg", "colour", "type", "cable",
    "length_mm", "length_source", "route", "segments",
)
BOM_COLUMNS = ("assembly", "kind", "mpn", "quantity", "unit", "awg", "colour", "refs", "unknown_length")

_CONNECTOR = ("CAVITY", "SIGNAL", "WIRE", "COLOUR", "AWG", "CONTACT")
_CONNECTOR_WIDTHS = (12.0, 38.0, 14.0, 22.0, 10.0, 26.0)
_PATCH = ("CAVITY", "SIGNAL", "WIRE", "COLOUR", "AWG")
_PATCH_WIDTHS = (16.0, 50.0, 16.0, 28.0, 12.0)
_SPLICE = ("SPLICE", "MPN", "ASSEMBLY", "WIRES")
_SPLICE_WIDTHS = (24.0, 32.0, 20.0, 64.0)
_WIRES = ("WIRE", "FROM", "TO", "SIGNAL", "AWG", "COLOUR", "LENGTH")
_WIRES_WIDTHS = (14.0, 40.0, 40.0, 40.0, 10.0, 24.0, 16.0)
_DRAWN_WIRES = (*_WIRES, "TYPE / CABLE", "SOURCE")
_DRAWN_WIRES_WIDTHS = (12.0, 32.0, 32.0, 30.0, 9.0, 20.0, 14.0, 23.0, 12.0)
_SEGMENTS = ("SEGMENT", "ASSY", "FROM", "TO", "AWG", "COLOUR", "LENGTH")
_SEGMENTS_WIDTHS = (16.0, 16.0, 38.0, 38.0, 10.0, 22.0, 18.0)
_BOM = ("ASSY", "KIND", "MPN", "QTY", "UNIT", "AWG", "COLOUR", "REFS")
_BOM_WIDTHS = (12.0, 22.0, 36.0, 14.0, 10.0, 10.0, 20.0, 60.0)
_MAX_SHEETS = 200


@dataclass(frozen=True)
class DrawingOptions:
    """What a drawing prints (F21): its pages, sheet size, title-block fields and, when given, only the
    wires on these nets (in the connector tables and the wire list)."""

    pages: tuple[str, ...] = PAGES
    size: str = "A3"
    title: str | None = None
    drawing_number: str | None = None
    drawing_revision: str | None = None
    author: str | None = None
    approver: str | None = None
    nets: tuple[str, ...] | None = None

    @classmethod
    def read(cls, raw: Mapping[str, Any] | None) -> "DrawingOptions":
        raw = raw or {}
        pages = tuple(p for p in PAGES if p in (raw.get("pages") or PAGES))
        nets = raw.get("nets")
        return cls(pages=pages or PAGES, size=str(raw.get("size") or "A3"),
                   title=raw.get("title") or None, drawing_number=raw.get("drawingNumber") or None,
                   drawing_revision=raw.get("drawingRevision") or None, author=raw.get("author") or None,
                   approver=raw.get("approver") or None, nets=tuple(nets) if nets is not None else None)

    def fields(self, *, is_draft: bool = False) -> list[TitleBlockField]:
        # The formboard is a schematic layout of the bundle tree, never drawn to scale.
        base = [("TITLE", self.title), ("DRAWING NO", self.drawing_number), ("DWG REV", self.drawing_revision),
                ("SCALE", "NTS"), ("DRAWN", self.author), ("APPROVED", self.approver)]
        if is_draft:
            base.append(("STATUS", "UNRELEASED DRAFT"))
        return [TitleBlockField(label, value) for label, value in base if value]

    def only_nets(self, h: Mapping[str, Any]) -> Mapping[str, Any]:
        if self.nets is None:
            return h
        nets = set(self.nets)
        return {**h, "wires": [w for w in h.get("wires") or [] if w.get("net") in nets]}


class HarnessNotFound(errors.NotFound):
    code = "system_harness_not_found"
    default_detail = "Harness not found"


def harness(view: Mapping[str, Any], harness_id: str) -> Mapping[str, Any]:
    """The view's harness with this id."""

    for found in view.get("harnesses") or []:
        if found.get("id") == harness_id:
            return found
    raise HarnessNotFound()


def _text(value: Any) -> str:
    return "" if value is None else str(value)


def _number(value: Any) -> str:
    if value is None:
        return ""
    number = float(value)
    return str(int(number)) if number.is_integer() else f"{number:g}"


def colour_name(colour: Mapping[str, Any] | None) -> str:
    """``white/orange`` for a striped wire, ``red`` for a plain one."""

    if not colour:
        return ""
    return f"{colour['base']}/{colour['stripe']}" if colour.get("stripe") else str(colour["base"])


def _pin_name(end: Mapping[str, Any]) -> str:
    return _text((end.get("pin") or {}).get("name"))


def _occurrences(h: Mapping[str, Any]) -> dict[str, str]:
    return {end["occ"]: end.get("occurrence") or end["occ"] for end in h.get("ends") or []}


def length_source(item: Mapping[str, Any]) -> str:
    """Where a wire's or bundle's length comes from; a pre-phase-3 view's lengths were typed."""

    found = item.get("lengthSource")
    if found:
        return str(found)
    return "typed" if item.get("lengthMm") is not None else "none"


def bundle_length(bundle: Mapping[str, Any]) -> float | None:
    """The length a bundle's wires use: typed, else routed, else along its suggested route (D55)."""

    if "usedMm" in bundle:
        return bundle["usedMm"]
    # A view from before ``usedMm``.
    typed = bundle.get("lengthMm")
    return typed if typed is not None else bundle.get("routedMm")


def _cavity(end: Mapping[str, Any]) -> str:
    """The cavity, else where the end lands without one (``backshell``, ``open``)."""

    return end["cavity"] or end.get("termination") or ""


def ref(h: Mapping[str, Any], item: str) -> str:
    """The item's designator (F16: ``C1``, ``W3``…), else its id."""

    return str((h.get("designators") or {}).get(item) or item)


def wire_rows(h: Mapping[str, Any]) -> list[dict[str, Any]]:
    """One row per wire, in the harness's order, with both ends' pins and its derived length."""

    names = _occurrences(h)
    rows = []
    for wire in h.get("wires") or []:
        a, b = wire["a"], wire["b"]
        rows.append({
            "wire": wire["id"], "ref": ref(h, wire["id"]), "signal": wire.get("signal") or "",
            "from_occurrence": names.get(a["occ"], a["occ"]), "from_connector": a["conn"],
            "from_cavity": _cavity(a), "from_pin_name": _pin_name(a),
            "to_occurrence": names.get(b["occ"], b["occ"]), "to_connector": b["conn"],
            "to_cavity": _cavity(b), "to_pin_name": _pin_name(b),
            "awg": wire.get("awg"), "colour": colour_name(wire.get("colour")), "type": wire.get("type"),
            "cable": (wire.get("cable") or {}).get("label"), "length_mm": wire.get("lengthMm"),
            "length_source": length_source(wire),
            "route": list(wire.get("route") or []), "segments": [s["id"] for s in wire.get("segments") or []],
        })
    return rows


def bom_rows(h: Mapping[str, Any]) -> list[dict[str, Any]]:
    """The harness BOM, per assembly, as the engine counted it."""

    return [{
        "assembly": line.get("assembly"), "kind": line["kind"], "mpn": line.get("mpn"),
        "quantity": line["quantity"], "unit": line["unit"], "awg": line.get("awg"),
        "colour": line.get("colour"), "refs": [ref(h, r) for r in line.get("refs") or []],
        "unknown_length": int(line.get("unknownLength") or 0),
    } for line in h.get("bom") or []]


def _cell(value: Any) -> str:
    if isinstance(value, list):
        return " ".join(str(v) for v in value)
    if isinstance(value, float):
        return _number(value)
    return _text(value)


def csv_text(columns: Sequence[str], rows: Iterable[Mapping[str, Any]]) -> str:
    """Rows as CSV, lists joined with spaces."""

    out = io.StringIO()
    writer = csv.writer(out, lineterminator="\n")
    writer.writerow(columns)
    for row in rows:
        writer.writerow([_cell(row.get(column)) for column in columns])
    return out.getvalue()


# ---------------------------------------------------------------------------------------------- tables


def _end_label(h: Mapping[str, Any], end_id: str) -> str:
    for end in h.get("ends") or []:
        if end["id"] == end_id:
            return f"{end.get('occurrence') or end['occ']} {end['conn']}"
    return end_id


def _wire_end(names: Mapping[str, str], end: Mapping[str, Any]) -> str:
    if end.get("termination"):
        return f"{names.get(end['occ'], end['occ'])} {end['conn']} {end['termination']}"
    if not end.get("cavity"):
        return str(end["end"]).upper()
    return f"{names.get(end['occ'], end['occ'])} {end['conn']}.{end['cavity']}"


def _wire_type_or_cable(w: Mapping[str, Any]) -> str:
    cable = (w.get("cable") or {}).get("label") or ""
    wtype = w.get("type") or ""
    if cable and wtype:
        return f"{cable} ({wtype})"
    return cable or wtype


def _wire_table_rows(h: Mapping[str, Any], *, sourced: bool = False) -> tuple[tuple[str, ...], ...]:
    names = _occurrences(h)
    return tuple(
        (ref(h, w["id"]), _wire_end(names, w["a"]), _wire_end(names, w["b"]), w.get("signal") or "",
         _text(w.get("awg")), colour_name(w.get("colour")),
         _number(w.get("lengthMm")) + (" mm" if w.get("lengthMm") is not None else ""))
        + ((_wire_type_or_cable(w), length_source(w)) if sourced else ())
        for w in h.get("wires") or []
    )


def icd_tables(view: Mapping[str, Any]) -> list[Table]:
    """One table per harness for the ICD (D46): from, to, signal, wire, gauge, colour, length."""

    out = []
    for h in view.get("harnesses") or []:
        ends = " ↔ ".join(_end_label(h, e["id"]) for e in h.get("ends") or [])
        out.append(Table(columns=_WIRES, widths=_WIRES_WIDTHS, title=f"HARNESS {h['name']} · {ends}",
                         rows=_wire_table_rows(h) or (("—", "", "", "No wires", "", "", ""),)))
    return out


def _segment_cut_list(h: Mapping[str, Any]) -> Table | None:
    """Per-segment cut list when any wire is split across patch connectors."""
    wires = [w for w in h.get("wires") or [] if len(w.get("segments") or []) > 1]
    if not wires:
        return None
    rows = []
    for w in wires:
        for seg in w.get("segments") or []:
            frm, to = seg.get("from") or {}, seg.get("to") or {}
            f_txt = f"{ref(h, frm.get('point', ''))}.{frm.get('cavity', '')}"
            t_txt = f"{ref(h, to.get('point', ''))}.{to.get('cavity', '')}"
            rows.append((
                str(seg.get("id") or ""), _text(seg.get("assembly")), f_txt, t_txt,
                _text(w.get("awg")), colour_name(w.get("colour")),
                _number(seg.get("lengthMm")) + (" mm" if seg.get("lengthMm") is not None else ""),
            ))
    return Table(columns=_SEGMENTS, widths=_SEGMENTS_WIDTHS, title="SEGMENT CUT LIST", rows=tuple(rows))


def _is_dnc_pin(cavity: Mapping[str, Any]) -> bool:
    return cavity.get("type") == "no_connect" or str(cavity.get("name") or "").strip().upper() in {"DNC", "NC", "N/C"}


def _connector_tables(h: Mapping[str, Any]) -> list[Table]:
    wires = {w["id"]: w for w in h.get("wires") or []}
    out = []
    for end in h.get("ends") or []:
        has_plug = any(a.get("kind") == "cavity-plug" for a in end.get("accessories") or [])
        rows = []
        for cavity in end.get("cavities") or []:
            wire = wires.get(cavity.get("wire") or "")
            if wire is None:
                status = "DNC" if _is_dnc_pin(cavity) else ("PLUG" if has_plug else "OPEN")
                rows.append((_text(cavity.get("number")), _text(cavity.get("name")) or status, status, "", "", ""))
                continue
            contact = cavity.get("contact") or end.get("contact") or ""
            rows.append((_text(cavity.get("number")), wire.get("signal") or "", ref(h, wire["id"]),
                         colour_name(wire.get("colour")), _text(wire.get("awg")), contact))
        acc_text = ", ".join(f"{a['kind']}:{a['mpn']}×{a.get('qty', 1)}" for a in end.get("accessories") or [])
        parts = " · ".join(p for p in (end.get("housing"), end.get("contact"), acc_text) if p)
        title = f"{ref(h, end['id'])} · {_end_label(h, end['id'])}" + (f" · {parts}" if parts else "")
        out.append(Table(columns=_CONNECTOR, widths=_CONNECTOR_WIDTHS, title=title,
                         rows=tuple(rows) or (("—", "No cavities", "", "", "", ""),)))
    # Patch connector tables
    for node in (n for n in h.get("nodes") or [] if n.get("kind") == "patch"):
        patch_rows = []
        for w in h.get("wires") or []:
            for seg in w.get("segments") or []:
                to_pt = seg.get("to") or {}
                if to_pt.get("point") == node["id"]:
                    patch_rows.append((_text(to_pt.get("cavity")), w.get("signal") or "", ref(h, w["id"]),
                                       colour_name(w.get("colour")), _text(w.get("awg"))))
        parts = " / ".join(p for p in (node.get("plug"), node.get("receptacle")) if p)
        title = f"PATCH {node.get('name') or node['id']}" + (f" · {parts}" if parts else "")
        out.append(Table(columns=_PATCH, widths=_PATCH_WIDTHS, title=title,
                         rows=tuple(patch_rows) or (("—", "No wires", "", "", ""),)))
    # Splice table
    splices = [n for n in h.get("nodes") or [] if n.get("kind") == "splice"]
    if splices:
        s_rows = []
        for sp in splices:
            meeting = [f"{ref(h, w['id'])} ({w.get('signal') or '—'})"
                       for w in h.get("wires") or []
                       if (w.get("a") or {}).get("end") == sp["id"] or (w.get("b") or {}).get("end") == sp["id"]]
            s_rows.append((sp.get("name") or sp["id"], _text(sp.get("mpn")) or "—",
                           " ".join(sp.get("assemblies") or []), ", ".join(meeting) or "—"))
        out.append(Table(columns=_SPLICE, widths=_SPLICE_WIDTHS, title="SPLICES", rows=tuple(s_rows)))
    return out


def _bom_table(h: Mapping[str, Any]) -> Table:
    rows = tuple(
        (_text(r["assembly"]), r["kind"], _text(r["mpn"]) or "—", _number(r["quantity"]), r["unit"],
         _text(r["awg"]), _text(r["colour"]), " ".join(r["refs"]))
        for r in bom_rows(h)
    )
    return Table(columns=_BOM, widths=_BOM_WIDTHS, title="BILL OF MATERIALS",
                 rows=rows or (("—", "", "", "", "", "", "", ""),))


# ---------------------------------------------------------------------------------------------- formboard


def _tree(h: Mapping[str, Any]) -> tuple[dict[str, tuple[int, int]], list[str]]:
    """Each point's (depth, row) in the bundle tree, from the first end; points outside it come last."""

    points = [e["id"] for e in h.get("ends") or []] + [n["id"] for n in h.get("nodes") or []]
    near: dict[str, list[str]] = {p: [] for p in points}
    for bundle in h.get("bundles") or []:
        if bundle["a"] in near and bundle["b"] in near:
            near[bundle["a"]].append(bundle["b"])
            near[bundle["b"]].append(bundle["a"])
    placed: dict[str, tuple[int, int]] = {}
    row = 0

    def visit(point: str, depth: int) -> None:
        nonlocal row
        placed[point] = (depth, row)
        children = [c for c in near[point] if c not in placed]
        if not children:
            row += 1
        for child in children:
            visit(child, depth + 1)

    for start in points:
        if start not in placed:
            visit(start, 0)
    return placed, points


def _box_width(label: str, sub: str) -> float:
    return max(30.0, 1.6 * max(len(label), len(sub)) + 4.0)


def _box(builder: Any, x: float, y: float, label: str, sub: str) -> None:
    width = _box_width(label, sub)
    builder.rect(Rect(x - width / 2, y - 5.0, width, 10.0), width=0.35, fill="#ffffff")
    builder.text(x, y - 0.6, label, size=2.5, anchor="middle", bold=True)
    if sub:
        builder.text(x, y + 3.4, sub, size=2.0, anchor="middle")


def _dot(builder: Any, x: float, y: float, r: float) -> None:
    steps = 16
    builder.add(Polyline(tuple((x + r * math.cos(2 * math.pi * i / steps), y + r * math.sin(2 * math.pi * i / steps))
                               for i in range(steps)), width=0.35, close=True, fill="#000000"))


def _label(end: Mapping[str, Any] | None, node: Mapping[str, Any] | None, point: str) -> tuple[str, str]:
    """A boxed point's two lines: an end's connector and parts, a patch's name and its pair."""

    if end is not None:
        return (f"{point} {end.get('occurrence') or end['occ']} {end['conn']}",
                " · ".join(p for p in (end.get("housing"), end.get("contact")) if p))
    if node is not None and node["kind"] == "patch":
        return f"{node['name']} (PATCH)", " / ".join(p for p in (node.get("plug"), node.get("receptacle")) if p)
    return "", ""


def formboard(context: Mapping[str, Any], h: Mapping[str, Any], *, key: str,
              options: DrawingOptions = DrawingOptions()) -> Any:
    """Sheet 1: the bundle tree laid out left to right, ends as labelled boxes, breakouts as dots,
    patches as boxes, every bundle with its id and length."""

    is_draft = not str(context.get("revision") or "").startswith("Release ")
    sheet_title = f"{TITLE} — UNRELEASED DRAFT" if is_draft else TITLE
    builder, body = blank_sheet(context, key=key, title=sheet_title, size=options.size,
                                fields=options.fields(is_draft=is_draft))
    placed, points = _tree(h)
    ends = {e["id"]: e for e in h.get("ends") or []}
    nodes = {n["id"]: n for n in h.get("nodes") or []}
    labels = {p: _label(ends.get(p), nodes.get(p), ref(h, p)) for p in points}
    half = max((_box_width(*labels[p]) for p in points), default=30.0) / 2
    area = Rect(body.x + half + 6.0, body.y + 14.0, max(body.width - 2 * half - 12.0, 1.0), body.height - 28.0)
    depth = max((d for d, _ in placed.values()), default=0)
    rows = max((r for _, r in placed.values()), default=0)
    step_x = area.width / max(depth, 1)
    step_y = min(area.height / max(rows, 1), 40.0)
    x0 = area.x if depth else area.x + area.width / 2
    y0 = area.y + (area.height - step_y * rows) / 2

    def at(point: str) -> tuple[float, float]:
        d, r = placed[point]
        return x0 + d * step_x, y0 + r * step_y

    for bundle in h.get("bundles") or []:
        if bundle["a"] not in placed or bundle["b"] not in placed:
            continue
        (xa, ya), (xb, yb) = at(bundle["a"]), at(bundle["b"])
        builder.line(xa, ya, xb, yb, width=0.9)
        used = bundle_length(bundle)
        length = f"{_number(used)} mm ({length_source(bundle)})" if used is not None else "length?"
        builder.text((xa + xb) / 2, (ya + yb) / 2 - 1.6, f"{bundle['id']} · {length}", size=2.2, anchor="middle")
    for point in points:
        x, y = at(point)
        if point in ends or nodes[point]["kind"] == "patch":
            _box(builder, x, y, *labels[point])
        else:
            _dot(builder, x, y, 1.4)
            builder.text(x, y + 5.0, nodes[point]["name"], size=2.2, anchor="middle")
    return builder.build()


def _connector_face_box(builder: Any, box: Rect, h: Mapping[str, Any], end: Mapping[str, Any],
                        wires: Mapping[str, Mapping[str, Any]]) -> None:
    """Draw one fab-grade connector face diagram with explicit orientation legend, key notch, and Pin-1 mark."""
    builder.rect(box, width=0.35, fill="#ffffff")
    view_legend = "REAR CRIMP VIEW" if (end.get("mount") or "").lower() == "cable" else "MATING FACE"
    hdr = f"{ref(h, end['id'])} · {_end_label(h, end['id'])}"
    sub = " · ".join(p for p in (view_legend, end.get("housing"), end.get("contact")) if p)
    builder.text(box.x + 3.0, box.y + 4.5, hdr[:54], size=2.4, anchor="start", bold=True)
    builder.text(box.x + 3.0, box.y + 8.0, sub[:66], size=1.9, anchor="start")
    # Inner connector housing outline with top keying notch
    inner = Rect(box.x + 6.0, box.y + 12.0, box.width - 12.0, box.height - 17.0)
    builder.rect(inner, width=0.45, fill="#f8fafc")
    kx = inner.x + inner.width / 2.0
    builder.rect(Rect(kx - 4.0, inner.y - 1.5, 8.0, 2.2), width=0.35, fill="#ffffff")
    builder.text(kx, inner.y - 2.1, "KEY", size=1.6, anchor="middle", bold=True)

    cavities = list(end.get("cavities") or [])
    if not cavities:
        builder.text(inner.x + inner.width / 2.0, inner.y + inner.height / 2.0, "No cavities", size=2.0, anchor="middle")
        return

    # Use real footprint pad coordinates when present; otherwise fall back to an indexed 2-row/grid layout.
    raw_pts: list[tuple[float, float]] = []
    has_pads = all(isinstance(c.get("pads"), list) and len(c["pads"]) > 0 for c in cavities)
    if has_pads:
        raw_pts = [(float(c["pads"][0][0]), float(c["pads"][0][1])) for c in cavities]
    else:
        cols = max(1, math.ceil(len(cavities) / (2 if len(cavities) > 6 else 1)))
        raw_pts = [(float(i % cols), float(i // cols)) for i in range(len(cavities))]

    xs = [p[0] for p in raw_pts]
    ys = [p[1] for p in raw_pts]
    span_x = max(xs) - min(xs) or 1.0
    span_y = max(ys) - min(ys) or 1.0
    pad_m = 8.0
    usable_w = max(inner.width - 2 * pad_m, 4.0)
    usable_h = max(inner.height - 2 * pad_m, 4.0)
    r = max(1.6, min(3.4, min(usable_w / max(len(cavities), 2), usable_h / 3.0) * 0.45))

    for idx, (cav, (rx, ry)) in enumerate(zip(cavities, raw_pts)):
        cx = inner.x + pad_m + ((rx - min(xs)) / span_x if len(cavities) > 1 and (max(xs) > min(xs)) else 0.5) * usable_w
        cy = inner.y + pad_m + ((ry - min(ys)) / span_y if len(cavities) > 1 and (max(ys) > min(ys)) else 0.5) * usable_h
        num = _text(cav.get("number"))
        wire = wires.get(cav.get("wire") or "")
        fill = "#dbeafe" if wire else "#ffffff"
        if idx == 0 or num == "1":
            # Pin 1 square outline + corner triangle index
            builder.rect(Rect(cx - r, cy - r, 2 * r, 2 * r), width=0.45, fill=fill)
            builder.add(Polyline(((cx - r - 2.2, cy - r), (cx - r - 0.5, cy), (cx - r - 2.2, cy + r)),
                                 width=0.35, close=True, fill="#000000"))
        else:
            steps = 14
            builder.add(Polyline(
                tuple((cx + r * math.cos(2 * math.pi * k / steps), cy + r * math.sin(2 * math.pi * k / steps))
                      for k in range(steps)),
                width=0.35, close=True, fill=fill,
            ))
        builder.text(cx, cy + 0.6, num[:4], size=1.7, anchor="middle", bold=True)
        tag = ref(h, wire["id"]) if wire else ("DNC" if _is_dnc_pin(cav) else "—")
        builder.text(cx, cy + r + 2.4, tag[:8], size=1.4, anchor="middle")


def connector_faces(context: Mapping[str, Any], h: Mapping[str, Any], *, key_prefix: str,
                    options: DrawingOptions = DrawingOptions()) -> list[Any]:
    """Render fab-grade connector face diagrams (MATING FACE / REAR CRIMP VIEW + Pin-1 mark), 4 per sheet."""
    ends = list(h.get("ends") or [])
    if not ends:
        return []
    is_draft = not str(context.get("revision") or "").startswith("Release ")
    sheet_title = f"{TITLE} — CONNECTOR FACES" + (" (DRAFT)" if is_draft else "")
    fields = options.fields(is_draft=is_draft)
    wires = {w["id"]: w for w in h.get("wires") or []}
    pages: list[Any] = []
    per_page = 4
    for page_idx in range(0, len(ends), per_page):
        chunk = ends[page_idx:page_idx + per_page]
        builder, body = blank_sheet(context, key=f"{key_prefix}-{page_idx // per_page + 1}",
                                    title=sheet_title, size=options.size, fields=fields)
        cols = 2
        rows = 2 if len(chunk) > 2 else 1
        gap = 6.0
        cell_w = (body.width - gap * (cols + 1)) / cols
        cell_h = (body.height - gap * (rows + 1)) / rows
        for i, end in enumerate(chunk):
            c, r = i % cols, i // cols
            box = Rect(body.x + gap + c * (cell_w + gap), body.y + gap + r * (cell_h + gap), cell_w, cell_h)
            _connector_face_box(builder, box, h, end, wires)
        pages.append(builder.build())
    return pages


def drawing(context: Mapping[str, Any], h: Mapping[str, Any], options: DrawingOptions = DrawingOptions()) -> bytes:
    """The harness drawing as one PDF: the formboard, fab-grade connector face diagrams, connector tables,
    the wire list and the BOM, as far as *options* asks for them."""

    is_draft = not str(context.get("revision") or "").startswith("Release ")
    sheet_title = f"{TITLE} — UNRELEASED DRAFT" if is_draft else TITLE
    fields = options.fields(is_draft=is_draft)
    sheets = [formboard(context, h, key="harness-1", options=options)] if "formboard" in options.pages else []
    listed = options.only_nets(h)
    if "connectors" in options.pages:
        sheets.extend(connector_faces(context, listed, key_prefix="harness-faces", options=options))
    carried: list[Table] = []
    if "connectors" in options.pages:
        carried.extend(_connector_tables(listed))
    if "wires" in options.pages:
        carried.append(Table(columns=_DRAWN_WIRES, widths=_DRAWN_WIRES_WIDTHS, title="WIRE LIST",
                             rows=_wire_table_rows(listed, sourced=True)
                             or (("—", "", "", "No wires", "", "", "", "", ""),)))
        cut_list = _segment_cut_list(listed)
        if cut_list is not None:
            carried.append(cut_list)
    if "bom" in options.pages:
        carried.append(_bom_table(h))
    while carried:
        if len(sheets) >= _MAX_SHEETS:
            raise ValueError(f"the drawing needs more than {_MAX_SHEETS} sheets")
        sheet, rest = continuation_sheet(context, carried, key=f"harness-{len(sheets) + 1}", title=sheet_title,
                                         size=options.size, fields=fields, deal=False)
        if rest == carried:
            raise ValueError(f"the table {carried[0].title!r} does not fit on a sheet")
        sheets.append(sheet)
        carried = list(rest)
    return render_pdf_pages(sheets)


__all__ = ["BOM_COLUMNS", "DrawingOptions", "FORMATS", "PAGES", "SIZES", "HarnessNotFound", "VERSION", "WIRE_COLUMNS", "bom_rows", "colour_name",
           "bundle_length", "csv_text", "drawing", "formboard", "harness", "icd_tables", "length_source",
           "wire_rows"]
