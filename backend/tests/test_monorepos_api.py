"""Browsing the folders of a repository that holds several projects."""

from __future__ import annotations

import tempfile
import unittest
from pathlib import Path
from unittest import mock

from fastapi.testclient import TestClient

from app.api import monorepos as api
from app.core.security import AuthenticatedUser, require_viewer
from app.main import app

REPOS = [
    {"id": "r1", "name": "boards", "clone_path": "boards", "last_synced_at": None, "url": "https://example.com/b.git"},
    {"id": "r2", "name": "secret-repo", "clone_path": "secret-repo", "last_synced_at": None, "url": None},
]


def _project(project_id: str, repo_id: str, path: str) -> dict:
    return {"id": project_id, "name": project_id, "repo_id": repo_id, "relative_path": path}


VISIBLE = [_project("amp", "r1", "rf/amp"), _project("psu", "r1", "psu")]
HIDDEN = [
    _project("radar", "r1", "classified/radar"),
    _project("mixer", "r1", "rf/mixer"),
    _project("ghost", "r2", "ghost"),
]


class MonorepoRouteTests(unittest.TestCase):
    def setUp(self) -> None:
        base = Path(self.enterContext(tempfile.TemporaryDirectory()))
        self.root = base / "boards"
        for folder in ("rf/amp", "rf/mixer/gerbers", "psu", "classified/radar", "docs", "archive/old", ".git/refs"):
            (self.root / folder).mkdir(parents=True)
        (base / "outside").mkdir()
        (self.root / "escape").symlink_to(base / "outside", target_is_directory=True)

        def projects(role=None):
            return VISIBLE + ([] if role else HIDDEN)

        workspace = self.workspace = mock.Mock()
        workspace.get_all_projects.side_effect = projects
        workspace.get_repositories.return_value = REPOS
        workspace._abs_clone_path.side_effect = lambda path: str(base / path)
        self.enterContext(mock.patch.object(api, "workspace", workspace))
        self.enterContext(mock.patch.object(api.project_service, "get_project_thumbnail_path", return_value=None))
        self.enterContext(mock.patch.dict(app.dependency_overrides, {
            require_viewer: lambda: AuthenticatedUser(email="v@example.com", name="V", role="viewer"),
        }))
        # The real app: ``/projects/{project_id}`` must not answer for ``/projects/monorepos``.
        self.client = TestClient(app)

    def get(self, path: str = "", **params):
        return self.client.get(f"/api/v1/projects/monorepos{path}", params=params)

    def structure(self, subpath: str = "") -> dict:
        response = self.get("/boards/structure", subpath=subpath)
        self.assertEqual(response.status_code, 200, response.text)
        return response.json()

    def test_lists_only_repositories_with_a_visible_project(self) -> None:
        self.assertEqual(self.get().json(), [
            {"name": "boards", "project_count": 2, "last_synced": None, "repo_url": "https://example.com/b.git"},
        ])

    def test_root_leaves_out_hidden_archived_dot_and_linked_folders(self) -> None:
        body = self.structure()
        self.assertEqual([folder["name"] for folder in body["folders"]], ["docs", "psu", "rf"])
        self.assertEqual([project["id"] for project in body["projects"]], ["psu"])

    def test_a_folder_does_not_name_or_count_its_hidden_project(self) -> None:
        self.assertEqual({f["name"]: f["item_count"] for f in self.structure()["folders"]}["rf"], 1)
        body = self.structure("rf")
        self.assertEqual(body["current_path"], "rf")
        self.assertEqual([folder["path"] for folder in body["folders"]], ["rf/amp"])

    def test_hidden_paths_look_missing(self) -> None:
        for path in ("classified", "classified/radar", "rf/mixer", "rf/mixer/gerbers", ".git", "nope"):
            with self.subTest(path=path):
                response = self.get("/boards/structure", subpath=path)
                self.assertEqual((response.status_code, response.json()["detail"]), (404, "Path not found"))

    def test_a_path_cannot_leave_the_repository(self) -> None:
        for path in ("..", "../outside", "/etc", "escape", "psu/../../outside", "\0"):
            with self.subTest(path=path):
                self.assertEqual(self.get("/boards/structure", subpath=path).status_code, 404)

    def test_another_spelling_of_a_hidden_folder_looks_missing(self) -> None:
        # A case-insensitive disk opens these.
        for path in ("Classified", "CLASSIFIED/RADAR"):
            with self.subTest(path=path):
                self.assertEqual(self.get("/boards/structure", subpath=path).status_code, 404)

    def use(self, visible: list[dict], hidden: list[dict], *folders: str) -> None:
        for folder in folders:
            (self.root / folder).mkdir(parents=True, exist_ok=True)
        self.workspace.get_all_projects.side_effect = lambda role=None: visible + ([] if role else hidden)

    def test_the_nearest_project_decides_for_a_folder_inside_it(self) -> None:
        self.use([_project("in", "r1", "a/b")], [_project("out", "r1", "a")], "a/b/gerbers", "a/secret-fab")
        self.assertEqual([f["name"] for f in self.structure("a")["folders"]], ["b"])
        self.assertEqual([f["name"] for f in self.structure("a/b")["folders"]], ["gerbers"])
        self.structure("a/b/gerbers")
        self.assertEqual(self.get("/boards/structure", subpath="a/secret-fab").status_code, 404)

    def test_a_hidden_project_at_the_root_conceals_its_own_folders(self) -> None:
        self.use([_project("psu", "r1", "psu")], [_project("root", "r1", ".")])
        body = self.structure()
        self.assertEqual([f["name"] for f in body["folders"]], ["psu"])
        self.assertEqual([p["id"] for p in body["projects"]], ["psu"])

    def test_every_visible_project_is_counted_and_listed(self) -> None:
        self.use(
            [_project("one", "r1", "a"), _project("two", "r1", "a"), _project("root", "r1", ".")],
            [_project("three", "r1", "a")], "a/fab",
        )
        self.assertEqual(self.get().json()[0]["project_count"], 3)
        self.assertEqual([p["id"] for p in self.structure()["projects"]], ["one", "two", "root"])
        self.structure("a/fab")

    def test_a_project_missing_from_the_checkout_can_still_be_found(self) -> None:
        # Importing another branch leaves the shared checkout as it is.
        self.use([_project("new", "r1", "new/board")], [])
        self.assertIn("new", [f["name"] for f in self.structure()["folders"]])
        self.assertEqual([p["id"] for p in self.structure("new")["projects"]], ["new"])
        self.assertEqual(self.structure("new/board")["folders"], [])

    def test_a_project_path_through_a_link_shows_nothing_from_behind_it(self) -> None:
        (self.root.parent / "outside/private").mkdir()
        (self.root / "inside").symlink_to(self.root / "classified", target_is_directory=True)
        (self.root / "loop").symlink_to(self.root / "loop", target_is_directory=True)
        self.use(
            [_project(link, "r1", f"{link}/board") for link in ("escape", "inside", "loop")],
            [_project("radar", "r1", "classified/radar")],
        )
        for link in ("escape", "inside", "loop"):
            with self.subTest(link=link):
                self.assertEqual([f["name"] for f in self.structure(link)["folders"]], ["board"])
        self.assertEqual(self.get("/boards/structure", subpath="inside/radar").status_code, 404)

    def test_an_archive_folder_shows_only_for_a_visible_project_in_it(self) -> None:
        self.use([_project("kept", "r1", "archive/kept")], [])
        self.assertIn("archive", [f["name"] for f in self.structure()["folders"]])
        (self.root / "rf/old").mkdir()
        self.assertEqual({f["name"]: f["item_count"] for f in self.structure()["folders"]}["rf"], 2)

    def test_a_case_only_rename_does_not_uncover_a_hidden_project(self) -> None:
        self.use(VISIBLE, [_project("radar", "r1", "Classified/Radar")])
        self.assertNotIn("classified", [f["name"] for f in self.structure()["folders"]])
        self.assertEqual(self.get("/boards/structure", subpath="classified/radar").status_code, 404)

    def test_only_a_remote_address_is_returned(self) -> None:
        for url, shown in (
            ("https://example.com/b.git", True), ("ssh://git@example.com/b.git", True), ("git@example.com:b.git", True),
            ("/srv/repos/b", False), ("FILE:///srv/b", False), ("C:\\repos\\b", False), ("repos/b", False),
        ):
            with self.subTest(url=url):
                self.workspace.get_repositories.return_value = [{**REPOS[0], "url": url}]
                self.assertEqual(self.get().json()[0]["repo_url"], url if shown else None)

    def test_a_hidden_repository_and_a_path_as_a_name_look_missing(self) -> None:
        for name in ("secret-repo", "outside", "..", "%2e%2e", "..%2foutside"):
            with self.subTest(name=name):
                self.assertEqual(self.get(f"/{name}/structure").status_code, 404)


if __name__ == "__main__":
    unittest.main()
