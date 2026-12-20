"""Encode 3D models as KiCad embedded files inside a footprint.

KiCad 10 resolves ``kicad-embed://<name>`` model paths from the footprint's own
``(embedded_files ...)`` block, and a board saves that data with the
footprint. Embedding a placed model therefore pins it in the project commit.

The format follows KiCad's ``common/embedded_files.cpp``: one-shot zstd at
level 15 with the content size in the frame and no frame checksum, base64 in
76-column lines between ``|`` markers, and KiCad's own MurmurHash3_x64_128
variant (seed ``0xABBA2345``) of the uncompressed data, written as 32
uppercase hex digits. KiCad verifies that checksum on load.

zstd output is deterministic for one library version only. Placement
therefore keeps the compressed copy of each model it embeds
(``embedded_model_copies.py``) and reuses it, so a ``zstandard`` upgrade does
not change the bytes of a footprint placed before.

``decode_embedded_files`` reads the forms back (project harvest uses it for a
board whose footprints reference ``kicad-embed://`` models).
"""

from __future__ import annotations

import base64
import hashlib
import json
import os
from pathlib import Path, PurePath
import re
import struct
import tempfile
from typing import Any, Sequence

import zstandard

from app.services.design_bundle import cli as design_bundle_cli
from app.services.process_tree import KILLED_EXIT_CODE

# Compressed model bytes one footprint may embed, by default. The setting
# REMOTE_PROVIDER_EMBED_MAX_COMPRESSED_BYTES (issue #698, D2) is the live
# value; placement reads it per call. 16 MiB of zstd data is a STEP model of
# roughly 80-160 MiB, so with the raw ceiling below this cap only binds for
# models that compress poorly. The footprint grows by about 4/3 of it (base64
# in 76-column lines). KiCad charges every manifest asset against one
# aggregate max_download_bytes budget, so a footprint over that budget does
# not place; the raw model it replaces would not have either, because a model
# is only embedded when that makes the placement no larger.
DEFAULT_EMBED_MAX_COMPRESSED_BYTES = 16 * 1024 * 1024

# Raw model bytes one footprint will read and compress while trying to embed.
# A cheap guard ahead of the cap above: a model past it costs a stat, not a
# read and a zstd pass. Generous, since STEP compresses about 5-10x. Kept at
# 64 MiB when the compressed cap went from about 3 MiB to 16 MiB: raising it
# would let one placement read and compress far more per request, and a STEP
# model of 64 MiB already compresses to about 6-13 MiB.
EMBED_MAX_RAW_MODEL_BYTES = 64 * 1024 * 1024

# Raw bytes one embedded file may decompress to when it is read back.
DECODE_MAX_RAW_BYTES = 256 * 1024 * 1024

ZSTD_LEVEL = 15
MURMUR3_SEED = 0xABBA2345
BASE64_LINE_LENGTH = 76

# Minimum payload size before single-shot operations delegate to `prism-kicad`
# (avoids subprocess overhead on small payloads).
NATIVE_MIN_BYTES = 64 * 1024
NATIVE_SINGLE_TIMEOUT_MS = 30_000
NATIVE_BATCH_TIMEOUT_MS = 120_000
_NATIVE_MS_PER_MIB_SINGLE = 2_000
_NATIVE_MS_PER_JOB_BATCH = 250
_NATIVE_MS_PER_MIB_BATCH = 1_500

# Exit 4 (resource-limit), exit 5 (timeout), and KILLED_EXIT_CODE must NEVER
# fall back to uncapped Python execution.
_NON_FALLBACK_EXIT_CODES = frozenset({4, 5, KILLED_EXIT_CODE})

_MASK64 = (1 << 64) - 1
_UNSAFE_NAME_RE = re.compile(r"[^A-Za-z0-9_.-]")
_HEAD_RE = re.compile(r"[^\s()\"]+")


def embedded_model_name(file_name: str, data: bytes) -> str:
    """Return ``<stem>-<sha256[:12]><ext>``, unique per content.

    KiCad identifies embedded files by name only, so two revisions with the
    same file name and different bytes must not share a name.
    """
    path = PurePath(file_name)
    stem = _UNSAFE_NAME_RE.sub("_", path.stem) or "model"
    suffix = _UNSAFE_NAME_RE.sub("_", path.suffix)
    return f"{stem}-{hashlib.sha256(data).hexdigest()[:12]}{suffix}"


def _rotl64(value: int, shift: int) -> int:
    return ((value << shift) | (value >> (64 - shift))) & _MASK64


def _fmix64(value: int) -> int:
    value ^= value >> 33
    value = (value * 0xFF51AFD7ED558CCD) & _MASK64
    value ^= value >> 33
    value = (value * 0xC4CEB9FE1A85EC53) & _MASK64
    return value ^ (value >> 33)


def _kicad_mmh3_128_py(data: bytes) -> str:
    """Pure-Python implementation of KiCad 10.0.4's embedded-file checksum."""
    c1, c2 = 0x87C37B91114253D5, 0x4CF5AD432745937F
    h1 = h2 = MURMUR3_SEED
    body_length = len(data) - len(data) % 16
    for k1, k2 in struct.iter_unpack("<QQ", data[:body_length]):
        h1 ^= (_rotl64((k1 * c1) & _MASK64, 31) * c2) & _MASK64
        h1 = (_rotl64(h1, 27) + h2) & _MASK64
        h1 = (h1 * 5 + 0x52DCE729) & _MASK64
        h2 ^= (_rotl64((k2 * c2) & _MASK64, 33) * c1) & _MASK64
        h2 = (_rotl64(h2, 31) + h1) & _MASK64
        h2 = (h2 * 5 + 0x38495AB5) & _MASK64
    length = body_length
    remaining = len(data) - body_length
    tail = data[body_length:]
    if remaining:
        padding = 4 - (remaining + 4) % 4
        tail += b"\0" * padding
        length += remaining + padding
    tail = tail[: length & 15]
    if len(tail) > 8:
        h2 ^= (_rotl64((int.from_bytes(tail[8:], "little") * c2) & _MASK64, 33) * c1) & _MASK64
    if tail:
        h1 ^= (_rotl64((int.from_bytes(tail[:8], "little") * c1) & _MASK64, 31) * c2) & _MASK64
    length &= 0xFFFFFFFF
    h1 ^= length
    h2 ^= length
    h1 = (h1 + h2) & _MASK64
    h2 = (h2 + h1) & _MASK64
    h1 = _fmix64(h1)
    h2 = _fmix64(h2)
    h1 = (h1 + h2) & _MASK64
    h2 = (h2 + h1) & _MASK64
    return f"{h1:016X}{h2:016X}"


def _run_native_placement(
    args: Sequence[str],
    *,
    timeout_ms: int,
    threads: int | None = None,
) -> dict[str, Any] | None:
    """Invoke ``prism-kicad placement ...`` with an explicit timeout limit.

    Returns ``None`` when the binary is absent (or predates ``placement``).
    Never falls back on exit 4 (``resource-limit``), exit 5 (``timeout``), or
    ``KILLED_EXIT_CODE``.
    """
    if not design_bundle_cli.locate():
        return None
    full_args = list(args)
    if threads is not None:
        full_args.extend(["--threads", str(max(1, min(64, int(threads))))])
    full_args.extend(["--limit", f"timeout-ms={int(timeout_ms)}"])
    outer_timeout = (int(timeout_ms) / 1000.0) + design_bundle_cli.OUTER_TIMEOUT_MARGIN_SECONDS
    try:
        completed = design_bundle_cli.run_plain(full_args, timeout_seconds=outer_timeout)
    except design_bundle_cli.CliUnavailable:
        return None
    except design_bundle_cli.CliFailure as exc:
        if exc.exit_code in _NON_FALLBACK_EXIT_CODES:
            raise
        if exc.exit_code == 2 and exc.code == "unknown-command":
            return None
        raise
    return completed.document


def native_single_timeout_ms(total_bytes: int) -> int:
    """Scale the native single-file timeout proportionally with byte size (floor 30s)."""
    clamped_bytes = max(0, int(total_bytes))
    mib = (clamped_bytes + (1024 * 1024) - 1) // (1024 * 1024)
    return max(NATIVE_SINGLE_TIMEOUT_MS, NATIVE_SINGLE_TIMEOUT_MS + mib * _NATIVE_MS_PER_MIB_SINGLE)


def native_batch_timeout_ms(job_count: int, total_model_bytes: int) -> int:
    """Scale a native batch chunk's timeout with job count and model bytes (floor 120s)."""
    clamped_jobs = max(0, int(job_count))
    clamped_bytes = max(0, int(total_model_bytes))
    mib = (clamped_bytes + (1024 * 1024) - 1) // (1024 * 1024)
    return max(
        NATIVE_BATCH_TIMEOUT_MS,
        NATIVE_BATCH_TIMEOUT_MS + clamped_jobs * _NATIVE_MS_PER_JOB_BATCH + mib * _NATIVE_MS_PER_MIB_BATCH,
    )


def kicad_mmh3_128_file(path: Path, *, timeout_ms: int | None = None) -> str:
    """Return KiCad's embedded-file checksum for the file at ``path``."""
    try:
        file_size = path.stat().st_size
    except OSError:
        file_size = 0
    effective_timeout = native_single_timeout_ms(file_size) if timeout_ms is None else int(timeout_ms)
    doc = _run_native_placement(["placement", "hash-mmh3", "--in", str(path)], timeout_ms=effective_timeout)
    if doc is not None:
        return str(doc["checksum"])
    size = path.stat().st_size
    if size > DECODE_MAX_RAW_BYTES:
        raise ValueError("File exceeds maximum embedded decode size")
    return _kicad_mmh3_128_py(path.read_bytes())


def kicad_mmh3_128(data: bytes, *, _force_native: bool | None = None) -> str:
    """Return KiCad's embedded-file checksum for ``data``.

    A literal port of ``MMH3_HASH(0xABBA2345).add(data).digest()`` from KiCad
    10.0.4 ``libs/kimath/include/mmh3_hash.h``, which differs from standard
    MurmurHash3_x64_128 at the tail: ``addData`` pads a non-empty tail with
    1-4 zero bytes (always at least one), counts the padding in the length,
    and ``hashTail`` mixes only ``len & 15`` bytes, so a tail padded to 16
    bytes is dropped.

    Payloads of at least ``NATIVE_MIN_BYTES`` delegate to ``prism-kicad`` when
    available; pass ``_force_native=True``/``False`` in tests to verify parity.
    """
    if _force_native is False:
        return _kicad_mmh3_128_py(data)
    use_native = _force_native is True or (len(data) >= NATIVE_MIN_BYTES and bool(design_bundle_cli.locate()))
    if use_native:
        with tempfile.TemporaryDirectory(prefix="prism-mmh3-") as tmp_dir:
            payload_path = Path(tmp_dir) / "input.bin"
            payload_path.write_bytes(data)
            doc = _run_native_placement(
                ["placement", "hash-mmh3", "--in", str(payload_path)],
                timeout_ms=native_single_timeout_ms(len(data)),
            )
        if doc is not None:
            return str(doc["checksum"])
        if _force_native is True:
            raise design_bundle_cli.CliUnavailable("prism-kicad placement hash-mmh3 is unavailable")
    return _kicad_mmh3_128_py(data)


_ORIGINAL_KICAD_MMH3_128 = kicad_mmh3_128


def compress_model(data: bytes) -> bytes:
    """Compress ``data`` the way KiCad's ``ZSTD_compress`` call does."""
    compressor = zstandard.ZstdCompressor(level=ZSTD_LEVEL, write_content_size=True, write_checksum=False)
    return compressor.compress(data)


def embedded_file_form_len(name: str, compressed_len: int, indent: str, unit: str) -> int:
    """Return the exact UTF-8 byte length of ``embedded_file_form`` in O(1)."""
    indent_bytes = len(indent.encode("utf-8"))
    unit_bytes = len(unit.encode("utf-8"))
    child_bytes = indent_bytes + unit_bytes
    name_bytes = len(name.encode("utf-8"))
    encoded_len = ((compressed_len + 2) // 3) * 4 if compressed_len > 0 else 0
    line_count = (encoded_len + BASE64_LINE_LENGTH - 1) // BASE64_LINE_LENGTH if encoded_len > 0 else 0
    data_lines_len = (
        encoded_len + (line_count - 1) * (1 + child_bytes + unit_bytes) if line_count > 1 else encoded_len
    )
    return (
        indent_bytes + 6
        + child_bytes + 10 + name_bytes
        + child_bytes + 13
        + child_bytes + 9 + data_lines_len
        + child_bytes + 2
        + child_bytes + 46
        + indent_bytes + 2
    )


def _embedded_file_form_py(
    name: str,
    data: bytes,
    compressed: bytes,
    indent: str,
    unit: str,
    *,
    checksum: str | None = None,
    force_py_hash: bool = False,
) -> str:
    encoded = base64.b64encode(compressed).decode("ascii")
    lines = [encoded[start : start + BASE64_LINE_LENGTH] for start in range(0, len(encoded), BASE64_LINE_LENGTH)]
    child = indent + unit
    data_lines = f"\n{child}{unit}".join(lines)
    if checksum is not None:
        resolved_checksum = checksum
    elif force_py_hash and kicad_mmh3_128 is _ORIGINAL_KICAD_MMH3_128:
        resolved_checksum = _kicad_mmh3_128_py(data)
    else:
        resolved_checksum = kicad_mmh3_128(data)
    return (
        f"{indent}(file\n"
        f'{child}(name "{name}")\n'
        f"{child}(type model)\n"
        f"{child}(data |{data_lines}|\n"
        f"{child})\n"
        f'{child}(checksum "{resolved_checksum}")\n'
        f"{indent})\n"
    )


def embedded_file_form(
    name: str,
    data: bytes,
    compressed: bytes,
    indent: str,
    unit: str,
    *,
    checksum: str | None = None,
    _force_native: bool | None = None,
) -> str:
    """Return one ``(file ...)`` form laid out as KiCad writes it.

    ``checksum`` overrides KiCad's checksum of ``data``; it is always 32 hex
    digits, so a placeholder gives the form's exact size without hashing.
    """
    if _force_native is False:
        return _embedded_file_form_py(name, data, compressed, indent, unit, checksum=checksum, force_py_hash=True)
    should_use_native = _force_native is True or (
        kicad_mmh3_128 is _ORIGINAL_KICAD_MMH3_128
        and bool(design_bundle_cli.locate())
        and ((checksum is None and len(data) >= NATIVE_MIN_BYTES) or len(compressed) >= NATIVE_MIN_BYTES)
    )
    if should_use_native:
        with tempfile.TemporaryDirectory(prefix="prism-embed-") as tmp_dir:
            root = Path(tmp_dir)
            model_path = root / "model.bin"
            compressed_path = root / "model.zst"
            form_path = root / "form.txt"
            request_path = root / "request.json"
            model_path.write_bytes(data)
            compressed_path.write_bytes(compressed)
            request_path.write_text(
                json.dumps(
                    {
                        "model_path": str(model_path),
                        "compressed_path": str(compressed_path),
                        "embedded_name": name,
                        "indent": indent,
                        "unit": unit,
                        "checksum": checksum,
                        "max_raw_bytes": max(len(data), EMBED_MAX_RAW_MODEL_BYTES),
                        "max_compressed_bytes": max(len(compressed), DEFAULT_EMBED_MAX_COMPRESSED_BYTES),
                    }
                ),
                encoding="utf-8",
            )
            doc = _run_native_placement(
                ["placement", "embed-model", "--request", str(request_path), "-o", str(form_path)],
                timeout_ms=native_single_timeout_ms(len(data) + len(compressed)),
            )
            if doc is not None:
                if not form_path.is_file():
                    raise design_bundle_cli.CliFailure(
                        "prism-kicad placement embed-model exited 0 without writing form output",
                        exit_code=0,
                        retryable=True,
                    )
                return form_path.read_text(encoding="utf-8")
        if _force_native is True:
            raise design_bundle_cli.CliUnavailable("prism-kicad placement embed-model is unavailable")
    return _embedded_file_form_py(name, data, compressed, indent, unit, checksum=checksum)


def run_materialize_batch(
    manifest: dict[str, Any],
    *,
    timeout_ms: int = NATIVE_BATCH_TIMEOUT_MS,
    threads: int | None = None,
) -> dict[str, Any] | None:
    """Execute a ``placement materialize-batch`` manifest in ``prism-kicad``.

    Returns ``None`` when ``prism-kicad`` is unavailable; re-raises on exit 4
    (``resource-limit``), exit 5 (``timeout``), or ``KILLED_EXIT_CODE``.
    """
    if not design_bundle_cli.locate():
        return None
    effective_threads = threads if threads is not None else min(8, max(1, os.cpu_count() or 4))
    with tempfile.TemporaryDirectory(prefix="prism-batch-") as tmp_dir:
        request_path = Path(tmp_dir) / "manifest.json"
        request_path.write_text(json.dumps(manifest), encoding="utf-8")
        return _run_native_placement(
            ["placement", "materialize-batch", "--request", str(request_path)],
            timeout_ms=timeout_ms,
            threads=effective_threads,
        )


def _sexpr_lists(text: str, start: int = 0):
    """Yield ``(depth, open, close)`` for every list in ``text`` from ``start``.

    Quoted strings, with backslash escapes, are skipped, so parentheses in a
    description or property never count. Lists are yielded when they close.
    """
    stack: list[int] = []
    index = start
    while index < len(text):
        char = text[index]
        if char == '"':
            index += 1
            while index < len(text) and text[index] != '"':
                index += 2 if text[index] == "\\" else 1
        elif char == "(":
            stack.append(index)
        elif char == ")":
            if not stack:
                raise ValueError("Unbalanced footprint s-expression")
            open_index = stack.pop()
            yield len(stack), open_index, index
            if not stack:
                return
        index += 1
    raise ValueError("Unbalanced footprint s-expression")


def _list_head(text: str, open_index: int) -> str:
    match = _HEAD_RE.match(text, open_index + 1)
    return match.group(0) if match else ""


_FILE_FORM_RE = re.compile(
    r'\(file\s+\(name\s+("(?:[^"\\]|\\.)*"|[^\s()]+)\s*\)\s*\(type\s+([^\s()]+)\s*\)'
    r"(?:\s*\(data\s*\|([^|]*)\|\s*\))?"
)
_EMBEDDED_SUFFIX_RE = re.compile(r"^(?P<stem>.+)-(?P<digest>[0-9a-f]{12})$")


def _unquote(token: str) -> str:
    if len(token) >= 2 and token.startswith('"') and token.endswith('"'):
        return re.sub(r"\\(.)", r"\1", token[1:-1])
    return token


def decompress_model(compressed: bytes) -> bytes:
    """Undo ``compress_model`` (or KiCad's ``ZSTD_compress``), refusing oversized output."""
    size = zstandard.frame_content_size(compressed)
    if size < 0 or size > DECODE_MAX_RAW_BYTES:
        raise ValueError("Embedded file has no or too large a content size")
    return zstandard.ZstdDecompressor().decompress(compressed)


def decode_embedded_files(text: str) -> dict[str, dict[str, Any]]:
    """Every ``(file ...)`` form that carries data, by name: ``{"type", "data"}``.

    Data is base64 of zstd as KiCad writes it. A form without data (a
    footprint inside a board names its files and the board holds the data) or
    one that does not decode is left out.
    """
    files: dict[str, dict[str, Any]] = {}
    for match in _FILE_FORM_RE.finditer(text):
        encoded = match.group(3)
        if encoded is None:
            continue
        try:
            data = decompress_model(base64.b64decode("".join(encoded.split()), validate=True))
        except (ValueError, zstandard.ZstdError):
            continue
        files.setdefault(_unquote(match.group(1)), {"type": match.group(2), "data": data})
    return files


def original_model_name(embedded_name: str, data: bytes) -> str:
    """Undo ``embedded_model_name``: drop the ``-<sha256[:12]>`` it added for ``data``."""
    path = PurePath(embedded_name)
    match = _EMBEDDED_SUFFIX_RE.match(path.stem)
    if match and match.group("digest") == hashlib.sha256(data).hexdigest()[:12]:
        return f"{match.group('stem')}{path.suffix}"
    return path.name


def add_embedded_files(text: str, forms: list[str], indent: str, unit: str) -> str:
    """Add ``(file ...)`` forms to the footprint's ``embedded_files`` block.

    The block is the footprint's direct child; an existing one is extended in
    place, otherwise a new block is inserted before the footprint's closing
    parenthesis.
    """
    if not forms:
        return text
    footprint_open = text.find("(")
    if footprint_open < 0:
        raise ValueError("Footprint payload has no s-expression")
    footprint_close = -1
    existing_close = -1
    for depth, open_index, close_index in _sexpr_lists(text, footprint_open):
        if depth == 1 and existing_close < 0 and _list_head(text, open_index) == "embedded_files":
            existing_close = close_index
        elif depth == 0:
            footprint_close = close_index
    if existing_close >= 0:
        line_start = text.rfind("\n", 0, existing_close) + 1
        if text[line_start:existing_close].strip():
            return text[:existing_close] + "\n" + "".join(forms) + indent + text[existing_close:]
        return text[:line_start] + "".join(forms) + text[line_start:]
    block = f"{indent}(embedded_files\n{''.join(forms)}{indent})\n"
    line_start = text.rfind("\n", 0, footprint_close) + 1
    if text[line_start:footprint_close].strip():
        return text[:footprint_close] + "\n" + block + text[footprint_close:]
    return text[:line_start] + block + text[line_start:]


__all__ = [
    "DECODE_MAX_RAW_BYTES",
    "DEFAULT_EMBED_MAX_COMPRESSED_BYTES",
    "EMBED_MAX_RAW_MODEL_BYTES",
    "NATIVE_BATCH_TIMEOUT_MS",
    "NATIVE_MIN_BYTES",
    "NATIVE_SINGLE_TIMEOUT_MS",
    "ZSTD_LEVEL",
    "add_embedded_files",
    "compress_model",
    "decode_embedded_files",
    "decompress_model",
    "embedded_file_form",
    "embedded_file_form_len",
    "embedded_model_name",
    "kicad_mmh3_128",
    "kicad_mmh3_128_file",
    "native_batch_timeout_ms",
    "native_single_timeout_ms",
    "original_model_name",
    "run_materialize_batch",
]
