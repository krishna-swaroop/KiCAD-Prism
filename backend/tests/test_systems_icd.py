"""A system's ICD (P1-08, design note §9): its tables, PDF and CSV, the ``system_icd`` job and its route.

The ICD lays out a view the engine derived or a release froze; these tests
feed views directly. The PDF draws through Release Studio's sheets against the
``prism-kicad`` reference stub.
"""

from __future__ import annotations

import contextlib
import csv
import io
import re
import sys
import unittest
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.core import errors  # noqa: E402
from app.services import event_log  # noqa: E402
from app.services.job_runtime import PermanentJobError, RetryableJobError  # noqa: E402
from app.services.workspace_schema_migrations import WORKSPACE_LEDGER  # noqa: E402
from app.systems import engine as system_engine, icd, icd_job, store as system_store  # noqa: E402
from support.postgres import requires_scratch_postgres, scratch_schema  # noqa: E402
from support.system_engine import FakeEngine  # noqa: E402
from tests.release_studio_support import documents_stub  # noqa: E402

try:
    from fastapi import FastAPI
    from fastapi.testclient import TestClient

    HAS_TEST_CLIENT = True
except RuntimeError:  # pragma: no cover - httpx missing
    HAS_TEST_CLIENT = False

ACTOR = "designer@example.com"
NOW = "2026-12-03T00:00:00+00:00"


def pin(number: str, net: str | None = None, name: str | None = None) -> dict:
    return {"number": number, "name": name or number, "type": "passive", "net": net}


def view(rows: int = 2) -> dict:
    return {
        "status": "ready",
        "occurrences": [{"id": "obc", "name": "OBC"}, {"id": "som", "name": "SoM"}],
        "connections": [{
            "id": "m1", "kind": "b2b", "a": {"occ": "obc", "conn": "J202"}, "b": {"occ": "som", "conn": "J1"},
            "status": "partial", "basis": "pin-map",
            "pins": [{"a": pin(str(i), f"/VBAT_{i}"), "b": pin(str(i), f"/VIN_{i}"), "net": f"net:{i}"}
                     for i in range(1, rows + 1)],
            "unpaired": [{"side": "b", "pin": pin("99", "GND", "SHIELD")}],
        }],
        "nets": [],
        "exports": [{"id": "e1", "name": "UART", "end": {"occ": "obc", "conn": "J5", "subport": "uart0"},
                     "pins": [pin("1", "/TX"), pin("2", "/RX")], "connector": None}],
        "findings": [{"key": "mate.unmapped-pins:m1", "code": "mate.unmapped-pins", "severity": "warning",
                      "message": "m1: 1 pins have no partner", "items": ["m1"], "action": None,
                      "accepted": {"note": "shield goes to chassis", "by": "ana@example.com",
                                   "at": "2026-12-02T09:00:00Z"}}],
        "counts": {"error": 0, "warning": 1, "info": 0, "accepted": 1},
    }


def document(v: dict | None = None) -> icd.Icd:
    return icd.Icd(system_id="sys_1", name="Openswitch", edition="Release 2 · qualification", date="2026-12-03",
                   sources=[{"id": "obc", "kind": "board", "source": {"projectId": "p1", "commit": "a" * 40}},
                            {"id": "som", "kind": "device", "source": {"componentId": "c1", "revisionId": "r3"}}],
                   view=v or view())


class IcdLayoutTests(unittest.TestCase):
    def test_tables_follow_the_design_order(self) -> None:
        tables = icd.tables(document())
        self.assertEqual([t.title for t in tables], [
            "SOURCES", "MATE m1 · OBC J202 ↔ SoM J1 · partial", "EXPORT UART · OBC J5 / uart0", "FINDINGS"])
        self.assertEqual(tables[0].rows[0], ("OBC (obc)", "board", f"p1 @ {'a' * 40}"))
        self.assertEqual(tables[1].rows[0], ("1", "/VBAT_1", "passive", "1", "/VIN_1", "passive", "mapped"))
        self.assertEqual(tables[1].rows[-1], ("", "", "", "99", "GND", "passive", "unpaired"))
        self.assertEqual(tables[3].rows[0][3], "shield goes to chassis (ana@example.com, 2026-12-02)")

    def test_a_long_mate_title_fits_its_table_even_when_continued(self) -> None:
        from app.release_studio.documents.layout import text_width

        long = view()
        long["occurrences"] = [{"id": "obc", "name": "openswitch-10x10g-carrier"},
                               {"id": "som", "name": "openswitch-lan969x"}]
        mate = icd.tables(document(long))[1]
        self.assertTrue(mate.title.startswith("MATE m1 · "))
        self.assertTrue(mate.title.endswith(" · partial"))
        self.assertIn("…", mate.title)
        _head, tail = mate.split(mate.header_height() + mate.row_height * 1.5)
        self.assertLessEqual(text_width(tail.heading, 3.0, family="display"), sum(mate.widths))

    def test_a_view_frozen_before_unpaired_pins_still_lays_out(self) -> None:
        old = view()
        del old["connections"][0]["unpaired"]
        self.assertEqual(len(icd.tables(document(old))[1].rows), 2)

    def test_the_csv_holds_the_pin_rows_of_mates_and_exports(self) -> None:
        rows = list(csv.DictReader(io.StringIO(icd.csv_text(document()))))
        self.assertEqual([(r["section"], r["table"], r["status"]) for r in rows], [
            ("mate", "m1", "mapped"), ("mate", "m1", "mapped"), ("mate", "m1", "unpaired"),
            ("export", "UART", "exported"), ("export", "UART", "exported")])
        self.assertEqual((rows[0]["a_occurrence"], rows[0]["a_net"], rows[0]["b_net"]), ("OBC", "/VBAT_1", "/VIN_1"))
        self.assertEqual((rows[2]["a_pin"], rows[2]["b_pin"], rows[2]["b_name"]), ("", "99", "SHIELD"))
        self.assertEqual(rows[3]["a_connector"], "J5/uart0")

    def test_the_pdf_carries_long_tables_onto_more_sheets(self) -> None:
        with documents_stub():
            short = icd.pdf(document())
            long = icd.pdf(document(view(rows=400)))
        self.assertTrue(short.startswith(b"%PDF"))
        pages = lambda pdf: len(re.findall(rb"/Type\s*/Page[^s]", pdf))  # noqa: E731
        self.assertEqual(pages(short), 1)
        self.assertGreater(pages(long), 1)

    def test_an_unknown_format_is_refused(self) -> None:
        with self.assertRaises(ValueError):
            icd.render(document(), "docx")


class _Postgres(unittest.TestCase):
    def setUp(self) -> None:
        self.scratch = scratch_schema(self, "system_icd", ledgers=(WORKSPACE_LEDGER,))
        for target, name in ((event_log, "connect"), (icd_job, "workspace_connection")):
            patcher = patch.object(target, name, self.scratch.connection)
            patcher.start()
            self.addCleanup(patcher.stop)
        self.fake = FakeEngine()
        self.store = system_store.SystemStore(self.scratch.connection, run_engine=self.fake)
        self.engine = system_engine.Engine(
            read_board=lambda project, commit: ({}, {}),
            read_catalog=lambda mpns, devices: {"parts": {}, "devices": {}, "pairs": {}},
            read_release=lambda system_id, number: None, run=self.fake)
        self.system_id = self.store.create("designer", name="Openswitch", folder_id=None, actor=ACTOR,
                                           actor_type="session")["id"]
        self.store.release("designer", self.system_id, label="qual", expected_revision=None, engine=self.engine,
                           actor=ACTOR, actor_type="session", resolve_commit=lambda project, commit: None)

    def context(self, payload: dict, staging: Path) -> SimpleNamespace:
        return SimpleNamespace(payload=payload, job={"payload": payload}, job_id="job_1", staging_dir=staging,
                               check_cancelled=lambda: None)

    def run_job(self, payload: dict):
        staging = Path(self.scratch_dir())
        prepared = {}

        def prepare_file(context, path, **kwargs):
            prepared.update(kwargs, body=Path(path).read_bytes())
            return SimpleNamespace(**kwargs)

        with patch("app.services.job_artifact_service.job_artifacts.prepare_file", prepare_file):
            result = icd_job.run_job(self.context(payload, staging))
        return result, prepared

    def scratch_dir(self) -> str:
        import tempfile

        directory = tempfile.mkdtemp(prefix="icd-")
        self.addCleanup(lambda: __import__("shutil").rmtree(directory, ignore_errors=True))
        return directory


@requires_scratch_postgres("system ICD job tests")
class IcdJobTests(_Postgres):
    def test_a_release_icd_is_laid_out_from_what_it_froze_and_announced(self) -> None:
        payload = {"system_id": self.system_id, "format": "csv", "release": 1, "revision": 1,
                   "artifact_key": icd_job.artifact_key(self.system_id, 1, "csv")}
        result, prepared = self.run_job(payload)
        self.assertEqual(prepared["media_type"], "text/csv; charset=utf-8")
        self.assertTrue(prepared["body"].startswith(b"section,table,status"))
        self.assertEqual(prepared["artifact_key"], payload["artifact_key"])
        with self.scratch.connect() as conn:
            result.settle(conn)
            conn.commit()
        events = [e for e in event_log.list_after(0, role="designer", is_admin=False, topics=None, limit=50)[0]
                  if e["kind"] == icd_job.EVENT_ICD_READY]
        self.assertEqual(events[0]["payload"]["release"], 1)
        self.assertEqual(events[0]["payload"]["jobId"], "job_1")

    def test_the_current_revision_is_derived_and_refused_once_the_system_moves_on(self) -> None:
        derived = {**view(), "systemId": self.system_id, "revision": 1}
        with patch.object(icd_job, "default_engine", lambda: SimpleNamespace(view=lambda system: derived)), \
                patch.object(icd_job, "full_commit", lambda project, commit: None), documents_stub():
            _result, prepared = self.run_job({"system_id": self.system_id, "format": "pdf", "release": None,
                                              "revision": 1})
            self.assertTrue(prepared["body"].startswith(b"%PDF"))
            with self.assertRaises(PermanentJobError) as stale:
                self.run_job({"system_id": self.system_id, "format": "pdf", "release": None, "revision": 7})
        self.assertEqual(stale.exception.code, "system_stale")

    def test_a_pending_board_is_retried(self) -> None:
        pending = {**view(), "status": "pending"}
        with patch.object(icd_job, "default_engine", lambda: SimpleNamespace(view=lambda system: pending)):
            with self.assertRaises(RetryableJobError) as retry:
                self.run_job({"system_id": self.system_id, "format": "csv", "release": None, "revision": 1})
        self.assertEqual(retry.exception.code, "system_pending")

    def test_queue_checks_the_release_and_keys_only_releases(self) -> None:
        sent = []
        fake = SimpleNamespace(enqueue=lambda payload, **kwargs: sent.append((payload, kwargs)) or {
            "job_id": "j1", "status": "queued"})
        system = self.store.read("designer", self.system_id)
        with patch.object(icd_job, "SYSTEM_ICD", fake):
            self.assertEqual(icd_job.queue(system, fmt="pdf", release=1, requested_by=ACTOR)["job_id"], "j1")
            icd_job.queue(system, fmt="csv", release=None, requested_by=ACTOR)
            with self.assertRaises(icd_job.ReleaseNotFound):
                icd_job.queue(system, fmt="pdf", release=9, requested_by=ACTOR)
            with self.assertRaises(errors.Invalid):
                icd_job.queue(system, fmt="docx", release=None, requested_by=ACTOR)
        self.assertEqual(sent[0][1]["artifact_key"], icd_job.artifact_key(self.system_id, 1, "pdf"))
        self.assertEqual(sent[1][1]["artifact_key"], "")
        self.assertEqual(sent[1][0]["revision"], 1)


@requires_scratch_postgres("system ICD route tests")
@unittest.skipUnless(HAS_TEST_CLIENT, "fastapi test client unavailable")
class IcdRouteTests(_Postgres):
    def setUp(self) -> None:
        super().setUp()
        from app.api import systems as systems_api
        from app.core.security import AuthenticatedUser, require_designer, require_viewer

        app = FastAPI()
        errors.install_error_handlers(app)
        app.include_router(systems_api.router)
        self.user = AuthenticatedUser(email=ACTOR, name="D", role="designer")
        app.dependency_overrides[require_viewer] = lambda: self.user
        app.dependency_overrides[require_designer] = lambda: self.user
        self.sent: list = []
        fake = SimpleNamespace(enqueue=lambda payload, **kwargs: self.sent.append(payload) or {
            "job_id": "j1", "status": "queued"})
        for target, name, value in ((systems_api, "_store", self.store), (icd_job, "SYSTEM_ICD", fake)):
            patcher = patch.object(target, name, value)
            patcher.start()
            self.addCleanup(patcher.stop)
        self.client = TestClient(app)

    def test_queue_an_icd_for_a_release_or_the_revision_read(self) -> None:
        url = f"/api/systems/{self.system_id}/icd"
        released = self.client.post(url, json={"release": 1})
        self.assertEqual((released.status_code, released.json()), (202, {"job_id": "j1", "status": "queued"}))
        current = self.client.post(url, json={"format": "csv"}, headers={"If-Match": f'"system:{self.system_id}:1"'})
        self.assertEqual(current.status_code, 202)
        self.assertEqual((self.sent[1]["format"], self.sent[1]["revision"]), ("csv", 1))
        stale = self.client.post(url, json={}, headers={"If-Match": f'"system:{self.system_id}:7"'})
        self.assertEqual(stale.status_code, 412)
        missing = self.client.post(url, json={"release": 4})
        self.assertEqual((missing.status_code, missing.json()["code"]), (404, "system_release_not_found"))

    def test_an_icd_job_is_visible_to_whoever_sees_the_system(self) -> None:
        from app.api._helpers import authorize_job_read

        job = {"kind": icd_job.JOB_KIND, "payload": {"system_id": self.system_id}, "requested_by": "other@x"}
        with patch.object(system_store, "SystemStore", lambda: self.store):
            authorize_job_read(job, self.user)
            with self.assertRaises(system_store.SystemNotFound):
                authorize_job_read({**job, "payload": {"system_id": "sys_gone"}}, self.user)


if __name__ == "__main__":
    unittest.main()
