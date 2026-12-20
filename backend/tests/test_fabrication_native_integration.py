"""End-to-end tests exercising the compiled Rust `prism-kicad` binary for
fabrication compare/view, parity against Python fallback, RS-274X/Excellon
bug fixes, and API disk cache / single-flight / 304 / X-Accel-Redirect paths.
"""

from __future__ import annotations

import concurrent.futures
import os
import shutil
import tempfile
import threading
import time
import unittest
from dataclasses import dataclass
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import patch

from starlette.requests import Request

from app.api import fabrication_view as fab_api
from app.core.config import settings
from app.services import fabrication_compare_service as fab_cmp
from app.services import fabrication_view_service as fab_view
from app.services.design_bundle import cli as bundle_cli
from tests.test_fabrication_compare_service import (
    NON_PLATED,
    PAD,
    PAD_MOVED,
    PLATED_VIA,
    ROUND_RECT_MACRO,
    excellon,
    export_dir,
    gerber,
)
from tests.test_fabrication_view_service import package_files

REPO_ROOT = Path(__file__).resolve().parents[2]


def _find_prism_kicad_binary() -> Path | None:
    env_path = os.environ.get("PRISM_DESIGN_BUNDLE_CLI_PATH", "").strip()
    candidates = [
        Path(env_path) if env_path else None,
        REPO_ROOT / "native" / "target" / "fast-release" / "prism-kicad",
        REPO_ROOT / "native" / "target" / "release" / "prism-kicad",
        REPO_ROOT / "native" / "target" / "debug" / "prism-kicad",
    ]
    which = shutil.which("prism-kicad")
    if which:
        candidates.append(Path(which))
    for path in candidates:
        if path and path.is_file() and os.access(path, os.X_OK):
            return path
    return None


def _make_request(headers: dict[str, str] | None = None) -> Request:
    raw_headers = [
        (k.lower().encode("latin-1"), v.encode("latin-1"))
        for k, v in (headers or {}).items()
    ]
    scope = {
        "type": "http",
        "method": "GET",
        "path": "/test",
        "headers": raw_headers,
    }
    return Request(scope)


@dataclass
class _User:
    email: str = "viewer@example.com"
    role: str = "viewer"


class NativeRustFabricationTests(unittest.TestCase):
    """Run fabrication compare & view directly against the compiled Rust binary."""

    @classmethod
    def setUpClass(cls) -> None:
        cls.binary = _find_prism_kicad_binary()
        if cls.binary is None:
            raise unittest.SkipTest("compiled prism-kicad binary not found")

    def setUp(self) -> None:
        self._tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self._tmp.cleanup)
        self.tmp = Path(self._tmp.name)

    def _with_native(self):
        return patch.object(bundle_cli, "locate", return_value=str(self.binary))

    def _without_native(self):
        return patch.object(bundle_cli, "locate", return_value=None)

    def test_compare_directories_native_matches_python_parity(self) -> None:
        outline = (
            "X0Y0D02*\nX20000000Y0D01*\nX20000000Y10000000D01*\n"
            "X0Y10000000D01*\nX0Y0D01*\n"
        )
        base = export_dir(
            self.tmp,
            "base",
            {
                "Edge_Cuts": (".gm1", "Profile,NP", outline),
                "F_Cu": (".gtl", "Copper,L1,Top", PAD),
                "B_Cu": (".gbl", "Copper,L2,Bot", PAD),
                "F_Mask": (".gts", "SolderMask,Top", PAD),
            },
        )
        (base / "board.drl").write_text(excellon(PLATED_VIA, "T1\nX10.0Y-5.0\n"))

        head = export_dir(
            self.tmp,
            "head",
            {
                "Edge_Cuts": (".gm1", "Profile,NP", outline),
                "F_Cu": (".gtl", "Copper,L1,Top", PAD_MOVED),
                "B_Cu": (".gbl", "Copper,L2,Bot", PAD),
                "F_Mask": (".gts", "SolderMask,Top", PAD),
            },
        )
        (head / "board.drl").write_text(
            excellon(PLATED_VIA, "T1\nX10.0Y-5.0\nX14.0Y-5.0\n")
        )

        rust_render = self.tmp / "rust-render"
        py_render = self.tmp / "py-render"
        with self._with_native():
            rust_result = fab_cmp.compare_directories(base, head, rust_render)
        with self._without_native():
            py_result = fab_cmp.compare_directories(base, head, py_render)

        self.assertEqual(rust_result["present"], py_result["present"])
        self.assertEqual(rust_result["bounds"], py_result["bounds"])
        self.assertEqual(rust_result["board"], py_result["board"])
        self.assertEqual(rust_result["summary"], py_result["summary"])
        self.assertEqual(rust_result["warnings"], py_result["warnings"])
        self.assertEqual(
            [layer["name"] for layer in rust_result["layers"]],
            [layer["name"] for layer in py_result["layers"]],
        )
        for r_layer, p_layer in zip(rust_result["layers"], py_result["layers"]):
            self.assertEqual(r_layer["status"], p_layer["status"])
            self.assertEqual(r_layer["regions"], p_layer["regions"])
            self.assertEqual(r_layer["file"], p_layer["file"])
            self.assertTrue(Path(r_layer["render"]["base"]).is_file())
            self.assertTrue(Path(r_layer["render"]["compare"]).is_file())

    def test_fabrication_view_native_matches_python_parity(self) -> None:
        files = package_files()
        files["board-F_Cu.gtl"] = gerber(
            "D10*\nX5000000Y5000000D03*\n%LPC*%\nX5000000Y5000000D03*\n",
            apertures=(
                ROUND_RECT_MACRO
                + "%ADD10RoundRect,0.2375X0.25X0.2375X-0.25X0.2375X-0.25X-0.2375X0.25X0.2375*%\n"
            ),
        ).encode()

        with self._with_native():
            rust_pkg = fab_view.FabricationPackage.from_files(files)
            rust_view = rust_pkg.view()
            rust_svgs = {layer["id"]: rust_pkg.svg(layer["id"]) for layer in rust_view["layers"]}

        with self._without_native():
            py_pkg = fab_view.FabricationPackage.from_files(files)
            py_view = py_pkg.view()
            py_svgs = {layer["id"]: py_pkg.svg(layer["id"]) for layer in py_view["layers"]}

        self.assertEqual(rust_view, py_view)
        for layer_id, rust_svg in rust_svgs.items():
            py_svg = py_svgs[layer_id]
            self.assertEqual(
                rust_svg.split('viewBox="')[1].split('"')[0],
                py_svg.split('viewBox="')[1].split('"')[0],
            )
            self.assertEqual("<mask" in rust_svg, "<mask" in py_svg, layer_id)
            self.assertIn("<style>@media", rust_svg)
        self.assertIn('<mask id="layer"', rust_svgs["f.cu"])
        self.assertIn('style="r:max(0.15px,calc(var(--m,0px)/2))"', rust_svgs["drill"])

    def test_native_fixes_rs274x_and_excellon_spec_bugs(self) -> None:
        # 1) Direction-invariant traces + reversed polygon winding + G74 vs G75 arcs
        base_body = (
            "G75*\n"
            "X010000000Y020000000D02*\nX015000000Y020000000D01*\n"
            "X010000000Y005000000D02*\nG03X005000000Y010000000I-005000000J0D01*\n"
            "G01*\n"
            "G36*\nX0Y0D02*\nX5000000Y0D01*\nX5000000Y5000000D01*\nX0Y5000000D01*\nG37*\n"
        )
        head_body = (
            "G74*\n"
            "X015000000Y020000000D02*\nX010000000Y020000000D01*\n"
            "X010000000Y005000000D02*\nG03X005000000Y010000000I005000000J0D01*\n"
            "G01*\n"
            "G36*\nX5000000Y5000000D02*\nX5000000Y0D01*\nX0Y0D01*\nX0Y5000000D01*\nG37*\n"
        )
        base_dir = export_dir(self.tmp, "spec_base", {"F_Cu": (".gtl", "Copper,L1,Top", base_body)})
        head_dir = export_dir(self.tmp, "spec_head", {"F_Cu": (".gtl", "Copper,L1,Top", head_body)})

        # Excellon METRIC,LZ vs METRIC,TZ should also match cleanly.
        (base_dir / "board.drl").write_text(
            excellon(PLATED_VIA, "T1\nX010Y-020\n", units="METRIC,LZ")
        )
        (head_dir / "board.drl").write_text(
            excellon(PLATED_VIA, "T1\nX010000Y-020000\n", units="METRIC,TZ")
        )

        with self._with_native():
            result = fab_cmp.compare_directories(base_dir, head_dir)
        self.assertEqual(result["summary"]["changedLayers"], 0)
        self.assertEqual(result["summary"]["regions"], 0)

        # 2) Clear-over-dark vs dark-over-clear polarity ordering IS detected.
        pol_a = export_dir(
            self.tmp,
            "pol_a",
            {
                "F_Cu": (
                    ".gtl",
                    "Copper,L1,Top",
                    "%LPD*%\nX010000000Y010000000D03*\n%LPC*%\nX010000000Y010000000D03*\n",
                )
            },
        )
        pol_b = export_dir(
            self.tmp,
            "pol_b",
            {
                "F_Cu": (
                    ".gtl",
                    "Copper,L1,Top",
                    "%LPC*%\nX010000000Y010000000D03*\n%LPD*%\nX010000000Y010000000D03*\n",
                )
            },
        )
        with self._with_native():
            pol_diff = fab_cmp.compare_directories(pol_a, pol_b)
        self.assertEqual(pol_diff["summary"]["changedLayers"], 1)

        # 3) Routed slot G00 move does NOT create a phantom drill hole in view drill summary.
        routed_drl = excellon(
            NON_PLATED,
            "T1\nG00X10.0Y-20.0\nM15\nG01X14.0Y-20.0\nM16\n",
        ).encode()
        with self._with_native():
            view = fab_view.FabricationPackage.from_files({"board.drl": routed_drl}).view()
        self.assertEqual(view["drill"]["holes"], 0)
        self.assertEqual(view["drill"]["slots"], 1)

    def test_empty_package_raises_fabrication_view_error_in_native_mode(self) -> None:
        with self._with_native(), self.assertRaises(fab_view.FabricationViewError):
            fab_view.FabricationPackage.from_files({"readme.txt": b"hello"})


class FabricationApiCacheAndCoalescingTests(unittest.TestCase):
    """Verify disk SVG caching, single-flight coalescing, 304 ETag, and X-Accel-Redirect."""

    def setUp(self) -> None:
        fab_api._cache.clear()
        fab_api._fabrication_cache.clear()
        fab_api._placement_cache.clear()
        self._tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self._tmp.cleanup)
        self.projects_root = Path(self._tmp.name)

    def test_lru_cache_size_exceeds_four(self) -> None:
        self.assertGreater(fab_api._FABRICATION_CACHE_SIZE, 4)

    def test_single_flight_coalesces_16_parallel_layer_requests(self) -> None:
        files = package_files()
        parse_calls = 0
        parse_lock = threading.Lock()
        real_from_files = fab_view.FabricationPackage.from_files

        def slow_from_files(file_map, *, svg_dir=None):
            nonlocal parse_calls
            with parse_lock:
                parse_calls += 1
            time.sleep(0.05)
            return real_from_files(file_map, svg_dir=svg_dir)

        build = {"id": "build-single-flight-1"}
        layer_ids = [
            "f.cu", "b.cu", "f.mask", "f.paste",
            "f.silkscreen", "edge.cuts", "drill", "f.fab",
        ] * 2  # 16 parallel layer requests

        with (
            patch.object(settings, "KICAD_PROJECTS_ROOT", str(self.projects_root)),
            patch.object(fab_api, "get_project_for_role_or_404", lambda *_a: object()),
            patch.object(fab_api.ARCHIVES, "build", lambda *_a: build),
            patch.object(fab_api, "_fabrication_files", lambda _b: files),
            patch.object(fab_view.FabricationPackage, "from_files", staticmethod(slow_from_files)),
        ):
            with concurrent.futures.ThreadPoolExecutor(max_workers=16) as pool:
                futures = [
                    pool.submit(
                        fab_api.get_fabrication_layer,
                        "proj-1",
                        build["id"],
                        layer_id,
                        _User(),
                        _make_request(),
                    )
                    for layer_id in layer_ids
                ]
                responses = [f.result() for f in futures]

        self.assertEqual(parse_calls, 1)
        self.assertEqual(len(responses), 16)
        self.assertTrue(all(r.status_code == 200 for r in responses))

    def test_build_disk_cache_etag_304_and_accel_redirect(self) -> None:
        files = package_files()
        build = {"id": "build-cache-test-42"}
        load_calls = 0

        def load_files(_b):
            nonlocal load_calls
            load_calls += 1
            return files

        with (
            patch.object(settings, "KICAD_PROJECTS_ROOT", str(self.projects_root)),
            patch.object(fab_api, "get_project_for_role_or_404", lambda *_a: object()),
            patch.object(fab_api.ARCHIVES, "build", lambda *_a: build),
            patch.object(fab_api, "_fabrication_files", load_files),
        ):
            # 1) Cold miss populates disk cache and serves FileResponse.
            resp1 = fab_api.get_fabrication_layer(
                "proj-1", build["id"], "f.cu", _User(), _make_request()
            )
            self.assertEqual(resp1.status_code, 200)
            etag = resp1.headers["ETag"]
            self.assertIn(f"-r{fab_view.RENDER_VERSION}", etag)
            self.assertEqual(load_calls, 1)

            # 2) Clear in-memory LRU cache; disk cache serves without re-reading dossier!
            fab_api._fabrication_cache.clear()
            accel_req = _make_request({"X-Prism-Accel-Projects": "1"})
            resp2 = fab_api.get_fabrication_layer(
                "proj-1", build["id"], "f.cu", _User(), accel_req
            )
            self.assertEqual(resp2.status_code, 200)
            self.assertEqual(load_calls, 1)
            self.assertIn("X-Accel-Redirect", resp2.headers)
            self.assertTrue(
                resp2.headers["X-Accel-Redirect"].startswith("/_protected_projects/.kicad-prism/")
            )

            # 3) Matching If-None-Match returns 304 immediately.
            req_304 = _make_request({"If-None-Match": etag})
            resp3 = fab_api.get_fabrication_layer(
                "proj-1", build["id"], "f.cu", _User(), req_304
            )
            self.assertEqual(resp3.status_code, 304)
            self.assertEqual(load_calls, 1)

    def test_pinned_commit_disk_cache_etag_304_and_accel_redirect(self) -> None:
        files = package_files()
        commit = "a" * 40
        git_reads = 0

        class _Config:
            manufacturingOutputs = "Manufacturing-Outputs"
            designOutputs = "Design-Outputs"

        from app.services.file_service import FileItem

        listing = [
            FileItem(name=name, path=name, size=len(data), modified_date="", type="gbr", is_dir=False)
            for name, data in files.items()
        ]

        def read_commit(_project, _commit, path, *, relative_prefix, not_found_detail):
            nonlocal git_reads
            git_reads += 1
            data = files[path]
            return SimpleNamespace(name=path, path=path, size=len(data), content=data)

        with (
            patch.object(settings, "KICAD_PROJECTS_ROOT", str(self.projects_root)),
            patch.object(fab_api, "get_project_for_role_or_404", lambda *_a: object()),
            patch.object(fab_api.project_outputs, "path_config_at", lambda *_a: _Config()),
            patch.object(fab_api.project_outputs, "list_commit_files", lambda *_a: listing),
            patch.object(fab_api.project_outputs, "read_commit_file", read_commit),
        ):
            resp1 = fab_api.get_output_fabrication_layer(
                "proj-1", "f.cu", "manufacturing", "gerbers", commit, _User(), _make_request()
            )
            self.assertEqual(resp1.status_code, 200)
            etag = resp1.headers["ETag"]
            first_reads = git_reads
            self.assertGreater(first_reads, 0)

            # Clear in-memory cache; disk cache still serves pinned commit with X-Accel-Redirect!
            fab_api._cache.clear()
            resp2 = fab_api.get_output_fabrication_layer(
                "proj-1",
                "f.cu",
                "manufacturing",
                "gerbers",
                commit,
                _User(),
                _make_request({"X-Prism-Accel-Projects": "1"}),
            )
            self.assertEqual(resp2.status_code, 200)
            self.assertEqual(git_reads, first_reads)
            self.assertIn("X-Accel-Redirect", resp2.headers)

            # Matching If-None-Match -> 304.
            resp3 = fab_api.get_output_fabrication_layer(
                "proj-1",
                "f.cu",
                "manufacturing",
                "gerbers",
                commit,
                _User(),
                _make_request({"If-None-Match": etag}),
            )
            self.assertEqual(resp3.status_code, 304)
            self.assertEqual(git_reads, first_reads)

            # Uppercase commit SHA maps to the same disk cache bucket without re-reading git.
            resp_upper = fab_api.get_output_fabrication_layer(
                "proj-1",
                "f.cu",
                "manufacturing",
                "gerbers",
                commit.upper(),
                _User(),
                _make_request({"X-Prism-Accel-Projects": "1"}),
            )
            self.assertEqual(resp_upper.status_code, 200)
            self.assertEqual(git_reads, first_reads)

    def test_ready_bucket_is_immutable_serves_view_json_and_404s_missing_layer_without_rebuild(self) -> None:
        from fastapi import HTTPException

        files = package_files()
        build = {"id": "build-immutable-check"}
        load_calls = 0

        def load_files(_b):
            nonlocal load_calls
            load_calls += 1
            return files

        with (
            patch.object(settings, "KICAD_PROJECTS_ROOT", str(self.projects_root)),
            patch.object(fab_api, "get_project_for_role_or_404", lambda *_a: object()),
            patch.object(fab_api.ARCHIVES, "build", lambda *_a: build),
            patch.object(fab_api, "_fabrication_files", load_files),
        ):
            view1 = fab_api.get_fabrication_view("proj-1", build["id"], _User())
            self.assertEqual(load_calls, 1)

            bucket_dir = fab_api._svg_bucket_dir("build", build["id"])
            self.assertTrue((bucket_dir / "view.json").is_file())
            self.assertTrue((bucket_dir / ".ready").is_file())
            svg_stat_before = (bucket_dir / "f.cu.svg").stat()

            # Evict in-memory cache; view must reload from disk view.json with ZERO re-parse or SVG overwrite.
            fab_api._fabrication_cache.clear()
            view2 = fab_api.get_fabrication_view("proj-1", build["id"], _User())
            self.assertEqual(view2, view1)
            self.assertEqual(load_calls, 1)
            svg_stat_after = (bucket_dir / "f.cu.svg").stat()
            self.assertEqual(svg_stat_before.st_ino, svg_stat_after.st_ino)
            self.assertEqual(svg_stat_before.st_mtime_ns, svg_stat_after.st_mtime_ns)

            # Missing layer against ready bucket returns 404 immediately without rebuilding.
            fab_api._fabrication_cache.clear()
            for bad_id in ("nonexistent", ".ready", ".", "..", "a..b", "../x"):
                with self.assertRaises(HTTPException) as caught:
                    fab_api.get_fabrication_layer("proj-1", build["id"], bad_id, _User(), _make_request())
                self.assertEqual(caught.exception.status_code, 404)
            self.assertEqual(load_calls, 1)

    def test_os_replace_failure_without_winner_falls_back_to_memory(self) -> None:
        files = package_files()
        build = {"id": "build-replace-fail"}

        with (
            patch.object(settings, "KICAD_PROJECTS_ROOT", str(self.projects_root)),
            patch.object(fab_api, "get_project_for_role_or_404", lambda *_a: object()),
            patch.object(fab_api.ARCHIVES, "build", lambda *_a: build),
            patch.object(fab_api, "_fabrication_files", lambda _b: files),
            patch.object(fab_api.os, "replace", side_effect=OSError("disk full")),
        ):
            resp = fab_api.get_fabrication_layer("proj-1", build["id"], "f.cu", _User(), _make_request())
            self.assertEqual(resp.status_code, 200)
            self.assertIn(b"<svg", resp.body)

    def test_disk_cache_prunes_oldest_buckets_and_stale_tmp_dirs(self) -> None:
        with patch.object(settings, "KICAD_PROJECTS_ROOT", str(self.projects_root)):
            root = fab_api._svg_cache_root("native")
            root.mkdir(parents=True)
            stale_tmp = root / ".build-dead.tmp-999-1"
            stale_tmp.mkdir()
            old_ts = time.time() - 600.0
            os.utime(stale_tmp, (old_ts, old_ts))

            buckets = []
            for idx in range(4):
                b = root / f"build-{idx:032x}"
                b.mkdir()
                (b / "f.cu.svg").write_text("<svg/>", encoding="utf-8")
                ready = b / ".ready"
                ready.write_bytes(b"ok\n")
                ts = time.time() - (40 - idx * 10)
                os.utime(ready, (ts, ts))
                buckets.append(b)

            with patch.object(fab_api, "_SVG_DISK_CACHE_MAX_BUCKETS", 2):
                fab_api._prune_svg_disk_cache(root, keep=buckets[-1])

        self.assertFalse(stale_tmp.exists())
        self.assertFalse(buckets[0].exists())
        self.assertFalse(buckets[1].exists())
        self.assertTrue(buckets[2].exists())
        self.assertTrue(buckets[3].exists())

    def test_evicted_disk_bucket_with_warm_memory_lru_rebuilds_and_returns_200(self) -> None:
        files = package_files()
        build = {"id": "build-evicted-lru"}
        load_calls = 0

        def load_files(_b):
            nonlocal load_calls
            load_calls += 1
            return files

        with (
            patch.object(settings, "KICAD_PROJECTS_ROOT", str(self.projects_root)),
            patch.object(fab_api, "get_project_for_role_or_404", lambda *_a: object()),
            patch.object(fab_api.ARCHIVES, "build", lambda *_a: build),
            patch.object(fab_api, "_fabrication_files", load_files),
        ):
            resp1 = fab_api.get_fabrication_layer("proj-1", build["id"], "f.cu", _User(), _make_request())
            self.assertEqual(resp1.status_code, 200)
            self.assertIn(build["id"], fab_api._fabrication_cache)
            self.assertEqual(load_calls, 1)

            # Evict the disk bucket while keeping the stale FabricationPackage in _fabrication_cache.
            bucket_dir = fab_api._svg_bucket_dir("build", build["id"])
            shutil.rmtree(bucket_dir)
            self.assertFalse(bucket_dir.exists())

            resp2 = fab_api.get_fabrication_layer("proj-1", build["id"], "f.cu", _User(), _make_request())
            self.assertEqual(resp2.status_code, 200)
            self.assertEqual(load_calls, 2)
            self.assertTrue((bucket_dir / ".ready").is_file())

        # Same scenario for pinned commits in `_cache`.
        commit = "c" * 40
        git_reads = 0

        class _Config:
            manufacturingOutputs = "Manufacturing-Outputs"
            designOutputs = "Design-Outputs"

        from app.services.file_service import FileItem

        listing = [
            FileItem(name=name, path=name, size=len(data), modified_date="", type="gbr", is_dir=False)
            for name, data in files.items()
        ]

        def read_commit(_project, _commit, path, *, relative_prefix, not_found_detail):
            nonlocal git_reads
            git_reads += 1
            data = files[path]
            return SimpleNamespace(name=path, path=path, size=len(data), content=data)

        with (
            patch.object(settings, "KICAD_PROJECTS_ROOT", str(self.projects_root)),
            patch.object(fab_api, "get_project_for_role_or_404", lambda *_a: object()),
            patch.object(fab_api.project_outputs, "path_config_at", lambda *_a: _Config()),
            patch.object(fab_api.project_outputs, "list_commit_files", lambda *_a: listing),
            patch.object(fab_api.project_outputs, "read_commit_file", read_commit),
        ):
            resp1 = fab_api.get_output_fabrication_layer(
                "proj-1", "f.cu", "manufacturing", "gerbers", commit, _User(), _make_request()
            )
            self.assertEqual(resp1.status_code, 200)
            first_reads = git_reads
            self.assertGreater(len(fab_api._cache), 0)

            commit_bucket = fab_api._commit_bucket_dir("proj-1", "manufacturing", "gerbers", commit)
            shutil.rmtree(commit_bucket)
            self.assertFalse(commit_bucket.exists())

            resp2 = fab_api.get_output_fabrication_layer(
                "proj-1", "f.cu", "manufacturing", "gerbers", commit, _User(), _make_request()
            )
            self.assertEqual(resp2.status_code, 200)
            self.assertGreater(git_reads, first_reads)
            self.assertTrue((commit_bucket / ".ready").is_file())

    def test_resource_limit_and_timeout_do_not_fall_back_to_python(self) -> None:
        base = self.projects_root / "cmp_base"
        head = self.projects_root / "cmp_head"
        base.mkdir()
        head.mkdir()
        (base / "board-F_Cu.gtl").write_text(gerber(PAD))
        (head / "board-F_Cu.gtl").write_text(gerber(PAD_MOVED))

        seen_args: list[list[str]] = []

        for exit_code, category, expected_status in (
            (4, "resource-limit", 413),
            (5, "timeout", 504),
            (bundle_cli.KILLED_EXIT_CODE, "", 504),
        ):
            failure = bundle_cli.CliFailure(
                "limit hit",
                exit_code=exit_code,
                retryable=False,
                error={"category": category, "code": "limit-exceeded"} if category else {},
            )

            def fail_run_plain(args, *, _err=failure, **_kwargs):
                seen_args.append(list(args))
                raise _err

            with (
                patch.object(bundle_cli, "locate", return_value="/fake/prism-kicad"),
                patch.object(bundle_cli, "run_plain", side_effect=fail_run_plain),
                patch.object(fab_cmp, "compare_layers", side_effect=AssertionError("must not fall back")),
            ):
                with self.assertRaises(fab_cmp.FabricationLimitError) as caught:
                    fab_cmp.compare_directories(base, head)
                self.assertEqual(caught.exception.status_code, expected_status)

            with (
                patch.object(bundle_cli, "locate", return_value="/fake/prism-kicad"),
                patch.object(bundle_cli, "run_plain", side_effect=fail_run_plain),
                patch.object(fab_view, "layers_from_files", side_effect=AssertionError("must not fall back")),
            ):
                with self.assertRaises(fab_cmp.FabricationLimitError) as caught:
                    fab_view.FabricationPackage.from_files(package_files())
                self.assertEqual(caught.exception.status_code, expected_status)

        self.assertTrue(all("--limit" in argv and "timeout-ms=120000" in argv for argv in seen_args))

    def test_layer_ids_starting_with_underscore_or_dot_are_served_and_traversal_rejected(self) -> None:
        from fastapi import HTTPException

        files = {
            "board-_F_Cu.gtl": gerber(PAD).encode(),
            "board-(Top).gbr": gerber(PAD).encode(),
        }
        build = {"id": "build-leading-punct"}

        with (
            patch.object(settings, "KICAD_PROJECTS_ROOT", str(self.projects_root)),
            patch.object(fab_api, "get_project_for_role_or_404", lambda *_a: object()),
            patch.object(fab_api.ARCHIVES, "build", lambda *_a: build),
            patch.object(fab_api, "_fabrication_files", lambda _b: files),
        ):
            view = fab_api.get_fabrication_view("proj-1", build["id"], _User())
            ids = {layer["id"] for layer in view["layers"]}
            self.assertIn(".f.cu", ids)
            self.assertIn("_top_", ids)

            for layer_id in (".f.cu", "_top_"):
                resp = fab_api.get_fabrication_layer(
                    "proj-1", build["id"], layer_id, _User(), _make_request()
                )
                self.assertEqual(resp.status_code, 200)

            for bad_id in (".", "..", "a..b", "../secret", "sub/layer", "sub\\layer"):
                with self.assertRaises(HTTPException) as caught:
                    fab_api.get_fabrication_layer(
                        "proj-1", build["id"], bad_id, _User(), _make_request()
                    )
                self.assertEqual(caught.exception.status_code, 404)

    def test_python_fallback_no_bounds_package_publishes_view_without_500(self) -> None:
        from fastapi import HTTPException

        files = {"board-F_Cu.gtl": b"not a valid gerber at all\n"}
        build = {"id": "build-no-bounds"}
        load_calls = 0

        def load_files(_b):
            nonlocal load_calls
            load_calls += 1
            return files

        with (
            patch.object(settings, "KICAD_PROJECTS_ROOT", str(self.projects_root)),
            patch.object(bundle_cli, "locate", return_value=None),
            patch.object(fab_api, "get_project_for_role_or_404", lambda *_a: object()),
            patch.object(fab_api.ARCHIVES, "build", lambda *_a: build),
            patch.object(fab_api, "_fabrication_files", load_files),
        ):
            view = fab_api.get_fabrication_view("proj-1", build["id"], _User())
            self.assertEqual(view["renderVersion"], 5)
            self.assertIsNone(view["bounds"])
            self.assertEqual(len(view["layers"]), 1)
            self.assertEqual(load_calls, 1)

            bucket_dir = fab_api._svg_bucket_dir("build", build["id"], engine="python")
            self.assertTrue((bucket_dir / ".ready").is_file())
            self.assertTrue((bucket_dir / "view.json").is_file())

            # Cold reload from disk cache succeeds without re-parsing files.
            fab_api._fabrication_cache.clear()
            reloaded = fab_view.FabricationPackage.from_disk_cache(bucket_dir, engine="python")
            self.assertIsNotNone(reloaded)
            assert reloaded is not None
            self.assertEqual(reloaded.view(), view)
            self.assertIsNone(reloaded._bounds)
            view_again = fab_api.get_fabrication_view("proj-1", build["id"], _User())
            self.assertEqual(view_again, view)
            self.assertEqual(load_calls, 1)

            with self.assertRaises(HTTPException) as caught:
                fab_api.get_fabrication_layer("proj-1", build["id"], "f.cu", _User(), _make_request())
            self.assertEqual(caught.exception.status_code, 404)

    def test_render_version_is_5_and_engine_namespaces_stay_isolated(self) -> None:
        self.assertEqual(fab_view.RENDER_VERSION, 5)
        files = package_files()
        build = {"id": "build-engine-ns"}

        with (
            patch.object(settings, "KICAD_PROJECTS_ROOT", str(self.projects_root)),
            patch.object(fab_api, "get_project_for_role_or_404", lambda *_a: object()),
            patch.object(fab_api.ARCHIVES, "build", lambda *_a: build),
            patch.object(fab_api, "_fabrication_files", lambda _b: files),
        ):
            # Python mode populates r5-python only.
            with patch.object(bundle_cli, "locate", return_value=None):
                resp_py = fab_api.get_fabrication_layer(
                    "proj-1", build["id"], "f.cu", _User(), _make_request()
                )
                self.assertEqual(resp_py.status_code, 200)
                self.assertIn("-r5", resp_py.headers["ETag"])
            py_bucket = fab_api._svg_bucket_dir("build", build["id"], engine="python")
            native_bucket = fab_api._svg_bucket_dir("build", build["id"], engine="native")
            self.assertTrue((py_bucket / ".ready").is_file())
            self.assertFalse(native_bucket.exists())
            self.assertEqual(py_bucket.parent.name, "r5-python")
            self.assertEqual(native_bucket.parent.name, "r5-native")

            # Transient native CLI error falling back to Python must NEVER publish into r5-native
            # and must serve private, no-cache without an immutable ETag (and without partial files).
            fab_api._fabrication_cache.clear()
            transient = bundle_cli.CliFailure("boom", exit_code=1, retryable=True)

            def crash_leaving_partial(args, **_kwargs):
                if "--render-dir" in args:
                    rdir = Path(args[args.index("--render-dir") + 1])
                    (rdir / "stale-partial.svg").write_text("<svg>partial</svg>", encoding="utf-8")
                raise transient

            with (
                patch.object(bundle_cli, "locate", return_value="/fake/prism-kicad"),
                patch.object(bundle_cli, "run_plain", side_effect=crash_leaving_partial),
            ):
                resp_fb = fab_api.get_fabrication_layer(
                    "proj-1", build["id"], "f.cu", _User(), _make_request()
                )
                self.assertEqual(resp_fb.status_code, 200)
                self.assertIn(b"<svg", resp_fb.body)
                self.assertEqual(resp_fb.headers["Cache-Control"], "private, no-cache")
                self.assertNotIn("ETag", resp_fb.headers)
                cached_fb = fab_api._fabrication_cache.get(build["id"])
                self.assertIsNotNone(cached_fb)
                assert cached_fb is not None
                self.assertNotIn("stale-partial", cached_fb._svg_ids)
            self.assertFalse(native_bucket.exists())


if __name__ == "__main__":
    unittest.main()
