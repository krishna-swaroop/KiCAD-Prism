"""Footprint geometry measured by KiCad itself.

These tests need a Python that imports ``pcbnew``: the current one (the
backend image runs on KiCad's Python), or ``$PRISM_KICAD_PYTHON``, as in
``test_kicad_footprint_rotation``. Without one they skip, with the reason. Each expected value is calculated by hand from the fixture in
``fixtures/footprint_geometry/Geometry.pretty``. The probe puts round copper
outside the true shape by at most 1 µm, so a round edge can be up to 1 µm
nearer than the hand value; straight edges are exact.
"""

from __future__ import annotations

import os
from pathlib import Path
import subprocess
import sys
import unittest

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.services.catalog import footprint_geometry  # noqa: E402
from app.services.kicad_tools import locate_kicad_python  # noqa: E402

FIXTURES = Path(__file__).resolve().parent / "fixtures" / "footprint_geometry" / "Geometry.pretty"


def _kicad_python() -> str | None:
    """The interpreter that the check itself selects, when it imports pcbnew.

    No mock: this is the launch path of the product (``PRISM_KICAD_PYTHON``,
    else KiCad's Python), so a wrong interpreter fails here.
    """
    candidate = locate_kicad_python()
    if not candidate or not Path(candidate).is_file():
        return None
    try:
        probe = subprocess.run([candidate, "-I", "-c", "import pcbnew"], capture_output=True, timeout=120)
    except (OSError, subprocess.SubprocessError):
        return None
    return candidate if probe.returncode == 0 else None


KICAD_PYTHON = _kicad_python()
if not KICAD_PYTHON and os.environ.get("PRISM_REQUIRE_KICAD_PYTHON"):
    # The live KiCad CI job sets this, so a missing pcbnew fails the job
    # instead of skipping the suite.
    raise RuntimeError("PRISM_REQUIRE_KICAD_PYTHON is set, but no KiCad Python imports pcbnew")


@unittest.skipUnless(KICAD_PYTHON, "no KiCad Python with pcbnew (set PRISM_KICAD_PYTHON to point at one)")
class KicadMeasurementTests(unittest.TestCase):
    def _measure(self, name: str) -> dict[str, object]:
        return footprint_geometry.measure_footprint(FIXTURES / f"{name}.kicad_mod")

    def assertRoundEdge(self, value: float, exact: float) -> None:
        """Never more than the true clearance, and at most 1 µm less."""
        self.assertLessEqual(value, exact)
        self.assertGreaterEqual(value, exact - 0.001)

    def _pad_distance(self, name: str) -> float:
        (pad,) = self._measure(name)["pads"]
        self.assertTrue(pad["inside"])
        return float(pad["courtyard_distance"])

    def test_rectangular_smd_pad(self) -> None:
        measurement = self._measure("Rect_Pad")
        self.assertEqual(measurement["name"], "Rect_Pad")
        self.assertEqual(measurement["courtyard"]["front"], "closed")
        self.assertEqual(measurement["courtyard"]["back"], "missing")
        self.assertFalse(measurement["courtyard"]["body_measured"])
        (pad,) = measurement["pads"]
        self.assertEqual((pad["type"], pad["shape"], pad["size_x"], pad["size_y"]), ("smd", "rect", 1.0, 1.0))
        self.assertAlmostEqual(pad["courtyard_distance"], 0.5, places=4)

    def test_rotated_roundrect_uses_the_rotated_extent(self) -> None:
        # 2 x 1 at 90°: 1 wide, 2 tall; the courtyard is 2 x 2.5, so 0.25 on y.
        self.assertAlmostEqual(self._pad_distance("Rotated_Roundrect"), 0.25, places=4)

    def test_oval_through_hole_pad_with_a_front_courtyard_only(self) -> None:
        (pad,) = self._measure("Oval_THT")["pads"]
        self.assertEqual((pad["type"], pad["shape"]), ("thru_hole", "oval"))
        self.assertEqual(pad["sides"], ["front", "back"])
        self.assertTrue(pad["inside"])
        self.assertRoundEdge(pad["courtyard_distance"], 0.5)

    def test_custom_pad_includes_its_primitives(self) -> None:
        # Anchor circle r 0.25 at the origin: 0.75 to the left and top edges.
        self.assertRoundEdge(self._pad_distance("Custom_Pad"), 0.75)

    def test_a_body_nearer_than_the_pads(self) -> None:
        findings = footprint_geometry.geometry_findings(self._measure("Body_Nearer"), object_name="Body_Nearer")
        (evidence,) = findings[0]["details"]
        self.assertEqual(evidence["clearance"], {"minimum": 0.2, "source": "body", "pad": ""})
        # The 1.6 mm body makes the part not smaller than 1.5 mm: 0.25 mm.
        self.assertEqual(evidence["limit"]["value"], 0.25)
        self.assertEqual(
            [f["rule_code"] for f in findings], [footprint_geometry.RULE_GEOMETRY, footprint_geometry.RULE_CLEARANCE]
        )

    def _outside(self, name: str) -> list[dict[str, object]]:
        findings = footprint_geometry.check_footprint(FIXTURES / f"{name}.kicad_mod", object_name=name)
        return [f for f in findings if f["rule_code"] == footprint_geometry.RULE_OUTSIDE]

    def test_copper_across_a_courtyard_notch_is_outside(self) -> None:
        # All four pad corners are inside the U; the pad bridges the notch.
        self.assertEqual(len(self._outside("Notch_Bridge")), 1)

    def test_copper_across_two_courtyard_outlines_is_outside(self) -> None:
        self.assertEqual(len(self._outside("Two_Outlines")), 1)

    def test_each_side_of_a_padstack_is_measured_with_its_own_copper(self) -> None:
        # Front copper 1 mm fits; back copper 2 mm does not fit the 1.5 mm back courtyard.
        (pad,) = self._measure("Padstack_Back")["pads"]
        self.assertFalse(pad["inside"])
        self.assertEqual(len(self._outside("Padstack_Back")), 1)

    def test_back_copper_of_a_front_part_without_a_back_courtyard_is_not_measured(self) -> None:
        thermal = self._measure("Back_Thermal")["pads"][2]
        self.assertEqual((thermal["sides"], thermal["measured"], thermal["inside"]), (["back"], False, True))
        self.assertEqual(self._outside("Back_Thermal"), [])

    def test_an_open_fab_mark_is_not_the_body(self) -> None:
        courtyard = self._measure("Open_Fab_Mark")["courtyard"]
        # The body is the closed outline that four lines make, 1.2 mm from the
        # courtyard; the open line 0.05 mm from it is a mark, not the body.
        self.assertTrue(courtyard["body_measured"])
        self.assertAlmostEqual(courtyard["body_distance"], 1.2, places=4)

    def test_marks_that_touch_the_body_do_not_hide_it(self) -> None:
        # A 1.6 mm square body, 0.2 mm from the courtyard, with two open marks
        # that start at its corners. The square is still the body.
        measurement = self._measure("Fab_Body_With_Marks")
        self.assertTrue(measurement["courtyard"]["body_measured"])
        self.assertAlmostEqual(measurement["courtyard"]["body_distance"], 0.2, places=4)
        findings = footprint_geometry.geometry_findings(measurement, object_name="Fab_Body_With_Marks")
        self.assertIn("PRISM-CRTYD-CLEARANCE", [f["rule_code"] for f in findings if f["severity"] == "error"])

    def test_a_paste_aperture_is_not_measured(self) -> None:
        measurement = self._measure("Paste_Aperture")
        copper, paste, outer = measurement["pads"]
        self.assertEqual(copper["sides"], ["front"])
        self.assertEqual((paste["number"], paste["sides"], paste["inside"]), ("", [], True))
        self.assertIsNone(paste["courtyard_distance"])
        # Past the courtyard edge, but not copper: no outside finding.
        self.assertTrue(outer["inside"])

    def test_no_courtyard_does_not_crash(self) -> None:
        measurement = self._measure("No_Courtyard")
        self.assertEqual(measurement["courtyard"]["front"], "missing")
        (pad,) = measurement["pads"]
        self.assertIsNone(pad["courtyard_distance"])
        # Not measured: KLC F5.3 reports the missing courtyard.
        self.assertEqual((pad["measured"], pad["inside"]), (False, True))

    def test_open_courtyard(self) -> None:
        self.assertEqual(self._measure("Open_Courtyard")["courtyard"]["front"], "open")

    def test_pad_outside_the_courtyard(self) -> None:
        findings = footprint_geometry.check_footprint(FIXTURES / "Pad_Outside.kicad_mod", object_name="Pad_Outside")
        outside = [f for f in findings if f["rule_code"] == footprint_geometry.RULE_OUTSIDE]
        self.assertEqual(len(outside), 1)
        self.assertEqual(outside[0]["details"], [{"pads": ["1"], "body": False}])


if __name__ == "__main__":
    unittest.main()
