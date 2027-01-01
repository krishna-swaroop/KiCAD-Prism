"""A file from a project's repository cannot run as the signed-in viewer."""

from __future__ import annotations

import tempfile
import unittest
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import patch

from fastapi.testclient import TestClient

from app.api import projects as projects_api
from app.core.security import AuthenticatedUser, require_viewer
from app.main import app
from app.services import project_outputs
from support.repo import commit_all, init_repo

PAGE = "<script>fetch('/api/auth/me')</script>"


class RepositoryFileHeadersTests(unittest.TestCase):
    def setUp(self) -> None:
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.root = Path(temp.name)
        for name in ("page.html", "drawing.svg", "sheet.pdf"):
            (self.root / name).write_text(PAGE)
        (self.root / "ibom.html").write_text(f"<!DOCTYPE html><html><HEAD lang=x></HEAD>{PAGE}")
        init_repo(self.root)
        self.commit = commit_all(self.root, "files")
        project = SimpleNamespace(id="p", path=str(self.root), parent_repo_path=None, sub_path=None)
        user = AuthenticatedUser(email="v@example.com", name="V", picture="", role="viewer")
        app.dependency_overrides[require_viewer] = lambda: user
        self.addCleanup(app.dependency_overrides.pop, require_viewer, None)
        for target, name, value in (
            (projects_api, "get_project_for_role_or_404", lambda *_: project),
            (project_outputs, "repo_context", lambda *_: (str(self.root), None)),
            (project_outputs, "output_dir", lambda *_: str(self.root)),
            (project_outputs, "path_config_at", lambda *_: None),
            (project_outputs, "output_dir_in", lambda *_: ""),
        ):
            patcher = patch.object(target, name, value)
            patcher.start()
            self.addCleanup(patcher.stop)
        self.client = TestClient(app)

    def _urls(self, name: str) -> list[str]:
        base = "/api/projects/p"
        return [
            f"{base}/commits/{self.commit}/file?path={name}",
            f"{base}/download?path={name}&inline=true",
            f"{base}/download?path={name}&inline=true&commit={self.commit}",
            f"{base}/asset/{name}",
            f"{base}/asset/{name}?commit={self.commit}",
        ]

    def _policy(self, url: str) -> str:
        response = self.client.get(url)
        self.assertEqual(response.status_code, 200, response.text)
        return response.headers["content-security-policy"]

    def test_pages_and_drawings_get_an_origin_of_their_own(self) -> None:
        for name in ("page.html", "drawing.svg"):
            for url in self._urls(name):
                with self.subTest(url):
                    policy = self._policy(url)
                    self.assertTrue(policy.startswith("sandbox "), policy)
                    self.assertNotIn("allow-same-origin", policy)

    def test_the_interactive_bom_is_sandboxed_and_given_its_storage(self) -> None:
        item = SimpleNamespace(is_dir=False, path="ibom.html", name="ibom.html")
        with patch.object(project_outputs, "list_commit_files", lambda *_: [item]), \
             patch.object(projects_api.project_service, "find_ibom_file", lambda _: str(self.root / "ibom.html")):
            for url in ("/api/projects/p/ibom", f"/api/projects/p/ibom?commit={self.commit}"):
                with self.subTest(url):
                    policy = self._policy(url)
                    self.assertTrue(policy.startswith("sandbox "), policy)
                    self.assertNotIn("allow-same-origin", policy)
                    page = self.client.get(url)
                    self.assertTrue(page.text.startswith("<!DOCTYPE html><html><HEAD lang=x><script>\n(function"))
                    self.assertTrue(page.text.endswith("</script></HEAD>" + PAGE))
                    again = self.client.get(url, headers={"If-None-Match": page.headers["etag"]})
                    self.assertEqual(again.status_code, 304)

    def test_a_pdf_still_opens_in_the_browser(self) -> None:
        for url in self._urls("sheet.pdf"):
            with self.subTest(url):
                self.assertNotIn("sandbox", self._policy(url))


if __name__ == "__main__":
    unittest.main()
