"""The sheets of an Excel file as rows of text. Pure apart from openpyxl; no database.

Used for uploaded BOMs, the ECHA candidate list and wire lists. Only Office Open XML files
(.xlsx, .xlsm) are read; the archive's unpacked size is checked before openpyxl
opens it, so a small file cannot unpack into gigabytes.
"""

from __future__ import annotations

import io
import zipfile
from datetime import date, datetime
from typing import Any

from app.services.supply.errors import Refused


class SpreadsheetError(Refused):
    """The file is too large or not a readable spreadsheet. The message is for the person who chose it."""

    code = "invalid_spreadsheet"


def _text(cell: object) -> str:
    if cell is None:
        return ""
    if isinstance(cell, datetime):
        return cell.date().isoformat()
    if isinstance(cell, date):
        return cell.isoformat()
    if isinstance(cell, float) and cell.is_integer():
        # Excel stores every number as a float; a whole one shows without ".0".
        return str(int(cell))
    return str(cell)


#: What is read of one sheet, and of all of them together. A file of a few kilobytes can name a cell a million rows down, or
#: one long text in every cell.
_MOST_ROWS, _MOST_COLUMNS, _MOST_TEXT = 20_000, 256, 8_000_000


def _rows(sheet: Any, left: list[int]) -> list[list[str]] | None:
    """The sheet's rows that hold any text, taking its text and padded cell counts from ``left``; None, and nothing taken,
    when it is too much. Nothing is looked for beyond a gap as long as the longest sheet: one formatted cell can be a
    million rows down."""
    out, width, text_used, gap = [], 0, 0, 0
    columns = min(sheet.max_column or _MOST_COLUMNS, _MOST_COLUMNS)
    for cells in sheet.iter_rows(values_only=True, max_col=columns):
        row = [_text(cell) for cell in cells] if any(cell is not None for cell in cells) else []
        used = max((at for at, cell in enumerate(row, 1) if cell.strip()), default=0)
        if not used:
            gap += 1
            if gap > _MOST_ROWS:
                break
            continue
        gap, width = 0, max(width, used)
        text_used += sum(map(len, row))
        out.append(row[:used])
        # A row is as long as the longest, which counts too, across all sheets together.
        if len(out) > _MOST_ROWS or text_used > left[0] or len(out) * width > left[1]:
            return None
    left[0] -= text_used
    left[1] -= len(out) * width
    return [row + [""] * (width - len(row)) for row in out]


def first_sheet_rows(data: bytes, *, max_bytes: int, max_unpacked: int) -> list[list[str]]:
    """Every non-blank row of the first sheet, each cell as text."""
    return sheet_rows(data, max_bytes=max_bytes, max_unpacked=max_unpacked, sheets=1)[0][1]


def sheet_rows(data: bytes, *, max_bytes: int, max_unpacked: int, sheets: int) -> list[tuple[str, list[list[str]]]]:
    """The first ``sheets`` sheets by name, each with its non-blank rows, every cell as text. One that is too large is left
    out, unless they all have."""
    from openpyxl import load_workbook

    if len(data) > max_bytes:
        raise SpreadsheetError(f"The file is larger than {max_bytes // (1024 * 1024)} MB.")
    try:
        with zipfile.ZipFile(io.BytesIO(data)) as archive:
            if sum(item.file_size for item in archive.infolist()) > max_unpacked:
                raise SpreadsheetError("The spreadsheet is too large once unpacked.")
        book = load_workbook(io.BytesIO(data), read_only=True, data_only=True)
        try:
            left = [_MOST_TEXT, _MOST_TEXT]
            read = [(sheet.title, _rows(sheet, left)) for sheet in book.worksheets[:sheets]]
            if not read:
                raise SpreadsheetError("The spreadsheet has no sheet with cells.")
            found = [(title, rows) for title, rows in read if rows is not None]
            if not found:
                raise SpreadsheetError(f"{read[0][0]} is too large. One sheet holds at most {_MOST_ROWS:,} rows.")
        finally:
            book.close()
    except SpreadsheetError:
        raise
    except Exception as exc:  # noqa: BLE001 - a damaged or foreign file is the person's to fix, whatever the library raised
        raise SpreadsheetError("The file is not a readable Excel spreadsheet. Export it as CSV, or save it again as .xlsx.") from exc
    return found
