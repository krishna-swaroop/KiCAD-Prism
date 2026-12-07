"""A system harness's outputs (P2-04, PHASE2-DESIGN §5): the wire list, the BOM, the drawing and the ICD tables.

The outputs lay out a view the engine derived or a release froze; these tests
feed views directly, as the ICD's tests do.
"""

from __future__ import annotations

import csv
import io
import json
import re
import sys
import unittest
import zipfile
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.core import errors  # noqa: E402
from app.systems import harness_docs, harness_job, harness_nx, icd, icd_job  # noqa: E402
from tests.release_studio_support import documents_stub  # noqa: E402
from tests.test_systems_icd import ACTOR, HAS_TEST_CLIENT, _Postgres, document, view  # noqa: E402
from support.postgres import requires_scratch_postgres  # noqa: E402

if HAS_TEST_CLIENT:
    from fastapi import FastAPI
    from fastapi.testclient import TestClient


def _end(end_id: str, occ: str, conn: str, wires: dict[str, str]) -> dict:
    return {"id": end_id, "occ": occ, "occurrence": occ.upper(), "conn": conn, "status": "ok", "mpn": None,
            "mount": "board", "housing": "HSG-1" if end_id == "e1" else None, "contact": "CT-26" if end_id == "e1" else None, "backshell": None,
            "accessories": [{"kind": "seal", "mpn": "SEAL-1", "qty": 1}] if end_id == "e1" else [],
            "proposals": {"housing": [], "contact": []}, "assembly": "A1",
            "cavities": [{"number": n, "name": f"P{n}", "type": "passive", "net": f"/S{n}", "wire": w,
                          "contact": "CT-20" if n == "2" else None}
                         for n, w in wires.items()]}


def _wire(wire_id: str, a: str, b: str, *, length: float | None = 320.0) -> dict:
    return {"id": wire_id, "signal": f"S{a}",
            "a": {"end": "e1", "occ": "obc", "conn": "J1", "cavity": a,
                  "pin": {"number": a, "name": f"P{a}", "type": "passive", "net": f"/S{a}"}},
            "b": {"end": "e2", "occ": "eps", "conn": "J4", "cavity": b, "pin": None},
            "net": f"net:{a}", "awg": 26, "colour": {"base": "white", "stripe": "orange"}, "type": None,
            "cable": None, "route": ["b1", "b2"],
            "segments": [{"id": wire_id, "from": {"point": "e1", "cavity": a}, "to": {"point": "e2", "cavity": b},
                          "bundles": ["b1", "b2"], "assembly": "A1", "lengthMm": length}],
            "lengthMm": length}


def harness_view(wires: int = 2) -> dict:
    h = {
        "id": "h1", "name": "OBC to EPS",
        "ends": [_end("e1", "obc", "J1", {str(i): f"w{i}" for i in range(1, wires + 1)} | {"99": None}),
                 _end("e2", "eps", "J4", {str(i): f"w{i}" for i in range(1, wires + 1)})],
        "nodes": [{"id": "n1", "kind": "breakout", "name": "B1", "ways": None, "plug": None, "receptacle": None,
                   "used": wires, "assemblies": ["A1"]}],
        "bundles": [{"id": "b1", "a": "e1", "b": "n1", "lengthMm": 100.0, "assembly": "A1", "wires": []},
                    {"id": "b2", "a": "n1", "b": "e2", "lengthMm": None, "assembly": "A1", "wires": []}],
        "wires": [_wire(f"w{i}", str(i), str(i), length=None if i == 2 else 320.0) for i in range(1, wires + 1)],
        "assemblies": [{"id": "A1", "name": "A1", "ends": ["e1", "e2"], "nodes": ["n1"], "segments": ["w1"]}],
        "bom": [{"assembly": "A1", "kind": "housing", "mpn": "HSG-1", "quantity": 1.0, "unit": "pcs", "awg": None,
                 "colour": None, "refs": ["e1"], "unknownLength": 0},
                {"assembly": "A1", "kind": "wire", "mpn": None, "quantity": 340.0, "unit": "mm", "awg": 26,
                 "colour": "white/orange", "refs": ["w1", "w2"], "unknownLength": 1}],
    }
    h["designators"] = {"e1": "C1", "e2": "C2", "n1": "BP1", "w1": "W1", "w2": "W2"}
    return {**view(), "harnesses": [h]}


class HarnessLayoutTests(unittest.TestCase):
    def test_the_wire_list_has_both_pins_and_the_derived_length(self) -> None:
        rows = harness_docs.wire_rows(harness_docs.harness(harness_view(), "h1"))
        self.assertEqual(rows[0]["from_occurrence"], "OBC")
        self.assertEqual((rows[0]["wire"], rows[0]["ref"]), ("w1", "W1"))
        refs = [r["refs"] for r in harness_docs.bom_rows(harness_docs.harness(harness_view(), "h1"))]
        self.assertEqual(refs, [["C1"], ["W1", "W2"]])
        self.assertEqual((rows[0]["from_pin_name"], rows[0]["to_pin_name"]), ("P1", ""))
        self.assertEqual((rows[0]["colour"], rows[0]["length_mm"], rows[1]["length_mm"]),
                         ("white/orange", 320.0, None))
        self.assertEqual((rows[0]["length_source"], rows[1]["length_source"]), ("typed", "none"))
        table = list(csv.DictReader(io.StringIO(harness_docs.csv_text(harness_docs.WIRE_COLUMNS, rows))))
        self.assertEqual((table[0]["route"], table[0]["length_mm"], table[1]["length_mm"]), ("b1 b2", "320", ""))
        self.assertEqual((table[0]["length_source"], table[1]["length_source"]), ("typed", "none"))

    def test_a_terminated_end_lists_its_termination_for_the_cavity(self) -> None:
        view = harness_view()
        h = view["harnesses"][0]
        h["wires"][1]["a"] |= {"cavity": "", "termination": "backshell", "pin": None}
        h["wires"][1]["b"] |= {"cavity": "", "termination": "open"}
        rows = harness_docs.wire_rows(harness_docs.harness(view, "h1"))
        self.assertEqual((rows[1]["from_cavity"], rows[1]["to_cavity"]), ("backshell", "open"))
        self.assertEqual(rows[0]["from_cavity"], "1")
        table = harness_docs._wire_table_rows(harness_docs.harness(view, "h1"))
        self.assertEqual(table[1][1:3], ("OBC J1 backshell", "EPS J4 open"))

    def test_a_routed_length_is_named_as_routed(self) -> None:
        view = harness_view()
        h = view["harnesses"][0]
        h["wires"][0] |= {"lengthMm": 88.4, "lengthSource": "routed"}
        h["bundles"][1] |= {"routedMm": 48.4, "minBendMm": 4.2, "lengthSource": "routed"}
        rows = harness_docs.wire_rows(harness_docs.harness(view, "h1"))
        self.assertEqual((rows[0]["length_mm"], rows[0]["length_source"]), (88.4, "routed"))
        self.assertEqual(harness_docs.bundle_length(h["bundles"][1]), 48.4)
        context = {"document_name": "Openswitch · OBC to EPS", "revision": "Revision 3", "release_date": "2026-12-04"}
        with documents_stub():
            board = harness_docs.formboard(context, harness_docs.harness(view, "h1"), key="harness-1")
        texts = [e.value for e in board.elements if hasattr(e, "value")]
        self.assertIn("b2 · 48.4 mm (routed)", texts)
        self.assertIn("b1 · 100 mm (typed)", texts)

    def test_the_bom_is_the_engine_count(self) -> None:
        rows = harness_docs.bom_rows(harness_docs.harness(harness_view(), "h1"))
        self.assertEqual(rows[1], {"assembly": "A1", "kind": "wire", "mpn": None, "quantity": 340.0, "unit": "mm",
                                   "awg": 26, "colour": "white/orange", "refs": ["W1", "W2"], "unknown_length": 1})

    def test_the_nx_package_has_poses_cavities_wires_and_parts(self) -> None:
        h = harness_view()["harnesses"][0]
        h["ends"][0]["pose"] = {"origin": [10, 20, 5], "normal": [0, 0, 1], "key": [1, 0, 0]}
        h["ends"][1]["pose"] = None
        document = harness_nx.package(h, system_id="sys_1", release=None)
        self.assertEqual((document["format"], document["version"], document["harness"]),
                         ("prism-harness-exchange", 1, "h1"))
        e1, e2 = document["connectors"]
        self.assertEqual(e1["pose"], {"origin": [10.0, 20.0, 5.0], "normal": [0.0, 0.0, 1.0], "key": [1.0, 0.0, 0.0]})
        self.assertIsNone(e2["pose"])
        self.assertEqual(e1["cavities"][0], {"cavity": "1", "pin_name": "P1", "net": "/S1", "wire": "w1",
                                             "contact": "CT-26"})
        self.assertEqual((e1["cavities"][-1]["wire"], e1["cavities"][-1]["contact"]), (None, None))
        self.assertEqual(e1["accessories"], [{"kind": "seal", "mpn": "SEAL-1", "qty": 1}])
        self.assertEqual([w["wire"] for w in document["wires"]], ["w1", "w2"])
        self.assertEqual(document["parts"][0]["mpn"], "HSG-1")
        rows = harness_nx.component_rows(document)
        self.assertEqual((rows[0]["origin_x"], rows[0]["normal_z"], rows[0]["key_x"]), (10.0, 1.0, 1.0))
        self.assertIsNone(rows[1]["origin_x"])

    def test_the_nx_archive_holds_the_json_and_both_lists(self) -> None:
        h = harness_view()["harnesses"][0]
        document = harness_nx.package(h, system_id="sys_1", release=3)
        with zipfile.ZipFile(io.BytesIO(harness_nx.archive(document))) as zf:
            self.assertEqual(
                sorted(zf.namelist()),
                [
                    "centerlines.csv",
                    "centerlines.json",
                    "components.csv",
                    "connections.csv",
                    "harness.json",
                    "harness_3d.stp",
                    "routing.cmp",
                    "routing.hrn",
                ],
            )
            self.assertEqual(json.loads(zf.read("harness.json"))["release"], 3)
            components = list(csv.DictReader(io.StringIO(zf.read("components.csv").decode())))
            self.assertEqual([(r["end"], r["ref"], r["housing"], r["origin_x"]) for r in components],
                             [("e1", "C1", "HSG-1", ""), ("e2", "C2", "", "")])
            self.assertTrue(zf.read("connections.csv").decode().startswith("wire,ref,signal,from_occurrence"))

    def test_an_unknown_harness_is_not_found(self) -> None:
        with self.assertRaises(harness_docs.HarnessNotFound):
            harness_docs.harness(harness_view(), "h9")

    def test_the_icd_has_a_table_per_harness_before_the_findings(self) -> None:
        tables = icd.tables(document(harness_view()))
        self.assertEqual(tables[-2].title, "HARNESS OBC to EPS · OBC J1 ↔ EPS J4")
        self.assertEqual(tables[-2].rows[0], ("W1", "OBC J1.1", "EPS J4.1", "S1", "26", "white/orange", "320 mm"))
        rows = list(csv.DictReader(io.StringIO(icd.csv_text(document(harness_view())))))
        harness_rows = [r for r in rows if r["section"] == "harness"]
        self.assertEqual((harness_rows[0]["table"], harness_rows[0]["b_connector"]), ("h1/w1", "J4"))

    def test_the_drawing_is_a_formboard_then_tables(self) -> None:
        context = {"document_name": "Openswitch · OBC to EPS", "revision": "Revision 3", "release_date": "2026-12-04"}
        h = harness_docs.harness(harness_view(), "h1")
        with documents_stub():
            board = harness_docs.formboard(context, h, key="harness-1")
            short = harness_docs.drawing(context, h)
            long = harness_docs.drawing(context, harness_docs.harness(harness_view(wires=300), "h1"))
        texts = [e.value for e in board.elements if hasattr(e, "value")]
        self.assertIn("C1 OBC J1", texts)
        self.assertIn("b2 · length?", texts)
        self.assertIn("b1 · 100 mm (typed)", texts)
        pages = lambda pdf: len(re.findall(rb"/Type\s*/Page[^s]", pdf))  # noqa: E731
        self.assertTrue(short.startswith(b"%PDF"))
        # Page 1: formboard, Page 2: fab-grade connector face diagrams, Page 3: connector/wire/BOM tables.
        self.assertEqual(pages(short), 3)
        self.assertGreater(pages(long), 3)

    def test_drawing_options_pick_pages_size_title_fields_and_nets(self) -> None:
        context = {"document_name": "Openswitch · OBC to EPS", "revision": "Revision 3", "release_date": "2026-12-04"}
        h = harness_docs.harness(harness_view(), "h1")
        options = harness_docs.DrawingOptions.read({"pages": ["wires", "formboard"], "size": "A4",
                                                    "drawingNumber": "DWG-7", "drawingRevision": "B",
                                                    "author": "AB", "nets": ["net:2"]})
        self.assertEqual((options.pages, options.size), (("formboard", "wires"), "A4"))
        self.assertEqual([(f.label, f.value) for f in options.fields()],
                         [("DRAWING NO", "DWG-7"), ("DWG REV", "B"), ("SCALE", "NTS"), ("DRAWN", "AB")])
        self.assertEqual([w["id"] for w in options.only_nets(h)["wires"]], ["w2"])
        self.assertIs(harness_docs.DrawingOptions.read(None).only_nets(h), h)
        with documents_stub():
            board = harness_docs.formboard(context, h, key="harness-1", options=options)
            pdf = harness_docs.drawing(context, h, harness_docs.DrawingOptions.read({"pages": ["bom"]}))
        self.assertEqual(board.size, "A4")
        texts = [str(e.value) for e in board.elements if hasattr(e, "value")]
        self.assertIn("DRAWING NO:", texts)
        self.assertTrue(any("DWG-7" in text and "DRAWN: AB" in text for text in texts))
        self.assertEqual(len(re.findall(rb"/Type\s*/Page[^s]", pdf)), 1)


@requires_scratch_postgres("system harness drawing job tests")
class HarnessJobTests(_Postgres):
    def setUp(self) -> None:
        super().setUp()
        patcher = patch.object(harness_job, "workspace_connection", self.scratch.connection)
        patcher.start()
        self.addCleanup(patcher.stop)

    def run_drawing(self, payload: dict):
        staging = Path(self.scratch_dir())
        prepared = {}

        def prepare_file(context, path, **kwargs):
            prepared.update(kwargs, body=Path(path).read_bytes())
            return SimpleNamespace(**kwargs)

        with patch("app.services.job_artifact_service.job_artifacts.prepare_file", prepare_file):
            result = harness_job.run_job(self.context(payload, staging))
        return result, prepared

    def test_the_current_revision_is_drawn(self) -> None:
        derived = {**harness_view(), "systemId": self.system_id, "revision": 1}
        with patch.object(icd_job, "default_engine", lambda: SimpleNamespace(view=lambda system: derived)), \
                patch.object(icd_job, "full_commit", lambda project, commit: None), documents_stub():
            result, prepared = self.run_drawing({"system_id": self.system_id, "harness_id": "h1", "release": None,
                                                 "revision": 1})
            self.assertTrue(prepared["body"].startswith(b"%PDF"))
            self.assertEqual(prepared["media_type"], "application/pdf")
            from app.services.job_runtime import PermanentJobError

            with self.assertRaises(PermanentJobError) as missing:
                self.run_drawing({"system_id": self.system_id, "harness_id": "h9", "release": None, "revision": 1})
        self.assertEqual(missing.exception.code, "system_harness_not_found")
        self.assertEqual(result.details["harnessId"], "h1")

    def test_queue_checks_the_harness_and_keys_only_releases(self) -> None:
        sent = []
        fake = SimpleNamespace(enqueue=lambda payload, **kwargs: sent.append((payload, kwargs)) or {
            "job_id": "j1", "status": "queued"})
        system = {**self.store.read("designer", self.system_id), "document": {"harnesses": [{"id": "h1"}]}}
        with patch.object(harness_job, "SYSTEM_HARNESS_DRAWING", fake):
            harness_job.queue(system, harness_id="h1", release=None, requested_by=ACTOR)
            with self.assertRaises(harness_docs.HarnessNotFound):
                harness_job.queue(system, harness_id="h9", release=None, requested_by=ACTOR)
            with self.assertRaises(harness_docs.HarnessNotFound):
                harness_job.queue(system, harness_id="h1", release=1, requested_by=ACTOR)  # release 1 froze none
            with self.assertRaises(icd_job.ReleaseNotFound):
                harness_job.queue(system, harness_id="h1", release=9, requested_by=ACTOR)
        self.assertEqual((sent[0][0]["harness_id"], sent[0][1]["artifact_key"]), ("h1", ""))


@requires_scratch_postgres("system harness route tests")
@unittest.skipUnless(HAS_TEST_CLIENT, "fastapi test client unavailable")
class HarnessRouteTests(_Postgres):
    def setUp(self) -> None:
        super().setUp()
        from app.api import systems_harness
        from app.core.security import AuthenticatedUser, require_designer, require_viewer

        app = FastAPI()
        errors.install_error_handlers(app)
        app.include_router(systems_harness.router)
        user = AuthenticatedUser(email=ACTOR, name="D", role="designer")
        app.dependency_overrides[require_viewer] = lambda: user
        app.dependency_overrides[require_designer] = lambda: user
        self.derived = harness_view()
        engine = SimpleNamespace(view=lambda system: self.derived)
        for name, value in (("_store", self.store), ("_view_service", lambda: engine)):
            patcher = patch.object(systems_harness, name, value)
            patcher.start()
            self.addCleanup(patcher.stop)
        self.client = TestClient(app)
        self.base = f"/api/systems/{self.system_id}/harnesses"

    def test_the_wire_list_and_bom_as_json_or_csv(self) -> None:
        wires = self.client.get(f"{self.base}/h1/wirelist")
        self.assertEqual(wires.status_code, 200)
        self.assertEqual((wires.json()["name"], len(wires.json()["items"])), ("OBC to EPS", 2))
        self.assertIn("ETag", wires.headers)
        row = wires.json()["items"][0]
        self.assertEqual((row["ref"], row["length_source"]), ("W1", "typed"))
        bom = self.client.get(f"{self.base}/h1/bom", params={"format": "csv"})
        self.assertEqual(bom.status_code, 200)
        self.assertTrue(bom.headers["content-type"].startswith("text/csv"))
        self.assertIn(f'filename="{self.system_id}-h1-bom.csv"', bom.headers["content-disposition"])
        self.assertTrue(bom.text.startswith("assembly,kind,mpn"))

    def test_the_nx_export_as_json_or_zip(self) -> None:
        found = self.client.get(f"{self.base}/h1/nx")
        self.assertEqual(found.status_code, 200)
        self.assertEqual((found.json()["format"], len(found.json()["connectors"])), ("prism-harness-exchange", 2))
        packed = self.client.get(f"{self.base}/h1/nx", params={"format": "zip"})
        self.assertEqual(packed.headers["content-type"], "application/zip")
        self.assertIn(f'filename="{self.system_id}-h1-nx.zip"', packed.headers["content-disposition"])
        with zipfile.ZipFile(io.BytesIO(packed.content)) as zf:
            self.assertIn("components.csv", zf.namelist())
        self.assertEqual(self.client.get(f"{self.base}/h9/nx").json()["code"], "system_harness_not_found")

    def test_a_pending_view_is_a_202_and_missing_things_404(self) -> None:
        self.derived = {**harness_view(), "status": "pending", "retryAfterSeconds": 5}
        pending = self.client.get(f"{self.base}/h1/wirelist", params={"format": "csv"})
        self.assertEqual((pending.status_code, pending.headers["Retry-After"]), (202, "5"))
        self.assertEqual(self.client.get(f"{self.base}/h9/bom").json()["code"], "system_harness_not_found")
        released = self.client.get(f"{self.base}/h1/bom", params={"release": 1})
        self.assertEqual(released.json()["code"], "system_harness_not_found")
        self.assertEqual(self.client.get(f"{self.base}/h1/bom", params={"release": 7}).json()["code"],
                         "system_release_not_found")
        refused = self.client.post(f"{self.base}/h1/drawing", json={})
        self.assertEqual(refused.status_code, 404)


if __name__ == "__main__":
    unittest.main()
