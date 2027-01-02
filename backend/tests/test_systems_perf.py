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
from app.systems import document as system_document, scene as system_scene
from app.systems.engine import Engine
from app.systems.models import SystemModels
from app.systems.store import SystemStore
from app.systems.worker import SystemWorker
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
            (system_scene, "device_model", lambda component, revision, *, requested_by: {"status": "ready", "model": None}),
            (system_scene, "mating_model", lambda mpn, *, requested_by: {"status": "ready", "model": None, "matrixMm": None}),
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
        calls = 0
        pending = True

        def read_parts(project: str, commit: str) -> Path | None:
            nonlocal calls
            calls += 1
            if pending:
                raise DesignDataPending(["viewer/models/components.glb"])
            return None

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

        # While tall parts are pending, GET /view returns 202 with Retry-After and does not cache.
        first = client.get(f"/api/systems/{system['id']}/view")
        self.assertEqual(first.status_code, 202, first.text)
        self.assertEqual(first.json()["status"], "pending")
        self.assertIsNotNone(first.json()["retryAfterSeconds"])
        self.assertIn("retry-after", first.headers)
        self.assertEqual(calls, 1)

        # Once terminal "no 3D model" (None), result [] is cached for full commits.
        pending = False
        second = client.get(f"/api/systems/{system['id']}/view")
        self.assertEqual(second.status_code, 200, second.text)
        self.assertEqual(second.json()["status"], "ready")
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


class DocumentPlacedNarrowingTests(unittest.TestCase):
    def _doc_40(self) -> dict:
        occs = [
            {"id": f"u{i}", "name": f"B{i}", "kind": "board", "source": {"projectId": f"p{i}", "commit": COMMIT_A}}
            for i in range(40)
        ]
        return {
            "occurrences": occs,
            "connections": [
                {"id": "l1", "kind": "link", "a": {"occ": "u0", "conn": "J1"}, "b": {"occ": "u1", "conn": "J1"}},
                {"id": "m1", "kind": "mate", "a": {"occ": "u2", "conn": "J1"}, "b": {"occ": "u3", "conn": "J1"}},
            ],
            "harnesses": [
                {"id": "h1", "name": "Main", "links": ["l1"], "ends": [
                    {"id": "c1", "occ": "u0", "conn": "J1"}, {"id": "c2", "occ": "u1", "conn": "J1"},
                ], "wires": []},
            ],
        }

    def test_placed_narrows_to_only_required_occurrences(self) -> None:
        doc = self._doc_40()
        # Link connect and empty add-harness need no board reads at all.
        self.assertIsNone(system_document.placed(doc, [
            {"op": "connect", "id": "l2", "kind": "link", "a": {"occ": "u4", "conn": "J1"}, "b": {"occ": "u5", "conn": "J1"}},
        ]))
        self.assertIsNone(system_document.placed(doc, [
            {"op": "add-harness", "id": "h2", "name": "Aux", "links": ["l1"]},
        ]))

        # Harness wire edit reads only the 2 boards on that harness's ends.
        wired = system_document.placed(doc, [
            {"op": "add-harness-items", "harness": "h1", "list": "wires", "items": [{"a": {"at": "c1", "cavity": "1"}, "b": {"at": "c2", "cavity": "1"}}]},
        ])
        assert wired is not None
        self.assertEqual([o["id"] for o in wired["occurrences"]], ["u0", "u1"])

        # Mate connect / set-stack-through reads only occurrences involved in mates.
        mated = system_document.placed(doc, [
            {"op": "connect", "id": "m2", "kind": "mate", "a": {"occ": "u4", "conn": "J1"}, "b": {"occ": "u5", "conn": "J1"}},
        ])
        assert mated is not None
        self.assertEqual([o["id"] for o in mated["occurrences"]], ["u2", "u3", "u4", "u5"])

        # accept-suggestions and accept-finding without fingerprint read all 40 occurrences.
        for op in ({"op": "accept-suggestions", "all": True}, {"op": "accept-finding", "key": "harness.no-gauge:h1", "note": "ok"}):
            whole = system_document.placed(doc, [op])
            assert whole is not None
            self.assertEqual(len(whole["occurrences"]), 40)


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
