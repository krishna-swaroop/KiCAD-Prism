"""The 3D view and the placement link: what is drawn, what a reader may not see, and that CAD never edits a system.

Needs PostgreSQL."""

from __future__ import annotations

import json
import struct
import unittest
from types import SimpleNamespace
from unittest.mock import patch

import numpy as np
from fastapi.testclient import TestClient

from app.api import systems as systems_api
from app.core import errors
from app.services.component_catalog_service import catalog_service
from app.services.design_bundle import cli as bundle_cli
from app.systems import glb
from app.systems import scene as system_scene
from app.systems.cad_links import CadLinks
from app.systems.models import SystemModels
from support.postgres import requires_scratch_postgres
from test_systems_store import COMMIT_A, StoreCase, board, package


def make_glb(size: tuple[float, float, float], *, node: dict | None = None, copies: int = 1) -> bytes:
    """One triangle spanning ``size`` metres, drawn by ``copies`` nodes."""
    points = struct.pack("<9f", 0, 0, 0, size[0], size[1], 0, 0, 0, size[2])
    tree = {"asset": {"version": "2.0"}, "scene": 0, "scenes": [{"nodes": list(range(copies))}],
            "nodes": [{"mesh": 0, **(node or {})}] * copies, "meshes": [{"primitives": [{"attributes": {"POSITION": 0}}]}],
            "accessors": [{"bufferView": 0, "componentType": 5126, "count": 3, "type": "VEC3", "min": [0, 0, 0], "max": list(size)}],
            "bufferViews": [{"buffer": 0, "byteOffset": 0, "byteLength": len(points)}], "buffers": [{"byteLength": len(points)}]}
    text = json.dumps(tree).encode()
    text += b" " * (-len(text) % 4)
    body = struct.pack("<II", len(text), 0x4E4F534A) + text + struct.pack("<II", len(points), 0x004E4942) + points
    return struct.pack("<III", 0x46546C67, 2, 12 + len(body)) + body


@requires_scratch_postgres("the system scene tests")
class SystemSceneTests(StoreCase):
    def setUp(self) -> None:
        super().setUp()
        self.models = SystemModels(self.schema.connection, self.root / "models")
        self.asked: list[tuple[str, str]] = []
        self.shapes: dict[str, dict] = {}

        self.mating_models = system_scene.mating_models

        def bundle(project: str, commit: str, *, requested_by: str) -> dict:
            self.asked.append((project, commit))
            return {"status": "ready", "bundleUrl": f"/bundle/{project}"}

        for target, name, value in ((systems_api, "_models", self.models), (systems_api, "_cad_links", CadLinks(self.schema.connection)),
                                    (system_scene, "board_bundle", bundle),
                                    (system_scene, "device_models", lambda pairs, *, requested_by: {p: self.shapes[p[0]] for p in pairs}),
                                    (system_scene, "mating_models", lambda mpns, *, requested_by: {m: {"status": "ready", "model": None, "matrixMm": None} for m in mpns})):
            patcher = patch.object(target, name, value)
            patcher.start()
            self.addCleanup(patcher.stop)

    def ops(self, client: TestClient, url: str, *ops: dict):
        return client.post(f"{url}/ops", json={"ops": list(ops)}, headers={"If-Match": client.get(url).headers["ETag"]})

    def test_a_model_is_brought_in_once_drawn_and_served(self) -> None:
        client, system = self.client("designer"), self.make(ops=[board("u1", "open")])
        url, data = f"/api/systems/{system['id']}", make_glb((0.02, 0.03, 0.04))
        sent = client.post(f"{url}/models", params={"name": "Fan.glb"}, content=data)
        self.assertEqual(sent.status_code, 201, sent.text)
        model = sent.json()
        # Up is Y in the file and Z in the system.
        self.assertEqual([round(v, 3) for v in model["boundsMm"]["maxMm"]], [20, 0, 30])
        self.assertEqual([round(v, 3) for v in model["boundsMm"]["minMm"]], [0, -40, 0])
        self.assertEqual(client.post(f"{url}/models", params={"name": "Other.glb"}, content=data).json(), model)
        self.assertEqual(client.get(model["url"]).content, data)
        self.assertEqual(client.get(model["url"].replace(".glb", ".step")).status_code, 404)
        self.assertEqual(self.ops(client, url, {"op": "add-body", "id": "fan", "name": "Fan", "model": "0" * 64}).status_code, 404)
        self.assertEqual(self.ops(client, url, {"op": "add-body", "id": "fan", "name": "Fan", "model": model["key"]}).status_code, 200)
        scene = client.get(f"{url}/scene").json()
        fan = next(i for i in scene["items"] if i["path"] == "fan")
        self.assertEqual((fan["kind"], fan["model"]["key"], fan["boundsMm"]), ("body", model["key"], model["boundsMm"]))
        self.assertEqual(scene["etag"], client.get(url).headers["ETag"])
        self.assertEqual(scene["assets"], [{"id": f"open@{COMMIT_A}", "status": "ready", "bundleUrl": "/bundle/open", "detail": None}])

    def test_a_deleted_systems_models_still_draw_what_was_made_from_it(self) -> None:
        client, system = self.client("designer"), self.make()
        url = f"/api/systems/{system['id']}/models"
        model = client.post(url, params={"name": "part.glb"}, content=make_glb((1, 1, 1))).json()
        self.store.delete("admin", system["id"], expected=None, actor="a", actor_type="")
        self.assertEqual(client.get(model["url"]).status_code, 200)
        self.assertEqual(client.post(url, params={"name": "b.glb"}, content=make_glb((1, 1, 1))).status_code, 404)

    def test_a_catalog_device_is_drawn_by_its_own_model(self) -> None:
        model = {"key": "a" * 64, "name": "wheel.step", "kind": "step", "up": "z", "url": f"/api/catalog/models/{'a' * 64}.glb",
                 "boundsMm": {"minMm": [0, 0, 0], "maxMm": [10, 20, 30]}}
        self.shapes = {"wheel": {"status": "ready", "model": model}}
        client = self.client("designer")
        system = self.make(ops=[{"op": "add-occurrence", "id": "w1", "name": "Wheel", "kind": "device",
                                 "source": {"componentId": "wheel", "revisionId": "r1"}}])
        found = client.get(f"/api/systems/{system['id']}/scene").json()
        self.assertEqual((found["items"][0]["model"], found["items"][0]["boundsMm"]), (model, model["boundsMm"]))
        self.shapes = {"wheel": {"status": "building", "model": None}}
        self.assertEqual(client.get(f"/api/systems/{system['id']}/scene").json()["status"], "pending")

    def test_what_is_not_a_model_is_refused(self) -> None:
        client, system = self.client("designer"), self.make()
        url = f"/api/systems/{system['id']}/models"
        for name, data in (("a.obj", b"v 0 0 0"), ("a.glb", b"not a model"), ("a.glb", make_glb((1, 1, 1))[:40])):
            with self.subTest(name=name, data=data[:12]):
                self.assertEqual(client.post(url, params={"name": name}, content=data).status_code, 422)

    def test_a_board_a_reader_may_not_see_is_only_a_name_at_any_depth(self) -> None:
        inner = self.make("Inner", ops=[board("s1", "secret"), board("o1", "open")])
        self.export(inner)
        outer = self.make("Outer", ops=[board("s2", "secret"), package("p1", inner["id"], 1)])
        client = self.client("viewer")
        found = client.get(f"/api/systems/{outer['id']}/scene")
        items = {i["path"]: i for i in found.json()["items"]}
        self.assertEqual(set(items), {"s2", "p1", "p1/s1", "p1/o1"})
        for path in ("s2", "p1/s1"):
            self.assertEqual((items[path]["restricted"], items[path]["asset"], items[path]["boundsMm"]), (True, None, None))
        self.assertEqual({p for p, _ in self.asked}, {"open"})
        self.assertNotIn("secret@", found.text)
        for at in ("s2", "p1/s1", "p1/nothing", "nothing"):
            refused = client.get(f"/api/systems/{outer['id']}/board-file", params={"at": at, "file": "board.kicad_pcb"})
            self.assertEqual((refused.status_code, refused.json()["code"]), (404, "system_occurrence_not_found"))
        with patch.object(system_scene, "board_file", lambda project, commit, file: f"{project} {file}".encode()):
            given = client.get(f"/api/systems/{outer['id']}/board-file", params={"at": "p1/o1", "file": "parts.glb"})
        self.assertEqual(given.content, b"open parts.glb")

    def test_a_cad_tool_gets_the_bare_board_and_the_whole_one_if_it_cannot_be_cut_down(self) -> None:
        opened = SimpleNamespace(archive=SimpleNamespace(entries=["sources/a/b.kicad_pcb"]), read=lambda name: b"whole")
        with patch("app.services.design_bundle.reader.open_revision", lambda *_args, **_kwargs: opened), \
                patch("app.services.design_bundle.cli.run_plain") as run:
            run.return_value = SimpleNamespace(document={"board": "bare"})
            self.assertEqual(system_scene.board_file("p", "c", "board.kicad_pcb"), b"bare")
            self.assertEqual(run.call_args.args[0][:2], ["system", "--board"])
            run.side_effect = bundle_cli.CliUnavailable("none")
            self.assertEqual(system_scene.board_file("p", "c", "board.kicad_pcb"), b"whole")

    def test_parts_still_being_made_are_not_a_board_without_parts(self) -> None:
        for final, code in ((False, "system_board_file_pending"), (True, "system_board_file_missing")):
            opened = SimpleNamespace(archive=SimpleNamespace(entries=[]), failure=None,
                                     readiness=lambda paths, final=final: {p: SimpleNamespace(final=final) for p in paths})
            with patch("app.services.design_bundle.reader.open_revision", lambda *_args, opened=opened, **_kwargs: opened), \
                    self.assertRaises(errors.DomainError) as raised:
                system_scene.board_file("p", "c", "parts.glb")
            self.assertEqual(raised.exception.code, code)

    def test_a_connector_two_packages_down_is_hidden_with_its_board(self) -> None:
        inner = self.make("Inner", ops=[board("s1", "secret"), {"op": "export", "id": "e1", "name": "PWR", "end": {"occ": "s1", "conn": "J1"}}])
        self.export(inner)
        outer = self.make("Outer", ops=[package("q", inner["id"], 1)])
        occurrences = self.client("admin").get(f"/api/systems/{outer['id']}").json()["document"]["occurrences"]
        closed, ids = self.engine.unseen(occurrences, role="viewer")
        self.assertEqual((ids, closed("q", "PWR")), ({"q"}, True))
        self.assertIsNone(self.engine.unseen(occurrences, role="admin"))

    def test_a_packages_harness_is_drawn_without_naming_or_placing_a_hidden_boards_contacts(self) -> None:
        side = lambda end, cavity: {"at": end, "cavity": cavity}  # noqa: E731
        harness = {"id": "h1", "name": "Main", "nodes": [], "cables": [], "bundles": [{"id": "b1", "a": "c1", "b": "c2", "run": None}],
                   "ends": [{"id": "c1", "occ": "s1", "at": {"pointMm": [7, 8, 9], "pins": {"41": [1, 2, 3]}}}, {"id": "c2", "occ": "o1", "at": {"pointMm": [0, 0, 0], "normal": [0, 0, 1], "pins": {"42": [4, 5, 6]}}}],
                   "wires": [{"id": "w1", "a": side("c1", "41"), "b": side("c2", "42"), "net": "FIRE"}]}
        found = system_scene._drawn(harness, lambda end: end["occ"] == "s1")
        self.assertEqual(found["wires"][0]["ends"], [{"at": "c1", "pointMm": None}, {"at": "c2", "pointMm": [4, 5, 6]}])
        self.assertEqual([end["at"] for end in found["ends"]], [None, {"pointMm": [0, 0, 0], "normal": [0, 0, 1], "housing": None}])
        for secret in ('"41"', '"42"', "FIRE"):
            self.assertNotIn(secret, json.dumps(found))

    def test_a_harness_connector_is_drawn_by_its_parts_model_once_that_is_aligned(self) -> None:
        relations = catalog_service.part_relations
        mating_models = self.mating_models
        drawn = {"key": "b" * 64, "bounds": {"minMm": [0, 0, 0], "maxMm": [1, 1, 1]}}
        aligned_doc = {"componentId": "c", "assetId": "s", "name": "plug.step", "glb": drawn,
                       "alignment": {"offsetMm": [1, 2, 3], "rotationDeg": [0, 0, 0], "scale": 1, "updatedBy": "a", "updatedAt": "2026-01-01"}}
        with patch.object(type(catalog_service), "part_relations", relations):
            with patch.object(relations, "mating_models", lambda mpns: {m: None for m in mpns}):
                self.assertIsNone(mating_models(["PLUG-1"], requested_by="a")["PLUG-1"]["model"])
            with patch.object(relations, "mating_models", lambda mpns: {m: aligned_doc if m == "PLUG-1" else None for m in mpns}):
                found = mating_models(["PLUG-1", "OTHER"], requested_by="a")
                self.assertEqual((found["PLUG-1"]["model"]["key"], found["PLUG-1"]["matrixMm"][12:15]), ("b" * 64, [1, 2, 3]))
                self.assertIsNone(found["OTHER"]["model"])

    def test_a_cad_design_reports_places_and_never_changes_the_system(self) -> None:
        client, system = self.client("designer"), self.make(ops=[board("u1", "open")])
        url = f"/api/systems/{system['id']}"
        model = client.post(f"{url}/models", params={"name": "part.glb"}, content=make_glb((1, 1, 1))).json()
        self.assertEqual(client.get(f"{url}/cad").json(), {"link": None, "caughtUp": None, "items": [], "harnesses": {}})

        def places(design: str, x: float) -> dict:
            pose = {"translationMm": [x, 0, 0], "rotation": [0, 0, 0, 1]}
            return {"tool": "solidcraft", "design": {"id": design, "name": "Stack"}, "caughtUp": system["etag"], "items": [
                {"id": "u1", "name": "U1", **pose}, {"id": "p1", "name": "Fan", "model": model["key"], **pose}]}

        sent = client.put(f"{url}/cad", json=places("/a", 12.5))
        self.assertEqual(sent.status_code, 200, sent.text)
        self.assertTrue(sent.json()["link"]["live"])
        self.assertEqual(sent.json()["caughtUp"], system["etag"])
        self.assertEqual([(i["id"], i["translationMm"][0], (i["model"] or {}).get("key")) for i in sent.json()["items"]],
                         [("u1", 12.5, None), ("p1", 12.5, model["key"])])
        self.assertEqual(client.get(f"{url}/cad").json()["items"], sent.json()["items"])
        self.assertEqual(client.get(url).headers["ETag"], system["etag"])
        self.assertEqual(client.put(f"{url}/cad", json=places("/b", 1)).json()["code"], "cad_linked_elsewhere")
        self.assertEqual(client.put(f"{url}/cad", json=places("/a", 1e9)).status_code, 422)
        self.assertEqual(client.delete(f"{url}/cad").status_code, 204)
        self.assertIsNone(client.get(f"{url}/cad").json()["link"])

    def test_a_hidden_system_has_no_scene(self) -> None:
        hidden = self.make(folder="hidden")
        client = self.client("viewer")
        for path in ("scene", "cad", "board-file?at=a&file=parts.glb", f"models/{'0' * 64}.glb"):
            self.assertEqual(client.get(f"/api/systems/{hidden['id']}/{path}").status_code, 404, path)

    def test_scene_is_ready_when_board_bundle_failed(self) -> None:
        client, system = self.client("designer"), self.make(ops=[board("u1", "open")])
        with patch.object(system_scene, "board_bundle", lambda p, c, *, requested_by: {
            "status": "failed", "bundleUrl": None, "detail": "pack failed",
        }):
            found = client.get(f"/api/systems/{system['id']}/scene").json()
        self.assertEqual(found["status"], "ready")
        self.assertEqual(found["assets"][0]["status"], "failed")
        self.assertEqual(found["assets"][0]["detail"], "pack failed")


class BoardBundleAndCacheTests(unittest.TestCase):
    def setUp(self) -> None:
        system_scene._bundle_cache.clear()
        system_scene._parts_cache.clear()
        system_scene._parts_cache_bytes = 0
        system_scene._thickness_cache.clear()

    def tearDown(self) -> None:
        system_scene._bundle_cache.clear()
        system_scene._parts_cache.clear()
        system_scene._parts_cache_bytes = 0
        system_scene._thickness_cache.clear()

    def test_invalid_and_missing_bundle_statuses_map_to_failed_with_detail(self) -> None:
        from app.services import viewer_3d_bundle

        with patch.object(viewer_3d_bundle, "status") as status_mock:
            status_mock.return_value = {"status": "invalid", "available": False, "error": "materialization failed", "message": "materialization failed"}
            self.assertEqual(
                system_scene.board_bundle("p1", "1234567", requested_by="u"),
                {"status": "failed", "bundleUrl": None, "detail": "materialization failed"},
            )
            status_mock.return_value = {"status": "missing", "available": False, "message": "This revision has no board"}
            self.assertEqual(
                system_scene.board_bundle("p1", "1234567", requested_by="u"),
                {"status": "failed", "bundleUrl": None, "detail": "This revision has no board"},
            )
            status_mock.return_value = {"status": "building", "available": False, "message": "Waiting"}
            self.assertEqual(
                system_scene.board_bundle("p1", "1234567", requested_by="u"),
                {"status": "building", "bundleUrl": None, "detail": None},
            )

    def test_ready_bundle_status_is_cached_for_full_commits_and_building_is_not(self) -> None:
        from app.services import viewer_3d_bundle

        with patch.object(viewer_3d_bundle, "status") as status_mock:
            status_mock.return_value = {"status": "building", "available": False}
            self.assertEqual(system_scene.board_bundle("p1", COMMIT_A, requested_by="u")["status"], "building")
            self.assertEqual(system_scene.board_bundle("p1", COMMIT_A, requested_by="u")["status"], "building")
            self.assertEqual(status_mock.call_count, 2)

            status_mock.return_value = {"status": "ready", "available": True, "bundle_url": "/bundle/p1"}
            first = system_scene.board_bundle("p1", COMMIT_A, requested_by="u")
            second = system_scene.board_bundle("p1", COMMIT_A, requested_by="u")
            self.assertEqual(first, {"status": "ready", "bundleUrl": "/bundle/p1", "detail": None})
            self.assertEqual(second, first)
            self.assertEqual(status_mock.call_count, 3)

    def test_parts_glb_merge_and_thickness_are_cached(self) -> None:
        raw = make_glb((0.02, 0.03, 0.04))
        opened = SimpleNamespace(archive=SimpleNamespace(entries=[system_scene.PARTS_MODEL]), read=lambda _name: raw)
        si_calls = 0

        def fake_paths(_p: str, _c: str):
            nonlocal si_calls
            si_calls += 1
            return (SimpleNamespace(read_text=lambda encoding="utf-8": json.dumps({"boardThicknessMm": 1.6})), None)

        with patch("app.services.design_bundle.reader.open_revision", lambda *_a, **_kw: opened), \
                patch.object(system_scene, "load_board_paths", fake_paths), \
                patch.object(glb, "merged", wraps=glb.merged) as merged_spy:
            first = system_scene.board_file("p1", COMMIT_A, "parts.glb")
            second = system_scene.board_file("p1", COMMIT_A, "parts.glb")
            self.assertEqual(first, second)
            self.assertEqual(merged_spy.call_count, 1)
            self.assertEqual(si_calls, 1)


class GlbTests(unittest.TestCase):
    def test_merging_keeps_the_size_and_draws_once(self) -> None:
        data = make_glb((0.01, 0.02, 0.03), node={"translation": [0.1, 0, 0]}, copies=2)
        merged = glb.merged(data, glb.Y_UP)
        self.assertEqual(glb.bounds_mm(merged, glb.IDENTITY), glb.bounds_mm(data, glb.Y_UP))
        tree = json.loads(merged[20:20 + int.from_bytes(merged[12:16], "little")])
        self.assertEqual((len(tree["nodes"]), len(tree["meshes"][0]["primitives"])), (1, 1))

    def test_points_closer_than_the_detail_become_one(self) -> None:
        # A plate 10 mm wide, every millimetre of it with a second point 0.01 mm away.
        steps = [x / 1000 + more for x in range(11) for more in (0, 0.00001)]
        points = np.array([(x, y, 0) for x in steps for y in (0, 0.01)])
        faces = np.array([f for i in range(len(steps) - 1) for f in ((2 * i, 2 * i + 2, 2 * i + 1), (2 * i + 1, 2 * i + 2, 2 * i + 3))])
        less, order = glb._welded(points, faces, 0.05)
        self.assertEqual((len(points), len(less)), (44, 22))
        self.assertEqual((len(faces), len(order)), (42, 20))
        for point in points:
            self.assertLessEqual(np.linalg.norm(less - point, axis=1).min(), 0.00005001)
        corners = less[order]
        self.assertAlmostEqual(float(np.linalg.norm(np.cross(corners[:, 1] - corners[:, 0], corners[:, 2] - corners[:, 0]), axis=1).sum() / 2), 1e-4, delta=2e-6)
        # A part smaller than the detail, or one too far out for the grid, stays as it is.
        for all_of in (points / 1000, points + 1e6):
            self.assertIs(glb._welded(all_of, faces, 0.05)[0], all_of)

    def test_a_part_held_twice_is_refused(self) -> None:
        data = make_glb((1, 1, 1))
        size = int.from_bytes(data[12:16], "little")
        tree = json.loads(data[20:20 + size])
        # Each node holds the next one twice: thirty of them would stand for a thousand million parts.
        tree["nodes"] = [{"children": [i + 1, i + 1]} for i in range(30)] + [{"mesh": 0}]
        tree["scenes"] = [{"nodes": [0]}]
        text = json.dumps(tree).encode()
        text += b" " * (-len(text) % 4)
        with self.assertRaises(errors.DomainError):
            glb.bounds_mm(data[:12] + len(text).to_bytes(4, "little") + data[16:20] + text + data[20 + size:], glb.IDENTITY)

    def test_a_small_file_that_places_a_mesh_very_often_is_refused(self) -> None:
        data = make_glb((1, 1, 1), copies=3)
        with patch.object(glb, "MAX_POINTS", 7), self.assertRaises(glb.UnreadableModel):
            glb.bounds_mm(data, glb.IDENTITY)

    def test_a_broken_file_is_refused(self) -> None:
        for data in (b"", b"glTF", make_glb((1, 1, 1))[:-8]):
            with self.assertRaises(errors.DomainError):
                glb.bounds_mm(data, glb.IDENTITY)

    def test_malformed_json_root_and_deep_nesting_raise_unreadable_model(self) -> None:
        def raw_glb(json_bytes: bytes) -> bytes:
            padded = json_bytes + b" " * (-len(json_bytes) % 4)
            body = struct.pack("<II", len(padded), 0x4E4F534A) + padded
            return struct.pack("<III", 0x46546C67, 2, 12 + len(body)) + body

        for payload in (b"null", b"[]", b'"str"', b"123", b"[" * 2000 + b"]" * 2000):
            with self.assertRaises(glb.UnreadableModel):
                glb.bounds_mm(raw_glb(payload), glb.IDENTITY)

    def test_overlapping_byte_stride_and_oob_buffer_views_are_refused(self) -> None:
        points = struct.pack("<9f", 0, 0, 0, 1, 0, 0, 0, 1, 0)
        for bad_view, bad_acc in (
            ({"buffer": 0, "byteOffset": 0, "byteLength": len(points), "byteStride": 1}, {"bufferView": 0, "componentType": 5126, "count": 3, "type": "VEC3"}),
            ({"buffer": 0, "byteOffset": 0, "byteLength": len(points), "byteStride": 14}, {"bufferView": 0, "componentType": 5126, "count": 3, "type": "VEC3"}),
            ({"buffer": 0, "byteOffset": 0, "byteLength": len(points) + 16}, {"bufferView": 0, "componentType": 5126, "count": 3, "type": "VEC3"}),
            ({"buffer": 0, "byteOffset": 0, "byteLength": len(points)}, {"bufferView": 0, "componentType": 5126, "count": 100, "type": "VEC3"}),
            ({"buffer": 0, "byteOffset": 0, "byteLength": len(points)}, {"bufferView": 0, "componentType": 5126, "count": -1, "type": "VEC3"}),
        ):
            tree = {"asset": {"version": "2.0"}, "scene": 0, "scenes": [{"nodes": [0]}], "nodes": [{"mesh": 0}],
                    "meshes": [{"primitives": [{"attributes": {"POSITION": 0}}]}],
                    "accessors": [bad_acc], "bufferViews": [bad_view], "buffers": [{"byteLength": len(points)}]}
            text = json.dumps(tree).encode()
            text += b" " * (-len(text) % 4)
            body = struct.pack("<II", len(text), 0x4E4F534A) + text + struct.pack("<II", len(points), 0x004E4942) + points
            bad_glb = struct.pack("<III", 0x46546C67, 2, 12 + len(body)) + body
            with self.assertRaises(glb.UnreadableModel):
                glb.bounds_mm(bad_glb, glb.IDENTITY)
            with self.assertRaises(glb.UnreadableModel):
                glb.merged(bad_glb, glb.IDENTITY)

    def test_malformed_glb_structures_and_empty_primitives_raise_unreadable_model(self) -> None:
        def pack(tree: dict, bin_bytes: bytes = b"") -> bytes:
            text = json.dumps(tree).encode()
            text += b" " * (-len(text) % 4)
            body = struct.pack("<II", len(text), 0x4E4F534A) + text
            if bin_bytes:
                body += struct.pack("<II", len(bin_bytes), 0x004E4942) + bin_bytes
            return struct.pack("<III", 0x46546C67, 2, 12 + len(body)) + body

        points = struct.pack("<9f", 0, 0, 0, 1, 0, 0, 0, 1, 0)
        bad_both = [
            pack({"asset": {"version": "2.0"}, "scenes": [1], "nodes": []}),
            pack({"asset": {"version": "2.0"}, "scenes": [{"nodes": [0]}], "nodes": [[]]}),
            pack({
                "asset": {"version": "2.0"}, "scene": 0, "scenes": [{"nodes": [0]}], "nodes": [{"mesh": 0}],
                "meshes": [{"primitives": [{"attributes": {"POSITION": 0}}]}],
                "accessors": [{"bufferView": 0, "componentType": 5126, "count": 0, "type": "VEC3"}],
                "bufferViews": [{"buffer": 0, "byteOffset": 0, "byteLength": 0}],
                "buffers": [{"byteLength": 0}],
            }),
        ]
        bad_colour = pack({
            "asset": {"version": "2.0"}, "scene": 0, "scenes": [{"nodes": [0]}], "nodes": [{"mesh": 0}],
            "meshes": [{"primitives": [{"attributes": {"POSITION": 0}, "material": 0}]}],
            "materials": [{"pbrMetallicRoughness": {"baseColorFactor": [1.0]}}],
            "accessors": [{"bufferView": 0, "componentType": 5126, "count": 3, "type": "VEC3"}],
            "bufferViews": [{"buffer": 0, "byteOffset": 0, "byteLength": len(points)}],
            "buffers": [{"byteLength": len(points)}],
        }, points)
        for data in bad_both:
            with self.assertRaises(glb.UnreadableModel):
                glb.bounds_mm(data, glb.IDENTITY)
            with self.assertRaises(glb.UnreadableModel):
                glb.merged(data, glb.IDENTITY)
        with self.assertRaises(glb.UnreadableModel):
            glb.merged(bad_colour, glb.IDENTITY)

    def test_broken_index_accessor_is_refused_by_bounds_mm(self) -> None:
        points = struct.pack("<9f", 0, 0, 0, 1, 0, 0, 0, 1, 0)
        tree = {
            "asset": {"version": "2.0"}, "scene": 0, "scenes": [{"nodes": [0]}], "nodes": [{"mesh": 0}],
            "meshes": [{"primitives": [{"attributes": {"POSITION": 0}, "indices": 1}]}],
            "accessors": [
                {"bufferView": 0, "componentType": 5126, "count": 3, "type": "VEC3"},
                {"bufferView": 0, "componentType": 5123, "count": 9999, "type": "SCALAR"},
            ],
            "bufferViews": [{"buffer": 0, "byteOffset": 0, "byteLength": len(points)}],
            "buffers": [{"byteLength": len(points)}],
        }
        text = json.dumps(tree).encode()
        text += b" " * (-len(text) % 4)
        body = struct.pack("<II", len(text), 0x4E4F534A) + text + struct.pack("<II", len(points), 0x004E4942) + points
        data = struct.pack("<III", 0x46546C67, 2, 12 + len(body)) + body
        with self.assertRaises(glb.UnreadableModel):
            glb.bounds_mm(data, glb.IDENTITY)

