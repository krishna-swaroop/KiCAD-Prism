"""Simulation Studio: model files (Touchstone, SPICE) stored by hash, pinned by setups, staged into runs."""

from __future__ import annotations

import hashlib
import shutil
import tempfile
import unittest
from pathlib import Path
from types import SimpleNamespace
from unittest import mock

from fastapi import FastAPI
from fastapi.testclient import TestClient

from app.api import sim_studio as sim_api
from app.core.config import settings
from app.core.errors import install_error_handlers
from app.sim_studio import model_files
from app.sim_studio import runs as runs_module
from app.sim_studio import validation
from app.sim_studio.models import SimSetup

NETLIST = b".SUBCKT CAP port1 port2\nC1 port1 11 1e-6\nL2 11 12 1.8e-10\nR3 12 port2 0.01\n.ENDS CAP\n"
PROJECT = SimpleNamespace(id="prj_sim", name="board", project_file="board.kicad_pro")


def spice_part(name: str, sha: str) -> dict:
    return {"source": "override", "model": {"kind": "capacitor", "file_sha256": {name: sha},
                                            "ac": {"kind": "spice", "file": name}}}


class ModelFilesTest(unittest.TestCase):
    def setUp(self) -> None:
        self.tmp = Path(tempfile.mkdtemp())
        self.addCleanup(shutil.rmtree, self.tmp, True)
        patcher = mock.patch.object(settings, "KICAD_PROJECTS_ROOT", str(self.tmp))
        patcher.start()
        self.addCleanup(patcher.stop)

    def test_a_file_is_stored_once_under_its_hash(self) -> None:
        saved = model_files.save("prj", "C:\\models\\GRM033.cir", NETLIST)
        sha = hashlib.sha256(NETLIST).hexdigest()
        self.assertEqual(saved, {"name": "GRM033.cir", "sha256": sha, "size": len(NETLIST)})
        self.assertEqual(model_files.path("prj", sha).read_bytes(), NETLIST)
        self.assertEqual(model_files.save("prj", "again.cir", NETLIST)["sha256"], sha)
        self.assertEqual(len(list(model_files.store_dir("prj").iterdir())), 1)
        # another project does not see it
        with self.assertRaises(model_files.ModelFileMissing):
            model_files.path("prj_other", sha)

    def test_names_contents_and_hashes_are_checked(self) -> None:
        for name, data in ((".hidden.cir", NETLIST), ("part.pdf", NETLIST), ("x.s2p", b""),
                           ("x.s2p", b"\xff\xfe\x00"), ("x.s2p", b"x" * (model_files.MAX_BYTES + 1))):
            with self.subTest(name=name, size=len(data)), self.assertRaises(ValueError):
                model_files.save("prj", name, data)
        with self.assertRaises(model_files.ModelFileMissing):
            model_files.path("prj", "../../etc/passwd")

    def test_pins_unpinned_and_conflicts(self) -> None:
        setup = {"components": {"main:C1": spice_part("a.cir", "1" * 64), "main:C2": spice_part("a.cir", "1" * 64),
                                "main:C3": {"model": {"kind": "capacitor", "ac": {"kind": "touchstone", "file": "b.s2p"}}}}}
        self.assertEqual(model_files.pins(setup), {"a.cir": "1" * 64})
        self.assertEqual(model_files.unpinned(setup), [("main:C3", "b.s2p")])
        setup["components"]["main:C2"] = spice_part("a.cir", "2" * 64)
        with self.assertRaises(ValueError):
            model_files.pins(setup)

    def test_a_run_stages_the_pinned_files_where_the_engine_reads_them(self) -> None:
        sha = model_files.save(PROJECT.id, "GRM033.cir", NETLIST)["sha256"]
        pack = b"PK"

        def stage_board(run, inputs, log):
            (inputs / "board.prism").write_bytes(pack)
            return {"path": "input/board.prism", "sha256": hashlib.sha256(pack).hexdigest()}

        def run(components: dict) -> dict:
            return {"setup_document": {"analyses": [{"id": "dc", "kind": "dc-drop"}], "components": components},
                    "job_id": "job-1", "project_id": PROJECT.id, "analysis_id": "dc"}

        workspace = self.tmp / "workspace"
        with mock.patch("app.sim_studio.board_source.stage_board", stage_board), \
                mock.patch.object(runs_module, "engine_descriptors", return_value=[{"id": "dc-drop-grid", "analyses": ["dc-drop"]}]):
            job, _ = runs_module._stage(run({"main:C1": spice_part("GRM033.cir", sha)}), workspace, [])
            self.assertEqual(job["model_dir"], "input/models")
            self.assertEqual((workspace / "input" / "models" / "GRM033.cir").read_bytes(), NETLIST)
            plain, _ = runs_module._stage(run({}), self.tmp / "plain", [])
            self.assertNotIn("model_dir", plain)
            with self.assertRaises(model_files.ModelFileMissing):
                runs_module._stage(run({"main:C1": spice_part("gone.cir", "3" * 64)}), self.tmp / "gone", [])

    def test_preflight_refuses_a_model_file_without_a_pin(self) -> None:
        import json
        from app.sim_studio.board_facts import from_semantic_index

        pads = (
            ("U5", "1", "+12V"), ("U5", "2", "+3V3"), ("U5", "3", "GND"),
            ("U1", "12", "+3V3"), ("U1", "30", "+3V3"), ("U1", "13", "GND"),
            ("C4", "1", "+3V3"), ("C4", "2", "GND"), ("C5", "1", "GND"), ("C5", "2", "+3V3"),
            ("C6", "1", "+3V3"), ("C6", "2", "GND"), ("C9", "1", "+12V"), ("C9", "2", "GND"),
            ("R1", "1", "+3V3"), ("R1", "2", "SDA"), ("TP3", "1", "+3V3"),
        )
        refs = sorted({ref for ref, _, _ in pads})
        board_facts = from_semantic_index({
            "components": [{"reference": ref, "pcbRefs": [{}]} for ref in refs],
            "nets": [{"name": name} for name in ("+3V3", "+12V", "GND", "SDA")],
            "terminals": [{"reference": r, "pin": p, "netName": n, "pcbPadUuid": f"{r}-{p}"} for r, p, n in pads],
        })
        document = json.loads((Path(__file__).parent / "fixtures" / "sim_studio_contract" / "SimSetup.valid.pi-ac.json").read_text(encoding="utf-8"))
        document["materials"] = {"slices": {}}
        document["components"]["main:C6"] = {"source": "override", "model": {
            "kind": "capacitor", "ac": {"kind": "spice", "file": "GRM033.cir"}}}
        items = validation.preflight(SimSetup.model_validate(document), board_facts)
        self.assertIn("model-file-unpinned", {i.code for i in items if i.severity == "error"})
        document["components"]["main:C6"] = spice_part("GRM033.cir", "1" * 64)
        items = validation.preflight(SimSetup.model_validate(document), board_facts)
        self.assertNotIn("model-file-unpinned", {i.code for i in items})

    def test_the_upload_route_stores_and_serves_the_file(self) -> None:
        app = FastAPI()
        install_error_handlers(app)
        app.include_router(sim_api.router, prefix="/api")
        with mock.patch.object(settings, "PRISM_SIM_STUDIO_ENABLED", True), \
                mock.patch.object(sim_api, "get_project_for_role_or_404", lambda project_id, role: PROJECT):
            client = TestClient(app)
            url = f"/api/projects/{PROJECT.id}/sim/a0/model-files"
            created = client.post(url, files={"file": ("GRM033.cir", NETLIST, "text/plain")})
            self.assertEqual(created.status_code, 201, created.text)
            sha = created.json()["sha256"]
            self.assertEqual(client.get(f"{url}/{sha}").content, NETLIST)
            refused = client.post(url, files={"file": ("datasheet.pdf", b"%PDF", "application/pdf")})
            self.assertEqual(refused.status_code, 400, refused.text)


if __name__ == "__main__":
    unittest.main()
