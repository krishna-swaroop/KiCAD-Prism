"""Bench labels: what each says, where its code leads, and that a reader can read the printed code."""

from __future__ import annotations

import io
import unittest

import segno
from pypdf import PdfReader

from app.release_studio.documents.layout import Rectangle, Text
from app.systems import harness_labels as labels
from tests.test_systems_harness_outputs import harness

BASE = "https://prism.example"


def made(*kinds: str) -> list[labels.Label]:
    return labels.labels(harness(), "sys_1", BASE + "/", kinds or labels.KINDS)


class HarnessLabelTests(unittest.TestCase):
    def test_a_wire_has_a_label_for_each_end_with_that_end_first(self) -> None:
        near, far = made("wires")[:2]
        self.assertEqual((near.code, near.detail, far.detail), ("H1-W1", "C1 1 → C2 7", "C2 7 → C1 1"))
        self.assertEqual({near.url, far.url}, {f"{BASE}/system/sys_1?item=h1/w1"})

    def test_a_connector_and_a_bundle_open_the_harness_with_them_selected(self) -> None:
        found = {x.code: x for x in made("connectors", "bundles")}
        self.assertEqual((found["H1-C1"].name, found["H1-C1"].url), ("RADIO J4", f"{BASE}/system/sys_1?harness=h1&select=h1/c1"))
        self.assertEqual(found["H1-B1"].url, f"{BASE}/system/sys_1?harness=h1&hview=layout&select=h1/b1")
        self.assertFalse([code for code in found if "-W" in code])

    def test_nothing_to_label_is_said(self) -> None:
        with self.assertRaises(labels.NothingToLabel):
            labels.labels({**harness(), "bundles": []}, "sys_1", BASE, ["bundles"])

    def test_every_label_lies_whole_on_its_sheet(self) -> None:
        many = made() * 12
        for stock, each in (("small", 65), ("large", 21)):
            sheets = labels.sheets(many, stock, "Main · Draft")
            self.assertEqual(len(sheets), -(-len(many) // each))
            for sheet in sheets:
                self.assertEqual((sheet.width, sheet.height), (210.0, 297.0))
                for e in sheet.elements:
                    if isinstance(e, Rectangle):
                        self.assertTrue(e.rect.x > 0 and e.rect.right < 210 and e.rect.y > 0 and e.rect.bottom < 297)
            self.assertEqual(sum(isinstance(e, Text) and e.value == "Main · Draft" for s in sheets for e in s.elements), len(many))
        page = PdfReader(io.BytesIO(labels.pdf(many, "small", "Main"))).pages[0]
        self.assertEqual([round(float(v) / 72 * 25.4) for v in (page.mediabox.width, page.mediabox.height)], [210, 297])

    def test_a_wires_far_pin_is_never_cut_off(self) -> None:
        label = labels.Label("Wire", "H1-W110", "BUS_A", "C12 36 → C15 36", "https://prism.example/system/s?item=h1/w110")
        (sheet,) = labels.sheets([label], "small", "Rev 3 · Main")
        self.assertIn("→ C15 36", [e.value for e in sheet.elements if isinstance(e, Text)])

    def test_a_long_name_goes_on_a_second_line_when_there_is_room(self) -> None:
        label = labels.Label("Connector", "H1-C1", "Ground station receiver J12", "", "https://prism.example/system/s?harness=h1&select=h1/c1")
        for stock in labels.STOCKS:
            for number in (("", ""), ("CBL-100", "B")):
                (sheet,) = labels.sheets([label], stock, "Rev 3 · Main", number)
                words = [e.value for e in sheet.elements if isinstance(e, Text)]
                self.assertTrue(any(w.endswith("J12") for w in words), words)

    def test_the_part_revision_is_never_cut_off(self) -> None:
        wire = labels.Label("Wire", "H1-W110", "BUS_A", "C12 36 → C15 36", "https://prism.example/system/s?item=h1/w110")
        for stock, s in labels.STOCKS.items():
            for number in ("A-1", "CBL-10023-004", "N" * 120):
                (sheet,) = labels.sheets([wire], stock, "Rev 12 · Main", (number, "B"))
                words = [e for e in sheet.elements if isinstance(e, Text)]
                own = next(e for e in words if e.value.endswith(" rev B"))
                self.assertEqual(own.value.startswith(number), len(number) < 20, own.value)
                self.assertIn("→ C15 36", [e.value for e in words])
                self.assertLessEqual(max(e.y for e in words), s.top + s.height - 2.5)

    def test_a_character_the_font_lacks_does_not_stop_the_sheet(self) -> None:
        label = labels.Label("Connector", "H1-C1", "RADIO J4 (主)", "⌀ 3", "https://prism.example/system/s?harness=h1&select=h1/c1")
        self.assertTrue(labels.pdf([label], "small", "Draft · 線束", ("線束-100", "主")).startswith(b"%PDF"))

    def test_the_table_for_a_label_printer_has_the_part_number(self) -> None:
        (row, *_) = labels.rows(made("connectors"), {**harness(), "partNumber": "CBL-100", "partRevision": "B"}, "Draft")
        self.assertEqual([row["part_number"], row["part_revision"]], ["CBL-100", "B"])
        self.assertEqual(set(row), set(labels.COLUMNS))

    def test_the_drawn_code_is_the_links_own(self) -> None:
        label = made("wires")[0]
        (sheet,) = labels.sheets([label], "small", "Main")
        bars = [e.rect for e in sheet.elements if isinstance(e, Rectangle)]
        matrix = segno.make(label.url, error="m", micro=False).matrix
        left, top = min(b.x for b in bars), min(b.y for b in bars)
        size = min(b.height for b in bars)
        self.assertGreater(size, 0.33)  # what a phone needs of each square
        drawn = {(round((b.y - top) / size), round((b.x - left) / size) + i) for b in bars for i in range(round(b.width / size))}
        self.assertEqual(drawn, {(y, x) for y, row in enumerate(matrix) for x, dark in enumerate(row) if dark})


if __name__ == "__main__":
    unittest.main()
