"""KiCad symbol and footprint SVG rendering for catalog assets."""

from __future__ import annotations

from dataclasses import dataclass
import re
import shutil
import tempfile
from pathlib import Path
from typing import Any, Callable, Sequence

from app.services import kicad_library_reader
from app.services.catalog.normalization import sanitize_name


CommandRunner = Callable[[list[str]], tuple[bool, str]]

PREVIEW_STATUS_READY = "ready"
PREVIEW_STATUS_FAILED = "failed"
PREVIEW_BATCH_SIZE = 64
KICAD_CLI_UNAVAILABLE_ERROR = "kicad-cli is not available in the backend runtime"

_UNIT_FILE_RE = re.compile(r"_unit(\d+)(?:[^0-9].*)?\.svg$", flags=re.IGNORECASE)
_UNIT_SUFFIX_RE = re.compile(r"_\d+_\d+$")
_FILENAME_UNSAFE_RE = re.compile(r'[\\/:*?"<>|]')
_EXTENDS_RE = re.compile(r'\(extends\s+"((?:\\.|[^"\\])*)"\)')
_DEFAULT_SYMBOL_VERSION = "20241209"
_DEFAULT_SYMBOL_GENERATOR = '"KiCAD Prism"'


@dataclass(frozen=True)
class _FootprintEntry:
    index: int
    asset: dict[str, Any]
    source: Path
    safe_stem: str


@dataclass(frozen=True)
class _SymbolEntry:
    index: int
    asset: dict[str, Any]
    target_name: str
    output_stem: str
    version: str
    blocks: tuple[tuple[str, str], ...]


def _unescape_sexpr(value: str) -> str:
    return value.replace(r'\"', '"').replace(r"\\", "\\")


def _units_from_svg_files(
    candidates: Sequence[Path],
    output_stem: str | None = None,
) -> list[tuple[int, bytes]]:
    anchored = (
        re.compile(
            rf"^{re.escape(output_stem)}_unit(\d+)(?:[^0-9].*)?\.svg$",
            flags=re.IGNORECASE,
        )
        if output_stem
        else None
    )
    units: dict[int, bytes] = {}
    for index, candidate in enumerate(sorted(candidates, key=lambda path: path.name), start=1):
        match = anchored.fullmatch(candidate.name) if anchored is not None else None
        if match is None:
            match = _UNIT_FILE_RE.search(candidate.name)
        unit = int(match.group(1)) if match else index
        units.setdefault(unit, candidate.read_bytes())
    return sorted(units.items())


def _symbol_output_stem(name: str) -> str:
    # KiCad replaces forbidden filename characters with spaces when writing SVG outputs.
    return _FILENAME_UNSAFE_RE.sub(" ", name)


def _is_unit_block_of(block_name: str, symbol_name: str) -> bool:
    base = _UNIT_SUFFIX_RE.sub("", block_name)
    return base != block_name and base == symbol_name


def _prepare_symbol_entry(index: int, asset: dict[str, Any]) -> _SymbolEntry | None:
    """Parse a symbol asset into its minimal self-contained blocks, or ``None`` to isolate it."""
    target_name = str(asset.get("target_name") or "")
    source = Path(str(asset.get("canonical_path") or ""))
    if not target_name or not source.is_file():
        return None
    # Characters rejected by KiCad's symbol loader must not poison a shared library.
    if any(ch in target_name for ch in '\\:"<>'):
        return None
    try:
        text = source.read_text(encoding="utf-8")
    except (OSError, UnicodeDecodeError):
        return None
    start = text.find("(")
    if start < 0 or kicad_library_reader.form_end(text, start) is None:
        return None
    blocks = kicad_library_reader.top_level_symbol_blocks(text)
    if not blocks:
        return None
    by_name: dict[str, str] = {}
    for block_name, block_text in blocks:
        if block_name in by_name and by_name[block_name] != block_text:
            return None
        by_name[block_name] = block_text
    if target_name not in by_name:
        return None

    needed: dict[str, str] = {}
    queue = [target_name]
    while queue:
        current = queue.pop()
        if current in needed:
            continue
        block = by_name[current]
        needed[current] = block
        for block_name, block_text in blocks:
            if block_name not in needed and _is_unit_block_of(block_name, current):
                needed[block_name] = block_text
        for parent_raw in _EXTENDS_RE.findall(block):
            parent = _unescape_sexpr(parent_raw)
            if parent not in by_name:
                # Unresolved parent: render alone so it cannot fail healthy symbols.
                return None
            if parent not in needed:
                queue.append(parent)

    stems = [
        _symbol_output_stem(name).casefold()
        for name in needed
        if not kicad_library_reader.is_unit_of_listed_symbol(name, set(needed))
    ]
    if len(set(stems)) != len(stems):
        # A symbol and its parent would write the same SVG file: render alone, as before.
        return None

    version, _ = kicad_library_reader.library_header(text)
    normalized_version = kicad_library_reader.symbol_library_version(version)
    return _SymbolEntry(
        index=index,
        asset=asset,
        target_name=target_name,
        output_stem=_symbol_output_stem(target_name),
        version=normalized_version,
        blocks=tuple(needed.items()),
    )


def _pack_footprint_subbatches(
    entries: Sequence[_FootprintEntry],
    batch_size: int,
) -> list[list[_FootprintEntry]]:
    """Group footprints so no two entries in a sub-batch share a case-folded filename stem."""
    subbatches: list[tuple[list[_FootprintEntry], set[str]]] = []
    for entry in entries:
        stem_key = entry.safe_stem.casefold()
        for items, used in subbatches:
            if len(items) < batch_size and stem_key not in used:
                items.append(entry)
                used.add(stem_key)
                break
        else:
            subbatches.append(([entry], {stem_key}))
    return [items for items, _ in subbatches]


def _pack_symbol_subbatches(
    entries: Sequence[_SymbolEntry],
    batch_size: int,
) -> list[list[_SymbolEntry]]:
    """Group symbols with matching format version and no filename or block collisions.

    Two symbols that share an identical helper parent block (via ``extends``) can
    share a sub-batch because the parent block is written once.
    """
    # Each tuple holds: (items, version, target_names, stem_owners, blocks).
    # ``stem_owners`` maps folded output stem -> canonical block_name for every
    # non-unit top-level block (targets and helper parents alike).
    subbatches: list[
        tuple[list[_SymbolEntry], str, set[str], dict[str, str], dict[str, str]]
    ] = []
    for entry in entries:
        entry_block_names = {block_name for block_name, _ in entry.blocks}
        entry_stems = {
            _symbol_output_stem(block_name).casefold(): block_name
            for block_name in entry_block_names
            if not kicad_library_reader.is_unit_of_listed_symbol(block_name, entry_block_names)
        }
        for items, version, target_names, stem_owners, blocks in subbatches:
            if len(items) >= batch_size or entry.version != version:
                continue
            if entry.target_name in target_names:
                continue
            if any(
                folded in stem_owners and stem_owners[folded] != block_name
                for folded, block_name in entry_stems.items()
            ):
                continue
            conflict = False
            for block_name, block_text in entry.blocks:
                if block_name in blocks and blocks[block_name] != block_text:
                    conflict = True
                    break
            if conflict:
                continue
            items.append(entry)
            target_names.add(entry.target_name)
            for folded, block_name in entry_stems.items():
                stem_owners.setdefault(folded, block_name)
            for block_name, block_text in entry.blocks:
                blocks.setdefault(block_name, block_text)
            break
        else:
            subbatches.append(
                (
                    [entry],
                    entry.version,
                    {entry.target_name},
                    dict(entry_stems),
                    dict(entry.blocks),
                )
            )
    return [items for items, _, _, _, _ in subbatches]


def _match_symbol_svgs(
    candidates: Sequence[Path],
    entries: Sequence[_SymbolEntry],
    merged_blocks: dict[str, str] | None = None,
) -> dict[int, list[Path]]:
    """Map exported SVG files back to symbol entries using longest-stem unit matching.

    Helper-only top-level blocks from ``merged_blocks`` are registered with owner
    ``None`` so their exported SVGs are discarded instead of matching a shorter
    target symbol prefix.
    """
    target_by_name = {entry.target_name: entry.index for entry in entries}
    if merged_blocks is not None:
        all_block_names = set(merged_blocks)
        stem_items: list[tuple[int | None, str]] = [
            (target_by_name.get(block_name), _symbol_output_stem(block_name))
            for block_name in merged_blocks
            if not kicad_library_reader.is_unit_of_listed_symbol(block_name, all_block_names)
        ]
    else:
        stem_items = [(entry.index, entry.output_stem) for entry in entries]

    unit_patterns = [
        (
            owner,
            len(output_stem),
            re.compile(
                rf"{re.escape(output_stem)}_unit(\d+)(?:[^0-9].*)?\.svg$",
                flags=re.IGNORECASE,
            ),
            f"{output_stem}.svg".casefold(),
        )
        for owner, output_stem in stem_items
    ]
    matched: dict[int, list[Path]] = {}
    for candidate in sorted(candidates, key=lambda path: path.name):
        name = candidate.name
        unit_hits = [
            (stem_len, owner)
            for owner, stem_len, pattern, _ in unit_patterns
            if pattern.fullmatch(name)
        ]
        if unit_hits:
            _, winner = max(unit_hits, key=lambda hit: (hit[0], hit[1] is not None, -(hit[1] or 0)))
            if winner is not None:
                matched.setdefault(winner, []).append(candidate)
            continue
        folded = name.casefold()
        bare_hits = [
            (stem_len, owner)
            for owner, stem_len, _, bare_name in unit_patterns
            if folded == bare_name
        ]
        if bare_hits:
            _, winner = max(bare_hits, key=lambda hit: (hit[0], hit[1] is not None, -(hit[1] or 0)))
            if winner is not None:
                matched.setdefault(winner, []).append(candidate)
    return matched


def _find_footprint_svg(out_dir: Path, safe_stem: str) -> Path | None:
    expected = out_dir / f"{safe_stem}.svg"
    if expected.is_file():
        return expected
    folded = f"{safe_stem}.svg".casefold()
    for candidate in out_dir.glob("*.svg"):
        if candidate.name.casefold() == folded:
            return candidate
    return None


def _render_footprint_subbatch(
    entries: Sequence[_FootprintEntry],
    run_kicad_cli: CommandRunner,
) -> dict[int, tuple[str, bytes | str]]:
    if not entries:
        return {}
    if len(entries) == 1:
        entry = entries[0]
        return {entry.index: CatalogPreviewRenderer.generate_footprint_preview(entry.asset, run_kicad_cli)}

    with tempfile.TemporaryDirectory(prefix="prism_fpsvg_batch_") as tmp_dir:
        lib_dir = Path(tmp_dir) / "batch.pretty"
        out_dir = Path(tmp_dir) / "out"
        lib_dir.mkdir(parents=True, exist_ok=True)
        out_dir.mkdir(parents=True, exist_ok=True)
        results: dict[int, tuple[str, bytes | str]] = {}
        staged: list[_FootprintEntry] = []
        for entry in entries:
            destination = lib_dir / f"{entry.safe_stem}.kicad_mod"
            try:
                shutil.copy2(entry.source, destination)
            except OSError as exc:
                results[entry.index] = (PREVIEW_STATUS_FAILED, str(exc))
                continue
            staged.append(entry)
        if not staged:
            return results
        if len(staged) == 1:
            entry = staged[0]
            results[entry.index] = CatalogPreviewRenderer.generate_footprint_preview(entry.asset, run_kicad_cli)
            return results
        success, error = run_kicad_cli(
            ["fp", "export", "svg", "--output", str(out_dir), str(lib_dir)]
        )
        if not success:
            if error == KICAD_CLI_UNAVAILABLE_ERROR:
                for entry in staged:
                    results[entry.index] = (PREVIEW_STATUS_FAILED, error)
                return results
            mid = len(staged) // 2
            left = _render_footprint_subbatch(staged[:mid], run_kicad_cli)
            results.update(left)
            if any(
                status == PREVIEW_STATUS_FAILED and value == KICAD_CLI_UNAVAILABLE_ERROR
                for status, value in left.values()
            ):
                for entry in staged[mid:]:
                    results[entry.index] = (PREVIEW_STATUS_FAILED, KICAD_CLI_UNAVAILABLE_ERROR)
                return results
            results.update(_render_footprint_subbatch(staged[mid:], run_kicad_cli))
            return results
        for pos, entry in enumerate(staged):
            svg = _find_footprint_svg(out_dir, entry.safe_stem)
            if svg is not None and svg.is_file():
                results[entry.index] = (PREVIEW_STATUS_READY, svg.read_bytes())
            else:
                outcome = CatalogPreviewRenderer.generate_footprint_preview(
                    entry.asset, run_kicad_cli
                )
                results[entry.index] = outcome
                if outcome == (PREVIEW_STATUS_FAILED, KICAD_CLI_UNAVAILABLE_ERROR):
                    for remaining in staged[pos + 1 :]:
                        results[remaining.index] = outcome
                    break
        return results


def _render_symbol_subbatch(
    entries: Sequence[_SymbolEntry],
    run_kicad_cli: CommandRunner,
) -> dict[int, tuple[str, list[tuple[int, bytes]] | str]]:
    if not entries:
        return {}
    if len(entries) == 1:
        entry = entries[0]
        return {entry.index: CatalogPreviewRenderer.generate_symbol_preview_units(entry.asset, run_kicad_cli)}

    merged_blocks: dict[str, str] = {}
    for entry in entries:
        for block_name, block_text in entry.blocks:
            merged_blocks.setdefault(block_name, block_text)
    version = entries[0].version or _DEFAULT_SYMBOL_VERSION
    payload = (
        f"(kicad_symbol_lib (version {version}) (generator {_DEFAULT_SYMBOL_GENERATOR})\n  "
        + "\n  ".join(merged_blocks.values())
        + "\n)\n"
    )
    with tempfile.TemporaryDirectory(prefix="prism_symsvg_batch_") as tmp_dir:
        lib_path = Path(tmp_dir) / "batch.kicad_sym"
        out_dir = Path(tmp_dir) / "out"
        out_dir.mkdir(parents=True, exist_ok=True)
        lib_path.write_text(payload, encoding="utf-8")
        success, error = run_kicad_cli(
            ["sym", "export", "svg", str(lib_path), "--output", str(out_dir)]
        )
        if not success:
            if error == KICAD_CLI_UNAVAILABLE_ERROR:
                return {entry.index: (PREVIEW_STATUS_FAILED, error) for entry in entries}
            mid = len(entries) // 2
            results = _render_symbol_subbatch(entries[:mid], run_kicad_cli)
            if any(
                status == PREVIEW_STATUS_FAILED and value == KICAD_CLI_UNAVAILABLE_ERROR
                for status, value in results.values()
            ):
                for entry in entries[mid:]:
                    results[entry.index] = (PREVIEW_STATUS_FAILED, KICAD_CLI_UNAVAILABLE_ERROR)
                return results
            results.update(_render_symbol_subbatch(entries[mid:], run_kicad_cli))
            return results
        matched = _match_symbol_svgs(list(out_dir.glob("*.svg")), entries, merged_blocks)
        results = {}
        for entry in entries:
            files = matched.get(entry.index)
            if files:
                results[entry.index] = (
                    PREVIEW_STATUS_READY,
                    _units_from_svg_files(files, entry.output_stem),
                )
            else:
                outcome = CatalogPreviewRenderer.generate_symbol_preview_units(
                    entry.asset, run_kicad_cli
                )
                results[entry.index] = outcome
                if outcome == (PREVIEW_STATUS_FAILED, KICAD_CLI_UNAVAILABLE_ERROR):
                    for remaining in entries[entries.index(entry) + 1 :]:
                        if remaining.index not in results:
                            results[remaining.index] = outcome
                    break
        return results


class CatalogPreviewRenderer:
    """Stateless catalog preview rendering using a caller-supplied command runner."""

    @staticmethod
    def generate_symbol_preview(
        asset: dict[str, Any],
        run_kicad_cli: CommandRunner,
    ) -> tuple[str, bytes | str]:
        with tempfile.TemporaryDirectory(prefix="prism_symsvg_") as tmp_dir:
            success, error = run_kicad_cli(
                [
                    "sym", "export", "svg", str(asset["canonical_path"]),
                    "--output", tmp_dir, "--symbol", str(asset["target_name"]),
                ]
            )
            if not success:
                return PREVIEW_STATUS_FAILED, error
            expected = Path(tmp_dir) / f"{asset['target_name']}_unit1.svg"
            if not expected.is_file():
                candidates = sorted(Path(tmp_dir).glob("*.svg"))
                if not candidates:
                    return PREVIEW_STATUS_FAILED, "symbol preview export did not produce an SVG"
                expected = candidates[0]
            return PREVIEW_STATUS_READY, expected.read_bytes()

    @staticmethod
    def generate_symbol_preview_units(
        asset: dict[str, Any],
        run_kicad_cli: CommandRunner,
    ) -> tuple[str, list[tuple[int, bytes]] | str]:
        with tempfile.TemporaryDirectory(prefix="prism_symsvg_units_") as tmp_dir:
            success, error = run_kicad_cli(
                [
                    "sym", "export", "svg", str(asset["canonical_path"]),
                    "--output", tmp_dir, "--symbol", str(asset["target_name"]),
                ]
            )
            if not success:
                return PREVIEW_STATUS_FAILED, error
            candidates = sorted(Path(tmp_dir).glob("*.svg"))
            if not candidates:
                return PREVIEW_STATUS_FAILED, "symbol preview export did not produce an SVG"
            return PREVIEW_STATUS_READY, _units_from_svg_files(
                candidates, _symbol_output_stem(str(asset["target_name"]))
            )

    @staticmethod
    def generate_symbol_preview_units_batch(
        assets: Sequence[dict[str, Any]],
        run_kicad_cli: CommandRunner,
        *,
        batch_size: int = PREVIEW_BATCH_SIZE,
    ) -> list[tuple[str, list[tuple[int, bytes]] | str]]:
        """Render multiple symbol assets in combined ``.kicad_sym`` chunks.

        Returns one ``(status, units_or_error)`` tuple per input asset, aligned
        positionally.  Symbols that cannot safely share a library (unreadable,
        unbalanced, unresolved ``extends``, or failing a batch) fall back to
        per-item rendering so one bad asset cannot fail healthy ones.
        """
        if not assets:
            return []
        chunk_size = max(1, int(batch_size))
        results: list[tuple[str, list[tuple[int, bytes]] | str] | None] = [None] * len(assets)
        batchable: list[_SymbolEntry] = []
        unavailable = False
        for index, asset in enumerate(assets):
            if unavailable:
                results[index] = (PREVIEW_STATUS_FAILED, KICAD_CLI_UNAVAILABLE_ERROR)
                continue
            entry = _prepare_symbol_entry(index, asset)
            if entry is None:
                outcome = CatalogPreviewRenderer.generate_symbol_preview_units(
                    asset, run_kicad_cli
                )
                results[index] = outcome
                if outcome == (PREVIEW_STATUS_FAILED, KICAD_CLI_UNAVAILABLE_ERROR):
                    unavailable = True
            else:
                batchable.append(entry)
        if unavailable:
            for entry in batchable:
                results[entry.index] = (PREVIEW_STATUS_FAILED, KICAD_CLI_UNAVAILABLE_ERROR)
        else:
            for subbatch in _pack_symbol_subbatches(batchable, chunk_size):
                if unavailable:
                    for entry in subbatch:
                        results[entry.index] = (PREVIEW_STATUS_FAILED, KICAD_CLI_UNAVAILABLE_ERROR)
                    continue
                outcomes = _render_symbol_subbatch(subbatch, run_kicad_cli)
                for index, outcome in outcomes.items():
                    results[index] = outcome
                    if outcome == (PREVIEW_STATUS_FAILED, KICAD_CLI_UNAVAILABLE_ERROR):
                        unavailable = True
        return [
            item if item is not None else (PREVIEW_STATUS_FAILED, "symbol preview export failed")
            for item in results
        ]

    @staticmethod
    def generate_footprint_preview(
        asset: dict[str, Any],
        run_kicad_cli: CommandRunner,
    ) -> tuple[str, bytes | str]:
        with tempfile.TemporaryDirectory(prefix="prism_fpsvg_") as tmp_dir:
            footprint_source = Path(str(asset["canonical_path"]))
            target_name = str(asset["target_name"])
            isolated_library = Path(tmp_dir) / "isolated.pretty"
            isolated_library.mkdir(parents=True, exist_ok=True)
            isolated_footprint = isolated_library / (
                f"{sanitize_name(target_name, footprint_source.stem)}.kicad_mod"
            )
            shutil.copy2(footprint_source, isolated_footprint)
            success, error = run_kicad_cli(
                [
                    "fp", "export", "svg", "--output", tmp_dir,
                    "--footprint", isolated_footprint.stem, str(isolated_library),
                ]
            )
            if not success:
                return PREVIEW_STATUS_FAILED, error
            expected = Path(tmp_dir) / f"{target_name}.svg"
            if not expected.is_file():
                candidates = sorted(Path(tmp_dir).glob("*.svg"))
                if not candidates:
                    return PREVIEW_STATUS_FAILED, "footprint preview export did not produce an SVG"
                expected = candidates[0]
            return PREVIEW_STATUS_READY, expected.read_bytes()

    @staticmethod
    def generate_footprint_previews(
        assets: Sequence[dict[str, Any]],
        run_kicad_cli: CommandRunner,
        *,
        batch_size: int = PREVIEW_BATCH_SIZE,
    ) -> list[tuple[str, bytes | str]]:
        """Render multiple footprint assets in staged ``.pretty`` chunks.

        Returns one ``(status, svg_or_error)`` tuple per input asset, aligned
        positionally.  Failed chunks bisect down to isolate corrupt footprints
        so healthy assets still render.
        """
        if not assets:
            return []
        chunk_size = max(1, int(batch_size))
        results: list[tuple[str, bytes | str] | None] = [None] * len(assets)
        batchable: list[_FootprintEntry] = []
        for index, asset in enumerate(assets):
            source = Path(str(asset.get("canonical_path") or ""))
            target_name = str(asset.get("target_name") or "")
            if not source.is_file():
                results[index] = (PREVIEW_STATUS_FAILED, f"Footprint file not found: {source}")
                continue
            safe_stem = sanitize_name(target_name, source.stem)
            batchable.append(
                _FootprintEntry(index=index, asset=asset, source=source, safe_stem=safe_stem)
            )
        unavailable = False
        for subbatch in _pack_footprint_subbatches(batchable, chunk_size):
            if unavailable:
                for entry in subbatch:
                    results[entry.index] = (PREVIEW_STATUS_FAILED, KICAD_CLI_UNAVAILABLE_ERROR)
                continue
            outcomes = _render_footprint_subbatch(subbatch, run_kicad_cli)
            for index, outcome in outcomes.items():
                results[index] = outcome
                if outcome == (PREVIEW_STATUS_FAILED, KICAD_CLI_UNAVAILABLE_ERROR):
                    unavailable = True
        return [
            item if item is not None else (PREVIEW_STATUS_FAILED, "footprint preview export failed")
            for item in results
        ]


_DEFAULT_SYMBOL_PREVIEW_UNITS = CatalogPreviewRenderer.generate_symbol_preview_units
_DEFAULT_FOOTPRINT_PREVIEW = CatalogPreviewRenderer.generate_footprint_preview


__all__ = [
    "CatalogPreviewRenderer",
    "CommandRunner",
    "KICAD_CLI_UNAVAILABLE_ERROR",
    "PREVIEW_BATCH_SIZE",
    "PREVIEW_STATUS_FAILED",
    "PREVIEW_STATUS_READY",
]
