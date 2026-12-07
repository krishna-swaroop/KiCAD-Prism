"""Phase 5 tests: NX 3D harness export (centerlines JSON/CSV, .cmp/.hrn, and ISO-10303-21 STEP)."""

from __future__ import annotations

import csv
import io
import json
import sys
import unittest
import zipfile
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app.systems import harness_nx  # noqa: E402


def _sample_harness_view() -> dict:
    return {
        "id": "h1",
        "name": "OBC-EPS Bus",
        "ends": [
            {
                "id": "e1",
                "occ": "obc",
                "occurrence": "OBC",
                "conn": "J1",
                "subport": None,
                "status": "ok",
                "mpn": "MDM-9PH",
                "housing": "MDM-9SH001",
                "contact": "CT-26",
                "backshell": None,
                "assembly": "a1",
                "pose": {"origin": [0.0, 0.0, 5.0], "normal": [0.0, 0.0, 1.0], "key": [1.0, 0.0, 0.0]},
                "accessories": [],
                "cavities": [{"number": "1", "name": "CAN_H", "net": "CAN_H", "wire": "w1", "contact": "CT-26"}],
            },
            {
                "id": "e2",
                "occ": "eps",
                "occurrence": "EPS",
                "conn": "J4",
                "subport": None,
                "status": "ok",
                "mpn": "MDM-9PH",
                "housing": "MDM-9SH001",
                "contact": "CT-26",
                "backshell": None,
                "assembly": "a2",
                "pose": {"origin": [120.0, 40.0, 5.0], "normal": [0.0, 0.0, 1.0], "key": [1.0, 0.0, 0.0]},
                "accessories": [],
                "cavities": [{"number": "1", "name": "CAN_H", "net": "CAN_H", "wire": "w1", "contact": "CT-26"}],
            },
        ],
        "nodes": [
            {
                "id": "p1",
                "kind": "patch",
                "name": "J-BULKHEAD-1",
                "ways": 9,
                "plug": "MDM-9PH001",
                "receptacle": "MDM-9SH001",
                "mpn": None,
                "pose": {"x": 60.0, "y": 20.0, "z": 12.0, "rx": 0.0, "ry": 0.0, "rz": 18.4},
            }
        ],
        "bundles": [
            {
                "id": "b1",
                "a": "e1",
                "b": "p1",
                "assembly": "a1",
                "usedMm": 72.5,
                "routedMm": 72.5,
                "section": {"packedMm": 4.2},
                "covering": {"kind": "sleeve"},
                "pointsMm": [[0.0, 0.0, 5.0], [30.0, 10.0, 12.0], [60.0, 20.0, 12.0]],
                "wires": ["w1"],
            },
            {
                "id": "b2",
                "a": "p1",
                "b": "e2",
                "assembly": "a2",
                "usedMm": 68.0,
                "routedMm": 68.0,
                "section": {"packedMm": 4.2},
                "covering": None,
                "pointsMm": [[60.0, 20.0, 12.0], [90.0, 30.0, 12.0], [120.0, 40.0, 5.0]],
                "wires": ["w1"],
            },
        ],
        "wires": [
            {
                "id": "w1",
                "a": {"end": "e1", "occ": "obc", "conn": "J1", "cavity": "1"},
                "b": {"end": "e2", "occ": "eps", "conn": "J4", "cavity": "1"},
                "signal": "CAN_H",
                "net": "CAN_H",
                "awg": 24,
                "colour": {"base": "white", "stripe": "blue"},
                "type": "M22759/32-24",
                "lengthMm": 140.5,
                "route": ["b1", "b2"],
                "segments": [],
            }
        ],
        "bom": [],
        "assemblies": [],
        "cables": [],
    }


class TestHarnessNx3dExport(unittest.TestCase):
    def test_archive_contains_centerlines_nx_lists_and_valid_step_geometry(self) -> None:
        doc = harness_nx.package(_sample_harness_view(), system_id="sys_sat", release=2)
        self.assertEqual(len(doc["bundles"]), 2)
        self.assertEqual(doc["bundles"][0]["od_mm"], 4.2)
        self.assertEqual(doc["nodes"][0]["plug"], "MDM-9PH001")

        raw = harness_nx.archive(doc)
        with zipfile.ZipFile(io.BytesIO(raw)) as zf:
            names = set(zf.namelist())
            for expected in (
                "harness.json",
                "components.csv",
                "connections.csv",
                "centerlines.json",
                "centerlines.csv",
                "routing.cmp",
                "routing.hrn",
                "harness_3d.stp",
            ):
                self.assertIn(expected, names)

            cl_json = json.loads(zf.read("centerlines.json"))
            self.assertEqual(cl_json["format"], "prism-harness-centerlines")
            self.assertEqual(len(cl_json["bundles"][0]["points_mm"]), 3)

            cl_rows = list(csv.DictReader(io.StringIO(zf.read("centerlines.csv").decode())))
            self.assertEqual(len(cl_rows), 6)
            self.assertEqual(cl_rows[0]["bundle"], "b1")
            self.assertEqual(cl_rows[0]["od_mm"], "4.2")

            cmp_text = zf.read("routing.cmp").decode()
            self.assertIn("FORMAT = NX_ROUTING_CMP_V1", cmp_text)
            self.assertIn("MDM-9SH001", cmp_text)
            self.assertIn("INLINE_CONNECTOR", cmp_text)

            hrn_text = zf.read("routing.hrn").decode()
            self.assertIn("FORMAT = NX_ROUTING_HRN_V1", hrn_text)
            self.assertIn("CAN_H", hrn_text)
            self.assertIn("AWG24", hrn_text)

            step_text = zf.read("harness_3d.stp").decode()
            self.assertTrue(step_text.startswith("ISO-10303-21;"))
            self.assertIn("AUTOMOTIVE_DESIGN", step_text)
            self.assertIn("POLYLINE('CL_b1'", step_text)
            self.assertIn("POLYLINE('CL_b2'", step_text)
            self.assertIn("CIRCLE('OD_b1_START'", step_text)
            self.assertIn("CIRCLE('PATCH_p1'", step_text)
            self.assertTrue(step_text.strip().endswith("END-ISO-10303-21;"))


if __name__ == "__main__":
    unittest.main()
