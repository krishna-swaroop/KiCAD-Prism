"""The bounded on-disk file cache and the placement payloads kept in it."""

from __future__ import annotations

import os
import sys
import tempfile
import time
import unittest
from pathlib import Path
from unittest import mock

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.api import remote_provider as rp  # noqa: E402
from app.core.config import settings  # noqa: E402
from app.services.catalog import placement_cache  # noqa: E402
from app.services.disk_file_cache import DiskFileCache  # noqa: E402


class _Rooted(unittest.TestCase):
    def setUp(self) -> None:
        self.tmp = Path(self.enterContext(tempfile.TemporaryDirectory())).resolve()
        self.enterContext(mock.patch.object(settings, "KICAD_PROJECTS_ROOT", str(self.tmp)))


class DiskFileCacheTests(_Rooted):
    def test_an_entry_is_published_whole_and_read_back_with_its_metadata(self) -> None:
        cache = DiskFileCache("things", max_entries=4, max_bytes=1024)
        self.assertIsNone(cache.get("k"))
        put = cache.put("k", b"payload", {"name": "a"})
        entry = cache.get("k")
        assert entry is not None
        self.assertEqual(entry.path, put.path)
        self.assertEqual(entry.path.read_bytes(), b"payload")
        self.assertEqual(entry.meta, {"name": "a"})
        self.assertEqual(entry.path.parent, self.tmp / ".kicad-prism" / "things")
        self.assertEqual([p.name for p in entry.path.parent.iterdir() if p.name.startswith(".")], [])

    def test_a_key_names_its_parts_apart(self) -> None:
        self.assertNotEqual(DiskFileCache.key_for("a", "bc"), DiskFileCache.key_for("ab", "c"))
        self.assertEqual(DiskFileCache.key_for("a", 1), DiskFileCache.key_for("a", 1))

    def test_the_least_recently_used_entries_go_first_past_the_entry_bound(self) -> None:
        cache = DiskFileCache("things", max_entries=2, max_bytes=1 << 20)
        old = cache.put("a", b"1").path
        os.utime(old, (time.time() - 100, time.time() - 100))
        middle = cache.put("b", b"2").path
        os.utime(middle, (time.time() - 50, time.time() - 50))
        self.assertIsNotNone(cache.get("a"))  # a hit makes it the most recent
        cache.put("c", b"3")
        self.assertIsNotNone(cache.get("a"))
        self.assertIsNone(cache.get("b"))
        self.assertIsNotNone(cache.get("c"))
        self.assertFalse(middle.with_name(middle.name + ".meta").exists())

    def test_the_byte_bound_evicts_but_keeps_the_entry_just_published(self) -> None:
        cache = DiskFileCache("things", max_entries=100, max_bytes=250)
        for index, key in enumerate("abc"):
            path = cache.put(key, b"x" * 100).path
            os.utime(path, (time.time() - 30 + index, time.time() - 30 + index))
        newest = cache.put("d", b"x" * 100)
        survivors = [key for key in "abcd" if cache.get(key) is not None]
        self.assertIn("d", survivors)
        self.assertLess(len(survivors), 4)
        self.assertTrue(newest.path.is_file())
        total = sum(p.stat().st_size for p in newest.path.parent.iterdir() if not p.name.endswith(".meta"))
        self.assertLessEqual(total, 250)

    def test_a_stale_staging_file_is_removed(self) -> None:
        cache = DiskFileCache("things", max_entries=2, max_bytes=1024)
        cache.put("a", b"1")
        stale = cache.root / ".dead.part"
        stale.write_bytes(b"half")
        os.utime(stale, (time.time() - 3600, time.time() - 3600))
        fresh = cache.root / ".live.part"
        fresh.write_bytes(b"half")
        cache.put("b", b"2")
        self.assertFalse(stale.exists())
        self.assertTrue(fresh.exists())


def _symbol_inputs(directory: Path):
    symbol = directory / "R.kicad_sym"
    symbol.write_text('(kicad_symbol_lib (symbol "R"))', encoding="utf-8")
    footprint = directory / "R.kicad_mod"
    footprint.write_text('(footprint "R")', encoding="utf-8")
    model = directory / "R.step"
    model.write_bytes(b"STEP")
    base = {"canonical_path": "", "target_library": "Lib", "required": 1}
    assets = [
        {**base, "id": "s", "asset_type": "symbol", "sha256": "s" * 64, "target_name": "R",
         "canonical_path": str(symbol)},
        {**base, "id": "f", "asset_type": "footprint", "sha256": "f" * 64, "target_name": "R",
         "canonical_path": str(footprint)},
        {**base, "id": "m", "asset_type": "3dmodel", "sha256": "m" * 64, "target_name": "R",
         "canonical_path": str(model)},
    ]
    return assets


class PlacementCacheTests(_Rooted):
    def setUp(self) -> None:
        super().setUp()
        self.assets = _symbol_inputs(self.tmp)
        self.calls: list[str] = []

    def materialize(self, asset, assets, component, **kwargs):
        self.calls.append(str(asset["id"]))
        payload = f"{asset['id']}:{component and component.get('revision_id')}:{kwargs['embed_models']}".encode()
        return {
            **asset,
            "payload": payload,
            "content_type": "text/plain",
            "size_bytes": len(payload),
            "sha256": "p" * 64,
            "name": Path(asset["canonical_path"]).name,
            "embedded_model_ids": ["m"] if asset["asset_type"] == "footprint" else [],
        }

    def run_asset(self, index: int, component=None, embed=True):
        return placement_cache.materialize_placement_asset(
            self.assets[index], self.assets, component, embed_models=embed, compress=None,
            materialize=self.materialize,
        )

    def test_a_manifest_then_a_download_rewrite_a_file_once(self) -> None:
        component = {"id": "c", "revision_id": "r1"}
        built = self.run_asset(0, component)  # the manifest
        downloaded = self.run_asset(0, component)  # the download
        self.assertEqual(self.calls, ["s"])
        self.assertEqual(downloaded["sha256"], built["sha256"])
        path = Path(downloaded["payload_path"])
        self.assertEqual(path.parent, self.tmp / ".kicad-prism" / "placement-bundles")
        self.assertEqual(downloaded["payload"], b"s:r1:True")  # read from the file, lazily
        self.assertEqual(path.read_bytes(), b"s:r1:True")

    def test_the_footprint_keeps_the_models_it_embedded(self) -> None:
        self.run_asset(1)
        self.assertEqual(self.run_asset(1)["embedded_model_ids"], ["m"])
        self.assertEqual(self.calls, ["f"])

    def test_what_decides_the_bytes_decides_the_entry(self) -> None:
        self.run_asset(0, {"id": "c", "revision_id": "r1"})
        self.run_asset(0, {"id": "c", "revision_id": "r2"})  # another revision's stamp
        self.run_asset(1, embed=True)
        self.run_asset(1, embed=False)  # models left external
        self.assertEqual(self.calls, ["s", "s", "f", "f"])
        self.assets[2]["sha256"] = "n" * 64  # another model version
        self.run_asset(1, embed=True)
        self.assertEqual(self.calls[-1], "f")
        self.assertEqual(len(self.calls), 5)

    def test_a_missing_library_file_is_not_served_from_the_cache(self) -> None:
        self.run_asset(0)
        Path(self.assets[0]["canonical_path"]).unlink()
        result = self.run_asset(0)
        self.assertEqual(self.calls, ["s", "s"])
        self.assertNotIn("payload_path", result)

    def test_a_footprint_whose_model_file_is_gone_is_rewritten_each_time(self) -> None:
        self.run_asset(1)
        Path(self.assets[2]["canonical_path"]).unlink()
        self.run_asset(1)
        self.run_asset(1)
        self.assertEqual(self.calls, ["f", "f", "f"])

    def test_an_unwritable_cache_serves_the_built_asset_and_logs_once(self) -> None:
        placement_cache._cache._unwritable_logged = False
        with mock.patch.object(DiskFileCache, "put", side_effect=OSError(28, "No space left on device")), \
                self.assertLogs("app.services.disk_file_cache", "WARNING") as logged:
            first = self.run_asset(0, {"id": "c", "revision_id": "r1"})
            second = self.run_asset(0, {"id": "c", "revision_id": "r1"})
        self.assertEqual(self.calls, ["s", "s"])
        self.assertEqual(first["payload"], b"s:r1:True")
        self.assertNotIn("payload_path", second)
        self.assertEqual(len(logged.records), 1)

    def test_models_are_never_cached(self) -> None:
        self.run_asset(2)
        self.run_asset(2)
        self.assertEqual(self.calls, ["m", "m"])

    def test_a_patched_compressor_bypasses_the_cache(self) -> None:
        self.run_asset(1)
        with mock.patch.object(placement_cache.payloads, "compress_model", lambda data: data):
            self.run_asset(1)
        self.assertEqual(self.calls, ["f", "f"])


class DownloadServesTheCacheFileTests(_Rooted):
    def test_a_cached_download_is_handed_to_nginx_and_never_read_here(self) -> None:
        import asyncio
        from types import SimpleNamespace

        from starlette.datastructures import Headers

        stored = DiskFileCache("placement-bundles", max_entries=4, max_bytes=1 << 20).put("k", b"body")
        asset = placement_cache.CachedAsset(
            {"name": "R.kicad_sym", "size_bytes": 4, "sha256": "abc", "content_type": "text/plain",
             "payload_path": str(stored.path)}
        )
        request = SimpleNamespace(headers=Headers({"x-prism-accel-projects": "1"}))
        with mock.patch.object(rp.catalog_service, "validate_asset_signature", return_value=True), \
                mock.patch.object(rp.catalog_service, "get_asset_by_id", return_value=asset):
            response = asyncio.run(
                rp.download_asset("a1", rev="r", representation="", exp=9999999999, sig="ok", request=request)
            )
        self.assertEqual(response.headers["x-accel-redirect"], "/_protected_projects/.kicad-prism/placement-bundles/k.bin")
        self.assertEqual(response.headers["etag"], '"abc"')
        self.assertNotIn("payload", asset)


if __name__ == "__main__":
    unittest.main()
