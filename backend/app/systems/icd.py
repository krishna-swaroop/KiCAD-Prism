"""A system's interface control document (design note §9): a PDF and a CSV.

Both are laid out from a view the engine derived (or a release froze); nothing
here derives anything. The PDF uses Release Studio's drawing sheets: a cover
table of the exact sources, one table per mate (A pin, net, type ↔ B pin, net,
type, status), one per export, one per harness (its wires) and the findings with their acceptance notes,
carried across as many A3 sheets as they need. The CSV holds the pin rows of
the mates and exports, for tools.
"""

from __future__ import annotations

import csv
import io
import json
from dataclasses import dataclass
from typing import Any, Iterator, Mapping, Sequence

from app.release_studio.documents.layout import Table, TitleBlockField, fit_text, text_width
from app.release_studio.documents.pdf import render_pdf_pages
from app.release_studio.documents.sheets import continuation_sheet
from app.systems import harness_docs

#: Bumped when the layout or columns change, so a cached release ICD is redrawn.
VERSION = 3
FORMATS = ("pdf", "csv", "json")
TITLE = "INTERFACE CONTROL DOCUMENT"
MEDIA_TYPES = {
    "pdf": "application/pdf",
    "csv": "text/csv; charset=utf-8",
    "json": "application/json; charset=utf-8",
}
CSV_COLUMNS = (
    "section", "table", "status",
    "a_occurrence", "a_connector", "a_pin", "a_name", "a_net", "a_type",
    "b_occurrence", "b_connector", "b_pin", "b_name", "b_net", "b_type",
)

_MATE = ("A PIN", "A NET", "A TYPE", "B PIN", "B NET", "B TYPE", "STATUS")
_MATE_WIDTHS = (10.0, 33.0, 14.0, 10.0, 33.0, 14.0, 14.0)
_EXPORT = ("PIN", "NAME", "NET", "TYPE")
_EXPORT_WIDTHS = (14.0, 34.0, 52.0, 26.0)
_SOURCES = ("OCCURRENCE", "KIND", "SOURCE")
_SOURCES_WIDTHS = (34.0, 16.0, 76.0)
_FINDINGS = ("SEVERITY", "CODE", "MESSAGE", "ACCEPTED")
_FINDINGS_WIDTHS = (16.0, 30.0, 48.0, 32.0)
_MAX_SHEETS = 200


@dataclass(frozen=True)
class Icd:
    """What one ICD shows: the system, the revision or release, its exact sources and its view."""

    system_id: str
    name: str
    #: ``Revision 7`` or ``Release 2 · qualification``.
    edition: str
    #: The day it describes (the revision's or the release's), ISO date.
    date: str
    #: Each occurrence's exact source: ``{id, kind, source}``.
    sources: Sequence[Mapping[str, Any]]
    view: Mapping[str, Any]


def _text(value: Any) -> str:
    return "" if value is None else str(value)


def _names(icd: Icd) -> dict[str, str]:
    return {occ["id"]: occ.get("name") or occ["id"] for occ in icd.view.get("occurrences") or []}


def _end(names: Mapping[str, str], end: Mapping[str, Any]) -> str:
    text = f"{names.get(end['occ'], end['occ'])} {end['conn']}"
    return f"{text} / {end['subport']}" if end.get("subport") else text


def _source(entry: Mapping[str, Any]) -> str:
    source = entry.get("source") or {}
    if entry.get("kind") == "board":
        return f"{source.get('projectId')} @ {source.get('commit')}"
    if entry.get("kind") == "device":
        return f"{source.get('componentId')} revision {source.get('revisionId')}"
    return f"{source.get('systemId')} release {source.get('release')}"


def _pin(pin: Mapping[str, Any] | None) -> tuple[str, str, str, str]:
    pin = pin or {}
    return (_text(pin.get("number")), _text(pin.get("name")), _text(pin.get("net")), _text(pin.get("type")))


def mate_rows(connection: Mapping[str, Any]) -> Iterator[tuple[str, Mapping | None, Mapping | None]]:
    """Each row of a mate: the mapped pairs, then the pins without a partner (``unpaired``: A's, then B's)."""

    for row in connection.get("pins") or []:
        yield "mapped", row["a"], row["b"]
    for unpaired in connection.get("unpaired") or []:
        side = unpaired["side"]
        yield "unpaired", unpaired["pin"] if side == "a" else None, unpaired["pin"] if side == "b" else None


def _acceptance(finding: Mapping[str, Any]) -> str:
    accepted = finding.get("accepted")
    if not accepted:
        return ""
    return f"{accepted.get('note')} ({accepted.get('by')}, {_text(accepted.get('at'))[:10]})"


#: A table heading's size and family, as ``layout`` draws it.
_HEADING = {"size": 3.0, "family": "display"}


def _mate_title(cid: str, a: str, b: str, status: str) -> str:
    """``MATE id · A ↔ B · status``, fitted to its table even when marked CONTINUED.

    The id and status always show; the two end names share what is left and are
    shortened first, so a long name never hides the status or runs into the next
    column.
    """

    head, middle, tail = f"MATE {cid} · ", " ↔ ", f" · {status}"
    room = sum(_MATE_WIDTHS) - text_width(" (CONTINUED)", **_HEADING)
    fixed = sum(text_width(part, **_HEADING) for part in (head, middle, tail))
    each = max(room - fixed, 0) / 2
    width_a, width_b = text_width(a, **_HEADING), text_width(b, **_HEADING)
    if width_a + width_b > 2 * each:
        # A short name gives its unused share to the other.
        if width_a < each:
            a_room, b_room = width_a, 2 * each - width_a
        elif width_b < each:
            a_room, b_room = 2 * each - width_b, width_b
        else:
            a_room = b_room = each
        a, b = fit_text(a, a_room, **_HEADING), fit_text(b, b_room, **_HEADING)
    return f"{head}{a}{middle}{b}{tail}"


def tables(icd: Icd) -> list[Table]:
    """The ICD's tables in reading order: sources, mates, exports, harnesses, findings."""

    names = _names(icd)
    out = [Table(columns=_SOURCES, widths=_SOURCES_WIDTHS, title="SOURCES",
                 rows=tuple((f"{names.get(e['id'], e['id'])} ({e['id']})", _text(e.get("kind")), _source(e))
                            for e in icd.sources) or (("—", "", ""),))]
    for connection in icd.view.get("connections") or []:
        rows = []
        for status, a, b in mate_rows(connection):
            pa, pb = _pin(a), _pin(b)
            rows.append((pa[0], pa[2], pa[3], pb[0], pb[2], pb[3], status))
        if not rows:
            rows.append(("", "", "", "", "", "", connection.get("status") or ""))
        title = _mate_title(connection["id"], _end(names, connection["a"]), _end(names, connection["b"]),
                            _text(connection.get("status")))
        out.append(Table(columns=_MATE, widths=_MATE_WIDTHS, title=title, rows=tuple(rows)))
    for export in icd.view.get("exports") or []:
        rows = [(n, name, net, kind) for n, name, net, kind in map(_pin, export.get("pins") or [])]
        out.append(Table(columns=_EXPORT, widths=_EXPORT_WIDTHS,
                         title=f"EXPORT {export['name']} · {_end(names, export['end'])}",
                         rows=tuple(rows) or (("", "", "", ""),)))
    out.extend(harness_docs.icd_tables(icd.view))
    findings = [(f["severity"], f["code"], f["message"], _acceptance(f)) for f in icd.view.get("findings") or []]
    out.append(Table(columns=_FINDINGS, widths=_FINDINGS_WIDTHS, title="FINDINGS",
                     rows=tuple(findings) or (("—", "", "No findings", ""),)))
    return out


def pdf(icd: Icd) -> bytes:
    """The ICD as one PDF of A3 sheets."""

    is_draft = not icd.edition.startswith("Release ")
    context = {"document_name": f"{icd.name} ICD", "revision": icd.edition, "release_date": icd.date}
    fields = [TitleBlockField("STATUS", "UNRELEASED DRAFT")] if is_draft else []
    sheet_title = f"{TITLE} — UNRELEASED DRAFT" if is_draft else TITLE
    carried: list[Table] = tables(icd)
    sheets = []
    while carried:
        if len(sheets) >= _MAX_SHEETS:
            raise ValueError(f"the ICD needs more than {_MAX_SHEETS} sheets")
        sheet, rest = continuation_sheet(context, carried, key=f"icd-{len(sheets) + 1}", title=sheet_title,
                                         fields=fields, deal=False)
        if rest == carried:
            raise ValueError(f"the table {carried[0].title!r} does not fit on a sheet")
        sheets.append(sheet)
        carried = list(rest)
    return render_pdf_pages(sheets)


def csv_text(icd: Icd) -> str:
    """The pin rows of every mate, export, and harness wire, one per line."""

    names = _names(icd)
    out = io.StringIO()
    writer = csv.writer(out, lineterminator="\n")
    writer.writerow(CSV_COLUMNS)
    for connection in icd.view.get("connections") or []:
        a, b = connection["a"], connection["b"]
        for status, pa, pb in mate_rows(connection):
            na, nb = _pin(pa), _pin(pb)
            writer.writerow(("mate", connection["id"], status,
                             names.get(a["occ"], a["occ"]), a["conn"], na[0], na[1], na[2], na[3],
                             names.get(b["occ"], b["occ"]), b["conn"], nb[0], nb[1], nb[2], nb[3]))
    for export in icd.view.get("exports") or []:
        end = export["end"]
        connector = f"{end['conn']}/{end['subport']}" if end.get("subport") else end["conn"]
        for pin in export.get("pins") or []:
            n = _pin(pin)
            writer.writerow(("export", export["name"], "exported", names.get(end["occ"], end["occ"]), connector,
                             n[0], n[1], n[2], n[3], "", "", "", "", "", ""))
    for h in icd.view.get("harnesses") or []:
        by_wire = {w["id"]: w for w in h.get("wires") or []}
        for row in harness_docs.wire_rows(h):
            raw = by_wire.get(row["wire"]) or {}
            pa, pb = _pin((raw.get("a") or {}).get("pin")), _pin((raw.get("b") or {}).get("pin"))
            writer.writerow(("harness", f"{h['id']}/{row['wire']}", row["signal"],
                             row["from_occurrence"], row["from_connector"], row["from_cavity"], row["from_pin_name"],
                             pa[2], pa[3], row["to_occurrence"], row["to_connector"], row["to_cavity"],
                             row["to_pin_name"], pb[2], pb[3]))
    return out.getvalue()


def json_text(icd: Icd) -> str:
    """Structured machine-readable ICD JSON."""

    payload = {
        "schema": "prism.system_icd.v1",
        "version": VERSION,
        "systemId": icd.system_id,
        "name": icd.name,
        "edition": icd.edition,
        "date": icd.date,
        "sources": list(icd.sources),
        "view": dict(icd.view),
    }
    return json.dumps(payload, indent=2, sort_keys=True) + "\n"


def render(icd: Icd, fmt: str) -> bytes:
    if fmt == "pdf":
        return pdf(icd)
    if fmt == "csv":
        return csv_text(icd).encode("utf-8")
    if fmt == "json":
        return json_text(icd).encode("utf-8")
    raise ValueError(f"unknown ICD format {fmt!r}")


__all__ = ["CSV_COLUMNS", "FORMATS", "Icd", "MEDIA_TYPES", "VERSION", "csv_text", "json_text", "mate_rows", "pdf",
           "render", "tables"]
