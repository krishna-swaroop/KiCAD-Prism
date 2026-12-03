"""System Builder V4 board interface (design note §3.1).

The two projections come from the parity goldens of the old System Builder
fixture boards (``native/parity/goldens``), which hold both members for the
same design. Footprint-frame pads are checked against each fixture's own
``.kicad_mod``, on the front and on the back.
"""

from __future__ import annotations

import json
import math
import re
import unittest
from pathlib import Path
from unittest import mock

from app.systems import board_interface as bi

ROOT = Path(__file__).resolve().parents[2]
GOLDENS = ROOT / "native" / "parity" / "goldens"
SOURCES = ROOT / "backend" / "tests" / "fixtures" / "system_builder" / "p2" / "sources"


def _golden(case: str) -> tuple[dict, dict]:
    folder = GOLDENS / case
    return (
        json.loads((folder / "system-interface.json").read_text()),
        json.loads((folder / "occurrences.json").read_text()),
    )


def _library_pads(path: Path) -> dict[str, tuple[float, float]]:
    pads = {}
    for number, x, y in re.findall(r'\(pad "([^"]*)" \S+ \S+ \(at (-?[\d.]+) (-?[\d.]+)', path.read_text()):
        if number:
            pads[number] = (float(x), float(y))
    return pads


def _forward(local: tuple[float, float], anchor_up: tuple[float, float], rotation: float, side: str) -> tuple[float, float]:
    """v1's board-frame formula (field map, producer note 7) for a library-frame point."""

    lx, ly = local
    if side == "bottom":
        ly = -ly
    fx, fy = anchor_up[0], -anchor_up[1]
    a = math.radians(rotation)
    c, s = math.cos(a), math.sin(a)
    x = (fx + lx * c) + ly * s
    y = (fy - lx * s) + ly * c
    return (round(x, 4), round(-y, 4))


class FootprintFrameTests(unittest.TestCase):
    def test_a_back_side_connector_matches_its_library_footprint(self) -> None:
        interface = bi.compose(*_golden("sb-p2-mezz_top-F1"))
        j1 = interface.component("J1")
        assert j1 is not None and j1.placement is not None
        self.assertEqual(j1.placement.side, "bottom")
        library = _library_pads(SOURCES / "mezz_top" / "F1" / "PrismFixture.pretty" / "Samtec_ADF6-30-03.5-L-4-0-A.kicad_mod")
        numbered = {pad.number: pad.footprint_mm for pad in j1.placement.pads if pad.number}
        self.assertEqual(len(numbered), 120)
        for number, expected in library.items():
            self.assertAlmostEqual(numbered[number][0], expected[0], places=4, msg=number)
            self.assertAlmostEqual(numbered[number][1], expected[1], places=4, msg=number)

    def test_a_front_side_connector_matches_its_library_footprint(self) -> None:
        interface = bi.compose(*_golden("sb-p2-mezz_base-F0"))
        j1 = interface.component("J1")
        assert j1 is not None and j1.placement is not None
        self.assertEqual(j1.placement.side, "top")
        library = _library_pads(SOURCES / "mezz_base" / "F0" / "PrismFixture.pretty" / "Samtec_ADM6-30-03.5-L-4-0-A.kicad_mod")
        numbered = {pad.number: pad.footprint_mm for pad in j1.placement.pads if pad.number}
        for number, expected in library.items():
            self.assertAlmostEqual(numbered[number][0], expected[0], places=4, msg=number)
            self.assertAlmostEqual(numbered[number][1], expected[1], places=4, msg=number)

    def test_the_inverse_holds_for_any_rotation_on_both_sides(self) -> None:
        anchor = (125.0, -105.0)
        for side in ("top", "bottom"):
            for rotation in (0.0, 90.0, -90.0, 180.0, 37.5, -112.25):
                for local in ((9.2075, 1.75), (-3.1, -0.4), (0.0, 0.0)):
                    board = _forward(local, anchor, rotation, side)
                    got = bi.footprint_frame(board, anchor, rotation, side)
                    self.assertAlmostEqual(got[0], local[0], delta=2e-4, msg=(side, rotation, local))
                    self.assertAlmostEqual(got[1], local[1], delta=2e-4, msg=(side, rotation, local))


class DetectionTests(unittest.TestCase):
    def test_the_field_wins_in_both_directions_whatever_its_spelling(self) -> None:
        for name in ("Prism.Connector", "prism connector", "PRISM_CONNECTOR"):
            self.assertEqual(bi.classify("Device:R", "", {name: "Yes"}, None), (True, "field"))
            self.assertEqual(
                bi.classify("Connector_Generic:Conn_01x04", "", {name: "no"}, None), (False, "field")
            )

    def test_the_reference_designator_plays_no_part(self) -> None:
        interface = bi.compose(*_golden("sb-p2-mezz_top-F1"))
        j1 = interface.component("J1")
        assert j1 is not None
        self.assertEqual((j1.connector, j1.reason), (False, "none"))

    def test_a_connector_library_marks_a_connector(self) -> None:
        interface = bi.compose(*_golden("sb-mini_obc-F0"))
        refs = {item.reference: item.reason for item in interface.connectors}
        self.assertEqual(refs.get("J7"), "library")
        self.assertTrue(all(reason == "library" for reason in refs.values()))

    def test_a_test_point_is_never_a_connector(self) -> None:
        self.assertEqual(bi.classify("Connector:TestPoint", "TestPoint:Pad", {}, None), (False, "none"))

    def test_a_catalog_connector_mpn_marks_a_connector(self) -> None:
        self.assertEqual(bi.classify("Fixture:Part", "", {}, " adf6-30 "), (False, "none"))
        self.assertEqual(
            bi.classify("Fixture:Part", "", {}, " adf6-30 ", frozenset({"adf6-30"})), (True, "catalog")
        )

    def test_an_unreadable_field_value_is_reported_and_ignored(self) -> None:
        si, occ = _golden("sb-mini_obc-F0")
        target = next(item for item in si["components"] if item["reference"] == "J7")
        symbol = next(s for s in occ["symbols"] if s["kiidPath"] == target["portKey"])
        symbol["properties"]["Prism.Connector"] = "maybe"
        interface = bi.compose(si, occ)
        j7 = interface.component("J7")
        assert j7 is not None
        self.assertEqual((j7.connector, j7.reason), (True, "library"))
        self.assertEqual(
            [(d.code, d.reference) for d in interface.diagnostics], [("connector-field-invalid", "J7")]
        )


class ComposeTests(unittest.TestCase):
    def test_pins_fields_and_board_facts_are_carried(self) -> None:
        si, occ = _golden("sb-p2-mezz_base-F0")
        interface = bi.compose(si, occ)
        self.assertEqual(interface.has_pcb, si["hasPcb"])
        self.assertEqual(interface.thickness_mm, si["boardThicknessMm"])
        j1 = interface.component("J1")
        assert j1 is not None
        self.assertEqual(j1.fields.get("Reference"), "J1")
        self.assertEqual(len(j1.pins), 120)
        first = si["components"][[c["reference"] for c in si["components"]].index("J1")]["pins"][0]
        self.assertEqual(j1.pins[0].number, first["pad"])
        self.assertEqual(list(j1.pins[0].nets), first["nets"])


class ReadTests(unittest.TestCase):
    def test_read_asks_the_bundle_for_both_members_as_the_systems_consumer(self) -> None:
        si, occ = _golden("sb-mini_obc-F0")
        answer = mock.Mock()
        answer.json.side_effect = lambda path: {bi.SYSTEM_INTERFACE: si, bi.OCCURRENCES: occ}[path]
        with mock.patch.object(bi.consumer, "bundle_read", return_value=answer) as bundle_read:
            interface = bi.read("prj_x", "a" * 40, requested_by="user")
        bundle_read.assert_called_once_with("SYSTEMS", "prj_x", "a" * 40, bi.MEMBERS, requested_by="user")
        self.assertTrue(interface.connectors)


if __name__ == "__main__":
    unittest.main()
