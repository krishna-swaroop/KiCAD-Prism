"""Simulation Studio setup API: routing, the feature flag, roles, ETags and storage in PostgreSQL."""

from __future__ import annotations

import unittest
from pathlib import Path
from types import SimpleNamespace
from unittest import mock

from fastapi import FastAPI, HTTPException

from app.api import sim_studio as sim_api
from app.core.config import settings
from app.core.errors import install_error_handlers
from app.services.workspace_schema_migrations import WORKSPACE_LEDGER
from app.sim_studio.service import SimStudioService
from app.sim_studio.store import LayoutStore, SetupStore
from support.asgi import request as _request
from support.postgres import requires_scratch_postgres, scratch_schema, seed_project, seed_repository
from test_sim_studio_setup import facts

PROJECT = SimpleNamespace(id="prj_sim", name="board", project_file="board.kicad_pro")
PROJECT_PATH = "/api/projects/prj_sim"
SETUPS = PROJECT_PATH + "/sim/a0/setups"
OTHER = SimpleNamespace(id="prj_other", name="other", project_file="other.kicad_pro")
OTHER_SETUPS = "/api/projects/prj_other/sim/a0/setups"


def _app() -> FastAPI:
    app = FastAPI()
    install_error_handlers(app)
    app.include_router(sim_api.router, prefix="/api")
    return app


def _visible(project_id: str, role: str):
    for project in (PROJECT, OTHER):
        if project.id == project_id:
            return project
    raise HTTPException(status_code=404, detail="Project not found")


class RoutingTest(unittest.TestCase):
    def test_main_registers_the_router(self) -> None:
        source = (Path(__file__).resolve().parents[1] / "app" / "main.py").read_text(encoding="utf-8")
        self.assertIn('app.include_router(sim_studio_router, prefix="/api", tags=["sim-studio"])', source)
        paths = set(_app().openapi()["paths"])
        for path in ("/api/sim/a0/catalog", "/api/sim/a0/engines",
                     "/api/projects/{project_id}/sim/a0/setups",
                     "/api/projects/{project_id}/sim/a0/setups/{setup_id}",
                     "/api/projects/{project_id}/sim/a0/setups/{setup_id}/validate",
                     "/api/projects/{project_id}/sim/a0/setups/{setup_id}/preflight"):
            self.assertIn(path, paths)

    def test_everything_is_hidden_when_the_flag_is_off(self) -> None:
        with mock.patch.object(settings, "PRISM_SIM_STUDIO_ENABLED", False):
            self.assertEqual(_request(_app(), "GET", "/api/sim/a0/catalog", user="admin").status, 404)
            self.assertEqual(_request(_app(), "GET", SETUPS, user="admin").status, 404)

    def test_catalog_lists_dc_drop_as_available(self) -> None:
        with mock.patch.object(settings, "PRISM_SIM_STUDIO_ENABLED", True):
            response = _request(_app(), "GET", "/api/sim/a0/catalog", user="viewer")
        self.assertEqual(response.status, 200)
        kinds = {entry["kind"]: entry["status"] for entry in response.json["entries"]}
        self.assertEqual(kinds["dc-drop"], "available")
        self.assertEqual(kinds["decoupling"], "planned")


@requires_scratch_postgres("Simulation Studio API tests")
class SetupApiTest(unittest.TestCase):
    def setUp(self) -> None:
        scratch = scratch_schema(self, "sim_api", ledgers=(WORKSPACE_LEDGER,))
        seed_repository(scratch.conn, "repo_sim")
        seed_project(scratch.conn, PROJECT.id, "repo_sim")
        seed_project(scratch.conn, OTHER.id, "repo_sim")
        scratch.conn.commit()
        service = SimStudioService(
            SetupStore(scratch.connection), facts=lambda project, commit: facts(),
            layouts=LayoutStore(scratch.connection),
        )
        for patcher in (
            mock.patch.object(settings, "PRISM_SIM_STUDIO_ENABLED", True),
            mock.patch.object(sim_api, "sim_studio", service),
            mock.patch.object(sim_api, "get_project_for_role_or_404", _visible),
        ):
            patcher.start()
            self.addCleanup(patcher.stop)
        self.app = _app()

    def call(self, method: str, path: str, **kwargs):
        return _request(self.app, method, path, **kwargs)

    def draft(self) -> dict:
        response = self.call("POST", SETUPS, body={"kind": "dc-drop", "name": "Max load"})
        self.assertEqual(response.status, 201, response.text)
        self.assertEqual(response.headers["etag"], response.json["etag"])
        return response.json

    def test_draft_read_and_list(self) -> None:
        record = self.draft()
        self.assertEqual(record["revision"], 1)
        self.assertEqual(record["setup"]["rails"][0]["inferred"], True)
        self.assertEqual(record["source"], {"project_path": "board.kicad_pro"})
        read = self.call("GET", f"{SETUPS}/{record['setup_id']}", user="viewer")
        self.assertEqual((read.status, read.json["setup"]), (200, record["setup"]))
        listed = self.call("GET", SETUPS, user="viewer").json
        self.assertEqual([item["setup_id"] for item in listed], [record["setup_id"]])

    def test_roles(self) -> None:
        self.assertEqual(self.call("POST", SETUPS, body={"kind": "dc-drop", "name": "x"}, user="viewer").status, 403)
        record = self.draft()
        path = f"{SETUPS}/{record['setup_id']}"
        self.assertEqual(self.call("POST", path + "/validate", user="viewer").status, 200)
        response = self.call("PATCH", path, body=[], headers={"If-Match": record["etag"]}, user="viewer")
        self.assertEqual(response.status, 403)

    def test_patch_is_guarded_and_validated(self) -> None:
        record = self.draft()
        path = f"{SETUPS}/{record['setup_id']}"
        operations = [
            {"op": "add", "path": "/terminals/-", "value": {"id": "vrm", "positive": ["main:U5.2"], "reference": ["main:U5.3"]}},
            {"op": "add", "path": "/terminals/-", "value": {"id": "mcu", "positive": ["main:U1.12"], "reference": ["main:U1.13"]}},
            {"op": "add", "path": "/sources/-", "value": {"id": "vrm", "rail": "3v3", "terminal": "vrm"}},
            {"op": "add", "path": "/loads/-", "value": {"id": "mcu", "rail": "3v3", "terminal": "mcu", "current_a": 0.5, "distribution": "uniform"}},
            {"op": "replace", "path": "/analyses/0/rails", "value": ["3v3"]},
        ]
        self.assertEqual(self.call("PATCH", path, body=operations).status, 428)
        patched = self.call("PATCH", path, body=operations, headers={"If-Match": record["etag"]})
        self.assertEqual(patched.status, 200, patched.text)
        self.assertEqual(patched.json["revision"], 2)
        stale = self.call("PATCH", path, body=operations, headers={"If-Match": record["etag"]})
        self.assertEqual(stale.status, 412)
        self.assertEqual(stale.headers["etag"], patched.json["etag"])
        bad = self.call("PATCH", path, body=[{"op": "replace", "path": "/loads/0/current_a", "value": -1}],
                        headers={"If-Match": patched.json["etag"]})
        self.assertEqual((bad.status, bad.json["code"]), (422, "sim_setup_invalid"))
        self.assertIn("loads/mcu/current_a", bad.json["detail"])
        broken = self.call("PATCH", path, body=[{"op": "remove", "path": "/nope"}], headers={"If-Match": patched.json["etag"]})
        self.assertEqual((broken.status, broken.json["code"]), (422, "sim_setup_patch_failed"))
        self.assertEqual(self.call("GET", path).json["revision"], 2)

        report = self.call("POST", path + "/preflight", user="viewer").json
        self.assertEqual(report["ok"], True, report)
        self.assertEqual(report["stage"], "preflight")

    def test_replace_and_delete(self) -> None:
        record = self.draft()
        path = f"{SETUPS}/{record['setup_id']}"
        document = dict(record["setup"], name="Idle")
        replaced = self.call("PUT", path, body=document, headers={"If-Match": record["etag"]})
        self.assertEqual((replaced.status, replaced.json["setup"]["name"]), (200, "Idle"))
        self.assertEqual(self.call("DELETE", path, headers={"If-Match": record["etag"]}).status, 412)
        self.assertEqual(self.call("DELETE", path, headers={"If-Match": replaced.json["etag"]}).status, 204)
        self.assertEqual(self.call("GET", path).status, 404)

    def test_an_unchanged_document_keeps_its_revision(self) -> None:
        record = self.draft()
        path = f"{SETUPS}/{record['setup_id']}"
        same = self.call("PUT", path, body=record["setup"], headers={"If-Match": record["etag"]})
        self.assertEqual((same.status, same.json["revision"], same.json["etag"]), (200, 1, record["etag"]))
        noop = self.call("PATCH", path, body=[], headers={"If-Match": record["etag"]})
        self.assertEqual((noop.status, noop.json["revision"]), (200, 1))
        changed = self.call("PUT", path, body=dict(record["setup"], name="Idle"), headers={"If-Match": record["etag"]})
        self.assertEqual(changed.json["revision"], 2)

    def test_setups_are_scoped_to_their_project(self) -> None:
        record = self.draft()
        theirs = self.call("POST", OTHER_SETUPS, body={"kind": "dc-drop", "name": "Theirs"})
        self.assertEqual(theirs.status, 201, theirs.text)
        self.assertEqual([item["setup_id"] for item in self.call("GET", SETUPS).json], [record["setup_id"]])
        self.assertEqual([item["setup_id"] for item in self.call("GET", OTHER_SETUPS).json], [theirs.json["setup_id"]])
        # Through the other project's URL, this project's setup does not exist.
        foreign = f"{OTHER_SETUPS}/{record['setup_id']}"
        guard = {"If-Match": record["etag"]}
        self.assertEqual(self.call("GET", foreign).status, 404)
        self.assertEqual(self.call("PUT", foreign, body=dict(record["setup"], name="x"), headers=guard).status, 404)
        self.assertEqual(self.call("PATCH", foreign, body=[], headers=guard).status, 404)
        self.assertEqual(self.call("POST", foreign + "/validate").status, 404)
        self.assertEqual(self.call("GET", foreign + "/layout").status, 404)
        self.assertEqual(self.call("PUT", foreign + "/layout", body={"nodes": {}}).status, 404)
        self.assertEqual(self.call("DELETE", foreign, headers=guard).status, 404)
        unchanged = self.call("GET", f"{SETUPS}/{record['setup_id']}").json
        self.assertEqual((unchanged["revision"], unchanged["setup"]["name"]), (1, "Max load"))

    def test_validate_reports_what_is_missing(self) -> None:
        record = self.draft()
        report = self.call("POST", f"{SETUPS}/{record['setup_id']}/validate").json
        self.assertEqual(report["ok"], False)
        self.assertEqual([issue["code"] for issue in report["issues"]], ["analysis-without-rails"])

    def test_power_tree_and_layout(self) -> None:
        tree = self.call("GET", PROJECT_PATH + "/sim/a0/power-tree", user="viewer")
        self.assertEqual(tree.status, 200, tree.text)
        self.assertEqual(set(tree.json), {"rails", "terminals", "sources", "loads", "converters", "analysis_rails", "notes",
                                          "candidates", "part_facts", "provenance"})
        self.assertEqual(set(tree.json["candidates"]), {"rails", "converters", "sources", "loads"})
        self.assertEqual(self.call("GET", PROJECT_PATH + "/sim/a0/power-tree?commit=nope", user="viewer").status, 422)
        record = self.draft()
        path = f"{SETUPS}/{record['setup_id']}/layout"
        self.assertEqual(self.call("GET", path, user="viewer").json, {})
        layout = {"nodes": {"rail:3v3": {"x": 10, "y": 20}}}
        self.assertEqual(self.call("PUT", path, body=layout, user="viewer").status, 403)
        self.assertEqual(self.call("PUT", path, body=layout).json, layout)
        self.assertEqual(self.call("GET", path, user="viewer").json, layout)
        self.assertEqual(self.call("GET", f"{SETUPS}/{record['setup_id']}", user="viewer").json["revision"], 1)
        self.assertEqual(self.call("GET", f"{SETUPS}/nope/layout", user="viewer").status, 404)

    def test_readiness_names_what_an_edit_then_fills(self) -> None:
        record = self.draft()
        path = f"{SETUPS}/{record['setup_id']}"
        report = self.call("GET", path + "/readiness", user="viewer")
        self.assertEqual(report.status, 200, report.text)
        self.assertEqual((report.json["etag"], report.json["revision"]), (record["etag"], 1))
        fact = next(item for item in report.json["missing"] if item["key"] == "rails/3v3/tolerance_pct")
        self.assertEqual((fact["node"], fact["path"]), ("rail:3v3", "/rails/1/tolerance_pct"))
        value, source = fact["patch"]
        value["value"], source["value"]["source"] = 5, "datasheet"
        saved = self.call("PATCH", path, body=[*report.json["prepare"], value, source], headers={"If-Match": record["etag"]})
        self.assertEqual(saved.status, 200, saved.text)
        self.assertEqual(saved.json["setup"]["rails"][1]["tolerance_pct"], 5)
        after = self.call("GET", path + "/readiness", user="viewer").json
        self.assertNotIn(fact["key"], [item["key"] for item in after["missing"]])

    def test_an_edit_keeps_the_derived_analyses_in_step(self) -> None:
        record = self.draft()
        path = f"{SETUPS}/{record['setup_id']}"
        saved = self.call("PATCH", path, headers={"If-Match": record["etag"]}, body=[
            {"op": "add", "path": "/terminals/-", "value": {"id": "mcu", "positive": ["main:U1.12"], "reference": ["main:U1.13"]}},
            {"op": "add", "path": "/loads/-", "value": {"id": "mcu", "rail": "3v3", "terminal": "mcu", "current_a": 0.5,
                                                          "distribution": "uniform", "component": "main:U1"}},
        ]).json
        self.assertEqual([item["id"] for item in saved["setup"]["analyses"]], ["dc", "z-3v3", "caps-3v3", "droop-3v3"])
        removed = self.call("PATCH", path, body=[{"op": "remove", "path": "/loads/0"}], headers={"If-Match": saved["etag"]}).json
        self.assertEqual([item["id"] for item in removed["setup"]["analyses"]], ["dc"])

    def test_unavailable_kind_is_refused(self) -> None:
        response = self.call("POST", SETUPS, body={"kind": "decoupling", "name": "x"})
        self.assertEqual((response.status, response.json["code"]), (422, "sim_kind_unavailable"))


if __name__ == "__main__":
    unittest.main()
