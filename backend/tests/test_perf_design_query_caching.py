"""Deterministic regression tests for design-query, board-summary, and commit-resolution caching."""

from __future__ import annotations

import json
import os
import subprocess
import tempfile
import unittest
from pathlib import Path
from types import SimpleNamespace
from unittest import mock

from fastapi import FastAPI
from fastapi.testclient import TestClient

from app.api import project_semantic_index as semantic_api
from app.core.config import settings
from app.core.errors import install_error_handlers
from app.core.security import AuthenticatedUser, require_viewer
from app.services import project_revision, project_service, semantic_index_bundle, semantic_index_service
from app.services.design_bundle import archive as bundle_archive
from app.services.design_bundle import cli as bundle_cli
from app.services.design_bundle import store as bundle_store
from app.services.design_query import board_summary
from app.services.design_query import index as design_index
from app.services.design_query import revision as design_revision

ADMIN = AuthenticatedUser(email="admin@example.com", name="Admin", role="admin")
GEN_DIGEST = "a" * 64
REV_KEY_1 = "1" * 64
REV_KEY_2 = "2" * 64
MANIFEST_1 = "3" * 64
MANIFEST_2 = "4" * 64


def _git(repo: Path, *args: str) -> str:
    return subprocess.run(
        ["git", "-C", str(repo), *args],
        capture_output=True,
        text=True,
        check=True,
    ).stdout.strip()


def _make_repo(root: Path) -> tuple[Path, str, str, str]:
    repo = root / "repo"
    repo.mkdir()
    _git(repo, "init", "-b", "main")
    _git(repo, "config", "user.name", "Test")
    _git(repo, "config", "user.email", "test@example.com")
    (repo / "board.kicad_pro").write_text('{"v": 1}\n', encoding="utf-8")
    _git(repo, "add", ".")
    _git(repo, "commit", "-m", "initial")
    c1 = _git(repo, "rev-parse", "HEAD")
    blob_sha = _git(repo, "rev-parse", "HEAD:board.kicad_pro")
    (repo / "board.kicad_pro").write_text('{"v": 2}\n', encoding="utf-8")
    _git(repo, "add", ".")
    _git(repo, "commit", "-m", "second")
    c2 = _git(repo, "rev-parse", "HEAD")
    return repo, c1, c2, blob_sha


class _CountingSubprocess:
    """Context manager counting git subprocess invocations."""

    def __init__(self) -> None:
        self.calls: list[list[str]] = []
        self._orig = subprocess.run

    def __enter__(self) -> "_CountingSubprocess":
        def wrapped(args, *a, **kw):
            if isinstance(args, (list, tuple)) and args and str(args[0]) == "git":
                self.calls.append([str(part) for part in args])
            return self._orig(args, *a, **kw)

        self._patch = mock.patch("subprocess.run", side_effect=wrapped)
        self._patch.start()
        return self

    def __exit__(self, *exc) -> None:
        self._patch.stop()


class CommitResolutionCacheTests(unittest.TestCase):
    def setUp(self) -> None:
        project_revision.clear_commit_cache()
        self.addCleanup(project_revision.clear_commit_cache)

    def test_warm_head_and_pinned_sha_spawn_zero_git_processes(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            repo, c1, c2, _blob = _make_repo(Path(tmp))
            project = SimpleNamespace(
                id="p1",
                path=str(repo),
                parent_repo_path=str(repo),
                project_file="board.kicad_pro",
            )

            with _CountingSubprocess() as counter:
                self.assertEqual(design_revision.resolve(project, None), c2)
                self.assertEqual(len(counter.calls), 1)

                # Warm HEAD resolve spawns 0 git processes
                self.assertEqual(design_revision.resolve(project, None), c2)
                self.assertEqual(project_revision.resolve_commit(repo, "HEAD"), c2)
                self.assertEqual(len(counter.calls), 1)

                # Follow-up verified SHA resolve for HEAD commit also spawns 0 git processes
                self.assertEqual(project_revision.resolve_commit(repo, c2), c2)
                self.assertEqual(project_revision.resolve_commit(repo, c2.upper()), c2)
                self.assertEqual(len(counter.calls), 1)

                # First pinned SHA resolve for an older commit validates once, then caches
                self.assertEqual(project_revision.resolve_commit(repo, c1), c1)
                self.assertEqual(len(counter.calls), 2)
                self.assertEqual(project_revision.resolve_commit(repo, c1), c1)
                self.assertEqual(project_revision.resolve_commit(repo, c1.upper()), c1)
                self.assertEqual(len(counter.calls), 2)

            # _bundle_read on warm pinned and HEAD calls spawns 0 git processes
            with (
                mock.patch.object(semantic_index_bundle, "ready", return_value="ok") as ready_mock,
                _CountingSubprocess() as counter,
            ):
                self.assertEqual(semantic_index_service._bundle_read(project, c1), "ok")
                self.assertEqual(semantic_index_service._bundle_read(project, None), "ok")
                self.assertEqual(len(counter.calls), 0)
            self.assertEqual(ready_mock.call_args_list, [mock.call("p1", c1), mock.call("p1", c2)])

    def test_head_cache_invalidates_on_commit_branch_switch_and_detach(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            repo, c1, c2, _blob = _make_repo(Path(tmp))

            self.assertEqual(project_revision.resolve_commit(repo, "HEAD"), c2)

            # Advancing HEAD via a new commit invalidates immediately
            (repo / "board.kicad_pro").write_text('{"v": 3}\n', encoding="utf-8")
            _git(repo, "add", ".")
            _git(repo, "commit", "-m", "third")
            c3 = _git(repo, "rev-parse", "HEAD")
            self.assertNotEqual(c3, c2)
            self.assertEqual(project_revision.resolve_commit(repo, "HEAD"), c3)

            # Switching branches invalidates immediately
            _git(repo, "checkout", "-b", "feature", c1)
            self.assertEqual(project_revision.resolve_commit(repo, "HEAD"), c1)
            _git(repo, "checkout", "main")
            self.assertEqual(project_revision.resolve_commit(repo, "HEAD"), c3)

            # Packing refs + advancing branch invalidates immediately
            _git(repo, "pack-refs", "--all")
            self.assertEqual(project_revision.resolve_commit(repo, "HEAD"), c3)
            (repo / "board.kicad_pro").write_text('{"v": 4}\n', encoding="utf-8")
            _git(repo, "add", ".")
            _git(repo, "commit", "-m", "fourth")
            c4 = _git(repo, "rev-parse", "HEAD")
            self.assertEqual(project_revision.resolve_commit(repo, "HEAD"), c4)

            # Detaching HEAD invalidates immediately
            _git(repo, "checkout", "--detach", c2)
            self.assertEqual(project_revision.resolve_commit(repo, "HEAD"), c2)

    def test_unknown_or_non_commit_40_hex_sha_and_invalid_repo_fail_identically(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            base = Path(tmp)
            repo, _c1, _c2, blob_sha = _make_repo(base)
            unknown_sha = "0" * 40

            # Unknown 40-hex SHA raises RevisionNotFound every time (never cached)
            for _ in range(2):
                with self.assertRaises(project_revision.RevisionNotFound):
                    project_revision.resolve_commit(repo, unknown_sha)

            # Valid 40-hex blob SHA (not a commit) raises RevisionNotFound (never cached)
            for _ in range(2):
                with self.assertRaises(project_revision.RevisionNotFound):
                    project_revision.resolve_commit(repo, blob_sha)

            # Invalid (non-git) directory raises RevisionNotFound
            plain = base / "not-a-repo"
            plain.mkdir()
            with self.assertRaises(project_revision.RevisionNotFound):
                project_revision.resolve_commit(plain, unknown_sha)

            # HTTP semantic-index/identity returns 400 for nonexistent 40-hex SHA
            app = FastAPI()
            install_error_handlers(app)
            app.include_router(semantic_api.router, prefix="/api/projects")
            app.dependency_overrides[require_viewer] = lambda: ADMIN
            client = TestClient(app)
            project = SimpleNamespace(id="p1", path=str(repo), parent_repo_path=str(repo), project_file="board.kicad_pro")
            with mock.patch.object(semantic_api, "get_project_for_role_or_404", return_value=project):
                resp = client.get(f"/api/projects/p1/semantic-index/identity?commit={unknown_sha}")
            self.assertEqual(resp.status_code, 400)
            self.assertIn(unknown_sha, resp.json()["detail"])

    def test_head_stamp_handles_loose_same_stat_chained_symref_reftable_and_worktree_refs(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            base = Path(tmp)
            repo, c1, c2, _blob = _make_repo(base)

            # Same-mtime / same-size loose ref content update invalidates _head_commits
            ref_main = repo / ".git" / "refs" / "heads" / "main"
            self.assertEqual(project_revision.resolve_commit(repo, "HEAD"), c2)
            orig_stat = ref_main.stat()
            ref_main.write_text(f"{c1}\n", encoding="utf-8")
            os.utime(ref_main, ns=(orig_stat.st_atime_ns, orig_stat.st_mtime_ns))
            new_stat = ref_main.stat()
            self.assertEqual(new_stat.st_mtime_ns, orig_stat.st_mtime_ns)
            self.assertEqual(new_stat.st_size, orig_stat.st_size)
            self.assertEqual(project_revision.resolve_commit(repo, "HEAD"), c1)
            ref_main.write_text(f"{c2}\n", encoding="utf-8")
            os.utime(ref_main, ns=(orig_stat.st_atime_ns, orig_stat.st_mtime_ns))
            self.assertEqual(project_revision.resolve_commit(repo, "HEAD"), c2)

            # Chained symref update invalidates _head_commits
            ref_alias = repo / ".git" / "refs" / "heads" / "alias"
            ref_target = repo / ".git" / "refs" / "heads" / "target"
            ref_target.write_text(f"{c1}\n", encoding="utf-8")
            ref_alias.write_text("ref: refs/heads/target\n", encoding="utf-8")
            (repo / ".git" / "HEAD").write_text("ref: refs/heads/alias\n", encoding="utf-8")
            self.assertEqual(project_revision.resolve_commit(repo, "HEAD"), c1)
            alias_stat = ref_target.stat()
            ref_target.write_text(f"{c2}\n", encoding="utf-8")
            os.utime(ref_target, ns=(alias_stat.st_atime_ns, alias_stat.st_mtime_ns))
            self.assertEqual(project_revision.resolve_commit(repo, "HEAD"), c2)

            # Deep / cyclic symrefs bypass _head_stamp (return None)
            ref_alias.write_text("ref: refs/heads/alias\n", encoding="utf-8")
            self.assertIsNone(project_revision._head_stamp(repo))

            # Reftable bypasses _head_stamp via both reftable/ dir and .invalid HEAD
            (repo / ".git" / "HEAD").write_text("ref: refs/heads/main\n", encoding="utf-8")
            self.assertIsNotNone(project_revision._head_stamp(repo))
            (repo / ".git" / "HEAD").write_text("ref: refs/heads/.invalid\n", encoding="utf-8")
            self.assertIsNone(project_revision._head_stamp(repo))
            (repo / ".git" / "HEAD").write_text("ref: refs/heads/main\n", encoding="utf-8")
            reftable_dir = repo / ".git" / "reftable"
            reftable_dir.mkdir()
            self.assertIsNone(project_revision._head_stamp(repo))
            reftable_dir.rmdir()

            # Per-worktree ref in linked worktree gitdir is tracked separately from commondir
            wt_path = base / "wt"
            _git(repo, "worktree", "add", "--detach", str(wt_path), c1)
            wt_git_file = (wt_path / ".git").read_text(encoding="utf-8").strip()
            wt_gitdir = Path(wt_git_file.removeprefix("gitdir:").strip())
            wt_ref = wt_gitdir / "refs" / "worktree" / "local"
            wt_ref.parent.mkdir(parents=True, exist_ok=True)
            wt_ref.write_text(f"{c1}\n", encoding="utf-8")
            (wt_gitdir / "HEAD").write_text("ref: refs/worktree/local\n", encoding="utf-8")
            self.assertEqual(project_revision.resolve_commit(wt_path, "HEAD"), c1)
            wt_stat = wt_ref.stat()
            wt_ref.write_text(f"{c2}\n", encoding="utf-8")
            os.utime(wt_ref, ns=(wt_stat.st_atime_ns, wt_stat.st_mtime_ns))
            self.assertEqual(project_revision.resolve_commit(wt_path, "HEAD"), c2)

    def test_verified_commits_invalidate_on_pack_change_and_ttl(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            repo, c1, _c2, _blob = _make_repo(Path(tmp))
            pack_dir = repo / ".git" / "objects" / "pack"
            pack_dir.mkdir(parents=True, exist_ok=True)

            with _CountingSubprocess() as counter:
                self.assertEqual(project_revision.resolve_commit(repo, c1), c1)
                self.assertEqual(len(counter.calls), 1)
                self.assertEqual(project_revision.resolve_commit(repo, c1), c1)
                self.assertEqual(len(counter.calls), 1)

                # Changing objects/pack mtime invalidates _verified_commits
                cur = pack_dir.stat()
                os.utime(pack_dir, ns=(cur.st_atime_ns, cur.st_mtime_ns + 1_000_000))
                self.assertEqual(project_revision.resolve_commit(repo, c1), c1)
                self.assertEqual(len(counter.calls), 2)

                # TTL expiry forces re-validation
                with mock.patch.object(project_revision.time, "monotonic", return_value=10**9):
                    self.assertEqual(project_revision.resolve_commit(repo, c1), c1)
                    self.assertEqual(len(counter.calls), 3)

    def test_workspace_row_to_project_populates_path_settings(self) -> None:
        row = {
            "id": "p1",
            "name": "Demo",
            "description": "",
            "path": "/tmp/demo",
            "last_modified": "2026-01-01T00:00:00Z",
            "path_settings": {"pcb": "custom.kicad_pcb"},
        }
        project = project_service._workspace_row_to_project(row)
        self.assertEqual(project.path_settings, {"pcb": "custom.kicad_pcb"})


class DesignIndexCommitCacheTests(unittest.TestCase):
    def setUp(self) -> None:
        design_index.clear_cache()
        board_summary.clear_cache()
        self.addCleanup(design_index.clear_cache)
        self.addCleanup(board_summary.clear_cache)

    def test_commit_key_cache_skips_artifact_file_and_invalidates_on_delete_rebuild_and_clear(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            commit = "f" * 40
            idx_v1 = root / "index-v1.json"
            idx_v1.write_text(
                json.dumps({"components": [{"reference": "R1", "value": "10k"}], "nets": [], "terminals": []}),
                encoding="utf-8",
            )
            idx_v2 = root / "index-v2.json"
            idx_v2.write_text(
                json.dumps({"components": [{"reference": "R1", "value": "22k"}], "nets": [], "terminals": []}),
                encoding="utf-8",
            )

            with (
                mock.patch.object(settings, "KICAD_PROJECTS_ROOT", str(root)),
                mock.patch.object(settings, "PRISM_DESIGN_BUNDLE_ROOT", ""),
                mock.patch.object(bundle_cli, "generator", return_value=SimpleNamespace(digest=GEN_DIGEST)),
            ):
                archive = bundle_store.prepare("p1", REV_KEY_1, GEN_DIGEST)
                archive.write_bytes(b"bundle-v1")

                project = SimpleNamespace(
                    id="p1",
                    path=str(root / "repo"),
                    parent_repo_path=str(root / "repo"),
                    project_file="board.kicad_pro",
                    sub_path=None,
                    path_settings={},
                )
                art_v1 = semantic_index_bundle.ArtifactFile(
                    idx_v1,
                    REV_KEY_1,
                    GEN_DIGEST,
                    archive_path=archive,
                    archive_stamp=design_index.archive_stat_stamp(archive),
                    manifest_sha256=MANIFEST_1,
                    archive_revision_key=REV_KEY_1,
                )

                with mock.patch.object(
                    design_index.semantic_index_service, "artifact_file", return_value=art_v1
                ) as art_mock:
                    doc1, dk1 = design_index.load(project, commit)
                    self.assertEqual(dk1, REV_KEY_1)
                    self.assertEqual(doc1["components"][0]["value"], "10k")
                    self.assertEqual(art_mock.call_count, 1)

                    # Warm call skips semantic_index_service.artifact_file completely
                    doc2, dk2 = design_index.load(project, commit)
                    self.assertIs(doc2, doc1)
                    self.assertEqual(dk2, REV_KEY_1)
                    self.assertEqual(art_mock.call_count, 1)
                    self.assertEqual(design_index.cache_stats()["commitEntries"], 1)

                    # Changing project path_settings busts the commit cache signature
                    project_changed = SimpleNamespace(
                        id="p1",
                        path=str(root / "repo"),
                        parent_repo_path=str(root / "repo"),
                        project_file="board.kicad_pro",
                        sub_path=None,
                        path_settings={"pcb": "alt.kicad_pcb"},
                    )
                    design_index.load(project_changed, commit)
                    self.assertEqual(art_mock.call_count, 2)

                    # clear_cache() clears commit mapping and parsed index
                    design_index.clear_cache()
                    self.assertEqual(design_index.cache_stats()["commitEntries"], 0)
                    self.assertEqual(design_index.cache_stats()["entries"], 0)
                    design_index.load(project, commit)
                    self.assertEqual(art_mock.call_count, 3)

                    # In-process store.delete() invalidates cache
                    bundle_store.delete("p1", REV_KEY_1, GEN_DIGEST)
                    self.assertEqual(design_index.cache_stats()["commitEntries"], 0)
                    self.assertEqual(design_index.cache_stats()["entries"], 0)

                    # Recreate archive & warm again
                    archive = bundle_store.prepare("p1", REV_KEY_1, GEN_DIGEST)
                    archive.write_bytes(b"bundle-v1")
                    design_index.load(project, commit)
                    self.assertEqual(art_mock.call_count, 4)

                # External (cross-process) archive replacement via rename invalidates stale index
                replacement = archive.parent / ".replacement.tmp"
                replacement.write_bytes(b"bundle-v2-rebuilt")
                os.replace(replacement, archive)
                art_v2 = semantic_index_bundle.ArtifactFile(
                    idx_v2,
                    REV_KEY_1,
                    GEN_DIGEST,
                    archive_path=archive,
                    archive_stamp=design_index.archive_stat_stamp(archive),
                    manifest_sha256=MANIFEST_2,
                    archive_revision_key=REV_KEY_1,
                )
                with mock.patch.object(
                    design_index.semantic_index_service, "artifact_file", return_value=art_v2
                ) as art_mock:
                    doc_rebuilt, _ = design_index.load(project, commit)
                    self.assertEqual(art_mock.call_count, 1)
                    self.assertEqual(doc_rebuilt["components"][0]["value"], "22k")

                # External archive deletion causes cache miss (falls through to artifact_file)
                archive.unlink()
                with mock.patch.object(
                    design_index.semantic_index_service,
                    "artifact_file",
                    side_effect=RuntimeError("bundle-missing"),
                ) as art_mock:
                    with self.assertRaisesRegex(RuntimeError, "bundle-missing"):
                        design_index.load(project, commit)
                    self.assertEqual(art_mock.call_count, 1)

    def test_aliased_toctou_and_cross_project_cache_sharing(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            commit = "e" * 40
            idx_v1 = root / "idx-v1.json"
            idx_v1.write_text(
                json.dumps({"components": [{"reference": "R1", "value": "10k"}], "nets": [], "terminals": []}),
                encoding="utf-8",
            )
            idx_v2 = root / "idx-v2.json"
            idx_v2.write_text(
                json.dumps({"components": [{"reference": "R1", "value": "47k"}], "nets": [], "terminals": []}),
                encoding="utf-8",
            )
            archive_a = root / "a.prism"
            archive_b = root / "b.prism"
            archive_a.write_bytes(b"archive-a")
            archive_b.write_bytes(b"archive-b")
            stamp_a = design_index.archive_stat_stamp(archive_a)
            stamp_b = design_index.archive_stat_stamp(archive_b)
            assert stamp_a is not None and stamp_b is not None
            self.assertNotEqual(stamp_a[2], stamp_b[2])  # distinct inodes

            project_a = SimpleNamespace(
                id="pa", path=str(root / "ra"), parent_repo_path=str(root / "ra"),
                project_file="board.kicad_pro", sub_path=None, path_settings={},
            )
            project_b = SimpleNamespace(
                id="pb", path=str(root / "rb"), parent_repo_path=str(root / "rb"),
                project_file="board.kicad_pro", sub_path=None, path_settings={},
            )

            with mock.patch.object(bundle_cli, "generator", return_value=SimpleNamespace(digest=GEN_DIGEST)):
                # 1. Aliased read is NOT pinned in _COMMIT_KEY_CACHE, reuses _CACHE, and sees regenerated bundle
                aliased_v1 = semantic_index_bundle.ArtifactFile(
                    idx_v1, REV_KEY_1, GEN_DIGEST,
                    archive_path=archive_a, archive_stamp=stamp_a,
                    manifest_sha256=MANIFEST_1, archive_revision_key=REV_KEY_2, aliased=True,
                )
                with mock.patch.object(
                    design_index.semantic_index_service, "artifact_file", return_value=aliased_v1
                ) as art_mock:
                    doc1, dk1 = design_index.load(project_a, commit)
                    self.assertEqual(dk1, REV_KEY_1)
                    self.assertEqual(design_index.cache_stats()["commitEntries"], 0)
                    self.assertEqual(design_index.cache_stats()["entries"], 1)

                    doc2, _ = design_index.load(project_a, commit)
                    self.assertIs(doc2, doc1)
                    self.assertEqual(art_mock.call_count, 2)  # not pinned in _COMMIT_KEY_CACHE

                aliased_v2 = semantic_index_bundle.ArtifactFile(
                    idx_v2, REV_KEY_1, GEN_DIGEST,
                    archive_path=archive_a, archive_stamp=stamp_a,
                    manifest_sha256=MANIFEST_2, archive_revision_key=REV_KEY_1, aliased=True,
                )
                with mock.patch.object(
                    design_index.semantic_index_service, "artifact_file", return_value=aliased_v2
                ):
                    doc_regen, _ = design_index.load(project_a, commit)
                    self.assertEqual(doc_regen["components"][0]["value"], "47k")
                    self.assertEqual(design_index.cache_stats()["commitEntries"], 0)

                # 2. TOCTOU: mismatched fd-derived archive_stamp refuses to pin in _COMMIT_KEY_CACHE
                design_index.clear_cache()
                stale_stamp = (stamp_a[0] - 1, stamp_a[1], stamp_a[2])
                toctou_art = semantic_index_bundle.ArtifactFile(
                    idx_v1, REV_KEY_1, GEN_DIGEST,
                    archive_path=archive_a, archive_stamp=stale_stamp,
                    manifest_sha256=MANIFEST_1, archive_revision_key=REV_KEY_1, aliased=False,
                )
                with mock.patch.object(
                    design_index.semantic_index_service, "artifact_file", return_value=toctou_art
                ):
                    design_index.load(project_a, commit)
                    self.assertEqual(design_index.cache_stats()["commitEntries"], 0)

                # 3. Cross-project _CACHE sharing: distinct .prism inodes sharing revision_key + manifest_sha256 do not thrash
                design_index.clear_cache()
                art_pa = semantic_index_bundle.ArtifactFile(
                    idx_v1, REV_KEY_1, GEN_DIGEST,
                    archive_path=archive_a, archive_stamp=stamp_a,
                    manifest_sha256=MANIFEST_1, archive_revision_key=REV_KEY_1,
                )
                art_pb = semantic_index_bundle.ArtifactFile(
                    idx_v1, REV_KEY_1, GEN_DIGEST,
                    archive_path=archive_b, archive_stamp=stamp_b,
                    manifest_sha256=MANIFEST_1, archive_revision_key=REV_KEY_1,
                )
                with mock.patch.object(design_index.json, "load", wraps=json.load) as jload:
                    with mock.patch.object(design_index.semantic_index_service, "artifact_file", return_value=art_pa):
                        doc_a, _ = design_index.load(project_a, commit)
                    with mock.patch.object(design_index.semantic_index_service, "artifact_file", return_value=art_pb):
                        doc_b, _ = design_index.load(project_b, commit)
                    self.assertIs(doc_a, doc_b)
                    self.assertEqual(jload.call_count, 1)
                    self.assertEqual(design_index.cache_stats()["entries"], 1)

            # Archive.stat_stamp returns fd stamp while open and None once closed/unavailable
            snap = bundle_archive._Snapshot(archive_a)
            arch = bundle_archive.Archive(
                path=archive_a, manifest={"members": []}, manifest_bytes=b"{}", entries={}, snapshot=snap
            )
            self.assertEqual(arch.stat_stamp(), stamp_a)
            snap.close()
            self.assertIsNone(arch.stat_stamp())
            self.assertIsNone(
                bundle_archive.Archive(path=archive_a, manifest={"members": []}, manifest_bytes=b"{}", entries={}).stat_stamp()
            )


class BoardSummaryCacheTests(unittest.TestCase):
    def setUp(self) -> None:
        board_summary.clear_cache()
        self.addCleanup(board_summary.clear_cache)

    def _fake_read(
        self,
        archive_path: Path,
        revision_key: str,
        manifest_sha: str,
        payload: dict[str, dict],
        *,
        aliased: bool = False,
        archive_stamp: tuple[int, int, int] | None = None,
    ):
        read_json_calls: list[str] = []
        stamp = archive_stamp if archive_stamp is not None else design_index.archive_stat_stamp(archive_path)

        class FakeRead:
            def __init__(self) -> None:
                self.opened = SimpleNamespace(
                    revision_key=revision_key,
                    archive_revision_key=revision_key,
                    generator_digest=GEN_DIGEST,
                    aliased=aliased,
                    archive=SimpleNamespace(
                        path=archive_path,
                        manifest_sha256=manifest_sha,
                        stat_stamp=lambda: stamp,
                    ),
                )

            def ready(self, path: str) -> bool:
                return path in payload

            def json(self, path: str):
                read_json_calls.append(path)
                return payload[path]

            def size(self, path: str) -> int:
                return len(json.dumps(payload[path]).encode("utf-8"))

            def response_headers(self) -> dict[str, str]:
                return {}

        return FakeRead(), read_json_calls

    def test_board_summary_caches_members_across_warm_and_aliased_reads_and_invalidates(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            commit_a = "a" * 40
            commit_b = "b" * 40
            members_v1 = {
                board_summary.STACKUP: {"present": True, "layers": [], "copperLayers": ["F.Cu"]},
                board_summary.ROUTE_METRICS: {"nets": [{"netName": "GND", "routeLengthNm": 1_000_000, "viaCount": 2}]},
                board_summary.PLACEMENTS: {"footprints": []},
                board_summary.PROJECT: {"projectName": "demo", "netClasses": []},
            }
            members_v2 = {
                **members_v1,
                board_summary.PROJECT: {"projectName": "demo-rebuilt", "netClasses": []},
            }

            with (
                mock.patch.object(settings, "KICAD_PROJECTS_ROOT", str(root)),
                mock.patch.object(settings, "PRISM_DESIGN_BUNDLE_ROOT", ""),
                mock.patch.object(bundle_cli, "generator", return_value=SimpleNamespace(digest=GEN_DIGEST)),
            ):
                archive = bundle_store.prepare("p1", REV_KEY_1, GEN_DIGEST)
                archive.write_bytes(b"archive-v1")
                project = SimpleNamespace(
                    id="p1",
                    path=str(root / "repo"),
                    parent_repo_path=str(root / "repo"),
                    project_file="board.kicad_pro",
                    sub_path=None,
                    path_settings={},
                )

                fake_read, json_calls = self._fake_read(archive, REV_KEY_1, MANIFEST_1, members_v1)
                with mock.patch("app.services.design_bundle.consumer.bundle_read", return_value=fake_read) as br_mock:
                    m1, h1 = board_summary.load(project, commit_a)
                    self.assertEqual(br_mock.call_count, 1)
                    self.assertEqual(len(json_calls), 4)
                    self.assertEqual(h1, {})
                    self.assertEqual(m1[board_summary.PROJECT]["projectName"], "demo")

                    # Warm call: 0 bundle_read calls, 0 read.json calls
                    m2, h2 = board_summary.load(project, commit_a)
                    self.assertIs(m2, m1)
                    self.assertIsNot(h2, h1)
                    self.assertEqual(br_mock.call_count, 1)
                    self.assertEqual(len(json_calls), 4)

                    # Another commit pointing to the same bundle identity reuses parsed members (0 read.json calls)
                    m3, _ = board_summary.load(project, commit_b)
                    self.assertIs(m3, m1)
                    self.assertEqual(br_mock.call_count, 2)
                    self.assertEqual(len(json_calls), 4)

                    # clear_cache() forces re-read and re-parse
                    board_summary.clear_cache()
                    self.assertEqual(board_summary.cache_stats()["entries"], 0)
                    self.assertEqual(board_summary.cache_stats()["commitEntries"], 0)
                    board_summary.load(project, commit_a)
                    self.assertEqual(br_mock.call_count, 3)
                    self.assertEqual(len(json_calls), 8)

                    # store.delete() invalidates board_summary cache too
                    bundle_store.delete("p1", REV_KEY_1, GEN_DIGEST)
                    self.assertEqual(board_summary.cache_stats()["entries"], 0)
                    self.assertEqual(board_summary.cache_stats()["commitEntries"], 0)

                # External rebuild (new archive file + new manifest_sha256) invalidates stale cache
                archive = bundle_store.prepare("p1", REV_KEY_1, GEN_DIGEST)
                archive.write_bytes(b"archive-v1")
                fake_read_1, _ = self._fake_read(archive, REV_KEY_1, MANIFEST_1, members_v1)
                with mock.patch("app.services.design_bundle.consumer.bundle_read", return_value=fake_read_1):
                    m_before, _ = board_summary.load(project, commit_a)
                    self.assertEqual(m_before[board_summary.PROJECT]["projectName"], "demo")

                tmp_new = archive.parent / ".new.tmp"
                tmp_new.write_bytes(b"archive-v2-rebuilt")
                os.replace(tmp_new, archive)
                fake_read_2, json_calls_2 = self._fake_read(archive, REV_KEY_1, MANIFEST_2, members_v2)
                with mock.patch("app.services.design_bundle.consumer.bundle_read", return_value=fake_read_2) as br_mock:
                    m_after, _ = board_summary.load(project, commit_a)
                    self.assertEqual(br_mock.call_count, 1)
                    self.assertEqual(len(json_calls_2), 4)
                    self.assertEqual(m_after[board_summary.PROJECT]["projectName"], "demo-rebuilt")

    def test_board_summary_skips_commit_cache_for_aliased_and_toctou(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            commit = "c" * 40
            archive = root / "bundle.prism"
            archive.write_bytes(b"archive-v1")
            stamp = design_index.archive_stat_stamp(archive)
            assert stamp is not None
            payload_v1 = {
                board_summary.STACKUP: {"present": True, "layers": [], "copperLayers": []},
                board_summary.ROUTE_METRICS: {"nets": []},
                board_summary.PLACEMENTS: {"footprints": []},
                board_summary.PROJECT: {"projectName": "v1", "netClasses": []},
            }
            payload_v2 = {
                **payload_v1,
                board_summary.PROJECT: {"projectName": "v2", "netClasses": []},
            }
            project = SimpleNamespace(
                id="p1", path=str(root / "repo"), parent_repo_path=str(root / "repo"),
                project_file="board.kicad_pro", sub_path=None, path_settings={},
            )

            with mock.patch.object(bundle_cli, "generator", return_value=SimpleNamespace(digest=GEN_DIGEST)):
                # Aliased read skips _COMMIT_SUMMARY_CACHE while reusing _MEMBERS_CACHE
                read_aliased_1, calls_1 = self._fake_read(archive, REV_KEY_1, MANIFEST_1, payload_v1, aliased=True)
                with mock.patch("app.services.design_bundle.consumer.bundle_read", return_value=read_aliased_1) as br_mock:
                    m1, _ = board_summary.load(project, commit)
                    m2, _ = board_summary.load(project, commit)
                    self.assertIs(m1, m2)
                    self.assertEqual(br_mock.call_count, 2)
                    self.assertEqual(len(calls_1), 4)
                    self.assertEqual(board_summary.cache_stats()["commitEntries"], 0)
                    self.assertEqual(board_summary.cache_stats()["entries"], 1)

                # Regenerated bundle is immediately visible for the aliased commit
                read_aliased_2, _ = self._fake_read(archive, REV_KEY_1, MANIFEST_2, payload_v2, aliased=True)
                with mock.patch("app.services.design_bundle.consumer.bundle_read", return_value=read_aliased_2):
                    m_regen, _ = board_summary.load(project, commit)
                    self.assertEqual(m_regen[board_summary.PROJECT]["projectName"], "v2")
                    self.assertEqual(board_summary.cache_stats()["commitEntries"], 0)

                # TOCTOU mismatch refuses to insert into _COMMIT_SUMMARY_CACHE
                board_summary.clear_cache()
                stale_stamp = (stamp[0] - 1, stamp[1], stamp[2])
                read_toctou, _ = self._fake_read(
                    archive, REV_KEY_1, MANIFEST_1, payload_v1, aliased=False, archive_stamp=stale_stamp
                )
                with mock.patch("app.services.design_bundle.consumer.bundle_read", return_value=read_toctou):
                    board_summary.load(project, commit)
                    self.assertEqual(board_summary.cache_stats()["commitEntries"], 0)


if __name__ == "__main__":
    unittest.main()
