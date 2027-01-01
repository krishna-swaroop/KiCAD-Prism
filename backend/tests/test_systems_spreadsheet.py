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

    def test_what_cannot_be_read_says_why(self) -> None:
        refused = self.read(b"From,To")
        self.assertEqual((refused.status_code, refused.json()["code"]), (422, "invalid_spreadsheet"))
        with patch.object(systems_uploads, "SHEET_MAX_BYTES", 10):
            self.assertEqual(self.read(b"x" * 11).status_code, 413)
        self.role = "viewer"
        self.assertEqual(self.read(book(A=[["x"]])).status_code, 403)


if __name__ == "__main__":
    unittest.main()
