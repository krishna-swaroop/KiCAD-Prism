"""A project opens on its repository's default branch, and follows it when it changes.

Prism used to open the branch picked at import (or the clone's checked-out
branch), so a repository whose default moved from ``main`` to another branch
after import kept opening on ``main``.
"""

from __future__ import annotations

import tempfile
import unittest
from pathlib import Path
from unittest import mock

from git import Repo

from app.services import (
    git_remote_access,
    git_service,
    project_auto_sync_service,
    project_import_service,
    project_revision,
)
from support.repo import commit_all, git, git_env, init_repo, write_files

BOARD = {"board/a.kicad_pro": "{}", "board/a.kicad_pcb": "(kicad_pcb)"}


class FollowsTheRemoteDefaultBranch(unittest.TestCase):
    def setUp(self) -> None:
        root = Path(self.enterContext(tempfile.TemporaryDirectory()))
        self.remote = root / "remote"
        self.main = init_repo(self.remote, BOARD)
        git(self.remote, "switch", "-q", "-c", "release")
        write_files(self.remote, {"board/a.kicad_pcb": "(kicad_pcb (version 2))"})
        self.release = commit_all(self.remote, "Release layout")
        git(self.remote, "switch", "-q", "main")
        self.clone = root / "clone"
        git(None, "clone", "-q", str(self.remote), str(self.clone))
        self.enterContext(mock.patch.object(git_remote_access, "git_env", return_value=git_env()))
        self.row = {"path": str(self.clone / "board"), "parent_repo_path": str(self.clone), "import_branch": "main"}

    def change_remote_default(self, branch: str) -> None:
        git(self.remote, "symbolic-ref", "HEAD", f"refs/heads/{branch}")

    def follow(self) -> None:
        project_import_service._follow_remote_default(Repo(self.clone), git_env(), 30)

    def test_the_clone_default_is_opened_before_any_change(self) -> None:
        branches = git_service.get_branches(str(self.clone), "board", import_branch="main")
        self.assertEqual(branches["default_ref"], "origin/main")
        self.assertEqual(project_revision.default_ref(self.row), "refs/remotes/origin/main")

    def test_a_changed_default_is_opened_after_sync_even_when_import_picked_main(self) -> None:
        self.change_remote_default("release")
        self.follow()

        branches = git_service.get_branches(str(self.clone), "board", import_branch="main")
        self.assertEqual(branches["default_ref"], "origin/release")
        ref = project_revision.default_ref(self.row)
        self.assertEqual(ref, "refs/remotes/origin/release")
        self.assertEqual(project_revision.resolve_commit(self.clone, ref), self.release)

    def test_a_default_that_lacks_the_project_falls_back_to_the_import_branch(self) -> None:
        git(self.remote, "switch", "-q", "-c", "docs-only", "main")
        git(self.remote, "rm", "-q", "-r", "board")
        write_files(self.remote, {"README.md": "docs"})
        commit_all(self.remote, "Docs only")
        git(self.remote, "switch", "-q", "main")
        git(self.clone, "fetch", "-q", "origin")
        self.change_remote_default("docs-only")
        self.follow()

        branches = git_service.get_branches(str(self.clone), "board", import_branch="release")
        self.assertEqual(branches["default_ref"], "origin/release")
        row = {**self.row, "import_branch": "release"}
        self.assertEqual(project_revision.default_ref(row), "refs/remotes/origin/release")

    def test_without_origin_head_the_import_branch_still_wins(self) -> None:
        git(self.clone, "remote", "set-head", "origin", "--delete")
        branches = git_service.get_branches(str(self.clone), "board", import_branch="release")
        self.assertEqual(branches["default_ref"], "origin/release")

    def test_auto_sync_fetches_when_only_the_default_branch_changed(self) -> None:
        self.assertTrue(project_auto_sync_service.remote_unchanged(str(self.clone)))
        self.change_remote_default("release")
        self.assertFalse(project_auto_sync_service.remote_unchanged(str(self.clone)))
        self.follow()
        self.assertTrue(project_auto_sync_service.remote_unchanged(str(self.clone)))

    def test_an_unreachable_remote_leaves_origin_head_alone(self) -> None:
        git(self.clone, "remote", "set-url", "origin", str(self.remote.parent / "gone"))
        self.follow()
        self.assertEqual(git(self.clone, "symbolic-ref", "refs/remotes/origin/HEAD"), "refs/remotes/origin/main")


if __name__ == "__main__":
    unittest.main()
