"""What the Add palette can place (P1-09, design note §10): projects at their tip,
ready devices and the latest release of other systems, never a cycle."""

from __future__ import annotations

import sys
import unittest
import uuid
from pathlib import Path
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.core import errors  # noqa: E402
from app.services import event_log  # noqa: E402
from app.services.workspace_schema_migrations import WORKSPACE_LEDGER  # noqa: E402
from app.systems import addables, store as system_store  # noqa: E402
from support.postgres import requires_scratch_postgres, scratch_schema  # noqa: E402
from support.system_engine import FakeEngine  # noqa: E402

try:
    from fastapi import FastAPI
    from fastapi.testclient import TestClient

    HAS_TEST_CLIENT = True
except RuntimeError:  # pragma: no cover - httpx missing
    HAS_TEST_CLIENT = False

ACTOR = "designer@example.com"
DEVICE = {"componentId": "cmp_1", "revisionId": "rev_1", "name": "IMU", "mpn": "IMU-1", "manufacturer": "Acme"}


class LikeTests(unittest.TestCase):
    def test_wildcards_match_literally(self) -> None:
        self.assertEqual(addables._like(" A_b%c\\ "), "%a\\_b\\%c\\\\%")


@requires_scratch_postgres("system addables tests")
class AddablesTests(unittest.TestCase):
    def setUp(self) -> None:
        self.scratch = scratch_schema(self, "system_addables", ledgers=(WORKSPACE_LEDGER,))
        patcher = patch.object(event_log, "connect", self.scratch.connection)
        patcher.start()
        self.addCleanup(patcher.stop)
        self.store = system_store.SystemStore(self.scratch.connection, run_engine=FakeEngine())
        self.tips = {}
        self.devices = []

    def project(self, name: str, display: str | None = None, tip: str | None = None) -> str:
        project_id, repo_id = f"prj_{uuid.uuid4().hex[:8]}", f"repo_{uuid.uuid4().hex[:8]}"
        with self.scratch.connect() as conn:
            conn.execute("INSERT INTO ws_repositories (id, name, url, clone_path, cloned_at)"
                         " VALUES (%s, %s, %s, %s, NOW())", (repo_id, repo_id, f"https://example.invalid/{repo_id}.git", f"/x/{repo_id}"))
            conn.execute("INSERT INTO ws_projects (id, repo_id, name, display_name, registered_at, last_modified)"
                         " VALUES (%s, %s, %s, %s, NOW(), NOW())", (project_id, repo_id, name, display))
            conn.commit()
        if tip:
            self.tips[project_id] = tip
        return project_id

    def system(self, name: str) -> str:
        return self.store.create("designer", name=name, folder_id=None, actor=ACTOR, actor_type="session")["id"]

    def released(self, system_id: str, number: int, contains: list[str] = (), label: str = "") -> None:
        with self.scratch.connect() as conn:
            conn.execute(
                "INSERT INTO ws_system_releases (system_id, number, label, system_revision, document, resolved, view,"
                " contains, released_by, released_at)"
                " VALUES (%s, %s, %s, 1, '{}', '[]', '{}', %s, %s, NOW())",
                (system_id, number, label, list(contains), ACTOR))
            conn.commit()

    def search(self, query: str = "", **kwargs):
        def search_devices(q: str, n: int):
            self.devices.append((q, n))
            return [DEVICE]

        return addables.search("designer", query, connect=self.scratch.connection, read_tip=self.tips.get,
                               search_devices=search_devices, **kwargs)

    def test_each_kind_carries_the_source_an_op_pins(self) -> None:
        board = self.project("obc", "OBC", tip="a" * 40)
        inner = self.system("Power")
        self.released(inner, 1)
        self.released(inner, 2, label="qual")
        items = self.search()
        self.assertEqual([i["kind"] for i in items], ["board", "device", "package"])
        self.assertEqual(items[0], {"kind": "board", "name": "OBC", "detail": "a" * 12,
                                    "source": {"projectId": board, "commit": "a" * 40}})
        self.assertEqual(items[1]["source"], {"componentId": "cmp_1", "revisionId": "rev_1"})
        self.assertEqual(items[1]["detail"], "Acme · IMU-1")
        self.assertEqual(items[2], {"kind": "package", "name": "Power", "detail": "release 2 · qual",
                                    "source": {"systemId": inner, "release": 2}})

    def test_a_system_never_released_is_listed_without_a_source(self) -> None:
        self.system("Draft")
        packages = [i for i in self.search(devices=False) if i["kind"] == "package"]
        self.assertEqual(packages, [{"kind": "package", "name": "Draft", "detail": "no release", "source": None}])

    def test_a_board_without_a_tip_has_no_source(self) -> None:
        self.project("bare")
        self.assertIsNone(self.search("bare", devices=False)[0]["source"])

    def test_the_query_and_the_device_switch_filter(self) -> None:
        self.project("obc_main", tip="b" * 40)
        self.project("eps", tip="c" * 40)
        items = self.search("OBC_", devices=False, limit=5)
        self.assertEqual([i["name"] for i in items], ["obc_main"])
        self.assertEqual(self.devices, [])

    def test_the_edited_system_and_releases_containing_it_are_left_out(self) -> None:
        edited, outer, other = self.system("edited"), self.system("outer"), self.system("other")
        self.released(edited, 1)
        self.released(outer, 1, contains=[edited])
        self.released(other, 1)
        names = [i["name"] for i in self.search(system=edited, devices=False) if i["kind"] == "package"]
        self.assertEqual(names, ["other"])
        self.assertEqual(len([i for i in self.search(devices=False) if i["kind"] == "package"]), 3)

    def test_a_deleted_system_is_not_offered(self) -> None:
        gone = self.system("gone")
        self.released(gone, 1)
        with self.scratch.connect() as conn:
            conn.execute("UPDATE ws_systems SET deleted_at = NOW() WHERE id = %s", (gone,))
            conn.commit()
        self.assertEqual([i for i in self.search(devices=False) if i["kind"] == "package"], [])


@unittest.skipUnless(HAS_TEST_CLIENT, "fastapi test client unavailable")
class AddablesRouteTests(unittest.TestCase):
    def client(self, role: str) -> TestClient:
        from app.api import systems as systems_api
        from app.core.security import AuthenticatedUser, require_viewer

        app = FastAPI()
        errors.install_error_handlers(app)
        app.include_router(systems_api.router)
        app.dependency_overrides[require_viewer] = lambda: AuthenticatedUser(email=ACTOR, name="D", role=role)
        return TestClient(app)

    def test_the_route_passes_the_query_and_hides_devices_without_catalog_read(self) -> None:
        calls = []

        def search(role, q, **kwargs):
            calls.append((role, q, kwargs))
            return [{"kind": "package", "name": "P", "detail": "release 1", "source": {"systemId": "s", "release": 1}}]

        with patch.object(addables, "search", search), \
                patch("app.core.policy.role_allows", lambda role, permission: role != "viewer"):
            page = self.client("designer").get("/api/systems/addables", params={"q": "p", "system": "s", "limit": 3})
            self.client("viewer").get("/api/systems/addables")
        self.assertEqual(page.status_code, 200)
        self.assertEqual(page.json()["items"][0]["source"], {"systemId": "s", "release": 1})
        self.assertEqual(calls[0], ("designer", "p", {"system": "s", "limit": 3, "devices": True}))
        self.assertFalse(calls[1][2]["devices"])


if __name__ == "__main__":
    unittest.main()
