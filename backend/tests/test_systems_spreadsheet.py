"""Reading a spreadsheet someone imports a wire list from."""

from __future__ import annotations

import io
import unittest
from unittest.mock import patch

from fastapi import FastAPI
from fastapi.testclient import TestClient
from openpyxl import Workbook

from app.api import systems_uploads
from app.core import errors
from app.core.security import AuthenticatedUser, get_current_user
from app.services.supply import spreadsheet


def book(**sheets: list[list[object]]) -> bytes:
    made = Workbook()
    made.remove(made.active)
    for name, rows in sheets.items():
        sheet = made.create_sheet(name)
        for row in rows:
            sheet.append(row)
    out = io.BytesIO()
    made.save(out)
    return out.getvalue()


class SpreadsheetTests(unittest.TestCase):
    def setUp(self) -> None:
        app = FastAPI()
        app.include_router(systems_uploads.router)
        errors.install_error_handlers(app)
        self.role = "designer"
        app.dependency_overrides[get_current_user] = lambda: AuthenticatedUser(email="d@example.com", name="D", role=self.role)
        self.client = TestClient(app)

    def read(self, data: bytes):
        return self.client.post("/api/systems/spreadsheet", content=data, headers={"Content-Type": "application/octet-stream"})

    def test_every_sheet_is_read_as_text(self) -> None:
        found = self.read(book(Cover=[["Harness 12"]], Wires=[["From", "To", "mm²", "Cut"], [None, None], ["C1-1", "C2-1", 0.35, 347.0]])).json()
        self.assertEqual(found, {"sheets": [{"name": "Cover", "rows": [["Harness 12"]]},
                                            {"name": "Wires", "rows": [["From", "To", "mm²", "Cut"], ["C1-1", "C2-1", "0.35", "347"]]}]})

    def test_a_sheet_with_too_many_rows_does_not_hide_the_others(self) -> None:
        with patch.object(spreadsheet, "_MOST_ROWS", 2):
            found = self.read(book(Log=[["x"]] * 3, Wires=[["From", "To"], ["C1-1", "C2-1"]])).json()
            self.assertEqual([sheet["name"] for sheet in found["sheets"]], ["Wires"])
            self.assertEqual(self.read(book(Log=[["x"]] * 3)).json()["detail"], "Log is too large. One sheet holds at most 2 rows.")
        with patch.object(spreadsheet, "_MOST_TEXT", 10):
            self.assertEqual(self.read(book(A=[["x" * 11]])).status_code, 400)
            found = self.read(book(Log=[["x" * 11]], Wires=[["From", "To"]])).json()
            self.assertEqual([sheet["name"] for sheet in found["sheets"]], ["Wires"])
        # Cell padding counts across all sheets together, not per sheet.
        wide_row = ["a", None, None, None, "b"]  # 2 chars, 5 padded cells per row -> 15 cells per sheet
        with patch.object(spreadsheet, "_MOST_TEXT", 20):
            found = self.read(book(S1=[wide_row] * 3, S2=[wide_row] * 3, S3=[["ok"]])).json()
            self.assertEqual([sheet["name"] for sheet in found["sheets"]], ["S1", "S3"])
            total_cells = sum(len(s["rows"]) * len(s["rows"][0]) for s in found["sheets"])
            self.assertLessEqual(total_cells, 20)

    def test_a_cell_far_out_costs_nothing(self) -> None:
        made = Workbook()
        made.active.append(["From", "To"])
        made.active.cell(30, 1, " ")
        made.active.cell(1_048_576, 16_384, "far")
        out = io.BytesIO()
        made.save(out)
        self.assertEqual(self.read(out.getvalue()).json()["sheets"][0]["rows"], [["From", "To"]])
        self.assertEqual(spreadsheet.first_sheet_rows(out.getvalue(), max_bytes=10**6, max_unpacked=10**8), [["From", "To"]])

    def test_what_cannot_be_read_says_why(self) -> None:
        refused = self.read(b"From,To")
        self.assertEqual((refused.status_code, refused.json()["code"]), (400, "invalid_spreadsheet"))
        with patch.object(systems_uploads, "SHEET_MAX_BYTES", 10):
            self.assertEqual(self.read(b"x" * 11).status_code, 413)
        self.role = "viewer"
        self.assertEqual(self.read(book(A=[["x"]])).status_code, 403)


if __name__ == "__main__":
    unittest.main()
