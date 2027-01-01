"""Deterministic regression tests for batched git release listing in git_service."""

from __future__ import annotations

import os
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import patch

from fastapi import FastAPI, HTTPException
from fastapi.testclient import TestClient

from app.api import projects as projects_api
from app.core.security import AuthenticatedUser, require_viewer
from app.services import git_service

ADMIN = AuthenticatedUser(email="admin@example.com", name="Admin", role="admin")


def _git(repo: Path, *args: str, date_ts: int | None = None) -> str:
    env = dict(os.environ)
    if date_ts is not None:
        stamp = f"{date_ts} +0000"
        env["GIT_AUTHOR_DATE"] = stamp
        env["GIT_COMMITTER_DATE"] = stamp
    return subprocess.run(
        ["git", "-C", str(repo), "-c", "user.name=Test", "-c", "user.email=test@example.com", *args],
        capture_output=True,
        text=True,
        check=True,
        env=env,
    ).stdout.strip()


class _SpawnCounter:
    def __init__(self) -> None:
        self.count = 0
        self._orig = subprocess.Popen.__init__

    def __enter__(self) -> _SpawnCounter:
        counter = self
        orig = self._orig

        def _wrapped(popen_self, *args, **kwargs):
            counter.count += 1
            return orig(popen_self, *args, **kwargs)

        self._patcher = patch.object(subprocess.Popen, "__init__", _wrapped)
        self._patcher.start()
        return self

    def __exit__(self, *exc) -> None:
        self._patcher.stop()


def _build_many_tags_repo(repo: Path, tag_count: int) -> None:
    repo.mkdir(parents=True, exist_ok=True)
    _git(repo, "init", "-q", "-b", "main")
    (repo / "boards" / "b0").mkdir(parents=True)
    (repo / "boards" / "b1").mkdir(parents=True)
    base_ts = 1700000000
    for idx in range(1, tag_count + 1):
        board = "b0" if idx % 2 == 0 else "b1"
        (repo / "boards" / board / "board.kicad_sch").write_text(f"(kicad_sch {idx})\n", encoding="utf-8")
        _git(repo, "add", "-A")
        _git(repo, "commit", "-qm", f"commit {idx}", date_ts=base_ts + idx * 60)
        if idx % 2 == 0:
            _git(repo, "tag", "-a", "-m", f"annotated {idx}", f"v{idx}.0", date_ts=base_ts + idx * 60)
        else:
            _git(repo, "tag", f"v{idx}.0")


class GitReleasesBatchingTests(unittest.TestCase):
    def test_releases_spawns_constant_git_subprocesses_for_single_and_monorepo(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            repo = Path(tmp) / "many_tags"
            tag_count = 30
            _build_many_tags_repo(repo, tag_count)

            app = FastAPI()
            app.include_router(projects_api.router, prefix="/api/projects")
            app.dependency_overrides[require_viewer] = lambda: ADMIN
            client = TestClient(app)
            project = SimpleNamespace(
                id="p1",
                path=str(repo),
                project_file="board.kicad_pro",
                sub_path=None,
                parent_repo_path=str(repo),
            )

            cases = [
                ("single no-ref", None, "/api/projects/p1/releases?limit=9&include_total=false", 9),
                ("single with ref", None, "/api/projects/p1/releases?ref=main&limit=9&include_total=false", 9),
                ("mono no-ref", "boards/b0", "/api/projects/p1/releases?limit=9&include_total=false", 9),
                ("mono with ref", "boards/b0", "/api/projects/p1/releases?ref=main&limit=9&include_total=false", 9),
            ]

            for label, rel_path, url, expected_page_len in cases:
                with self.subTest(label=label):
                    with (
                        patch.object(projects_api, "get_project_for_role_or_404", return_value=project),
                        patch.object(projects_api.project_outputs, "repo_context", return_value=(str(repo), rel_path)),
                        patch.object(git_service.git_read_cache, "get", return_value=None),
                        patch.object(git_service.git_read_cache, "put"),
                        _SpawnCounter() as counter,
                    ):
                        resp = client.get(url)
                    self.assertEqual(resp.status_code, 200)
                    body = resp.json()
                    self.assertEqual(len(body["releases"]), expected_page_len)
                    self.assertTrue(body["has_more"])
                    # Unbatched code spawns 30+ subprocesses (single?ref) or 60+ (mono?ref).
                    self.assertLessEqual(
                        counter.count,
                        6,
                        f"{label} spawned {counter.count} git subprocesses for {tag_count} tags",
                    )

    def test_releases_exact_parity_across_tag_and_commit_edge_cases(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            repo = Path(tmp) / "edge_repo"
            repo.mkdir()
            _git(repo, "init", "-q", "-b", "main")
            ts = 1700000000

            # Root commit touching subproject with space and a dash-prefixed directory
            (repo / "boards" / "sub a").mkdir(parents=True)
            (repo / "-dashdir").mkdir(parents=True)
            (repo / "boards" / "sub a" / "a.kicad_sch").write_text("root\n", encoding="utf-8")
            (repo / "-dashdir" / "d.kicad_sch").write_text("dash\n", encoding="utf-8")
            (repo / "other.txt").write_text("root\n", encoding="utf-8")
            _git(repo, "add", "-A")
            _git(repo, "commit", "-qm", "root commit", date_ts=ts + 10)
            c_root = _git(repo, "rev-parse", "HEAD")
            _git(repo, "tag", "root-lw", c_root)
            _git(repo, "tag", "-a", "-m", "annotated root", "releases/root-ann", c_root, date_ts=ts + 10)

            # Commit touching only other.txt (should NOT match boards/sub a)
            (repo / "other.txt").write_text("v2\n", encoding="utf-8")
            _git(repo, "add", "-A")
            _git(repo, "commit", "-qm", "other only", date_ts=ts + 20)
            c_other = _git(repo, "rev-parse", "HEAD")
            _git(repo, "tag", "-a", "-m", "other tag", "other-ann", c_other, date_ts=ts + 20)

            # Side branch touching boards/sub a, merged into main (tagged merge touching sub a)
            _git(repo, "checkout", "-qb", "feat", c_root)
            (repo / "boards" / "sub a" / "b.kicad_sch").write_text("feat\n", encoding="utf-8")
            _git(repo, "add", "-A")
            _git(repo, "commit", "-qm", "feat sub a", date_ts=ts + 30)
            c_feat = _git(repo, "rev-parse", "HEAD")
            _git(repo, "tag", "feat-lw", c_feat)

            _git(repo, "checkout", "-q", "main")
            _git(repo, "merge", "--no-ff", "-qm", "merge feat", "feat", date_ts=ts + 40)
            c_merge_touch = _git(repo, "rev-parse", "HEAD")
            _git(repo, "tag", "-a", "-m", "merge touch", "merge-touch-ann", c_merge_touch, date_ts=ts + 40)

            # Side branch touching only other.txt, merged into main (tagged merge NOT touching sub a)
            _git(repo, "checkout", "-qb", "other-branch", c_merge_touch)
            (repo / "other.txt").write_text("v3\n", encoding="utf-8")
            _git(repo, "add", "-A")
            _git(repo, "commit", "-qm", "other branch commit", date_ts=ts + 50)
            _git(repo, "checkout", "-q", "main")
            (repo / "unrelated.txt").write_text("u\n", encoding="utf-8")
            _git(repo, "add", "-A")
            _git(repo, "commit", "-qm", "unrelated main", date_ts=ts + 60)
            _git(repo, "merge", "--no-ff", "-qm", "merge no touch", "other-branch", date_ts=ts + 70)
            c_merge_notouch = _git(repo, "rev-parse", "HEAD")
            _git(repo, "tag", "-a", "-m", "merge no touch", "merge-notouch-ann", c_merge_notouch, date_ts=ts + 70)

            # Unmerged branch with both annotated and lightweight tags touching boards/sub a
            _git(repo, "checkout", "-qb", "unmerged", c_root)
            (repo / "boards" / "sub a" / "unmerged.kicad_sch").write_text("u\n", encoding="utf-8")
            _git(repo, "add", "-A")
            _git(repo, "commit", "-qm", "unmerged commit", date_ts=ts + 80)
            c_unmerged = _git(repo, "rev-parse", "HEAD")
            _git(repo, "tag", "unmerged-lw", c_unmerged)
            _git(repo, "tag", "-a", "-m", "unmerged ann", "unmerged-ann", c_unmerged, date_ts=ts + 80)

            _git(repo, "checkout", "-q", "main")

            with (
                patch.object(git_service.git_read_cache, "get", return_value=None),
                patch.object(git_service.git_read_cache, "put"),
            ):
                # 1. All tags (no ref, no path): includes unmerged tags, sorted newest first
                all_rel = git_service.get_releases(str(repo))
                all_tags = [item["tag"] for item in all_rel]
                self.assertEqual(
                    set(all_tags),
                    {
                        "unmerged-ann",
                        "unmerged-lw",
                        "merge-notouch-ann",
                        "merge-touch-ann",
                        "feat-lw",
                        "other-ann",
                        "releases/root-ann",
                        "root-lw",
                    },
                )
                self.assertEqual(all_tags[2:6], ["merge-notouch-ann", "merge-touch-ann", "feat-lw", "other-ann"])

                # 2. Filtered to ref=main (no path): excludes unmerged branch tags
                main_rel = git_service.get_releases(str(repo), ref="main")
                self.assertEqual(
                    [item["tag"] for item in main_rel][:4],
                    ["merge-notouch-ann", "merge-touch-ann", "feat-lw", "other-ann"],
                )
                self.assertEqual(set(item["tag"] for item in main_rel[4:]), {"root-lw", "releases/root-ann"})
                # Annotated tag resolves to underlying commit SHA, not tag object SHA
                ann_item = next(item for item in main_rel if item["tag"] == "releases/root-ann")
                self.assertEqual(ann_item["full_hash"], c_root)
                self.assertEqual(ann_item["message"], "root commit")

                # 3. Monorepo path with space + ref=main: keeps root, feat, merge-touch; drops other, merge-notouch, unmerged
                sub_main = git_service.get_releases_filtered(str(repo), "boards/sub a", ref="main")
                self.assertEqual([item["tag"] for item in sub_main][:2], ["merge-touch-ann", "feat-lw"])
                self.assertEqual(set(item["tag"] for item in sub_main[2:]), {"root-lw", "releases/root-ann"})
                self.assertEqual(sub_main[0]["subproject_files_changed"], 2)
                self.assertEqual(sub_main[-1]["subproject_files_changed"], 1)

                # 4. Monorepo path with space, no ref: includes unmerged tags too
                sub_all = git_service.get_releases_filtered(str(repo), "boards/sub a")
                self.assertEqual(
                    set(item["tag"] for item in sub_all),
                    {"unmerged-ann", "unmerged-lw", "merge-touch-ann", "feat-lw", "root-lw", "releases/root-ann"},
                )

                # 5. Dash-prefixed relative_path protected by --
                dash_rel = git_service.get_releases_filtered(str(repo), "-dashdir", ref="main")
                self.assertEqual(set(item["tag"] for item in dash_rel), {"root-lw", "releases/root-ann"})

                # 6. Pagination with offset/limit/include_total
                page = git_service.get_releases_filtered(
                    str(repo), "boards/sub a", ref="main", limit=2, offset=1, include_total=True
                )
                self.assertEqual(page["total"], 4)
                self.assertEqual(page["limit"], 2)
                self.assertEqual(page["offset"], 1)
                self.assertTrue(page["has_more"])
                self.assertEqual(page["resolved_ref_sha"], c_merge_notouch)
                self.assertEqual(len(page["releases"]), 2)

                # 7. Detached HEAD parity
                _git(repo, "checkout", "-q", "--detach", c_merge_touch)
                detached = git_service.get_releases_filtered(str(repo), "boards/sub a", ref="HEAD")
                self.assertEqual(
                    set(item["tag"] for item in detached),
                    {"merge-touch-ann", "feat-lw", "root-lw", "releases/root-ann"},
                )

    def test_releases_bad_conditions_zero_tags_and_invalid_or_flag_refs(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            repo = Path(tmp) / "zero_tags"
            repo.mkdir()
            _git(repo, "init", "-q", "-b", "main")
            (repo / "README.md").write_text("hi\n", encoding="utf-8")
            _git(repo, "add", ".")
            _git(repo, "commit", "-qm", "init")
            head = _git(repo, "rev-parse", "HEAD")

            with (
                patch.object(git_service.git_read_cache, "get", return_value=None),
                patch.object(git_service.git_read_cache, "put"),
            ):
                with _SpawnCounter() as counter:
                    page = git_service.get_releases_filtered(str(repo), "boards/b0", ref="main", limit=9)
                self.assertEqual(page["releases"], [])
                self.assertEqual(page["total"], 0)
                self.assertFalse(page["has_more"])
                self.assertEqual(page["resolved_ref_sha"], head)
                self.assertLessEqual(counter.count, 3)

                for bad_ref in ("does-not-exist", "--all", "--merged=HEAD", "-n"):
                    with self.subTest(bad_ref=bad_ref):
                        with self.assertRaises(HTTPException) as ctx:
                            git_service.get_releases(str(repo), ref=bad_ref)
                        self.assertEqual(ctx.exception.status_code, 404)

    def test_releases_shallow_boundary_commit_parity(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            origin = Path(tmp) / "origin"
            shallow = Path(tmp) / "shallow"
            origin.mkdir()
            _git(origin, "init", "-q", "-b", "main")
            ts = 1700000000

            (origin / "board").mkdir()
            for idx in (1, 2, 3):
                (origin / "board" / "a.kicad_sch").write_text(f"v{idx}\n", encoding="utf-8")
                _git(origin, "add", "-A")
                _git(origin, "commit", "-qm", f"c{idx}", date_ts=ts + idx * 10)
                _git(origin, "tag", "-a", "-m", f"tag {idx}", f"v{idx}", date_ts=ts + idx * 10)

            subprocess.run(
                ["git", "clone", "-q", "--depth=2", f"file://{origin}", str(shallow)],
                check=True,
                capture_output=True,
                text=True,
            )

            repo = git_service.Repo(str(shallow))
            boundary_sha = _git(shallow, "rev-parse", "v2^{commit}")
            head_sha = _git(shallow, "rev-parse", "v3^{commit}")
            self.assertTrue(repo.commit(boundary_sha).parents)

            # Match unbatched baseline `git diff-tree` (without --root on boundary commits that still list parents).
            baseline_boundary = repo.git.diff_tree(
                "--no-commit-id", "--name-only", "-r", "-m", boundary_sha, "--", "board"
            )
            self.assertEqual(baseline_boundary, "")

            # Confirm include_root=True would have erroneously matched the shallow boundary commit.
            self.assertEqual(
                git_service._commits_touching_path(repo, [boundary_sha], "board", include_root=True),
                {boundary_sha},
            )
            self.assertEqual(
                git_service._commits_touching_path(repo, [boundary_sha], "board", include_root=False),
                set(),
            )

            with (
                patch.object(git_service.git_read_cache, "get", return_value=None),
                patch.object(git_service.git_read_cache, "put"),
            ):
                releases = git_service.get_releases_filtered(str(shallow), "board", ref="main")
            self.assertEqual([item["tag"] for item in releases], ["v3"])
            self.assertEqual(releases[0]["full_hash"], head_sha)

    def test_releases_sibling_prefix_empty_commit_and_nested_tags(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            repo_dir = Path(tmp) / "edge2"
            repo_dir.mkdir()
            _git(repo_dir, "init", "-q", "-b", "main")
            ts = 1700000000

            # Root commit with board/ and board2/
            (repo_dir / "board").mkdir()
            (repo_dir / "board2").mkdir()
            (repo_dir / "board" / "a.kicad_sch").write_text("1\n", encoding="utf-8")
            (repo_dir / "board2" / "b.kicad_sch").write_text("1\n", encoding="utf-8")
            _git(repo_dir, "add", "-A")
            _git(repo_dir, "commit", "-qm", "init", date_ts=ts + 10)
            _git(repo_dir, "tag", "v-init", date_ts=ts + 10)

            # Commit touching only sibling prefix directory `board2/`
            (repo_dir / "board2" / "b.kicad_sch").write_text("2\n", encoding="utf-8")
            _git(repo_dir, "add", "-A")
            _git(repo_dir, "commit", "-qm", "board2 only", date_ts=ts + 20)
            _git(repo_dir, "tag", "v-board2", date_ts=ts + 20)

            # Commit touching `board/` with a nested annotated tag (outer -> inner -> commit)
            (repo_dir / "board" / "a.kicad_sch").write_text("2\n", encoding="utf-8")
            _git(repo_dir, "add", "-A")
            _git(repo_dir, "commit", "-qm", "board touch", date_ts=ts + 30)
            c_board = _git(repo_dir, "rev-parse", "HEAD")
            _git(repo_dir, "tag", "-a", "-m", "inner tag", "v-inner", c_board, date_ts=ts + 30)
            _git(repo_dir, "tag", "-a", "-m", "outer tag", "v-outer", "refs/tags/v-inner", date_ts=ts + 31)

            # Empty commit tagged on main
            _git(repo_dir, "commit", "--allow-empty", "-qm", "empty release", date_ts=ts + 40)
            _git(repo_dir, "tag", "-a", "-m", "empty tag", "v-empty", date_ts=ts + 40)

            # Nested tag on unmerged branch
            _git(repo_dir, "checkout", "-qb", "side", c_board)
            (repo_dir / "board" / "a.kicad_sch").write_text("side\n", encoding="utf-8")
            _git(repo_dir, "add", "-A")
            _git(repo_dir, "commit", "-qm", "side board", date_ts=ts + 50)
            c_side = _git(repo_dir, "rev-parse", "HEAD")
            _git(repo_dir, "tag", "-a", "-m", "side inner", "v-side-inner", c_side, date_ts=ts + 50)
            _git(repo_dir, "tag", "-a", "-m", "side outer", "v-side-outer", "refs/tags/v-side-inner", date_ts=ts + 51)
            _git(repo_dir, "checkout", "-q", "main")

            with (
                patch.object(git_service.git_read_cache, "get", return_value=None),
                patch.object(git_service.git_read_cache, "put"),
            ):
                all_rel = git_service.get_releases(str(repo_dir), ref="main")
                all_tags = [item["tag"] for item in all_rel]
                self.assertIn("v-empty", all_tags)
                self.assertIn("v-outer", all_tags)
                self.assertIn("v-inner", all_tags)
                self.assertNotIn("v-side-outer", all_tags)
                outer = next(item for item in all_rel if item["tag"] == "v-outer")
                self.assertEqual(outer["full_hash"], c_board)
                self.assertEqual(outer["message"], "board touch")

                board_rel = git_service.get_releases_filtered(str(repo_dir), "board", ref="main")
                board_tags = [item["tag"] for item in board_rel]
                self.assertEqual(set(board_tags[:2]), {"v-inner", "v-outer"})
                self.assertEqual(board_tags[2:], ["v-init"])
                self.assertNotIn("v-board2", board_tags)
                self.assertNotIn("v-empty", board_tags)

                board_unfiltered = git_service.get_releases_filtered(str(repo_dir), "board")
                self.assertIn("v-side-outer", [item["tag"] for item in board_unfiltered])

    def test_commits_touching_path_handles_non_utf8_stderr_and_ambient_git_dir(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            repo_a = Path(tmp) / "repo_a"
            repo_b = Path(tmp) / "repo_b"
            repo_a.mkdir()
            repo_b.mkdir()
            for r in (repo_a, repo_b):
                _git(r, "init", "-q", "-b", "main")
                (r / "board").mkdir()
                (r / "board" / "a.kicad_sch").write_text("1\n", encoding="utf-8")
                _git(r, "add", "-A")
                _git(r, "commit", "-qm", "init")
            (repo_a / "board" / "a.kicad_sch").write_text("2\n", encoding="utf-8")
            _git(repo_a, "add", "-A")
            _git(repo_a, "commit", "-qm", "second")
            sha_a = _git(repo_a, "rev-parse", "HEAD")

            # Ambient GIT_DIR pointing at repo_b must not override repo_a.
            repo = git_service.Repo(str(repo_a))
            with patch.dict(os.environ, {"GIT_DIR": str(repo_b / ".git")}):
                touched = git_service._commits_touching_path(repo, [sha_a], "board")
            self.assertEqual(touched, {sha_a})

            # Non-UTF8 stderr from git executable must not raise UnicodeDecodeError.
            fake_git = Path(tmp) / "fake_git.py"
            fake_git.write_text(
                f"#!{sys.executable}\n"
                "import sys\n"
                "sys.stdout.buffer.write((sys.stdin.readline().strip() + '\\n').encode('ascii'))\n"
                "sys.stderr.buffer.write(b'warn: bad bytes \\xff\\xfe\\x80\\n')\n"
                "sys.exit(0)\n",
                encoding="utf-8",
            )
            fake_git.chmod(0o755)
            fake_repo = SimpleNamespace(
                git=SimpleNamespace(GIT_PYTHON_GIT_EXECUTABLE=str(fake_git)),
                git_dir=repo.git_dir,
            )
            self.assertEqual(git_service._commits_touching_path(fake_repo, [sha_a], "board"), {sha_a})


if __name__ == "__main__":
    unittest.main()
