"""Regression tests for PR 2: caching, conditional 304, accel redirects, and async offloading."""

from __future__ import annotations

import asyncio
import hashlib
import json
import subprocess
import tempfile
import threading
import time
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
    projects as projects_api,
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
from app.services.design_query import index as design_index
from app.services.git_read_cache_service import GitReadCacheService
from app.services.project_history_scope import ProjectHistory
from app.services.release_studio_publish_service import ReleasePublisher
from app.sim_studio import service as sim_service
from app.sim_studio.run_store import RunStore
from app.sim_studio.store import SetupStore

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

    def test_comments_etag_304_includes_revision(self) -> None:
        app = FastAPI()
        app.include_router(comments_api.router, prefix="/api/projects")
        app.dependency_overrides[require_viewer] = lambda: ADMIN
        client = TestClient(app)
        project = SimpleNamespace(id="p1", path="/tmp/p1")
        rev1 = "1" * 40
        rev2 = "2" * 40
        listing = {"meta": {"version": "1.1", "generator": "KiCad-Prism-Web"}, "comments": [], "cursor": 7}
        with (
            patch.object(comments_api, "get_project_for_role_or_404", return_value=project),
            patch.object(comments_api.comments_store, "get_cursor_if_bootstrapped", return_value=7),
            patch.object(comments_api.comments_store, "get_comments_file", return_value=dict(listing)),
            patch.object(comments_api.comments_store, "get_anchor_bindings", return_value={}),
            patch.object(comments_api, "resolve_displayed_bindings", side_effect=lambda p, c, *a, **k: c),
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


class CompareReleaseAndSimStudioTests(unittest.TestCase):
    def test_compare_sidecar_304_and_accel_redirect(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            sidecar = root / "sidecar.json"
            sidecar.write_text('{"tab": "pcb"}', encoding="utf-8")
            digest = hashlib.sha256(sidecar.read_bytes()).hexdigest()
            app = FastAPI()
            app.include_router(compare_api.router, prefix="/api/projects")
            app.dependency_overrides[require_viewer] = lambda: ADMIN
            client = TestClient(app)
            with (
                patch.object(settings, "KICAD_PROJECTS_ROOT", str(root)),
                patch.object(compare_api, "get_project_for_role_or_404", return_value=SimpleNamespace(id="p1")),
                patch.object(compare_api.design_compare_service, "get_job_status", return_value={"project_id": "p1", "status": "completed"}),
                patch.object(compare_api.design_compare_service, "get_job_sidecar", return_value={"object_path": str(sidecar), "media_type": "application/json"}) as sidecar_mock,
                patch.object(compare_api.job_artifacts.store, "contains", return_value=sidecar),
            ):
                r_304 = client.get(
                    f"/api/projects/p1/design-compare/j1/sidecars/{digest}",
                    headers={"If-None-Match": f'"{digest}"'},
                )
                self.assertEqual(r_304.status_code, 304)
                sidecar_mock.assert_not_called()

                r_accel = client.get(
                    f"/api/projects/p1/design-compare/j1/sidecars/{digest}",
                    headers={"X-Prism-Accel-Projects": "1", "Accept-Encoding": "identity"},
                )
                self.assertEqual(r_accel.status_code, 200)
                self.assertEqual(r_accel.content, b"")
                self.assertIn("/_protected_projects/sidecar.json", r_accel.headers["x-accel-redirect"])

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
        calls = 0

        def loader():
            nonlocal calls
            calls += 1
            return [{"id": "eng-1", "analyses": ["dc-drop"]}]

        r1 = sim_service.cached_engine_descriptors(loader)
        r2 = sim_service.cached_engine_descriptors(loader)
        self.assertEqual(r1, r2)
        self.assertEqual(calls, 1)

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
