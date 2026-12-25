"""The workspace bootstrap: what a role sees, the folder counts, and the version its ETag names."""

from __future__ import annotations

import unittest
import uuid

from fastapi import FastAPI
from fastapi.testclient import TestClient

from app.api import projects as projects_api
from app.api import workspace as workspace_api
from app.core.security import AuthenticatedUser, require_viewer
from app.services.postgres_database import database
from app.services.workspace_service import workspace
from support.postgres import requires_scratch_postgres


@requires_scratch_postgres("the workspace bootstrap")
class WorkspaceBootstrapTests(unittest.TestCase):
    def setUp(self) -> None:
        workspace.initialize()
        self.key = key = f"boot-{uuid.uuid4().hex[:8]}"
        self.addCleanup(self._delete)
        with database.connection() as conn:
            for suffix, parent, mode, roles in (
                ("open", None, "inherit", "[]"),
                ("child", f"{key}-open", "inherit", "[]"),
                ("closed", None, "roles", '["admin"]'),
            ):
                conn.execute(
                    "INSERT INTO ws_folders(id, name, parent_id, visibility_mode, allowed_roles, created_at, updated_at)"
                    " VALUES (%s, %s, %s, %s, %s::jsonb, now(), now())",
                    (f"{key}-{suffix}", f"{key} {suffix}", parent, mode, roles),
                )
            conn.execute(
                "INSERT INTO ws_repositories(id, name, url, clone_path, cloned_at)"
                " VALUES (%s, %s, 'https://example.com/r', 'clone', now())",
                (key, key),
            )
            for suffix, folder in (("a", "open"), ("b", "child"), ("c", "closed"), ("d", None)):
                conn.execute(
                    "INSERT INTO ws_projects(id, repo_id, name, description, relative_path, folder_id, registered_at, last_modified)"
                    " VALUES (%s, %s, %s, 'Größe Ω', %s, %s, now(), now())",
                    (f"{key}-{suffix}", key, f"{key} {suffix}", suffix, folder and f"{key}-{folder}"),
                )

    def _delete(self) -> None:
        with database.connection() as conn:
            conn.execute("DELETE FROM ws_projects WHERE repo_id = %s", (self.key,))
            conn.execute("DELETE FROM ws_repositories WHERE id = %s", (self.key,))
            conn.execute("DELETE FROM ws_folders WHERE id LIKE %s", (f"{self.key}-%",))

    def _client(self, role: str) -> TestClient:
        app = FastAPI()
        app.include_router(workspace_api.router, prefix="/api/workspace")
        app.include_router(projects_api.router, prefix="/api/projects")
        app.dependency_overrides[require_viewer] = lambda: AuthenticatedUser(email="t@example.com", name="T", role=role)
        return TestClient(app)

    def _mine(self, items: list[dict]) -> dict[str, dict]:
        return {item["id"].removeprefix(f"{self.key}-"): item for item in items if item["id"].startswith(self.key)}

    def test_each_role_gets_its_projects_folders_and_counts(self) -> None:
        for role, projects, folders in (
            ("admin", "abcd", {"open": (1, 2), "child": (1, 1), "closed": (1, 1)}),
            ("viewer", "abd", {"open": (1, 2), "child": (1, 1)}),
        ):
            with self.subTest(role=role):
                body = self._client(role).get("/api/workspace/bootstrap").json()
                self.assertEqual("".join(self._mine(body["projects"])), projects)
                counts = {
                    name: (folder["direct_project_count"], folder["total_project_count"])
                    for name, folder in self._mine(body["folders"]).items()
                }
                self.assertEqual(counts, folders)

    def test_etag_names_the_version_and_answers_304_until_it_changes(self) -> None:
        client = self._client("viewer")
        first = client.get("/api/workspace/bootstrap")
        self.assertEqual(first.headers["etag"], f'"workspace-{first.json()["version"]}-viewer"')
        self.assertIn("Größe Ω", first.text)
        again = {"If-None-Match": first.headers["etag"]}
        self.assertEqual(client.get("/api/workspace/bootstrap", headers=again).status_code, 304)
        with database.connection() as conn:
            conn.execute("UPDATE ws_projects SET description = 'new' WHERE id = %s", (f"{self.key}-a",))
        changed = client.get("/api/workspace/bootstrap", headers=again)
        self.assertEqual(changed.status_code, 200)
        self.assertEqual(self._mine(changed.json()["projects"])["a"]["description"], "new")
