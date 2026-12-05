"""The ``prism`` CLI against canned API answers. Standard library only."""

from __future__ import annotations

import csv
import io
import json
import os
import sys
import unittest
from contextlib import redirect_stderr, redirect_stdout
import tempfile
from pathlib import Path
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from prism import cli  # noqa: E402
from prism import Client  # noqa: E402

BOM = {
    "commit": "abc123",
    "designKey": "design-key",
    "columns": ["Reference", "Qty", "Value"],
    "lines": [
        {
            "key": "value:10k",
            "quantity": 2,
            "references": ["R1", "R2"],
            "fields": {"Value": "10k"},
        }
    ],
}


class FakeTransport:
    def __init__(self, body, status: int = 200):
        self.body = body
        self.status = status
        self.calls = []

    def __call__(self, method, url, headers, body):
        self.calls.append({"method": method, "url": url, "headers": dict(headers), "body": body})
        return self.status, {"content-type": "application/json"}, json.dumps(self.body).encode("utf-8")


class QueueTransport:
    """One canned answer per request, for commands that poll or make several calls."""

    def __init__(self, *bodies):
        self.bodies = list(bodies)
        self.calls = []

    def __call__(self, method, url, headers, body):
        self.calls.append({"method": method, "url": url, "headers": dict(headers), "body": body})
        if not self.bodies:
            raise AssertionError(f"unexpected request: {method} {url}")
        answer = self.bodies.pop(0)
        status, payload = answer if isinstance(answer, tuple) else (200, answer)
        return status, {"content-type": "application/json"}, json.dumps(payload).encode("utf-8")


COMMENT = {
    "id": "c1",
    "status": "open",
    "author": "Ana",
    "content": "R1 is 10k",
    "elementRef": "R1",
    "link": "https://prism.example/project/p1?comment=c1",
}


def run(argv, transport):
    client = Client("https://prism.example", token="t", transport=transport)
    stdout, stderr = io.StringIO(), io.StringIO()
    with patch.object(cli, "Client", lambda: client):
        with redirect_stdout(stdout), redirect_stderr(stderr):
            code = cli.main(argv)
    return code, stdout.getvalue(), stderr.getvalue()


class BomTests(unittest.TestCase):
    def test_bom_csv_writes_the_table(self) -> None:
        code, stdout, _stderr = run(["bom", "p1", "--csv"], FakeTransport(BOM))
        self.assertEqual(code, 0)
        rows = list(csv.reader(io.StringIO(stdout)))
        self.assertEqual(rows[0], ["Reference", "Qty", "Value"])
        self.assertEqual(rows[1], ["R1, R2", "2", "10k"])

    def test_bom_json_is_the_raw_body(self) -> None:
        code, stdout, _stderr = run(["bom", "p1", "--json"], FakeTransport(BOM))
        self.assertEqual(code, 0)
        self.assertEqual(json.loads(stdout), BOM)

    def test_human_table_is_the_default(self) -> None:
        code, stdout, _stderr = run(["bom", "p1"], FakeTransport(BOM))
        self.assertEqual(code, 0)
        self.assertIn("Reference", stdout)
        self.assertIn("R1, R2", stdout)


class CommandTests(unittest.TestCase):
    def test_projects_list(self) -> None:
        body = [{"id": "p1", "name": "board", "path": "/boards/board"}]
        code, stdout, _stderr = run(["projects", "list", "--json"], FakeTransport(body))
        self.assertEqual(code, 0)
        self.assertEqual(json.loads(stdout), body)

    def test_design_search(self) -> None:
        body = {
            "revision": {"commit": "abc", "designKey": "k"},
            "query": "R1",
            "results": [
                {"kind": "component", "reference": "R1", "value": "10k", "matched": "reference"}
            ],
        }
        code, stdout, _stderr = run(
            ["design", "search", "p1", "R1", "--revision", "abc"], FakeTransport(body)
        )
        self.assertEqual(code, 0)
        self.assertIn("R1", stdout)

    def test_job_wait(self) -> None:
        body = {"job_id": "j1", "status": "completed", "kind": "design_bundle"}
        code, stdout, _stderr = run(["job", "j1", "--wait", "--json"], FakeTransport(body))
        self.assertEqual(code, 0)
        self.assertEqual(json.loads(stdout), body)


class CommentCommandTests(unittest.TestCase):
    def test_supply_push_offers_sends_the_file_s_rows(self) -> None:
        import tempfile

        rows = [{"sku": "S1", "mpn": "ABC123", "manufacturer": "Acme", "stock": 4}]
        with tempfile.NamedTemporaryFile("w", suffix=".json", delete=False) as handle:
            json.dump({"offers": rows}, handle)
        self.addCleanup(os.unlink, handle.name)
        transport = FakeTransport({"received": 1, "kept": 1, "recorded": 0, "pushed_at": "2026-10-30T00:00:00Z"})
        code, stdout, _stderr = run(["supply", "push-offers", "c1", handle.name, "--replace"], transport)
        self.assertEqual(code, 0)
        call = transport.calls[0]
        self.assertEqual((call["method"], call["url"]), ("POST", "https://prism.example/api/v1/supply/connectors/c1/offers"))
        self.assertEqual(json.loads(call["body"]), {"offers": rows, "replace": True})
        self.assertIn("Kept", stdout)

    def test_supply_push_levels_reads_a_plain_list(self) -> None:
        import tempfile

        rows = [{"part": "P1", "mpn": "ABC123", "quantity": 3}]
        with tempfile.NamedTemporaryFile("w", suffix=".json", delete=False) as handle:
            json.dump(rows, handle)
        self.addCleanup(os.unlink, handle.name)
        transport = FakeTransport({"records": 1, "matched": 1, "unmatched": 0})
        code, _stdout, _stderr = run(["supply", "push-levels", "s1", handle.name, "--json"], transport)
        self.assertEqual(code, 0)
        self.assertEqual(transport.calls[0]["url"], "https://prism.example/api/v1/supply/inventory-sources/s1/levels")
        self.assertEqual(json.loads(transport.calls[0]["body"]), {"items": rows})

    def test_comment_add_posts_an_anchored_comment(self) -> None:
        transport = FakeTransport(COMMENT)
        code, stdout, _stderr = run(
            ["comment", "add", "p1", "--component", "R1", "replace with 22k"], transport
        )
        self.assertEqual(code, 0)
        call = transport.calls[0]
        self.assertEqual(call["method"], "POST")
        self.assertEqual(call["url"], "https://prism.example/api/v1/projects/p1/comments/anchored")
        self.assertEqual(json.loads(call["body"]), {"content": "replace with 22k", "component": "R1"})
        self.assertIn("c1", stdout)
        self.assertIn(COMMENT["link"], stdout)

    def test_comment_add_sends_optional_fields(self) -> None:
        transport = FakeTransport(COMMENT)
        code, _stdout, _stderr = run(
            [
                "comment",
                "add",
                "p1",
                "--sheet",
                "/",
                "--commit",
                "abc123",
                "--severity",
                "warning",
                "--class",
                "design",
                "note",
            ],
            transport,
        )
        self.assertEqual(code, 0)
        self.assertEqual(
            json.loads(transport.calls[0]["body"]),
            {
                "content": "note",
                "sheet": "/",
                "commit": "abc123",
                "severity": "warning",
                "commentClass": "design",
            },
        )

    def test_comment_add_requires_exactly_one_anchor(self) -> None:
        with redirect_stderr(io.StringIO()):
            with self.assertRaises(SystemExit) as both:
                cli.main(
                    ["comment", "add", "p1", "--component", "R1", "--net", "VCC", "text"]
                )
            with self.assertRaises(SystemExit) as neither:
                cli.main(["comment", "add", "p1", "text"])
        self.assertEqual(both.exception.code, 2)
        self.assertEqual(neither.exception.code, 2)

    def test_comment_add_reads_stdin(self) -> None:
        transport = FakeTransport(COMMENT)
        with patch("sys.stdin", io.StringIO("first line\nsecond line")):
            code, _stdout, _stderr = run(
                ["comment", "add", "p1", "--net", "VCC", "-"], transport
            )
        self.assertEqual(code, 0)
        self.assertEqual(json.loads(transport.calls[0]["body"])["content"], "first line\nsecond line")

    def test_comment_reply_posts_to_the_thread(self) -> None:
        body = {"comment": {"id": "c1"}, "reply": {"id": "r1"}}
        transport = FakeTransport(body)
        code, stdout, _stderr = run(["comment", "reply", "p1", "c1", "agreed"], transport)
        self.assertEqual(code, 0)
        call = transport.calls[0]
        self.assertEqual(call["method"], "POST")
        self.assertEqual(call["url"], "https://prism.example/api/v1/projects/p1/comments/c1/replies")
        self.assertEqual(json.loads(call["body"]), {"content": "agreed"})
        self.assertIn("r1", stdout)

    def test_comment_list_prints_one_row_per_thread(self) -> None:
        body = {
            "meta": {"version": "1", "generator": "test"},
            "comments": [
                COMMENT,
                {
                    "id": "c2",
                    "status": "resolved",
                    "author": "Ben",
                    "content": "long first line that keeps going\nsecond line",
                    "elementRef": "C4",
                },
            ],
            "cursor": 2,
        }
        transport = FakeTransport(body)
        code, stdout, _stderr = run(["comment", "list", "p1"], transport)
        self.assertEqual(code, 0)
        self.assertEqual(
            transport.calls[0]["url"], "https://prism.example/api/v1/projects/p1/comments"
        )
        self.assertEqual(transport.calls[0]["method"], "GET")
        self.assertIsNone(transport.calls[0]["body"])
        self.assertIn("c1", stdout)
        self.assertIn("open", stdout)
        self.assertIn("Ana", stdout)
        self.assertIn("R1", stdout)
        self.assertNotIn("second line", stdout)

    def test_comment_list_json_is_the_raw_body(self) -> None:
        body = {"meta": {"version": "1", "generator": "test"}, "comments": [COMMENT], "cursor": 1}
        code, stdout, _stderr = run(["comment", "list", "p1", "--json"], FakeTransport(body))
        self.assertEqual(code, 0)
        self.assertEqual(json.loads(stdout), body)


class SyncCommandTests(unittest.TestCase):
    def test_sync_wait_polls_the_job_to_completion(self) -> None:
        transport = QueueTransport(
            {"job_id": "j1", "status": "queued", "message": "queued"},
            {"job_id": "j1", "status": "running"},
            {"job_id": "j1", "status": "completed", "kind": "project_sync"},
        )
        code, stdout, _stderr = run(["sync", "p1", "--wait", "--json"], transport)
        self.assertEqual(code, 0)
        self.assertEqual(json.loads(stdout)["status"], "completed")
        self.assertEqual(transport.calls[0]["method"], "POST")
        self.assertEqual(transport.calls[0]["url"], "https://prism.example/api/v1/projects/p1/sync")
        self.assertEqual(
            transport.calls[1]["url"], "https://prism.example/api/v1/jobs/j1"
        )
        self.assertEqual(len(transport.calls), 3)

    def test_sync_wait_fails_when_the_job_fails(self) -> None:
        transport = QueueTransport(
            {"job_id": "j1", "status": "queued"},
            {"job_id": "j1", "status": "failed", "error_code": "sync-failed", "error_message": "no remote"},
        )
        code, _stdout, stderr = run(["sync", "p1", "--wait"], transport)
        self.assertEqual(code, 1)
        self.assertIn("sync-failed: no remote", stderr)

    def test_sync_without_wait_reports_the_queued_job(self) -> None:
        transport = FakeTransport({"job_id": "j1", "status": "queued", "message": "queued"})
        code, stdout, _stderr = run(["sync", "p1"], transport)
        self.assertEqual(code, 0)
        self.assertIn("j1", stdout)
        self.assertEqual(len(transport.calls), 1)


class ReleaseCommandTests(unittest.TestCase):
    def test_release_build_wait_posts_the_candidate_body(self) -> None:
        transport = QueueTransport(
            {"job": {"job_id": "j2", "status": "queued"}},
            {"job_id": "j2", "status": "completed", "kind": "release_build"},
        )
        code, stdout, _stderr = run(
            [
                "release",
                "build",
                "p1",
                "--commit",
                "a" * 40,
                "--config",
                "production",
                "--variant",
                "lite",
                "--wait",
                "--json",
            ],
            transport,
        )
        self.assertEqual(code, 0)
        self.assertEqual(json.loads(stdout)["status"], "completed")
        self.assertEqual(
            transport.calls[0]["url"],
            "https://prism.example/api/v1/projects/p1/release-studio/candidates",
        )
        self.assertEqual(
            json.loads(transport.calls[0]["body"]),
            {"commit_sha": "a" * 40, "config_key": "production", "variant": "lite"},
        )

    def test_release_build_wait_fails_when_the_job_fails(self) -> None:
        transport = QueueTransport(
            {"job": {"job_id": "j2", "status": "queued"}},
            {"job_id": "j2", "status": "cancelled"},
        )
        code, _stdout, _stderr = run(
            ["release", "build", "p1", "--commit", "b" * 40, "--wait"], transport
        )
        self.assertEqual(code, 1)


class CompareCommandTests(unittest.TestCase):
    SCH_REVIEW = {
        "jobId": "j3",
        "domain": "sch",
        "groups": [
            {
                "id": "g1",
                "kind": "component.changed",
                "title": "R1 changed",
                "summary": "10k -> 22k",
                "impact": "electrical",
                "section": "components",
                "changeIds": ["c1"],
                "references": ["R1"],
            }
        ],
    }

    def test_compare_wait_prints_the_review_groups(self) -> None:
        transport = QueueTransport(
            {"job_id": "j3"},
            {"job_id": "j3", "status": "completed"},
            self.SCH_REVIEW,
            {"jobId": "j3", "domain": "pcb", "groups": []},
        )
        code, stdout, _stderr = run(
            ["compare", "p1", "base-sha", "head-sha", "--wait", "--json"], transport
        )
        self.assertEqual(code, 0)
        data = json.loads(stdout)
        self.assertEqual(data["jobId"], "j3")
        self.assertEqual(data["reviews"]["schematic"]["groups"][0]["title"], "R1 changed")
        self.assertEqual(data["reviews"]["pcb"]["groups"], [])
        self.assertEqual(
            transport.calls[0]["url"],
            "https://prism.example/api/v1/projects/p1/design-compare",
        )
        self.assertEqual(
            json.loads(transport.calls[0]["body"]), {"base": "base-sha", "head": "head-sha"}
        )
        self.assertEqual(transport.calls[1]["url"], "https://prism.example/api/v1/jobs/j3")
        self.assertIn("domain=sch", transport.calls[2]["url"])
        self.assertIn("domain=pcb", transport.calls[3]["url"])

    def test_compare_wait_after_a_failed_job_exits_nonzero(self) -> None:
        transport = QueueTransport(
            {"job_id": "j3"},
            {"job_id": "j3", "status": "failed", "error_code": "compare-failed", "error_message": "bad revisions"},
        )
        code, _stdout, stderr = run(["compare", "p1", "b", "h", "--wait"], transport)
        self.assertEqual(code, 1)
        self.assertIn("compare-failed: bad revisions", stderr)

    def test_compare_without_wait_reports_the_job(self) -> None:
        transport = FakeTransport({"job_id": "j3"})
        code, stdout, _stderr = run(["compare", "p1", "b", "h"], transport)
        self.assertEqual(code, 0)
        self.assertIn("j3", stdout)
        self.assertEqual(len(transport.calls), 1)


class ExitCodeTests(unittest.TestCase):
    def test_prism_error_exits_one_with_code_and_detail(self) -> None:
        transport = FakeTransport({"detail": "no such project", "code": "project-not-found"}, status=404)
        code, stdout, stderr = run(["project", "missing"], transport)
        self.assertEqual(code, 1)
        self.assertEqual(stdout, "")
        self.assertEqual(stderr.strip(), "project-not-found: no such project")

    def test_missing_base_url_exits_two_without_a_traceback(self) -> None:
        stderr = io.StringIO()
        with patch.dict(os.environ, {}, clear=True):
            with redirect_stderr(stderr):
                code = cli.main(["projects", "list"])
        self.assertEqual(code, 2)
        self.assertIn("PRISM_URL", stderr.getvalue())


PAIR_PAGE = {
    "items": [
        {"componentId": "socket", "name": "Socket", "mpn": "S-1", "manufacturer": "M", "createdBy": "a",
         "createdAt": "t", "matedGapMm": -0.5, "matedGapTolMm": 0.1, "keyRelation": "aligned",
         "pinMap": {"1": "2"}},
    ]
}


class CatalogPairTests(unittest.TestCase):
    def test_pair_sends_only_the_fields_given_and_nulls_for_cleared_ones(self) -> None:
        transport = FakeTransport(PAIR_PAGE)
        code, stdout, _stderr = run(
            ["catalog", "pair", "plug", "socket", "--gap", "-0.5", "--key-relation", "aligned",
             "--pin-map", '{"1": "2"}', "--clear", "tolerance"],
            transport,
        )
        self.assertEqual(code, 0)
        (call,) = transport.calls
        self.assertEqual(call["method"], "PATCH")
        self.assertTrue(call["url"].endswith("/api/v1/catalog/components/plug/mates-with/socket"))
        self.assertEqual(
            json.loads(call["body"]),
            {"matedGapMm": -0.5, "keyRelation": "aligned", "pinMap": {"1": "2"}, "matedGapTolMm": None},
        )
        self.assertIn("socket", stdout)
        self.assertIn("1 pins", stdout)

    def test_mates_lists_pair_data(self) -> None:
        code, stdout, _stderr = run(["catalog", "mates", "plug", "--json"], FakeTransport(PAIR_PAGE))
        self.assertEqual(code, 0)
        self.assertEqual(json.loads(stdout), PAIR_PAGE)

    def test_a_pin_map_that_is_not_an_object_is_refused(self) -> None:
        code, _stdout, stderr = run(["catalog", "pair", "a", "b", "--pin-map", "[1, 2]"], FakeTransport({}))
        self.assertEqual(code, 2)
        self.assertIn("JSON object", stderr)


FOOTPRINT_PAGE = {
    "items": [
        {"footprint": "Conn:M83_A", "origin": "0 1.5 0", "normal": "+Z", "key": "+X", "updatedBy": "a",
         "updatedAt": "t"},
    ]
}


class CatalogFootprintDatumTests(unittest.TestCase):
    def test_footprint_datum_sets_one_footprint(self) -> None:
        transport = FakeTransport(FOOTPRINT_PAGE)
        code, stdout, _stderr = run(
            ["catalog", "footprint-datum", "plug", "Conn:M83_A", "--origin", "0 1.5 0", "--normal", "+Z",
             "--key", "+X"],
            transport,
        )
        self.assertEqual(code, 0)
        (call,) = transport.calls
        self.assertEqual(call["method"], "PATCH")
        self.assertTrue(call["url"].endswith("/api/v1/catalog/components/plug/footprint-datums"))
        self.assertEqual(json.loads(call["body"]),
                         {"datums": {"Conn:M83_A": {"origin": "0 1.5 0", "normal": "+Z", "key": "+X"}}})
        self.assertIn("Conn:M83_A", stdout)

    def test_remove_sends_null(self) -> None:
        transport = FakeTransport({"items": []})
        code, _stdout, _stderr = run(["catalog", "footprint-datum", "plug", "M83_A", "--remove"], transport)
        self.assertEqual(code, 0)
        self.assertEqual(json.loads(transport.calls[0]["body"]), {"datums": {"M83_A": None}})

    def test_a_partial_datum_is_refused_before_any_request(self) -> None:
        transport = FakeTransport({})
        code, _stdout, stderr = run(["catalog", "footprint-datum", "plug", "M83_A", "--origin", "0 0 0"], transport)
        self.assertEqual(code, 2)
        self.assertIn("--normal", stderr)
        self.assertEqual(transport.calls, [])

    def test_footprint_datums_lists_them(self) -> None:
        code, stdout, _stderr = run(["catalog", "footprint-datums", "plug", "--json"], FakeTransport(FOOTPRINT_PAGE))
        self.assertEqual(code, 0)
        self.assertEqual(json.loads(stdout), FOOTPRINT_PAGE)


DEVICE = {
    "componentId": "fpa", "revisionId": "r1", "isDevice": True, "errorCount": 0, "warningCount": 1,
    "parsedAt": "t",
    "interface": {"connectors": [{"name": "P1", "part": "DF40-80", "matingParts": ["DF40-80R"],
                                  "pins": [{"number": "P1-1"}, {"number": "P1-2"}]}]},
    "findings": [{"code": "device.part-unresolved", "severity": "warning", "connector": "P1",
                  "message": "DF40-80 is not in the catalog"}],
}


class CatalogDeviceTests(unittest.TestCase):
    def test_device_lists_connectors_and_findings(self) -> None:
        transport = FakeTransport(DEVICE)
        code, stdout, _stderr = run(["catalog", "device", "fpa", "--revision", "r1"], transport)
        self.assertEqual(code, 0)
        (call,) = transport.calls
        self.assertIn("/api/v1/catalog/components/fpa/device-interface?revision_id=r1", call["url"])
        self.assertIn("DF40-80R", stdout)
        self.assertIn("device.part-unresolved", stdout)

    def test_devices_searches_released_devices(self) -> None:
        page = {"items": [{"componentId": "fpa", "revisionId": "r1", "name": "FPA", "mpn": "FPA-1",
                           "manufacturer": "M", "connectors": ["P1", "P2"]}]}
        transport = FakeTransport(page)
        code, stdout, _stderr = run(["catalog", "devices", "FPA", "--limit", "5"], transport)
        self.assertEqual(code, 0)
        self.assertIn("q=FPA", transport.calls[0]["url"])
        self.assertIn("P1, P2", stdout)


SYSTEM = {"etag": '"system:sys_1:3"', "id": "sys_1", "name": "Openswitch", "folderId": None, "revision": 3,
          "createdBy": "a", "createdAt": "t", "updatedBy": "a", "updatedAt": "t",
          "document": {"occurrences": [{"id": "obc1"}], "connections": [], "subports": [], "exports": []}}


class SystemsTests(unittest.TestCase):
    def test_apply_reads_the_current_etag_then_sends_the_plan_guarded(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            plan = Path(tmp) / "plan.json"
            plan.write_text(json.dumps({"ops": [{"op": "rename-occurrence", "id": "obc1", "name": "OBC"}]}))
            transport = QueueTransport(SYSTEM, {**SYSTEM, "revision": 3, "dryRun": True, "changed": True})
            code, stdout, _stderr = run(["systems", "apply", "sys_1", str(plan), "--dry-run"], transport)
        self.assertEqual(code, 0)
        read, write = transport.calls
        self.assertEqual((read["method"], write["method"]), ("GET", "POST"))
        self.assertTrue(write["url"].endswith("/api/v1/systems/sys_1/ops"))
        self.assertEqual(write["headers"]["If-Match"], '"system:sys_1:3"')
        self.assertEqual(json.loads(write["body"])["dryRun"], True)
        self.assertIn("dry run, nothing stored", stdout)

    def test_a_named_revision_is_sent_without_reading(self) -> None:
        transport = FakeTransport(None, status=204)
        code, _stdout, _stderr = run(["systems", "delete", "sys_1", "--revision", "2"], transport)
        self.assertEqual(code, 0)
        (call,) = transport.calls
        self.assertEqual((call["method"], call["headers"]["If-Match"]), ("DELETE", '"system:sys_1:2"'))

    def test_view_sends_its_filters_and_prints_the_pin_table(self) -> None:
        view = {"systemId": "sys_1", "revision": 3, "etag": "e", "status": "ready", "counts": {"error": 1},
                "occurrences": [], "nets": [], "exports": [],
                "connections": [{"id": "m1", "kind": "b2b", "a": {"occ": "obc", "conn": "J1"},
                                 "b": {"occ": "som", "conn": "J202"}, "status": "mapped", "basis": "geometry",
                                 "pins": [{"a": {"number": "1", "net": "/VBUS"}, "b": {"number": "1", "net": "/VIN"},
                                           "net": "net:obc#/VBUS"}]}],
                "findings": [{"severity": "warning", "message": "m1 J1-1 ↔ J202-1: /VBUS meets /VIN",
                              "accepted": None}]}
        transport = FakeTransport(view)
        code, stdout, _stderr = run(["systems", "view", "sys_1", "--mate", "m1", "--findings", "warning"], transport)
        self.assertEqual(code, 0)
        self.assertIn("/api/v1/systems/sys_1/view?connection=m1&severity=warning", transport.calls[0]["url"])
        self.assertIn("net:obc#/VBUS", stdout)
        self.assertIn("/VBUS meets /VIN", stdout)

    def test_changes_and_accept_change_use_the_reviewed_candidate(self) -> None:
        review = {"systemId": "sys_1", "revision": 3, "etag": '"system:sys_1:3"', "changes": [{
            "occurrence": "obc", "from": {"commit": "abc1234"}, "to": {"commit": "def5678"},
            "interface": {"connectorsAdded": [], "connectorsRemoved": ["J9"], "connectorsChanged": []},
            "delta": {"findings": {"raised": [{}], "cleared": []}}, "connections": ["m1"],
            "accept": {"op": "accept-change", "id": "obc", "to": "def5678"}}]}
        code, stdout, _stderr = run(["systems", "changes", "sys_1"], FakeTransport(review))
        self.assertEqual(code, 0)
        self.assertIn("def5678", stdout)
        self.assertIn("-1", stdout)
        transport = QueueTransport(review, SYSTEM, {**SYSTEM, "revision": 4, "dryRun": False, "changed": True})
        code, stdout, _stderr = run(["systems", "accept-change", "sys_1", "obc"], transport)
        self.assertEqual(code, 0)
        post = transport.calls[-1]
        self.assertEqual(json.loads(post["body"])["ops"], [{"op": "accept-change", "id": "obc", "to": "def5678"}])
        self.assertEqual(post["headers"]["If-Match"], '"system:sys_1:3"')
        self.assertIn("revision 4", stdout)
        code, _stdout, stderr = run(["systems", "accept-change", "sys_1", "eps"], FakeTransport(review))
        self.assertEqual(code, 1)
        self.assertIn("no change", stderr)

    def test_subports_lists_and_accepts_a_suggestion(self) -> None:
        suggestion = {"key": "sps:obc/J5/net-CAN", "occ": "obc", "conn": "J5", "name": "CAN", "basis": "net-family",
                      "pins": ["3", "4"], "nets": ["/CAN_H", "/CAN_L"],
                      "accept": {"op": "accept-subport-suggestion", "key": "sps:obc/J5/net-CAN", "occ": "obc",
                                 "conn": "J5", "name": "CAN", "pins": ["3", "4"]}}
        view = {"subportSuggestions": [suggestion], "exports": [
            {"id": "x1", "name": "CAN-A", "end": {"occ": "obc", "conn": "J5", "subport": "sp1"}, "pins": [{}, {}]}]}
        stored = {**SYSTEM, "document": {"subports": [
            {"id": "sp0", "occ": "obc", "conn": "J1", "name": "PWR", "pins": ["1", "2"]}]}}
        code, stdout, _stderr = run(["systems", "subports", "sys_1"], QueueTransport(stored, view))
        self.assertEqual(code, 0)
        self.assertIn("PWR", stdout)
        self.assertIn("sps:obc/J5/net-CAN", stdout)
        transport = QueueTransport(stored, view, SYSTEM, {**SYSTEM, "revision": 4, "dryRun": False, "changed": True})
        code, stdout, _stderr = run(["systems", "subports", "sys_1", "--accept", "sps:obc/J5/net-CAN", "--id", "sp1"],
                                    transport)
        self.assertEqual(code, 0)
        self.assertEqual(json.loads(transport.calls[-1]["body"])["ops"], [{**suggestion["accept"], "id": "sp1"}])
        self.assertIn("revision 4", stdout)
        code, _stdout, stderr = run(["systems", "subports", "sys_1", "--accept", "sps:obc/J5/net-CAN"],
                                    QueueTransport())
        self.assertEqual(code, 2)
        code, stdout, _stderr = run(["systems", "exports", "sys_1"], FakeTransport(view))
        self.assertIn("obc/J5/sp1", stdout)

    def test_suggestions_lists_and_accept_suggestions_sends_the_op(self) -> None:
        view = {"suggestions": [{"key": "sug:a/J1~b/J2", "a": {"occ": "a", "conn": "J1"}, "b": {"occ": "b", "conn": "J2"},
                                 "basis": "catalog-pair", "group": 1, "ambiguous": True, "complete": False}]}
        code, stdout, _stderr = run(["systems", "suggestions", "sys_1"], FakeTransport(view))
        self.assertEqual(code, 0)
        self.assertIn("sug:a/J1~b/J2", stdout)
        self.assertIn("1 ambiguous", stdout)
        transport = QueueTransport(SYSTEM, {**SYSTEM, "revision": 4, "dryRun": False, "changed": True})
        code, stdout, _stderr = run(["systems", "accept-suggestions", "sys_1", "sug:a/J1~b/J2", "--ids", "can"],
                                    transport)
        self.assertEqual(code, 0)
        self.assertEqual(json.loads(transport.calls[-1]["body"])["ops"],
                         [{"op": "accept-suggestions", "keys": ["sug:a/J1~b/J2"], "ids": ["can"]}])
        self.assertIn("revision 4", stdout)
        transport = QueueTransport(SYSTEM, {**SYSTEM, "revision": 5, "dryRun": True, "changed": True})
        run(["systems", "accept-suggestions", "sys_1", "--all", "--dry-run"], transport)
        body = json.loads(transport.calls[-1]["body"])
        self.assertEqual((body["ops"], body["dryRun"]), ([{"op": "accept-suggestions", "all": True}], True))
        code, _stdout, _stderr = run(["systems", "accept-suggestions", "sys_1"], QueueTransport())
        self.assertEqual(code, 2)

    def test_map_sends_set_mapping(self) -> None:
        transport = QueueTransport(SYSTEM, {**SYSTEM, "revision": 4, "dryRun": False, "changed": True})
        code, stdout, _stderr = run(["systems", "map", "sys_1", "m1", "--by-number"], transport)
        self.assertEqual(code, 0)
        post = transport.calls[-1]
        self.assertEqual(json.loads(post["body"])["ops"], [{"op": "set-mapping", "id": "m1", "mapping": "by-number"}])
        self.assertIn("revision 4", stdout)
        transport = QueueTransport(SYSTEM, {**SYSTEM, "revision": 1, "dryRun": True, "changed": True})
        run(["systems", "map", "sys_1", "m1", "--pin-map", '{"1": "2"}', "--dry-run"], transport)
        body = json.loads(transport.calls[-1]["body"])
        self.assertEqual((body["ops"][0]["mapping"], body["dryRun"]), ({"1": "2"}, True))
        transport = QueueTransport(SYSTEM, {**SYSTEM, "revision": 5, "dryRun": False, "changed": True})
        run(["systems", "map", "sys_1", "m1", "--clear"], transport)
        self.assertIsNone(json.loads(transport.calls[-1]["body"])["ops"][0]["mapping"])

    def test_release_and_releases(self) -> None:
        made = {"systemId": "sys_1", "number": 2, "label": "qual", "revision": 3, "contains": [], "exports": ["USB"],
                "counts": {}, "releasedBy": "a", "releasedAt": "2026-12-03T00:00:00+00:00"}
        transport = QueueTransport(made)
        code, stdout, _stderr = run(["systems", "release", "sys_1", "--label", "qual", "--revision", "3"], transport)
        self.assertEqual(code, 0)
        post = transport.calls[-1]
        self.assertTrue(post["url"].endswith("/systems/sys_1/releases"))
        self.assertEqual(json.loads(post["body"]), {"label": "qual"})
        self.assertEqual(post["headers"]["If-Match"], '"system:sys_1:3"')
        self.assertIn("release 2", stdout)
        code, stdout, _stderr = run(["systems", "releases", "sys_1"], FakeTransport({"items": [made]}))
        self.assertEqual(code, 0)
        self.assertIn("qual", stdout)

    def test_icd_waits_and_writes_the_artifact(self) -> None:
        import tempfile

        answers = [{"job_id": "j9", "status": "queued"}, {"job_id": "j9", "status": "completed"}]
        calls = []

        def transport(method, url, headers, body):
            calls.append({"method": method, "url": url, "headers": dict(headers), "body": body})
            if url.endswith("/artifact"):
                return 200, {"content-type": "text/csv"}, b"section,table\n"
            return 200, {"content-type": "application/json"}, json.dumps(answers.pop(0)).encode("utf-8")

        with tempfile.TemporaryDirectory() as directory:
            out = Path(directory) / "icd.csv"
            code, stdout, _stderr = run(["systems", "icd", "sys_1", "--release", "2", "--format", "csv",
                                         "--out", str(out)], transport)
            self.assertEqual(code, 0)
            self.assertEqual(out.read_bytes(), b"section,table\n")
        self.assertEqual(json.loads(calls[0]["body"]), {"format": "csv", "release": 2})
        self.assertNotIn("If-Match", calls[0]["headers"])
        self.assertIn("wrote", stdout)

    def test_harness_wirelist_prints_a_table_or_csv(self) -> None:
        calls = []

        def transport(method, url, headers, body):
            calls.append(url)
            if "format=csv" in url:
                return 200, {"content-type": "text/csv"}, b"wire,signal\nw1,CAN_H\n"
            items = [{"wire": "w1", "signal": "CAN_H", "from_occurrence": "OBC", "route": ["b1", "b2"],
                      "length_mm": None}]
            return 200, {"content-type": "application/json"}, json.dumps(
                {"harness": "h1", "name": "H", "items": items}).encode("utf-8")

        code, stdout, _stderr = run(["systems", "wirelist", "sys_1", "h1", "--release", "2"], transport)
        self.assertEqual(code, 0)
        self.assertIn("CAN_H", stdout)
        self.assertIn("/api/v1/systems/sys_1/harnesses/h1/wirelist?release=2", calls[0])
        code, stdout, _stderr = run(["systems", "bom", "sys_1", "h1", "--csv"], transport)
        self.assertEqual((code, stdout), (0, "wire,signal\nw1,CAN_H\n"))
        self.assertIn("/bom?format=csv", calls[1])

    def test_harness_nx_writes_the_zip_or_prints_the_json(self) -> None:
        calls = []
        packed = b"PK\x03\x04\xff\xfe zip"

        def transport(method, url, headers, body):
            calls.append(url)
            if "format=zip" in url:
                return 200, {"content-type": "application/zip"}, packed
            return 200, {"content-type": "application/json"}, json.dumps(
                {"format": "prism-harness-exchange", "harness": "h1", "connectors": []}).encode("utf-8")

        with tempfile.TemporaryDirectory() as directory:
            out = Path(directory) / "h1.zip"
            code, stdout, _stderr = run(["systems", "nx", "sys_1", "h1", "--release", "2", "--out", str(out)],
                                        transport)
            self.assertEqual((code, out.read_bytes()), (0, packed))
        self.assertIn("/api/v1/systems/sys_1/harnesses/h1/nx?release=2&format=zip", calls[0])
        self.assertIn("wrote", stdout)
        code, stdout, _stderr = run(["systems", "nx", "sys_1", "h1", "--json"], transport)
        self.assertEqual((code, json.loads(stdout)["format"]), (0, "prism-harness-exchange"))

    def test_harness_drawing_queues_at_the_revision_read(self) -> None:
        calls = []

        def transport(method, url, headers, body):
            calls.append({"url": url, "headers": dict(headers), "body": body})
            return 200, {"content-type": "application/json"}, json.dumps({"job_id": "j3", "status": "queued"}).encode()

        code, stdout, _stderr = run(["systems", "drawing", "sys_1", "h1", "--revision", "4"], transport)
        self.assertEqual(code, 0)
        self.assertIn("queued drawing job j3", stdout)
        self.assertTrue(calls[0]["url"].endswith("/api/v1/systems/sys_1/harnesses/h1/drawing"))
        self.assertEqual(calls[0]["headers"]["If-Match"], '"system:sys_1:4"')

    def test_trace_lists_the_joined_pins(self) -> None:
        trace = {"systemId": "sys_1", "revision": 3, "pin": "obc/J1/1", "net": {"id": "n", "name": "VBUS",
                                                                                "label": "VBUS"},
                 "members": [{"occ": "som", "occurrence": "SoM", "conn": "J202", "number": "1", "name": "VIN",
                              "net": "/VIN"}]}
        transport = FakeTransport(trace)
        code, stdout, _stderr = run(["systems", "trace", "sys_1", "obc/J1/1"], transport)
        self.assertEqual(code, 0)
        self.assertIn("trace?pin=obc%2FJ1%2F1", transport.calls[0]["url"])
        self.assertIn("J202", stdout)

    def test_scene_lists_each_body_and_its_position(self) -> None:
        moved = [1.0, 0, 0, 0, 0, 1.0, 0, 0, 0, 0, 1.0, 0, 12.5, -3.0, 5.0, 1.0]
        scene = {"systemId": "sys_1", "revision": 7, "status": "ready", "root": "carrier",
                 "models": {"board:p1@c1": {"url": "/api/v1/x.glb", "toBody": [0.0] * 16}},
                 "bodies": [{"id": "som", "path": ["som"], "name": "SoM", "kind": "board", "source": "mate",
                             "model": "board:p1@c1", "matrix": moved}]}
        transport = FakeTransport(scene)
        code, stdout, _stderr = run(["systems", "scene", "sys_1", "--revision", "7"], transport)
        self.assertEqual(code, 0)
        self.assertIn("/api/v1/systems/sys_1/scene?revision=7", transport.calls[0]["url"])
        self.assertIn("board:p1@c1", stdout)
        self.assertIn("12.500", stdout)
        self.assertIn("-3.000", stdout)

    def test_list_and_show(self) -> None:
        code, stdout, _stderr = run(["systems", "list"], FakeTransport({"items": [SYSTEM]}))
        self.assertEqual(code, 0)
        self.assertIn("Openswitch", stdout)
        code, stdout, _stderr = run(["systems", "show", "sys_1"], FakeTransport(SYSTEM))
        self.assertIn("OCCURRENCES", stdout)

    def test_a_plan_that_is_not_a_list_of_ops_is_refused(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            plan = Path(tmp) / "plan.json"
            plan.write_text('{"ops": []}')
            code, _stdout, stderr = run(["systems", "apply", "sys_1", str(plan)], FakeTransport(SYSTEM))
        self.assertEqual(code, 2)
        self.assertIn("list of ops", stderr)


if __name__ == "__main__":
    unittest.main()
