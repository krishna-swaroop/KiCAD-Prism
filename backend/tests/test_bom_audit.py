"""The BOM and schematic-to-PCB hygiene audit, on golden boards and on one case per finding."""

from __future__ import annotations

import asyncio
import json
import unittest
from pathlib import Path
from types import SimpleNamespace
from unittest import mock

from fastapi import Response

from app.api import project_bom_audit as api
from app.services.design_bundle.errors import DesignDataFailed
from app.services.design_query import bom_audit
from app.services.mcp import tools as _tools  # noqa: F401 - registers the tools
from app.services.mcp import text_design

GOLDENS = Path(__file__).resolve().parents[2] / "native" / "parity" / "goldens"
COMMIT = "abcdef0123456789abcdef0123456789abcdef01"


def _golden(name: str) -> tuple[list[dict], dict]:
    board = GOLDENS / name
    components = json.loads((board / "semantic-index.json").read_text())["components"]
    return components, json.loads((board / "placements.json").read_text())


def _part(reference: str, footprint: str = "Resistor_SMD:R_0603_1608Metric", value: str = "1k", **fields) -> dict:
    values = {"Manufacturer": "YAGEO", "Manufacturer Part Number": "RC0603FR-071KL", **fields}
    return {"reference": reference, "value": value, "footprint": footprint, "fields": values}


def _board(*references: str) -> dict:
    return {"footprints": [{"reference": reference} for reference in references]}


def _codes(result: dict) -> dict[str, list[str]]:
    found: dict[str, list[str]] = {}
    for finding in result["findings"]:
        found.setdefault(finding["code"], []).extend(finding["references"])
    return found


class GoldenBoardTests(unittest.TestCase):
    def test_usb_pd_has_one_part_without_a_part_number(self):
        result = bom_audit.audit(*_golden("rs-usb-pd"))
        self.assertEqual(_codes(result), {"blank_mpn": ["J2"], "blank_manufacturer": ["J2"]})
        self.assertEqual(result["counts"], {"error": 1, "warning": 1, "info": 0})
        self.assertEqual((result["stats"]["components"], result["stats"]["placed"]), (37, 37))

    def test_cynthion_reports_blank_and_mixed_lines(self):
        result = bom_audit.audit(*_golden("rs-cynthion"))
        groups = {group["code"]: group for group in result["groups"]}
        self.assertEqual(set(groups), {"blank_mpn", "mixed_footprint", "mixed_manufacturer"})
        self.assertEqual((groups["blank_mpn"]["findings"], groups["blank_mpn"]["parts"]), (65, 295))
        self.assertNotIn("package_mismatch", groups)

    def test_the_audit_is_deterministic(self):
        components, placements = _golden("dv-oracle")
        first = bom_audit.audit(components, placements)
        self.assertEqual(first, bom_audit.audit(list(reversed(components)), placements))


class FindingTests(unittest.TestCase):
    def test_schematic_and_board_disagreements(self):
        parts = [
            _part("R1", footprint=""),
            _part("R2"),
            _part("R3", kicad_on_board="false"),
            _part("R4", DNP="Yes"),
        ]
        codes = _codes(bom_audit.audit(parts, _board("R1", "H1")))
        self.assertEqual(codes["footprint_missing_placed"], ["R1"])
        self.assertEqual(codes["placed_not_in_schematic"], ["H1"])
        self.assertEqual(codes["schematic_not_placed"], ["R2"])
        self.assertEqual(codes["blank_footprint"], ["R1"])

    def test_without_placements_the_board_checks_are_skipped(self):
        result = bom_audit.audit([_part("R1", footprint="")], None)
        self.assertFalse(result["placementsAvailable"])
        self.assertIsNone(result["stats"]["placed"])
        self.assertEqual(set(_codes(result)), {"blank_footprint"})

    def test_parts_that_are_not_fitted_need_no_part_number_unless_asked(self):
        parts = [_part("R1", **{"Manufacturer Part Number": "", "DNP": "Yes"})]
        self.assertEqual(bom_audit.audit(parts, None)["findings"], [])
        self.assertIn("blank_mpn", _codes(bom_audit.audit(parts, None, assembly="all")))

    def test_field_aliases_count_as_the_part_number(self):
        parts = [{**_part("R1"), "fields": {"MFR": "Y", "MPN": "RC0603"}}]
        self.assertEqual(bom_audit.audit(parts, None)["findings"], [])

    def test_a_line_grouping_two_part_numbers_is_mixed(self):
        parts = [_part("R1"), _part("R2", **{"Manufacturer Part Number": "RC0603FR-07100KL"})]
        result = bom_audit.audit(parts, None)
        self.assertEqual(_codes(result), {"mixed_mpn": ["R1", "R2"]})

    def test_a_blank_part_on_a_shared_line_is_named_as_blank_not_as_mixed(self):
        parts = [_part("R1"), _part("R2", **{"Manufacturer Part Number": ""})]
        result = bom_audit.audit(parts, None)
        self.assertEqual(_codes(result), {"blank_mpn": ["R2"]})

    def test_package_mismatch_is_one_finding_per_part_number(self):
        parts = [
            _part(reference, footprint="Resistor_SMD:R_0402_1005Metric", value="100k", **{"Manufacturer Part Number": "CRCW0603100KFKEA"})
            for reference in ("R10", "R2")
        ]
        (finding,) = bom_audit.audit(parts, None)["findings"]
        self.assertEqual((finding["code"], finding["severity"], finding["references"]), ("package_mismatch", "warning", ["R2", "R10"]))
        self.assertEqual(finding["message"], "Footprint is 0402 but the part number names 0603")

    def test_package_codes(self):
        self.assertEqual(bom_audit.footprint_package("Resistor_SMD:R_0603_1608Metric"), "0603")
        self.assertEqual(bom_audit.footprint_package("Capacitor_SMD:C_Elec_1005Metric"), "0402")
        self.assertEqual(bom_audit.footprint_package("local:C_0805"), "0805")
        self.assertIsNone(bom_audit.footprint_package("Package_SO:SOIC-8_0402"))
        self.assertEqual(bom_audit.mpn_package("c0402c104k4ractu"), "0402")
        self.assertIsNone(bom_audit.mpn_package("GRM155R71C104KA88D"))
        self.assertIsNone(bom_audit.mpn_package("ERJ3EKF1210V"))

    def test_a_metric_size_code_on_its_own_imperial_footprint_is_not_a_mismatch(self):
        def codes(footprint):
            part = _part("C1", footprint=footprint, **{"Manufacturer Part Number": "C0603X5R1A104K030BC"})
            return _codes(bom_audit.audit([part], None))

        self.assertNotIn("package_mismatch", codes("Capacitor_SMD:C_0201_0603Metric"))
        self.assertIn("package_mismatch", codes("Capacitor_SMD:C_0402_1005Metric"))

    def test_temperature_ratings_are_held_to_the_range(self):
        parts = [
            _part("R1", value="a", **{"Temp_max (C)": "70"}),
            _part("R2", value="b", **{"Temp_max": "125°C", "Temp_min": "0"}),
            _part("R3", value="c", **{"Temp_max (C)": "85", "Temp_min (C)": "-40"}),
            _part("R4", value="d", **{"Temp_max (C)": "unknown"}),
        ]
        result = bom_audit.audit(parts, None)
        self.assertEqual(_codes(result), {"temperature_range": ["R1"]})
        self.assertEqual(result["limits"], {"minTempC": None, "maxTempC": 85.0})
        self.assertEqual(result["stats"]["ratedParts"], 3)

        strict = bom_audit.audit(parts, None, min_temp_c=-40, max_temp_c=105)
        self.assertEqual(sorted(_codes(strict)["temperature_range"]), ["R1", "R2", "R3"])


class RouteTests(unittest.TestCase):
    def setUp(self) -> None:
        components, self.placements = _golden("rs-usb-pd")
        project = SimpleNamespace(id="p1", path="/repo")
        read = SimpleNamespace(ready=lambda member: True, opened=SimpleNamespace(revision_key="b" * 64))
        for patch in (
            mock.patch.object(api, "get_project_for_role_or_404", return_value=project),
            mock.patch.object(api.design_revision, "resolve", return_value=COMMIT),
            mock.patch.object(api.semantic_index_bundle, "ready", return_value=read),
            mock.patch.object(api.semantic_index_bundle, "artifact", return_value=("index", "key")),
            mock.patch.object(api, "_read_index", return_value={"components": components}),
        ):
            self.enterContext(patch)

    def _get(self, **query) -> dict:
        arguments = {"commit": None, "assembly": "assembly", "min_temp_c": None, "max_temp_c": None, **query}
        response = Response()
        payload = asyncio.run(api.get_bom_audit("p1", response, user=SimpleNamespace(role="viewer"), **arguments))
        api.BomAuditOut(**payload)
        self.response = response
        return payload

    def test_route_and_renderer(self):
        with mock.patch.object(api, "_placements", return_value=self.placements):
            payload = self._get(commit=COMMIT)
        self.assertEqual(payload["commit"], COMMIT)
        self.assertEqual(self.response.headers["Cache-Control"], api.PINNED_CACHE_CONTROL)
        text = text_design._audit({"project_id": "p1"}, payload).render(8000)
        self.assertIn("blank_mpn", text)
        self.assertIn("J2", text)
        only_warnings = text_design._audit({"project_id": "p1", "severity": "warning"}, payload).render(8000)
        self.assertNotIn("Assembled part has no MPN", only_warnings)

    def test_a_revision_without_a_board_is_audited_from_the_schematic(self):
        with mock.patch.object(api.consumer, "bundle_read", side_effect=DesignDataFailed([api.PLACEMENTS], "no board")):
            payload = self._get()
        self.assertFalse(payload["placementsAvailable"])
        self.assertEqual(self.response.headers["Cache-Control"], "private, no-cache")


if __name__ == "__main__":
    unittest.main()
