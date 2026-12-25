"""Mechanical exports outside the KiCad folder, pinned to a Git revision."""
from __future__ import annotations

import asyncio
import gzip
import json
import tempfile
import unittest
from types import SimpleNamespace
from unittest.mock import patch

from fastapi import HTTPException, Request
# Direct unittest/pytest module runs use the same backend import root as the suite.
import sys
from pathlib import Path
_BACKEND = Path(__file__).resolve().parents[1]
if str(_BACKEND) not in sys.path:
    sys.path.insert(0, str(_BACKEND))

from app.api import repository_models as api
from app.core import errors
from app.core.config import settings
from app.services import repository_models as models
from support.repo import init_repo, commit_all


def _request(**headers: str) -> Request:
    raw = [(name.replace("_", "-").encode(), value.encode()) for name, value in headers.items()]
    return Request({"type": "http", "method": "GET", "path": "/", "headers": raw})


class RepositoryModelTests(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.root = Path(temp.name)
        self.commit = init_repo(self.root, {
            "coil/coil.kicad_pro": "{}", "core/part.step": "first STEP", "case.STP": "another STEP", "core/part.shapr": "native source", "out/board.glb": "glTF binary",
        })
        self.project = SimpleNamespace(id="p1", path=str(self.root / "coil"))
        patcher = patch.object(models.project_outputs, "repo_context", return_value=(str(self.root), "coil"))
        patcher.start()
        self.addCleanup(patcher.stop)
        config = SimpleNamespace(designOutputs="Design-Outputs", manufacturingOutputs="")
        patcher = patch.object(models.project_outputs, "path_config_at", return_value=config)
        patcher.start()
        self.addCleanup(patcher.stop)

    def test_lists_sibling_exports_case_insensitively_and_pins_revision(self):
        result = models.list_models(self.project, None)
        self.assertEqual(result["commit"], self.commit)
        # Output trees list paths inside these folders; unset folders are left out.
        self.assertEqual(result["outputFolders"], {"design": "coil/Design-Outputs"})
        self.assertEqual([x["path"] for x in result["items"]], ["case.STP", "core/part.step", "out/board.glb"])
        self.assertEqual(result["items"][1]["sizeBytes"], 10)

    def test_preview_reads_the_selected_commit_not_working_tree_or_head(self):
        (self.root / "core/part.step").write_text("new STEP")
        commit_all(self.root, "change")
        with patch.object(models, "convert_step", return_value=b"glTF") as convert:
            self.assertEqual(models.model_glb(self.project, self.commit, "core/part.step"), b"glTF")
            convert.assert_called_once_with(b"first STEP")

    def test_glb_is_served_as_committed_without_conversion(self):
        with patch.object(models, "convert_step") as convert:
            self.assertEqual(models.model_glb(self.project, self.commit, "out/board.glb"), b"glTF binary")
            convert.assert_not_called()

    def test_glb_must_be_binary_gltf_within_the_output_cap(self):
        (self.root / "fake.glb").write_text("not a model")
        sha = commit_all(self.root, "fake glb")
        with self.assertRaises(errors.BadRequest) as raised:
            models.model_glb(self.project, sha, "fake.glb")
        self.assertEqual(raised.exception.status_code, 422)
        source = SimpleNamespace(size=models.MAX_GLB_BYTES + 1)
        with patch.object(models.file_service, "read_file_from_commit", return_value=source), self.assertRaises(errors.BadRequest) as raised:
            models.model_glb(self.project, self.commit, "out/board.glb")
        self.assertEqual(raised.exception.status_code, 413)

    def test_refuses_missing_revision_unsupported_extension_and_escaping_paths(self):
        with self.assertRaises(errors.NotFound):
            models.list_models(self.project, "does-not-exist")
        with self.assertRaises(errors.BadRequest):
            models.model_glb(self.project, self.commit, "core/part.shapr")
        for path in ["../escape.step", "/etc/private.step", "core/../../escape.step", "..\\escape.step"]:
            with self.subTest(path=path), self.assertRaises(HTTPException):
                models.model_glb(self.project, self.commit, path)

    def test_git_symlink_bytes_are_not_followed(self):
        (self.root / "linked.step").symlink_to(self.root / "core/part.step")
        sha = commit_all(self.root, "symlink")
        with patch.object(models, "convert_step", return_value=b"glTF") as convert:
            models.model_glb(self.project, sha, "linked.step")
            self.assertEqual(convert.call_args.args[0], str(self.root / "core/part.step").encode())

    def test_large_models_are_refused_before_reading_or_conversion(self):
        source = SimpleNamespace(size=models.MAX_STEP_BYTES + 1)
        with patch.object(models.file_service, "read_file_from_commit", return_value=source), self.assertRaises(errors.BadRequest) as raised:
            models.model_glb(self.project, self.commit, "core/part.step")
        self.assertEqual(raised.exception.status_code, 413)

    def test_conversion_failure_is_a_readable_refusal_without_native_details(self):
        with self.assertRaises(errors.BadRequest) as raised:
            models.model_glb(self.project, self.commit, "core/part.step")
        self.assertEqual(raised.exception.status_code, 422)
        self.assertNotIn(str(self.root), str(raised.exception))

    def test_real_step_fixture_converts_with_published_geometer(self):
        fixture = Path(__file__).resolve().parents[2] / "fixtures/release-studio/usb-pd/packages3D/796638-2.step"
        (self.root / "box.step").write_bytes(fixture.read_bytes())
        sha = commit_all(self.root, "real STEP")
        result = models.model_glb(self.project, sha, "box.step")
        self.assertEqual(result[:4], b"glTF")
        chunk_size = int.from_bytes(result[12:16], "little")
        self.assertTrue(json.loads(result[20:20 + chunk_size])["meshes"])


class RepositoryModelAccessTests(unittest.TestCase):
    def test_both_routes_check_the_callers_project_role_before_reading(self):
        user = SimpleNamespace(role="viewer")
        for operation, args in [(api.list_repository_models, ("p1", None, user)),
                                (api.preview_repository_model, (_request(), "p1", "core.step", "a" * 40, user))]:
            with self.subTest(route=operation.__name__), patch.object(api, "get_project_for_role_or_404", side_effect=HTTPException(404)) as lookup:
                with self.assertRaises(HTTPException):
                    asyncio.run(operation(*args))
                lookup.assert_called_once_with("p1", "viewer")

    def test_preview_uses_private_cache_headers(self):
        with patch.object(api, "get_project_for_role_or_404", return_value=object()), patch.object(models, "model_glb", return_value=b"glTF"):
            result = asyncio.run(api.preview_repository_model(_request(), "p1", "core.step", "a" * 40, SimpleNamespace(role="viewer")))
        self.assertEqual(result.media_type, "model/gltf-binary")
        self.assertEqual(result.headers["cache-control"], "private, max-age=300")

    def test_a_large_preview_is_compressed_once_and_reused(self):
        glb = b"glTF" + bytes(2 << 20)
        with tempfile.TemporaryDirectory() as tmp, \
                patch.object(settings, "PRISM_JOB_ARTIFACT_ROOT", tmp), \
                patch.object(api, "get_project_for_role_or_404", return_value=object()), \
                patch.object(models, "model_glb", return_value=glb):
            def preview(**headers):
                return asyncio.run(api.preview_repository_model(
                    _request(**headers), "p1", "core.step", "a" * 40, SimpleNamespace(role="viewer")))

            first = preview(accept_encoding="gzip")
            self.assertEqual(first.headers["content-encoding"], "gzip")
            self.assertEqual(gzip.decompress(Path(first.path).read_bytes()), glb)
            with patch("app.services.file_service.gzip.GzipFile", side_effect=AssertionError("compressed twice")):
                self.assertEqual(preview(accept_encoding="gzip").path, first.path)
            plain = preview()
            self.assertNotIn("content-encoding", plain.headers)
            self.assertEqual(plain.body, glb)
