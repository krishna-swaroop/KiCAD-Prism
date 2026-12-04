"""System Builder V4 phase 3: the 3D scene manifest (P3-04, PHASE3-DESIGN §8).

The frame tests use node transforms measured from ``kicad-cli pcb export glb --no-board-body`` (KiCad 10.0.8,
the design bundle's models stage): a 1.6 mm board with no authored stackup, an R0603 model on F.Cu at KiCad
(110, 105) rotated 30° and one on B.Cu at (140, 130); and the Cynthion fixture
(``fixtures/release-studio/cynthion``, authored 6-layer stackup, 1.5584 mm) with D14 on F.Cu at (122, 76.5)
rotated −90° and C22 on B.Cu at (135.1, 87.7) rotated 90°. A footprint at KiCad (x, y) has the system-interface
projection's ``positionMm`` (x, −y); §8 puts a top-side footprint frame at z = 0.
"""

from __future__ import annotations

import math
import sys
import unittest
from pathlib import Path
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.core import errors  # noqa: E402
from app.services.catalog.device_store import placed  # noqa: E402
from app.systems import scene  # noqa: E402
from support.postgres import requires_scratch_postgres  # noqa: E402

try:
    from fastapi import FastAPI
    from fastapi.testclient import TestClient

    HAS_TEST_CLIENT = True
except RuntimeError:  # pragma: no cover - httpx missing
    HAS_TEST_CLIENT = False

DEFAULT_STACKUP = {"present": False, "boardThicknessNm": 1600000, "layers": []}
#: The Cynthion fixture's stackup projection (its layers' thicknesses, nm).
CYNTHION_STACKUP = {"present": True, "boardThicknessNm": 1558400, "layers": [
    {"name": "F.SilkS", "kind": "silkscreen"}, {"name": "F.Paste", "kind": "paste"},
    {"name": "F.Mask", "kind": "soldermask", "thicknessNm": 10000},
    {"name": "F.Cu", "kind": "copper", "thicknessNm": 35000},
    {"name": "dielectric 1", "kind": "dielectric", "thicknessNm": 99400},
    {"name": "In1.Cu", "kind": "copper", "thicknessNm": 15200},
    {"name": "dielectric 2", "kind": "dielectric", "thicknessNm": 550000},
    {"name": "In2.Cu", "kind": "copper", "thicknessNm": 15200},
    {"name": "dielectric 3", "kind": "dielectric", "thicknessNm": 108800},
    {"name": "In3.Cu", "kind": "copper", "thicknessNm": 15200},
    {"name": "dielectric 4", "kind": "dielectric", "thicknessNm": 550000},
    {"name": "In4.Cu", "kind": "copper", "thicknessNm": 15200},
    {"name": "dielectric 5", "kind": "dielectric", "thicknessNm": 99400},
    {"name": "B.Cu", "kind": "copper", "thicknessNm": 35000},
    {"name": "B.Mask", "kind": "soldermask", "thicknessNm": 10000},
    {"name": "B.Paste", "kind": "paste"}, {"name": "B.SilkS", "kind": "silkscreen"}]}


def _node(translation: list[float], quaternion: list[float]) -> list[float]:
    """A glTF node's TRS as a column-major matrix."""
    x, y, z, w = quaternion
    rotation = [[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)],
                [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)],
                [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]]
    return [*(rotation[r][0] for r in range(3)), 0.0, *(rotation[r][1] for r in range(3)), 0.0,
            *(rotation[r][2] for r in range(3)), 0.0, *translation, 1.0]


def _direction(m: list[float], vector: list[float]) -> list[float]:
    return [m[r] * vector[0] + m[4 + r] * vector[1] + m[8 + r] * vector[2] for r in range(3)]


class BoardFrameTests(unittest.TestCase):
    def assertClose(self, got: list[float], want: list[float], places: int = 6) -> None:
        for g, w in zip(got, want):
            self.assertAlmostEqual(g, w, places=places, msg=f"{got} != {want}")

    def _part(self, stackup: dict, translation: list[float], quaternion: list[float]) -> list[float]:
        """A measured part node in the board's body frame."""
        return scene.multiply(scene.board_to_body(stackup), _node(translation, quaternion))

    def test_a_top_part_lands_on_its_footprint_at_z_zero(self) -> None:
        half = math.radians(15)
        r1 = self._part(DEFAULT_STACKUP, [0.11, 0.001595, 0.105], [0.0, math.sin(half), 0.0, math.cos(half)])
        self.assertClose(scene.apply(r1, [0, 0, 0]), [110.0, -105.0, 0.0])
        # Its model's +X (KiCad 3D frame) turns 30° counter-clockwise, its up stays out of the top: Rz(30°).
        self.assertClose(_direction(r1, [0.001, 0, 0]), [math.cos(math.radians(30)), math.sin(math.radians(30)), 0])
        self.assertClose(_direction(r1, [0, 0.001, 0]), [0, 0, 1])

    def test_a_bottom_part_faces_down_below_the_board(self) -> None:
        r2 = self._part(DEFAULT_STACKUP, [0.14, -8.5e-05, 0.13], [1.0, 0.0, 0.0, 6.123233995736766e-17])
        # KiCad seats it 0.05 mm proud of B.Cu: 1.68 mm below the top of a default 1.6 mm board.
        self.assertClose(scene.apply(r2, [0, 0, 0]), [140.0, -130.0, -1.68])
        self.assertClose(_direction(r2, [0, 0.001, 0]), [0, 0, -1])  # Rx(π): up turns to face out of the bottom
        self.assertClose(_direction(r2, [0.001, 0, 0]), [1, 0, 0])

    def test_an_authored_stackup_sets_the_top_plane(self) -> None:
        self.assertAlmostEqual(scene.board_top_plane_mm(CYNTHION_STACKUP), 1.5534, places=9)
        self.assertAlmostEqual(scene.board_top_plane_mm(DEFAULT_STACKUP), 1.595, places=9)
        half = math.radians(-45)
        d14 = self._part(CYNTHION_STACKUP, [0.122, 0.0015534, 0.0765], [0.0, math.sin(half), 0.0, math.cos(half)])
        self.assertClose(scene.apply(d14, [0, 0, 0]), [122.0, -76.5, 0.0])
        self.assertClose(_direction(d14, [0.001, 0, 0]), [0, -1, 0])  # Rz(−90°)
        c22 = self._part(CYNTHION_STACKUP, [0.1351, -8.5e-05, 0.0877],
                         [0.7071067811865475, 4.329780281177466e-17, -0.7071067811865475, 4.329780281177467e-17])
        self.assertClose(scene.apply(c22, [0, 0, 0]), [135.1, -87.7, -(1.5534 + 0.085)])
        self.assertClose(_direction(c22, [0, 0.001, 0]), [0, 0, -1])

    def test_to_body_is_a_scaled_proper_rotation(self) -> None:
        m = scene.board_to_body(DEFAULT_STACKUP)
        columns = [m[0:3], m[4:7], m[8:11]]
        cross = [columns[0][1] * columns[1][2] - columns[0][2] * columns[1][1],
                 columns[0][2] * columns[1][0] - columns[0][0] * columns[1][2],
                 columns[0][0] * columns[1][1] - columns[0][1] * columns[1][0]]
        self.assertClose([c / 1e6 for c in cross], [c / 1000 for c in columns[2]])


class DeviceFrameTests(unittest.TestCase):
    def test_to_body_composes_the_footprint_model_as_placed_does(self) -> None:
        model = {"offset": [1.5, -2.0, 0.4], "rotate": [10.0, -20.0, 90.0], "scale": [1.0, 1.0, 1.0]}
        to_body = scene.device_to_body(model)
        for glb in ([0.0, 0.0, 0.0], [0.002, -0.001, 0.003], [-0.0127, 0.00635, 0.00854]):
            x, y, z = placed(tuple(1000 * v for v in glb), model)  # STEP mm → footprint library frame (Y down)
            for got, want in zip(scene.apply(to_body, glb), [x, -y, z]):
                self.assertAlmostEqual(got, want, places=9)

    def test_scale_is_kept(self) -> None:
        to_body = scene.device_to_body({"offset": [0, 0, 0], "rotate": [0, 0, 0], "scale": [2.0, 1.0, 1.0]})
        self.assertEqual(scene.apply(to_body, [0.001, 0.001, 0.001]), [2.0, 1.0, 1.0])


def _pose(x: float = 0.0, y: float = 0.0, z: float = 0.0) -> dict:
    return {"x": x, "y": y, "z": z, "rx": 0, "ry": 0, "rz": 0,
            "matrix": [1.0, 0, 0, 0, 0, 1.0, 0, 0, 0, 0, 1.0, 0, x, y, z, 1.0]}


def _occurrence(occ_id: str, kind: str, source: dict, name: str | None = None) -> dict:
    return {"id": occ_id, "name": name or occ_id.upper(), "kind": kind, "source": source}


BOARD = {"projectId": "p1", "commit": "c1"}
DEVICE = {"componentId": "cmp1", "revisionId": "rev1"}
DEVICE_MODEL = {"offset": [0, 0, 0], "rotate": [0, 0, 0], "scale": [1, 1, 1]}


class Readers:
    def __init__(self, boards: dict | None = None, devices: dict | None = None, releases: dict | None = None):
        self.boards, self.devices, self.releases = boards or {}, devices or {}, releases or {}
        self.calls: list[tuple] = []

    def board(self, project_id: str, commit: str) -> dict:
        self.calls.append(("board", project_id, commit))
        return self.boards.get((project_id, commit), {"status": "ready", "url": f"/api/v1/{project_id}.glb",
                                                       "bundleUrl": "/api/v1/doc", "stackup": DEFAULT_STACKUP})

    def device(self, component_id: str, revision_id: str) -> dict:
        self.calls.append(("device", component_id, revision_id))
        return self.devices.get((component_id, revision_id), {"status": "ready", "url": "/api/v1/d.glb",
                                                               "model": DEVICE_MODEL})

    def release(self, system_id: str, number: int) -> dict | None:
        return self.releases.get((system_id, number))

    def builder(self) -> scene.SceneBuilder:
        return scene.SceneBuilder(read_board=self.board, read_device=self.device, read_release_scene=self.release)


def _system(occurrences: list[dict]) -> dict:
    return {"id": "sys_1", "revision": 7, "etag": '"system:sys_1:7"', "document": {"occurrences": occurrences}}


class SceneBuildTests(unittest.TestCase):
    def test_equal_sources_share_one_model_read_once(self) -> None:
        readers = Readers()
        system = _system([_occurrence("carrier", "board", BOARD), _occurrence("som", "board", {**BOARD}),
                          _occurrence("imu", "device", DEVICE)])
        view = {"status": "ready", "placement": {"root": "carrier", "loops": [], "occurrences": [
            {"occ": "carrier", "source": "root", "pose": _pose()},
            {"occ": "som", "source": "mate", "via": "m1", "pose": _pose(z=5.0)},
            {"occ": "imu", "source": "free", "pose": _pose(x=10.0)}]}}
        built = scene.build(system, view, readers.builder())
        self.assertEqual((built["status"], built["root"], built["revision"]), ("ready", "carrier", 7))
        self.assertEqual(sorted(built["models"]), ["board:p1@c1", "device:cmp1@rev1"])
        self.assertEqual(readers.calls, [("board", "p1", "c1"), ("device", "cmp1", "rev1")])
        board = built["models"]["board:p1@c1"]
        self.assertEqual((board["url"], board["bundleUrl"]), ("/api/v1/p1.glb", "/api/v1/doc"))
        self.assertEqual(board["toBody"], scene.board_to_body(DEFAULT_STACKUP))
        self.assertEqual(built["models"]["device:cmp1@rev1"]["toBody"], scene.device_to_body(DEVICE_MODEL))
        self.assertEqual([(b["id"], b["path"], b["name"], b["kind"], b["source"], b["model"]) for b in built["bodies"]],
                         [("carrier", ["carrier"], "CARRIER", "board", "root", "board:p1@c1"),
                          ("som", ["som"], "SOM", "board", "mate", "board:p1@c1"),
                          ("imu", ["imu"], "IMU", "device", "free", "device:cmp1@rev1")])
        self.assertEqual(built["bodies"][1]["matrix"][12:15], [0.0, 0.0, 5.0])

    def test_a_pending_board_makes_the_scene_pending_and_draws_without_a_model(self) -> None:
        readers = Readers(boards={("p1", "c1"): {"status": "pending"}},
                          devices={("cmp1", "rev1"): {"status": "none"}})
        system = _system([_occurrence("carrier", "board", BOARD), _occurrence("imu", "device", DEVICE)])
        view = {"status": "ready", "placement": {"root": "carrier", "loops": [], "occurrences": [
            {"occ": "carrier", "source": "root", "pose": _pose()},
            {"occ": "imu", "source": "unplaced", "pose": _pose()}]}}
        built = scene.build(system, view, readers.builder())
        self.assertEqual((built["status"], built["models"]), ("pending", {}))
        self.assertEqual([b["model"] for b in built["bodies"]], [None, None])

    def test_a_reader_failure_draws_the_body_without_a_model(self) -> None:
        def broken(project_id: str, commit: str) -> dict:
            raise LookupError("gone")

        builder = scene.SceneBuilder(read_board=broken, read_device=Readers().device)
        built = scene.build(_system([_occurrence("carrier", "board", BOARD)]), {"status": "ready", "placement": {
            "root": "carrier", "loops": [], "occurrences": [{"occ": "carrier", "source": "root", "pose": _pose()}]}},
            builder)
        self.assertEqual((built["status"], built["bodies"][0]["model"]), ("ready", None))

    def test_an_empty_system_has_no_root(self) -> None:
        built = scene.build(_system([]), {"status": "ready"}, Readers().builder())
        self.assertEqual((built["root"], built["bodies"], built["models"]), (None, [], {}))

    def test_a_package_without_a_frozen_scene_draws_nothing_yet(self) -> None:
        # Expected to extend with P3-02b: today's releases freeze no scene.
        package = _occurrence("eps", "package", {"systemId": "sys_eps", "release": 2})
        readers = Readers(releases={("sys_eps", 2): {"scene": None, "occurrences": []}})
        built = scene.build(_system([package]), {"status": "ready", "placement": {
            "root": "eps", "loops": [], "occurrences": [{"occ": "eps", "source": "root", "pose": _pose()}]}},
            readers.builder())
        self.assertEqual([(b["id"], b["kind"], b["model"]) for b in built["bodies"]], [("eps", "package", None)])

    def test_a_package_flattens_its_frozen_scene_under_its_pose(self) -> None:
        """The engine's frozen shape: ``scene: {root, occurrences: [{occ, kind, source, placedBy, pose}]}``, where
        ``source`` is the occurrence's exact source and ``placedBy`` how it was placed."""
        inner = [_occurrence("pcu", "board", {"projectId": "p2", "commit": "c2"}, "PCU"),
                 _occurrence("bat", "package", {"systemId": "sys_bat", "release": 1}, "Battery")]
        frozen = {"root": "pcu", "occurrences": [
            {"occ": "pcu", "kind": "board", "source": {"projectId": "p2", "commit": "c2"}, "placedBy": "root",
             "pose": _pose()},
            {"occ": "bat", "kind": "package", "source": {"systemId": "sys_bat", "release": 1}, "placedBy": "mate",
             "pose": _pose(y=20.0)}]}
        cells = {"root": "cell", "occurrences": [{"occ": "cell", "kind": "device", "source": DEVICE, "placedBy": "root",
                                                  "pose": _pose(x=1.0)}]}
        readers = Readers(releases={("sys_eps", 2): {"scene": frozen, "occurrences": inner},
                                    ("sys_bat", 1): {"scene": cells,
                                                     "occurrences": [_occurrence("cell", "device", DEVICE, "Cell")]}})
        system = _system([_occurrence("carrier", "board", BOARD),
                          _occurrence("eps", "package", {"systemId": "sys_eps", "release": 2})])
        view = {"status": "ready", "placement": {"root": "carrier", "loops": [], "occurrences": [
            {"occ": "carrier", "source": "root", "pose": _pose()},
            {"occ": "eps", "source": "free", "pose": _pose(x=100.0)}]}}
        built = scene.build(system, view, readers.builder())
        # Each package is listed too (no model), its contents naming it as their parent.
        self.assertEqual([(b["id"], b["path"], b["name"], b["source"], b["parent"], b["model"], b["matrix"][12:15])
                          for b in built["bodies"]],
                         [("carrier", ["carrier"], "CARRIER", "root", None, "board:p1@c1", [0.0, 0.0, 0.0]),
                          ("eps", ["eps"], "EPS", "free", None, None, [100.0, 0.0, 0.0]),
                          ("eps/pcu", ["eps", "pcu"], "PCU", "root", "eps", "board:p2@c2", [100.0, 0.0, 0.0]),
                          ("eps/bat", ["eps", "bat"], "Battery", "mate", "eps", None, [100.0, 20.0, 0.0]),
                          ("eps/bat/cell", ["eps", "bat", "cell"], "Cell", "root", "eps/bat", "device:cmp1@rev1",
                           [101.0, 20.0, 0.0])])


@unittest.skipUnless(HAS_TEST_CLIENT, "fastapi test client unavailable")
@requires_scratch_postgres("systems scene route tests")
class SceneRouteTests(unittest.TestCase):
    def setUp(self) -> None:
        from app.api import systems as systems_api
        from app.core.security import AuthenticatedUser, require_viewer
        from app.services import event_log
        from app.services.workspace_schema_migrations import WORKSPACE_LEDGER
        from app.systems import store as system_store
        from support.postgres import scratch_schema
        from support.system_engine import FakeEngine

        self.scratch = scratch_schema(self, "systems_scene", ledgers=(WORKSPACE_LEDGER,))
        self.enterContext(patch.object(event_log, "connect", self.scratch.connection))
        self.store = system_store.SystemStore(self.scratch.connection, run_engine=FakeEngine())
        app = FastAPI()
        errors.install_error_handlers(app)
        app.include_router(systems_api.router)
        user = AuthenticatedUser(email="viewer@example.com", name="V", role="viewer")
        app.dependency_overrides[require_viewer] = lambda: user
        self.readers = Readers()
        self.placement = {"root": "obc", "loops": [], "occurrences": [
            {"occ": "obc", "source": "root", "pose": _pose()}]}

        class Views:
            def view(_self, system: dict) -> dict:
                return {"status": "ready", "placement": self.placement}

        self.requested_by: list[str] = []

        def builder(email: str) -> scene.SceneBuilder:
            self.requested_by.append(email)
            return self.readers.builder()

        for name, value in (("_store", self.store), ("_engine", Views()), ("_scene_builder", builder)):
            self.enterContext(patch.object(systems_api, name, value))
        self.client = TestClient(app)
        created = self.store.create("designer", name="S", folder_id=None, actor="d@example.com", actor_type="session")
        self.system_id = created["id"]
        with self.scratch.connect() as conn:
            conn.execute("UPDATE ws_systems SET document = jsonb_set(document, '{occurrences}', %s::jsonb) "
                         "WHERE id = %s", ('[{"id": "obc", "name": "OBC", "kind": "board", '
                                           '"source": {"projectId": "p1", "commit": "c1"}}]', self.system_id))
            conn.commit()

    def test_the_scene_answers_the_shape_with_the_etag(self) -> None:
        response = self.client.get(f"/api/systems/{self.system_id}/scene")
        self.assertEqual(response.status_code, 200)
        body = response.json()
        self.assertEqual(set(body), {"systemId", "revision", "status", "root", "models", "bodies"})
        self.assertEqual(response.headers["ETag"], f'"system:{self.system_id}:1"')
        self.assertEqual(body["bodies"], [{"id": "obc", "path": ["obc"], "name": "OBC", "kind": "board",
                                           "source": "root", "parent": None, "model": "board:p1@c1",
                                           "matrix": [1.0, 0.0, 0.0, 0.0, 0.0, 1.0, 0.0, 0.0, 0.0, 0.0, 1.0,
                                                      0.0, 0.0, 0.0, 0.0, 1.0]}])
        self.assertEqual(len(body["models"]["board:p1@c1"]["toBody"]), 16)
        self.assertEqual(self.requested_by, ["viewer@example.com"])

    def test_a_pending_board_is_a_202_and_an_old_revision_a_412(self) -> None:
        self.readers.boards[("p1", "c1")] = {"status": "pending"}
        pending = self.client.get(f"/api/systems/{self.system_id}/scene", params={"revision": 1})
        self.assertEqual((pending.status_code, pending.json()["status"], pending.headers["Retry-After"]),
                         (202, "pending", "3"))
        self.assertIsNone(pending.json()["bodies"][0]["model"])
        stale = self.client.get(f"/api/systems/{self.system_id}/scene", params={"revision": 9})
        self.assertEqual(stale.status_code, 412)
        self.assertEqual(stale.headers["ETag"], f'"system:{self.system_id}:1"')


class SceneToolTests(unittest.TestCase):
    def test_the_mcp_tool_reads_the_route(self) -> None:
        from app.services.mcp import registry
        from app.services.mcp import tools as _tools  # noqa: F401  (registers every tool)

        from app.core.config import settings

        with patch.object(settings, "PRISM_SYSTEMS_ENABLED", True):
            tool = registry.tool_named("system_scene")
        self.assertEqual(tool.route, ("get", "/api/v1/systems/{system_id}/scene"))
        self.assertEqual(tool.args({"system_id": "sys_1"}), ({"system_id": "sys_1"}, {}))
        self.assertEqual(tool.args({"system_id": "sys_1", "revision": 4}), ({"system_id": "sys_1"}, {"revision": 4}))
        self.assertFalse(tool.write)


if __name__ == "__main__":
    unittest.main()
