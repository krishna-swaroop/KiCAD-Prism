"""Parity, safety, and fallback tests for Rust `prism-kicad placement` integration."""

from __future__ import annotations

import hashlib
from pathlib import Path
import sqlite3
import sys
import tempfile
from types import SimpleNamespace
import unittest
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.core.config import settings  # noqa: E402
from app.services.catalog import dbl_export, placement_payloads  # noqa: E402
from app.services.catalog.dbl_export import CatalogDblExport, _chunk_native_manifest  # noqa: E402
from app.services.catalog.embedded_model_copies import CompressedModelCopies  # noqa: E402
from app.services.catalog.kicad_embedded_files import (  # noqa: E402
    NATIVE_BATCH_TIMEOUT_MS,
    NATIVE_SINGLE_TIMEOUT_MS,
    compress_model,
    embedded_file_form,
    embedded_file_form_len,
    embedded_model_name,
    kicad_mmh3_128,
    native_batch_timeout_ms,
    native_single_timeout_ms,
    run_materialize_batch,
)
from app.services.catalog.placement_payloads import _embed_footprint  # noqa: E402
from app.services.design_bundle import cli as design_bundle_cli  # noqa: E402
from app.services.process_tree import KILLED_EXIT_CODE  # noqa: E402
from tests.test_catalog_kicad_embedded_files import (  # noqa: E402
    FIXTURE_BOARD,
    FOOTPRINT,
    KICAD_MMH3_VECTORS,
    _FILE_RE,
    step_model,
)


SYMBOL = (
    '(kicad_symbol_lib (version 20260306) (generator "prism")\n'
    '  (symbol "R_Test"\n'
    '    (property "Reference" "R" (at 0 0 0)\n'
    "      (effects (font (size 1.27 1.27)))\n"
    "    )\n"
    '    (property "Value" "old" (at 0 0 0)\n'
    "      (effects (font (size 1.27 1.27)))\n"
    "    )\n"
    '    (symbol "R_Test_0_1"\n'
    "      (rectangle (start -1 -2) (end 1 2))\n"
    "    )\n"
    "  )\n"
    ")\n"
)


class _Result:
    def __init__(self, rows: list[dict]) -> None:
        self._rows = rows

    def fetchall(self) -> list[dict]:
        return self._rows

    def fetchone(self) -> dict | None:
        return self._rows[0] if self._rows else None


class _Conn:
    def __init__(self, released_rows: list[dict]) -> None:
        self.released_rows = released_rows

    def execute(self, sql: str, params: tuple = ()) -> _Result:
        if "pg_advisory_xact_lock" in sql:
            return _Result([{}])
        return _Result(self.released_rows)


class _Placement:
    def __init__(self, assets_by_revision: dict[str, list[dict]]) -> None:
        self.assets_by_revision = assets_by_revision

    def placement_assets_batch(self, conn, revision_ids):
        return {rid: ({}, self.assets_by_revision[rid]) for rid in revision_ids}


def _snapshot_tree(root: Path) -> dict[str, bytes]:
    return {
        path.relative_to(root).as_posix(): path.read_bytes()
        for path in sorted(root.rglob("*"))
        if path.is_file() and path.name != "Prism.sqlite"
    }


def _sqlite_dump(db_path: Path) -> dict[str, list[tuple]]:
    conn = sqlite3.connect(db_path)
    try:
        tables = [
            row[0]
            for row in conn.execute("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name").fetchall()
        ]
        return {
            table: conn.execute(f'SELECT * FROM "{table}"').fetchall()
            for table in tables
        }
    finally:
        conn.close()


class NativeSafetyAndFallbackTests(unittest.TestCase):
    """Safety invariants that MUST pass regardless of whether `prism-kicad` is built."""

    def test_never_falls_back_to_python_on_exit_4_5_or_killed(self) -> None:
        for exit_code in (4, 5, KILLED_EXIT_CODE):
            with self.subTest(exit_code=exit_code):
                failure = design_bundle_cli.CliFailure(
                    f"simulated exit {exit_code}",
                    exit_code=exit_code,
                    retryable=exit_code != 4,
                )
                with (
                    patch.object(design_bundle_cli, "locate", return_value="/fake/prism-kicad"),
                    patch.object(design_bundle_cli, "run_plain", side_effect=failure),
                ):
                    with self.assertRaises(design_bundle_cli.CliFailure) as ctx:
                        kicad_mmh3_128(b"x" * 128, _force_native=True)
                    self.assertEqual(ctx.exception.exit_code, exit_code)

                    with self.assertRaises(design_bundle_cli.CliFailure) as ctx2:
                        run_materialize_batch({"symbols": [], "footprints": [], "models": []})
                    self.assertEqual(ctx2.exception.exit_code, exit_code)

    def test_explicit_timeout_limit_is_always_passed(self) -> None:
        recorded_args: list[list[str]] = []

        def fake_run_plain(args, *, timeout_seconds, cancel=None, env=None):
            recorded_args.append(list(args))
            return design_bundle_cli.CliRun(
                argv=("prism-kicad", *args),
                exit_code=0,
                document={"checksum": "0" * 32, "sha256": "0" * 64, "size_bytes": 4},
            )

        with (
            patch.object(design_bundle_cli, "locate", return_value="/fake/prism-kicad"),
            patch.object(design_bundle_cli, "run_plain", side_effect=fake_run_plain),
        ):
            kicad_mmh3_128(b"abcd", _force_native=True)

        self.assertEqual(len(recorded_args), 1)
        args = recorded_args[0]
        self.assertIn("--limit", args)
        limit_idx = args.index("--limit")
        self.assertTrue(args[limit_idx + 1].startswith("timeout-ms="))

    def test_clean_python_fallback_when_cli_binary_is_absent(self) -> None:
        data = bytes((i * 37 + 11) & 0xFF for i in range(128 * 1024))
        with patch.object(design_bundle_cli, "locate", return_value=None):
            checksum = kicad_mmh3_128(data)
            self.assertEqual(checksum, kicad_mmh3_128(data, _force_native=False))
            self.assertIsNone(run_materialize_batch({"symbols": [], "footprints": [], "models": []}))

    def test_embedded_file_form_len_matches_actual_utf8_bytes(self) -> None:
        for size in (0, 1, 3, 57, 58, 250, 4096):
            compressed = bytes((i * 73 + 5) & 0xFF for i in range(size))
            form = embedded_file_form("part-0123456789ab.step", b"raw", compressed, "\t\t", "\t", checksum="A" * 32, _force_native=False)
            self.assertEqual(
                embedded_file_form_len("part-0123456789ab.step", size, "\t\t", "\t"),
                len(form.encode("utf-8")),
                f"size={size}",
            )

    def test_timeout_scaling_and_manifest_chunking(self) -> None:
        self.assertEqual(native_single_timeout_ms(0), NATIVE_SINGLE_TIMEOUT_MS)
        self.assertGreater(native_single_timeout_ms(64 * 1024 * 1024), NATIVE_SINGLE_TIMEOUT_MS)
        self.assertEqual(native_batch_timeout_ms(0, 0), NATIVE_BATCH_TIMEOUT_MS)
        self.assertGreater(
            native_batch_timeout_ms(500, 512 * 1024 * 1024),
            native_batch_timeout_ms(10, 1024 * 1024),
        )

        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            m_a = root / "a.step"
            m_b = root / "b.step"
            m_a.write_bytes(b"A" * 600)
            m_b.write_bytes(b"B" * 600)
            chunks = _chunk_native_manifest(
                symbols=[{"id": "s1"}, {"id": "s2"}],
                footprints=[{"id": "f1"}],
                models=[
                    {"id": "m1", "source_path": str(m_a)},
                    {"id": "m2", "source_path": str(m_b)},
                ],
                max_jobs=2,
                max_model_bytes=1000,
            )
            self.assertEqual(len(chunks), 3)
            self.assertEqual(sum(job_count for _, job_count, _ in chunks), 5)
            self.assertEqual(sum(model_bytes for _, _, model_bytes in chunks), 1200)

    def test_missing_form_output_after_exit_zero_raises_cli_failure(self) -> None:
        fake_run = design_bundle_cli.CliRun(
            argv=("prism-kicad", "placement", "embed-model"),
            exit_code=0,
            document={"checksum": "0" * 32},
        )
        with (
            patch.object(design_bundle_cli, "locate", return_value="/fake/prism-kicad"),
            patch.object(design_bundle_cli, "run_plain", return_value=fake_run),
            self.assertRaises(design_bundle_cli.CliFailure),
        ):
            embedded_file_form("m.step", b"raw", b"cmp", "\t\t", "\t", _force_native=True)


@unittest.skipUnless(design_bundle_cli.locate(), "prism-kicad binary not configured")
class NativeParityTests(unittest.TestCase):
    """End-to-end byte-for-byte parity tests against the compiled `prism-kicad` binary."""

    def test_mmh3_parity_for_every_kicad_vector_and_multimegabyte_buffer(self) -> None:
        for length, expected in KICAD_MMH3_VECTORS:
            data = bytes((i * 37 + 11) & 0xFF for i in range(length))
            with self.subTest(length=length):
                self.assertEqual(kicad_mmh3_128(data, _force_native=True), expected)
                self.assertEqual(kicad_mmh3_128(data, _force_native=False), expected)

        big = (b"ISO-10303-21;CARTESIAN_POINT('',(1.23,4.56,7.89));\n" * 45_000) + b"tail13bytes!!"
        self.assertGreater(len(big), 2 * 1024 * 1024)
        self.assertEqual(
            kicad_mmh3_128(big, _force_native=True),
            kicad_mmh3_128(big, _force_native=False),
        )

    def test_embedded_file_form_parity_small_large_and_fixture_board(self) -> None:
        for raw in (step_model(b"small"), step_model(b"large") * 25):
            compressed = compress_model(raw)
            name = embedded_model_name("R 0402.step", raw)
            py_form = embedded_file_form(name, raw, compressed, "\t\t", "\t", _force_native=False)
            rs_form = embedded_file_form(name, raw, compressed, "\t\t", "\t", _force_native=True)
            self.assertEqual(rs_form, py_form)

        board_text = FIXTURE_BOARD.read_text(encoding="utf-8")
        for _name, encoded_data, checksum in _FILE_RE.findall(board_text):
            import base64
            import re
            import zstandard

            raw = zstandard.ZstdDecompressor().decompress(base64.b64decode(re.sub(r"\s", "", encoded_data)))
            self.assertEqual(kicad_mmh3_128(raw, _force_native=True), checksum)

    def test_embed_footprint_native_matches_python_byte_for_byte(self) -> None:
        placement_payloads.clear_embedded_footprint_cache()
        self.addCleanup(placement_payloads.clear_embedded_footprint_cache)
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            model_bytes = step_model(b"native-parity") * 12
            model_path = root / "R_0402.step"
            model_path.write_bytes(model_bytes)
            fp_path = root / "R_0402.kicad_mod"
            fp_path.write_bytes(FOOTPRINT)

            model_asset = {
                "id": "m1",
                "asset_type": "3dmodel",
                "canonical_path": str(model_path),
                "sha256": hashlib.sha256(model_bytes).hexdigest(),
            }
            fp_asset = {
                "id": "fp1",
                "asset_type": "footprint",
                "canonical_path": str(fp_path),
                "sha256": hashlib.sha256(FOOTPRINT).hexdigest(),
            }
            copies_py = CompressedModelCopies(root / "copies-py")
            copies_rs = CompressedModelCopies(root / "copies-rs")

            with (
                patch.object(settings, "REMOTE_PROVIDER_LIBRARY_PREFIX", "remote"),
                patch.object(settings, "REMOTE_PROVIDER_DESTINATION_DIR", "${KIPRJMOD}/RemoteLibrary"),
            ):
                py_payload, py_embedded = _embed_footprint(
                    fp_asset, FOOTPRINT, [model_asset], copies_py.compress, _force_native=False
                )
                rs_payload, rs_embedded = _embed_footprint(
                    fp_asset, FOOTPRINT, [model_asset], copies_rs.compress, _force_native=True
                )

            self.assertEqual(rs_payload, py_payload)
            self.assertEqual([m["id"] for m in rs_embedded], [m["id"] for m in py_embedded])
            self.assertTrue(copies_rs.path_for(model_asset["sha256"]).is_file())
            self.assertTrue(copies_rs.sidecar_path_for(model_asset["sha256"]).is_file())

    def test_dbl_export_native_matches_python_byte_for_byte(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            store = root / "store"
            store.mkdir()

            step1 = step_model(b"part1")
            step2 = step_model(b"part2")
            sym_path = store / "R_Test.kicad_sym"
            sym_path.write_text(SYMBOL, encoding="utf-8")
            fp_path = store / "R_0402.kicad_mod"
            fp_path.write_bytes(FOOTPRINT)
            m1_path = store / "R_0402.step"
            m1_path.write_bytes(step1)
            m2_path = store / "Bad.step"
            m2_path.write_bytes(b"corrupted")

            sym_asset = {
                "id": "sym-1",
                "asset_type": "symbol",
                "canonical_path": str(sym_path),
                "sha256": hashlib.sha256(SYMBOL.encode()).hexdigest(),
                "target_library": "Prism_Sym",
                "target_name": "R_Test",
            }
            fp_asset = {
                "id": "fp-1",
                "asset_type": "footprint",
                "canonical_path": str(fp_path),
                "sha256": hashlib.sha256(FOOTPRINT).hexdigest(),
                "target_library": "Prism_FP",
                "target_name": "R_0402",
            }
            m1_asset = {
                "id": "m-1",
                "asset_type": "3dmodel",
                "canonical_path": str(m1_path),
                "sha256": hashlib.sha256(step1).hexdigest(),
                "target_library": "Prism_3D",
                "target_name": "R_0402.step",
            }
            m2_asset = {
                "id": "m-2",
                "asset_type": "3dmodel",
                "canonical_path": str(m2_path),
                "sha256": hashlib.sha256(step2).hexdigest(),
                "target_library": "Prism_3D",
                "target_name": "Bad.step",
            }

            components = [
                {
                    "id": f"c-{i}",
                    "revision_id": f"r-{i}",
                    "category": "Resistors",
                    "mpn": f"PG-R-{i:03d}",
                    "value": f"{i}k",
                    "name": f"R{i}",
                    "manufacturer": "Prism",
                    "package_name": "0402",
                    "workflow_stage": "released",
                    "description": f"Resistor {i}",
                    "datasheet_url": "",
                    "extra_fields": {"Tolerance": "1%"},
                    "representations": [{"is_default": True, "symbol": sym_asset, "footprint": fp_asset}],
                    "assets": [sym_asset, fp_asset],
                }
                for i in range(10)
            ]
            assets_by_rev = {f"r-{i}": [sym_asset, fp_asset, m1_asset] for i in range(10)}
            released_rows = [
                {"component_id": "c-0", "revision_id": "r-0", **m1_asset},
                {"component_id": "c-0", "revision_id": "r-old", **m2_asset},
            ]

            exporter = CatalogDblExport(_Placement(assets_by_rev))
            out_native = root / "export-native"
            out_python = root / "export-python"

            summary_native = exporter.export_bundle(
                _Conn(released_rows), SimpleNamespace(export_root=out_native), components, []
            )
            with patch.object(design_bundle_cli, "locate", return_value=None):
                summary_python = exporter.export_bundle(
                    _Conn(released_rows), SimpleNamespace(export_root=out_python), components, []
                )

            self.assertEqual(summary_native["component_count"], summary_python["component_count"])
            self.assertEqual(summary_native["model_count"], summary_python["model_count"])
            self.assertEqual(summary_native["missing_models"], summary_python["missing_models"])
            self.assertEqual(_snapshot_tree(out_native), _snapshot_tree(out_python))
            self.assertEqual(_sqlite_dump(out_native / "Prism.sqlite"), _sqlite_dump(out_python / "Prism.sqlite"))

    def test_native_cli_resource_limit_raises_exit_4(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            big_path = Path(tmp) / "oversized.bin"
            big_path.write_bytes(b"A" * 1024)
            with self.assertRaises(design_bundle_cli.CliFailure) as ctx:
                design_bundle_cli.run_plain(
                    [
                        "placement",
                        "hash-mmh3",
                        "--in",
                        str(big_path),
                        "--limit",
                        "max-member-bytes=64",
                        "--limit",
                        "timeout-ms=5000",
                    ],
                    timeout_seconds=30,
                )
            self.assertEqual(ctx.exception.exit_code, 4)

            req_path = Path(tmp) / "embed_limit_req.json"
            req_path.write_text(
                '{"model_path":"' + str(big_path).replace("\\", "\\\\") + '","max_compressed_bytes":4}',
                encoding="utf-8",
            )
            with self.assertRaises(design_bundle_cli.CliFailure) as ctx2:
                design_bundle_cli.run_plain(
                    [
                        "placement",
                        "embed-model",
                        "--request",
                        str(req_path),
                        "--limit",
                        "timeout-ms=5000",
                    ],
                    timeout_seconds=30,
                )
            self.assertEqual(ctx2.exception.exit_code, 4)

    def test_dbl_native_handles_duplicate_relpath_different_canonical_paths_and_collisions(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            store = root / "store"
            (store / "rev1").mkdir(parents=True)
            (store / "rev2").mkdir(parents=True)

            step = step_model(b"shared-content")
            step_sha = hashlib.sha256(step).hexdigest()
            sym_path = store / "R_Test.kicad_sym"
            sym_path.write_text(SYMBOL, encoding="utf-8")
            fp_path = store / "R_0402.kicad_mod"
            fp_path.write_bytes(FOOTPRINT)

            # Same relpath, same sha256, different canonical paths: first missing, second intact.
            missing_copy = store / "rev1" / "R_0402.step"
            intact_copy = store / "rev2" / "R_0402.step"
            intact_copy.write_bytes(step)

            sym_asset = {
                "id": "sym-1",
                "asset_type": "symbol",
                "canonical_path": str(sym_path),
                "sha256": hashlib.sha256(SYMBOL.encode()).hexdigest(),
                "target_library": "Prism_Sym",
                "target_name": "R_Test",
            }
            fp_asset = {
                "id": "fp-1",
                "asset_type": "footprint",
                "canonical_path": str(fp_path),
                "sha256": hashlib.sha256(FOOTPRINT).hexdigest(),
                "target_library": "Prism_FP",
                "target_name": "R_0402",
            }
            model_missing = {
                "id": "m-missing",
                "asset_type": "3dmodel",
                "canonical_path": str(missing_copy),
                "sha256": step_sha,
                "target_library": "Prism_3D",
                "target_name": "R_0402.step",
            }
            model_intact = {
                "id": "m-intact",
                "asset_type": "3dmodel",
                "canonical_path": str(intact_copy),
                "sha256": step_sha,
                "target_library": "Prism_3D",
                "target_name": "R_0402.step",
            }
            component = {
                "id": "c-1",
                "revision_id": "r-1",
                "category": "Resistors",
                "mpn": "PG-R-1",
                "value": "10k",
                "name": "R1",
                "manufacturer": "Prism",
                "package_name": "0402",
                "workflow_stage": "released",
                "description": "Resistor",
                "datasheet_url": "",
                "extra_fields": {},
                "representations": [{"is_default": True, "symbol": sym_asset, "footprint": fp_asset}],
                "assets": [sym_asset, fp_asset],
            }
            exporter = CatalogDblExport(_Placement({"r-1": [sym_asset, fp_asset, model_missing]}))
            released = [
                {"component_id": "c-1", "revision_id": "r-1", **model_missing},
                {"component_id": "c-1", "revision_id": "r-2", **model_intact},
            ]

            out_native = root / "out-native"
            out_python = root / "out-python"
            res_native = exporter.export_bundle(
                _Conn(released), SimpleNamespace(export_root=out_native), [component], []
            )
            with patch.object(design_bundle_cli, "locate", return_value=None):
                res_python = exporter.export_bundle(
                    _Conn(released), SimpleNamespace(export_root=out_python), [component], []
                )
            self.assertEqual(res_native["model_count"], 1)
            self.assertEqual(res_native["model_count"], res_python["model_count"])
            self.assertEqual(res_native["missing_models"], res_python["missing_models"])
            self.assertEqual(_snapshot_tree(out_native), _snapshot_tree(out_python))

            # Conflicting sha256 sharing the same 16-char hash prefix + filename must raise ValueError.
            conflict_path = store / "rev1" / "R_0402.step"
            conflict_path.write_bytes(b"different-content")
            fake_colliding_sha = step_sha[:16] + ("f" * 48)
            model_conflict = {
                "id": "m-conflict",
                "asset_type": "3dmodel",
                "canonical_path": str(conflict_path),
                "sha256": fake_colliding_sha,
                "target_library": "Prism_3D",
                "target_name": "R_0402.step",
            }
            exporter2 = CatalogDblExport(_Placement({"r-1": [sym_asset, fp_asset, model_intact]}))
            with self.assertRaisesRegex(ValueError, "3D model path collision"):
                exporter2.export_bundle(
                    _Conn([{"component_id": "c-1", "revision_id": "r-2", **model_conflict}]),
                    SimpleNamespace(export_root=root / "out-collision"),
                    [component],
                    [],
                )

    def test_dbl_native_chunked_export_matches_python_and_scales_timeouts(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            store = root / "store"
            store.mkdir()

            sym_path = store / "R_Test.kicad_sym"
            sym_path.write_text(SYMBOL, encoding="utf-8")
            fp_path = store / "R_0402.kicad_mod"
            fp_path.write_text(
                '(footprint "R_0402"\n  (model "")\n  (model "R_0402.step")\n)\n',
                encoding="utf-8",
            )
            step = step_model(b"chunked")
            m_path = store / "R_0402.step"
            m_path.write_bytes(step)

            sym_asset = {
                "id": "sym-1",
                "asset_type": "symbol",
                "canonical_path": str(sym_path),
                "sha256": hashlib.sha256(SYMBOL.encode()).hexdigest(),
                "target_library": "Prism_Sym",
                "target_name": "R_Test",
            }
            fp_asset = {
                "id": "fp-1",
                "asset_type": "footprint",
                "canonical_path": str(fp_path),
                "sha256": hashlib.sha256(fp_path.read_bytes()).hexdigest(),
                "target_library": "Prism_FP",
                "target_name": "R_0402",
            }
            m_asset = {
                "id": "m-1",
                "asset_type": "3dmodel",
                "canonical_path": str(m_path),
                "sha256": hashlib.sha256(step).hexdigest(),
                "target_library": "Prism_3D",
                "target_name": "R_0402.step",
            }
            components = [
                {
                    "id": f"c-{i}",
                    "revision_id": f"r-{i}",
                    "category": "Resistors",
                    "mpn": f"PG-R-{i}",
                    "value": f"{i}k",
                    "name": f"R{i}",
                    "manufacturer": "Prism",
                    "package_name": "0402",
                    "workflow_stage": "released",
                    "description": "",
                    "datasheet_url": "",
                    "extra_fields": {},
                    "representations": [{"is_default": True, "symbol": sym_asset, "footprint": fp_asset}],
                    "assets": [sym_asset, fp_asset],
                }
                for i in range(5)
            ]
            assets_by_rev = {f"r-{i}": [sym_asset, fp_asset, m_asset] for i in range(5)}
            exporter = CatalogDblExport(_Placement(assets_by_rev))

            out_chunked = root / "out-chunked"
            out_python = root / "out-python"
            chunk_calls: list[int] = []
            real_batch = dbl_export.run_materialize_batch

            def spy_batch(manifest, *, timeout_ms=NATIVE_BATCH_TIMEOUT_MS, threads=None):
                chunk_calls.append(timeout_ms)
                return real_batch(manifest, timeout_ms=timeout_ms, threads=threads)

            with (
                patch.object(dbl_export, "DBL_NATIVE_CHUNK_MAX_JOBS", 2),
                patch.object(dbl_export, "run_materialize_batch", side_effect=spy_batch),
            ):
                exporter.export_bundle(_Conn([]), SimpleNamespace(export_root=out_chunked), components, [])

            with patch.object(design_bundle_cli, "locate", return_value=None):
                exporter.export_bundle(_Conn([]), SimpleNamespace(export_root=out_python), components, [])

            # 5 symbols + 1 footprint + 1 model = 7 jobs -> 4 chunks at max_jobs=2.
            self.assertEqual(len(chunk_calls), 4)
            self.assertTrue(all(t >= NATIVE_BATCH_TIMEOUT_MS for t in chunk_calls))
            self.assertEqual(_snapshot_tree(out_chunked), _snapshot_tree(out_python))
            # Verify empty (model "") remained untouched in both native & python!
            fp_out = (out_chunked / "PcbLib/Prism_FP.pretty/R_0402.kicad_mod").read_text(encoding="utf-8")
            self.assertIn('(model "")', fp_out)
            self.assertIn("3DModels/", fp_out)


if __name__ == "__main__":
    unittest.main()
