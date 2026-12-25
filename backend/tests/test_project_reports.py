"""An HTML report from a repository opens with its files, which the sandbox asks for without the session."""

from __future__ import annotations

import tempfile
import unittest
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import patch
from urllib.parse import urljoin

from fastapi import HTTPException
from fastapi.testclient import TestClient

from app.api import project_reports, projects
from app.core.config import settings
from app.core.security import AuthenticatedUser, require_viewer
from app.main import app
from app.services import project_outputs, report_links
from support.repo import commit_all, init_repo

PAGE = "/api/projects/p/asset/docs/report/index.html"
BROWSER = {"Accept": "text/html,application/xhtml+xml,*/*;q=0.8"}


class ProjectReportTests(unittest.TestCase):
    def setUp(self) -> None:
        self.root = Path(self.enterContext(tempfile.TemporaryDirectory()))
        for name in ("docs/report/index.html", "docs/report/css/a.css", "docs/report/a.js", "docs/report/i.svg",
                     "docs/report/data.json", "docs/report/board.kicad_pcb", "docs/other.html", "docs/report-2/b.css"):
            (self.root / name).parent.mkdir(parents=True, exist_ok=True)
            (self.root / name).write_text(f"old {name}")
        init_repo(self.root)
        self.commit = commit_all(self.root, "files")
        (self.root / "docs/report/a.js").write_text("new")
        project = SimpleNamespace(id="p", path=str(self.root), parent_repo_path=None, sub_path=None)
        self.lookup = self.enterContext(patch.object(project_reports, "get_project_for_role_or_404", return_value=project))
        self.enterContext(patch.object(projects, "get_project_for_role_or_404", return_value=project))
        self.enterContext(patch.object(project_outputs, "repo_context", lambda *_: (str(self.root), None)))
        self.enterContext(patch.object(settings, "SESSION_SECRET", "test-only-value"))
        self.enterContext(patch.dict(app.dependency_overrides, {
            require_viewer: lambda: AuthenticatedUser(email="v@example.com", name="V", role="viewer"),
        }))
        self.client = TestClient(app, follow_redirects=False)

    def open(self, url: str = PAGE) -> str:
        response = self.client.get(url, headers=BROWSER)
        self.assertEqual(response.status_code, 307)
        # From here on there is no session.
        app.dependency_overrides.pop(require_viewer)
        return response.headers["location"]

    def test_a_page_opens_sandboxed_with_the_files_beside_it(self) -> None:
        page = self.open()
        response = self.client.get(page)
        self.assertEqual((response.status_code, response.text), (200, "old docs/report/index.html"))
        self.assertTrue(response.headers["content-security-policy"].startswith("sandbox "))
        self.assertNotIn("allow-same-origin", response.headers["content-security-policy"])
        self.assertEqual(response.headers["referrer-policy"], "no-referrer")
        for name, readable in (("css/a.css", True), ("a.js", True), ("i.svg", False), ("data.json", False)):
            with self.subTest(name):
                response = self.client.get(urljoin(page, name))
                self.assertEqual(response.status_code, 200)
                self.assertEqual("access-control-allow-origin" in response.headers, readable)
        self.lookup.assert_called_with("p", "viewer")

    def test_a_page_of_a_revision_gets_the_files_of_that_revision(self) -> None:
        page = self.open(f"{PAGE}?commit={self.commit}")
        self.assertEqual(self.client.get(urljoin(page, "a.js")).text, "old docs/report/a.js")

    def test_everything_else_needs_the_session(self) -> None:
        page = self.open()
        for name in ("board.kicad_pcb", "%2e%2e/other.html", "..%2freport-2/b.css"):
            with self.subTest(name):
                response = self.client.get(page.rsplit("/", 1)[0] + "/" + name)
                self.assertEqual(response.status_code, 307)
                self.assertTrue(response.headers["location"].startswith("/api/projects/p/asset/"))
        other = page.replace("docs/report/index.html", "docs/other.html")
        self.assertEqual(self.client.get(other).headers["location"], "/api/projects/p/asset/docs/other.html")

    def test_an_expired_address_goes_back_to_the_session(self) -> None:
        page = self.open(f"{PAGE}?commit={self.commit}")
        with patch.object(report_links.time, "time", return_value=report_links.time.time() + 3700):
            response = self.client.get(page)
        self.assertEqual(response.headers["location"], f"{PAGE}?commit={self.commit}")

    def test_an_address_prism_did_not_sign_opens_nothing(self) -> None:
        page = self.open()
        token = page.split("/")[5]
        for changed in (
            page.replace("/p/", "/q/"), page.replace(token, "x" + token), page.replace(token, token[:-1]),
            page.replace(token, token.split(".")[0]), page.replace(token, "é.é"),
        ):
            with self.subTest(changed):
                self.assertEqual(self.client.get(changed).status_code, 404)

    def test_a_project_hidden_from_the_role_stays_hidden(self) -> None:
        page = self.open()
        self.lookup.side_effect = HTTPException(status_code=404, detail="Project not found")
        self.assertEqual(self.client.get(page).status_code, 404)

    def test_an_api_client_still_gets_the_file_itself(self) -> None:
        response = self.client.get(PAGE)
        self.assertEqual((response.status_code, response.text), (200, "old docs/report/index.html"))


if __name__ == "__main__":
    unittest.main()
