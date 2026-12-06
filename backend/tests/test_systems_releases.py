"""System releases and nesting (P1-07, design note §8): numbered frozen snapshots,
the blockers that refuse one, and the cycle guard on package ops.

The engine is ``prism-kicad system``; these tests check the wiring around it
through :class:`support.system_engine.FakeEngine`.
"""

from __future__ import annotations

import sys
import unittest
from pathlib import Path
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.core import errors  # noqa: E402
from app.services import event_log  # noqa: E402
from app.services.workspace_schema_migrations import WORKSPACE_LEDGER  # noqa: E402
from app.systems import engine as system_engine, store as system_store  # noqa: E402
from support.postgres import requires_scratch_postgres, scratch_schema  # noqa: E402
from support.system_engine import FakeEngine  # noqa: E402

try:
    from fastapi import FastAPI
    from fastapi.testclient import TestClient

    HAS_TEST_CLIENT = True
except RuntimeError:  # pragma: no cover - httpx missing
    HAS_TEST_CLIENT = False

ACTOR = "designer@example.com"
NOW = "2026-12-03T00:00:00+00:00"


def package(system_id: str, number: int, occ: str = "pkg") -> dict:
    return {"op": "add-occurrence", "id": occ, "name": occ.upper(), "kind": "package",
            "source": {"systemId": system_id, "release": number}}


class ResolvedTests(unittest.TestCase):
    def test_a_release_pins_full_commits_and_drops_follow(self) -> None:
        document = {"occurrences": [
            {"id": "obc", "kind": "board", "source": {"projectId": "p1", "commit": "0123abc", "follow": True}},
            {"id": "old", "kind": "board", "source": {"projectId": "gone", "commit": "4567def"}},
            {"id": "imu", "kind": "device", "source": {"componentId": "c1", "revisionId": "r1"}}]}
        full = {"p1": "0123abc" + "0" * 33}
        exact = system_engine.resolved(document, lambda project, commit: full.get(project))
        self.assertEqual(exact[0]["source"], {"projectId": "p1", "commit": full["p1"]})
        self.assertEqual(exact[1]["source"]["commit"], "4567def")
        self.assertEqual(exact[2], {"id": "imu", "kind": "device",
                                    "source": {"componentId": "c1", "revisionId": "r1"}})

    def test_a_frozen_scene_names_the_exact_sources(self) -> None:
        scene = {"root": "obc", "occurrences": [
            {"occ": "obc", "kind": "board", "source": {"projectId": "p1", "commit": "0123abc"}, "placedBy": "root"},
            {"occ": "pkg", "kind": "package", "source": {"systemId": "s", "release": 2}, "placedBy": "unplaced"}]}
        exact = [{"id": "obc", "kind": "board", "source": {"projectId": "p1", "commit": "0123abc" + "0" * 33}}]
        pinned = system_engine.pinned_scene(scene, exact)
        self.assertEqual(pinned["occurrences"][0]["source"]["commit"], "0123abc" + "0" * 33)
        self.assertEqual(pinned["occurrences"][1]["source"], {"systemId": "s", "release": 2})
        self.assertEqual(pinned["root"], "obc")
        self.assertIsNone(system_engine.pinned_scene(None, exact))

    def test_a_stored_release_carries_what_it_contains(self) -> None:
        self.assertEqual(system_engine.release_exports({"exports": []}, ["b", "a", "b"]),
                         {"exports": [], "contains": ["a", "b"]})

    def test_a_stored_release_carries_its_frozen_body_boxes(self) -> None:
        boxes = [{"minMm": [0, 0, -1.6], "maxMm": [10, 20, 0]}]
        made = system_engine.release_exports({"exports": []}, (), {"root": "a", "bodyBoxesMm": boxes})
        self.assertEqual(made["bodyBoxesMm"], boxes)
        self.assertNotIn("bodyBoxesMm", system_engine.release_exports({"exports": []}, (), {"root": "a"}))

    def test_an_older_release_gets_its_port_path_from_the_stored_view(self) -> None:
        view = {"occurrences": [{"id": "pcu", "name": "PCU"}],
                "exports": [{"id": "x1", "name": "P1", "end": {"occ": "pcu", "conn": "J1"}},
                            {"id": "x2", "name": "P2", "end": {"occ": "pcu", "conn": "J2"}, "path": ["PCU", "SOM"]}]}
        exports = system_engine.release_exports(view)["exports"]
        self.assertEqual([e["path"] for e in exports], [["PCU"], ["PCU", "SOM"]])


class _Postgres(unittest.TestCase):
    def setUp(self) -> None:
        self.scratch = scratch_schema(self, "system_releases", ledgers=(WORKSPACE_LEDGER,))
        patcher = patch.object(event_log, "connect", self.scratch.connection)
        patcher.start()
        self.addCleanup(patcher.stop)
        self.fake = FakeEngine()
        self.store = system_store.SystemStore(self.scratch.connection, run_engine=self.fake)

        def read_release(system_id: str, number: int):
            with self.scratch.connect() as conn:
                row = conn.execute("SELECT view, contains FROM ws_system_releases WHERE system_id = %s AND number = %s",
                                   (system_id, number)).fetchone()
            return None if row is None else {"view": row["view"], "contains": list(row["contains"])}

        self.engine = system_engine.Engine(
            read_board=lambda project, commit: ({}, {}),
            read_catalog=lambda mpns, devices: {"parts": {}, "devices": {}, "pairs": {}},
            read_release=read_release, run=self.fake)

    def create(self, name: str = "S") -> str:
        return self.store.create("designer", name=name, folder_id=None, actor=ACTOR, actor_type="session")["id"]

    def apply(self, system_id: str, ops: list) -> dict:
        return self.store.apply("designer", system_id, ops, expected_revision=None, dry_run=False, actor=ACTOR,
                                actor_type="session", now=NOW)

    def release(self, system_id: str, label: str = "", revision: int | None = None) -> dict:
        return self.store.release("designer", system_id, label=label, expected_revision=revision, engine=self.engine,
                                  actor=ACTOR, actor_type="agent", resolve_commit=lambda project, commit: None)


@requires_scratch_postgres("system release tests")
class SystemReleaseStoreTests(_Postgres):
    def test_releases_are_numbered_frozen_audited_and_announced(self) -> None:
        inner, system_id = self.create("inner"), self.create()
        self.release(inner)
        self.apply(system_id, [package(inner, 1)])
        first = self.release(system_id, " first ", revision=2)
        self.assertEqual((first["number"], first["label"], first["revision"], first["contains"]),
                         (1, "first", 2, [inner]))
        second = self.release(system_id)
        self.assertEqual(second["number"], 2)
        listed = self.store.releases("designer", system_id)
        self.assertEqual([r["number"] for r in listed], [2, 1])
        with self.scratch.connect() as conn:
            row = conn.execute("SELECT document, resolved FROM ws_system_releases WHERE system_id = %s AND number = 1",
                               (system_id,)).fetchone()
            kinds = [r["kind"] for r in conn.execute(
                "SELECT kind FROM ws_system_events WHERE system_id = %s ORDER BY id", (system_id,)).fetchall()]
        self.assertEqual(row["document"]["occurrences"][0]["id"], "pkg")
        self.assertEqual(row["resolved"], [{"id": "pkg", "kind": "package",
                                            "source": {"systemId": inner, "release": 1}}])
        self.assertEqual(kinds, ["created", "ops", "released", "released"])
        events = [e for e in event_log.list_after(0, role="designer", is_admin=False, topics=None, limit=50)[0]
                  if e["kind"] == system_store.EVENT_RELEASED and e["payload"]["systemId"] == system_id]
        self.assertEqual([e["payload"]["number"] for e in events], [1, 2])

    def test_a_release_freezes_its_scene_and_reads_it_back(self) -> None:
        inner, system_id = self.create("inner"), self.create()
        self.release(inner)
        self.assertEqual(self.store.release_scene("designer", inner, 1),
                         {"systemId": inner, "number": 1, "scene": None})
        self.apply(system_id, [package(inner, 1)])
        self.store.release("designer", system_id, label="", expected_revision=None, engine=self.engine,
                           actor=ACTOR, actor_type="agent",
                           resolve_commit=lambda project, commit: commit + "0" * 33)
        read = self.store.release_scene("designer", system_id, 1)
        scene = read["scene"]
        self.assertEqual(scene["root"], "pkg")
        self.assertEqual(scene["occurrences"][0]["kind"], "package")
        self.assertEqual(scene["occurrences"][0]["source"], {"systemId": inner, "release": 1})
        self.assertEqual(len(scene["occurrences"][0]["pose"]["matrix"]), 16)
        self.assertIsNone(self.store.release_scene("designer", system_id, 9))

    def test_a_stale_revision_is_refused(self) -> None:
        system_id = self.create()
        with self.assertRaises(system_store.StaleSystem):
            self.release(system_id, revision=7)

    def test_open_errors_block_a_release(self) -> None:
        system_id = self.create()
        self.apply(system_id, [package("sys_gone", 1)])
        with self.assertRaises(system_store.ReleaseBlocked) as blocked:
            self.release(system_id)
        self.assertEqual([b["reason"] for b in blocked.exception.body()["blockers"]], ["errors"])
        self.assertEqual(self.store.releases("designer", system_id), [])

    def test_a_system_cannot_contain_itself_at_any_depth(self) -> None:
        inner, outer, top = self.create("inner"), self.create("outer"), self.create("top")
        self.release(inner)
        self.apply(outer, [package(inner, 1)])
        self.assertEqual(self.release(outer)["contains"], [inner])
        self.apply(top, [package(outer, 1)])
        self.assertEqual(self.release(top)["contains"], sorted([inner, outer]))
        for system_id, ops in ((inner, [package(inner, 1)]), (inner, [package(top, 1)]),
                               (outer, [package(top, 1, "top")])):
            with self.assertRaises(errors.Invalid) as refused:
                self.apply(system_id, ops)
            self.assertEqual(refused.exception.body()["refused"]["reason"], "cycle")
        sent = self.fake.operations("apply")[-1]["nesting"]
        self.assertEqual(sent, {"system": outer, "containing": [f"{top}@1"]})


@requires_scratch_postgres("system release route tests")
@unittest.skipUnless(HAS_TEST_CLIENT, "fastapi test client unavailable")
class SystemReleaseRouteTests(_Postgres):
    def setUp(self) -> None:
        super().setUp()
        from app.api import systems as systems_api
        from app.core.security import AuthenticatedUser, require_designer, require_viewer

        app = FastAPI()
        errors.install_error_handlers(app)
        app.include_router(systems_api.router)
        user = AuthenticatedUser(email=ACTOR, name="D", role="designer")
        app.dependency_overrides[require_viewer] = lambda: user
        app.dependency_overrides[require_designer] = lambda: user
        for name, value in (("_store", self.store), ("_engine", self.engine)):
            patcher = patch.object(systems_api, name, value)
            patcher.start()
            self.addCleanup(patcher.stop)
        self.client = TestClient(app)

    def test_release_and_list_through_the_etag(self) -> None:
        created = self.client.post("/api/systems", json={"name": "S"})
        url = f"/api/systems/{created.json()['id']}/releases"
        self.assertEqual(self.client.post(url, json={"label": "r"}).status_code, 428)
        with patch.object(system_store, "full_commit", lambda project, commit: None):
            made = self.client.post(url, json={"label": "r"}, headers={"If-Match": created.headers["ETag"]})
        self.assertEqual(made.status_code, 201)
        self.assertEqual((made.json()["number"], made.json()["label"], made.json()["exports"]), (1, "r", []))
        listed = self.client.get(url).json()["items"]
        self.assertEqual([r["number"] for r in listed], [1])
        latest = next(s for s in self.client.get("/api/systems").json()["items"] if s["id"] == created.json()["id"])
        self.assertEqual((latest["latestRelease"]["number"], latest["latestRelease"]["label"]), (1, "r"))

    def test_a_blocked_release_is_a_422_with_its_blockers(self) -> None:
        created = self.client.post("/api/systems", json={"name": "S"})
        system_id = created.json()["id"]
        applied = self.client.post(f"/api/systems/{system_id}/ops", json={"ops": [package("sys_gone", 1)]},
                                   headers={"If-Match": created.headers["ETag"]})
        blocked = self.client.post(f"/api/systems/{system_id}/releases", json={},
                                   headers={"If-Match": applied.headers["ETag"]})
        self.assertEqual(blocked.status_code, 422)
        self.assertEqual(blocked.json()["code"], "system_release_blocked")
        self.assertEqual([b["reason"] for b in blocked.json()["blockers"]], ["errors"])


if __name__ == "__main__":
    unittest.main()
