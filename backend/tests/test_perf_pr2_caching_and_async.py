"""Regression tests for PR 2: caching, conditional 304, accel redirects, and async offloading."""

from __future__ import annotations

import hashlib
import json
import subprocess
import tempfile
import threading
import unittest
from datetime import datetime, timezone
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import MagicMock, patch

from fastapi import FastAPI
from fastapi.testclient import TestClient

from app.api import (
    comments as comments_api,
    design_compare as compare_api,
    project_bom as bom_api,
    project_renders as renders_api,
    projects as projects_api,
    release_studio as release_api,
    workspace as workspace_api,
)
from app.core.config import settings
from app.core.security import AuthenticatedUser, require_viewer
from app.services import (
    comment_anchor_service,
    derived_assets,
    design_compare_service,
    git_service,
    job_artifact_records,
    semantic_index_bundle,
)
from app.services.comment_permissions import ActorIdentity
from app.services.design_query import index as design_index
from app.services.git_read_cache_service import GitReadCacheService
from app.services.ops import caches as ops_caches
from app.services.project_history_scope import ProjectHistory
from app.services.release_studio_publish_service import ReleasePublisher
from app.sim_studio import service as sim_service
from app.sim_studio.run_store import RunStore
from app.sim_studio.store import SetupStore
from git.exc import GitCommandError

ADMIN = AuthenticatedUser(email="admin@example.com", name="Admin", role="admin")


def _git(repo: Path, *args: str) -> str:
    return subprocess.run(
        ["git", "-C", str(repo), *args],
        capture_output=True,
        text=True,
        check=True,
    ).stdout.strip()


class GitCacheAndCommitsTests(unittest.TestCase):
    def test_git_read_cache_select_only_on_fresh_hit(self) -> None:
        svc = GitReadCacheService()
        executed_sql: list[str] = []

        class FakeConn:
            def execute(self, sql, params=None):
                executed_sql.append(str(sql).strip())
                return SimpleNamespace(
                    fetchone=lambda: {
                        "payload": {"value": {"ok": True}},
                        "last_accessed_at": datetime.now(timezone.utc),
                    }
                )

            def commit(self):
                executed_sql.append("COMMIT")

            def __enter__(self):
                return self

            def __exit__(self, *args):
                return False

        with (
            patch.object(settings, "PRISM_DATABASE_URL", "postgresql://test/db"),
            patch("app.services.git_read_cache_service.workspace.initialize"),
            patch("app.services.git_read_cache_service.database.connection", return_value=FakeConn()),
        ):
            val = svc.get("commits", "/repo", "a" * 40, {"limit": 10})
        self.assertEqual(val, {"value": {"ok": True}})
        self.assertFalse(any("UPDATE" in s for s in executed_sql))
        self.assertNotIn("COMMIT", executed_sql)

    def test_touch_artifact_throttles_repeat_touches(self) -> None:
        executed: list[str] = []

        class FakeConn:
            def execute(self, sql, params=None):
                executed.append(str(sql))

        job_artifact_records._touched_artifacts.clear()
        conn = FakeConn()
        job_artifact_records.touch_artifact(conn, "art-throttle-1")
        job_artifact_records.touch_artifact(conn, "art-throttle-1")
        self.assertEqual(len(executed), 1)
        self.assertIn("INTERVAL '1 hour'", executed[0])

    def test_commits_cache_checked_before_history_scope_and_returns_304(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            repo = Path(tmp) / "repo"
            repo.mkdir()
            _git(repo, "init", "-b", "main")
            _git(repo, "config", "user.name", "Test")
            _git(repo, "config", "user.email", "test@example.com")
            (repo / "board.kicad_pro").write_text("{}", encoding="utf-8")
            _git(repo, "add", ".")
            _git(repo, "commit", "-m", "init")
            head = _git(repo, "rev-parse", "HEAD")

            store: dict[str, object] = {}

            def fake_get(kind, repo_key, sha, params):
                key = GitReadCacheService.key(kind, repo_key, sha, params)
                return store.get(key)

            def fake_put(kind, repo_key, sha, params, payload):
                key = GitReadCacheService.key(kind, repo_key, sha, params)
                store[key] = {"value": payload}

            history = ProjectHistory("", "board.kicad_pro", ())
            with (
                patch.object(git_service.git_read_cache, "get", side_effect=fake_get),
                patch.object(git_service.git_read_cache, "put", side_effect=fake_put),
            ):
                first = git_service.get_commits_list_filtered(str(repo), limit=10, history=history)
                self.assertEqual(first["resolved_ref_sha"], head)
                with patch.object(git_service, "history_scope", side_effect=AssertionError("should not run history_scope on warm hit")):
                    second = git_service.get_commits_list_filtered(str(repo), limit=10, history=history)
                self.assertEqual(second, first)

            # Test ETag + 304 on route
            app = FastAPI()
            app.include_router(projects_api.router, prefix="/api/projects")
            app.dependency_overrides[require_viewer] = lambda: ADMIN
            client = TestClient(app)
            project = SimpleNamespace(id="p1", path=str(repo), project_file="board.kicad_pro", sub_path=None, parent_repo_path=str(repo))
            with (
                patch.object(projects_api, "get_project_for_role_or_404", return_value=project),
                patch.object(projects_api.project_outputs, "history_context", return_value=(str(repo), history)),
                patch.object(git_service.git_read_cache, "get", side_effect=fake_get),
                patch.object(git_service.git_read_cache, "put", side_effect=fake_put),
            ):
                r1 = client.get("/api/projects/p1/commits")
                self.assertEqual(r1.status_code, 200)
                etag = r1.headers["etag"]
                r2 = client.get("/api/projects/p1/commits", headers={"If-None-Match": etag})
                self.assertEqual(r2.status_code, 304)

                # Commit summary ETag + immutable + 304
                s1 = client.get(f"/api/projects/p1/commits/{head}/summary")
                self.assertEqual(s1.status_code, 200)
                self.assertIn("immutable", s1.headers["cache-control"])
                s_etag = s1.headers["etag"]
                s2 = client.get(
                    f"/api/projects/p1/commits/{head}/summary",
                    headers={"If-None-Match": s_etag},
                )
                self.assertEqual(s2.status_code, 304)

                # Nonexistent commit with If-None-Match: * must 404, never 304
                missing_sha = "f" * 40
                s_missing = client.get(
                    f"/api/projects/p1/commits/{missing_sha}/summary",
                    headers={"If-None-Match": "*"},
                )
                self.assertEqual(s_missing.status_code, 404)


class WorkspaceAndThumbnailTests(unittest.TestCase):
    def test_workspace_bootstrap_short_circuits_304_on_version_check(self) -> None:
        app = FastAPI()
        app.include_router(workspace_api.router, prefix="/api/workspace")
        app.dependency_overrides[require_viewer] = lambda: ADMIN
        client = TestClient(app)
        with (
            patch.object(workspace_api.workspace, "get_workspace_version", return_value=42) as ver_mock,
            patch.object(workspace_api.workspace, "get_bootstrap_data", side_effect=AssertionError("should not run bootstrap CTE")),
        ):
            r = client.get(
                "/api/workspace/bootstrap",
                headers={"If-None-Match": '"workspace-42-admin"'},
            )
        self.assertEqual(r.status_code, 304)
        ver_mock.assert_called_once()

    def test_thumbnail_304_accel_and_no_disk_globs(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            proj_dir = root / "p1"
            proj_dir.mkdir()
            (proj_dir / "board.kicad_pro").write_text("{}", encoding="utf-8")
            src = root / "thumb.webp"
            src.write_bytes(b"RIFF0000WEBPdata")
            with patch.object(settings, "KICAD_PROJECTS_ROOT", str(root)):
                stored, digest, size = derived_assets.store_thumbnail(
                    proj_dir, src, kind="generated", anchor="board.kicad_pro"
                )
                row = {
                    "id": "p1",
                    "name": "p1",
                    "path": str(proj_dir),
                    "project_file_rel": "board.kicad_pro",
                    "relative_path": ".",
                    "thumbnail_rel": stored.name,
                    "thumbnail_source": "generated",
                    "thumbnail_digest": digest,
                    "thumbnail_media_type": "image/webp",
                    "thumbnail_size_bytes": size,
                    "last_modified": "2026-01-01T00:00:00Z",
                }
                app = FastAPI()
                app.include_router(projects_api.router, prefix="/api/projects")
                app.dependency_overrides[require_viewer] = lambda: ADMIN
                client = TestClient(app)
                with (
                    patch.object(projects_api, "authorized_project", return_value=row),
                    patch.object(Path, "glob", side_effect=AssertionError("should not glob")),
                ):
                    r_200 = client.get(f"/api/projects/p1/thumbnail/{digest}")
                    self.assertEqual(r_200.status_code, 200)
                    self.assertEqual(r_200.content, b"RIFF0000WEBPdata")
                    self.assertNotIn("x-accel-redirect", r_200.headers)

                    r_accel = client.get(
                        f"/api/projects/p1/thumbnail/{digest}",
                        headers={"X-Prism-Accel-Projects": "1"},
                    )
                    self.assertEqual(r_accel.status_code, 200)
                    self.assertEqual(r_accel.content, b"")
                    self.assertIn("/_protected_projects/", r_accel.headers["x-accel-redirect"])

                    r_304 = client.get(
                        f"/api/projects/p1/thumbnail/{digest}",
                        headers={"If-None-Match": f'"{digest}"'},
                    )
                    self.assertEqual(r_304.status_code, 304)


class BomDesignQueryAndCommentsTests(unittest.TestCase):
    def test_bom_caches_and_returns_304(self) -> None:
        bom_api.clear_bom_cache()
        with tempfile.TemporaryDirectory() as tmp:
            idx_path = Path(tmp) / "semantic-index.json"
            idx_path.write_text(
                json.dumps({"components": [{"reference": "R1", "value": "10k", "footprint": "R_0603", "fields": {}}]}),
                encoding="utf-8",
            )
            commit = "a" * 40
            design_key = "b" * 64
            fake_read = MagicMock()
            fake_read.ready.return_value = True
            fake_read.opened = SimpleNamespace(revision_key=design_key, generator_digest="c" * 64)
            fake_read.response_headers.return_value = {}
            artifact = semantic_index_bundle.ArtifactFile(idx_path, design_key, "c" * 64)
            project = SimpleNamespace(id="p1", path=tmp)

            app = FastAPI()
            app.include_router(bom_api.router, prefix="/api/projects")
            app.dependency_overrides[require_viewer] = lambda: ADMIN
            client = TestClient(app)

            with (
                patch.object(bom_api, "get_project_for_role_or_404", return_value=project),
                patch.object(bom_api.design_revision, "resolve", return_value=commit),
                patch.object(bom_api.semantic_index_bundle, "ready", return_value=fake_read),
                patch.object(bom_api.semantic_index_bundle, "artifact", return_value=artifact) as art_mock,
            ):
                r1 = client.get(f"/api/projects/p1/bom?commit={commit}")
                self.assertEqual(r1.status_code, 200)
                etag = r1.headers["etag"]
                self.assertIn("immutable", r1.headers["cache-control"])
                self.assertEqual(art_mock.call_count, 1)

                # Warm cache hit: does not re-extract artifact
                r2 = client.get(f"/api/projects/p1/bom?commit={commit}")
                self.assertEqual(r2.status_code, 200)
                self.assertEqual(art_mock.call_count, 1)

                # Conditional 304
                r3 = client.get(f"/api/projects/p1/bom?commit={commit}", headers={"If-None-Match": etag})
                self.assertEqual(r3.status_code, 304)
                self.assertEqual(art_mock.call_count, 1)

                # Different generator digest busts both LRU cache and ETag (ADR G9)
                fake_read.opened = SimpleNamespace(revision_key=design_key, generator_digest="d" * 64)
                r4 = client.get(f"/api/projects/p1/bom?commit={commit}", headers={"If-None-Match": etag})
                self.assertEqual(r4.status_code, 200)
                self.assertNotEqual(r4.headers["etag"], etag)
                self.assertEqual(art_mock.call_count, 2)

                # Unpinned HEAD advancing on non-KiCad commit updates ETag so BomOut.commit never stales
                commit_2 = "9" * 40
                with patch.object(bom_api.design_revision, "resolve", return_value=commit_2):
                    r5 = client.get("/api/projects/p1/bom", headers={"If-None-Match": r4.headers["etag"]})
                self.assertEqual(r5.status_code, 200)
                self.assertEqual(r5.json()["commit"], commit_2)
                self.assertNotEqual(r5.headers["etag"], r4.headers["etag"])
                # Same design_key + generator_digest still reuses BOM LRU cache!
                self.assertEqual(art_mock.call_count, 2)

    def test_design_query_cache_size_and_indexed_lookups(self) -> None:
        self.assertEqual(design_index.CACHE_SIZE, 32)
        design_index.clear_cache()
        with tempfile.TemporaryDirectory() as tmp:
            idx_path = Path(tmp) / "index.json"
            idx_path.write_text(
                json.dumps({
                    "components": [{"reference": "U1", "componentUid": "u1", "value": "IC", "footprint": "QFN", "fields": {}}],
                    "nets": [{"name": "VCC", "netUid": "n1", "netClass": "Power", "aliases": ["+3V3"]}],
                    "terminals": [
                        {"reference": "U1", "componentUid": "u1", "pin": "1", "pinName": "VDD", "netUid": "n1", "netName": "VCC"},
                        {"reference": "U1", "componentUid": "u1", "pin": "2", "pinName": "GND", "netUid": "n2", "netName": "GND"},
                    ],
                    "indexes": {"componentByReference": {"U1": 0}, "netByName": {"VCC": 0}},
                }),
                encoding="utf-8",
            )
            artifact = semantic_index_bundle.ArtifactFile(idx_path, "k" * 64, "g" * 64)
            with patch.object(design_index.semantic_index_service, "artifact_file", return_value=artifact):
                loaded, _ = design_index.load(SimpleNamespace(id="p1"), "a" * 40)
            comp = design_index.component(loaded, "U1")
            net = design_index.net(loaded, "VCC")
            self.assertEqual(len(comp["pins"]), 2)
            self.assertEqual(net["components"], ["U1"])
            self.assertEqual(len(net["pins"]), 1)
            stats = design_index.cache_stats()
            self.assertIn("bytes", stats)
            self.assertIn("maxBytes", stats)
            self.assertGreater(stats["bytes"], 0)

    def test_comments_etag_304_includes_revision_actor_and_tracker_and_validates_wildcard(self) -> None:
        app = FastAPI()
        app.include_router(comments_api.router, prefix="/api/projects")
        app.dependency_overrides[require_viewer] = lambda: ADMIN
        client = TestClient(app)
        project = SimpleNamespace(id="p1", path="/tmp/p1")
        rev1 = "1" * 40
        rev2 = "2" * 40
        listing = {"meta": {"version": "1.1", "generator": "KiCad-Prism-Web"}, "comments": [], "cursor": 7}
        browser_actor = ActorIdentity("u1", "user", "Admin", "admin", "session")
        mcp_actor = ActorIdentity("u1", "agent", "Admin", "admin", "mcp")
        tracker_fp = {"v": "fp-active"}

        with (
            patch.object(comments_api, "get_project_for_role_or_404", return_value=project),
            patch.object(
                comments_api.comments_store,
                "get_etag_state_if_bootstrapped",
                side_effect=lambda _pid: (7, tracker_fp["v"]),
            ),
            patch.object(
                comments_api.comments_store,
                "get_tracker_policy_fingerprint",
                side_effect=lambda _pid: tracker_fp["v"],
            ),
            patch.object(comments_api.comments_store, "get_comments_file", side_effect=lambda *a: dict(listing)),
            patch.object(comments_api.comments_store, "get_anchor_bindings", return_value={}),
            patch.object(comments_api, "resolve_displayed_bindings", side_effect=lambda p, c, *a, **k: c),
            patch.object(comments_api, "validate_displayed_revision", return_value=rev1),
            patch.object(comments_api, "_read_actor", return_value=browser_actor),
        ):
            r1 = client.get(f"/api/projects/p1/comments?revision={rev1}")
            self.assertEqual(r1.status_code, 200)
            etag1 = r1.headers["etag"]

            r_304 = client.get(f"/api/projects/p1/comments?revision={rev1}", headers={"If-None-Match": etag1})
            self.assertEqual(r_304.status_code, 304)

            # Different revision produces different ETag (no false 304)
            r2 = client.get(f"/api/projects/p1/comments?revision={rev2}", headers={"If-None-Match": etag1})
            self.assertEqual(r2.status_code, 200)
            self.assertNotEqual(r2.headers["etag"], etag1)

            # Tracker connector pause / policy change busts ETag (no false 304)
            tracker_fp["v"] = "fp-paused"
            r_paused = client.get(f"/api/projects/p1/comments?revision={rev1}", headers={"If-None-Match": etag1})
            self.assertEqual(r_paused.status_code, 200)
            self.assertNotEqual(r_paused.headers["etag"], etag1)

            # MCP/agent actor sharing actor_id:role gets distinct ETag from browser session
            with patch.object(comments_api, "_read_actor", return_value=mcp_actor):
                r_mcp = client.get(
                    f"/api/projects/p1/comments?revision={rev1}",
                    headers={"If-None-Match": r_paused.headers["etag"]},
                )
            self.assertEqual(r_mcp.status_code, 200)
            self.assertNotEqual(r_mcp.headers["etag"], r_paused.headers["etag"])

            # If-None-Match: * with unknown revision MUST still return 422, not 304
            with patch.object(
                comments_api,
                "validate_displayed_revision",
                side_effect=comment_anchor_service.AnchorValidationError("unknown revision"),
            ):
                r_422 = client.get(f"/api/projects/p1/comments?revision={rev1}", headers={"If-None-Match": "*"})
            self.assertEqual(r_422.status_code, 422)

    def test_comment_anchor_caches_do_not_cache_transient_git_errors(self) -> None:
        comment_anchor_service.clear_anchor_caches()
        sha_a = "a" * 40
        sha_b = "b" * 40

        # Exit code 128 (missing/unfetched object) must NOT be cached
        err_128 = GitCommandError(["git", "merge-base"], 128)
        calls = {"n": 0}

        def repo_flaky():
            calls["n"] += 1
            if calls["n"] == 1:
                raise err_128
            return SimpleNamespace(git=SimpleNamespace(merge_base=lambda *a: ""))

        fake_repo_fail = SimpleNamespace(git=SimpleNamespace(merge_base=MagicMock(side_effect=err_128)))
        self.assertFalse(comment_anchor_service._cached_is_ancestor("/repo", sha_a, sha_b, lambda: fake_repo_fail))
        # Second call retries and succeeds because exit 128 was not cached
        fake_repo_ok = SimpleNamespace(git=SimpleNamespace(merge_base=MagicMock(return_value="")))
        self.assertTrue(comment_anchor_service._cached_is_ancestor("/repo", sha_a, sha_b, lambda: fake_repo_ok))
        self.assertEqual(fake_repo_ok.git.merge_base.call_count, 1)

        # Exit code 1 ("not an ancestor") IS cached
        sha_c = "c" * 40
        err_1 = GitCommandError(["git", "merge-base"], 1)
        fake_repo_not_anc = SimpleNamespace(git=SimpleNamespace(merge_base=MagicMock(side_effect=err_1)))
        self.assertFalse(comment_anchor_service._cached_is_ancestor("/repo", sha_c, sha_b, lambda: fake_repo_not_anc))
        self.assertFalse(comment_anchor_service._cached_is_ancestor("/repo", sha_c, sha_b, lambda: fake_repo_not_anc))
        self.assertEqual(fake_repo_not_anc.git.merge_base.call_count, 1)

        # _cached_blobs_at does NOT cache ValueError
        with patch.object(
            comment_anchor_service.semantic_index_service,
            "_source_entries_in_commit",
            side_effect=[ValueError("missing"), [("board.kicad_pcb", "123")]],
        ) as ls_mock:
            first = comment_anchor_service._cached_blobs_at(Path("/repo"), "/repo", sha_a, "")
            second = comment_anchor_service._cached_blobs_at(Path("/repo"), "/repo", sha_a, "")
        self.assertEqual(first, {})
        self.assertEqual(second, {"board.kicad_pcb": "123"})
        self.assertEqual(ls_mock.call_count, 2)


class CompareReleaseAndSimStudioTests(unittest.TestCase):
    def test_compare_sidecar_and_render_404_before_304_and_vary_etag(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            sidecar = root / "sidecar.json"
            sidecar.write_text('{"tab": "pcb"}', encoding="utf-8")
            digest = hashlib.sha256(sidecar.read_bytes()).hexdigest()
            app = FastAPI()
            app.include_router(compare_api.router, prefix="/api/projects")
            app.include_router(renders_api.router, prefix="/api/projects")
            app.dependency_overrides[require_viewer] = lambda: ADMIN
            client = TestClient(app)

            # Missing sidecar with If-None-Match: * must return 404, not 304
            with (
                patch.object(compare_api, "get_project_for_role_or_404", return_value=SimpleNamespace(id="p1")),
                patch.object(compare_api.design_compare_service, "get_job_status", return_value={"project_id": "p1", "status": "completed"}),
                patch.object(compare_api.design_compare_service, "get_job_sidecar", return_value=None),
            ):
                r_missing = client.get(
                    f"/api/projects/p1/design-compare/j1/sidecars/{digest}",
                    headers={"If-None-Match": "*"},
                )
                self.assertEqual(r_missing.status_code, 404)

            # Missing render PNG with If-None-Match: * must return 404, not 304
            with (
                patch.object(renders_api, "get_project_for_role_or_404", return_value=SimpleNamespace(id="p1")),
                patch.object(renders_api.renders, "png_path", return_value=None),
            ):
                r_missing_png = client.get(
                    f"/api/projects/p1/renders/{digest}.png",
                    headers={"If-None-Match": "*"},
                )
                self.assertEqual(r_missing_png.status_code, 404)

            with (
                patch.object(settings, "KICAD_PROJECTS_ROOT", str(root)),
                patch.object(compare_api, "get_project_for_role_or_404", return_value=SimpleNamespace(id="p1")),
                patch.object(compare_api.design_compare_service, "get_job_status", return_value={"project_id": "p1", "status": "completed"}),
                patch.object(compare_api.design_compare_service, "get_job_sidecar", return_value={"object_path": str(sidecar), "media_type": "application/json"}),
                patch.object(compare_api.job_artifacts.store, "contains", return_value=sidecar),
            ):
                # Distinct gzip ETag + Vary: Accept-Encoding on 304
                r_304_gzip = client.get(
                    f"/api/projects/p1/design-compare/j1/sidecars/{digest}",
                    headers={"If-None-Match": f'"{digest}-gzip"', "Accept-Encoding": "gzip"},
                )
                self.assertEqual(r_304_gzip.status_code, 304)
                self.assertEqual(r_304_gzip.headers.get("vary"), "Accept-Encoding")

                r_304_id = client.get(
                    f"/api/projects/p1/design-compare/j1/sidecars/{digest}",
                    headers={"If-None-Match": f'"{digest}"', "Accept-Encoding": "identity"},
                )
                self.assertEqual(r_304_id.status_code, 304)
                self.assertEqual(r_304_id.headers.get("vary"), "Accept-Encoding")

                r_accel = client.get(
                    f"/api/projects/p1/design-compare/j1/sidecars/{digest}",
                    headers={"X-Prism-Accel-Projects": "1", "Accept-Encoding": "identity"},
                )
                self.assertEqual(r_accel.status_code, 200)
                self.assertEqual(r_accel.content, b"")
                self.assertIn("/_protected_projects/sidecar.json", r_accel.headers["x-accel-redirect"])

    def test_release_member_cache_digest_validation_eviction_and_ops_registration(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            with patch.object(settings, "KICAD_PROJECTS_ROOT", str(root)):
                # Registered in ops/caches.py
                labels = {label for label, _path in ops_caches._cache_directories()}
                self.assertIn("release-members", labels)

                # Invalid digest refused by cache path helper and never returns 304
                self.assertIsNone(derived_assets.release_member_path("p1", "b1", ""))
                self.assertIsNone(derived_assets.release_member_path("p1", "b1", "not-a-sha"))

                app = FastAPI()
                app.include_router(release_api.router, prefix="/api/projects")
                app.dependency_overrides[require_viewer] = lambda: ADMIN
                client = TestClient(app)
                bad_member = {"path": "docs/a.pdf", "released_digest": "", "media_type": "application/pdf"}
                with (
                    patch.object(release_api, "get_project_for_role_or_404", return_value=object()),
                    patch.object(release_api.ARCHIVES, "build", return_value={"id": "b1", "dossier_artifact_id": "a1"}),
                    patch.object(release_api.store, "build_members", return_value=[bad_member]),
                    patch.object(release_api.ARCHIVES, "released_members", return_value={"docs/a.pdf": b"pdf"}),
                ):
                    r = client.get(
                        "/api/projects/p1/release-studio/builds/b1/members/docs/a.pdf",
                        headers={"If-None-Match": '""'},
                    )
                    self.assertEqual(r.status_code, 200)
                    self.assertNotIn("etag", r.headers)

                # Bounded LRU eviction & project deletion cleanup
                d1 = "1" * 64
                d2 = "2" * 64
                p1 = derived_assets.store_release_member("p1", "b1", d1, b"x" * 100, max_bytes=1000, min_age_seconds=0)
                self.assertIsNotNone(p1)
                # Make p1 older than p2
                import os
                os.utime(p1, (1000, 1000))
                p2 = derived_assets.store_release_member("p1", "b1", d2, b"y" * 100, max_bytes=150, min_age_seconds=0)
                self.assertIsNotNone(p2)
                self.assertFalse(p1.exists())
                self.assertTrue(p2.exists())

                derived_assets.discard_release_members("p1")
                self.assertFalse(p2.exists())

    def test_compare_resolves_refs_before_hashing_and_handles_plot_collision(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            repo = Path(tmp) / "repo"
            repo.mkdir()
            _git(repo, "init", "-b", "main")
            _git(repo, "config", "user.name", "Test")
            _git(repo, "config", "user.email", "test@example.com")
            (repo / "a.kicad_pro").write_text("{}", encoding="utf-8")
            _git(repo, "add", ".")
            _git(repo, "commit", "-m", "c1")
            c1 = _git(repo, "rev-parse", "HEAD")
            (repo / "a.kicad_pro").write_text('{"v": 2}', encoding="utf-8")
            _git(repo, "add", ".")
            _git(repo, "commit", "-m", "c2")
            c2 = _git(repo, "rev-parse", "HEAD")

            captured: list[dict] = []
            row = {"id": "p1", "path": str(repo), "parent_repo_path": str(repo), "project_file_rel": "a.kicad_pro"}
            with (
                patch.object(design_compare_service.workspace, "get_project_by_id", return_value=row),
                patch.object(design_compare_service.JobSubject, "of_project", return_value=None),
                patch.object(design_compare_service.design_bundle_cli, "generator", return_value=SimpleNamespace(digest="d" * 64)),
                patch.object(design_compare_service.design_bundle_cli, "binary_digest", return_value="e" * 64),
                patch.object(
                    design_compare_service,
                    "DESIGN_COMPARE",
                    SimpleNamespace(enqueue=lambda payload, **kw: captured.append(payload) or {"job_id": "j"}),
                ),
            ):
                design_compare_service.start_design_compare_job("p1", c1[:7], "HEAD")
                design_compare_service.start_design_compare_job("p1", c1, c2)
            self.assertEqual(captured[0]["artifact_key"], captured[1]["artifact_key"])
            self.assertEqual(captured[0]["base"], c1)
            self.assertEqual(captured[0]["head"], c2)

            # Concurrent staging.replace(output) collision
            out_dir = Path(tmp) / "out"
            stg_dir = Path(tmp) / "stg"
            logs: list[str] = []

            def fake_export_gerbers(board, target):
                target.mkdir(parents=True, exist_ok=True)
                # Simulate a concurrent worker winning the race before replace()
                out_dir.mkdir(parents=True, exist_ok=True)
                (out_dir / ".prism_complete").write_text("1", encoding="utf-8")
                (out_dir / "F_Cu.gbr").write_text("G04*", encoding="utf-8")
                return True, ""

            with (
                patch.object(design_compare_service.fabrication_compare_service, "export_gerbers", side_effect=fake_export_gerbers),
                patch.object(design_compare_service.fabrication_compare_service, "export_drill", return_value=(True, "")),
            ):
                res = design_compare_service._plot_fabrication(repo / "a.kicad_pcb", out_dir, stg_dir, "head", logs)
            self.assertTrue(res["present"])
            self.assertFalse(stg_dir.exists())

    def test_release_publisher_caches_forge_releases_for_30s(self) -> None:
        calls = 0

        class CountingForge:
            def releases(self, *, limit: int = 30):
                nonlocal calls
                calls += 1
                return [{"tag": "v1.0.0", "url": "https://example.com/r/v1.0.0"}]

        pub = ReleasePublisher(forges=lambda _url: CountingForge())
        first = pub._live_release("https://example.com/repo.git", "v1.0.0", None)
        second = pub._live_release("https://example.com/repo.git", "v1.0.0", None)
        self.assertEqual(first, second)
        self.assertEqual(calls, 1)
        pub._invalidate_releases_cache("https://example.com/repo.git")
        pub._live_release("https://example.com/repo.git", "v1.0.0", None)
        self.assertEqual(calls, 2)

    def test_sim_studio_engines_cache_facts_concurrency_and_slim_list_queries(self) -> None:
        sim_service.clear_engine_descriptors_cache()
        # Transient empty list [] must NOT be cached permanently
        seq = iter([[], [{"id": "eng-1", "analyses": ["dc-drop"]}]])
        calls = 0

        def loader():
            nonlocal calls
            calls += 1
            return next(seq)

        r0 = sim_service.cached_engine_descriptors(loader)
        self.assertEqual(r0, [])
        r1 = sim_service.cached_engine_descriptors(loader)
        r2 = sim_service.cached_engine_descriptors(loader)
        self.assertEqual(r1, [{"id": "eng-1", "analyses": ["dc-drop"]}])
        self.assertEqual(r1, r2)
        self.assertEqual(calls, 2)

        # Verify _cached allows different keys to load concurrently (not serialized by global lock)
        sim_service._FACTS_CACHE.clear()
        entered_a = threading.Event()
        entered_b = threading.Event()

        def load_a():
            entered_a.set()
            assert entered_b.wait(timeout=2.0), "key B was blocked by global _FACTS_LOCK!"
            return "facts-a"

        def load_b():
            entered_b.set()
            assert entered_a.wait(timeout=2.0), "key A was blocked by global _FACTS_LOCK!"
            return "facts-b"

        out: dict[str, object] = {}
        ta = threading.Thread(target=lambda: out.__setitem__("a", sim_service._cached(("k", "a"), load_a)))
        tb = threading.Thread(target=lambda: out.__setitem__("b", sim_service._cached(("k", "b"), load_b)))
        ta.start()
        tb.start()
        ta.join(timeout=3)
        tb.join(timeout=3)
        self.assertEqual(out, {"a": "facts-a", "b": "facts-b"})

        # Verify per-key waiter refcounting cleans up _FACTS_KEY_LOCKS only when all waiters exit
        sim_service._FACTS_CACHE.clear()
        load_started = threading.Event()
        release_load = threading.Event()
        same_key_loads = {"n": 0}

        def load_same():
            same_key_loads["n"] += 1
            load_started.set()
            assert release_load.wait(timeout=2.0)
            return "facts-shared"

        res_same: list[object] = []
        t1 = threading.Thread(target=lambda: res_same.append(sim_service._cached(("k", "same"), load_same)))
        t2 = threading.Thread(target=lambda: res_same.append(sim_service._cached(("k", "same"), load_same)))
        t1.start()
        assert load_started.wait(timeout=2.0)
        t2.start()
        # Wait briefly so t2 registers as a waiter under _FACTS_KEY_LOCKS
        deadline = threading.Event()
        for _ in range(50):
            with sim_service._FACTS_LOCK:
                entry = sim_service._FACTS_KEY_LOCKS.get(("k", "same"))
                if entry is not None and entry.waiters == 2:
                    break
            deadline.wait(0.01)
        release_load.set()
        t1.join(timeout=3)
        t2.join(timeout=3)
        self.assertEqual(res_same, ["facts-shared", "facts-shared"])
        self.assertEqual(same_key_loads["n"], 1)
        self.assertNotIn(("k", "same"), sim_service._FACTS_KEY_LOCKS)

        # Verify SQL projections omit large JSONB columns
        sqls: list[str] = []

        class RecordingConn:
            def execute(self, sql, params=None):
                sqls.append(str(sql))
                return SimpleNamespace(fetchall=lambda: [])

            def __enter__(self):
                return self

            def __exit__(self, *args):
                return False

        SetupStore(connect=RecordingConn).list("p1")
        RunStore(connect=RecordingConn).list("p1")
        RunStore(connect=RecordingConn).children("r1")
        self.assertNotIn("document", sqls[0].split("FROM")[0])
        self.assertNotIn("setup_document", sqls[1].split("FROM")[0])
        self.assertNotIn("result", sqls[1].split("FROM")[0])
        self.assertNotIn("setup_document", sqls[2].split("FROM")[0])
        self.assertNotIn("result", sqls[2].split("FROM")[0])


if __name__ == "__main__":
    unittest.main()
