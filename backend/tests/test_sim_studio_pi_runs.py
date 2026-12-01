"""Simulation Studio: pi-ac analyses from the tree, runs, and their field and what-if children."""

from __future__ import annotations

import json
import unittest

from app.api import sim_studio as sim_api
from app.sim_studio import model_files
from app.sim_studio import runs as runs_module
from app.sim_studio.service import SimStudioService
from support.asgi import request as _request
from test_sim_studio_api import PROJECT, SETUPS, _app
from test_sim_studio_pi import facts, setup
from test_sim_studio_runs import FakeContext, RunPipelineTest, _script
from support.postgres import requires_scratch_postgres

PI_WORKER = """#!/bin/sh
[ "$1" = engines ] && { echo '[{"schema":"prism.sim.engine","id":"ac-cell","analyses":["pi-ac"]}]'; exit 0; }
dir=$(dirname "$2")
mkdir -p "$dir/out"
printf 'PACK' > "$dir/out/copper-front.meshpack"
cat > "$dir/out/result.json" <<'JSON'
{"schema":"prism.sim.result","version":"a0","status":"succeeded","summary":{"kind":"pi-ac"},
 "artifacts":[{"kind":"mesh-pack","path":"out/copper-front.meshpack","media_type":"application/octet-stream","sha256":"x"}]}
JSON
echo '{"event":"completed","result_path":"out/result.json"}'
"""


@requires_scratch_postgres("pi-ac run tests")
class PiRunTest(unittest.TestCase):
    setUp = RunPipelineTest.setUp
    _setup = RunPipelineTest._setup

    def _start(self) -> str:
        from app.core.config import settings
        from pathlib import Path

        _script(Path(settings.PRISM_SIM_BIN_DIR) / "sim-worker", PI_WORKER)
        self.service = SimStudioService(self.setups, facts=lambda project, commit: facts(), runs=self.runs)
        sim_api.sim_studio = self.service  # restored by the base setUp's patcher
        document = setup()
        document["analyses"] = [{"id": "dc", "kind": "dc-drop", "rails": ["3v3"]}]
        # C5's Touchstone file, stored so the run can stage it (the vector pins a placeholder hash)
        stored = model_files.save(PROJECT.id, "c5.s2p", b"# Hz S RI R 50\n1e6 0.9 0 0 0 0 0 0.9 0\n")
        document["components"]["main:C5"]["model"]["file_sha256"] = {"c5.s2p": stored["sha256"]}
        row = self._setup(document)
        setup_id = row["setup_id"]
        refreshed = _request(_app(), "POST", f"{SETUPS}/{setup_id}/pi-ac",
                             headers={"If-Match": f'"simsetup:{setup_id}:1"'})
        self.assertEqual(refreshed.status, 200, refreshed.text)
        ids = [a["id"] for a in refreshed.json["setup"]["analyses"]]
        self.assertEqual(ids, ["dc", "z-3v3"])
        submitted = _request(_app(), "POST", f"{SETUPS}/{setup_id}/submit", body={"analysis_id": "z-3v3"},
                             headers={"If-Match": f'"simsetup:{setup_id}:2"'})
        self.assertEqual(submitted.status, 202, submitted.text)
        run_id = submitted.json["run_id"]
        runs_module.run_sim_job(FakeContext({"run_id": run_id}), runs=self.runs)
        self.assertEqual(self.runs.read(run_id)["status"], "succeeded")
        return run_id

    def test_a_field_child_runs_the_parent_with_a_field_request(self) -> None:
        run_id = self._start()
        base = f"/api/projects/{PROJECT.id}/sim/a0/runs/{run_id}"
        child = _request(_app(), "POST", f"{base}/field", body={"f_hz": 1e8, "drive": "U1"})
        self.assertEqual(child.status, 202, child.text)
        self.assertEqual((child.json["parent_run_id"], child.json["variant"]),
                         (run_id, {"field": {"f_hz": 1e8, "drive": "U1"}}))
        runs_module.run_sim_job(FakeContext({"run_id": child.json["run_id"]}), runs=self.runs)
        job = json.loads((runs_module.run_dir(child.json["run_id"]) / "job.json").read_text())
        self.assertEqual(job["field"], {"f_hz": 1e8, "drive": "U1"})
        self.assertEqual(job["model_dir"], "input/models")
        self.assertTrue((runs_module.run_dir(child.json["run_id"]) / "input" / "models" / "c5.s2p").is_file())
        self.assertEqual(job["engine"], {"id": "ac-cell"})
        pack = _request(_app(), "GET", f"/api/projects/{PROJECT.id}/sim/a0/runs/{child.json['run_id']}/files/out/copper-front.meshpack")
        self.assertEqual((pack.status, pack.headers.get("content-type")), (200, "application/octet-stream"))
        listed = _request(_app(), "GET", f"/api/projects/{PROJECT.id}/sim/a0/runs")
        self.assertEqual([r["run_id"] for r in listed.json], [run_id])
        children = _request(_app(), "GET", f"{base}/children")
        self.assertEqual([r["run_id"] for r in children.json], [child.json["run_id"]])

    def test_a_what_if_patches_the_frozen_setup_only(self) -> None:
        run_id = self._start()
        base = f"/api/projects/{PROJECT.id}/sim/a0/runs/{run_id}"
        path = "/components/main:C4/model/ac/capacitance_f"
        child = _request(_app(), "POST", f"{base}/what-if",
                         body={"operations": [{"op": "replace", "path": path, "value": 2.2e-7}]})
        self.assertEqual(child.status, 202, child.text)
        frozen = self.runs.read(child.json["run_id"])["setup_document"]
        self.assertEqual(frozen["components"]["main:C4"]["model"]["ac"]["capacitance_f"], 2.2e-7)
        saved = self.setups.read(PROJECT.id, self.runs.read(run_id)["setup_id"])["document"]
        self.assertEqual(saved["components"]["main:C4"]["model"]["ac"]["capacitance_f"], 1e-7)

    def test_children_are_refused_for_bad_patches_and_unfinished_parents(self) -> None:
        run_id = self._start()
        base = f"/api/projects/{PROJECT.id}/sim/a0/runs/{run_id}"
        broken = _request(_app(), "POST", f"{base}/what-if",
                          body={"operations": [{"op": "replace", "path": "/analyses/1/loads/0/part", "value": "U99"}]})
        self.assertEqual((broken.status, broken.json["code"]), (422, "sim_setup_not_ready"))
        child = _request(_app(), "POST", f"{base}/field", body={"f_hz": 1e6, "drive": "U1"})
        grandchild = _request(_app(), "POST", f"/api/projects/{PROJECT.id}/sim/a0/runs/{child.json['run_id']}/field",
                              body={"f_hz": 1e6, "drive": "U1"})
        self.assertEqual((grandchild.status, grandchild.json["code"]), (409, "sim_run_not_parent"))
