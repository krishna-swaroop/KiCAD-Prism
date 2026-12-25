"""Deterministic tests for batched catalog preview rendering via kicad-cli."""

from __future__ import annotations

import itertools
from pathlib import Path
import re
import tempfile
from types import SimpleNamespace
import unittest
from unittest.mock import patch
import uuid

from app.api import catalog_admin
from app.core.security import AuthenticatedUser
from app.services import catalog_worker_tasks
from app.services.catalog.asset_imports import CatalogAssetImports
from app.services.catalog.preview_pipeline import _render_key
from app.services.catalog.preview_renderer import (
    KICAD_CLI_UNAVAILABLE_ERROR,
    PREVIEW_STATUS_FAILED,
    PREVIEW_STATUS_READY,
    CatalogPreviewRenderer,
)
from app.services.component_catalog_service_postgres import ComponentCatalogPostgresService
from app.services.kicad_tools import ToolResult
from support.postgres import CATALOG_URL, requires_scratch_postgres


_BAD_MARKER = "CORRUPT_ASSET"
_UNIT_RE = re.compile(r'"([^"]+?)_(\d+)_\d+"')
_TOP_SYMBOL_RE = re.compile(r'\(symbol\s+"([^"]+)"')
_FILENAME_UNSAFE_RE = re.compile(r'[\\/:*?"<>|]')


def _symbol_payload(
    name: str,
    *,
    units: int = 1,
    version: str = "20241209",
    extra_blocks: str = "",
    extends: str | None = None,
    body_note: str = "",
    demorgan: bool = False,
) -> bytes:
    ext = f' (extends "{extends}")' if extends else ""
    unit_blocks = []
    if not extends:
        for unit in range(1, units + 1):
            unit_blocks.append(f'(symbol "{name}_{unit}_1" (polyline))')
            if demorgan:
                unit_blocks.append(f'(symbol "{name}_{unit}_2" (polyline))')
    note = f' (property "Value" "{body_note}")' if body_note else ""
    body = f'(symbol "{name}"{ext}{note} {" ".join(unit_blocks)})'
    if extra_blocks:
        body = f"{extra_blocks}\n  {body}"
    return f'(kicad_symbol_lib (version {version}) (generator "test")\n  {body}\n)\n'.encode(
        "utf-8"
    )


def _footprint_payload(name: str, *, note: str = "") -> bytes:
    extra = f' (attr {note})' if note else ""
    return f'(footprint "{name}" (version 20240108) (generator "test"){extra})\n'.encode("utf-8")


class FakeBatchKicadRunner:
    """In-memory kicad-cli stand-in that understands single and batch exports."""

    def __init__(self, *, omit_stems: set[str] | None = None, fail_error: str | None = None) -> None:
        self.calls: list[list[str]] = []
        self.omit_stems = omit_stems or set()
        self.fail_error = fail_error
        self.merged_versions: list[str] = []

    def __call__(self, args: list[str]) -> tuple[bool, str]:
        self.calls.append(list(args))
        if self.fail_error is not None:
            return False, self.fail_error
        out_dir = Path(args[args.index("--output") + 1])
        out_dir.mkdir(parents=True, exist_ok=True)
        if args[0] == "fp":
            lib_dir = Path(args[-1])
            if "--footprint" in args:
                stem = args[args.index("--footprint") + 1]
                mod_files = [lib_dir / f"{stem}.kicad_mod"]
            else:
                mod_files = sorted(lib_dir.glob("*.kicad_mod"))
            contents = [(path.stem, path.read_text(encoding="utf-8")) for path in mod_files]
            if any(_BAD_MARKER in text or text.count("(") != text.count(")") for _, text in contents):
                return False, "Unable to load library"
            for stem, text in contents:
                if stem in self.omit_stems:
                    continue
                (out_dir / f"{stem}.svg").write_bytes(
                    f'<svg data-fp="{stem}">{text.strip()}</svg>'.encode("utf-8")
                )
            return True, ""

        lib_path = Path(args[3])
        text = lib_path.read_text(encoding="utf-8")
        if (
            _BAD_MARKER in text
            or "(extends \"MISSING_" in text
            or text.count("(") != text.count(")")
        ):
            return False, "Unable to load library"
        ver_match = re.search(r"\(version\s+(\d+)\)", text)
        if ver_match:
            self.merged_versions.append(ver_match.group(1))
        if "--symbol" in args:
            targets = [args[args.index("--symbol") + 1]]
        else:
            all_names = _TOP_SYMBOL_RE.findall(text)
            names_set = set(all_names)
            targets = [
                name
                for name in dict.fromkeys(all_names)
                if not (re.search(r"_\d+_\d+$", name) and re.sub(r"_\d+_\d+$", "", name) in names_set)
            ]
        # Map extends parents so derived symbols emit the same units as their parent.
        extends_map = dict(re.findall(r'\(symbol\s+"([^"]+)"[^()]*\(extends\s+"([^"]+)"\)', text))
        unit_pairs = _UNIT_RE.findall(text)
        unit_map: dict[str, set[tuple[int, int]]] = {}
        for base, unit_str in unit_pairs:
            style = 2 if f'"{base}_{unit_str}_2"' in text else 1
            unit_map.setdefault(base, set()).add((int(unit_str), style))
        for target in targets:
            safe_stem = _FILENAME_UNSAFE_RE.sub(" ", target)
            if safe_stem in self.omit_stems or target in self.omit_stems:
                continue
            resolved = extends_map.get(target, target)
            units = sorted({unit for unit, _ in unit_map.get(resolved, {(1, 1)})})
            has_demorgan = any(style == 2 for _, style in unit_map.get(resolved, set()))
            for unit in units:
                (out_dir / f"{safe_stem}_unit{unit}.svg").write_bytes(
                    f'<svg data-sym="{target}" data-unit="{unit}"/>'.encode("utf-8")
                )
                if has_demorgan:
                    (out_dir / f"{safe_stem}_unit{unit}_demorgan.svg").write_bytes(
                        f'<svg data-sym="{target}" data-unit="{unit}" data-demorgan="1"/>'.encode(
                            "utf-8"
                        )
                    )
        return True, ""


class BatchFootprintRendererTests(unittest.TestCase):
    def setUp(self) -> None:
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.root = Path(self.tmp.name)

    def _make_fp(self, filename: str, target_name: str, *, content: bytes | None = None) -> dict[str, str]:
        path = self.root / filename
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(content if content is not None else _footprint_payload(target_name))
        return {"canonical_path": str(path), "target_name": target_name}

    def test_empty_footprint_batch_issues_zero_calls(self) -> None:
        runner = FakeBatchKicadRunner()
        self.assertEqual(CatalogPreviewRenderer.generate_footprint_previews([], runner), [])
        self.assertEqual(runner.calls, [])

    def test_batches_footprints_once_and_matches_single_item_output(self) -> None:
        assets = [self._make_fp(f"fp_{i}/R_{i}.kicad_mod", f"R_{i}") for i in range(5)]
        single_runner = FakeBatchKicadRunner()
        expected = [
            CatalogPreviewRenderer.generate_footprint_preview(asset, single_runner)
            for asset in assets
        ]
        self.assertEqual(len(single_runner.calls), 5)

        batch_runner = FakeBatchKicadRunner()
        actual = CatalogPreviewRenderer.generate_footprint_previews(assets, batch_runner)
        self.assertEqual(len(batch_runner.calls), 1)
        self.assertNotIn("--footprint", batch_runner.calls[0])
        self.assertEqual(actual, expected)

    def test_respects_batch_size_and_separates_duplicate_stems(self) -> None:
        assets = [
            self._make_fp("a/R_0402.kicad_mod", "R_0402", content=_footprint_payload("R_0402", note="smd")),
            self._make_fp("b/R_0402.kicad_mod", "R_0402", content=_footprint_payload("R_0402", note="tht")),
            self._make_fp("c/r_0402.kicad_mod", "r_0402", content=_footprint_payload("r_0402", note="case")),
            self._make_fp("d/C_0603.kicad_mod", "C_0603"),
            self._make_fp("e/L_0805.kicad_mod", "L_0805"),
        ]
        single_runner = FakeBatchKicadRunner()
        expected = [
            CatalogPreviewRenderer.generate_footprint_preview(asset, single_runner)
            for asset in assets
        ]
        batch_runner = FakeBatchKicadRunner()
        actual = CatalogPreviewRenderer.generate_footprint_previews(
            assets, batch_runner, batch_size=2
        )
        # Sub-batches: [R_0402(a), C_0603], [R_0402(b), L_0805], [r_0402(c)] -> 3 calls.
        self.assertEqual(len(batch_runner.calls), 3)
        self.assertEqual(actual, expected)

    def test_corrupt_footprint_isolates_failure_and_renders_valid_siblings(self) -> None:
        assets = [self._make_fp(f"g/R_{i}.kicad_mod", f"R_{i}") for i in range(12)]
        assets.insert(
            5,
            self._make_fp(
                "bad/BAD_FP.kicad_mod",
                "BAD_FP",
                content=f"(footprint \"BAD_FP\" {_BAD_MARKER} ((((".encode("utf-8"),
            ),
        )
        runner = FakeBatchKicadRunner()
        results = CatalogPreviewRenderer.generate_footprint_previews(assets, runner)
        self.assertEqual(len(results), 13)
        for index, (status, payload) in enumerate(results):
            if index == 5:
                self.assertEqual(status, PREVIEW_STATUS_FAILED)
                self.assertIsInstance(payload, str)
            else:
                self.assertEqual(status, PREVIEW_STATUS_READY)
                self.assertIsInstance(payload, bytes)
        self.assertLess(len(runner.calls), len(assets))

    def test_omitted_and_missing_footprints_fall_back_cleanly(self) -> None:
        assets = [
            self._make_fp("a/FP_A.kicad_mod", "FP_A"),
            self._make_fp("b/FP_OMIT.kicad_mod", "FP_OMIT"),
            {"canonical_path": str(self.root / "missing.kicad_mod"), "target_name": "FP_MISSING"},
            self._make_fp("c/FP_C.kicad_mod", "FP_C"),
        ]
        # Omit FP_OMIT only on the batch call (no --footprint); allow single-item fallback to succeed.
        calls: list[list[str]] = []

        def flaky(args: list[str]) -> tuple[bool, str]:
            calls.append(list(args))
            base = FakeBatchKicadRunner(omit_stems=set() if "--footprint" in args else {"FP_OMIT"})
            return base(args)

        results = CatalogPreviewRenderer.generate_footprint_previews(assets, flaky)
        self.assertEqual([s for s, _ in results], [
            PREVIEW_STATUS_READY,
            PREVIEW_STATUS_READY,
            PREVIEW_STATUS_FAILED,
            PREVIEW_STATUS_READY,
        ])
        self.assertEqual(len(calls), 2)
        self.assertIn("--footprint", calls[1])

    def test_unavailable_kicad_cli_short_circuits_without_bisecting(self) -> None:
        assets = [self._make_fp(f"u/R_{i}.kicad_mod", f"R_{i}") for i in range(5)]
        runner = FakeBatchKicadRunner(fail_error=KICAD_CLI_UNAVAILABLE_ERROR)
        results = CatalogPreviewRenderer.generate_footprint_previews(assets, runner)
        self.assertEqual(len(runner.calls), 1)
        self.assertEqual(
            results, [(PREVIEW_STATUS_FAILED, KICAD_CLI_UNAVAILABLE_ERROR)] * len(assets)
        )


    def test_footprint_unavailable_short_circuits_across_subbatches(self) -> None:
        assets = [
            self._make_fp(f"u/R_{i}.kicad_mod", f"R_{i}")
            for i in range(5)
        ]
        runner = FakeBatchKicadRunner(fail_error=KICAD_CLI_UNAVAILABLE_ERROR)
        results = CatalogPreviewRenderer.generate_footprint_previews(
            assets, runner, batch_size=2
        )
        self.assertEqual(len(runner.calls), 1)
        self.assertEqual(
            results, [(PREVIEW_STATUS_FAILED, KICAD_CLI_UNAVAILABLE_ERROR)] * len(assets)
        )


class BatchSymbolRendererTests(unittest.TestCase):
    def setUp(self) -> None:
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.root = Path(self.tmp.name)

    def _make_sym(self, filename: str, target_name: str, payload: bytes) -> dict[str, str]:
        path = self.root / filename
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(payload)
        return {"canonical_path": str(path), "target_name": target_name}

    def test_empty_symbol_batch_issues_zero_calls(self) -> None:
        runner = FakeBatchKicadRunner()
        self.assertEqual(CatalogPreviewRenderer.generate_symbol_preview_units_batch([], runner), [])
        self.assertEqual(runner.calls, [])

    def test_batches_symbols_multi_unit_demorgan_prefixes_and_partitions_versions(self) -> None:
        assets = [
            self._make_sym("r.kicad_sym", "R", _symbol_payload("R", version="20211014")),
            self._make_sym("r_u1.kicad_sym", "R_unit1", _symbol_payload("R_unit1", version="20211014")),
            self._make_sym("a.kicad_sym", "A", _symbol_payload("A", version="20231120", units=2, demorgan=True)),
            self._make_sym("a_u2.kicad_sym", "A_unit2", _symbol_payload("A_unit2", version="20231120", units=2)),
            self._make_sym("plus.kicad_sym", "MAX9715xTE+", _symbol_payload("MAX9715xTE+", version="20251024")),
        ]
        single_runner = FakeBatchKicadRunner()
        expected = [
            CatalogPreviewRenderer.generate_symbol_preview_units(asset, single_runner)
            for asset in assets
        ]
        self.assertEqual(len(single_runner.calls), 5)
        # 2-unit A_unit2 must map to units (1, 2), not collapse both to unit 2.
        self.assertEqual([unit for unit, _ in expected[3][1]], [1, 2])

        batch_runner = FakeBatchKicadRunner()
        actual = CatalogPreviewRenderer.generate_symbol_preview_units_batch(assets, batch_runner)
        # Three distinct format versions -> three sub-batches, each keeping its exact version.
        self.assertEqual(len(batch_runner.calls), 3)
        self.assertEqual(sorted(batch_runner.merged_versions), ["20211014", "20231120", "20251024"])
        self.assertEqual(actual, expected)

    def test_helper_parent_disk_overwrite_bare_name_and_prefix_protection(self) -> None:
        # 1. Helper parent "A/B" shares folded sanitized stem "a b" with target "A B".
        helper_slash = '(symbol "A/B" (symbol "A/B_1_1"))'
        # 2. Helper parent "FOO_unit1" emits "FOO_unit1_unit1.svg" and "FOO_unit1.svg" risk
        #    stealing or injecting into target "FOO" (2 units).
        helper_prefix = '(symbol "FOO_unit1" (symbol "FOO_unit1_1_1"))'
        # 3. Helper parent "BAR" emits "BAR_unit1.svg"; target "BAR_unit1" has 1 unit.
        helper_bar = '(symbol "BAR" (symbol "BAR_1_1"))'
        assets = [
            self._make_sym(
                "child_slash.kicad_sym",
                "CHILD_SLASH",
                _symbol_payload("CHILD_SLASH", extends="A/B", extra_blocks=helper_slash),
            ),
            self._make_sym("target_space.kicad_sym", "A B", _symbol_payload("A B")),
            self._make_sym(
                "child_prefix.kicad_sym",
                "CHILD_PREFIX",
                _symbol_payload("CHILD_PREFIX", extends="FOO_unit1", extra_blocks=helper_prefix),
            ),
            self._make_sym("target_foo.kicad_sym", "FOO", _symbol_payload("FOO", units=2)),
            self._make_sym(
                "child_bar.kicad_sym",
                "CHILD_BAR",
                _symbol_payload("CHILD_BAR", extends="BAR", extra_blocks=helper_bar),
            ),
            self._make_sym(
                "target_bar_u1.kicad_sym", "BAR_unit1", _symbol_payload("BAR_unit1", units=1)
            ),
        ]
        single_runner = FakeBatchKicadRunner()
        expected = [
            CatalogPreviewRenderer.generate_symbol_preview_units(asset, single_runner)
            for asset in assets
        ]
        batch_runner = FakeBatchKicadRunner()
        actual = CatalogPreviewRenderer.generate_symbol_preview_units_batch(assets, batch_runner)
        # CHILD_SLASH and "A B" cannot share a sub-batch because helper "A/B" collides with "A B".
        self.assertEqual(len(batch_runner.calls), 2)
        self.assertEqual(actual, expected)
        # Confirm helper "FOO_unit1" did not inject into FOO and helper "BAR" did not steal BAR_unit1.
        self.assertEqual([unit for unit, _ in actual[3][1]], [1, 2])
        self.assertEqual([unit for unit, _ in actual[5][1]], [1])
        for _unit, svg in actual[3][1]:
            self.assertIn(b'data-sym="FOO"', svg)
        for _unit, svg in actual[5][1]:
            self.assertIn(b'data-sym="BAR_unit1"', svg)

    def test_symbol_sharing_an_output_file_with_its_own_parent_renders_alone(self) -> None:
        parent = '(symbol "A/B" (symbol "A/B_1_1"))'
        assets = [
            self._make_sym("clash.kicad_sym", "A B", _symbol_payload("A B", extends="A/B", extra_blocks=parent)),
            self._make_sym("r.kicad_sym", "R", _symbol_payload("R")),
            self._make_sym("c.kicad_sym", "C", _symbol_payload("C")),
        ]
        single = FakeBatchKicadRunner()
        expected = [CatalogPreviewRenderer.generate_symbol_preview_units(asset, single) for asset in assets]

        runner = FakeBatchKicadRunner()
        actual = CatalogPreviewRenderer.generate_symbol_preview_units_batch(assets, runner)

        self.assertEqual(len(runner.calls), 2)  # one alone, one shared by R and C
        self.assertEqual(actual, expected)

    def test_transitive_extends_chain_renders_in_batch(self) -> None:
        grandparent = '(symbol "GP" (symbol "GP_1_1") (symbol "GP_2_1"))'
        parent = '(symbol "MID" (extends "GP"))'
        assets = [
            self._make_sym(
                "gc.kicad_sym",
                "GC",
                _symbol_payload("GC", extends="MID", extra_blocks=f"{grandparent}\n  {parent}"),
            ),
            self._make_sym("other.kicad_sym", "OTHER", _symbol_payload("OTHER")),
        ]
        # Follow chained extends in our fake runner.
        def chain_runner(args: list[str]) -> tuple[bool, str]:
            runner = FakeBatchKicadRunner()
            ok, err = runner(args)
            if ok and "--symbol" not in args:
                out_dir = Path(args[args.index("--output") + 1])
                # FakeBatchKicadRunner resolves 1 hop; expand GC units to match GP (1, 2).
                for unit in (1, 2):
                    (out_dir / f"GC_unit{unit}.svg").write_bytes(
                        f'<svg data-sym="GC" data-unit="{unit}"/>'.encode("utf-8")
                    )
            return ok, err

        calls: list[list[str]] = []

        def recording_runner(args: list[str]) -> tuple[bool, str]:
            calls.append(list(args))
            return chain_runner(args)

        results = CatalogPreviewRenderer.generate_symbol_preview_units_batch(
            assets, recording_runner
        )
        # Both GC (with MID + GP closure) and OTHER batch in 1 call.
        self.assertEqual(len(calls), 1)
        self.assertNotIn("--symbol", calls[0])
        self.assertEqual([s for s, _ in results], [PREVIEW_STATUS_READY, PREVIEW_STATUS_READY])
        self.assertEqual([u for u, _ in results[0][1]], [1, 2])

    def test_special_chars_duplicates_and_sanitized_collisions_do_not_collide(self) -> None:
        assets = [
            self._make_sym("s1.kicad_sym", "A/B", _symbol_payload("A/B")),
            self._make_sym("s2.kicad_sym", "A B", _symbol_payload("A B")),
            self._make_sym("d1.kicad_sym", "DUP", _symbol_payload("DUP", body_note="first")),
            self._make_sym("d2.kicad_sym", "DUP", _symbol_payload("DUP", body_note="second")),
        ]
        single_runner = FakeBatchKicadRunner()
        expected = [
            CatalogPreviewRenderer.generate_symbol_preview_units(asset, single_runner)
            for asset in assets
        ]
        batch_runner = FakeBatchKicadRunner()
        actual = CatalogPreviewRenderer.generate_symbol_preview_units_batch(assets, batch_runner)
        # First sub-batch holds [A/B, DUP(first)], second holds [A B, DUP(second)].
        self.assertEqual(len(batch_runner.calls), 2)
        self.assertEqual(actual, expected)

    def test_handles_extends_shared_parent_conflicting_parent_and_missing_parent(self) -> None:
        parent_v1 = '(symbol "LM2904" (symbol "LM2904_1_1") (symbol "LM2904_2_1"))'
        parent_v2 = '(symbol "LM2904" (property "Value" "alt") (symbol "LM2904_1_1"))'
        assets = [
            self._make_sym(
                "lm358.kicad_sym", "LM358", _symbol_payload("LM358", extends="LM2904", extra_blocks=parent_v1)
            ),
            self._make_sym(
                "lm358b.kicad_sym", "LM358B", _symbol_payload("LM358B", extends="LM2904", extra_blocks=parent_v1)
            ),
            self._make_sym("lm2904.kicad_sym", "LM2904", _symbol_payload("LM2904", units=2)),
            self._make_sym(
                "lm2904_alt.kicad_sym",
                "LM358_ALT",
                _symbol_payload("LM358_ALT", extends="LM2904", extra_blocks=parent_v2),
            ),
            self._make_sym(
                "broken_ext.kicad_sym",
                "ORPHAN",
                _symbol_payload("ORPHAN", extends="MISSING_PARENT"),
            ),
        ]
        runner = FakeBatchKicadRunner()
        results = CatalogPreviewRenderer.generate_symbol_preview_units_batch(assets, runner)
        self.assertEqual(results[0][0], PREVIEW_STATUS_READY)
        self.assertEqual(results[1][0], PREVIEW_STATUS_READY)
        self.assertEqual(results[2][0], PREVIEW_STATUS_READY)
        self.assertEqual(results[3][0], PREVIEW_STATUS_READY)
        self.assertEqual(results[4][0], PREVIEW_STATUS_FAILED)
        # LM358 + LM358B share identical parent -> 1 batch; LM2904 & LM358_ALT conflict -> isolated; ORPHAN isolated.
        self.assertLess(len(runner.calls), len(assets))

    def test_corrupt_symbols_isolate_without_failing_healthy_batch(self) -> None:
        assets = [
            self._make_sym(f"ok_{i}.kicad_sym", f"SYM_{i}", _symbol_payload(f"SYM_{i}"))
            for i in range(12)
        ]
        # Truncated/unbalanced syntax caught before CLI.
        assets.insert(
            1,
            self._make_sym("trunc.kicad_sym", "TRUNC", b'(kicad_symbol_lib (symbol "TRUNC" ((('),
        )
        # Balanced syntax rejected by CLI.
        assets.insert(
            5,
            self._make_sym(
                "bad.kicad_sym",
                "BAD",
                _symbol_payload("BAD", body_note=_BAD_MARKER),
            ),
        )
        runner = FakeBatchKicadRunner()
        results = CatalogPreviewRenderer.generate_symbol_preview_units_batch(assets, runner)
        for index, (status, payload) in enumerate(results):
            if index in (1, 5):
                self.assertEqual(status, PREVIEW_STATUS_FAILED)
                self.assertIsInstance(payload, str)
            else:
                self.assertEqual(status, PREVIEW_STATUS_READY)
                self.assertIsInstance(payload, list)
                self.assertEqual(len(payload), 1)
        self.assertLess(len(runner.calls), len(assets))

    def test_symbol_omitted_by_batch_falls_back_to_single_item(self) -> None:
        assets = [
            self._make_sym("a.kicad_sym", "SYM_A", _symbol_payload("SYM_A")),
            self._make_sym("b.kicad_sym", "SYM_OMIT", _symbol_payload("SYM_OMIT")),
            self._make_sym("c.kicad_sym", "SYM_C", _symbol_payload("SYM_C")),
        ]
        calls: list[list[str]] = []

        def flaky(args: list[str]) -> tuple[bool, str]:
            calls.append(list(args))
            base = FakeBatchKicadRunner(omit_stems=set() if "--symbol" in args else {"SYM_OMIT"})
            return base(args)

        results = CatalogPreviewRenderer.generate_symbol_preview_units_batch(assets, flaky)
        self.assertEqual([status for status, _ in results], [PREVIEW_STATUS_READY] * 3)
        self.assertEqual(len(calls), 2)
        self.assertIn("--symbol", calls[1])

    def test_symbol_unavailable_short_circuits_without_bisecting(self) -> None:
        # Mix batchable (multiple versions -> multiple sub-batches) and unbatchable items.
        assets = [
            self._make_sym("u_0.kicad_sym", "U_0", _symbol_payload("U_0", version="20231120")),
            self._make_sym("u_unb.kicad_sym", "U_UNB", b'(kicad_symbol_lib (symbol "U_UNB" ((('),
            self._make_sym("u_1.kicad_sym", "U_1", _symbol_payload("U_1", version="20241209")),
            self._make_sym("u_2.kicad_sym", "U_2", _symbol_payload("U_2", version="20251024")),
        ]
        runner = FakeBatchKicadRunner(fail_error=KICAD_CLI_UNAVAILABLE_ERROR)
        results = CatalogPreviewRenderer.generate_symbol_preview_units_batch(assets, runner)
        self.assertEqual(len(runner.calls), 1)
        self.assertEqual(
            results, [(PREVIEW_STATUS_FAILED, KICAD_CLI_UNAVAILABLE_ERROR)] * len(assets)
        )


class PreviewGenerationJobTests(unittest.TestCase):
    """The API queues the sweep and the catalog worker runs it."""

    def test_the_route_queues_the_job_kind_the_worker_handles(self) -> None:
        user = AuthenticatedUser(email="designer@example.com", name="Designer", role="designer")
        with patch.object(catalog_admin.catalog_jobs, "enqueue", return_value={"id": "job-1", "status": "queued"}) as enqueue:
            queued = catalog_admin.generate_missing_previews(user)

        self.assertEqual(queued, {"job_id": "job-1", "status": "queued"})
        self.assertIn(enqueue.call_args.args[0], catalog_worker_tasks.HANDLERS)
        self.assertEqual(enqueue.call_args.kwargs["created_by"], user.email)

    def test_the_worker_runs_the_sweep_and_reports_progress(self) -> None:
        def sweep(progress_callback):  # type: ignore[no-untyped-def]
            progress_callback({"scanned_assets": 0, "total_assets": 0})
            progress_callback({"scanned_assets": 1, "total_assets": 4})
            return {"generated": 1}

        context = SimpleNamespace(payload={}, job_id="job-1")
        with (
            patch.object(catalog_worker_tasks.catalog_service, "generate_missing_component_previews", side_effect=sweep),
            patch.object(catalog_worker_tasks, "_step") as step,
        ):
            result = catalog_worker_tasks.HANDLERS["catalog_preview_generation"](context)

        self.assertEqual(result, {"generated": 1})
        self.assertEqual([call.kwargs["progress"] for call in step.call_args_list], [100, 25])


class FakePipelineKicadCli:
    name = "kicad-cli"

    def __init__(self) -> None:
        self._runner = FakeBatchKicadRunner()
        self.calls: list[list[str]] = self._runner.calls
        self._serial = itertools.count(1)

    def version(self) -> str:
        return "10.0.8"

    def run(self, args: list[str], *, timeout: float) -> ToolResult:
        _ = timeout
        ok, error = self._runner(args)
        if not ok:
            return ToolResult(returncode=2, stderr=error)
        return ToolResult(returncode=0)


@requires_scratch_postgres("catalog batch preview pipeline")
class BatchPreviewPipelinePostgresTests(unittest.TestCase):
    def setUp(self) -> None:
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.service = ComponentCatalogPostgresService(
            store_root=Path(folder.name) / "components", database_url=CATALOG_URL
        )
        self.service.initialize()
        self.addCleanup(self.service.close)
        upload = patch.object(
            CatalogAssetImports,
            "normalize_symbol_upload",
            staticmethod(lambda _kicad, _name, payload: payload),
        )
        upload.start()
        self.addCleanup(upload.stop)
        self.kicad = FakePipelineKicadCli()
        self.service._preview_pipeline._kicad = self.kicad

    def _create_with_assets(self, name: str, *, corrupt_fp: bool = False) -> str:
        component = self.service.create_manual_component(
            value="1k",
            description="Batch preview test",
            datasheet="https://example.com/b.pdf",
            manufacturer="Prism Batch Preview",
            manufacturer_part_number=name,
            actor="author@example.com",
        )
        component_id = str(component["id"])
        self.addCleanup(
            self.service.deactivate_component,
            component_id,
            actor="author@example.com",
            reason="cleanup",
        )
        self.service.import_symbol_library(
            component_id,
            upload_name=f"{name}.kicad_sym",
            target_library="Batch",
            selected_symbol=name,
            payload=_symbol_payload(name),
            actor="author@example.com",
        )
        fp_payload = (
            f'(footprint "{name}" {_BAD_MARKER} (((('.encode("utf-8")
            if corrupt_fp
            else _footprint_payload(name)
        )
        self.service.import_footprint(
            component_id,
            upload_name=f"{name}.kicad_mod",
            target_library="Batch",
            selected_footprint=name,
            payload=fp_payload,
            actor="author@example.com",
        )
        return component_id

    def test_generate_missing_component_previews_batches_across_components(self) -> None:
        prefix = "BP" + uuid.uuid4().hex[:6]
        ids = [self._create_with_assets(f"{prefix}_{i}") for i in range(12)]
        bad_id = self._create_with_assets(f"{prefix}_BAD", corrupt_fp=True)
        all_ids = [*ids, bad_id]

        # Clear preview links so the sweep sees every symbol and footprint as missing.
        with self.service.connection() as conn:
            for component_id in all_ids:
                revision_id = str(
                    self.service._revision_kernel.component_row(conn, component_id)[
                        "current_revision_id"
                    ]
                )
                conn.execute(
                    "DELETE FROM revision_preview_outputs WHERE revision_id = %s",
                    (revision_id,),
                )
                conn.execute(
                    "DELETE FROM revision_previews WHERE revision_id = %s",
                    (revision_id,),
                )
            conn.commit()

        self.kicad.calls.clear()
        progress: list[dict] = []
        counts = self.service.generate_missing_component_previews(progress_callback=progress.append)
        sym_calls = [call for call in self.kicad.calls if call[0] == "sym"]
        fp_calls = [call for call in self.kicad.calls if call[0] == "fp"]
        # 13 symbols in 1 batch call; 13 footprints with 1 corrupt bisecting (< 13 calls).
        self.assertEqual(len(sym_calls), 1)
        self.assertNotIn("--symbol", sym_calls[0])
        self.assertLess(len(fp_calls), len(all_ids))
        self.assertGreaterEqual(counts["generated"], 25)
        self.assertGreaterEqual(counts["failed"], 1)
        self.assertTrue(progress)

        # Second sweep skips already-ready previews without invoking kicad-cli for them.
        # Only the 1 still-failed corrupt footprint is retried.
        self.kicad.calls.clear()
        self.service.generate_missing_component_previews()
        self.assertEqual([call[0] for call in self.kicad.calls], ["fp"])

        # Saving an unchanged valid component still reuses previews (PR #1469 intact).
        self.kicad.calls.clear()
        current = self.service.get_component(ids[0])
        self.service.update_component_metadata(
            ids[0],
            {"description": "Updated description"},
            expected_revision_id=str(current["revision_id"]),
            actor="author@example.com",
        )
        self.assertEqual(self.kicad.calls, [])

    def test_render_key_includes_updated_at_and_asset_type(self) -> None:
        base = {
            "id": "asset-1",
            "asset_type": "symbol",
            "sha256": "abc",
            "canonical_path": "/tmp/a.kicad_sym",
            "target_name": "R",
            "updated_at": "2026-12-25T00:00:00+00:00",
        }
        repaired = {**base, "updated_at": "2026-12-25T01:00:00+00:00"}
        different_type = {**base, "asset_type": "footprint"}
        self.assertNotEqual(_render_key(base), _render_key(repaired))
        self.assertNotEqual(_render_key(base), _render_key(different_type))

    def test_scan_error_rollback_preserves_catalog_search_path(self) -> None:
        prefix = "SE" + uuid.uuid4().hex[:6]
        first_id = self._create_with_assets(f"{prefix}_0")
        second_id = self._create_with_assets(f"{prefix}_1")
        with self.service.connection() as conn:
            for component_id in (first_id, second_id):
                revision_id = str(
                    self.service._revision_kernel.component_row(conn, component_id)[
                        "current_revision_id"
                    ]
                )
                conn.execute(
                    "DELETE FROM revision_preview_outputs WHERE revision_id = %s",
                    (revision_id,),
                )
                conn.execute(
                    "DELETE FROM revision_previews WHERE revision_id = %s",
                    (revision_id,),
                )
            conn.commit()

        pipeline = self.service._preview_pipeline
        orig_scan = pipeline._missing_assets_for_component
        tripped = False

        def fail_once(conn: object, runtime: object, component_id: str) -> list[dict]:
            nonlocal tripped
            if not tripped:
                tripped = True
                # Abort the current Postgres transaction as a SQL error would.
                conn.execute("SELECT 1 FROM nonexistent_table_for_scan_test")
            return orig_scan(conn, runtime, component_id)

        self.kicad.calls.clear()
        with patch.object(pipeline, "_missing_assets_for_component", side_effect=fail_once):
            counts = self.service.generate_missing_component_previews()
        self.assertTrue(tripped)
        # Both components must still resolve in the catalog schema after rollback.
        self.assertEqual(counts["failed"], 0)
        self.assertEqual(counts["generated"], 4)

    def test_patched_single_item_renderer_methods_are_respected(self) -> None:
        prefix = "MP" + uuid.uuid4().hex[:6]
        seen: list[str] = []

        def fake_sym(asset: dict, _run: object) -> tuple[str, list[tuple[int, bytes]]]:
            seen.append(f"sym:{asset['target_name']}")
            return PREVIEW_STATUS_READY, [(1, b"<svg/>")]

        def fake_fp(asset: dict, _run: object) -> tuple[str, bytes]:
            seen.append(f"fp:{asset['target_name']}")
            return PREVIEW_STATUS_READY, b"<svg/>"

        pipeline = self.service._preview_pipeline
        with (
            patch.object(CatalogPreviewRenderer, "generate_symbol_preview_units", staticmethod(fake_sym)),
            patch.object(CatalogPreviewRenderer, "generate_footprint_preview", staticmethod(fake_fp)),
        ):
            pipeline.render_symbol_units_batch([
                {"canonical_path": "a", "target_name": f"{prefix}_1"},
                {"canonical_path": "b", "target_name": f"{prefix}_2"},
            ])
            pipeline.render_footprints_batch([
                {"canonical_path": "a", "target_name": f"{prefix}_1"},
                {"canonical_path": "b", "target_name": f"{prefix}_2"},
            ])
        self.assertEqual(
            seen,
            [
                f"sym:{prefix}_1",
                f"sym:{prefix}_2",
                f"fp:{prefix}_1",
                f"fp:{prefix}_2",
            ],
        )


if __name__ == "__main__":
    unittest.main()
