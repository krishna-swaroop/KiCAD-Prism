"""Standalone ERC and DRC of a revision: the report model, the cache, the job and the routes.

``kicad-cli`` is scripted with ``FakeTool`` and the queue with
``InMemoryJobService``, so everything runs without KiCad or a database. One test
runs the real ``kicad-cli`` on a fixture project and is skipped where there is none.
"""

from __future__ import annotations

import asyncio
import json
import shutil
import tempfile
import unittest
from pathlib import Path
from types import SimpleNamespace
from unittest import mock

from app.api import project_design_checks as api
from app.core.errors import BadRequest
from app.services import derived_assets, job_service, kicad_tools
from app.services.design_checks import evidence, report, service
from app.services.mcp import tools as _tools  # noqa: F401 - registers the tools
from app.services.mcp import text_design, tools_review
from app.services.job_runtime import PermanentJobError
from tests.in_memory_jobs import InMemoryJobService
from tests.kicad_tool_fakes import FakeTool

COMMIT = "a" * 40
FIXTURE = Path(__file__).resolve().parent / "fixtures" / "design_variants" / "oracle"
VERSION = "10.0.8"


def _item(description: str, x: float = 1.0, y: float = 2.0) -> dict:
    return {"description": description, "pos": {"x": x, "y": y}, "uuid": "u"}


DRC = {
    "violations": [
        {
            "type": "clearance",
            "severity": "error",
            "description": "Clearance violation",
            "items": [_item("Pad 1 [GND] of U1 on F.Cu", 3.5, 4.5), _item("Track [/SDA] on F.Cu")],
        },
        {
            "type": "silk_overlap",
            "severity": "warning",
            "excluded": True,
            "description": "Silkscreen overlap",
            "items": [_item("Reference field of R2")],
        },
    ],
    "unconnected_items": [
        {"type": "unconnected_items", "severity": "error", "description": "Missing connection", "items": [_item("Pad 2 [VCC] of C3 on F.Cu")]}
    ],
    "schematic_parity": [
        {"type": "missing_footprint", "severity": "warning", "description": "Missing footprint R9 (1k)", "items": []}
    ],
}
ERC = {
    "sheets": [
        {
            "path": "/Power/",
            "violations": [
                {
                    "type": "pin_not_connected",
                    "severity": "error",
                    "description": "Pin not connected",
                    "items": [_item("Symbol R1 Pin 1 [~, Passive, Line]")],
                }
            ],
        }
    ]
}


class ReportTests(unittest.TestCase):
    def test_flatten_reads_every_list(self):
        drc = report.flatten("drc", DRC)
        self.assertEqual([v["id"] for v in drc], ["drc:0", "drc:1", "unconnected:0", "parity:0"])
        first = drc[0]
        self.assertEqual((first["x"], first["y"]), (3.5, 4.5))
        self.assertEqual(first["references"], ["U1"])
        self.assertEqual(first["nets"], ["GND", "/SDA"])
        self.assertEqual(drc[1]["severity"], "exclusion")
        self.assertEqual(drc[3]["references"], ["R9"])
        self.assertIsNone(drc[3]["x"])

        (erc,) = report.flatten("erc", ERC)
        self.assertEqual((erc["sheet"], erc["references"], erc["nets"]), ("/Power/", ["R1"], []))

    def test_summary_counts_by_kind_severity_and_rule(self):
        summary = report.summarize(report.flatten("drc", DRC) + report.flatten("erc", ERC))
        self.assertEqual(summary["total"], 5)
        self.assertEqual(summary["byKind"], {"erc": 1, "drc": 2, "unconnected": 1, "parity": 1})
        self.assertEqual(list(summary["bySeverity"].items()), [("error", 3), ("warning", 1), ("exclusion", 1)])
        self.assertEqual({rule["rule"] for rule in summary["byRule"]}, {"clearance", "silk_overlap", "unconnected_items", "missing_footprint", "pin_not_connected"})

    def test_filters_match_whole_values_case_insensitively(self):
        violations = report.flatten("drc", DRC)
        self.assertEqual([v["id"] for v in report.select(violations, reference="u1")], ["drc:0"])
        self.assertEqual([v["id"] for v in report.select(violations, net="vcc")], ["unconnected:0"])
        self.assertEqual(report.select(violations, reference="U"), [])
        self.assertEqual([v["id"] for v in report.select(violations, kind="parity", severity="warning")], ["parity:0"])
        self.assertEqual([v["id"] for v in report.select(violations, rule="CLEARANCE")], ["drc:0"])


class _Bundle:
    """What ``consumer.bundle_read`` answers, over a directory of members."""

    def __init__(self, root: Path, members: list[str], provenance: str = "") -> None:
        self.root = root
        manifest = {
            "config": {"board": "top.kicad_pcb", "root_schematic": "top.kicad_sch"},
            "members": [{"path": path, "sha256": "1" * 64} for path in members],
            "stages": {"board": {"fill_provenance": provenance}},
        }
        self.opened = SimpleNamespace(archive=SimpleNamespace(manifest=manifest))

    def extract(self, paths):
        return self.root


class _Checks(unittest.TestCase):
    members = ["sources/top.kicad_pcb", "sources/top.kicad_sch"]

    def setUp(self) -> None:
        self.tmp = Path(self.enterContext(tempfile.TemporaryDirectory()))
        bundle = self.tmp / "bundle"
        for name, text in (("sources/top.kicad_pcb", "saved"), ("sources/top.kicad_sch", "sch"), ("refilled/top.kicad_pcb", "refilled")):
            (bundle / name).parent.mkdir(parents=True, exist_ok=True)
            (bundle / name).write_text(text)
        self.bundle = _Bundle(bundle, self.members)
        self.jobs = InMemoryJobService()
        self.project = SimpleNamespace(id="p1", path=str(self.tmp / "repo"))
        self.row = {"id": "p1", "path": self.project.path, "project_file_rel": "", "repo_id": "r1"}
        self.boards: list[str] = []
        self.tool = FakeTool(self._kicad, version=VERSION)
        for patch in (
            mock.patch.object(derived_assets, "derived_root", return_value=self.tmp / "derived"),
            mock.patch.object(job_service, "jobs", self.jobs),
            mock.patch.object(service.workspace, "get_project_by_id", return_value=self.row),
            mock.patch.object(service.design_revision, "resolve", return_value=COMMIT),
            mock.patch.object(service.consumer, "bundle_read", side_effect=lambda *a, **k: self.bundle),
            mock.patch.object(service.kicad_tools, "kicad_cli", return_value=self.tool),
        ):
            self.enterContext(patch)
        self.release = self.enterContext(mock.patch.object(service.evidence, "release_reports", return_value=None))

    def _kicad(self, args, **kwargs):
        out = Path(args[args.index("--output") + 1])
        kind = "erc" if "erc" in args else "drc"
        if kind == "drc":
            self.boards.append(Path(args[-1]).read_text())
        out.write_text(json.dumps({"date": "now", **(ERC if kind == "erc" else DRC)}))
        return SimpleNamespace(returncode=5, stdout="", stderr="")

    def start(self, kinds=None):
        return service.start_checks(self.project, None, kinds, requested_by="v@example.com")

    def work(self, job_id: str) -> None:
        """Run one queued job as a worker would, and mark it completed."""

        row = self.jobs.rows[job_id]
        row["status"] = "running"
        context = SimpleNamespace(
            payload=row["payload"],
            job_id=job_id,
            staging_dir=self.tmp / "staging" / job_id,
            progress=lambda **_: None,
            check_cancelled=lambda: None,
        )
        context.staging_dir.mkdir(parents=True)
        service.run_design_checks_job(context)
        row["status"] = "completed"

    def read(self):
        return service.read_checks(self.project, None)


class ServiceTests(_Checks):
    def test_runs_both_checks_once_then_answers_from_the_cache(self):
        started = self.start()
        self.assertEqual((started["status"], started["cached"], started["kinds"]), ("queued", False, []))
        self.assertEqual(self.start()["jobId"], started["jobId"])
        self.assertEqual(len(self.jobs.rows), 1)

        self.work(started["jobId"])
        stored = self.read()
        self.assertEqual((stored["status"], stored["kinds"], stored["error"]), ("completed", ["erc", "drc"], None))
        self.assertEqual(stored["sources"], {"erc": "job", "drc": "job"})
        self.assertEqual(stored["summary"]["total"], 5)
        self.assertEqual(stored["kicadVersion"], VERSION)

        again = self.start()
        self.assertEqual((again["status"], again["cached"]), ("completed", True))
        self.assertEqual(len(self.jobs.rows), 1)

    def test_drc_reads_the_refilled_board_with_parity(self):
        self.work(self.start(["drc"])["jobId"])
        (call,) = self.tool.calls
        self.assertEqual(self.boards, ["refilled"])
        self.assertIn("--schematic-parity", call["args"])
        self.assertIn("--severity-all", call["args"])
        self.assertEqual((self.tmp / "bundle/sources/top.kicad_pcb").read_text(), "saved")

    def test_a_board_without_a_schematic_has_no_parity_and_no_erc(self):
        self.bundle = _Bundle(self.tmp / "bundle", ["sources/top.kicad_pcb"])
        shutil.rmtree(self.tmp / "bundle/sources")
        (self.tmp / "bundle/sources").mkdir()
        (self.tmp / "bundle/sources/top.kicad_pcb").write_text("saved")
        with self.assertRaises(service.ChecksRequestError):
            self.start(["erc"])
        self.work(self.start()["jobId"])
        self.assertNotIn("--schematic-parity", self.tool.calls[0]["args"])
        self.assertEqual(self.read()["kinds"], ["drc"])

    def test_a_kind_asked_for_while_another_runs_gets_its_own_job(self):
        first = self.start(["erc"])
        second = self.start(["drc"])
        self.assertNotEqual(first["jobId"], second["jobId"])
        self.assertEqual(self.start()["jobId"], first["jobId"])
        self.assertEqual(len(self.jobs.rows), 2)

        self.work(first["jobId"])
        half = self.read()
        self.assertEqual((half["status"], half["kinds"]), ("queued", ["erc"]))
        self.work(second["jobId"])
        self.assertEqual((self.read()["status"], self.read()["kinds"]), ("completed", ["erc", "drc"]))

    def test_the_cache_is_keyed_by_commit_release_and_rules(self):
        base = service.checks_id("p1", COMMIT, VERSION, "none")
        self.assertEqual(len({base, service.checks_id("p2", COMMIT, VERSION, "none"), service.checks_id("p1", "b" * 40, VERSION, "none"), service.checks_id("p1", COMMIT, "9.0.1", "none"), service.checks_id("p1", COMMIT, VERSION, "c" * 64)}), 5)
        self.work(self.start()["jobId"])
        self.bundle = _Bundle(self.tmp / "bundle", [*self.members, "sources/top.kicad_dru"])
        with self.assertRaises(service.ChecksNotRun):
            self.read()

    def test_a_failed_run_is_reported_and_can_be_started_again(self):
        started = self.start()
        self.jobs.rows[started["jobId"]].update(status="failed", error_code="drc-failed")
        stored = self.read()
        self.assertEqual((stored["status"], stored["error"], stored["violations"]), ("failed", "drc-failed", []))
        retry = self.start()
        self.assertNotEqual(retry["jobId"], started["jobId"])
        self.assertIsNone(self.read()["error"])

    def test_a_run_that_writes_no_report_fails(self):
        self.tool._handler = lambda args, **_: SimpleNamespace(returncode=3, stdout="", stderr="no board")
        job_id = self.start()["jobId"]
        with self.assertRaises(PermanentJobError) as raised:
            self.work(job_id)
        self.assertEqual(raised.exception.code, "drc-failed")

    def test_release_evidence_answers_without_a_run(self):
        self.release.return_value = ({"erc": ERC, "drc": DRC}, "build-1")
        started = self.start()
        self.assertEqual((started["status"], started["cached"]), ("completed", True))
        self.assertEqual(started["sources"], {"erc": "release", "drc": "release"})
        self.assertEqual(self.jobs.rows, {})
        self.assertEqual(self.tool.calls, [])
        self.assertEqual(self.read()["buildId"], "build-1")

    def test_reading_finds_release_evidence_without_a_start(self):
        self.release.return_value = ({"erc": ERC, "drc": DRC}, "build-1")
        self.assertEqual(self.read()["summary"]["total"], 5)

    def test_reading_before_any_run_is_not_found(self):
        with self.assertRaises(service.ChecksNotRun):
            self.read()

    def test_unknown_kind_is_refused(self):
        with self.assertRaises(service.ChecksRequestError):
            self.start(["gerber"])


class ReleaseEvidenceTests(unittest.TestCase):
    def _store(self, **build):
        record = {"id": "b1", "status": "succeeded", "dossier_artifact_id": "d", "toolchain": {"kicad_version": "10.0.8-1"}, **build}
        return SimpleNamespace(
            list_candidates=lambda project_id: [{"id": "c1", "commit_sha": COMMIT}],
            list_builds=lambda candidate_id: [record],
            build_members=lambda build_id: [{"path": path} for path in evidence.MEMBERS.values()],
        )

    def _reports(self, store, commit=COMMIT):
        archives = SimpleNamespace(
            released_members=lambda build, members: {member["path"]: b"{}" for member in members}
        )
        with mock.patch.object(evidence, "_store", return_value=store), mock.patch.object(evidence, "_archives", return_value=archives):
            return evidence.release_reports("p1", commit, ["erc", "drc"], VERSION)

    def test_reads_a_succeeded_build_of_the_same_commit_and_release(self):
        self.assertEqual(self._reports(self._store()), ({"erc": {}, "drc": {}}, "b1"))

    def test_other_builds_are_a_miss(self):
        self.assertIsNone(self._reports(self._store(status="failed")))
        self.assertIsNone(self._reports(self._store(toolchain={"kicad_version": "9.0.1"})))
        self.assertIsNone(self._reports(self._store(), commit="b" * 40))

    def test_an_unreadable_store_is_a_miss(self):
        self.assertIsNone(self._reports(SimpleNamespace()))


class RouteAndToolTests(_Checks):
    def setUp(self) -> None:
        super().setUp()
        self.enterContext(mock.patch.object(api, "get_project_for_role_or_404", return_value=self.project))
        self.user = SimpleNamespace(email="v@example.com", role="viewer")

    def _get(self, **query):
        arguments = {name: None for name in ("revision", "kind", "severity", "rule", "reference", "net", "cursor")}
        arguments["limit"] = 50
        arguments.update(query)
        payload = asyncio.run(api.get_design_checks("p1", user=self.user, **arguments))
        api.ChecksOut(**payload)
        return payload

    def _post(self, **body):
        payload = asyncio.run(api.start_design_checks("p1", api.ChecksStartRequest(**body), user=self.user))
        api.ChecksStartOut(**payload)
        return payload

    def test_routes_start_filter_and_page(self):
        self.work(self._post()["jobId"])
        page = self._get(limit=2)
        self.assertEqual((page["matched"], len(page["violations"])), (5, 2))
        rest = self._get(limit=50, cursor=page["nextCursor"])
        self.assertEqual(len(rest["violations"]), 3)
        filtered = self._get(severity="error", reference="C3")
        self.assertEqual([v["id"] for v in filtered["violations"]], ["unconnected:0"])
        self.assertEqual(filtered["summary"]["total"], 5)

    def test_an_unresolvable_revision_is_a_400(self):
        with mock.patch.object(service.design_revision, "resolve", side_effect=ValueError("nope")):
            with self.assertRaises(BadRequest):
                self._post(revision="nope")

    async def _request(self, app, method, path, query, authorization, body):
        if method == "post":
            started = await api.start_design_checks("p1", api.ChecksStartRequest(**body), user=self.user)
            return 200, json.dumps(started).encode()
        record = await api.get_design_checks(
            "p1", revision=None, kind=None, severity=None, rule=None, reference=None, net=None, limit=10, cursor=None, user=self.user
        )
        return 200, json.dumps(record).encode()

    def _execute(self, **arguments):
        return asyncio.run(
            tools_review.execute_run(None, {"project_id": "p1", **arguments}, "Bearer t", self._request)
        )

    def test_run_tool_hands_back_the_job_when_the_run_is_slow_then_the_counts(self):
        with mock.patch.object(tools_review, "POLL_TIMEOUT_SECONDS", 0.0):
            slow = self._execute()
        self.assertFalse(slow["isError"])
        body = slow["structuredContent"]
        self.assertEqual(body["status"], "queued")
        self.assertIn("job_id: ", self._text(body))

        self.work(body["jobId"])
        done = self._execute()["structuredContent"]
        text = self._text(done)
        self.assertIn("total: 5", text)
        self.assertIn("pin_not_connected", text)

    def test_run_tool_answers_a_cached_kind_after_another_kind_failed(self):
        self.work(self.start(["drc"])["jobId"])
        self.start(["erc"])
        with mock.patch.object(service, "_refresh", side_effect=lambda _path, record, _anchor: {**record, "status": "failed", "error": "erc-failed"}):
            result = self._execute(kinds=["drc"])
        self.assertFalse(result.get("isError"))
        self.assertEqual(result["structuredContent"]["status"], "completed")
        self.assertEqual(result["structuredContent"]["kinds"], ["drc"])

    def _text(self, structured: dict) -> str:
        return text_design._checks({"project_id": "p1"}, structured, "run_design_checks").render(8000)

    def test_run_tool_reports_a_failed_run(self):
        async def request(app, method, path, query, authorization, body):
            if method == "post":
                return 200, json.dumps({"status": "queued", "commit": COMMIT}).encode()
            return 200, json.dumps({"status": "failed", "error": "drc-failed"}).encode()

        result = asyncio.run(tools_review.execute_run(None, {"project_id": "p1"}, "Bearer t", request))
        self.assertTrue(result["isError"])
        self.assertIn("drc-failed", json.dumps(result))


@unittest.skipUnless(kicad_tools.kicad_cli().available(), "needs kicad-cli")
class RealKicadTests(unittest.TestCase):
    def test_both_reports_of_a_fixture_project_parse(self):
        tool = kicad_tools.kicad_cli()
        sources = service.Sources("variants_oracle.kicad_pcb", "variants_oracle.kicad_sch", "none")
        with tempfile.TemporaryDirectory() as tmp:
            project = Path(tmp) / "project"
            shutil.copytree(FIXTURE, project)
            violations = []
            for kind in report.RUN_KINDS:
                reports = service._run_kind(tool, kind, project, sources, Path(tmp) / f"{kind}.json")
                violations += report.flatten(kind, reports)
        summary = report.summarize(violations)
        self.assertLessEqual({"erc", "drc", "parity"}, set(summary["byKind"]))
        self.assertTrue(any(v["kind"] == "parity" and v["references"] for v in violations))
        self.assertTrue(any(v["kind"] == "erc" and v["references"] and v["sheet"] for v in violations))


if __name__ == "__main__":
    unittest.main()
