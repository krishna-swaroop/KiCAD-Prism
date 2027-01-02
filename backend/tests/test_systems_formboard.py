"""The 1:1 formboard: every length true on paper, over as many sheets as it takes."""

from __future__ import annotations

import io
import json
import math
import re
import unittest
from dataclasses import replace
from pathlib import Path

from pypdf import PdfReader

from app.release_studio.documents.layout import Line, SheetBuilder, Text
from app.systems import document, harness_drawing as drawing, harness_formboard as formboard
from tests.test_systems_harness_outputs import harness as sample

SHARED = json.loads((Path(__file__).parent / "fixtures" / "formboard.json").read_text(encoding="utf-8"))
TITLE = drawing.Title(system="Sat", revision=3, date="2026-12-22", file="x.pdf")


def harness(**lengths: float) -> dict:
    h = sample()
    given = {"b1": 120.5, "b2": 700.0, "b3": 30.0, **lengths}
    return {**h, "bundles": [{**b, "lengthMm": given[b["id"]]} for b in h["bundles"]]}


def crosses(sheet) -> set[tuple[float, float]]:
    """The points lengths are measured to: 4 mm across, thinner than the joining crosses."""
    flat = [(round((e.x1 + e.x2) / 2, 3), round(e.y1, 3)) for e in sheet.elements
            if isinstance(e, Line) and e.width == 0.15 and e.y1 == e.y2 and math.isclose(e.x2 - e.x1, 4)]
    return set(flat)


class FormboardTests(unittest.TestCase):
    def test_it_lies_as_it_does_on_screen(self) -> None:
        found = {key: place.at for key, place in formboard.lay(SHARED["harness"], SHARED["layout"]).items()}
        self.assertEqual({k: [round(v, 3) for v in at] for k, at in found.items()}, SHARED["places"])

    def test_the_drawing_is_as_layout_shows_it_with_to_scale_on(self) -> None:
        def runs(scaled: bool) -> list[float]:
            h = harness(b1=100.0, b2=300.0)
            places = drawing._to_scale(h, {}) if scaled else drawing._places({}, h)
            return [math.dist(places[b["a"]].at, places[b["b"]].at) for b in h["bundles"][:2]]

        short, long = runs(True)
        self.assertAlmostEqual(long / short, 3)
        self.assertNotAlmostEqual(runs(False)[1] / runs(False)[0], 3)
        # One without a length is drawn in the middle of the others, and the sheet says so.
        h = harness(b1=100.0, b2=300.0)
        del h["bundles"][1]["lengthMm"]
        self.assertIn("Not in proportion, having no length: B2.", drawing._notes(h, True))
        self.assertTrue(drawing._formboard(h, {}, True).build().elements)

    def test_a_to_scale_drawing_fills_its_sheet_and_shows_every_length(self) -> None:
        h = harness(b1=50.0, b2=200.0, b3=50.0)
        for scaled in (True, False):
            sheet = drawing._formboard(h, {}, scaled).build()
            words = " ".join(e.value for e in sheet.elements if isinstance(e, Text))
            for length in ("50 mm", "200 mm"):
                self.assertIn(length, words)
        sheet = drawing._formboard(h, {}, True).build()
        xs = [e.x1 for e in sheet.elements if isinstance(e, Line)] + [e.x2 for e in sheet.elements if isinstance(e, Line)]
        self.assertGreater(max(xs) - min(xs), 0.6 * sheet.width)

    def test_a_connectors_name_goes_to_the_side_no_other_bundle_passes(self) -> None:
        h = harness()
        first = h["bundles"][0]
        end = next(e for e in h["ends"] if e["id"] in (first["a"], first["b"]))
        own = [b for b in h["bundles"] if end["id"] in (b["a"], b["b"])]
        other = next(b for b in h["bundles"] if b not in own)
        places = {k: replace(p, way=(-1.0, 0.0)) for k, p in drawing._places({}, h).items()}

        def name_at(passing: float) -> float:
            at = {k: (20.0, 250.0) for k in places} | {end["id"]: (200.0, 100.0), other["a"]: (100.0, passing), other["b"]: (300.0, passing)}
            sheet = SheetBuilder("formboard", "x", "A3", sheet_style=drawing.PRISM_STYLE)
            drawing.draw_harness(sheet, h, places, at, 0.3)
            return next(e.y for e in sheet.build().elements if isinstance(e, Text) and e.value == end["designator"])

        self.assertGreater(name_at(88.0), 100)
        self.assertLess(name_at(112.0), 100)

    def test_one_sheet_holds_every_length_at_size(self) -> None:
        (sheet,) = formboard.sheets(harness(), {}, TITLE, "single")
        points = crosses(sheet)
        self.assertEqual(len(points), 4)
        apart = {round(math.dist(p, q), 1) for p in points for q in points}
        self.assertLessEqual({120.5, 700.0, 30.0}, apart)
        page = PdfReader(io.BytesIO(formboard.pdf(harness(), {}, TITLE, "single"))).pages[0]
        self.assertAlmostEqual(float(page.mediabox.width) / 72 * 25.4, sheet.width, places=2)

    def test_sheets_join_where_their_crosses_meet(self) -> None:
        straight = {f"h1/{b}": {"turn": 0} for b in ("b1", "b2", "b3")}
        found = formboard.sheets(harness(), straight, TITLE, "a4")
        self.assertGreater(len(found), 2)
        self.assertEqual({(s.width, s.height) for s in found}, {(297.0, 210.0)})
        # Sheets sit one step apart, so the same point is on neighbours that far apart.
        step = 297 - 2 * 10 - 10
        joined = {(round(x + n * step, 3), y) for n, s in enumerate(found) for x, y in crosses(s)}
        (whole,) = formboard.sheets(harness(), straight, TITLE, "single")
        self.assertEqual(joined, crosses(whole))
        for n, sheet in enumerate(found, 1):
            words = [e.value for e in sheet.elements if isinstance(e, Text)]
            self.assertIn(f"Sheet {n} of {len(found)}", words)
            ruler = [e for e in sheet.elements if isinstance(e, Line) and e.x2 - e.x1 == 100]
            self.assertEqual(len(ruler), 1)

    def test_the_grid_counts_from_the_harness_on_every_sheet(self) -> None:
        straight = {f"h1/{b}": {"turn": 0} for b in ("b1", "b2", "b3")}
        found = formboard.sheets(harness(), straight, TITLE, "a4")
        zero = min(x for x, _ in crosses(found[0]))
        tens = {}
        for n, sheet in enumerate(found):
            upright = [e for e in sheet.elements if isinstance(e, Line) and e.x1 == e.x2 and e.y2 - e.y1 > 100]
            for e in upright:
                mm = round(e.x1 + n * (297 - 2 * 10 - 10) - zero, 3)
                self.assertEqual(mm % 10, 0)
                tens.setdefault(mm, []).append(n)
            words = {e.value: e.x for e in sheet.elements if isinstance(e, Text) and e.value.isdigit() and e.y < 14}
            for value, x in words.items():
                self.assertAlmostEqual(x - 0.8 + n * 267 - zero, int(value), places=3)
        self.assertEqual(sorted(tens), [float(v) for v in range(-30, int(max(tens)) + 1, 10)])
        # What two sheets share carries the grid on both, to line them up by.
        self.assertTrue(any(len(on) == 2 for on in tens.values()))

    def test_every_sheet_is_a_page_of_its_own_size(self) -> None:
        pages = PdfReader(io.BytesIO(formboard.pdf(harness(), {}, TITLE, "a3"))).pages
        self.assertEqual({tuple(sorted(round(float(v) / 72 * 25.4) for v in (p.mediabox.width, p.mediabox.height))) for p in pages}, {(297, 420)})

    def test_it_prints_nothing_it_would_get_wrong(self) -> None:
        def refused(h: dict, paper: str = "a4") -> str:
            with self.assertRaises(formboard.FormboardBlocked) as caught:
                formboard.pdf(h, {}, TITLE, paper)
            return str(caught.exception)

        self.assertIn("B2 has no length", refused(sample()))
        bare = sample()
        self.assertIn("B1, B2 and B3 have no length", refused({**bare, "bundles": [{k: v for k, v in b.items() if k != "lengthMm"} for b in bare["bundles"]]}))
        self.assertIn("no bundles", refused({**bare, "bundles": []}))
        self.assertRegex(refused(harness(b2=9000.0), "single"), re.compile("A3 or A4"))
        self.assertIn("sheets", refused(harness(b2=900000.0)))

    def test_turning_a_bundle_is_a_change_to_export(self) -> None:
        plain = {"layout": {"h1/c1": {"lx": 1, "ly": 2}, "h1/c2": {"x": 3, "y": 4}}}
        turned = {"layout": {**plain["layout"], "h1/b1": {"turn": 15}}}
        self.assertEqual(document.design(plain), {"formboard": {"h1/c1": {"lx": 1, "ly": 2}}})
        self.assertEqual(document.design(turned)["formboard"]["h1/b1"], {"turn": 15})

    def test_bucketed_tiling_matches_full_overlap_scan(self) -> None:
        h = harness(b1=300.0, b2=950.0, b3=250.0)
        layout = {"h1/b1": {"turn": 20}, "h1/b2": {"turn": 35}, "h1/b3": {"turn": -40}}
        elements, wide, high = formboard._drawn(h, layout)
        found = formboard.sheets(h, layout, TITLE, "a4")
        self.assertGreater(len(found), 4)
        size = found[0].paper
        across, down = size[0] - 2 * formboard._EDGE, size[1] - 2 * formboard._EDGE - formboard._FOOT
        grid = (formboard._tiles(wide, across), formboard._tiles(high, down))
        step = across - formboard._LAP, down - formboard._LAP
        boxed = [(e, formboard._box(e)) for e in elements]
        idx = 0
        for row in range(grid[1]):
            for col in range(grid[0]):
                x, y = col * step[0], row * step[1]
                expected = [formboard._moved(e, formboard._EDGE - x, formboard._EDGE - y) for e, box in boxed
                            if box[0] < x + across and box[2] > x and box[1] < y + down and box[3] > y]
                lines, labels = formboard._grid(x, y, across, down)
                actual = list(found[idx].elements[len(lines):len(lines) + len(expected)])
                self.assertEqual(actual, expected)
                idx += 1


if __name__ == "__main__":
    unittest.main()
