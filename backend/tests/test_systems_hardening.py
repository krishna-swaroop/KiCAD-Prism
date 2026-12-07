"""Bucket 2 hardening unit tests: cross-folder authz, HARNESS_FACTS passthrough,
ICD harness CSV/JSON/draft banner, harness drawing patch/splice/cut-list tables,
and SDK wait_for_view / trace CLI hops.
"""

from __future__ import annotations

import csv
import io
import json
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.systems import engine as system_engine, harness_docs, icd  # noqa: E402
from tests.test_systems_harness_outputs import harness_view  # noqa: E402
from tests.test_systems_icd import document  # noqa: E402


class SystemsHardeningTests(unittest.TestCase):
    def test_harness_facts_preserves_covering_and_shield_fields(self) -> None:
        facts = system_engine.catalog_facts({
            "parts": {
                "slv-1": {
                    "componentId": "c1",
                    "mpn": "SLV-1",
                    "connector": False,
                    "harness": {
                        "role": "heat-shrink",
                        "shielded": True,
                        "diameterMinMm": 3.0,
                        "diameterMaxMm": 9.0,
                        "shrinkRatio": 3.0,
                        "odMm": 9.5,
                    },
                }
            }
        })
        h = facts["parts"]["slv-1"]["harness"]
        self.assertEqual(h["shielded"], True)
        self.assertEqual(h["diameterMinMm"], 3.0)
        self.assertEqual(h["diameterMaxMm"], 9.0)
        self.assertEqual(h["shrinkRatio"], 3.0)

    def test_engine_marks_unauthorized_boards_and_packages_restricted(self) -> None:
        board_calls: list[str] = []
        release_calls: list[str] = []
        eng = system_engine.Engine(
            read_board=lambda pid, commit: (board_calls.append(pid) or {}, {}),
            read_catalog=lambda mpns, devs: {"parts": {}, "devices": {}, "pairs": {}},
            read_release=lambda sid, num: release_calls.append(sid) or {"view": {}, "contains": []},
            read_board_tip=lambda pid: "deadbeef",
            read_latest_release=lambda sid: 5,
            can_read_board=lambda role, pid: pid != "secret-board",
            can_read_system=lambda role, sid: sid != "secret-sys",
        )
        doc = {
            "occurrences": [
                {"id": "b1", "name": "Secret", "kind": "board",
                 "source": {"projectId": "secret-board", "commit": "aaaaaaa", "follow": True}},
                {"id": "p1", "name": "SecretPkg", "kind": "package",
                 "source": {"systemId": "secret-sys", "release": 2}},
            ]
        }
        sources = eng.sources(doc, candidates=True, role="viewer")
        self.assertEqual(board_calls, [])
        self.assertEqual(release_calls, [])
        self.assertEqual(sources["boards"]["secret-board@aaaaaaa"]["status"], "restricted")
        self.assertEqual(sources["tips"], {})
        self.assertEqual(sources["releases"]["secret-sys@2"]["restricted"], True)
        self.assertEqual(sources["latestReleases"], {})

    def test_icd_csv_populates_harness_nets_and_supports_json(self) -> None:
        doc = document(harness_view())
        rows = list(csv.DictReader(io.StringIO(icd.csv_text(doc))))
        h_rows = [r for r in rows if r["section"] == "harness"]
        self.assertEqual(h_rows[0]["a_net"], "/S1")
        self.assertEqual(h_rows[0]["a_type"], "passive")

        raw = icd.render(doc, "json")
        parsed = json.loads(raw.decode("utf-8"))
        self.assertEqual(parsed["schema"], "prism.system_icd.v1")
        self.assertEqual(parsed["systemId"], "sys_1")
        self.assertEqual(parsed["edition"], doc.edition)

    def test_harness_docs_includes_unwired_patch_splice_and_cut_list(self) -> None:
        v = harness_view()
        h = v["harnesses"][0]
        h["nodes"].append({
            "id": "pc1", "kind": "patch", "name": "PC1", "ways": 4,
            "plug": "PLUG-4", "receptacle": "REC-4", "used": 1, "assemblies": ["A1", "A2"],
        })
        h["nodes"].append({
            "id": "sp1", "kind": "splice", "name": "SP1", "mpn": "SPL-1",
            "used": 2, "assemblies": ["A1"],
        })
        h["wires"][0]["segments"] = [
            {"id": "w1.1", "from": {"point": "e1", "cavity": "1"}, "to": {"point": "pc1", "cavity": "1"},
             "bundles": ["b1"], "assembly": "A1", "lengthMm": 160.0},
            {"id": "w1.2", "from": {"point": "pc1", "cavity": "1"}, "to": {"point": "e2", "cavity": "1"},
             "bundles": ["b2"], "assembly": "A2", "lengthMm": 160.0},
        ]
        tables = harness_docs._connector_tables(h)
        titles = [t.title for t in tables]
        self.assertTrue(any("PATCH PC1" in t for t in titles), titles)
        self.assertIn("SPLICES", titles)
        # Unwired cavity 99 is shown as OPEN, not dropped, and cavity 2 shows override contact CT-20.
        e1_rows = tables[0].rows
        self.assertTrue(any(r[0] == "99" and r[2] == "OPEN" for r in e1_rows), e1_rows)
        self.assertTrue(any(r[0] == "2" and r[5] == "CT-20" for r in e1_rows), e1_rows)
        cut_list = harness_docs._segment_cut_list(h)
        self.assertIsNotNone(cut_list)
        assert cut_list is not None
        self.assertEqual(len(cut_list.rows), 2)
        self.assertEqual(cut_list.rows[0][0], "w1.1")
        # Draft title block includes UNRELEASED DRAFT status.
        draft_fields = harness_docs.DrawingOptions().fields(is_draft=True)
        self.assertIn(("STATUS", "UNRELEASED DRAFT"), [(f.label, f.value) for f in draft_fields])


if __name__ == "__main__":
    unittest.main()
