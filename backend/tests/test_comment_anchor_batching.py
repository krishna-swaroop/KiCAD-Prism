"""Deterministic regression tests for batched comment anchor resolution.

Pins O(1) git subprocess and design-key SQL complexity on
``GET /api/projects/{id}/comments?revision=<sha>`` as well as exact ancestry,
blob-tree, design-key, missing-SHA, and concurrency parity.
"""

from __future__ import annotations

from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta, timezone
import hashlib
import os
from pathlib import Path
import subprocess
import sys
import tempfile
from types import SimpleNamespace
import unittest
from unittest.mock import patch

from fastapi import FastAPI
from fastapi.testclient import TestClient
from git import Repo

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.api import comments as comments_api  # noqa: E402
from app.core.security import AuthenticatedUser, require_viewer  # noqa: E402
from app.services import (  # noqa: E402
    comment_anchor_service,
    project_source_snapshot,
    semantic_index_service,
)
from app.services.design_bundle import cli, design_keys, rows as bundle_rows  # noqa: E402
from app.services.design_bundle.generator import Generator  # noqa: E402
from app.services.design_bundle.revision_key import ALGORITHM  # noqa: E402
from app.services.workspace_schema_migrations import WORKSPACE_LEDGER  # noqa: E402
from support.postgres import (  # noqa: E402
    comments_store_on,
    requires_scratch_postgres,
    scratch_schema,
)
from support.repo import commit_all, git, init_repo, project_repo, write_files  # noqa: E402

ADMIN = AuthenticatedUser(email="admin@example.com", name="Admin", role="admin", user_id="u_admin")

_FAKE_GEN = Generator({
    "schema": "prism.cli.version.a0",
    "cli_version": "0.1.0",
    "kicad_version": "9.0.0",
    "kicad_file_formats": {"board": 20241229, "schematic": 20250114},
    "models_procedure": "test",
})


def _hex64(tag: str) -> str:
    return hashlib.sha256(tag.encode("utf-8")).hexdigest()


def _make_comment(
    cid: str,
    commit: str,
    *,
    element_id: str | None = None,
    context: str = "SCH",
    page: str = "sheet_a.kicad_sch",
    design_key: str | None = None,
) -> dict:
    return {
        "id": cid,
        "context": context,
        "elementId": element_id,
        "filePath": page,
        "location": {"x": 10, "y": 20, "page": page if context == "SCH" else ""},
        "anchor": {
            "state": "pinned",
            "source": "client",
            "commit": commit,
            "designKey": design_key,
        },
        "metadata": {},
    }


class CommentAnchorParityAndEdgeCaseTests(unittest.TestCase):
    def setUp(self) -> None:
        comment_anchor_service.clear_anchor_caches()
        project_source_snapshot._immutable_revision_identity.cache_clear()

    def tearDown(self) -> None:
        comment_anchor_service.clear_anchor_caches()
        project_source_snapshot._immutable_revision_identity.cache_clear()

    def _build_branching_monorepo(self, root: Path) -> dict[str, object]:
        sub = "boards/power unit"
        init_repo(root, {
            f"{sub}/power.kicad_pro": "{}\n",
            f"{sub}/power.kicad_pcb": "(kicad_pcb (v 0))\n",
            f"{sub}/sheet_a.kicad_sch": "(kicad_sch (v 0))\n",
            f"{sub}/keep.kicad_sch": "(kicad_sch (v 0))\n",
        })
        c0 = git(root, "rev-parse", "HEAD")

        # Linear main commits (some rename/delete sheet_a later)
        linear = [c0]
        for i in range(1, 10):
            write_files(root, {f"{sub}/power.kicad_pcb": f"(kicad_pcb (v {i}))\n"})
            linear.append(commit_all(root, f"main-{i}"))

        # Side branch from linear[3]
        git(root, "checkout", "-q", "-b", "feature", linear[3])
        write_files(root, {f"{sub}/sheet_a.kicad_sch": "(kicad_sch (feature 1))\n"})
        feat1 = commit_all(root, "feat-1")
        write_files(root, {f"{sub}/sheet_a.kicad_sch": "(kicad_sch (feature 2))\n"})
        feat2 = commit_all(root, "feat-2")

        # Sibling branch never merged into main
        git(root, "checkout", "-q", "-b", "sibling", linear[2])
        write_files(root, {f"{sub}/power.kicad_pcb": "(kicad_pcb (sibling))\n"})
        sib = commit_all(root, "sib-1")

        # Orphan branch (completely disconnected root)
        git(root, "checkout", "-q", "--orphan", "orphan")
        git(root, "rm", "-rfq", ".")
        write_files(root, {"other.txt": "orphan\n"})
        orphan = commit_all(root, "orphan-root")

        # Back to main, merge feature, then rename sheet_a -> sheet_b
        git(root, "checkout", "-q", "main")
        git(root, "merge", "-q", "--no-ff", "-X", "ours", "-m", "merge-feature", "feature")
        merge_sha = git(root, "rev-parse", "HEAD")

        (root / sub / "sheet_a.kicad_sch").unlink()
        write_files(root, {f"{sub}/sheet_b.kicad_sch": "(kicad_sch (renamed))\n"})
        renamed_sha = commit_all(root, "rename-sheet")

        # Pack objects to exercise packed odb reads
        git(root, "gc", "-q")

        blob_sha = git(root, "rev-parse", f"{c0}:{sub}/power.kicad_pcb")
        tree_sha = git(root, "rev-parse", f"{c0}^{{tree}}")
        project = SimpleNamespace(
            id="prj_mono",
            path=str(root / sub),
            parent_repo_path=str(root),
            project_file="power.kicad_pro",
        )
        return {
            "project": project,
            "sub": sub,
            "linear": linear,
            "feat1": feat1,
            "feat2": feat2,
            "sib": sib,
            "orphan": orphan,
            "merge": merge_sha,
            "renamed": renamed_sha,
            "blob": blob_sha,
            "tree": tree_sha,
        }

    def test_ancestry_blob_and_missing_sha_parity_on_monorepo(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            data = self._build_branching_monorepo(root)
            project = data["project"]
            sub = str(data["sub"])
            linear: list[str] = data["linear"]  # type: ignore[assignment]
            missing_sha = "f" * 40
            missing_sha2 = "e" * 40
            all_commits = [
                *linear,
                str(data["feat1"]),
                str(data["feat2"]),
                str(data["sib"]),
                str(data["orphan"]),
                str(data["merge"]),
                str(data["renamed"]),
            ]
            bad_tokens = [missing_sha, missing_sha2, str(data["blob"]), str(data["tree"]), "not-a-sha-1", "not-a-sha-2"]
            probe_commits = [*all_commits, *bad_tokens]

            repo_key = os.path.realpath(str(root))
            # Check ancestry parity against merge, renamed, feat2, and linear[5]
            for displayed in (str(data["renamed"]), str(data["merge"]), str(data["feat2"]), linear[5]):
                comment_anchor_service.clear_anchor_caches()
                local_ancestry: dict[tuple[str, str], bool] = {}
                comment_anchor_service._prefill_ancestry(root, repo_key, probe_commits, displayed, local_ancestry)

                # Missing / blob / tree / garbage must NOT be permanently cached
                for bad in bad_tokens:
                    self.assertNotIn((repo_key, bad, displayed), comment_anchor_service._ANCESTRY_CACHE)
                    self.assertFalse(local_ancestry[(bad, displayed)])

                # Exact parity with one-by-one merge-base across every commit
                repo = Repo(root)
                try:
                    comment_anchor_service.clear_anchor_caches()
                    for cand in probe_commits:
                        expected = comment_anchor_service._cached_is_ancestor(
                            repo_key, cand, displayed, lambda r=repo: r
                        )
                        self.assertEqual(
                            local_ancestry[(cand, displayed)],
                            expected,
                            f"ancestry mismatch for {cand[:8]} -> {displayed[:8]}",
                        )
                finally:
                    repo.close()

            # Check blob-tree parity across every valid commit (including orphan where subpath is absent)
            repo = Repo(root)
            try:
                tree_cache: dict[bytes, dict[str, str]] = {}
                for commit in all_commits:
                    expected_blobs = dict(semantic_index_service._source_entries_in_commit(root, commit, sub))
                    got_blobs = comment_anchor_service._blobs_via_repo(repo, commit, sub, tree_cache)
                    self.assertEqual(got_blobs, expected_blobs)
                # Missing commit returns None and must not be cached by _prefill_blobs
                self.assertIsNone(comment_anchor_service._blobs_via_repo(repo, missing_sha, sub, tree_cache))
                local_blobs: dict[str, dict[str, str]] = {}
                comment_anchor_service._prefill_blobs(
                    repo_key, sub, [linear[0], missing_sha], lambda: repo, local_blobs
                )
                self.assertIn((repo_key, linear[0], sub), comment_anchor_service._BLOBS_CACHE)
                self.assertNotIn((repo_key, missing_sha, sub), comment_anchor_service._BLOBS_CACHE)
                self.assertEqual(local_blobs[missing_sha], {})
            finally:
                repo.close()

            # End-to-end resolve_displayed_bindings: renamed sheet becomes coordinate_review,
            # kept sheet stays sheetPresent, same-commit stays candidate, missing/sibling/orphan are outside_history.
            comments = [
                _make_comment("c_same", str(data["renamed"]), context="SCH", page="sheet_b.kicad_sch"),
                _make_comment("c_renamed", linear[1], context="SCH", page="sheet_a.kicad_sch"),
                _make_comment("c_kept", linear[1], context="SCH", page="keep.kicad_sch"),
                _make_comment("c_merge", str(data["feat2"]), context="SCH", page="keep.kicad_sch"),
                _make_comment("c_sib", str(data["sib"]), element_id="u1", context="PCB", page="power.kicad_pcb"),
                _make_comment("c_orphan", str(data["orphan"]), element_id="u2", context="PCB", page="power.kicad_pcb"),
                _make_comment("c_missing", missing_sha, element_id="u3", context="PCB", page="power.kicad_pcb"),
                _make_comment("c_garbage", "garbage-sha", element_id="u4", context="PCB", page="power.kicad_pcb"),
            ]
            with (
                patch.object(
                    comment_anchor_service,
                    "_design_keys",
                    side_effect=lambda _project, cs: {c: None for c in cs},
                ),
                patch.object(
                    comment_anchor_service,
                    "_design_key",
                    side_effect=AssertionError("unexpected per-commit _design_key call"),
                ),
            ):
                resolved = comment_anchor_service.resolve_displayed_bindings(
                    project, comments, str(data["renamed"]), {}
                )
            by_id = {c["id"]: c["anchorResolution"] for c in resolved}
            self.assertEqual(by_id["c_same"]["state"], "candidate")
            self.assertEqual(by_id["c_renamed"]["state"], "unresolved")
            self.assertEqual(by_id["c_renamed"]["reason"], "coordinate_review")
            self.assertEqual(by_id["c_kept"]["state"], "candidate")
            self.assertTrue(by_id["c_kept"].get("sheetPresent"))
            self.assertEqual(by_id["c_merge"]["state"], "candidate")
            self.assertTrue(by_id["c_merge"].get("sheetPresent"))
            for cid in ("c_sib", "c_orphan", "c_missing", "c_garbage"):
                self.assertEqual(by_id[cid], {"state": "unresolved", "reason": "outside_history"})

    def test_mixed_valid_and_missing_shas_stays_o1_subprocesses_and_closes_repo(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            repo_info = project_repo(Path(tmp), "board")
            commits = [repo_info.sha]
            for i in range(1, 24):
                write_files(repo_info.root, {"board.kicad_pcb": f"(kicad_pcb (v {i}))\n"})
                commits.append(commit_all(repo_info.root, f"c-{i}"))
            project = SimpleNamespace(
                id="prj_mix",
                path=str(repo_info.project_dir),
                parent_repo_path=str(repo_info.root),
                project_file=repo_info.project_file,
            )
            comments = [
                _make_comment(f"c_{i}", sha, element_id=f"el_{i}" if i % 2 else None, context="PCB", page="board.kicad_pcb")
                for i, sha in enumerate(commits)
            ]
            comments.extend([
                _make_comment("c_miss_1", "a" * 40, context="PCB", page="board.kicad_pcb"),
                _make_comment("c_miss_2", "b" * 40, element_id="el_m", context="PCB", page="board.kicad_pcb"),
                _make_comment("c_garb_1", "invalid-sha-1", context="PCB", page="board.kicad_pcb"),
                _make_comment("c_garb_2", "invalid-sha-2", context="PCB", page="board.kicad_pcb"),
            ])

            git_spawns = 0
            orig_popen = subprocess.Popen.__init__
            closed_count = 0
            orig_close = Repo.close

            def count_popen(self_p, args, *a, **k):
                nonlocal git_spawns
                if args and os.path.basename(str(args[0])) == "git":
                    git_spawns += 1
                return orig_popen(self_p, args, *a, **k)

            def count_close(self_r):
                nonlocal closed_count
                closed_count += 1
                return orig_close(self_r)

            with (
                patch.object(subprocess.Popen, "__init__", count_popen),
                patch.object(Repo, "close", count_close),
                patch.object(
                    comment_anchor_service,
                    "_design_keys",
                    side_effect=lambda _project, cs: {c: None for c in cs},
                ),
                patch.object(
                    comment_anchor_service,
                    "_design_key",
                    side_effect=AssertionError("unexpected per-commit _design_key call"),
                ),
            ):
                resolved = comment_anchor_service.resolve_displayed_bindings(
                    project, comments, commits[-1], {}
                )

            # O(1) git spawns even with 24 valid commits + 2 missing SHAs + 2 garbage strings
            self.assertLessEqual(git_spawns, 10, f"expected O(1) git spawns, got {git_spawns}")
            self.assertGreaterEqual(closed_count, 1, "Repo opened during batch must be closed")
            by_id = {c["id"]: c["anchorResolution"] for c in resolved}
            for i in range(len(commits)):
                self.assertEqual(by_id[f"c_{i}"]["state"], "candidate")
            for cid in ("c_miss_1", "c_miss_2", "c_garb_1", "c_garb_2"):
                self.assertEqual(by_id[cid], {"state": "unresolved", "reason": "outside_history"})

    def test_concurrent_requests_for_different_revisions_agree_with_sequential(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            repo_info = project_repo(Path(tmp), "board")
            commits = [repo_info.sha]
            for i in range(1, 22):
                write_files(repo_info.root, {"board.kicad_pcb": f"(kicad_pcb (v {i}))\n"})
                commits.append(commit_all(repo_info.root, f"c-{i}"))
            project = SimpleNamespace(
                id="prj_conc",
                path=str(repo_info.project_dir),
                parent_repo_path=str(repo_info.root),
                project_file=repo_info.project_file,
            )
            comments = [
                _make_comment(f"c_{i}", sha, element_id=f"e_{i}" if i % 2 else None, context="PCB", page="board.kicad_pcb")
                for i, sha in enumerate(commits)
            ]
            targets = [commits[5], commits[11], commits[16], commits[-1]]

            with (
                patch.object(
                    comment_anchor_service,
                    "_design_keys",
                    side_effect=lambda _project, cs: {c: None for c in cs},
                ),
                patch.object(
                    comment_anchor_service,
                    "_design_key",
                    side_effect=AssertionError("unexpected per-commit _design_key call"),
                ),
            ):
                expected = {}
                for target in targets:
                    comment_anchor_service.clear_anchor_caches()
                    expected[target] = comment_anchor_service.resolve_displayed_bindings(
                        project, comments, target, {}
                    )

                comment_anchor_service.clear_anchor_caches()
                with ThreadPoolExecutor(max_workers=4) as pool:
                    futures = [
                        (target, pool.submit(comment_anchor_service.resolve_displayed_bindings, project, comments, target, {}))
                        for target in targets * 2
                    ]
                    for target, fut in futures:
                        self.assertEqual(fut.result(), expected[target])

    def test_annotated_tag_sha_unmerged_returns_false_and_matches_merge_base(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp) / "repo"
            init_repo(root)
            write_files(root, {"board.kicad_pcb": "(kicad_pcb (v 1))\n"})
            base = commit_all(root, "base")

            git(root, "checkout", "-q", "-b", "side")
            write_files(root, {"board.kicad_pcb": "(kicad_pcb (v side))\n"})
            unmerged = commit_all(root, "side commit")
            git(root, "tag", "-a", "v-unmerged", "-m", "unmerged tag", unmerged)
            unmerged_tag_sha = git(root, "rev-parse", "refs/tags/v-unmerged").strip()

            git(root, "checkout", "-q", "-")
            write_files(root, {"board.kicad_pcb": "(kicad_pcb (v 2))\n"})
            tip = commit_all(root, "main tip")
            git(root, "tag", "-a", "v-merged", "-m", "merged tag", base)
            merged_tag_sha = git(root, "rev-parse", "refs/tags/v-merged").strip()

            # Annotated tag pointing to a blob (non-commit) must resolve to False and never cache.
            blob_sha = git(root, "rev-parse", f"{base}:board.kicad_pcb").strip()
            git(root, "tag", "-a", "v-blob", "-m", "blob tag", blob_sha)
            blob_tag_sha = git(root, "rev-parse", "refs/tags/v-blob").strip()

            # Verify tags are actually tag objects, not commit SHAs.
            self.assertEqual(git(root, "cat-file", "-t", unmerged_tag_sha).strip(), "tag")
            self.assertEqual(git(root, "cat-file", "-t", merged_tag_sha).strip(), "tag")
            self.assertEqual(git(root, "cat-file", "-t", blob_tag_sha).strip(), "tag")

            comment_anchor_service.clear_anchor_caches()
            repo_key = str(root.resolve())
            candidates = [base, unmerged_tag_sha, merged_tag_sha, blob_tag_sha, unmerged]
            local: dict[tuple[str, str], bool] = {}
            comment_anchor_service._prefill_ancestry(root, repo_key, candidates, tip, local)

            for older in candidates:
                expected = subprocess.run(
                    ["git", "-C", str(root), "merge-base", "--is-ancestor", older, tip],
                    check=False,
                ).returncode == 0
                self.assertEqual(local[(older, tip)], expected, f"mismatch for {older}")

            self.assertFalse(local[(unmerged_tag_sha, tip)])
            self.assertTrue(local[(merged_tag_sha, tip)])
            self.assertFalse(local[(blob_tag_sha, tip)])
            # Non-commit tag must not be cached in _ANCESTRY_CACHE.
            self.assertNotIn((repo_key, blob_tag_sha, tip), comment_anchor_service._ANCESTRY_CACHE)
            # Valid annotated tag result must be cached accurately as False.
            self.assertIs(comment_anchor_service._ANCESTRY_CACHE[(repo_key, unmerged_tag_sha, tip)], False)
            self.assertIs(comment_anchor_service._ANCESTRY_CACHE[(repo_key, merged_tag_sha, tip)], True)

    def test_blobs_via_repo_non_utf8_filename_matches_ls_tree(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp) / "repo"
            init_repo(root)
            write_files(root, {"keep.kicad_sch": "(kicad_sch (v 1))\n"})
            base = commit_all(root, "base")

            # Write a blob and build a tree containing a raw non-UTF8 byte filename via mktree.
            # This avoids APFS/filesystem UTF-8 rejection while testing Git's raw byte tree entries.
            blob_sha = subprocess.check_output(
                ["git", "-C", str(root), "hash-object", "-w", "--stdin"],
                input=b"(kicad_sch (v non-utf8))\n",
            ).decode().strip()
            keep_sha = git(root, "rev-parse", f"{base}:keep.kicad_sch").strip()
            raw_tree_entry = (
                f"100644 blob {keep_sha}\tkeep.kicad_sch\0".encode()
                + f"100644 blob {blob_sha}\tbad_".encode()
                + b"\xff\xfe"
                + b".kicad_sch\0"
            )
            tree_sha = subprocess.check_output(
                ["git", "-C", str(root), "mktree", "-z"],
                input=raw_tree_entry,
            ).decode().strip()
            commit_sha = subprocess.check_output(
                ["git", "-C", str(root), "commit-tree", tree_sha, "-p", base, "-m", "non-utf8 path"],
            ).decode().strip()

            expected = dict(semantic_index_service._source_entries_in_commit(root, commit_sha, ""))
            self.assertEqual(len(expected), 2)
            repo = Repo(root)
            try:
                actual = comment_anchor_service._blobs_via_repo(repo, commit_sha, "", {})
            finally:
                repo.close()
            self.assertEqual(actual, expected)
            self.assertIn("bad_\ufffd\ufffd.kicad_sch", actual)


@requires_scratch_postgres("batched comment anchor resolution")
class BatchedRouteAndDesignKeysTests(unittest.TestCase):
    def setUp(self) -> None:
        comment_anchor_service.clear_anchor_caches()
        project_source_snapshot._immutable_revision_identity.cache_clear()

    def tearDown(self) -> None:
        comment_anchor_service.clear_anchor_caches()
        project_source_snapshot._immutable_revision_identity.cache_clear()

    def test_design_keys_of_commits_batches_in_single_sql_query_with_exact_parity(self) -> None:
        scratch = scratch_schema(self, "dk_batch", ledgers=(WORKSPACE_LEDGER,))
        project_id = "prj_dk"
        now = datetime.now(timezone.utc)
        commits = [f"{i:040x}" for i in range(1, 26)]

        with scratch.connection() as conn:
            conn.execute(
                """INSERT INTO ws_repositories (id, name, url, clone_path, import_type, cloned_at, last_synced_at)
                   VALUES ('r1', 'r1', 'https://example.invalid/r1.git', 'r1', 'single', NOW(), NOW())"""
            )
            conn.execute(
                """INSERT INTO ws_projects (id, repo_id, name, relative_path, project_file_rel, registered_at, last_modified)
                   VALUES (%s, 'r1', 'p', '.', 'board.kicad_pro', NOW(), NOW())""",
                (project_id,),
            )
            # Commits 0..9: own complete bundles with design_key
            for i in range(10):
                rk = _hex64(f"rk-own-{i}")
                bk = _FAKE_GEN.bundle_key(rk)
                dk = _hex64(f"dk-own-{i}")
                conn.execute(
                    """INSERT INTO ws_design_bundle_commit_index (project_id, commit_sha, config_digest, algorithm, revision_key)
                       VALUES (%s, %s, %s, %s, %s)""",
                    (project_id, commits[i], _hex64("cfg1"), ALGORITHM, rk),
                )
                conn.execute(
                    """INSERT INTO ws_design_bundles
                           (bundle_key, project_id, revision_key, generator_digest, commit_sha, state, updated_at, design_key)
                       VALUES (%s, %s, %s, %s, %s, 'complete', %s, %s)""",
                    (bk, project_id, rk, _FAKE_GEN.digest, commits[i], now - timedelta(minutes=i), dk),
                )
            # Commits 10..15: aliased to commit 0's bundle
            target_bk = _FAKE_GEN.bundle_key(_hex64("rk-own-0"))
            for i in range(10, 16):
                rk = _hex64(f"rk-alias-{i}")
                conn.execute(
                    """INSERT INTO ws_design_bundle_commit_index (project_id, commit_sha, config_digest, algorithm, revision_key)
                       VALUES (%s, %s, %s, %s, %s)""",
                    (project_id, commits[i], _hex64("cfg1"), ALGORITHM, rk),
                )
                conn.execute(
                    """INSERT INTO ws_design_bundle_aliases
                           (project_id, revision_key, algorithm, generator_digest, bundle_key)
                       VALUES (%s, %s, %s, %s, %s)""",
                    (project_id, rk, ALGORITHM, _FAKE_GEN.digest, target_bk),
                )
            # Commit 16: own failed bundle + alias (must NOT fall through to alias)
            rk_fail = _hex64("rk-fail-16")
            conn.execute(
                """INSERT INTO ws_design_bundle_commit_index (project_id, commit_sha, config_digest, algorithm, revision_key)
                   VALUES (%s, %s, %s, %s, %s)""",
                (project_id, commits[16], _hex64("cfg1"), ALGORITHM, rk_fail),
            )
            conn.execute(
                """INSERT INTO ws_design_bundles
                       (bundle_key, project_id, revision_key, generator_digest, commit_sha, state, updated_at, design_key)
                   VALUES (%s, %s, %s, %s, %s, 'failed', %s, %s)""",
                (_FAKE_GEN.bundle_key(rk_fail), project_id, rk_fail, _FAKE_GEN.digest, commits[16], now, _hex64("dk-fail")),
            )
            conn.execute(
                """INSERT INTO ws_design_bundle_aliases
                       (project_id, revision_key, algorithm, generator_digest, bundle_key)
                   VALUES (%s, %s, %s, %s, %s)""",
                (project_id, rk_fail, ALGORITHM, _FAKE_GEN.digest, target_bk),
            )
            # Commit 17: two configs (older and newer updated_at -> newer must win)
            rk_old, rk_new = _hex64("rk-17-old"), _hex64("rk-17-new")
            for cfg, rk, ts, dk in (
                (_hex64("cfg-old"), rk_old, now - timedelta(hours=2), _hex64("dk-17-old")),
                (_hex64("cfg-new"), rk_new, now, _hex64("dk-17-new")),
            ):
                conn.execute(
                    """INSERT INTO ws_design_bundle_commit_index (project_id, commit_sha, config_digest, algorithm, revision_key)
                       VALUES (%s, %s, %s, %s, %s)""",
                    (project_id, commits[17], cfg, ALGORITHM, rk),
                )
                conn.execute(
                    """INSERT INTO ws_design_bundles
                           (bundle_key, project_id, revision_key, generator_digest, commit_sha, state, updated_at, design_key)
                       VALUES (%s, %s, %s, %s, %s, 'complete', %s, %s)""",
                    (_FAKE_GEN.bundle_key(rk), project_id, rk, _FAKE_GEN.digest, commits[17], ts, dk),
                )
            # Commits 18..24: unindexed -> None

        sql_count = 0
        import psycopg

        orig_exec = psycopg.Cursor.execute

        def count_exec(self_c, query, params=None, **kwargs):
            nonlocal sql_count
            if "ws_design_bundle" in str(query):
                sql_count += 1
            return orig_exec(self_c, query, params, **kwargs)

        with (
            patch.object(cli, "generator", return_value=_FAKE_GEN),
            patch.object(psycopg.Cursor, "execute", count_exec),
        ):
            batched = design_keys.of_commits(project_id, commits, connect=scratch.connection)

        self.assertEqual(sql_count, 1, f"expected 1 batched SQL query for 25 commits, got {sql_count}")
        self.assertEqual(batched[commits[0]], _hex64("dk-own-0"))
        self.assertEqual(batched[commits[12]], _hex64("dk-own-0"))
        self.assertIsNone(batched[commits[16]])
        self.assertEqual(batched[commits[17]], _hex64("dk-17-new"))
        self.assertIsNone(batched[commits[20]])

        # Exact parity with single-commit lookups
        with patch.object(cli, "generator", return_value=_FAKE_GEN):
            for commit in commits:
                self.assertEqual(batched[commit], design_keys.of_commit(project_id, commit, connect=scratch.connection))

    def test_get_comments_revision_route_is_o1_subprocesses_and_design_key_queries(self) -> None:
        ws_scratch = scratch_schema(self, "cmt_route_ws", ledgers=(WORKSPACE_LEDGER,))
        cmt_scratch = scratch_schema(self, "cmt_route_store", create=False)
        store = comments_store_on(cmt_scratch)
        store.initialize()

        with tempfile.TemporaryDirectory() as tmp:
            repo_info = project_repo(Path(tmp), "board")
            commits = [repo_info.sha]
            for i in range(1, 25):
                write_files(repo_info.root, {"board.kicad_pcb": f"(kicad_pcb (v {i}))\n"})
                commits.append(commit_all(repo_info.root, f"c-{i}"))

            project_id = "prj_perf_cmt"
            project = SimpleNamespace(
                id=project_id,
                path=str(repo_info.project_dir),
                parent_repo_path=str(repo_info.root),
                project_file=repo_info.project_file,
            )
            # Seed 22 pinned comments across 22 distinct anchor commits (mix of freehand + element-bound)
            for i in range(22):
                store.create_comment(
                    project_id,
                    project.path,
                    "PCB",
                    {"x": i, "y": i},
                    f"Comment {i}",
                    "Author",
                    author_user_id="u_admin",
                    element_id=f"uuid-{i}" if i % 2 == 0 else None,
                    anchor_source="client",
                    anchor_commit=commits[i],
                    file_path="board.kicad_pcb",
                    project_relative_path="board.kicad_pro",
                )

            app = FastAPI()
            app.include_router(comments_api.router, prefix="/api/projects")
            app.dependency_overrides[require_viewer] = lambda: ADMIN
            client = TestClient(app)

            import psycopg

            orig_exec = psycopg.Cursor.execute
            orig_popen = subprocess.Popen.__init__
            counts = {"git": 0, "dk_sql": 0}

            def tracked_exec(self_c, query, params=None, **kwargs):
                if "ws_design_bundle" in str(query):
                    counts["dk_sql"] += 1
                return orig_exec(self_c, query, params, **kwargs)

            def tracked_popen(self_p, args, *a, **k):
                if args and os.path.basename(str(args[0])) == "git":
                    counts["git"] += 1
                return orig_popen(self_p, args, *a, **k)

            with (
                patch.object(comments_api, "comments_store", store),
                patch.object(comments_api, "get_project_for_role_or_404", return_value=project),
                patch.object(bundle_rows, "default_connect", ws_scratch.connection),
                patch.object(cli, "generator", return_value=_FAKE_GEN),
                patch.object(psycopg.Cursor, "execute", tracked_exec),
                patch.object(subprocess.Popen, "__init__", tracked_popen),
            ):
                # 1. Cold cache on commits[23] (22 distinct anchor commits)
                comment_anchor_service.clear_anchor_caches()
                project_source_snapshot._immutable_revision_identity.cache_clear()
                counts["git"] = counts["dk_sql"] = 0
                r_cold = client.get(f"/api/projects/{project_id}/comments?revision={commits[23]}")
                self.assertEqual(r_cold.status_code, 200)
                self.assertEqual(len(r_cold.json()["comments"]), 22)
                self.assertTrue(all(c["anchorResolution"]["state"] == "candidate" for c in r_cold.json()["comments"]))
                self.assertLessEqual(counts["git"], 7, f"cold cache spawned {counts['git']} git procs for 22 commits")
                self.assertLessEqual(counts["dk_sql"], 1, f"cold cache ran {counts['dk_sql']} design_keys queries")

                # 2. New revision commits[24] (blobs warm for anchor commits, ancestry cold)
                counts["git"] = counts["dk_sql"] = 0
                r_newrev = client.get(f"/api/projects/{project_id}/comments?revision={commits[24]}")
                self.assertEqual(r_newrev.status_code, 200)
                self.assertLessEqual(counts["git"], 6, f"new rev spawned {counts['git']} git procs for 22 commits")
                self.assertLessEqual(counts["dk_sql"], 1, f"new rev ran {counts['dk_sql']} design_keys queries")

                # 3. Warm cache on commits[24]
                counts["git"] = counts["dk_sql"] = 0
                r_warm = client.get(f"/api/projects/{project_id}/comments?revision={commits[24]}")
                self.assertEqual(r_warm.status_code, 200)
                self.assertEqual(counts["git"], 0, f"warm cache spawned {counts['git']} git procs")
                self.assertLessEqual(counts["dk_sql"], 1, f"warm cache ran {counts['dk_sql']} design_keys queries")


if __name__ == "__main__":
    unittest.main()
