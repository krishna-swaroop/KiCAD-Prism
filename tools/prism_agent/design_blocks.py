"""Install Prism's released design blocks into KiCad.

KiCad 10's Plugin and Content Manager can not install design blocks (only
KiCad 11 can), so the agent does it: it downloads every released block into a
local ``.kicad_blocks`` library per Prism library and registers each library in
KiCad's global ``design-block-lib-table`` as ``Prism_<library>``. That nickname
is what KiCad writes into a placed block's group (``lib_id``), so Prism can tell
which projects use which block.

Verified on KiCad 10.0.8:

* KiCad keeps rows an external program wrote to the table, on exit and when the
  user presses OK in the library dialog.
* KiCad reads the table at start. A new library appears after a restart. A new
  or changed block in a known library appears after a restart, or after
  Preferences -> Manage Design Block Libraries -> OK.

The local copy belongs to the agent: anything in it that Prism no longer
releases is removed. Rows of other libraries in the table are never touched.
"""

from __future__ import annotations

import hashlib
import json
import os
import re
import shutil
import sys
import tempfile
import threading
from pathlib import Path
from typing import Callable, Iterable
from urllib.parse import urlsplit

from . import remote_library

TABLE_NAME = "design-block-lib-table"
MANIFEST_NAME = ".prism-blocks.json"
_FILE_SUFFIX = {"schematic": "kicad_sch", "board": "kicad_pcb", "metadata": "json"}
# What the server may send. Its names become paths on this computer, so an
# answer outside these rules is refused before any file changes.
_NICKNAME = re.compile(r"Prism_[A-Za-z0-9][A-Za-z0-9_-]{0,63}")
_SHA256 = re.compile(r"[0-9a-f]{64}")
_BAD_NAME_CHARS = re.compile(r'[\\/:<>"|?*\x00-\x1f]')
# The agent answers requests on several threads; two syncs at once would share
# the table and the library directories.
_SYNC_LOCK = threading.Lock()


class DesignBlockSyncError(Exception):
    """The sync could not finish, with a reason worth showing."""


def data_root() -> Path:
    """Where the agent keeps the libraries it installs, per OS convention."""
    if sys.platform == "win32":
        base = Path(os.environ.get("LOCALAPPDATA") or Path.home() / "AppData" / "Local")
    elif sys.platform == "darwin":
        base = Path.home() / "Library" / "Application Support"
    else:
        base = Path(os.environ.get("XDG_DATA_HOME") or Path.home() / ".local" / "share")
    return base / "prism" / "design-blocks"


def server_dir(server_url: str, root: Path | None = None) -> Path:
    """One directory per Prism server, so two servers never share a library."""
    parts = urlsplit(server_url)
    readable = re.sub(r"[^A-Za-z0-9._-]+", "_", f"{parts.hostname or 'server'}_{parts.port or ''}{parts.path}").strip("_")
    # Two URLs can give the same readable part; the digest keeps them apart.
    digest = hashlib.sha256(server_url.rstrip("/").encode("utf-8")).hexdigest()[:12]
    return (root or data_root()) / f"{readable}-{digest}"


def _is_under(uri: str, owned: Path) -> bool:
    return bool(uri) and Path(uri).resolve().is_relative_to(owned.resolve())


# -- KiCad library table -------------------------------------------------------


def _lib_forms(text: str) -> list[tuple[int, int]]:
    """``(start, end)`` of every top-level ``(lib …)`` form, quote-aware."""
    spans: list[tuple[int, int]] = []
    depth = 0
    start = -1
    in_string = False
    escaped = False
    for index, char in enumerate(text):
        if in_string:
            if escaped:
                escaped = False
            elif char == "\\":
                escaped = True
            elif char == '"':
                in_string = False
            continue
        if char == '"':
            in_string = True
        elif char == "(":
            depth += 1
            if depth == 2 and re.match(r"\(lib[\s(]", text[index:index + 5]):
                start = index
        elif char == ")":
            if depth == 2 and start >= 0:
                spans.append((start, index + 1))
                start = -1
            depth -= 1
    return spans


def _field(form: str, name: str) -> str:
    match = re.search(r"\(" + name + r'\s+"((?:\\.|[^"\\])*)"\)', form)
    if match:
        return match.group(1).replace('\\"', '"').replace("\\\\", "\\")
    match = re.search(r"\(" + name + r"\s+([^\s()]+)\)", form)
    return match.group(1) if match else ""


def _quote(value: str) -> str:
    return '"' + value.replace("\\", "\\\\").replace('"', '\\"') + '"'


def _row(nickname: str, uri: Path) -> str:
    return (
        f"(lib (name {_quote(nickname)})(type \"KiCad\")(uri {_quote(str(uri))})"
        f"(options \"\")(descr \"Prism design blocks\"))"
    )


def _read_table(table: Path) -> str:
    return table.read_text(encoding="utf-8") if table.is_file() else "(design_block_lib_table\n  (version 7)\n)\n"


def check_nicknames(table: Path, nicknames: set[str], owned: Path) -> None:
    """Refuse nicknames that a row outside ``owned`` already uses.

    KiCad does not load a table with two rows of the same nickname, and the
    other row is not ours to change.
    """
    text = _read_table(table)
    for start, end in _lib_forms(text):
        form = text[start:end]
        nickname = _field(form, "name")
        uri = _field(form, "uri")
        if nickname in nicknames and not _is_under(uri, owned):
            raise DesignBlockSyncError(
                f"KiCad already has a design block library named {nickname} at {uri}. "
                "Remove or rename it in Preferences > Manage Design Block Libraries, then sync again."
            )


def update_table(table: Path, wanted: dict[str, Path], owned: Path) -> list[str]:
    """Make the table list exactly ``wanted`` among the rows under ``owned``.

    ``wanted`` maps nickname to library directory. A row whose ``uri`` is under
    ``owned`` is the agent's: it is kept, rewritten or dropped to match. Every
    other row stays byte for byte. Returns the nicknames that were added, which
    KiCad shows only after a restart.
    """
    check_nicknames(table, set(wanted), owned)
    text = _read_table(table)
    present: set[str] = set()
    last_end = 0
    pieces: list[str] = []
    for start, end in _lib_forms(text):
        form = text[start:end]
        uri = _field(form, "uri")
        nickname = _field(form, "name")
        mine = _is_under(uri, owned)
        pieces.append(text[last_end:start])
        last_end = end
        if not mine:
            pieces.append(form)
            continue
        if nickname in wanted and nickname not in present:
            present.add(nickname)
            pieces.append(_row(nickname, wanted[nickname]))
        else:
            # Drop the row together with its own line.
            if pieces[-1].endswith("  "):
                pieces[-1] = pieces[-1].rstrip(" ")
            if text[end:end + 1] == "\n":
                last_end = end + 1
    tail = text[last_end:]
    added = [nickname for nickname in sorted(wanted) if nickname not in present]
    closing = tail.rstrip().rfind(")")
    if closing < 0:
        raise DesignBlockSyncError(f"{table} is not a KiCad library table")
    new_rows = "".join(f"  {_row(nickname, wanted[nickname])}\n" for nickname in added)
    body = "".join(pieces) + tail[:closing]
    if new_rows and not body.endswith("\n"):
        body += "\n"
    result = body + new_rows + tail[closing:]
    if result != text:
        _write_atomic(table, result.encode("utf-8"))
    return added


def _write_atomic(path: Path, payload: bytes) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile(dir=path.parent, delete=False, prefix=f".{path.name}.") as handle:
        handle.write(payload)
    os.replace(handle.name, path)


# -- local libraries -----------------------------------------------------------


Fetch = Callable[[str, str, str], bytes]


def _sha256(payload: bytes) -> str:
    return hashlib.sha256(payload).hexdigest()


def _check_libraries(libraries: list[dict]) -> None:
    """Refuse a server answer whose names are not safe single path components."""
    for library in libraries:
        nickname = str(library.get("kicad_nickname") or "")
        if not _NICKNAME.fullmatch(nickname):
            raise DesignBlockSyncError(f"Prism sent an invalid library name: {nickname!r}")
        for block in library.get("blocks") or []:
            name = str(block.get("name") or "")
            if not name or name.startswith(".") or _BAD_NAME_CHARS.search(name):
                raise DesignBlockSyncError(f"Prism sent an invalid design block name: {name!r}")
            files = block.get("files") or {}
            if (
                not block.get("block_id") or not block.get("revision_id")
                or set(files) - set(_FILE_SUFFIX)
                or not _SHA256.fullmatch(str(files.get("schematic") or ""))
                or any(sha256 and not _SHA256.fullmatch(str(sha256)) for sha256 in files.values())
            ):
                raise DesignBlockSyncError(f"Prism sent an incomplete entry for design block {name}")


def _installed_intact(directory: Path, name: str, files: dict) -> bool:
    """Whether the block directory holds exactly the expected files."""
    expected = {f"{name}.{_FILE_SUFFIX[kind]}": sha256 for kind, sha256 in files.items() if sha256}
    try:
        present = {entry.name: entry for entry in directory.iterdir()}
        return set(present) == set(expected) and all(
            _sha256(present[filename].read_bytes()) == sha256 for filename, sha256 in expected.items()
        )
    except OSError:
        return False


def _replace_dir(staging: Path, target: Path) -> None:
    """Put ``staging`` at ``target``; the old ``target`` stays until that works."""
    if not target.exists():
        staging.rename(target)
        return
    backup = Path(tempfile.mkdtemp(dir=target.parent, prefix=f".{target.name}.old."))
    backup.rmdir()
    target.rename(backup)
    try:
        staging.rename(target)
    except OSError:
        backup.rename(target)
        raise
    shutil.rmtree(backup, ignore_errors=True)


def _install_library(directory: Path, blocks: Iterable[dict], fetch: Fetch) -> dict[str, int]:
    """Make ``directory`` hold exactly ``blocks``; download only files that changed."""
    directory.mkdir(parents=True, exist_ok=True)
    manifest_path = directory / MANIFEST_NAME
    try:
        installed = json.loads(manifest_path.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        installed = {}
    counts = {"updated": 0, "removed": 0}
    current: dict[str, dict] = {}
    for block in blocks:
        name = str(block["name"])
        files = dict(block.get("files") or {})
        current[name] = {"revision_id": block["revision_id"], "files": files}
        target = directory / f"{name}.kicad_block"
        if installed.get(name) == current[name] and _installed_intact(target, name, files):
            continue
        staging = Path(tempfile.mkdtemp(dir=directory, prefix=f".{name}.new."))
        try:
            for kind, sha256 in files.items():
                if not sha256:
                    continue
                payload = fetch(str(block["block_id"]), str(block["revision_id"]), kind)
                if _sha256(payload) != sha256:
                    raise DesignBlockSyncError(f"Design block {name}: the downloaded {kind} file does not match Prism")
                (staging / f"{name}.{_FILE_SUFFIX[kind]}").write_bytes(payload)
            _replace_dir(staging, target)
        finally:
            shutil.rmtree(staging, ignore_errors=True)
        counts["updated"] += 1
    for entry in directory.iterdir():
        if entry.is_dir() and entry.name.endswith(".kicad_block") and entry.name[: -len(".kicad_block")] not in current:
            shutil.rmtree(entry)
            counts["removed"] += 1
    if installed != current:
        _write_atomic(manifest_path, json.dumps(current, indent=2, sort_keys=True).encode("utf-8"))
    return counts


def sync(
    server_url: str,
    libraries: list[dict],
    fetch: Fetch,
    *,
    config_dir: Path | None = None,
    root: Path | None = None,
) -> dict:
    """Install ``libraries`` (the server's ``/released`` answer) and register them in KiCad.

    ``fetch(block_id, revision_id, kind)`` returns one file's bytes.
    """
    with _SYNC_LOCK:
        return _sync(server_url, libraries, fetch, config_dir, root)


def _sync(server_url: str, libraries: list[dict], fetch: Fetch, config_dir: Path | None, root: Path | None) -> dict:
    _check_libraries(libraries)
    config_dir = config_dir or remote_library.kicad_config_dir(remote_library._pinned_kicad_command())
    if config_dir is None:
        raise DesignBlockSyncError("Couldn't find a KiCad configuration. Run KiCad once first.")
    owned = server_dir(server_url, root)
    # Check before any file changes, so a refused sync leaves no trace.
    check_nicknames(config_dir / TABLE_NAME, {str(library["kicad_nickname"]) for library in libraries}, owned)
    owned.mkdir(parents=True, exist_ok=True)
    wanted: dict[str, Path] = {}
    updated = removed = 0
    for library in libraries:
        nickname = str(library["kicad_nickname"])
        directory = owned / f"{nickname}.kicad_blocks"
        counts = _install_library(directory, library.get("blocks") or [], fetch)
        updated += counts["updated"]
        removed += counts["removed"]
        wanted[nickname] = directory.resolve()
    for entry in owned.iterdir():
        if entry.is_dir() and entry.name.endswith(".kicad_blocks") and entry.resolve() not in wanted.values():
            shutil.rmtree(entry)
    added = update_table(config_dir / TABLE_NAME, wanted, owned)
    return {
        "kicad_version": config_dir.name,
        "libraries": sorted(wanted),
        "added_libraries": added,
        "updated_blocks": updated,
        "removed_blocks": removed,
        "restart_required": bool(added),
    }


__all__ = ["DesignBlockSyncError", "data_root", "server_dir", "sync", "update_table"]
