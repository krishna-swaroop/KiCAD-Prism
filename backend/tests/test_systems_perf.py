"""Scaling and regression tests for System Builder backend query counts, caches, and worker behavior.

Needs PostgreSQL for store/route query-count tests; worker and document tests run in-process.
"""

from __future__ import annotations

import contextlib
import io
import json
import unittest
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import patch

from app.api import systems as systems_api
from app.services.catalog.part_relations_facade import CatalogPartRelationsFacade
from app.services.design_bundle import cli as bundle_cli
from app.services.design_bundle.errors import DesignDataPending
from app.systems import scene as system_scene
from app.systems.engine import Engine
from app.systems.models import SystemModels
from app.systems.store import SystemStore
from app.systems.worker import RawView, SystemWorker
from support.postgres import requires_scratch_postgres
from test_systems_scene import make_glb
from test_systems_store import COMMIT_A, StoreCase, board, package


class _CountingConn:
    """Wraps a psycopg connection to count every SQL statement executed."""

    def __init__(self, inner, statements: list[str]) -> None:
        self._inner = inner
        self._statements = statements

    def execute(self, query, *args, **kwargs):
        self._statements.append(str(query))
        return self._inner.execute(query, *args, **kwargs)

    def __getattr__(self, name: str):
        return getattr(self._inner, name)


@requires_scratch_postgres("the system scaling tests")
class SystemScalingTests(StoreCase):
    def setUp(self) -> None:
        super().setUp()
        self.queries: list[str] = []
        self.models = SystemModels(self._counting_connect, self.root / "models")
        self.store = SystemStore(self._counting_connect)
        self.engine = Engine(
            read_board_paths=self._board,
            connect=self._counting_connect,
            worker=self.worker,
            read_catalog=self._catalog,
            view_cache_ttl=60.0,
        )
        # Register 40 made-up visible board projects.
        with self.schema.connection() as conn:
            for i in range(40):
                pid = f"board_{i:02d}"
                self.nets[pid] = ["VBAT", "GND"]
                conn.execute(
                    "INSERT INTO ws_projects (id, repo_id, name, relative_path, folder_id, registered_at, last_modified)"
                    " VALUES (%s, 'r', %s, %s, NULL, now(), now())",
                    (pid, pid, pid),
                )
            conn.commit()
        for target, name, value in (
            (systems_api, "_models", self.models),
            (system_scene, "board_bundle", lambda project, commit, *, requested_by: {
                "status": "ready", "bundleUrl": f"/bundle/{project}", "detail": None,
            }),
            (system_scene, "device_models", lambda pairs, *, requested_by: {p: {"status": "ready", "model": None} for p in pairs}),
            (system_scene, "mating_models", lambda mpns, *, requested_by: {m: {"status": "ready", "model": None, "matrixMm": None} for m in mpns}),
        ):
            patcher = patch.object(target, name, value)
            patcher.start()
            self.addCleanup(patcher.stop)

    @contextlib.contextmanager
    def _counting_connect(self):
        with self.schema.connection() as conn:
            yield _CountingConn(conn, self.queries)

    def _count(self, fn):
        self.queries.clear()
        result = fn()
        return result, list(self.queries)

    def test_query_count_does_not_grow_with_40_boards(self) -> None:
        client = self.client("designer")

        def measure(n: int) -> dict[str, int]:
            system = self.make(f"Boards-{n}")
            url = f"/api/systems/{system['id']}"
            etag = client.get(url).headers["ETag"]
            add_ops = [board(f"u{i}", f"board_{i:02d}") for i in range(n)]
            res, q_add = self._count(lambda: client.post(f"{url}/ops", json={"ops": add_ops}, headers={"If-Match": etag}))
            self.assertEqual(res.status_code, 200, res.text)
            etag = res.headers["ETag"]

            res, q_edit = self._count(
                lambda: client.post(f"{url}/ops", json={"ops": [{"op": "set-layout", "items": {"u0": {"x": 1, "y": 2}}}]},
                                    headers={"If-Match": etag})
            )
            self.assertEqual(res.status_code, 200, res.text)

            res, q_view_cold = self._count(lambda: client.get(f"{url}/view"))
            self.assertEqual(res.status_code, 200, res.text)
            res, q_view_warm = self._count(lambda: client.get(f"{url}/view"))
            self.assertEqual(res.status_code, 200, res.text)

            res, q_scene = self._count(lambda: client.get(f"{url}/scene"))
            self.assertEqual(res.status_code, 200, res.text)
            self.assertEqual(len(res.json()["items"]), n)
            return {
                "ops_add": len(q_add),
                "ops_edit": len(q_edit),
                "view_cold": len(q_view_cold),
                "view_warm": len(q_view_warm),
                "scene": len(q_scene),
            }

        counts_5 = measure(5)
        counts_40 = measure(40)
        self.assertEqual(counts_40, counts_5, f"query count grew with boards: 5={counts_5} 40={counts_40}")

    def test_query_count_does_not_grow_with_40_packages(self) -> None:
        client = self.client("designer")
        model_data = make_glb((0.01, 0.02, 0.03))
        children: list[str] = []
        for i in range(40):
            child = self.make(f"Pkg-{i:02d}", ops=[board("b1", f"board_{i:02d}")])
            uploaded = self.models.add(child["id"], f"box-{i}.glb", model_data, actor="a@example.com")
            self.apply(child, {"op": "add-body", "id": "body1", "name": "Box", "model": uploaded["key"]})
            self.export(child)
            children.append(child["id"])

        def measure(n: int) -> dict[str, int]:
            # Clear revision cache before each run to prove even cold revision fetches are batched.
            with self.engine._revisions_lock:
                self.engine._kept_revisions.clear()
            self.engine.invalidate_view_cache()

            parent = self.make(f"Parent-{n}")
            url = f"/api/systems/{parent['id']}"
            etag = client.get(url).headers["ETag"]
            add_ops = [package(f"p{i}", children[i], 1) for i in range(n)]
            res, q_add = self._count(lambda: client.post(f"{url}/ops", json={"ops": add_ops}, headers={"If-Match": etag}))
            self.assertEqual(res.status_code, 200, res.text)
            etag = res.headers["ETag"]

            res, q_edit = self._count(
                lambda: client.post(f"{url}/ops", json={"ops": [{"op": "set-layout", "items": {"p0": {"x": 3, "y": 4}}}]},
                                    headers={"If-Match": etag})
            )
            self.assertEqual(res.status_code, 200, res.text)

            with self.engine._revisions_lock:
                self.engine._kept_revisions.clear()
            res, q_view_cold = self._count(lambda: client.get(f"{url}/view"))
            self.assertEqual(res.status_code, 200, res.text)
            self.assertEqual(len(res.json()["occurrences"]), n)

            res, q_view_warm = self._count(lambda: client.get(f"{url}/view"))
            self.assertEqual(res.status_code, 200, res.text)

            res, q_scene = self._count(lambda: client.get(f"{url}/scene"))
            self.assertEqual(res.status_code, 200, res.text)
            # Each package has itself + inner board + inner body = 3 items per package.
            self.assertEqual(len(res.json()["items"]), n * 3)

            # Verify trace/nets do not run max(number) latestRevisions queries (B1-2).
            res_nets, q_nets = self._count(lambda: client.get(f"{url}/nets", params={"q": "VBAT"}))
            self.assertEqual(res_nets.status_code, 200, res_nets.text)
            self.assertFalse(any("max(number)" in q for q in q_nets), f"nets ran max(number): {q_nets}")

            return {
                "ops_add": len(q_add),
                "ops_edit": len(q_edit),
                "view_cold": len(q_view_cold),
                "view_warm": len(q_view_warm),
                "scene": len(q_scene),
                "nets": len(q_nets),
            }

        counts_5 = measure(5)
        counts_40 = measure(40)
        self.assertEqual(counts_40, counts_5, f"query count grew with packages: 5={counts_5} 40={counts_40}")

    def test_tall_parts_missing_model_is_cached_and_pending_marks_view_pending(self) -> None:
        from app.systems.engine import NO_PARTS_MODEL

        calls = 0
        pending = True

        def read_parts(project: str, commit: str):
            nonlocal calls
            calls += 1
            if pending:
                raise DesignDataPending(["viewer/models/components.glb"])
            return NO_PARTS_MODEL

        self.engine = Engine(
            read_board_paths=self._board,
            read_parts_model=read_parts,
            connect=self._counting_connect,
            worker=self.worker,
            read_catalog=self._catalog,
            view_cache_ttl=0.0,
        )
        system = self.make(ops=[board("u1", "board_00"), {"op": "add-harness", "id": "h1", "name": "Main", "links": []}])
        client = self.client("designer")

        # While tall parts are pending, GET /view stays 200 ready with retryAfterSeconds set and does not cache.
        first = client.get(f"/api/systems/{system['id']}/view")
        self.assertEqual(first.status_code, 200, first.text)
        self.assertEqual(first.json()["status"], "ready")
        self.assertIsNotNone(first.json()["retryAfterSeconds"])
        self.assertNotIn("retry-after", first.headers)
        self.assertEqual(calls, 1)

        # Once terminal "no 3D model" (None), result [] is cached for full commits and retryAfterSeconds clears.
        pending = False
        second = client.get(f"/api/systems/{system['id']}/view")
        self.assertEqual(second.status_code, 200, second.text)
        self.assertEqual(second.json()["status"], "ready")
        self.assertIsNone(second.json()["retryAfterSeconds"])
        self.assertEqual(calls, 2)

        third = client.get(f"/api/systems/{system['id']}/view")
        self.assertEqual(third.status_code, 200, third.text)
        self.assertEqual(calls, 2, "terminal missing 3D model should be cached")

    def test_set_follow_does_not_mark_unexported_or_export_duplicate_revision(self) -> None:
        system = self.make(ops=[board("u1", "board_00")])
        first = self.export(system)
        self.assertEqual((first["number"], first["created"]), (1, True))

        # Toggle source.follow directly on stored document (simulating set-follow op).
        with self.schema.connection() as conn:
            conn.execute(
                "UPDATE ws_systems SET document = jsonb_set(document, '{occurrences,0,source,follow}', 'true'::jsonb) WHERE id = %s",
                (system["id"],),
            )
            conn.commit()
        read = self.store.read("admin", system["id"], engine=self.engine)
        self.assertFalse(read["unexportedChanges"])
        again = self.export(system)
        self.assertEqual((again["number"], again["created"]), (1, False))

        # Also verify backward compatibility when an existing revision's working jsonb still has source.follow.
        with self.schema.connection() as conn:
            conn.execute(
                "UPDATE ws_systems SET document = jsonb_set(document, '{occurrences,0,source,follow}', 'false'::jsonb) WHERE id = %s",
                (system["id"],),
            )
            conn.commit()
        read2 = self.store.read("admin", system["id"], engine=self.engine)
        self.assertFalse(read2["unexportedChanges"])
        self.assertEqual(self.export(system)["created"], False)

    def test_old_revision_with_follow_in_working_does_not_show_unexported(self) -> None:
        from psycopg.types.json import Jsonb

        system = self.make(ops=[board("u1", "board_00")])
        with self.schema.connection() as conn:
            conn.execute(
                "UPDATE ws_systems SET document = jsonb_set(document, '{occurrences,0,source,follow}', 'false'::jsonb) WHERE id = %s",
                (system["id"],),
            )
            doc = dict(conn.execute("SELECT document FROM ws_systems WHERE id = %s", (system["id"],)).fetchone()["document"])
            # Simulate a pre-PR revision whose stored working JSONB still contains source.follow.
            old_working = {k: v for k, v in doc.items() if k not in ("layout", "retiredIds", "harnessNumbers", "dismissedSuggestions", "dismissedSubportSuggestions")}
            real_view = self.engine.view(doc, role="admin")
            conn.execute(
                "INSERT INTO ws_system_revisions (system_id, number, label, working, document, view, contains, exported_by)"
                " VALUES (%s, 1, 'old', %s, %s, %s, ARRAY[]::text[], 'a')",
                (system["id"], Jsonb(old_working), Jsonb(doc), Jsonb(real_view)),
            )
            conn.commit()
        read = self.store.read("admin", system["id"], engine=self.engine)
        self.assertFalse(read["unexportedChanges"])
        listed = next(s for s in self.store.list("admin") if s["id"] == system["id"])
        self.assertFalse(listed["unexportedChanges"])
        again = self.export(system)
        self.assertEqual((again["number"], again["created"]), (1, False))

    def test_tall_parts_caches_only_final_missing_models_not_unavailable(self) -> None:
        from app.systems import engine as system_engine

        # 1) Plain None (non-final/unavailable) is NOT cached: a subsequent DesignDataPending returns None (unsettled).
        state = {"mode": "none"}

        def read_parts(_project: str, _commit: str) -> Path | None:
            if state["mode"] == "pending":
                raise DesignDataPending(["viewer/models/components.glb"])
            return None

        eng = Engine(read_board_paths=self._board, read_parts_model=read_parts, connect=self._counting_connect,
                     worker=self.worker, read_catalog=self._catalog)
        self.assertEqual(eng.tall_parts("board_00", COMMIT_A), [])
        state["mode"] = "pending"
        self.assertIsNone(eng.tall_parts("board_00", COMMIT_A))

        # 2) load_parts_model returns final sentinel only for absent/not-applicable/skipped, not unavailable/failed.
        for label, opened, expect_cached in (
            ("absent", SimpleNamespace(absent=True, failure=None), True),
            ("not-applicable", SimpleNamespace(absent=False, failure=None, readiness=lambda p: {p[0]: SimpleNamespace(state="not-applicable")}), True),
            ("skipped", SimpleNamespace(absent=False, failure=None, readiness=lambda p: {p[0]: SimpleNamespace(state="skipped")}), True),
            ("unavailable", SimpleNamespace(absent=False, failure=None, readiness=lambda p: {p[0]: SimpleNamespace(state="unavailable")}), False),
            ("failed", SimpleNamespace(absent=False, failure="boom", readiness=lambda p: {p[0]: SimpleNamespace(state="failed")}), False),
        ):
            with self.subTest(label=label), patch("app.services.design_bundle.reader.open_revision", lambda *_a, opened=opened, **_kw: opened):
                calls = 0

                def reader(p: str, c: str):
                    nonlocal calls
                    calls += 1
                    return system_engine.load_parts_model(p, c)

                e2 = Engine(read_board_paths=self._board, read_parts_model=reader, connect=self._counting_connect,
                            worker=self.worker, read_catalog=self._catalog)
                self.assertEqual(e2.tall_parts("board_00", COMMIT_A), [])
                self.assertEqual(e2.tall_parts("board_00", COMMIT_A), [])
                self.assertEqual(calls, 1 if expect_cached else 2, label)

    def test_tall_parts_batch_crash_retries_board_by_board_and_leaves_retryable_unsettled(self) -> None:
        good_model = self.root / "good.glb"
        poison_model = self.root / "poison.glb"
        good_model.write_bytes(b"good")
        poison_model.write_bytes(b"poison")

        class CrashingTallWorker:
            def tall_parts_many(self, models: dict[str, Path]):
                raise bundle_cli.CliFailure("worker crashed on poison", exit_code=1, retryable=True)

            def tall_parts(self, path: Path):
                if path == poison_model:
                    raise bundle_cli.CliFailure("worker crashed on poison", exit_code=1, retryable=True)
                return [{"name": "U1", "boundsMm": {"minMm": [0, 0, 1], "maxMm": [10, 10, 20]}}]

        def read_parts(project: str, _commit: str) -> Path:
            return good_model if project == "board_00" else poison_model

        eng = Engine(read_board_paths=self._board, read_parts_model=read_parts, connect=self._counting_connect,
                     worker=CrashingTallWorker(), read_catalog=self._catalog)  # type: ignore[arg-type]
        found = eng.tall_parts_many([("board_00", COMMIT_A), ("board_01", COMMIT_A)])
        self.assertEqual(len(found[("board_00", COMMIT_A)]), 1)  # type: ignore[arg-type]
        # Retryable failure on poison board is unsettled (None) and not cached.
        self.assertIsNone(found[("board_01", COMMIT_A)])
        self.assertNotIn(("board_01", COMMIT_A), eng._tall_kept)

    def test_working_copy_bom_reuses_view_cache(self) -> None:
        system = self.make(ops=[board("u1", "board_00")])
        # FakeWorker's _derive does not populate bom; supply one via a thin wrapper on _view.
        orig_view = self.worker._view

        def view_with_bom(operation):
            res = orig_view(operation)
            res["view"]["bom"] = []
            res["view"].setdefault("harnesses", [])
            return res

        client = self.client("designer")
        with patch.object(self.worker, "_view", view_with_bom):
            before = len(self.worker.operations("view"))
            first = client.get(f"/api/systems/{system['id']}/bom.csv")
            second = client.get(f"/api/systems/{system['id']}/bom.csv")
            after = len(self.worker.operations("view"))
        self.assertEqual((first.status_code, second.status_code), (200, 200))
        self.assertEqual(after - before, 1)


class SystemWorkerUnitTests(unittest.TestCase):
    def test_ensure_board_paths_cache_hit_does_not_locate_or_spawn(self) -> None:
        locate_calls = 0

        def locate() -> str:
            nonlocal locate_calls
            locate_calls += 1
            return "/usr/bin/true"

        worker = SystemWorker(locate=locate)
        worker._proc = SimpleNamespace(poll=lambda: None)  # type: ignore[assignment]
        for i in range(40):
            worker._uploaded[f"board_{i:02d}@{COMMIT_A}"] = [f"MPN-{i}"]

        with patch("app.systems.worker.subprocess.Popen") as popen_mock:
            for i in range(40):
                mpns = worker.ensure_board_paths(f"board_{i:02d}@{COMMIT_A}", Path("/a"), Path("/b"))
                self.assertEqual(mpns, [f"MPN-{i}"])
        self.assertEqual(locate_calls, 0)
        self.assertEqual(popen_mock.call_count, 0)

    def test_closed_stdin_during_send_raises_retryable_cli_failure(self) -> None:
        closed_stdin = io.BytesIO()
        closed_stdin.close()
        fake_proc = SimpleNamespace(
            stdin=closed_stdin,
            poll=lambda: None,
            wait=lambda timeout=None: 0,
            kill=lambda: None,
        )
        worker = SystemWorker(locate=lambda: "/usr/bin/true")

        def ensure():
            with worker._state_lock:
                worker._proc = fake_proc  # type: ignore[assignment]
            return fake_proc

        with patch.object(worker, "_ensure_started", ensure), self.assertRaises(bundle_cli.CliFailure) as raised:
            worker._send({"kind": "run", "request": {}})
        self.assertTrue(raised.exception.retryable)

    def test_concurrent_worker_replacement_raises_retryable_cli_failure_not_runtime_error(self) -> None:
        fake_proc = SimpleNamespace(stdin=io.BytesIO(), poll=lambda: None)
        worker = SystemWorker(locate=lambda: "/usr/bin/true")
        # _ensure_started returns fake_proc while worker._proc stays None (simulating concurrent detach).
        with patch.object(worker, "_ensure_started", lambda: fake_proc), self.assertRaises(bundle_cli.CliFailure) as raised:
            worker._send({"kind": "run", "request": {}})
        self.assertTrue(raised.exception.retryable)

    def test_ensure_boards_and_tall_parts_many_isolate_per_item_failures(self) -> None:
        worker = SystemWorker(locate=lambda: "/usr/bin/true")
        worker._proc = SimpleNamespace(poll=lambda: None)  # type: ignore[assignment]
        sent_batches: list[list[dict]] = []

        def fake_send_many(payloads: list[dict]) -> list[dict]:
            sent_batches.append(payloads)
            out = []
            for p in payloads:
                if p["kind"] == "put-board":
                    if p["key"].startswith("bad"):
                        out.append({"ok": False, "code": "board-load-failed", "message": "bad json"})
                    else:
                        out.append({"ok": True, "key": p["key"], "mpns": [f"MPN-{p['key']}"]})
                elif p["kind"] == "tall-parts":
                    if "bad" in p["path"]:
                        out.append({"ok": False, "code": "board-load-failed", "message": "bad glb"})
                    else:
                        out.append({"ok": True, "parts": [{"name": "U1"}]})
            return out

        with patch.object(worker, "_ensure_started", lambda: worker._proc), \
                patch.object(worker, "_send_many", fake_send_many):
            boards = {
                "ok1": (Path("/ok1/si.json"), Path("/ok1/occ.json")),
                "bad": (Path("/bad/si.json"), Path("/bad/occ.json")),
                "ok2": (Path("/ok2/si.json"), Path("/ok2/occ.json")),
            }
            loaded = worker.ensure_boards(boards)
            self.assertEqual(len(sent_batches), 1)
            self.assertEqual(len(sent_batches[0]), 3)
            self.assertEqual(loaded["ok1"], ["MPN-ok1"])
            self.assertEqual(loaded["ok2"], ["MPN-ok2"])
            self.assertIsInstance(loaded["bad"], bundle_cli.CliFailure)
            self.assertFalse(loaded["bad"].retryable)  # type: ignore[union-attr]

            tall = worker.tall_parts_many({"a": Path("/a.glb"), "b": Path("/bad.glb"), "c": Path("/a.glb")})
            self.assertEqual(len(sent_batches), 2)
            # Duplicate path /a.glb was deduplicated in the worker call.
            self.assertEqual(len(sent_batches[1]), 2)
            self.assertEqual(tall["a"], [{"name": "U1"}])
            self.assertEqual(tall["c"], [{"name": "U1"}])
            self.assertIsInstance(tall["b"], bundle_cli.CliFailure)

    def test_read_loop_reads_raw_view_by_length_and_fails_on_truncation(self) -> None:
        from app.systems.worker import _Pending

        view_bytes = json.dumps({"status": "ready", "occurrences": [], "counts": {"error": 0}}, separators=(",", ":")).encode()
        header = json.dumps({"ok": True, "reqId": 7, "status": "ready", "bytes": len(view_bytes)}, separators=(",", ":")).encode()
        stream = io.BytesIO(header + b"\n" + view_bytes + b"\n")
        fake_proc = SimpleNamespace(stdout=stream, stdin=None, poll=lambda: 0, wait=lambda timeout=None: 0, kill=lambda: None)
        worker = SystemWorker(locate=lambda: "/usr/bin/true")
        waiter = _Pending()
        worker._proc = fake_proc  # type: ignore[assignment]
        worker._pending[7] = waiter
        worker._read_loop(fake_proc)  # type: ignore[arg-type]
        self.assertTrue(waiter.event.is_set())
        self.assertIsNone(waiter.error)
        self.assertEqual(waiter.reply["rawView"], view_bytes)  # type: ignore[index]
        self.assertEqual(waiter.reply["status"], "ready")  # type: ignore[index]

        # Truncated second line fails the waiter with a retryable CliFailure.
        trunc_stream = io.BytesIO(header + b"\n" + view_bytes[:10])
        trunc_proc = SimpleNamespace(stdout=trunc_stream, stdin=None, poll=lambda: 1, wait=lambda timeout=None: 1, kill=lambda: None)
        waiter2 = _Pending()
        worker._proc = trunc_proc  # type: ignore[assignment]
        worker._pending[7] = waiter2
        worker._read_loop(trunc_proc)  # type: ignore[arg-type]
        self.assertTrue(waiter2.event.is_set())
        self.assertIsInstance(waiter2.error, bundle_cli.CliFailure)
        self.assertTrue(waiter2.error.retryable)  # type: ignore[union-attr]

    def test_run_raw_view_supports_new_and_older_engines(self) -> None:
        worker = SystemWorker(locate=lambda: "/usr/bin/true")
        raw_body = b'{"status":"ready","occurrences":[]}'
        with patch.object(worker, "_send", lambda payload: {"ok": True, "status": "ready", "rawView": raw_body}):
            res = worker.run_raw_view({"schema": "s", "operation": {"kind": "view"}})
            self.assertEqual(res, RawView(status="ready", body=raw_body))

        legacy_result = {"kind": "view", "view": {"status": "ready", "occurrences": []}}
        with patch.object(worker, "_send", lambda payload: {"ok": True, "document": {"result": legacy_result}}):
            res = worker.run_raw_view({"schema": "s", "operation": {"kind": "view"}})
            self.assertEqual(res, legacy_result)

    def test_raw_view_cache_keeps_bytes_and_lazily_parses_dict(self) -> None:
        raw_view_obj = {
            "status": "ready", "occurrences": [], "connections": [], "nets": [], "exports": [],
            "harnesses": [], "places": [], "subportSuggestions": [], "suggestions": [], "findings": [],
            "counts": {"error": 0, "warning": 0, "info": 0, "accepted": 0},
        }
        raw_bytes = json.dumps(raw_view_obj, separators=(",", ":")).encode("utf-8")
        calls = 0

        class RawStubWorker:
            def run_raw_view(self, request, *, reload_missing=None):
                nonlocal calls
                calls += 1
                return RawView(status="ready", body=raw_bytes)

            def run(self, request, *, reload_missing=None):
                raise AssertionError("should use run_raw_view")

        engine = Engine(
            read_board_paths=lambda p, c: (Path("/a"), Path("/b")),
            read_catalog=lambda m, d, h: {"parts": {}, "devices": {}, "pairs": {}},
            worker=RawStubWorker(),  # type: ignore[arg-type]
            view_cache_ttl=60.0,
        )
        doc = {"occurrences": []}
        status, retry_after, body = engine.view_raw(doc, role="admin", system_id="sys_1", etag='W/"system:sys_1:1"')
        self.assertEqual((status, retry_after, body), ("ready", None, raw_bytes))
        self.assertEqual(calls, 1)
        # Cached entry holds raw bytes without parsing yet.
        entry = next(iter(engine._view_cache.values()))
        self.assertEqual(entry.raw, raw_bytes)
        self.assertIsNone(entry.parsed)
        # Calling engine.view() parses once from cached bytes and keeps parsed beside raw.
        parsed = engine.view(doc, role="admin", system_id="sys_1", etag='W/"system:sys_1:1"')
        self.assertEqual(calls, 1)
        self.assertEqual(parsed, {**raw_view_obj, "retryAfterSeconds": None})
        self.assertIs(entry.parsed, parsed)
        # Spliced HTTP payload matches parsed dict identically.
        prefix = json.dumps({"systemId": "sys_1", "etag": 'W/"system:sys_1:1"', "retryAfterSeconds": retry_after},
                            ensure_ascii=False, separators=(",", ":"))[:-1].encode("utf-8")
        spliced = json.loads((prefix + b"," + body[1:]).decode("utf-8"))
        self.assertEqual(spliced, {"systemId": "sys_1", "etag": 'W/"system:sys_1:1"', **parsed})

    def test_timeout_kills_stuck_worker_without_deadlocking_on_write_lock(self) -> None:
        import subprocess
        import sys
        import threading
        import time

        # Spawn a real child that never reads stdin (simulating a wedged engine).
        proc = subprocess.Popen(
            [sys.executable, "-c", "import time; time.sleep(30)"],
            stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL,
        )
        self.addCleanup(lambda: (proc.kill(), proc.wait(timeout=2.0)) if proc.poll() is None else None)
        worker = SystemWorker(locate=lambda: sys.executable, timeout=0.3)
        worker._proc = proc
        worker._binary_sig = (sys.executable, 0)
        worker._binary_checked_at = time.monotonic()

        # Keep _ensure_started returning our stuck proc on attempt 0, then fail cleanly on attempt 1.
        calls = {"n": 0}

        def ensure():
            calls["n"] += 1
            if calls["n"] <= 2:
                return proc
            raise bundle_cli.CliFailure("stopped", exit_code=1, retryable=True)

        errors_seen: list[BaseException] = []

        def run_call(payload: dict) -> None:
            try:
                worker._send(payload)
            except BaseException as exc:  # noqa: BLE001
                errors_seen.append(exc)

        with patch.object(worker, "_ensure_started", ensure):
            # 3 MB payload overflows the OS pipe buffer and blocks inside proc.stdin.write under _write_lock.
            t_big = threading.Thread(target=run_call, args=({"kind": "big", "pad": "x" * (3 * 1024 * 1024)},))
            t_small = threading.Thread(target=run_call, args=({"kind": "small"},))
            t_small.start()
            time.sleep(0.05)
            t_big.start()
            t_small.join(timeout=3.0)
            t_big.join(timeout=3.0)
        self.assertFalse(t_small.is_alive(), "small request deadlocked in _terminate waiting on _write_lock")
        self.assertFalse(t_big.is_alive(), "big writer remained blocked after timeout")
        self.assertEqual(len(errors_seen), 2)
        for exc in errors_seen:
            self.assertIsInstance(exc, bundle_cli.CliFailure)


class BatchedCatalogModelsUnitTests(unittest.TestCase):
    def test_batched_mating_models_uses_constant_queries(self) -> None:
        # Verify CatalogPartRelationsFacade.mating_models issues 4 SQL queries on 1 connection for 20 MPNs.
        executed: list[str] = []

        class FakeResult:
            def __init__(self, rows):
                self._rows = rows

            def fetchall(self):
                return self._rows

        class FakeConn:
            def execute(self, sql, params=None):
                s = str(sql)
                executed.append(s)
                if "catalog_model_alignment" in s:
                    return FakeResult([
                        {"component_id": f"c{i}", "asset_id": f"a{i}",
                         "alignment_json": json.dumps({"offsetMm": [i, 0, 0], "rotationDeg": [0, 0, 0], "scale": 1.0}),
                         "updated_by": "u", "updated_at": "2026-01-01"}
                        for i in range(20)
                    ])
                if "revision_assets" in s:
                    return FakeResult([
                        {"component_id": f"c{i}", "id": f"a{i}", "name": f"p{i}.step",
                         "canonical_path": f"/store/p{i}.step", "sha256": f"{i:064x}"}
                        for i in range(20)
                    ])
                if "catalog_model_glb" in s:
                    return FakeResult([])
                return FakeResult([])

        @contextlib.contextmanager
        def connect():
            yield FakeConn()

        facade = CatalogPartRelationsFacade(
            connect=connect,
            initialize=lambda: None,
            runtime=SimpleNamespace(store_root="/tmp"),  # type: ignore[arg-type]
            revision_kernel=SimpleNamespace(),  # type: ignore[arg-type]
            component_writer=SimpleNamespace(),  # type: ignore[arg-type]
        )
        mpns = [f"CONN-{i:02d}" for i in range(20)]
        parts_map = {m.lower(): {"componentId": f"c{i}"} for i, m in enumerate(mpns)}
        with patch("app.services.catalog.part_relations_facade.catalog_mates.parts_by_mpn", lambda _conn, _mpns: parts_map), \
                patch("app.services.catalog.part_relations_facade.catalog_models.converter_id", lambda: "geometer-1"):
            found = facade.mating_models(mpns)
        self.assertEqual(len(found), 20)
        self.assertEqual(found["CONN-05"]["componentId"], "c5")
        self.assertEqual(found["CONN-05"]["alignment"]["offsetMm"], [5, 0, 0])
        # Only 3 SQL queries inside facade (alignment, step_assets, cached) + 1 parts_by_mpn = 4 total, constant in MPN count.
        self.assertEqual(len(executed), 3)


@requires_scratch_postgres("real catalog batch model tests")
class CatalogBatchModelsPostgresTests(unittest.TestCase):
    def setUp(self) -> None:
        import tempfile
        import uuid
        from app.services.component_catalog_service_postgres import ComponentCatalogPostgresService
        from support.postgres import CATALOG_URL

        for name, value in (("PRISM_SYSTEMS_ENABLED", True), ("CATALOG_KLC_ENABLED", False)):
            patcher = patch(f"app.core.config.settings.{name}", value)
            patcher.start()
            self.addCleanup(patcher.stop)
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.service = ComponentCatalogPostgresService(store_root=Path(tmp.name) / "components", database_url=CATALOG_URL)
        self.service.initialize()
        self.addCleanup(self.service.close)
        self.token = uuid.uuid4().hex[:8]
        self.actor = "designer@example.com"

    def _make_device(self, tag: str) -> dict:
        from app.services.catalog.device_record import DeviceRecord

        record = DeviceRecord.model_validate({"connectors": [{"name": "J1", "pins": [{"number": "1"}]}]})
        payload = {
            "name": f"Dev {tag} {self.token}", "value": f"Dev {tag}", "description": "Test device",
            "manufacturer": "TestMfg", "mpn": f"DEV-{tag}-{self.token}", "datasheet_url": "",
        }
        cid = self.service.part_relations.create_device(payload, record, actor=self.actor, change_summary="New")
        self.addCleanup(self.service.deactivate_component, cid, actor=self.actor, reason="cleanup")
        return self.service.get_component(cid)

    def _make_part(self, tag: str) -> dict:
        made = self.service.create_manual_component(
            value=f"Part {tag}", description="Test part", datasheet="https://example.com/d.pdf",
            manufacturer="TestMfg", manufacturer_part_number=f"PART-{tag}-{self.token}", actor=self.actor,
        )
        self.addCleanup(self.service.deactivate_component, made["id"], actor=self.actor, reason="cleanup")
        return self.service.get_component(made["id"])

    def _attach_step(self, comp: dict, filename: str, body: bytes) -> dict:
        self.service.attach_auxiliary_asset(
            comp["id"], asset_type="3dmodel", upload_name=filename, payload=body,
            target_library=self.token, actor=self.actor, expected_revision_id=comp["revision_id"],
        )
        return self.service.get_component(comp["id"])

    def _store_glb(self, step_sha256: str, converter: str) -> str:
        from app.services.catalog import models as catalog_models

        key = catalog_models.glb_key(step_sha256, converter)
        with self.service.connection() as conn:
            catalog_models.store_glb(
                conn, self.service.part_relations._models_root(), key=key, step_sha256=step_sha256,
                converter=converter,
                converted={"glb": make_glb((0.01, 0.02, 0.03)), "bounds": {"minMm": [0, 0, 0], "maxMm": [10, 20, 30]}, "materials": 1},
                now="2026-01-01T00:00:00Z",
            )
            conn.commit()
        return key

    def test_device_models_and_mating_models_match_single_queries(self) -> None:
        from app.services.catalog import models as catalog_models

        rel = self.service.part_relations
        conv = "geometer-test"
        with patch.object(catalog_models, "converter_id", lambda: conv):
            # Devices: with GLB+alignment, with STEP only, without model, inactive, plain part, missing.
            dev_glb = self._attach_step(self._make_device("D1"), "d1.step", f"STEP-D1-{self.token}".encode())
            d1_model = rel.list_models(dev_glb["id"], dev_glb["revision_id"])[0]
            self._store_glb(d1_model["stepSha256"], conv)
            rel.set_model_alignment(dev_glb["id"], d1_model["assetId"], {"offsetMm": [1, 2, 3], "rotationDeg": [0, 0, 90], "scale": 1.0}, actor=self.actor)

            dev_noglb = self._attach_step(self._make_device("D2"), "d2.step", f"STEP-D2-{self.token}".encode())
            dev_nomodel = self._make_device("D3")
            dev_inactive = self._attach_step(self._make_device("D4"), "d4.step", f"STEP-D4-{self.token}".encode())
            self.service.deactivate_component(dev_inactive["id"], actor=self.actor, reason="gone")

            # Parts: aligned+GLB, aligned without GLB, unaligned, no model, two STEPs with 2nd aligned.
            part_glb = self._attach_step(self._make_part("P1"), "p1.step", f"STEP-P1-{self.token}".encode())
            p1_model = rel.list_models(part_glb["id"])[0]
            self._store_glb(p1_model["stepSha256"], conv)
            rel.set_model_alignment(part_glb["id"], p1_model["assetId"], {"offsetMm": [4, 5, 6], "rotationDeg": [0, 0, 0], "scale": 1.0}, actor=self.actor)

            part_noglb = self._attach_step(self._make_part("P2"), "p2.step", f"STEP-P2-{self.token}".encode())
            p2_model = rel.list_models(part_noglb["id"])[0]
            rel.set_model_alignment(part_noglb["id"], p2_model["assetId"], {"offsetMm": [0, 1, 0], "rotationDeg": [0, 0, 0], "scale": 1.0}, actor=self.actor)

            part_unaligned = self._attach_step(self._make_part("P3"), "p3.step", f"STEP-P3-{self.token}".encode())
            part_nomodel = self._make_part("P4")

            device_pairs = [
                (dev_glb["id"], dev_glb["revision_id"]),
                (dev_noglb["id"], dev_noglb["revision_id"]),
                (dev_nomodel["id"], dev_nomodel["revision_id"]),
                (dev_inactive["id"], dev_inactive["revision_id"]),
                (part_glb["id"], part_glb["revision_id"]),
                (dev_glb["id"], "rev-missing"),
                ("comp-missing", "rev-missing"),
            ]
            batched_devs = rel.device_models(device_pairs)
            for pair in device_pairs:
                self.assertEqual(batched_devs[pair], rel.device_model(*pair), f"device mismatch for {pair}")
            self.assertIsNotNone(batched_devs[(dev_glb["id"], dev_glb["revision_id"])]["glb"])
            self.assertEqual(batched_devs[(dev_glb["id"], dev_glb["revision_id"])]["alignment"]["offsetMm"], [1.0, 2.0, 3.0])
            self.assertIsNone(batched_devs[(dev_noglb["id"], dev_noglb["revision_id"])]["glb"])
            self.assertIsNone(batched_devs[(dev_nomodel["id"], dev_nomodel["revision_id"])])
            self.assertIsNone(batched_devs[(dev_inactive["id"], dev_inactive["revision_id"])])
            self.assertIsNone(batched_devs[(part_glb["id"], part_glb["revision_id"])])
            self.assertIsNone(batched_devs[(dev_glb["id"], "rev-missing")])
            self.assertIsNone(batched_devs[("comp-missing", "rev-missing")])

            mpns = [
                part_glb["mpn"],
                f"  {part_glb['mpn'].lower()}  ",
                part_noglb["mpn"],
                part_unaligned["mpn"],
                part_nomodel["mpn"],
                f"MISSING-{self.token}",
            ]
            batched_mates = rel.mating_models(mpns)
            for mpn in mpns:
                self.assertEqual(batched_mates[mpn], rel.mating_model(mpn), f"mate mismatch for {mpn}")
            self.assertIsNotNone(batched_mates[part_glb["mpn"]]["glb"])
            self.assertEqual(batched_mates[part_glb["mpn"]], batched_mates[f"  {part_glb['mpn'].lower()}  "])
            self.assertIsNone(batched_mates[part_noglb["mpn"]]["glb"])
            self.assertEqual(batched_mates[part_noglb["mpn"]]["componentId"], part_noglb["id"])
            self.assertIsNone(batched_mates[part_unaligned["mpn"]])
            self.assertIsNone(batched_mates[part_nomodel["mpn"]])
            self.assertIsNone(batched_mates[f"MISSING-{self.token}"])
