"""Stored systems: edits save the working copy, only an export makes a revision, and nobody reads past their folders.

Needs PostgreSQL. ``support.system_engine`` answers for the engine, or runs the real one."""

from __future__ import annotations

import io
import json
import tempfile
import unittest
import zipfile
from pathlib import Path
from unittest.mock import patch

from fastapi import FastAPI
from fastapi.testclient import TestClient
from PIL import Image

from app.api import systems as systems_api, systems_assembly, systems_uploads
from app.core import errors
from app.core.security import AuthenticatedUser, require_designer, require_viewer
from app.services import event_log
from app.services.design_bundle.errors import DesignDataPending
from app.services.workspace_schema_migrations import WORKSPACE_LEDGER
from app.systems import addables, harness_files, pictures
from app.systems.cad_links import CadLinks, same_shape, shaped_in_prism
from app.systems.engine import Engine, OpRefused
from app.systems.store import (ExportBlocked, RevisionNotFound, StaleSystem, SystemInUse, SystemNotFound, SystemStore)
from support.postgres import requires_scratch_postgres, scratch_schema
from support.system_engine import REAL, FakeWorker

COMMIT_A, COMMIT_B = "a" * 40, "b" * 40
SECRET_NET = "SECRET_RAIL"


def _component(reference: str, nets: list[str]) -> dict:
    return {"reference": reference, "portKey": f"/{reference}", "memberKeys": [f"/{reference}"], "libId": "Conn:C",
            "footprint": "Conn:C", "value": "C", "mpn": None, "dnp": False, "candidate": True, "candidateReason": "refdes",
            "pins": [{"pad": str(i + 1), "nets": [n], "pcbNets": [n], "pinNames": [f"P{i + 1}"], "pinTypes": ["passive"],
                      "powerNet": False, "number": str(i + 1), "net": n} for i, n in enumerate(nets)],
            "geometry": None}


def board(occ: str, project: str, commit: str = COMMIT_A) -> dict:
    return {"op": "add-occurrence", "id": occ, "name": occ, "kind": "board",
            "source": {"projectId": project, "commit": commit}}


def package(occ: str, system_id: str, number: int) -> dict:
    return {"op": "add-occurrence", "id": occ, "name": occ, "kind": "package",
            "source": {"systemId": system_id, "revision": number}}


class StoreCase(unittest.TestCase):
    """A store with an open and a hidden project, and the stand-in engine."""

    def setUp(self) -> None:
        self.schema = scratch_schema(self, "systems", ledgers=(WORKSPACE_LEDGER,))
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name)
        self.pending: set[str] = set()
        self.nets = {"open": ["VBAT", "GND"], "secret": [SECRET_NET, "GND"]}
        self.worker = FakeWorker()
        self.addCleanup(self.worker.shutdown)
        self.store = SystemStore(self.schema.connection)
        self.harness_parts: list[list[str] | None] = []
        self.engine = Engine(read_board_paths=self._board, connect=self.schema.connection, worker=self.worker,
                             read_catalog=self._catalog)
        with self.schema.connection() as conn:
            conn.execute("INSERT INTO ws_folders (id, name, visibility_mode, allowed_roles, created_at, updated_at)"
                         " VALUES ('hidden', 'Hidden', 'roles', '[\"admin\"]'::jsonb, now(), now())")
            conn.execute("INSERT INTO ws_repositories (id, name, url, clone_path, cloned_at) VALUES ('r', 'r', 'u', 'c', now())")
            for project, folder in (("open", None), ("secret", "hidden")):
                conn.execute("INSERT INTO ws_projects (id, repo_id, name, relative_path, folder_id, registered_at, last_modified)"
                             " VALUES (%s, 'r', %s, %s, %s, now(), now())", (project, project, project, folder))

    def _catalog(self, mpns: list[str], devices: list, harness: list[str] | None) -> dict:
        self.harness_parts.append(harness)
        return {"parts": {}, "devices": {}, "pairs": {}}

    def _board(self, project_id: str, commit: str) -> tuple[Path, Path]:
        if project_id in self.pending:
            raise DesignDataPending(["projections/system-interface.json"])
        si, occ = self.root / f"{project_id}-{commit}.json", self.root / "occurrences.json"
        si.write_text(json.dumps({
            "schema": "prism.system_interface.v1", "projectId": project_id, "commit": commit,
            "extractor": {"version": "8", "kicadMonkeyVersion": "0"}, "hasPcb": False, "boardThicknessMm": None,
            "boardOutlineMm": None, "components": [_component("J1", self.nets[project_id])], "diagnostics": []}))
        occ.write_text(json.dumps({"schema": "prism.occurrences.a0", "sheets": [], "symbols": []}))
        return si, occ

    def make(self, name: str = "Avionics", *, folder: str | None = None, ops: list[dict] | None = None) -> dict:
        system = self.store.create("admin", name=name, folder_id=folder, actor="a@example.com", actor_type="session")
        return self.apply(system, *ops) if ops else system

    def apply(self, system: dict, *ops: dict, role: str = "admin", expected: int | None = None, dry_run: bool = False) -> dict:
        return self.store.apply(role, system["id"], list(ops), expected=expected, dry_run=dry_run, engine=self.engine,
                                actor="a@example.com", actor_type="session")

    def export(self, system: dict, *, role: str = "admin", label: str = "", expected: int | None = None) -> dict:
        return self.store.export(role, system["id"], label=label, expected=expected, engine=self.engine,
                                 actor="a@example.com", actor_type="session", resolve_commit=lambda project, commit: commit)

    def client(self, role: str) -> TestClient:
        app = FastAPI()
        errors.install_error_handlers(app)
        app.include_router(systems_api.router)
        app.include_router(systems_assembly.router)
        app.include_router(systems_uploads.router)
        user = AuthenticatedUser(email=f"{role}@example.com", name=role, role=role, session_id="s", user_id=role)
        app.dependency_overrides[require_viewer] = lambda: user
        app.dependency_overrides[require_designer] = lambda: user
        for name, value in (("_store", self.store), ("_engine", self.engine)):
            patcher = patch.object(systems_api, name, value)
            patcher.start()
            self.addCleanup(patcher.stop)
        return TestClient(app)


@requires_scratch_postgres("the system store tests")
class SystemStoreTests(StoreCase):
    def test_edits_never_make_a_revision(self) -> None:
        system = self.make(ops=[board("u1", "open")])
        after = self.apply(system, {"op": "rename-occurrence", "id": "u1", "name": "OBC"})
        self.assertNotEqual(after["etag"], system["etag"])
        self.assertIsNone(after["latestRevision"])
        self.assertTrue(after["unexportedChanges"])
        self.assertEqual(self.store.revisions("admin", system["id"]), [])
        first = self.export(system, label="PDR")
        self.assertEqual((first["number"], first["label"], first["created"]), (1, "PDR", True))
        read = self.store.read("admin", system["id"], engine=self.engine)
        self.assertEqual(read["latestRevision"]["number"], 1)
        self.assertFalse(read["unexportedChanges"])

    def test_exporting_unchanged_gives_the_same_revision(self) -> None:
        system = self.make(ops=[board("u1", "open")])
        self.export(system)
        moved = self.apply(system, {"op": "set-layout", "items": {"u1": {"x": 4, "y": 2}}})
        self.assertFalse(moved["unexportedChanges"])
        again = self.export(system, label="ignored")
        self.assertEqual((again["number"], again["created"], again["label"]), (1, False, ""))
        self.assertTrue(self.apply(system, {"op": "rename-occurrence", "id": "u1", "name": "OBC"})["unexportedChanges"])
        self.assertEqual(self.export(system)["number"], 2)
        frozen = self.store.revision("admin", system["id"], 1, engine=self.engine)
        self.assertEqual(frozen["document"]["occurrences"][0]["name"], "u1")

    def test_an_edit_during_an_export_refuses_it(self) -> None:
        system = self.make(ops=[board("u1", "open")])

        def edit_first(project: str, commit: str) -> str:
            self.apply(system, {"op": "rename-occurrence", "id": "u1", "name": "OBC"})
            return commit

        with self.assertRaises(StaleSystem):
            self.store.export("admin", system["id"], label="", expected=None, engine=self.engine, actor="a", actor_type="",
                              resolve_commit=edit_first)
        self.assertEqual(self.store.revisions("admin", system["id"]), [])

    def test_a_harness_reads_the_parts_it_names(self) -> None:
        system = self.make(ops=[board("u1", "open")])
        self.engine.view(system["document"], role="admin")
        self.assertIsNone(self.harness_parts[-1])
        ends = [{"id": "t1", "kind": "terminal", "part": "LUG-1", "accessories": [{"kind": "boot", "part": "BOOT-1"}]}]
        after = self.apply(system, {"op": "add-harness", "id": "h1", "name": "Ground", "links": [], "content": {"ends": ends}})
        self.engine.view(after["document"], role="admin")
        self.assertEqual(self.harness_parts[-1], ["BOOT-1", "LUG-1"])

    def test_a_harness_is_kept_off_the_tall_parts_a_reader_may_know_of(self) -> None:
        cage = [{"name": "J9", "boundsMm": {"minMm": [0, 0, 1.6], "maxMm": [20, 40, 15]}}]
        model, coming = self.root / "parts.glb", {"open"}
        model.write_text(json.dumps(cage))

        def read(project: str, commit: str) -> Path:
            if project in coming:
                raise DesignDataPending(["viewer/models/components.glb"])
            return model

        engine = Engine(read_board_paths=self._board, read_parts_model=read, connect=self.schema.connection,
                        worker=self.worker, read_catalog=self._catalog, view_cache_ttl=60.0)

        def told(system: dict, role: str) -> dict:
            engine.view(system["document"], role=role, system_id=system["id"], etag=system["etag"])
            sources = self.worker.operations("view")[-1]["sources"]
            return {**{k: b.get("tallParts") for k, b in sources["boards"].items()},
                    **{k: [p.get("tallParts") for p in r["places"]] for k, r in sources["revisions"].items() if "places" in r}}

        system = self.make(ops=[board("u1", "open"), board("s1", "secret")])
        seen, hidden = f"open@{COMMIT_A}", f"secret@{COMMIT_A}"
        self.assertEqual(told(system, "admin"), {seen: None, hidden: None}, "there is no harness")
        harness = {"op": "add-harness", "id": "h1", "name": "Main", "links": []}
        system = self.apply(system, harness)
        self.assertEqual(told(system, "admin"), {seen: None, hidden: cage}, "one is still being built")
        coming.clear()
        self.assertEqual(told(system, "admin"), {seen: cage, hidden: cage}, "a view without it is not kept")
        self.assertEqual(told(system, "designer"), {seen: cage, hidden: None})

    @unittest.skipUnless(REAL, "needs the real engine")
    def test_a_harness_is_wired_exported_and_hides_what_a_reader_may_not_see(self) -> None:
        system = self.make(ops=[
            board("u1", "open"), board("u2", "secret"),
            {"op": "connect", "id": "l1", "kind": "link", "a": {"occ": "u1", "conn": "J1"}, "b": {"occ": "u2", "conn": "J1"}},
            {"op": "add-harness", "id": "h1", "name": "Umbilical", "links": ["l1"]}])
        harness = self.engine.view(system["document"], role="admin", filter={"harness": "h1"})["harnesses"][0]
        wires = [{k: w[k] for k in ("a", "b")} for w in harness["proposed"]]
        self.assertEqual([(w["a"]["cavity"], w["b"]["cavity"], w["basis"]) for w in harness["proposed"]],
                         [("2", "2", "name"), ("1", "1", "number")])
        wired = self.apply(system, {"op": "add-harness-items", "harness": "h1", "list": "wires", "items": wires})
        self.assertEqual([w["id"] for w in wired["document"]["harnesses"][0]["wires"]], ["w1", "w2"])
        self.assertEqual(self.export(system)["number"], 1)
        self.assertIn(SECRET_NET, json.dumps(self.store.revision("admin", system["id"], 1, engine=self.engine)["view"]))
        partial = self.store.revision("designer", system["id"], 1, engine=self.engine)
        self.assertEqual(len(partial["view"]["harnesses"][0]["wires"]), 2)
        self.assertNotIn(SECRET_NET, json.dumps(partial))
        gone = self.apply(system, {"op": "remove-harness-items", "harness": "h1", "list": "wires", "ids": ["w2"]})
        self.assertTrue(gone["unexportedChanges"])
        again = self.apply(system, {"op": "add-harness-items", "harness": "h1", "list": "wires", "items": wires[1:]})
        self.assertEqual([w["id"] for w in again["document"]["harnesses"][0]["wires"]], ["w1", "w3"])

    def test_moving_a_harness_on_its_layout_is_a_change_to_export(self) -> None:
        system = self.make(ops=[board("u1", "open"), {"op": "add-harness", "id": "h1", "name": "Ground", "links": [],
                                                       "content": {"ends": [{"id": "t1", "kind": "terminal"}]}}])
        self.apply(system, {"op": "set-layout", "items": {"h1/t1": {"x": 1, "y": 1, "lx": 10, "ly": 20}}})
        self.assertEqual(self.export(system)["number"], 1)
        self.assertFalse(self.store.read("admin", system["id"], engine=self.engine)["unexportedChanges"])
        wiring = self.apply(system, {"op": "set-layout", "items": {"h1/t1": {"x": 9, "y": 9, "lx": 10, "ly": 20}}})
        self.assertFalse(wiring["unexportedChanges"])
        self.assertEqual(self.export(system)["number"], 1)
        laid = self.apply(system, {"op": "set-layout", "items": {"h1/t1": {"x": 9, "y": 9, "lx": 50, "ly": 20}}})
        self.assertTrue(laid["unexportedChanges"])
        self.assertEqual(self.export(system)["number"], 2)

    @unittest.skipUnless(REAL, "needs the real engine")
    def test_harness_outputs_come_from_a_revision_or_the_draft_and_hide_what_the_view_hides(self) -> None:
        system = self.make("Sat / 1", ops=[
            board("u1", "open"), board("u2", "secret"),
            {"op": "connect", "id": "l1", "kind": "link", "a": {"occ": "u1", "conn": "J1"}, "b": {"occ": "u2", "conn": "J1"}},
            {"op": "add-harness", "id": "h1", "name": "Umbilical", "links": ["l1"]},
            {"op": "add-harness-items", "harness": "h1", "list": "wires",
             "items": [{"a": {"at": "c1", "cavity": "1"}, "b": {"at": "c2", "cavity": "1"}}]}])
        self.export(system, label="CDR")
        self.apply(system, {"op": "add-harness-items", "harness": "h1", "list": "wires",
                            "items": [{"a": {"at": "c1", "cavity": "2"}, "b": {"at": "c2", "cavity": "2"}}]})
        app = FastAPI()
        app.include_router(systems_api.router)
        app.include_router(systems_assembly.router)
        errors.install_error_handlers(app)
        role = ["admin"]
        app.dependency_overrides[require_viewer] = lambda: AuthenticatedUser(email="v@example.com", name="V", role=role[0])
        base = f"/api/systems/{system['id']}/harnesses/h1"
        with patch.object(systems_api, "_store", self.store), patch.object(systems_api, "_engine", self.engine):
            client = TestClient(app)
            draft, frozen = client.get(f"{base}/wires.csv"), client.get(f"{base}/wires.csv?revision=1")
            self.assertEqual((len(draft.text.splitlines()), len(frozen.text.splitlines())), (3, 2))
            self.assertRegex(draft.headers["content-disposition"], r'filename="Sat-1_Umbilical_draft-\d{12}_wires\.csv"')
            self.assertIn('filename="Sat-1_Umbilical_r1_wires.csv"', frozen.headers["content-disposition"])
            self.assertIn(SECRET_NET, client.get(f"{base}/connectors.csv").text)
            role[0] = "viewer"
            for query in ("", "?revision=1"):
                shown = client.get(f"{base}/connectors.csv{query}")
                self.assertEqual(shown.status_code, 200)
                self.assertNotIn(SECRET_NET, shown.text)
            packed = client.get(f"{base}/all.zip?revision=1")
            # Nobody has routed it, so it cannot be printed at 1:1, and a tester could not tell the viewer's hidden pins apart.
            self.assertEqual((packed.headers["content-type"], packed.headers["x-left-out"]), ("application/zip", "formboard.pdf, tester.csv"))
            self.assertEqual(client.get(f"{base}/tester.csv").json()["code"], "system_pins_hidden")
            with zipfile.ZipFile(io.BytesIO(packed.content)) as files:
                self.assertEqual(set(files.namelist()), {f"Sat-1_Umbilical_r1_{name}" for name in harness_files.FILES if name not in ("formboard.pdf", "tester.csv")})
                inside = b"".join(files.read(name) for name in files.namelist() if name.endswith(".csv"))
            self.assertNotIn(SECRET_NET.encode(), inside)
            self.assertEqual(packed.content, client.get(f"{base}/all.zip?revision=1").content)
            self.assertEqual(client.get(f"{base}/other.csv").status_code, 422)
            self.assertEqual(client.get(f"{base}/bom.csv?revision=9").status_code, 404)
            self.assertEqual(client.get(f"{base.removesuffix('h1')}h9/bom.csv").json()["code"], "system_harness_not_found")
            role[0] = "admin"
            self.pending.add("open")
            waiting = client.get(f"{base}/bom.csv")
            self.assertEqual((waiting.status_code, waiting.json()["code"]), (409, "system_pending"))
            self.assertIn("retry-after", waiting.headers)
            self.assertEqual(client.get(f"{base}/bom.csv?revision=1").status_code, 200)
            whole = f"/api/systems/{system['id']}/bom.csv"
            self.assertEqual(client.get(whole).json()["code"], "system_pending")
            frozen = client.get(f"{whole}?revision=1")
            self.assertIn('filename="Sat-1_r1_bom.csv"', frozen.headers["content-disposition"])
            self.assertIn("Umbilical: C1 C2", frozen.text)
            self.assertEqual(client.get(f"{whole}?revision=9").status_code, 404)

    @unittest.skipUnless(REAL, "needs the real engine")
    def test_a_harness_prints_only_pictures_brought_into_its_system(self) -> None:
        made = {"op": "add-harness", "id": "h1", "name": "Main", "links": ["l1"]}
        place = [board("u1", "open"), board("u2", "open"),
                 {"op": "connect", "id": "l1", "kind": "link", "a": {"occ": "u1", "conn": "J1"}, "b": {"occ": "u2", "conn": "J1"}}]
        out = io.BytesIO()
        Image.new("RGB", (8, 4), "red").save(out, format="PNG")
        with tempfile.TemporaryDirectory() as root, patch.object(pictures.settings, "KICAD_PROJECTS_ROOT", root):
            system, other = self.make(ops=[*place, made]), self.make("Other", ops=place)
            app = FastAPI()
            app.include_router(systems_api.router)
            errors.install_error_handlers(app)
            user = AuthenticatedUser(email="d@example.com", name="D", role="admin")
            app.dependency_overrides[require_viewer] = app.dependency_overrides[require_designer] = lambda: user
            with patch.object(systems_api, "_store", self.store), patch.object(systems_api, "_engine", self.engine):
                client = TestClient(app)
                url = f"/api/systems/{system['id']}/pictures"
                self.assertEqual(client.post(url, content=b"no picture").json()["code"], "picture_unsupported")
                sent = client.post(url, content=out.getvalue()).json()
                found = client.get(sent["url"])
                self.assertEqual((found.status_code, found.headers["content-type"]), (200, "image/png"))
                self.assertEqual(client.get(sent["url"].replace(system["id"], other["id"])).status_code, 404)
                shown = [{"file": sent["file"], "at": ["c1"]}]
                done = self.apply(system, {"op": "set-harness", "id": "h1", "pictures": shown, "notes": [{"text": "Tie it."}]})
                self.assertEqual(done["document"]["harnesses"][0]["pictures"], shown)
                self.assertEqual(client.get(f"/api/systems/{system['id']}/harnesses/h1/drawing.pdf").status_code, 200)
                # One lost from storage can still be edited.
                pictures.SystemPictures().file(system["id"], sent["file"]).unlink()
                done = self.apply(done, {"op": "set-harness", "id": "h1", "pictures": [{**shown[0], "caption": "Lost"}]})
                self.assertEqual(done["document"]["harnesses"][0]["pictures"][0]["caption"], "Lost")
            for op in ({**made, "content": {"pictures": shown}}, {**made, "content": {"pictures": [{"file": "../x"}]}}):
                with self.assertRaises(pictures.PictureNotFound):
                    self.apply(other, op)

    @unittest.skipUnless(REAL, "needs the real engine")
    def test_a_problem_accepted_without_a_fingerprint_opens_again_when_it_changes(self) -> None:
        system = self.make(ops=[
            board("u1", "open"), board("u2", "open"),
            {"op": "connect", "id": "l1", "kind": "link", "a": {"occ": "u1", "conn": "J1"}, "b": {"occ": "u2", "conn": "J1"}},
            {"op": "add-harness", "id": "h1", "name": "Main", "links": ["l1"]},
            {"op": "add-harness-items", "harness": "h1", "list": "wires", "items": [{"a": {"at": "c1", "cavity": "1"}, "b": {"at": "c2", "cavity": "1"}}]}])

        def said(document: dict) -> dict:
            found = self.engine.view(document, role="admin")["findings"]
            return next(f for f in found if f["key"] == "harness.no-gauge:h1")

        accept = {"op": "accept-finding", "key": "harness.no-gauge:h1", "note": "Chosen later"}
        done = self.apply(system, accept)["document"]
        self.assertEqual(done["acceptedFindings"][0]["fingerprint"], said(done)["fingerprint"])
        self.assertEqual(said(done)["accepted"]["note"], "Chosen later")
        more = self.apply(system, {"op": "add-harness-items", "harness": "h1", "list": "wires", "items": [{"a": {"at": "c1", "cavity": "2"}, "b": {"at": "c2", "cavity": "2"}}]})
        self.assertIsNone(said(more["document"])["accepted"])
        with self.assertRaises(OpRefused) as refused:
            self.apply(system, {**accept, "key": "harness.no-gauge:h9"})
        self.assertEqual(refused.exception.refusal["reason"], "not-found")

    @unittest.skipUnless(REAL, "needs the real engine")
    def test_a_cad_design_is_compared_and_never_changes_the_system(self) -> None:
        system = self.make(ops=[
            board("u1", "open"), board("u2", "open"),
            {"op": "connect", "id": "l1", "kind": "link", "a": {"occ": "u1", "conn": "J1"}, "b": {"occ": "u2", "conn": "J1"}},
            {"op": "add-harness", "id": "h1", "name": "Main", "links": ["l1"]},
            {"op": "add-harness-items", "harness": "h1", "list": "bundles", "items": [{"a": "c1", "b": "c2"}]}])
        app = FastAPI()
        app.include_router(systems_api.router)
        app.include_router(systems_assembly.router)
        errors.install_error_handlers(app)
        user = AuthenticatedUser(email="d@example.com", name="D", role="admin")
        app.dependency_overrides[require_viewer] = app.dependency_overrides[require_designer] = lambda: user
        url = f"/api/systems/{system['id']}/harnesses/h1/cad"

        def link(design: str, x: float) -> dict:
            return {"tool": "solidcraft", "design": {"id": design, "name": "Sat"},
                    "routes": [{"name": "B1", "odMm": 6, "anchors": [{"at": [0, 0, 0]}, {"at": [x, 0, 0]}]}, {"name": "Hose", "anchors": []}]}

        links = CadLinks(self.schema.connection)
        with (patch.object(systems_api, "_store", self.store), patch.object(systems_api, "_engine", self.engine),
              patch.object(systems_api, "_cad_links", links)):
            client = TestClient(app)
            self.assertIsNone(client.get(url).json()["link"])
            sent = client.put(url, json=link("/a.sc", 223.1)).json()
            self.assertEqual((sent["bundles"][0]["state"], sent["bundles"][0]["lengthMm"], sent["unmatched"]), ("changed", 223.1, ["Hose"]))
            self.assertTrue(sent["link"]["live"])
            # The 3D view reads a harness's design again only when this key changes.
            before = links.live(system["id"])
            client.put(url, json=link("/a.sc", 223.1))
            self.assertEqual(links.live(system["id"]), before)
            client.put(url, json=link("/a.sc", 224))
            self.assertNotEqual(links.live(system["id"]), before)
            client.put(url, json=link("/a.sc", 223.1))
            self.assertEqual(client.put(url, json=link("/b.sc", 1)).json()["code"], "cad_linked_elsewhere")
            # The design says it is still open for many at once; only what is linked to it counts.
            seen = f"/api/systems/{system['id']}/harnesses/cad/seen"
            for design, still in (("/a.sc", ["h1"]), ("/b.sc", [])):
                self.assertEqual(client.put(seen, json={"design": design, "harnesses": ["h1", "h9", ""]}).json(), {"harnesses": still, "keep": {}})
            self.assertEqual(client.get(url).json()["bundles"], sent["bundles"])
            self.assertEqual(self.store.read("admin", system["id"], engine=self.engine)["etag"], system["etag"])
            with self.schema.connection() as conn:
                conn.execute("UPDATE ws_system_cad_links SET seen_at = now() - interval '1 minute'")
                conn.commit()
            self.assertFalse(client.get(url).json()["link"]["live"])
            self.assertEqual(client.put(url, json=link("/b.sc", 50)).json()["bundles"][0]["lengthMm"], 50)
            drawn = link("/b.sc", 1)
            drawn["routes"] = [{"name": "b1", "curves": [{"from": [0, 0, 0], "to": [9, 0, 0], "lengthMm": 12.5}]}]
            self.assertEqual(client.put(url, json=drawn).json()["bundles"][0]["lengthMm"], 12.5)
            self.assertIsNone(client.get(url).json()["shape"])
            ends = [{"curve": "w1", "from": [0, 0, 0], "to": [9, 0, 0], "lengthMm": 9.5}, {"curve": "w2", "from": [9, 0, 0], "to": [9, 5, 0], "lengthMm": 5}]
            drawn["sketch"] = {"pieces": ends, "places": {"c1": [0, 0, 0], "c2": [9, 5, 0]}, "drawn": [{"bundle": "b1", "a": "c1", "b": "c2", "curves": ["w1"]}]}
            shape = client.put(url, json=drawn).json()["shape"]
            self.assertEqual((shape["state"], shape["bundles"][0]["lengthMm"], shape["bundles"][0]["from"]), ("same", 14.5, [{"bundle": "b1", "share": 1}]))
            self.assertIsNone(shape["bundles"][0]["path"])
            ends[0]["points"], ends[1]["points"] = [[0, 0, 0], [4, 1, 0], [9, 0, 0]], [[9, 0, 0], [9, 5, 0]]
            shape = client.put(url, json=drawn).json()["shape"]
            self.assertEqual(shape["bundles"][0]["path"], [[0, 0, 0], [4, 1, 0], [9, 0, 0], [9, 5, 0]])
            # Shaped in Prism since Prism took that path: the design only has still to be drawn anew. Shaped there too, someone chooses.
            system = self.apply(system, {"op": "set-harness-items", "harness": "h1", "list": "bundles", "ids": ["b1"], "set": {"points": [[5, 5, 5]]}})
            self.assertEqual(client.put(url, json=drawn).json()["bundles"][0]["state"], "changed")
            self.assertEqual(client.put(url, json={**drawn, "agreed": {"b1": [7, 7, 7]}}).json()["clashes"], ["b1"])
            system = self.apply(system, {"op": "set-harness-items", "harness": "h1", "list": "bundles", "ids": ["b1"], "set": {"replaces": [7, 7, 7]}})
            self.assertEqual(client.put(url, json={**drawn, "agreed": {"b1": [7, 7, 7]}}).json()["bundles"][0]["state"], "missing")
            self.assertEqual(client.put(url, json={**drawn, "agreed": {"b1": [7, 7, 8]}}).json()["clashes"], ["b1"])
            client.put(url, json=drawn)
            self.assertEqual(client.post(f"{url}/keep", json={"bundles": ["b1", "b9", "b1"]}).json()["keep"], ["b1"])
            self.assertEqual(client.put(seen, json={"design": "/b.sc", "harnesses": ["h1"]}).json(), {"harnesses": ["h1"], "keep": {"h1": ["b1"]}})
            self.assertEqual(client.put(url, json=drawn).json()["keep"], ["b1"])
            self.assertEqual(client.put(url, json={**drawn, "redrawn": ["b1"]}).json()["keep"], [])
            # A choice is for the shape as it was, for this design, and until it is taken back.
            points = lambda p: self.apply(system, {"op": "set-harness-items", "harness": "h1", "list": "bundles", "ids": ["b1"], "set": {"points": p}})  # noqa: E731
            keep = lambda **more: client.post(f"{url}/keep", json={"bundles": ["b1"], **more}).json()  # noqa: E731
            self.assertEqual(client.get(url).json()["clashes"], ["b1"])
            self.assertEqual((keep()["clashes"], keep(keep=False)["keep"], client.get(url).json()["clashes"]), ([], [], ["b1"]))
            keep()
            system = points([[6, 6, 6]])
            self.assertEqual((client.get(url).json()["keep"], client.put(url, json=drawn).json()["clashes"]), ([], ["b1"]))
            system = points([[5, 5, 5]])
            self.assertEqual(client.get(url).json()["keep"], [])
            # Drawn there from that very shape, and changed since: only the design has something new.
            as_here = {**drawn, "shapes": {"b1": {"points": [[5, 5, 5.0004]], "a": None, "b": None}}}
            found = client.put(url, json=as_here).json()
            self.assertEqual((found["clashes"], found["bundles"][0]["state"]), ([], "changed"))
            # A branch on a path from CAD is where that ends: what was said of it here asks nothing of its neighbours.
            shapes = shaped_in_prism({"nodes": [{"id": "bp1", "at": [1, 2, 3]}], "bundles": [
                {"id": "b1", "a": "c1", "b": "bp1"}, {"id": "b2", "a": "bp1", "b": "c2", "path": [[0, 0, 0], [1, 1, 1]]}]})
            self.assertEqual(shapes, {"b1": {"points": None, "a": None}})
            self.assertTrue(same_shape(shapes["b1"], {"b": [1, 2, 3]}))
            keep()
            with self.store._connect() as conn:
                conn.execute("UPDATE ws_system_cad_links SET seen_at = now() - interval '1 minute' WHERE harness_id = 'h1'")
                conn.commit()
            other = {**drawn, "design": {"id": "/c.sc", "name": "c"}}
            self.assertEqual(client.put(url, json=other).json()["keep"], [])
            with self.store._connect() as conn:
                conn.execute("UPDATE ws_system_cad_links SET seen_at = now() - interval '1 minute' WHERE harness_id = 'h1'")
                conn.commit()
            client.put(url, json=drawn)
            self.assertEqual(client.put(url, json={**drawn, "sketch": {**drawn["sketch"], "pieces": ends[:1]}}).json()["shape"]["reason"], "not-joined")
            self.assertEqual(client.put(url, json=link("/b.sc", 1e9)).status_code, 422)
            self.assertEqual(client.put(url.replace("h1", "h9"), json=link("/b.sc", 1)).status_code, 404)
            self.assertEqual(client.delete(url).status_code, 204)
            self.assertIsNone(client.get(url).json()["link"])

    def test_a_revision_cannot_be_changed(self) -> None:
        system = self.make(ops=[board("u1", "open")])
        self.export(system)
        for statement in ("UPDATE ws_system_revisions SET label = 'x'", "DELETE FROM ws_system_revisions"):
            with self.assertRaisesRegex(Exception, "immutable"), self.schema.connection() as conn:
                conn.execute(statement)

    def test_a_stale_write_and_a_refused_op_save_nothing(self) -> None:
        system = self.make(ops=[board("u1", "open")])
        with self.assertRaises(StaleSystem):
            self.apply(system, {"op": "rename-occurrence", "id": "u1", "name": "X"}, expected=1)
        with self.assertRaises(OpRefused) as refused:
            self.apply(system, {"op": "rename-occurrence", "id": "u1", "name": "X"},
                       {"op": "rename-occurrence", "id": "nope", "name": "Y"})
        self.assertEqual(refused.exception.refusal["index"], 1)
        self.assertEqual(self.store.read("admin", system["id"], engine=self.engine)["document"], system["document"])
        dry = self.apply(system, {"op": "rename-occurrence", "id": "u1", "name": "X"}, dry_run=True)
        self.assertTrue(dry["changed"] and "counts" in dry["delta"])
        self.assertEqual(self.store.read("admin", system["id"], engine=self.engine)["etag"], system["etag"])

    def test_a_pending_board_blocks_an_export(self) -> None:
        system = self.make(ops=[board("u1", "open")])
        self.pending.add("open")
        view = self.engine.view(system["document"], role="admin")
        self.assertEqual(view["status"], "pending")
        self.assertIsNotNone(view["retryAfterSeconds"])
        with self.assertRaises(ExportBlocked) as blocked:
            self.export(system)
        self.assertEqual(blocked.exception.extra["blockers"][0]["reason"], "pending")

    def test_an_export_waits_for_the_parts_its_harnesses_go_round(self) -> None:
        coming = {"open"}

        def read(project: str, commit: str) -> Path | None:
            if project in coming:
                raise DesignDataPending(["viewer/models/components.glb"])
            return None

        self.engine = Engine(read_board_paths=self._board, read_parts_model=read, connect=self.schema.connection,
                             worker=self.worker, read_catalog=self._catalog)
        system = self.make(ops=[board("u1", "open")])
        self.assertEqual(self.export(system)["number"], 1, "there is no harness")
        self.apply(system, {"op": "add-harness", "id": "h1", "name": "Main", "links": []})
        with self.assertRaises(ExportBlocked) as blocked:
            self.export(system)
        self.assertEqual([b["reason"] for b in blocked.exception.extra["blockers"]], ["pending"])
        coming.clear()
        self.assertEqual(self.export(system)["number"], 2)

    # -- access

    def test_a_hidden_system_reads_as_missing(self) -> None:
        system = self.make(folder="hidden", ops=[board("u1", "open")])
        self.export(system)
        self.assertEqual(self.store.list("designer"), [])
        for call in (lambda: self.store.read("designer", system["id"], engine=self.engine),
                     lambda: self.store.revisions("designer", system["id"]),
                     lambda: self.store.revision("designer", system["id"], 1, engine=self.engine),
                     lambda: self.apply(system, {"op": "rename-occurrence", "id": "u1", "name": "X"}, role="designer"),
                     lambda: self.export(system, role="designer"),
                     lambda: self.store.delete("designer", system["id"], expected=None, actor="d", actor_type="")):
            with self.assertRaises(SystemNotFound):
                call()

    def test_placing_a_hidden_board_reads_like_placing_a_missing_one(self) -> None:
        system = self.make()
        said = []
        for project in ("secret", "no-such-project"):
            with self.assertRaises(errors.NotFound) as refused:
                self.apply(system, board("u1", project), role="designer")
            said.append(str(refused.exception.detail))
        self.assertEqual(said[0], said[1])
        hidden = self.make("Hidden", folder="hidden", ops=[board("u1", "open")])
        self.export(hidden)
        with self.assertRaises(errors.NotFound):
            self.apply(system, package("p1", hidden["id"], 1), role="designer")

    def test_a_hidden_boards_nets_never_reach_a_reader_at_any_depth(self) -> None:
        inner = self.make("Inner", ops=[board("u1", "secret"),
                                        {"op": "export", "id": "e1", "name": "PWR", "end": {"occ": "u1", "conn": "J1"}}])
        self.export(inner)
        middle = self.make("Middle", ops=[package("p1", inner["id"], 1),
                                          {"op": "export", "id": "e1", "name": "PWR", "end": {"occ": "p1", "conn": "PWR"}}])
        self.export(middle)
        outer = self.make("Outer", ops=[package("p1", middle["id"], 1)])
        self.export(outer)
        for system in (inner, middle, outer):
            document = self.store.read("admin", system["id"], engine=self.engine)["document"]
            self.assertIn(SECRET_NET, json.dumps(self.engine.view(document, role="admin")))
            self.assertNotIn(SECRET_NET, json.dumps(self.engine.view(document, role="designer")))
            whole = self.store.revision("admin", system["id"], 1, engine=self.engine)
            self.assertFalse(whole["partial"])
            self.assertIn(SECRET_NET, json.dumps(whole["view"]))
            partial = self.store.revision("designer", system["id"], 1, engine=self.engine)
            self.assertTrue(partial["partial"])
            self.assertNotIn(SECRET_NET, json.dumps(partial))
            with self.assertRaises(ExportBlocked) as blocked:
                self.export(system, role="designer")
            self.assertIn("restricted", [b["reason"] for b in blocked.exception.extra["blockers"]])
        self.assertEqual(self.engine.parts(inner["document"], "u1", role="designer")["items"], [])

    def test_a_hidden_boards_pins_are_masked_wherever_the_document_is_read_and_survive_edits(self) -> None:
        system = self.make(ops=[board("u1", "secret"), board("u2", "open")])
        with self.schema.connection() as conn:
            conn.execute("""UPDATE ws_systems SET document = jsonb_set(document, '{subports}',
                '[{"id": "s1", "occ": "u1", "conn": "J1", "name": "P", "pins": ["PIN77"]}]'::jsonb) WHERE id = %s""", (system["id"],))
            conn.commit()
        whole = self.store.read("admin", system["id"], engine=self.engine)["document"]
        self.assertIn("PIN77", json.dumps(whole))
        client = self.client("designer")
        read = client.get(f"/api/systems/{system['id']}")
        self.assertNotIn("PIN77", read.text)
        edit = {"ops": [{"op": "rename-occurrence", "id": "u2", "name": "OBC"}]}
        for dry in (True, False):
            done = client.post(f"/api/systems/{system['id']}/ops", json={**edit, "dryRun": dry}, headers={"If-Match": read.headers["etag"]})
            self.assertEqual(done.status_code, 200, done.text)
            self.assertTrue(done.json()["changed"])
            self.assertNotIn("PIN77", done.text)
        after = self.store.read("admin", system["id"], engine=self.engine)["document"]
        self.assertEqual(after["subports"], whole["subports"])
        self.assertEqual(after["occurrences"][1]["name"], "OBC")
        same = self.apply(system, {"op": "rename-occurrence", "id": "u2", "name": "OBC"}, role="designer")
        self.assertFalse(same["changed"])
        self.assertNotIn("PIN77", json.dumps(same))

    @unittest.skipUnless(REAL, "needs the real engine")
    def test_the_edit_that_brings_in_a_hidden_board_cannot_guess_its_pins(self) -> None:
        inner = self.make("Inner", ops=[board("u1", "secret"),
                                        {"op": "export", "id": "e1", "name": "PWR", "end": {"occ": "u1", "conn": "J1"}}])
        self.export(inner)
        system = self.make(ops=[board("u1", "open")])
        placed = [package("p1", inner["id"], 1),
                  {"op": "connect", "id": "l1", "kind": "link", "a": {"occ": "p1", "conn": "PWR"}, "b": {"occ": "u1", "conn": "J1"}}]
        with self.assertRaises(errors.Forbidden):
            self.apply(system, *placed, {"op": "set-mapping", "id": "l1", "mapping": {"1": "1"}}, role="designer")
        self.assertTrue(self.apply(system, *placed, role="designer")["changed"])

    def test_a_trace_opens_only_what_the_caller_may_see(self) -> None:
        inner = self.make("Inner", ops=[board("u1", "secret")])
        self.export(inner)
        middle = self.make("Middle", ops=[package("p1", inner["id"], 1)])
        self.export(middle)
        closed = self.make("Closed", folder="hidden", ops=[board("u1", "open")])
        self.export(closed)
        outer = self.make("Outer", ops=[package("p1", middle["id"], 1), package("p2", closed["id"], 1), board("u1", "open")])
        document = outer["document"]
        for at, net, seen in (("p1/p1/u1", SECRET_NET, False), ("p2/u1", "VBAT", False), ("u1", "VBAT", True)):
            start = {"at": at, "net": net}
            self.assertIsNotNone(self.engine.trace(document, start, role="admin"), at)
            self.assertEqual(self.engine.trace(document, start, role="designer") is not None, seen, at)
        asked = self.worker.operations("trace")[-1]
        self.assertEqual(sorted(asked["packages"]), sorted([f"{middle['id']}@1", f"{inner['id']}@1"]))
        self.assertEqual({k: b["status"] for k, b in asked["sources"]["boards"].items()},
                         {f"secret@{COMMIT_A}": "restricted", f"open@{COMMIT_A}": "ready"})
        found = self.engine.nets(document, "rail", role="designer", limit=9)
        self.assertEqual((found["nets"], found["total"]), ([], 0))

    def test_a_board_is_found_in_the_systems_the_caller_sees(self) -> None:
        inner = self.make("Inner", ops=[board("u1", "open")])
        self.export(inner)
        hidden = self.make("Hidden", folder="hidden", ops=[board("u7", "open"), board("u8", "secret")])
        self.export(hidden)
        self.make("Outer", ops=[package("p1", inner["id"], 1), package("p2", hidden["id"], 1), board("u2", "open")])

        def places(role: str, project: str) -> list[tuple[str, str, list[str]]]:
            return [(p["system"], p["at"], p["path"]) for p in self.store.placements(role, project)]

        seen = [("Inner", "u1", ["u1"]), ("Outer", "p1/u1", ["p1", "u1"]), ("Outer", "u2", ["u2"])]
        self.assertEqual(places("designer", "open"), seen)
        self.assertEqual(places("designer", "secret"), [])
        self.assertEqual(places("admin", "secret"), [("Hidden", "u8", ["u8"]), ("Outer", "p2/u8", ["p2", "u8"])])

    def test_events_follow_the_systems_folder(self) -> None:
        self.make("Seen", ops=[board("u1", "open")])
        hidden = self.make("Unseen", folder="hidden", ops=[board("u1", "open")])
        with patch.object(event_log, "connect", self.schema.connection):
            seen, _ = event_log.list_after(0, role="designer", is_admin=False, topics=None)
            every, _ = event_log.list_after(0, role="admin", is_admin=True, topics=None)
        self.assertEqual([e["kind"] for e in seen], ["system.changed"])
        self.assertNotIn(hidden["id"], json.dumps(seen))
        self.assertEqual(len(every), 2)

    def test_the_palette_offers_only_what_the_caller_may_place(self) -> None:
        inner = self.make("Inner", ops=[board("u1", "open")])
        self.export(inner)
        self.export(self.make("Hidden", folder="hidden", ops=[board("u1", "open")]))
        outer = self.make("Outer", ops=[package("p1", inner["id"], 1)])
        self.export(outer)

        def offered(role: str, system: str | None = None) -> list[str]:
            return [i["name"] for i in addables.search(role, system=system, connect=self.schema.connection,
                                                       read_tip=lambda project: COMMIT_A, search_devices=lambda q, n: [])]

        self.assertEqual(offered("admin"), ["open", "secret", "Hidden", "Inner", "Outer"])
        self.assertEqual(offered("designer"), ["open", "Inner", "Outer"])
        self.assertEqual(offered("designer", inner["id"]), ["open"])
        units = [{"componentId": c, "revisionId": r, "name": c, "mpn": "", "manufacturer": ""} for c, r in (("Fan", "r1"), ("Pump", None))]
        found = addables.search("admin", connect=self.schema.connection, read_tip=lambda project: COMMIT_A, search_devices=lambda q, n: units)
        self.assertEqual([(i["name"], i["detail"], i["source"]) for i in found if i["kind"] == "device"],
                         [("Fan", None, {"componentId": "Fan", "revisionId": "r1"}), ("Pump", "not released", None)])

    # -- nesting

    def test_a_system_cannot_contain_itself_or_be_deleted_while_placed(self) -> None:
        inner = self.make("Inner", ops=[board("u1", "open")])
        self.export(inner)
        outer = self.make("Outer", folder="hidden", ops=[package("p1", inner["id"], 1)])
        self.assertEqual(self.export(outer)["contains"], [inner["id"]])
        with self.assertRaises(OpRefused) as cycle:
            self.apply(inner, package("p1", outer["id"], 1))
        self.assertEqual(cycle.exception.refusal["reason"], "cycle")
        with self.assertRaises(SystemInUse) as used:
            self.store.delete("admin", inner["id"], expected=None, actor="a", actor_type="")
        self.assertIn("Outer", str(used.exception.detail))
        with self.assertRaises(SystemInUse) as used:
            self.store.delete("designer", inner["id"], expected=None, actor="d", actor_type="")
        self.assertNotIn("Outer", str(used.exception.detail))
        self.store.delete("admin", outer["id"], expected=None, actor="a", actor_type="")
        self.store.delete("admin", inner["id"], expected=None, actor="a", actor_type="")
        self.assertEqual(self.store.list("admin"), [])

    # -- the routes

    def test_the_routes_edit_export_and_read_back(self) -> None:
        client = self.client("designer")
        made = client.post("/api/systems", json={"name": "Avionics"})
        self.assertEqual(made.status_code, 201, made.text)
        url, etag = f"/api/systems/{made.json()['id']}", made.headers["ETag"]
        edited = client.post(f"{url}/ops", json={"ops": [board("u1", "open")]}, headers={"If-Match": etag})
        self.assertEqual(edited.status_code, 200, edited.text)
        self.assertNotIn("revision", edited.json())
        stale = client.post(f"{url}/ops", json={"ops": [board("u2", "open")]}, headers={"If-Match": etag})
        self.assertEqual(stale.status_code, 412, stale.text)
        self.assertEqual(client.get(f"{url}/view").json()["status"], "ready")
        self.assertEqual([p["reference"] for p in client.get(f"{url}/occurrences/u1/parts").json()["items"]], ["J1"])
        self.assertEqual(client.get(f"{url}/changes").status_code, 200)
        now = {"If-Match": edited.headers["ETag"]}
        self.assertEqual(client.post(f"{url}/revisions", json={"label": "PDR"}, headers=now).status_code, 201)
        again = client.post(f"{url}/revisions", json={}, headers=now)
        self.assertEqual((again.status_code, again.json()["number"]), (200, 1))
        self.assertEqual(len(client.get(f"{url}/revisions").json()["items"]), 1)
        self.assertEqual(client.get(f"{url}/revisions/1").json()["label"], "PDR")
        self.assertEqual(client.get(f"{url}/revisions/9").status_code, 404)
        self.pending.add("open")
        waiting = client.get(f"{url}/view")
        self.assertEqual(waiting.status_code, 202)
        self.assertIn("Retry-After", waiting.headers)
        self.assertEqual(client.delete(url, headers=now).status_code, 204)
        self.assertEqual(client.get(url).status_code, 404)

    def test_the_routes_find_and_trace_a_net(self) -> None:
        client = self.client("designer")
        system = self.make(ops=[board("u1", "open")])
        url = f"/api/systems/{system['id']}"
        found = client.get(f"{url}/nets", params={"q": "vb"}).json()
        self.assertEqual([(n["label"], n["start"]["at"]) for n in found["nets"]], [("VBAT", "u1")])
        traced = client.get(f"{url}/trace", params={"at": "u1", "net": "VBAT", "through": ["u1/R1", "u1/R2"]})
        self.assertEqual((traced.status_code, traced.json()["names"]), (200, ["VBAT"]), traced.text)
        self.assertEqual(traced.headers["ETag"], system["etag"])
        self.assertEqual(self.worker.operations("trace")[-1]["through"], ["u1/R1", "u1/R2"])
        gone = client.get(f"{url}/trace", params={"at": "u1", "net": "NOPE"})
        self.assertEqual((gone.status_code, gone.json()["code"]), (404, "system_net_not_found"))
        self.assertEqual(client.get(f"{url}/trace", params={"at": "u1", "conn": "J1"}).status_code, 422)
        self.assertEqual(client.get(f"{url}/trace", params={"net": "VBAT"}).status_code, 422)
        client.get(f"{url}/trace", params={"item": "h1/w7"})
        self.assertEqual(self.worker.operations("trace")[-1]["start"], {"at": "", "item": "h1/w7"})
        self.assertEqual(client.get(f"{url}/nets", params={"q": ""}).status_code, 422)
        placed = client.get("/api/systems/placements", params={"project": "open"}).json()["items"]
        self.assertEqual([(p["systemId"], p["at"], p["commit"]) for p in placed], [(system["id"], "u1", COMMIT_A)])
        self.pending.add("open")
        self.assertEqual(client.get(f"{url}/nets", params={"q": "vb"}).status_code, 202)

    def test_a_missing_revision(self) -> None:
        with self.assertRaises(RevisionNotFound):
            self.store.revision("admin", self.make()["id"], 1, engine=self.engine)

    def test_get_system_never_returns_stale_304_after_export(self) -> None:
        client = self.client("designer")
        system = self.make(ops=[board("u1", "open")])
        url = f"/api/systems/{system['id']}"
        fresh = client.get(url)
        self.assertEqual(fresh.status_code, 200)
        etag = fresh.headers["ETag"]
        self.assertTrue(fresh.json()["unexportedChanges"])
        exported = client.post(f"{url}/revisions", json={"label": "rev 1"}, headers={"If-Match": etag})
        self.assertEqual(exported.status_code, 201)
        after = client.get(url, headers={"If-None-Match": etag})
        self.assertEqual(after.status_code, 200)
        self.assertFalse(after.json()["unexportedChanges"])
        self.assertEqual(after.json()["latestRevision"]["number"], 1)
        # The etag alone follows the document, for those who may see the system.
        self.assertEqual(client.get(f"{url}/etag").json(), {"etag": etag})
        self.assertEqual(client.get("/api/systems/sys_none/etag").status_code, 404)

    def test_view_cache_isolates_roles_and_live_folder_changes(self) -> None:
        cached = Engine(
            read_board_paths=self._board,
            connect=self.schema.connection,
            worker=self.worker,
            read_catalog=self._catalog,
            view_cache_ttl=60.0,
            view_cache_max=16,
        )
        system = self.make(ops=[board("u1", "open"), board("s1", "secret"),
                                {"op": "export", "id": "x1", "name": "J1", "end": {"occ": "s1", "conn": "J1"}}])
        admin_view = cached.view(system["document"], role="admin", system_id=system["id"], etag=system["etag"])
        self.assertIn(SECRET_NET, json.dumps(admin_view))
        viewer_view = cached.view(system["document"], role="viewer", system_id=system["id"], etag=system["etag"])
        self.assertNotIn(SECRET_NET, json.dumps(viewer_view))
        # Granting viewer access invalidates via live visibility key immediately.
        with self.schema.connection() as conn:
            conn.execute("UPDATE ws_folders SET visibility_mode = 'all' WHERE id = 'hidden'")
            conn.commit()
        opened_view = cached.view(system["document"], role="viewer", system_id=system["id"], etag=system["etag"])
        self.assertIn(SECRET_NET, json.dumps(opened_view))
        # Revoking viewer access immediately hides it again without leaking the cached view.
        with self.schema.connection() as conn:
            conn.execute("UPDATE ws_folders SET visibility_mode = 'roles' WHERE id = 'hidden'")
            conn.commit()
        re_hidden_view = cached.view(system["document"], role="viewer", system_id=system["id"], etag=system["etag"])
        self.assertNotIn(SECRET_NET, json.dumps(re_hidden_view))


if __name__ == "__main__":
    unittest.main()
