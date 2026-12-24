"""Sign-off over stored runs: the report, comparison, revisions and Run all routes, their roles, and what storage keeps."""

from __future__ import annotations

import copy
import shutil
import tempfile
import unittest
from pathlib import Path
from types import SimpleNamespace
from typing import Any
from unittest import mock

from app.api import sim_studio as sim_api
from app.core.config import settings
from app.services.workspace_schema_migrations import WORKSPACE_LEDGER
from app.sim_studio import board_source, runs as runs_module, service as sim_service
from app.sim_studio.run_store import RunStore
from app.sim_studio.service import SimStudioService
from app.sim_studio.store import LayoutStore, SetupStore
from support.asgi import request as _request
from support.postgres import requires_scratch_postgres, scratch_schema, seed_project, seed_repository
from test_sim_studio_api import OTHER_SETUPS, PROJECT, SETUPS, _app, _visible
from test_sim_studio_signoff import SUMMARIES, dc_summary, finding, full_setup, pi_summary, small_board

BASE, HEAD = "a" * 40, "b" * 40
ENGINES = [{"id": "sim", "analyses": ["dc-drop", "pi-ac", "decoupling", "pdn-transient", "thermal"]}]


class SignoffBench(unittest.TestCase):
    """A setup with every fact in PostgreSQL behind the real routes; runs are stored, never executed."""

    def setUp(self) -> None:
        scratch = scratch_schema(self, "sim_signoff", ledgers=(WORKSPACE_LEDGER,))
        seed_repository(scratch.conn, "repo_sim")
        seed_project(scratch.conn, PROJECT.id, "repo_sim")
        scratch.conn.commit()
        self.tmp = Path(tempfile.mkdtemp())
        self.addCleanup(shutil.rmtree, self.tmp, ignore_errors=True)
        self.setups, self.runs = SetupStore(scratch.connection), RunStore(scratch.connection)
        self.board = small_board()
        self.service = SimStudioService(self.setups, facts=lambda project, commit: self.board, runs=self.runs,
                                        layouts=LayoutStore(scratch.connection))
        self.version: tuple[str | None, str | None] = (HEAD, "copper")
        self.board_state = board_source.BoardState("ready", cross_check="passed")
        self.queued: list[str] = []

        def enqueue(payload: dict[str, Any], **_kwargs: Any) -> dict[str, str]:
            self.queued.append(self.runs.read(payload["run_id"])["analysis_id"])
            return {"job_id": f"job-{len(self.queued)}"}

        for patcher in (
            mock.patch.object(settings, "PRISM_SIM_STUDIO_ENABLED", True),
            mock.patch.object(settings, "KICAD_PROJECTS_ROOT", str(self.tmp)),
            mock.patch.object(runs_module, "SIM_RUN", SimpleNamespace(enqueue=enqueue)),
            mock.patch.object(board_source, "board_state", lambda *a, **k: self.board_state),
            mock.patch.object(board_source, "board_version", lambda *a, **k: self.version),
            mock.patch.object(sim_service, "cached_engine_descriptors", lambda _loader: ENGINES),
            mock.patch.object(sim_api, "sim_studio", self.service),
            mock.patch.object(sim_api, "get_project_for_role_or_404", _visible),
        ):
            patcher.start()
            self.addCleanup(patcher.stop)
        self.setup_id = self.setups.create(project_id=PROJECT.id, kind="dc-drop", name="small", source_commit=None, project_path="board.kicad_pro",
                                           document=full_setup(), created_by="d@example.com")["setup_id"]

    def call(self, method: str, tail: str, user: str = "viewer", setup: str | None = None, **kwargs: Any) -> Any:
        return _request(_app(), method, f"{SETUPS}/{setup or self.setup_id}/{tail}", user=user, **kwargs)

    def stored(self, analysis: str, summary: dict[str, Any] | None, commit: str = HEAD, status: str = "succeeded", setup: str | None = None, **more: Any) -> str:
        run_id = RunStore.new_id()
        row = self.setups.read(PROJECT.id, setup or self.setup_id)
        self.runs.create({
            "run_id": run_id, "project_id": PROJECT.id, "setup_id": row["setup_id"], "setup_revision": row["revision"], "setup_sha256": "x",
            "setup_document": row["document"], "analysis_id": analysis, "source_commit": None, "project_path": "board.kicad_pro",
            "job_id": f"job-{run_id}", "created_by": "d@example.com", "bundle_sha256": "s", **more,
        })
        result = {"summary": copy.deepcopy(summary), "fields": {"huge": [0] * 10}, "artifacts": [{"path": "x"}]} if summary else None
        self.runs.update(run_id, status=status, solved_commit=commit, result=result)
        return run_id

    def edit(self, *operations: dict[str, Any]) -> None:
        etag = f'"simsetup:{self.setup_id}:{self.setups.read(PROJECT.id, self.setup_id)["revision"]}"'
        response = _request(_app(), "PATCH", f"{SETUPS}/{self.setup_id}", body=list(operations), headers={"If-Match": etag})
        self.assertEqual(response.status, 200, response.text)

    def rail(self, report: dict[str, Any], question: str) -> dict[str, Any]:
        row = next(row for row in report["rows"] if row["node"] == "rail:3v3")
        return next(check for check in row["checks"] if check["question"] == question)


@requires_scratch_postgres("Simulation sign-off tests")
class SignoffApiTest(SignoffBench):
    def test_the_report_follows_the_stored_runs(self) -> None:
        self.stored("dc", dc_summary(-0.01))
        newest = self.stored("dc", dc_summary())
        self.stored("z-3v3", pi_summary())
        self.stored("dc", dc_summary(-0.5), parent_run_id=newest, variant={"what_if": []})  # a what-if is not the board
        report = self.call("GET", "signoff")
        self.assertEqual(report.status, 200, report.text)
        self.assertEqual((self.rail(report.json, "dc-drop")["state"], self.rail(report.json, "dc-drop")["run_id"]), ("pass", newest))
        self.assertEqual(self.rail(report.json, "droop")["state"], "not_run")
        self.edit({"op": "replace", "path": "/loads/0/current_a", "value": 0.3})
        report = self.call("GET", "signoff").json
        self.assertEqual((self.rail(report, "dc-drop")["state"], self.rail(report, "impedance")["state"]), ("stale", "pass"))
        self.version = ("c" * 40, "other copper")
        self.assertEqual(self.rail(self.call("GET", "signoff").json, "impedance")["state"], "stale")

    def test_roles_and_other_projects(self) -> None:
        etag = {"If-Match": f'"simsetup:{self.setup_id}:1"'}
        self.assertEqual(self.call("GET", "signoff").status, 200)
        self.assertEqual(self.call("GET", "signoff/revisions").status, 200)
        self.assertEqual(self.call("POST", "run-all", headers=etag).status, 403)
        for tail in ("signoff", "signoff/revisions", "signoff/compare?base_setup=x"):
            self.assertEqual(_request(_app(), "GET", f"{OTHER_SETUPS}/{self.setup_id}/{tail}", user="viewer").status, 404)
        self.assertEqual(_request(_app(), "GET", f"/api/projects/nope/sim/a0/setups/{self.setup_id}/signoff", user="viewer").status, 404)
        self.assertEqual(self.queued, [])

    def test_run_all_queues_in_order_and_only_what_is_needed(self) -> None:
        self.stored("dc", dc_summary())
        self.assertEqual(self.call("POST", "run-all", user="designer").status, 428)
        first = self.call("POST", "run-all", user="designer", headers={"If-Match": f'"simsetup:{self.setup_id}:1"'})
        self.assertEqual(first.status, 202, first.text)
        started = [item["analysis_id"] for item in first.json["started"]]
        self.assertEqual(started, self.queued)
        self.assertEqual(started, ["z-12v", "z-3v3", "caps-12v", "caps-3v3", "droop-12v", "droop-3v3", "thermal"])
        self.assertEqual(first.json["current"], ["dc"])
        again = self.call("POST", "run-all", user="designer", headers={"If-Match": f'"simsetup:{self.setup_id}:{first.json["revision"]}"'}).json
        self.assertEqual((again["started"], {item["reason"] for item in again["skipped"]}), ([], {"Already queued or running."}))
        self.assertEqual(self.rail(self.call("GET", "signoff").json, "droop")["state"], "running")

    def test_run_all_adds_the_analyses_an_older_setup_never_got(self) -> None:
        document = full_setup()
        document["analyses"] = document["analyses"][:1]
        self.setups.update(PROJECT.id, self.setup_id, expected_revision=None, change=lambda _old: document)
        self.assertEqual(self.rail(self.call("GET", "signoff").json, "impedance")["state"], "not_run")
        out = self.call("POST", "run-all", user="designer", headers={"If-Match": f'"simsetup:{self.setup_id}:2"'}).json
        self.assertEqual(out["revision"], 3)
        self.assertIn("z-3v3", self.queued)

    def test_run_all_refuses_a_board_that_is_not_ready(self) -> None:
        self.board_state = board_source.BoardState("pending")
        response = self.call("POST", "run-all", user="designer", headers={"If-Match": f'"simsetup:{self.setup_id}:1"'})
        self.assertEqual((response.status, response.json["code"], self.queued), (409, "sim_board_not_ready", []))

    def test_run_all_lists_what_preflight_refuses(self) -> None:
        self.edit({"op": "replace", "path": "/sources", "value": []})
        out = self.call("POST", "run-all", user="designer", headers={"If-Match": f'"simsetup:{self.setup_id}:2"'})
        self.assertEqual(out.status, 202, out.text)
        self.assertIn("dc", [item["analysis_id"] for item in out.json["skipped"]])
        self.assertTrue(all(item["reason"] for item in out.json["skipped"]))

    def test_compare_two_revisions(self) -> None:
        self.stored("dc", dc_summary(0.05, findings=[finding("neck", "warn", 5, rail="3v3")]), commit=BASE)
        run = self.stored("dc", dc_summary(0.02), commit=HEAD)
        revisions = self.call("GET", "signoff/revisions").json
        self.assertEqual([(item["commit"], item["analyses"]) for item in revisions], [(HEAD, 1), (BASE, 1)])
        with mock.patch.object(board_source, "run_geometry", return_value=None):
            out = self.call("GET", f"signoff/compare?base_commit={BASE}")
        self.assertEqual(out.status, 200, out.text)
        row = next(row for row in out.json["rows"] if row["match"] == "rail:main:+3V3" and row["question"] == "dc-drop")
        self.assertEqual((round(row["delta"], 6), row["change"], [item["kind"] for item in out.json["resolved"]]), (-0.03, "worse", ["neck"]))
        single = self.call("GET", f"signoff/compare?base_commit={BASE}&head_run={run}")
        self.assertEqual((single.status, single.json["head"]["run_id"]), (200, run))
        self.assertEqual(self.call("GET", "signoff/compare").json["code"], "sim_signoff_no_base")
        self.assertEqual(self.call("GET", f"signoff/compare?base_commit={'d' * 40}").json["code"], "sim_signoff_no_results")
        self.assertEqual(self.call("GET", "signoff/compare?base_run=run_nope").status, 404)

    def test_storage_keeps_the_latest_result_of_every_analysis(self) -> None:
        for _ in range(3):
            for name, summary in SUMMARIES.items():
                self.stored(name, summary)
        with mock.patch.object(settings, "PRISM_SIM_SUCCEEDED_RUNS_KEPT", 1):
            from app.sim_studio import retention

            retention.prune_runs(self.runs)
        self.assertEqual({row["analysis_id"] for row in self.runs.for_signoff(PROJECT.id, self.setup_id)}, set(SUMMARIES))
        self.assertEqual(len(self.runs.ids()), len(SUMMARIES))

    def test_results_come_without_their_curves(self) -> None:
        self.stored("dc", dc_summary())
        (row,) = self.runs.for_signoff(PROJECT.id, self.setup_id)
        self.assertEqual(list(row["result"]), ["summary"])


if __name__ == "__main__":
    unittest.main()
