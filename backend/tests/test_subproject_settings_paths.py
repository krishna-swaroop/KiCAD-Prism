"""A subproject's settings may name paths elsewhere in its repository (issue #1358).

A Type-2 project in ``kicad/`` whose ``.prism.json`` names ``../README.md`` and
``../docs`` must read them at a commit, as it already does from the working
tree. Paths a request supplies stay inside the folder the settings name, and
no setting reaches outside the repository.
"""

from __future__ import annotations

import subprocess
import sys
import tempfile
import unittest
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import patch

REPO_ROOT = Path(__file__).resolve().parents[1]
if str(REPO_ROOT) not in sys.path:  # pragma: no cover - import bootstrap
    sys.path.insert(0, str(REPO_ROOT))

from fastapi import HTTPException  # noqa: E402

from app.api import projects  # noqa: E402
from app.core import errors  # noqa: E402
from app.services import project_outputs  # noqa: E402

REFUSED = (HTTPException, errors.DomainError)


def _git(cwd: Path, *args: str) -> str:
    return subprocess.run(
        ["git", "-c", "user.name=t", "-c", "user.email=t@example.com", *args],
        cwd=cwd, check=True, capture_output=True, text=True,
    ).stdout.strip()


class SettingsPathInRepoTests(unittest.TestCase):
    def test_a_subproject_setting_may_reach_elsewhere_in_the_repository(self) -> None:
        self.assertEqual(project_outputs.settings_path_in_repo("kicad", "../README.md"), "README.md")
        self.assertEqual(project_outputs.settings_path_in_repo("kicad", "../docs"), "docs")
        self.assertEqual(project_outputs.settings_path_in_repo("hw/kicad", "../../docs/a"), "docs/a")
        self.assertEqual(project_outputs.settings_path_in_repo("kicad", "docs"), "kicad/docs")
        self.assertEqual(project_outputs.settings_path_in_repo("kicad", ".."), "")
        self.assertEqual(project_outputs.settings_path_in_repo(None, "docs\\guide.md"), "docs/guide.md")

    def test_no_setting_leaves_the_repository(self) -> None:
        for sub_path, value in (
            ("kicad", "../../etc/passwd"),
            ("kicad", "/etc/passwd"),
            (None, "../README.md"),
            (None, ".."),
            ("kicad", "docs/../../../x"),
        ):
            with self.subTest(sub_path=sub_path, value=value), self.assertRaises(errors.BadRequest):
                project_outputs.settings_path_in_repo(sub_path, value)


class SubprojectAtCommitTests(unittest.TestCase):
    """The reporter's layout, read through the real Git readers."""

    def setUp(self) -> None:
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.repo = Path(tmp.name) / "repo"
        for relative, text in {
            "README.md": "# Root readme\n",
            "docs/guide.md": "Guide\n",
            "other/notes.md": "A sibling project's notes\n",
            "kicad/README.md": "# Subproject readme\n",
            "kicad/board.kicad_pro": "{}\n",
        }.items():
            path = self.repo / relative
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_text(text)
        _git(self.repo, "init", "-q")
        _git(self.repo, "add", ".")
        _git(self.repo, "commit", "-q", "-m", "init")
        self.commit = _git(self.repo, "rev-parse", "HEAD")
        self.project = SimpleNamespace(id="p1", path=str(self.repo / "kicad"))
        self.config = SimpleNamespace(readme="../README.md", documentation="../docs")
        for target, value in (
            ("app.services.project_outputs.repo_context", lambda project: (str(self.repo), "kicad")),
            ("app.services.project_outputs.path_config_at", lambda project, commit: self.config),
        ):
            patcher = patch(target, value)
            patcher.start()
            self.addCleanup(patcher.stop)

    def test_the_readme_a_setting_names_above_the_subproject_is_read(self) -> None:
        self.assertEqual(projects._load_project_readme_content(self.project, self.commit), "# Root readme\n")

    def test_a_readme_inside_the_subproject_still_resolves_there(self) -> None:
        self.config.readme = "README.md"
        self.assertEqual(projects._load_project_readme_content(self.project, self.commit), "# Subproject readme\n")

    def test_a_missing_readme_is_none(self) -> None:
        self.config.readme = "../MISSING.md"
        self.assertIsNone(projects._load_project_readme_content(self.project, self.commit))

    def test_the_docs_folder_above_the_subproject_is_listed_and_read(self) -> None:
        listed = projects._docs_files_response(self.project, self.commit)
        self.assertEqual([item.path for item in listed], ["guide.md"])
        self.assertEqual(
            projects._doc_file_content_response(self.project, "guide.md", self.commit),
            {"content": "Guide\n", "path": "guide.md"},
        )

    def test_a_requested_doc_may_not_leave_the_docs_folder(self) -> None:
        for path in ("../other/notes.md", "../kicad/README.md", "/etc/passwd"):
            with self.subTest(path=path), self.assertRaises(REFUSED):
                projects._doc_file_content_response(self.project, path, self.commit)

    def test_a_setting_outside_the_repository_is_refused(self) -> None:
        self.config.readme = "../../README.md"
        with self.assertRaises(REFUSED):
            projects._load_project_readme_content(self.project, self.commit)
        self.config.documentation = "../../"
        with self.assertRaises(REFUSED):
            projects._docs_files_response(self.project, self.commit)


if __name__ == "__main__":
    unittest.main()
