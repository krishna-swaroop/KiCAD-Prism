"""KiCad design block files: read an uploaded archive, write the metadata file.

A KiCad design block library is a directory ``<lib>.kicad_blocks``. Each block
in it is a directory ``<name>.kicad_block`` that holds ``<name>.kicad_sch``, an
optional ``<name>.kicad_pcb`` and ``<name>.json`` (``description``,
``keywords``, ``fields``). KiCad finds a block by these file names, so the names
here follow KiCad's rules exactly.

Archives are read in memory and never extracted, so an entry name can not
write outside a directory.
"""

from __future__ import annotations

from dataclasses import dataclass, field
import io
import json
import re
from typing import Any
import zipfile
import zlib

from app.core import errors
from app.services.kicad_library_reader import form_end, form_starts

LIBRARY_SUFFIX = ".kicad_blocks"
BLOCK_SUFFIX = ".kicad_block"

MAX_ARCHIVE_ENTRIES = 2000
MAX_ARCHIVE_BYTES = 64 * 1024 * 1024
MAX_NAME_LENGTH = 128

# KiCad refuses ':' and line breaks in a library item name, and file-name
# characters in a block's directory name (``LIB_ID::isLegalChar``). '/' and the
# Windows reserved characters would break the directory on some platform.
_ILLEGAL_NAME_CHARS = frozenset(':\\/<>"|?*')
_LIBRARY_RE = re.compile(r"^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$")


class DesignBlockFormatError(errors.BadRequest, ValueError):
    """An archive or name that is not a valid KiCad design block (400)."""

    code = "invalid_design_block"


@dataclass(frozen=True)
class BlockFiles:
    """One design block as KiCad stores it."""

    name: str
    schematic: bytes
    board: bytes | None = None
    description: str = ""
    keywords: str = ""
    fields: dict[str, str] = field(default_factory=dict)


def check_block_name(name: str) -> str:
    """``name`` when KiCad accepts it as a block name, else ``DesignBlockFormatError``."""
    if not name or name != name.strip() or name in {".", ".."} or len(name) > MAX_NAME_LENGTH:
        raise DesignBlockFormatError(f"Invalid design block name: {name!r}")
    if any(ch in _ILLEGAL_NAME_CHARS or ord(ch) < 32 for ch in name):
        raise DesignBlockFormatError(f"Invalid character in design block name: {name!r}")
    return name


def check_library_name(library: str) -> str:
    """``library`` when it is a valid Prism block library name, else ``DesignBlockFormatError``.

    The name becomes part of a KiCad library nickname and of a directory name,
    so it is restricted to letters, digits, ``_`` and ``-``.
    """
    if not _LIBRARY_RE.match(library or ""):
        raise DesignBlockFormatError(
            "Library names use letters, digits, '_' and '-', start with a letter or digit, and have at most 64 characters"
        )
    return library


def parse_metadata(raw: bytes) -> tuple[str, str, dict[str, str]]:
    """``(description, keywords, fields)`` from a block's ``.json``."""
    try:
        data = json.loads(raw.decode("utf-8")) if raw.strip() else {}
    except (UnicodeDecodeError, json.JSONDecodeError) as exc:
        raise DesignBlockFormatError(f"Design block metadata is not valid JSON: {exc}") from exc
    if not isinstance(data, dict):
        raise DesignBlockFormatError("Design block metadata must be a JSON object")
    raw_fields = data.get("fields") or {}
    if not isinstance(raw_fields, dict):
        raise DesignBlockFormatError("Design block metadata 'fields' must be an object")
    return (
        str(data.get("description") or ""),
        str(data.get("keywords") or ""),
        {str(key): str(value) for key, value in raw_fields.items()},
    )


def metadata_json(description: str, keywords: str, fields: dict[str, str]) -> bytes:
    """The ``.json`` file KiCad reads for a block, in KiCad's key order."""
    document: dict[str, Any] = {"description": description, "keywords": keywords, "fields": dict(fields)}
    return (json.dumps(document, indent=2, ensure_ascii=False) + "\n").encode("utf-8")


def _check_kicad_file(name: str, payload: bytes, root_form: str) -> bytes:
    """``payload`` unchanged when it is one complete ``(root_form …)`` form."""
    try:
        text = payload.decode("utf-8").strip()
    except UnicodeDecodeError:
        text = ""
    if not form_starts(root_form).match(text) or form_end(text, 0) != len(text):
        raise DesignBlockFormatError(f"{name} is not a complete KiCad {root_form} file")
    return payload


def read_archive(payload: bytes) -> tuple[str, list[BlockFiles]]:
    """The library name found in a zip archive (``""`` when none) and its blocks.

    The archive holds one ``.kicad_blocks`` library or one or more
    ``.kicad_block`` directories, at the top or under one wrapping directory.
    """
    try:
        archive = zipfile.ZipFile(io.BytesIO(payload))
    except zipfile.BadZipFile as exc:
        raise DesignBlockFormatError("Upload a zip archive of a .kicad_blocks library or a .kicad_block") from exc
    entries = [info for info in archive.infolist() if not info.is_dir()]
    if len(entries) > MAX_ARCHIVE_ENTRIES:
        raise DesignBlockFormatError("The archive has too many files")
    if sum(info.file_size for info in entries) > MAX_ARCHIVE_BYTES:
        raise DesignBlockFormatError("The archive is too large")

    library = ""
    files: dict[str, dict[str, bytes]] = {}
    for info in entries:
        parts = [part for part in info.filename.replace("\\", "/").split("/") if part]
        block_index = next((i for i, part in enumerate(parts) if part.endswith(BLOCK_SUFFIX)), -1)
        if block_index < 0 or block_index != len(parts) - 2:
            continue
        for part in parts[:block_index]:
            if part.endswith(LIBRARY_SUFFIX):
                found = part[: -len(LIBRARY_SUFFIX)]
                if library and found != library:
                    raise DesignBlockFormatError("The archive holds more than one design block library")
                library = found
        block = parts[block_index][: -len(BLOCK_SUFFIX)]
        block_files = files.setdefault(block, {})
        if parts[-1] in block_files:
            raise DesignBlockFormatError(f"The archive holds {block}{BLOCK_SUFFIX}/{parts[-1]} twice")
        try:
            block_files[parts[-1]] = archive.read(info)
        except (zipfile.BadZipFile, RuntimeError, NotImplementedError, EOFError, zlib.error) as exc:
            # A bad checksum, an encrypted entry or an unknown compression.
            raise DesignBlockFormatError(f"Can not read {info.filename} from the archive: {exc}") from exc

    if not files:
        raise DesignBlockFormatError("The archive holds no .kicad_block directory")
    if len({name.lower() for name in files}) != len(files):
        raise DesignBlockFormatError("The archive holds design blocks whose names differ only in case")
    blocks: list[BlockFiles] = []
    for name in sorted(files):
        check_block_name(name)
        contents = files[name]
        schematic = contents.get(f"{name}.kicad_sch")
        if schematic is None:
            raise DesignBlockFormatError(f"Design block {name!r} has no {name}.kicad_sch")
        board = contents.get(f"{name}.kicad_pcb")
        description, keywords, fields = parse_metadata(contents.get(f"{name}.json", b""))
        blocks.append(
            BlockFiles(
                name=name,
                schematic=_check_kicad_file(f"{name}.kicad_sch", schematic, "kicad_sch"),
                board=_check_kicad_file(f"{name}.kicad_pcb", board, "kicad_pcb") if board is not None else None,
                description=description,
                keywords=keywords,
                fields=fields,
            )
        )
    return library, blocks


def check_schematic(payload: bytes) -> bytes:
    return _check_kicad_file("The schematic", payload, "kicad_sch")


def check_board(payload: bytes) -> bytes:
    return _check_kicad_file("The board", payload, "kicad_pcb")


__all__ = [
    "BLOCK_SUFFIX",
    "LIBRARY_SUFFIX",
    "BlockFiles",
    "DesignBlockFormatError",
    "check_block_name",
    "check_board",
    "check_library_name",
    "check_schematic",
    "metadata_json",
    "parse_metadata",
    "read_archive",
]
