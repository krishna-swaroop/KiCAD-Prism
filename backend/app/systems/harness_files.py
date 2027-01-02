"""Every file of a harness, one at a time or all in a ZIP, under names that sort together.

``harness_outputs`` and the modules beside it say what is in each; this names them and puts them together. What makes a
PDF is loaded when one is asked for.
"""

from __future__ import annotations

import io
import re
import zipfile
from dataclasses import dataclass, field
from typing import Any, Callable, Literal, Mapping, Sequence, get_args

from app.systems import harness_outputs

HarnessFile = Literal[
    "drawing.pdf", "formboard.pdf", "labels.pdf", "labels.csv", "continuity.pdf", "continuity.csv", "wires.csv", "connectors.csv", "bom.csv",
    "matings.csv", "cut-list.csv", "tester.csv"]
FILES: tuple[str, ...] = get_args(HarnessFile)
ALL = "all.zip"
MEDIA = {"pdf": "application/pdf", "csv": "text/csv; charset=utf-8", "zip": "application/zip"}


@dataclass(frozen=True)
class Source:
    """A harness as a revision or the working copy has it."""

    system_id: str
    system: str
    harness: Mapping[str, Any]
    layout: Mapping[str, Any]
    #: ``None`` for the working copy.
    revision: int | None
    date: str
    #: The revision or draft, as file names have it.
    version: str
    label: str = ""
    partial: bool = False
    #: Prism's address, which the labels' codes open.
    base_url: str = ""
    #: Reads one of the system's pictures by its name.
    picture: Callable[[str], bytes] | None = None


@dataclass(frozen=True)
class Options:
    paper: Literal["a4", "a3", "single"] = "a4"
    label: Sequence[Literal["connectors", "bundles", "wires"]] = field(default=("connectors", "bundles"))
    label_size: Literal["small", "large"] = "small"
    to_scale: bool = False


def clean(text: str | None) -> str:
    """As it is in a file name, of which it is a part: no file system takes more than 255 characters."""
    return re.sub(r"[^A-Za-z0-9]+", "-", text or "").strip("-")[:60].rstrip("-")


def about(system: str, harness: str, revision: int | None, date: str, partial: bool, numbered: Mapping[str, Any] | None = None) -> dict[str, Any]:
    """What every row of a table says of the file it is in."""
    numbered = numbered or {}
    return {"system": system, "harness": harness, "part_number": numbered.get("partNumber"), "part_revision": numbered.get("partRevision"),
            "revision": "Draft" if revision is None else revision, "date": date, "hidden_boards": "Yes" if partial else ""}


def encoded(text: str) -> bytes:
    """With the mark by which spreadsheets know it is UTF-8."""
    return text.encode("utf-8-sig")


def file_name(source: Source, output: str, to_scale: bool = False) -> str:
    """``CBL-100_revB_r3_wires.csv``, or with the system's and the harness's names while it has no part number."""
    h = source.harness
    number, own = clean(h.get("partNumber")), clean(h.get("partRevision"))
    what = [number, f"rev{own}" if own else ""] if number else [clean(source.system), clean(h["name"]) or h["id"].upper()]
    stem, kind = output.split(".")
    last = "" if output == ALL else f"{stem}-to-scale" if stem == "drawing" and to_scale else stem
    return "_".join(filter(None, [*what, source.version, last])) + f".{kind}"


class _BundleCache:
    """Derived rows shared across the files of one ``make_all`` ZIP; discarded once the ZIP returns."""

    def __init__(self, source: Source, options: Options) -> None:
        self._source, self._options = source, options
        self._wired: list[harness_outputs.Row] | None = None
        self._labels: tuple[Any, Exception | None] | None = None
        self._continuity: tuple[Any, Exception | None] | None = None

    def wire_rows(self) -> list[harness_outputs.Row]:
        if self._wired is None:
            self._wired = harness_outputs.wire_rows(self._source.harness)
        return self._wired

    def labels(self) -> Any:
        from app.systems import harness_labels

        if self._labels is None:
            try:
                self._labels = (harness_labels.labels(self._source.harness, self._source.system_id, self._source.base_url,
                                                      self._options.label, wired=self.wire_rows()), None)
            except harness_labels.NothingToLabel as exc:
                self._labels = (None, exc)
        value, exc = self._labels
        if exc is not None:
            raise exc
        return value

    def continuity_rows(self) -> list[dict[str, Any]]:
        from app.systems import harness_continuity

        if self._continuity is None:
            try:
                self._continuity = (harness_continuity.rows(self._source.harness), None)
            except (harness_continuity.NoChecks, harness_continuity.NothingToCheck) as exc:
                self._continuity = (None, exc)
        value, exc = self._continuity
        if exc is not None:
            raise exc
        return value


#: CSVs read by a cable tester, wire cutter or label printer: exact names without the spreadsheet text guard.
_MACHINE_CSVS = frozenset({"tester.csv", "cut-list.csv", "labels.csv"})


def _make(source: Source, output: str, options: Options, cache: _BundleCache | None = None) -> bytes:
    from app.systems import harness_continuity, harness_drawing, harness_formboard, harness_labels

    h = source.harness
    stem, kind = output.split(".")
    said = about(source.system, h["name"], source.revision, source.date, source.partial, h)
    guard = output not in _MACHINE_CSVS
    if stem == "labels":
        found = cache.labels() if cache is not None else harness_labels.labels(h, source.system_id, source.base_url, options.label)
        state = "Draft" if source.revision is None else f"Rev {source.revision}"
        if kind == "pdf":
            return harness_labels.pdf(found, options.label_size, f"{state} · {h['name']}", (h.get("partNumber") or "", h.get("partRevision") or ""))
        return encoded(harness_outputs.csv_text(harness_labels.COLUMNS, harness_labels.rows(found, h, state), guard=guard))
    if kind == "csv":
        if output == "wires.csv" and cache is not None:
            return encoded(harness_outputs.csv_text(harness_outputs.WIRE_COLUMNS, cache.wire_rows(), said, guard=guard))
        if output == "cut-list.csv" and cache is not None:
            return encoded(harness_outputs.csv_text(harness_outputs.CUT_COLUMNS, harness_outputs.cut_rows(h, wired=cache.wire_rows()), said, guard=guard))
        if output == "continuity.csv" and cache is not None:
            return encoded(harness_outputs.csv_text(harness_continuity.COLUMNS, cache.continuity_rows(), said, guard=guard))
        if output == "tester.csv" and cache is not None:
            return encoded(harness_outputs.csv_text(harness_continuity.TESTER_COLUMNS, harness_continuity.tester_rows(h, found=cache.continuity_rows()), said, guard=guard))
        continuity = {"continuity.csv": (harness_continuity.COLUMNS, harness_continuity.rows),
                      "tester.csv": (harness_continuity.TESTER_COLUMNS, harness_continuity.tester_rows)}
        columns, rows = {**harness_outputs.TABLES, **continuity}[output]
        return encoded(harness_outputs.csv_text(columns, rows(h), said, guard=guard))
    title = harness_drawing.Title(system=source.system, revision=source.revision, date=source.date, file=file_name(source, output, options.to_scale),
                                  label=source.label, partial=source.partial)
    if stem == "continuity":
        return harness_continuity.pdf(h, title, found=cache.continuity_rows() if cache is not None else None)
    if stem == "drawing":
        return harness_drawing.pdf(h, source.layout, title, options.to_scale, source.picture, wired=cache.wire_rows() if cache is not None else None)
    return harness_formboard.pdf(h, source.layout, title, options.paper)


def make(source: Source, output: str, options: Options) -> bytes:
    return _make(source, output, options)


def make_all(source: Source, options: Options) -> tuple[bytes, list[str]]:
    """A ZIP of every file, and those it has to go without."""
    from app.systems import harness_continuity, harness_formboard, harness_labels

    nothing = (harness_continuity.NoChecks, harness_continuity.NothingToCheck, harness_continuity.PinsHidden, harness_formboard.FormboardBlocked, harness_labels.NothingToLabel)
    cache = _BundleCache(source, options)
    out, absent = io.BytesIO(), []
    with zipfile.ZipFile(out, "w", zipfile.ZIP_DEFLATED) as made:
        for output in FILES:
            try:
                body = _make(source, output, options, cache)
            except nothing:
                absent.append(output)
                continue
            # The date of what is in it, so the same revision is the same file.
            year, month, day = (int(part) for part in source.date[:10].split("-"))
            entry = zipfile.ZipInfo(file_name(source, output, options.to_scale), (year, month, day, 0, 0, 0))
            entry.compress_type = zipfile.ZIP_DEFLATED
            entry.external_attr = 0o644 << 16
            made.writestr(entry, body)
    return out.getvalue(), absent


__all__ = ["ALL", "FILES", "MEDIA", "HarnessFile", "Options", "Source", "about", "clean", "encoded", "file_name", "make", "make_all"]
