"""System Builder V4 systems store and routes: visibility, guarded ops, dry runs, audit, events (P1-04).

The engine is ``prism-kicad system``; these tests check the wiring around it
through :class:`support.system_engine.FakeEngine` (P1-17).
"""

from __future__ import annotations

import json
import sys
import unittest
import uuid
from pathlib import Path
from unittest.mock import patch

from psycopg.types.json import Jsonb

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.core import errors  # noqa: E402
from app.services import event_log  # noqa: E402
from app.services.workspace_schema_migrations import WORKSPACE_LEDGER  # noqa: E402
from app.systems import store as system_store  # noqa: E402
from support.postgres import requires_scratch_postgres, scratch_schema, seed_folder  # noqa: E402
from support.system_engine import FakeEngine  # noqa: E402

try:
    from fastapi import FastAPI
    from fastapi.testclient import TestClient

    HAS_TEST_CLIENT = True
except RuntimeError:  # pragma: no cover - httpx missing
    HAS_TEST_CLIENT = False

ACTOR = "designer@example.com"
COMMIT = "0123abcd"
ADD_BOARD = {"op": "add-occurrence", "id": "obc", "name": "OBC", "kind": "board",
             "source": {"projectId": "p1", "commit": COMMIT}}
NOW = "2026-12-03T00:00:00+00:00"


class _Postgres(unittest.TestCase):
    def setUp(self) -> None:
        self.scratch = scratch_schema(self, "systems", ledgers=(WORKSPACE_LEDGER,))
        patcher = patch.object(event_log, "connect", self.scratch.connection)
        patcher.start()
        self.addCleanup(patcher.stop)
        self.engine = FakeEngine()
        self.store = system_store.SystemStore(self.scratch.connection, run_engine=self.engine)
        self.admin_folder = f"admins-{uuid.uuid4().hex[:6]}"
        seed_folder(self.scratch.conn, self.admin_folder, allowed_roles=["admin"], visibility_mode="roles")
        self.scratch.conn.commit()

    def apply(self, system_id: str, ops: list, *, revision: int | None = None, dry_run: bool = False,
              role: str = "designer") -> dict:
        return self.store.apply(role, system_id, ops, expected_revision=revision, dry_run=dry_run, actor=ACTOR,
                                actor_type="session", now=NOW)

    def audit(self, system_id: str) -> list[tuple[int, str]]:
        with self.scratch.connect() as conn:
            rows = conn.execute("SELECT revision, kind FROM ws_system_events WHERE system_id = %s ORDER BY id",
                                (system_id,)).fetchall()
        return [(row["revision"], row["kind"]) for row in rows]


@requires_scratch_postgres("systems store tests")
class SystemStoreTests(_Postgres):
    def test_create_starts_at_revision_one_with_an_empty_document(self) -> None:
        system = self.store.create("designer", name=" Openswitch ", folder_id=None, actor=ACTOR, actor_type="session")
        self.assertTrue(system["id"].startswith("sys_"))
        self.assertEqual((system["name"], system["revision"]), ("Openswitch", 1))
        self.assertEqual(system["etag"], f'"system:{system["id"]}:1"')
        self.assertEqual(system["document"]["schema"], "prism.system.v4")
        self.assertEqual(self.audit(system["id"]), [(1, "created")])

    def test_folder_visibility_decides_who_sees_a_system(self) -> None:
        hidden = self.store.create("admin", name="Secret", folder_id=self.admin_folder, actor=ACTOR,
                                   actor_type="session")
        self.store.create("designer", name="Open", folder_id=None, actor=ACTOR, actor_type="session")
        self.assertEqual([s["name"] for s in self.store.list("designer")], ["Open"])
        self.assertEqual([s["name"] for s in self.store.list("admin")], ["Open", "Secret"])
        with self.assertRaises(system_store.SystemNotFound):
            self.store.read("designer", hidden["id"])
        with self.assertRaises(errors.NotFound):
            self.store.create("designer", name="X", folder_id=self.admin_folder, actor=ACTOR, actor_type="session")

    def test_parents_are_the_visible_systems_that_place_it_with_their_pin_order(self) -> None:
        inner = self.store.create("designer", name="EPS", folder_id=None, actor=ACTOR, actor_type="session")
        top = self.store.create("designer", name="Top", folder_id=None, actor=ACTOR, actor_type="session")
        bare = self.store.create("designer", name="Bare", folder_id=None, actor=ACTOR, actor_type="session")
        hidden = self.store.create("admin", name="Secret", folder_id=self.admin_folder, actor=ACTOR,
                                   actor_type="session")
        package = lambda occ: {"id": occ, "name": occ.upper(), "kind": "package",
                               "source": {"systemId": inner["id"], "release": 1}}
        ports = {"left": ["PWR"], "right": ["CAN", "DBG"]}
        documents = {top["id"]: {"occurrences": [package("eps")], "layout": {"eps": {"x": 0, "y": 0, "ports": ports}}},
                     bare["id"]: {"occurrences": [package("eps")]},
                     hidden["id"]: {"occurrences": [package("eps")]}}
        with self.scratch.connect() as conn:
            for system_id, document in documents.items():
                conn.execute("UPDATE ws_systems SET document = document || %s WHERE id = %s",
                             (Jsonb(document), system_id))
            conn.commit()
        self.assertEqual(self.store.parents("designer", inner["id"]), [
            {"systemId": bare["id"], "name": "Bare", "occurrence": "eps", "ports": None},
            {"systemId": top["id"], "name": "Top", "occurrence": "eps", "ports": ports},
        ])
        self.assertEqual(len(self.store.parents("admin", inner["id"])), 3)
        self.assertEqual(self.store.parents("designer", top["id"]), [])

    def test_ops_bump_the_revision_audit_the_batch_and_announce_it(self) -> None:
        system = self.store.create("designer", name="S", folder_id=None, actor=ACTOR, actor_type="session")
        result = self.apply(system["id"], [ADD_BOARD], revision=1)
        self.assertEqual((result["revision"], result["changed"], result["dryRun"]), (2, True, False))
        self.assertEqual(self.store.read("designer", system["id"])["document"]["occurrences"][0]["id"], "obc")
        self.assertEqual(self.audit(system["id"]), [(1, "created"), (2, "ops")])
        events, _cursor = event_log.list_after(0, role="designer", is_admin=False, topics=None, limit=50)
        revised = [e for e in events if e["kind"] == "system.revised"]
        self.assertEqual(revised[0]["payload"], {"systemId": system["id"], "revision": 2})

    def test_events_of_a_hidden_system_are_not_listed(self) -> None:
        hidden = self.store.create("admin", name="Secret", folder_id=self.admin_folder, actor=ACTOR,
                                   actor_type="session")
        self.apply(hidden["id"], [ADD_BOARD], role="admin")
        listed = lambda role: [e for e in event_log.list_after(0, role=role, is_admin=False, topics=None, limit=50)[0]
                               if e["kind"] == "system.revised"]
        self.assertEqual(listed("designer"), [])
        self.assertEqual(len(listed("admin")), 1)

    def test_a_stale_revision_is_refused_with_the_current_etag(self) -> None:
        system = self.store.create("designer", name="S", folder_id=None, actor=ACTOR, actor_type="session")
        self.apply(system["id"], [ADD_BOARD], revision=1)
        with self.assertRaises(system_store.StaleSystem) as raised:
            self.apply(system["id"], [{"op": "rename-occurrence", "id": "obc", "name": "X"}], revision=1)
        self.assertEqual(raised.exception.headers["ETag"], f'"system:{system["id"]}:2"')

    def test_a_dry_run_and_an_unchanged_batch_store_nothing(self) -> None:
        system = self.store.create("designer", name="S", folder_id=None, actor=ACTOR, actor_type="session")
        dry = self.apply(system["id"], [ADD_BOARD], revision=1, dry_run=True)
        self.assertEqual((dry["revision"], dry["dryRun"], dry["changed"]), (1, True, True))
        self.assertEqual(dry["document"]["occurrences"][0]["id"], "obc")
        self.assertEqual(self.store.read("designer", system["id"])["document"]["occurrences"], [])
        same = self.apply(system["id"], [{"op": "restore-suggestion", "key": "sug:a~b"}], revision=1)
        self.assertEqual((same["revision"], same["changed"]), (1, False))
        self.assertEqual(self.audit(system["id"]), [(1, "created")])

    def test_a_refused_op_names_its_index(self) -> None:
        system = self.store.create("designer", name="S", folder_id=None, actor=ACTOR, actor_type="session")
        with self.assertRaises(errors.Invalid) as raised:
            self.apply(system["id"], [ADD_BOARD, {"op": "remove-occurrence", "id": "ghost"}])
        self.assertEqual(raised.exception.code, "op_refused")
        self.assertEqual(raised.exception.extra["refused"]["index"], 1)
        self.assertEqual(self.store.read("designer", system["id"])["revision"], 1)

    def test_delete_hides_the_system_and_is_guarded(self) -> None:
        system = self.store.create("designer", name="S", folder_id=None, actor=ACTOR, actor_type="session")
        with self.assertRaises(system_store.StaleSystem):
            self.store.delete("designer", system["id"], expected_revision=4, actor=ACTOR, actor_type="session")
        self.store.delete("designer", system["id"], expected_revision=1, actor=ACTOR, actor_type="session")
        self.assertEqual(self.store.list("designer"), [])
        self.assertEqual(self.audit(system["id"]), [(1, "created"), (1, "deleted")])


@requires_scratch_postgres("systems route tests")
@unittest.skipUnless(HAS_TEST_CLIENT, "fastapi.testclient is required")
class SystemRouteTests(_Postgres):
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
        from app.services.design_bundle.errors import DesignDataPending, install_handlers
        from app.systems import engine as system_engine

        install_handlers(app)

        def pending_board(project: str, commit: str):
            raise DesignDataPending(["projections/system-interface.json"])

        engine = system_engine.Engine(read_board=pending_board,
                                      read_catalog=lambda mpns, devices: {"parts": {}, "devices": {}, "pairs": {}},
                                      read_release=lambda system_id, number: None, run=self.engine)
        for name, value in (("_store", self.store), ("_engine", engine)):
            patcher = patch.object(systems_api, name, value)
            patcher.start()
            self.addCleanup(patcher.stop)
        self.client = TestClient(app)

    def test_create_read_and_apply_through_the_etag(self) -> None:
        created = self.client.post("/api/systems", json={"name": "S"})
        self.assertEqual(created.status_code, 201)
        system_id, etag = created.json()["id"], created.headers["ETag"]
        self.assertEqual(self.client.get(f"/api/systems/{system_id}").headers["ETag"], etag)
        self.assertNotIn("document", self.client.get("/api/systems").json()["items"][0])

        missing = self.client.post(f"/api/systems/{system_id}/ops", json={"ops": [ADD_BOARD]})
        self.assertEqual(missing.status_code, 428)
        applied = self.client.post(f"/api/systems/{system_id}/ops", json={"ops": [ADD_BOARD]},
                                   headers={"If-Match": etag})
        self.assertEqual((applied.status_code, applied.json()["revision"]), (200, 2))
        stale = self.client.post(f"/api/systems/{system_id}/ops", json={"ops": [ADD_BOARD]},
                                 headers={"If-Match": etag})
        self.assertEqual(stale.status_code, 412)
        self.assertEqual(stale.headers["ETag"], applied.headers["ETag"])

    def test_a_refused_op_is_a_422_with_its_reason(self) -> None:
        created = self.client.post("/api/systems", json={"name": "S"})
        response = self.client.post(f"/api/systems/{created.json()['id']}/ops",
                                    json={"ops": [{"op": "rename-occurrence", "id": "nope", "name": "N"}],
                                          "dryRun": True},
                                    headers={"If-Match": created.headers["ETag"]})
        self.assertEqual(response.status_code, 422)
        self.assertEqual(response.json()["refused"]["reason"], "not-found")

    def test_a_batch_that_connects_sends_its_sources_for_the_mount_check(self) -> None:
        created = self.client.post("/api/systems", json={"name": "S"})
        system_id, etag = created.json()["id"], created.headers["ETag"]
        self.client.post(f"/api/systems/{system_id}/ops", json={"ops": [ADD_BOARD], "dryRun": True},
                         headers={"If-Match": etag})
        connect = {"op": "connect", "id": "m1", "kind": "b2b", "a": {"occ": "obc", "conn": "J1"},
                   "b": {"occ": "obc", "conn": "J2"}}
        self.client.post(f"/api/systems/{system_id}/ops", json={"ops": [ADD_BOARD, connect], "dryRun": True},
                         headers={"If-Match": etag})
        self.client.post(f"/api/systems/{system_id}/ops",
                         json={"ops": [ADD_BOARD, {"op": "accept-suggestions", "all": True}], "dryRun": True},
                         headers={"If-Match": etag})
        plain, connecting, accepting = self.engine.operations("apply")
        self.assertNotIn("sources", plain)
        self.assertEqual(list(connecting["sources"]["boards"]), [f"p1@{COMMIT}"])
        self.assertEqual(list(accepting["sources"]["boards"]), [f"p1@{COMMIT}"])

    def test_view_is_202_while_a_board_is_pending(self) -> None:
        created = self.client.post("/api/systems", json={"name": "S"})
        system_id, etag = created.json()["id"], created.headers["ETag"]
        empty = self.client.get(f"/api/systems/{system_id}/view")
        self.assertEqual((empty.status_code, empty.json()["status"], empty.json()["counts"]["error"]), (200, "ready", 0))
        applied = self.client.post(f"/api/systems/{system_id}/ops", json={"ops": [ADD_BOARD]}, headers={"If-Match": etag})
        view = self.client.get(f"/api/systems/{system_id}/view")
        self.assertEqual((view.status_code, view.headers["Retry-After"]), (202, "3"))
        self.assertEqual(view.headers["ETag"], applied.headers["ETag"])
        self.assertEqual([f["key"] for f in view.json()["findings"]], ["source.pending:obc"])
        self.assertEqual(self.client.get(f"/api/systems/{system_id}/view", params={"severity": "error"}).json()["findings"],
                         [])
        sent = self.engine.operations("view")[-1]
        self.assertEqual(sent["filter"], {"severity": "error"})
        self.assertEqual(sent["sources"]["boards"], {f"p1@{COMMIT}": {"status": "pending"}})
        missing = self.client.get(f"/api/systems/{system_id}/trace", params={"pin": "obc/J1/1"})
        self.assertEqual(missing.status_code, 404)
        self.assertEqual(self.engine.operations("trace")[-1]["pin"], "obc/J1/1")
        parts = self.client.get(f"/api/systems/{system_id}/occurrences/obc/parts")
        self.assertEqual(parts.status_code, 200, parts.text)
        self.assertEqual({k: parts.json()[k] for k in ("occurrence", "status", "items")},
                         {"occurrence": "obc", "status": "pending", "items": []})
        unknown = self.client.get(f"/api/systems/{system_id}/occurrences/nope/parts")
        self.assertEqual((unknown.status_code, unknown.json()["code"]), (404, "system_occurrence_not_found"))

    def test_the_list_shows_counts_of_a_view_at_this_revision(self) -> None:
        created = self.client.post("/api/systems", json={"name": "S"})
        system_id, etag = created.json()["id"], created.headers["ETag"]

        def listed() -> dict:
            return next(s for s in self.client.get("/api/systems").json()["items"] if s["id"] == system_id)

        self.assertEqual((listed()["counts"], listed()["latestRelease"]), (None, None))
        self.client.get(f"/api/systems/{system_id}/view", params={"severity": "error"})
        self.assertIsNone(listed()["counts"])
        self.client.get(f"/api/systems/{system_id}/view")
        self.assertEqual(listed()["counts"]["error"], 0)
        self.client.post(f"/api/systems/{system_id}/ops", json={"ops": [ADD_BOARD]}, headers={"If-Match": etag})
        self.assertIsNone(listed()["counts"])
        self.client.get(f"/api/systems/{system_id}/view")
        self.assertIsNone(listed()["counts"])

    def test_a_dry_run_returns_the_view_delta(self) -> None:
        created = self.client.post("/api/systems", json={"name": "S"})
        package = {"op": "add-occurrence", "id": "pkg", "name": "PKG", "kind": "package",
                   "source": {"systemId": "sys_gone", "release": 1}}
        dry = self.client.post(f"/api/systems/{created.json()['id']}/ops", json={"ops": [package], "dryRun": True},
                               headers={"If-Match": created.headers["ETag"]})
        self.assertEqual(dry.status_code, 200)
        delta = dry.json()["delta"]
        self.assertEqual([f["key"] for f in delta["findings"]["raised"]], ["source.failed:pkg"])
        self.assertEqual(delta["counts"]["after"]["error"], 1)
        sent = self.engine.operations("view")[-1]
        self.assertEqual(json.loads(sent["baseline"])["occurrences"], [])
        self.assertEqual(sent["sources"]["releases"], {})
        applied = self.client.post(f"/api/systems/{created.json()['id']}/ops", json={"ops": [package]},
                                   headers={"If-Match": created.headers["ETag"]})
        self.assertIsNone(applied.json()["delta"])

    def test_changes_lists_nothing_for_unfollowed_sources(self) -> None:
        created = self.client.post("/api/systems", json={"name": "S"})
        response = self.client.get(f"/api/systems/{created.json()['id']}/changes")
        self.assertEqual((response.status_code, response.json()["changes"]), (200, []))
        self.assertEqual(response.headers["ETag"], created.headers["ETag"])

    def test_delete_needs_the_etag(self) -> None:
        created = self.client.post("/api/systems", json={"name": "S"})
        url = f"/api/systems/{created.json()['id']}"
        self.assertEqual(self.client.delete(url).status_code, 428)
        self.assertEqual(self.client.delete(url, headers={"If-Match": created.headers["ETag"]}).status_code, 204)
        self.assertEqual(self.client.get(url).status_code, 404)



class CatalogFactsTests(unittest.TestCase):
    def test_a_device_connector_keeps_its_mating_parts(self) -> None:
        from app.systems.engine import catalog_facts

        device = {"found": True, "isDevice": True, "interface": {"connectors": [
            {"name": "P1", "part": "DF40-80", "matingParts": ["DF40-80R", "DF40-80S"], "pins": [], "pads": []},
            {"name": "P2", "pins": [], "pads": []}]}}
        connectors = catalog_facts({"devices": {"c|r": device}})["devices"]["c|r"]["connectors"]
        self.assertEqual(connectors[0]["matingParts"], ["DF40-80R", "DF40-80S"])
        self.assertNotIn("matingParts", connectors[1])

    def test_a_part_keeps_the_harness_facts_the_engine_reads(self) -> None:
        from app.systems.engine import catalog_facts

        part = {"componentId": "h", "mpn": "HSG-1", "harness": {"role": "housing", "cavities": 4, "odMm": 3.0,
                                                                  "contactFamily": "F", "shielded": True, "notes": "ignore"}}
        facts = catalog_facts({"parts": {"hsg-1": part}, "contacts": {"f": ["CT-1"]}})
        self.assertEqual(facts["parts"]["hsg-1"]["harness"],
                         {"role": "housing", "cavities": 4, "contactFamily": "F", "odMm": 3.0, "shielded": True})
        self.assertEqual(facts["contacts"], {"f": ["CT-1"]})
        self.assertNotIn("contacts", catalog_facts({}))

    def test_harness_mpns_are_the_parts_ends_and_patches_name(self) -> None:
        from app.systems.engine import harness_mpns

        document = {"harnesses": [{"ends": [{"housing": "HSG-1", "contact": "CT-1", "contacts": {"2": "CT-2"},
                                             "accessories": [{"kind": "boot", "mpn": "BT-1"}]}, {}],
                                   "nodes": [{"plug": "P-1", "receptacle": "R-1"}, {"kind": "breakout"},
                                             {"kind": "splice", "mpn": "SP-1"}],
                                   "bundles": [{"covering": {"kind": "sleeve", "mpn": "SL-1"}},
                                               {"covering": {"kind": "tape"}}, {}],
                                   "wires": [{"type": "W-26"}, {"type": None}, {}]}]}
        self.assertEqual(harness_mpns(document),
                         ["BT-1", "CT-1", "CT-2", "HSG-1", "P-1", "R-1", "SL-1", "SP-1", "W-26"])
        self.assertEqual(harness_mpns({}), [])


class PlacedTests(unittest.TestCase):
    def test_harness_wiring_ops_read_the_boards(self) -> None:
        from app.systems.document import placed

        document = {"occurrences": [{"id": "a", "kind": "board", "source": {"projectId": "p", "commit": "c"}}]}
        for op in ("autowire", "colour-wires", "connect"):
            self.assertEqual(placed(document, [{"op": op}]), {"occurrences": document["occurrences"]}, op)
        self.assertIsNone(placed(document, [{"op": "add-harness", "id": "h1", "name": "H"}]))


if __name__ == "__main__":
    unittest.main()
