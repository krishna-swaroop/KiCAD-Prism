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

    def test_long_wire_pins_and_long_part_revisions_are_never_cut_off(self) -> None:
        from app.release_studio.documents.layout import text_width

        wire = labels.Label("Wire", "H1-W110", "BUS_A", "C12 SHIELD_PIN_01 → C15 SHIELD_PIN_02", "https://prism.example/system/s?item=h1/w110")
        rev_a = "2027-01-RELEASE-CANDIDATE-REV-40CHARS-01"
        rev_b = "2027-01-RELEASE-CANDIDATE-REV-40CHARS-02"
        s = labels.STOCKS["small"]
        room = (s.width - 5.0) - min(s.height - 5.0, (s.width - 5.0) * 0.45) - 2.0
        (sheet_a,) = labels.sheets([wire], "small", "Rev 12 · Main", ("CBL-10023-004", rev_a))
        (sheet_b,) = labels.sheets([wire], "small", "Rev 12 · Main", ("CBL-10023-004", rev_b))
        words_a = [e for e in sheet_a.elements if isinstance(e, Text)]
        words_b = [e for e in sheet_b.elements if isinstance(e, Text)]
        self.assertTrue(any(e.value.endswith("SHIELD_PIN_01") for e in words_a), [e.value for e in words_a])
        self.assertTrue(any(e.value.endswith("SHIELD_PIN_02") for e in words_a), [e.value for e in words_a])
        own_a = next(e for e in words_a if rev_a in e.value)
        own_b = next(e for e in words_b if rev_b in e.value)
        self.assertNotEqual(own_a.value, own_b.value)
        for e in (*words_a, *words_b):
            self.assertLessEqual(text_width(e.value, e.size, bold=e.bold), room + 0.05, e.value)

    def test_wire_labels_keep_connector_arrow_and_pin_across_lengths_and_spaces(self) -> None:
        from app.release_studio.documents.layout import text_width
        from tests.test_systems_harness_outputs import _end, _pin, _wire

        def check_wire(pin_a: str, pin_b: str, stock: str) -> None:
            s = labels.STOCKS[stock]
            room = (s.width - 5.0) - min(s.height - 5.0, (s.width - 5.0) * 0.45) - 2.0
            h = harness(
                ends=[_end("c12", "A J1", [_pin(pin_a, wires=["w1"])]), _end("c15", "B J1", [_pin(pin_b, wires=["w1"])])],
                nodes=[], bundles=[], cables=[], bom=[],
                wires=[_wire("w1", {"at": "c12", "cavity": pin_a}, {"at": "c15", "cavity": pin_b}, signal="BUS_A")],
            )
            near_lbl, far_lbl = labels.labels(h, "sys_1", BASE, ["wires"])
            (sheet_near,) = labels.sheets([near_lbl], stock, "Rev 3 · Main")
            (sheet_far,) = labels.sheets([far_lbl], stock, "Rev 3 · Main")
            near_texts = [e for e in sheet_near.elements if isinstance(e, Text)]
            far_texts = [e for e in sheet_far.elements if isinstance(e, Text)]
            near_vals = [e.value for e in near_texts]
            far_vals = [e.value for e in far_texts]
            # Both ends always print differently, even when both pins are identical.
            self.assertNotEqual(near_vals, far_vals, (stock, pin_a, pin_b))
            # Neither connector designator nor the arrow is ever trimmed or dropped.
            self.assertTrue(any(v == "C12" or v.startswith("C12 ") for v in near_vals), (stock, pin_a, near_vals))
            self.assertTrue(any(v == "→ C15" or v.startswith("→ C15 ") for v in near_vals), (stock, pin_b, near_vals))
            self.assertTrue(any(v == "C15" or v.startswith("C15 ") for v in far_vals), (stock, pin_b, far_vals))
            self.assertTrue(any(v == "→ C12" or v.startswith("→ C12 ") for v in far_vals), (stock, pin_a, far_vals))
            # All pin characters appear intact (joined across continuation lines when wrapped).
            near_joined = "".join(near_vals)
            self.assertIn(pin_a.replace(" ", ""), near_joined.replace(" ", ""), (stock, pin_a, near_vals))
            self.assertIn(pin_b.replace(" ", ""), near_joined.replace(" ", ""), (stock, pin_b, near_vals))
            for e in (*near_texts, *far_texts):
                self.assertLessEqual(text_width(e.value, e.size, bold=e.bold), room + 0.05, (stock, pin_a, e.value))
            self.assertLessEqual(max(e.y for e in near_texts), s.top + s.height - 2.5 + 0.05)

        for stock in labels.STOCKS:
            # Pin lengths 1 to 40, same pin on both ends and different pins on both ends.
            for length in range(1, 41):
                pin_same = ("SHIELD_PIN_" + "0" * 40)[:length]
                check_wire(pin_same, pin_same, stock)
                pin_other = ("ALT_CAVITY_" + "9" * 40)[:length]
                if length in (1, 10, 16, 17, 20, 21, 32, 40):
                    check_wire(pin_same, pin_other, stock)
            # Pins containing spaces (same and different).
            for spaced_a, spaced_b in (
                ("POWER RETURN CHASSIS 1", "POWER RETURN CHASSIS 1"),
                ("POWER RETURN CHASSIS 1", "SIGNAL GND SHIELD 2"),
                ("A B", "C D E F G H I J K L M N"),
            ):
                check_wire(spaced_a, spaced_b, stock)

    def test_duplicate_qr_urls_are_encoded_once_per_sheet_set(self) -> None:
        from unittest.mock import patch

        wire_labels = made("wires")
        unique_urls = {x.url for x in wire_labels}
        self.assertLess(len(unique_urls), len(wire_labels))
        with patch.object(segno, "make", wraps=segno.make) as make_spy:
            labels.sheets(wire_labels, "small", "Main")
        self.assertEqual(make_spy.call_count, len(unique_urls))


if __name__ == "__main__":
    unittest.main()
