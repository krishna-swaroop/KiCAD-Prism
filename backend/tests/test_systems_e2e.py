"""System Builder V4 end to end on real bundles (design note §11, P1-13).

Two public fixture boards in real Git repositories (``fixtures/system_builder_v4``:
a base with two 120-pin sockets, a top with two plugs, drawn with Samtec Edge Rate footprints, and a second
revision of the top whose connectors trade places) go through the design bundle
job with the real ``prism-kicad``, the systems routes, the catalog and the real
engine: place, suggestions, accept, mapped mates and system nets, trace, ICD,
change review on new commits of the followed board (one that only moves footprints, accepted; one that fits
another part, kept pinned), release. A second journey runs phase 2: a harness between the boards, autowired
through the ops route, split by a patch connector, and drawn into the wire list, BOM, ICD and drawing.

KiCad itself is faked (the job's upgrade/refill/GLB steps); the bundles' parse
stage, which holds the projections systems read, is real.

Runs when ``PRISM_TEST_SYSTEMS_E2E=1`` and ``PRISM_DESIGN_BUNDLE_CLI_PATH`` names
a built ``prism-kicad`` (the CI job ``Systems end to end`` builds one).
"""

from __future__ import annotations

import csv
import io
import math
import os
import shutil
import sys
import tempfile
import unittest
import uuid
from pathlib import Path
from unittest import mock

from fastapi import FastAPI
from fastapi.testclient import TestClient

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.core import errors  # noqa: E402
from app.core.config import settings  # noqa: E402
from app.services import event_log  # noqa: E402
from app.services.design_bundle import jobs as bundle_jobs, rows  # noqa: E402
from app.services.workspace_schema_migrations import WORKSPACE_LEDGER  # noqa: E402
from app.services.workspace_service import workspace  # noqa: E402
from in_memory_jobs import InMemoryJobService, claimed_context  # noqa: E402
from support.design_bundle_fixtures import install_fake_kicad  # noqa: E402
from support.postgres import CATALOG_URL, requires_scratch_postgres, scratch_schema, seed_project, seed_repository  # noqa: E402
from support.repo import git  # noqa: E402

FIXTURES = Path(__file__).resolve().parent / "fixtures" / "system_builder_v4"
SOCKET, PLUG = "PRISM-FIXTURE-SOCKET-120", "PRISM-FIXTURE-PLUG-120"
OTHER_PLUG = "PRISM-FIXTURE-PLUG-120-B"
ACTOR = "e2e@example.com"
ENABLED = os.environ.get("PRISM_TEST_SYSTEMS_E2E") == "1"
#: Every pin of a 4×30 Samtec Edge Rate field: rows A–D, 01–30.
PINS = [f"{row}{n:02d}" for row in "ABCD" for n in range(1, 31)]
FAKE_KICAD_CLI = r"""#!{python}
import struct, sys
args = sys.argv[1:]
if args == ["--version"]:
    print("10.0.7")
elif args[:3] == ["pcb", "export", "glb"]:
    body = b'{{"asset":{{"version":"2.0"}}}}'
    body += b" " * (-len(body) % 4)
    out = args[args.index("--output") + 1]
    with open(out, "wb") as f:
        f.write(b"glTF" + struct.pack("<II", 2, 20 + len(body)) + struct.pack("<II", len(body), 0x4E4F534A) + body)
"""
SUGGESTIONS = ["sug:base/J1~top/J1", "sug:base/J1~top/J2", "sug:base/J2~top/J1", "sug:base/J2~top/J2"]


def _commit(repo: Path, source: Path, message: str) -> str:
    board = repo / "board"
    if board.exists():
        shutil.rmtree(board)
    shutil.copytree(source, board)
    git(repo, "add", "-A")
    git(repo, "-c", "commit.gpgsign=false", "commit", "-q", "-m", message)
    return git(repo, "rev-parse", "HEAD").strip()


@unittest.skipUnless(ENABLED, "set PRISM_TEST_SYSTEMS_E2E=1 with PRISM_DESIGN_BUNDLE_CLI_PATH naming prism-kicad")
@requires_scratch_postgres("the systems end-to-end test")
class SystemsEndToEndTests(unittest.TestCase):
    def setUp(self) -> None:
        cli = settings.PRISM_DESIGN_BUNDLE_CLI_PATH
        self.assertTrue(cli and Path(cli).is_file(), f"PRISM_DESIGN_BUNDLE_CLI_PATH must name prism-kicad: {cli!r}")
        self.tmp = Path(self.enterContext(tempfile.TemporaryDirectory()))
        self.scratch = scratch_schema(self, "systems_e2e", ledgers=(WORKSPACE_LEDGER,))
        connection = self.scratch.connection
        for target, attribute in ((rows, "default_connect"), (event_log, "connect"), (workspace, "_connect")):
            self.enterContext(mock.patch.object(target, attribute, connection))
        self.enterContext(mock.patch("app.services.workspace_connection.connect", connection))
        self.enterContext(mock.patch.object(settings, "KICAD_PROJECTS_ROOT", str(self.tmp / "projects")))
        self.enterContext(mock.patch.object(settings, "PRISM_DESIGN_BUNDLE_ROOT", str(self.tmp / "bundles")))
        self.queue = InMemoryJobService()
        self.enterContext(mock.patch("app.services.job_service.jobs", self.queue))
        log = install_fake_kicad(self)
        # The real prism-kicad reads the refilled board, so the fake refill leaves it as committed.
        (log.parent / "kicad-python").write_text('#!/bin/sh\necho "refill $4" >> "$FAKE_KICAD_LOG"\n', encoding="utf-8")
        # ... and the GLB export writes an empty but valid glTF 2.0 binary.
        (log.parent / "kicad-cli").write_text(FAKE_KICAD_CLI.format(python=sys.executable), encoding="utf-8")

        self.base_repo = self._repo("base")
        self.top_repo = self._repo("top")
        self.base_commit = _commit(self.base_repo, FIXTURES / "mezz_base" / "F0", "base")
        self.top_f0 = _commit(self.top_repo, FIXTURES / "mezz_top" / "F0", "top F0")
        with self.scratch.connection() as conn:
            for name in ("base", "top"):
                seed_repository(conn, f"r-{name}", clone_path=f"clones/{name}")
                seed_project(conn, f"p-{name}", f"r-{name}", name=f"mezz_{name}", relative_path="board",
                             project_file_rel=f"mezz_{name}.kicad_pro")

        self._catalog()
        self._routes()

    def _repo(self, name: str) -> Path:
        repo = self.tmp / "projects" / "clones" / name
        git(None, "init", "-q", "-b", "main", str(repo))
        return repo

    def _catalog(self) -> None:
        """The two fixture connector parts, filed as board connectors and paired. They are made-up parts (the
        boards draw them with Samtec Edge Rate footprints), so the pair data and the datums are test data, not a
        datasheet's: each datum sits at its footprint's origin, facing up, keyed along +X."""
        from app.services.component_catalog_service_postgres import ComponentCatalogPostgresService

        for target, value in (("app.core.config.settings.CATALOG_KLC_ENABLED", False),
                              ("app.core.config.settings.CATALOG_KLC_RELEASE_GATE", "warn")):
            self.enterContext(mock.patch(target, value))
        service = ComponentCatalogPostgresService(store_root=self.tmp / "components", database_url=CATALOG_URL)
        service.initialize()
        self.addCleanup(service.close)
        # The fixtures fix the MPNs; an MPN must name one active part, and the catalog keeps a used identity, so
        # each run files them under its own manufacturer and retires what an interrupted run left active.
        with service.connection() as conn:
            leftovers = [r["id"] for r in conn.execute(
                "SELECT c.id FROM components c JOIN component_revisions r ON r.id = c.current_revision_id "
                "WHERE c.is_active = 1 AND lower(r.mpn) = ANY(%s)", ([SOCKET.lower(), PLUG.lower()],)).fetchall()]
        for component_id in leftovers:
            service.deactivate_component(str(component_id), actor=ACTOR, reason="systems e2e leftover")
        maker = f"Prism Fixtures (e2e {uuid.uuid4().hex[:8]})"
        ids = {}
        for mpn in (SOCKET, PLUG):
            created = service.create_manual_component(
                value=mpn, description="System Builder end-to-end fixture connector",
                datasheet="https://example.com/prism-fixture-connector.pdf",
                manufacturer=maker, manufacturer_part_number=mpn, actor=ACTOR)
            ids[mpn] = str(created["id"])
            self.addCleanup(service.deactivate_component, ids[mpn], actor=ACTOR, reason="cleanup")
            with service.connection() as conn:
                revision = str(conn.execute("SELECT current_revision_id FROM components WHERE id = %s",
                                            (ids[mpn],)).fetchone()["current_revision_id"])
            service.update_component_metadata(ids[mpn], {"category": "Connectors", "extra_fields": {
                "connector_mount": "board", "connector_datum_origin": "0 0 0",
                "connector_datum_normal": "+Z", "connector_datum_key": "+X"}},
                actor=ACTOR, expected_revision_id=revision)
        service.part_relations.set_pair_data(ids[SOCKET], ids[PLUG], {"matedGapMm": 5.0, "keyRelation": "aligned", "pinMap": {p: p for p in PINS}}, actor=ACTOR)
        self.enterContext(mock.patch("app.services.component_catalog_service.catalog_service", service))

    def _routes(self) -> None:
        from app.api import systems as systems_api, systems_harness as harness_api
        from app.core.security import AuthenticatedUser, require_designer, require_viewer
        from app.services.design_bundle.errors import install_handlers
        from app.systems import engine as system_engine, store as system_store

        app = FastAPI()
        errors.install_error_handlers(app)
        install_handlers(app)
        app.include_router(systems_api.router)
        app.include_router(harness_api.router)
        user = AuthenticatedUser(email=ACTOR, name="E2E", role="designer")
        app.dependency_overrides[require_viewer] = lambda: user
        app.dependency_overrides[require_designer] = lambda: user
        self.enterContext(mock.patch.object(systems_api, "_store", system_store.SystemStore(self.scratch.connection)))
        self.enterContext(mock.patch.object(systems_api, "_engine", system_engine.default_engine()))
        for name, value in (("_store", systems_api._store), ("_engine", systems_api._engine)):
            if hasattr(harness_api, name):
                self.enterContext(mock.patch.object(harness_api, name, value))
        self.client = TestClient(app)

    # -- helpers

    def build_queued(self) -> int:
        """Run every queued design bundle job with the real prism-kicad; returns how many ran."""
        queued = list(self.queue.rows.values())
        self.queue.rows.clear()
        for row in queued:
            # Requeued alone, so the claim takes this one.
            context = claimed_context(self.queue, row["kind"], row["payload"], state_root=self.tmp / "state")
            bundle_jobs.run_design_bundle_job(context)
        return len(queued)

    def ops(self, ops: list, *, dry_run: bool = False) -> dict:
        system = self.client.get(f"/api/systems/{self.system_id}")
        response = self.client.post(f"/api/systems/{self.system_id}/ops", json={"ops": ops, "dryRun": dry_run},
                                    headers={"If-Match": system.headers["ETag"]})
        self.assertEqual(response.status_code, 200, response.text)
        return response.json()

    def ready_view(self, path: str = "view") -> dict:
        """The view (or changes) once every board it needs is built."""
        def pending(answer: dict) -> bool:
            if path == "changes":
                return any(c["status"] == "pending" for c in answer["changes"])
            return answer["status"] == "pending"

        first = self.client.get(f"/api/systems/{self.system_id}/{path}")
        if first.status_code == 202 or pending(first.json()):
            self.assertGreater(self.build_queued(), 0, "pending without a queued build")
            first = self.client.get(f"/api/systems/{self.system_id}/{path}")
        self.assertEqual(first.status_code, 200, first.text)
        self.assertFalse(pending(first.json()), first.json())
        return first.json()

    def assert_scene(self, view: dict) -> None:
        from app.systems import scene as system_scene

        response = self.client.get(f"/api/systems/{self.system_id}/scene")
        if response.status_code == 202:
            self.build_queued()
            response = self.client.get(f"/api/systems/{self.system_id}/scene")
        self.assertEqual(response.status_code, 200, response.text)
        scene = response.json()
        self.assertEqual((scene["status"], scene["root"]), ("ready", view["placement"]["root"]))
        boards = {f"board:p-base@{self.base_commit}", f"board:p-top@{self.top_f0}"}
        self.assertEqual(set(scene["models"]), boards)
        for key, model in scene["models"].items():
            project = key.split(":")[1].split("@")[0]
            self.assertRegex(model["url"], rf"^/api/v1/projects/{project}/webgpu-3d/assets/[^/]+/[^/]+/"
                                           r"design-bundle/viewer/models/components\.glb$")
            self.assertTrue(model["bundleUrl"].startswith(f"/api/v1/projects/{project}/webgpu-3d/analytic"))
            # The fixtures author no stackup: KiCad's default one on a 1.6 mm board puts top parts at 1.595 mm.
            self.assertEqual(model["toBody"], system_scene.board_to_body(
                {"present": False, "boardThicknessNm": 1600000, "layers": []}))
        placed = {p["occ"]: p for p in view["placement"]["occurrences"]}
        self.assertEqual([(b["id"], b["kind"], b["source"], b["model"]) for b in scene["bodies"]],
                         [("base", "board", "root", f"board:p-base@{self.base_commit}"),
                          ("top", "board", placed["top"]["source"], f"board:p-top@{self.top_f0}")])
        for body in scene["bodies"]:
            self.assertEqual(body["matrix"], [0.0 if abs(v) < 1e-12 else round(v, 9)
                                              for v in placed[body["id"]]["pose"]["matrix"]])

    # -- the journey

    def test_two_boards_mate_through_the_catalog_and_follow_a_new_commit(self) -> None:
        created = self.client.post("/api/systems", json={"name": "Mezzanine"})
        self.assertEqual(created.status_code, 201, created.text)
        self.system_id = created.json()["id"]
        self.ops([
            {"op": "add-occurrence", "id": "base", "name": "Base", "kind": "board",
             "source": {"projectId": "p-base", "commit": self.base_commit}},
            {"op": "add-occurrence", "id": "top", "name": "Top", "kind": "board",
             "source": {"projectId": "p-top", "commit": self.top_f0, "follow": True}},
        ])

        # Every socket can take every plug: four suggestions, one ambiguous group.
        view = self.ready_view()
        self.assertEqual([o["status"] for o in view["occurrences"]], ["ready", "ready"])
        self.assertEqual([s["key"] for s in view["suggestions"]], SUGGESTIONS)
        self.assertTrue(all(s["ambiguous"] and s["group"] == 1 and s["basis"] == "catalog-pair"
                            and s["complete"] for s in view["suggestions"]))

        accept = [{"op": "accept-suggestions", "keys": [SUGGESTIONS[0], SUGGESTIONS[3]], "ids": ["m1", "m2"]}]
        planned = self.ops(accept, dry_run=True)
        self.assertEqual(planned["delta"]["connections"],
                         [{"id": "m1", "before": None, "after": "mapped"},
                          {"id": "m2", "before": None, "after": "mapped"}])
        self.ops(accept)

        view = self.ready_view()
        self.assertEqual(view["suggestions"], [])
        mates = {c["id"]: c for c in view["connections"]}
        self.assertEqual({k: (c["status"], len(c["pins"]), c["basis"]) for k, c in mates.items()},
                         {"m1": ("mapped", 120, "pin-map"), "m2": ("mapped", 120, "pin-map")})
        first = mates["m1"]["pins"][0]
        self.assertEqual((first["a"]["number"], first["a"]["net"], first["b"]["number"], first["b"]["net"]),
                         ("A01", "/A_A01", "A01", "/A_A01"))
        self.assertEqual(view["counts"]["error"], 0, view["findings"])

        traced = self.client.get(f"/api/systems/{self.system_id}/trace", params={"pin": "base/J1/A01"}).json()
        self.assertIn(("top", "J1", "A01"), {(m["occ"], m["conn"], m["number"]) for m in traced["members"]})
        start, *rest = traced["hops"]
        self.assertEqual((start["number"], start["via"]["kind"]), ("A01", "start"))
        self.assertIn(("top", "mate"), {(h["occ"], h["via"]["kind"]) for h in rest})

        # Every part of a board, connector or not: what the export picker offers (D35).
        parts = self.client.get(f"/api/systems/{self.system_id}/occurrences/base/parts").json()
        self.assertEqual(parts["status"], "ready")
        by_ref = {p["reference"]: p for p in parts["items"]}
        self.assertEqual(by_ref["J1"]["pins"], 120)
        self.assertTrue(all(not r.startswith("#") for r in by_ref))

        # The 3D scene (P3-04): each board commit's parts GLB once, from its design bundle, and the bodies as the
        # view's placement puts them. The fixture datums place the top through the mate (PHASE3-DESIGN §8).
        placed = {p["occ"]: p for p in view["placement"]["occurrences"]}
        self.assertEqual((placed["base"]["source"], placed["top"]["source"]), ("root", "mate"))
        self.assert_scene(view)

        # The ICD of this revision: one pin row per mated pin.
        from app.systems import icd, icd_job

        with self.scratch.connection() as conn:
            revision = conn.execute("SELECT revision FROM ws_systems WHERE id = %s",
                                    (self.system_id,)).fetchone()["revision"]
            document = icd_job.of_revision(conn, self.system_id, int(revision))
        table = list(csv.DictReader(io.StringIO(icd.render(document, "csv").decode("utf-8"))))
        self.assertEqual(len(table), 240)
        self.assertTrue(icd.render(document, "pdf").startswith(b"%PDF"))

        # A new commit on the followed top that moves J2 on the PCB: datumMoved flags the footprint shift on m2.
        tip = _commit(self.top_repo, FIXTURES / "mezz_top" / "F1", "top F1")
        (change,) = self.ready_view("changes")["changes"]
        self.assertEqual((change["occurrence"], change["status"], change["to"]["commit"]), ("top", "ready", tip))
        self.assertEqual(change["interface"]["connectorsAdded"], [])
        self.assertEqual(change["interface"]["connectorsRemoved"], [])
        self.assertEqual([(c["name"], c["datumMoved"]) for c in change["interface"]["connectorsChanged"]],
                         [("J2", True)])
        self.assertEqual(change["connections"], ["m2"])
        self.ops([change["accept"]])
        top = next(o for o in self.ready_view()["occurrences"] if o["id"] == "top")
        self.assertEqual(top["source"]["commit"], tip)

        # The next commit fits another part at top J2: the change touches m2 and breaks its pair.
        f2 = self.tmp / "mezz_top_F2"
        shutil.copytree(FIXTURES / "mezz_top" / "F1", f2)
        sheet = f2 / "mezz_top.kicad_sch"
        text = sheet.read_text(encoding="utf-8")
        at = text.index(f'(property "MPN" "{PLUG}"', text.index('(property "Reference" "J2"'))
        sheet.write_text(text[:at] + text[at:].replace(PLUG, OTHER_PLUG, 1), encoding="utf-8")
        tip = _commit(self.top_repo, f2, "top F2")
        (change,) = self.ready_view("changes")["changes"]
        self.assertEqual(change["to"]["commit"], tip)
        self.assertEqual([c["name"] for c in change["interface"]["connectorsChanged"]], ["J2"])
        self.assertEqual(change["connections"], ["m2"])
        self.assertIn("conn.part-unresolved:mpn:" + OTHER_PLUG.lower(),
                      [f["key"] for f in change["delta"]["findings"]["raised"]])

        # Kept pinned: the system releases at the reviewed commit.
        # The fixture boards space their two connectors 1.5 mm apart differently, so the second mate closes its
        # loop off by that much (D51). It is accepted with a note, as a reviewer would, so the release can go.
        view = self.client.get(f"/api/systems/{self.system_id}/view").json()
        (loop,) = [f for f in view["findings"] if f["severity"] == "error"]
        self.assertEqual(loop["code"], "place.loop-mismatch")
        self.assertEqual(view["placement"]["loops"], [{"connection": "m2", "offsetMm": 1.5, "angleDeg": 0.0}])
        self.ops([{"op": "accept-finding", "key": loop["key"], "note": "fixture boards: connector spacing differs"}])
        system = self.client.get(f"/api/systems/{self.system_id}")
        released = self.client.post(f"/api/systems/{self.system_id}/releases", json={"label": "e2e"},
                                    headers={"If-Match": system.headers["ETag"]})
        self.assertEqual(released.status_code, 201, released.text)
        self.assertEqual(released.json()["number"], 1)
        # A package of this release draws its frozen scene: the reader the scene route uses finds it.
        from app.systems import scene as system_scene

        frozen = system_scene.read_release_scene(self.system_id, 1)
        self.assertIsNotNone(frozen["scene"])
        self.assertEqual({o["occ"] for o in frozen["scene"]["occurrences"]}, {"base", "top"})


    def test_a_harness_between_two_boards_is_wired_from_their_nets(self) -> None:
        """Phase 2 (PHASE2-DESIGN P2-07): a cable between the boards instead of a mate, wired by autowire through
        the real ops route, split by a patch connector, and drawn into the wire list, BOM, ICD and drawing."""
        from app.systems import harness_docs

        created = self.client.post("/api/systems", json={"name": "Harnessed"})
        self.assertEqual(created.status_code, 201, created.text)
        self.system_id = created.json()["id"]
        self.ops([
            {"op": "add-occurrence", "id": "base", "name": "Base", "kind": "board",
             "source": {"projectId": "p-base", "commit": self.base_commit}},
            {"op": "add-occurrence", "id": "top", "name": "Top", "kind": "board",
             "source": {"projectId": "p-top", "commit": self.top_f0}},
        ])
        self.ready_view()
        self.ops([
            {"op": "add-harness", "id": "h1", "name": "Base to top"},
            {"op": "add-harness-end", "harness": "h1", "id": "e1", "occ": "base", "conn": "J1"},
            {"op": "add-harness-end", "harness": "h1", "id": "e2", "occ": "top", "conn": "J1"},
            {"op": "add-bundle", "harness": "h1", "id": "b1", "a": "e1", "b": "e2", "lengthMm": 400},
        ])
        # Autowire reads both boards through the ops route; a pin meets the pin on the same net.
        self.ops([{"op": "autowire", "harness": "h1", "from": "e1", "to": "e2"},
                  {"op": "colour-wires", "harness": "h1", "policy": "function"}])
        (h,) = self.ready_view()["harnesses"]
        self.assertEqual(len(h["wires"]), len(PINS))
        first = next(w for w in h["wires"] if w["a"]["cavity"] == "A01")
        self.assertEqual((first["b"]["cavity"], first["signal"], first["route"]), ("A01", "A_A01", ["b1"]))
        self.assertIsNotNone(first["lengthMm"])
        self.assertTrue(all(w["colour"] for w in h["wires"]))

        # Phase 3 (P3-07): with the top placed freely, a route gives the bundle its length from 3D. A typed length
        # still wins, so clear it; the wire list and the drawing's formboard then use the routed one.
        self.ops([{"op": "set-pose", "id": "top", "pose": {"z": 50}},
                  {"op": "set-bundle-route", "harness": "h1", "bundle": "b1", "route": [{"x": 0, "y": 0, "z": 80}]},
                  {"op": "set-bundle", "harness": "h1", "bundle": "b1", "lengthMm": None}])
        (h,) = self.ready_view()["harnesses"]
        (b1,) = h["bundles"]
        a, via, b = b1["pointsMm"]
        self.assertEqual(via, [0, 0, 80])
        self.assertAlmostEqual(b1["routedMm"], math.dist(a, via) + math.dist(via, b), places=4)
        self.assertEqual((b1["lengthSource"], harness_docs.length_source(b1)), ("routed", "routed"))
        self.assertEqual(harness_docs.bundle_length(b1), b1["routedMm"])
        routed = self.client.get(f"/api/systems/{self.system_id}/harnesses/h1/wirelist", params={"format": "csv"})
        rows = list(csv.DictReader(io.StringIO(routed.text)))
        self.assertEqual({r["length_source"] for r in rows}, {"routed"})
        self.assertTrue(all(float(r["length_mm"]) >= round(b1["routedMm"], 3) for r in rows))
        self.assertTrue(harness_docs.drawing({"document_name": "Harnessed", "revision": "r", "release_date": "d"},
                                             h).startswith(b"%PDF"))
        self.ops([{"op": "set-bundle-route", "harness": "h1", "bundle": "b1", "route": None},
                  {"op": "set-bundle", "harness": "h1", "bundle": "b1", "lengthMm": 400}])

        # A patch connector splits the cable into two assemblies; every wire gets a patch cavity.
        self.ops([{"op": "split-bundle", "harness": "h1", "bundle": "b1",
                   "node": {"id": "pc1", "kind": "patch", "name": "PC1", "ways": len(PINS)}, "ids": ["b2", "b3"]}])
        (h,) = self.ready_view()["harnesses"]
        self.assertEqual(len(h["assemblies"]), 2)
        self.assertTrue(all(len(w["segments"]) == 2 for w in h["wires"]))

        wires = self.client.get(f"/api/systems/{self.system_id}/harnesses/h1/wirelist", params={"format": "csv"})
        self.assertEqual(wires.status_code, 200, wires.text)
        self.assertEqual(len(list(csv.DictReader(io.StringIO(wires.text)))), len(PINS))
        bom = self.client.get(f"/api/systems/{self.system_id}/harnesses/h1/bom")
        self.assertEqual(bom.status_code, 200, bom.text)
        self.assertEqual({line["assembly"] for line in bom.json()["items"]}, {a["id"] for a in h["assemblies"]})

        from app.systems import icd, icd_job

        with self.scratch.connection() as conn:
            revision = conn.execute("SELECT revision FROM ws_systems WHERE id = %s",
                                    (self.system_id,)).fetchone()["revision"]
            document = icd_job.of_revision(conn, self.system_id, int(revision))
        rows = list(csv.DictReader(io.StringIO(icd.render(document, "csv").decode("utf-8"))))
        self.assertEqual(sum(r["section"] == "harness" for r in rows), len(PINS))
        context = {"document_name": "Harnessed", "revision": f"Revision {revision}", "release_date": "2026-12-04"}
        self.assertTrue(harness_docs.drawing(context, h).startswith(b"%PDF"))


if __name__ == "__main__":
    unittest.main()
