"""The directory of kept layout answers: one per binary, bounded in total.

``prism-kicad layout --cache-dir`` writes an entry through a temporary file and
renews its modification time on every hit (cli-spec.md §5.11). It evicts
nothing, so this module does: entries live in ``<root>/<binary digest>/``, a new
binary starts an empty directory, and ``trim`` removes the least recently used
files of every binary until the total is under the cap.

An entry may be removed while a query reads it. The query then finds no entry,
or a document without its picture, and computes the answer again; it never sees
half of one. Two processes may trim at once: a file that is already gone is
skipped.
"""

from __future__ import annotations

import logging
import os
import re
import threading
import time
from pathlib import Path

from app.core.config import settings
from app.services.design_bundle import cli

logger = logging.getLogger(__name__)

_DIGEST = re.compile(r"^[0-9a-f]{64}$")
_ENTRY = re.compile(r"^layout-[0-9a-f]{64}\.(json|png)$")
_TEMPORARY = re.compile(r"^layout-[0-9a-f]{64}\.(json|png)\.\d+\.tmp$")
#: An abandoned temporary file is one no query can still be writing.
TEMPORARY_MAX_AGE_SECONDS = 3600
#: A trim goes below the cap by this much, so that the next answer does not start another.
TRIM_TO = 0.8
#: This process looks again once its answers may have added this share of the cap, or after this long.
CHECK_SHARE = 0.05
CHECK_SECONDS = 600.0

_lock = threading.Lock()
_added_bytes = 0
_checked_at: float | None = None


def root() -> Path:
    return Path(settings.KICAD_PROJECTS_ROOT).expanduser() / ".kicad-prism" / "layout-cache"


def directory() -> Path | None:
    """Where this binary keeps its answers; ``None`` when none are kept."""

    if settings.PRISM_LAYOUT_CACHE_MAX_BYTES <= 0:
        return None
    return root() / cli.binary_digest()


def _entries() -> tuple[list[tuple[float, int, str]], list[Path]]:
    """``(modified, bytes, path)`` of every kept file, and the directories they are in."""

    files: list[tuple[float, int, str]] = []
    directories: list[Path] = []
    try:
        found = list(os.scandir(root()))
    except OSError:
        return files, directories
    stale = time.time() - TEMPORARY_MAX_AGE_SECONDS
    for item in found:
        if not _DIGEST.match(item.name) or not item.is_dir(follow_symlinks=False):
            continue
        directories.append(Path(item.path))
        try:
            kept = list(os.scandir(item.path))
        except OSError:
            continue
        for entry in kept:
            try:
                status = entry.stat(follow_symlinks=False)
            except OSError:
                continue  # removed meanwhile
            if _ENTRY.match(entry.name):
                files.append((status.st_mtime, status.st_size, entry.path))
            elif _TEMPORARY.match(entry.name) and status.st_mtime < stale:
                _remove(entry.path)
    return files, directories


def _remove(path: str) -> bool:
    try:
        os.unlink(path)
    except FileNotFoundError:
        return True
    except OSError:
        logger.warning("layout cache: could not remove an entry", exc_info=True)
        return False
    return True


def trim(max_bytes: int | None = None) -> int:
    """Remove the least recently used entries once they total more than the cap; the bytes kept."""

    cap = settings.PRISM_LAYOUT_CACHE_MAX_BYTES if max_bytes is None else max_bytes
    files, directories = _entries()
    total = sum(size for _modified, size, _path in files)
    if total > cap:
        for _modified, size, path in sorted(files):
            if total <= cap * TRIM_TO:
                break
            if _remove(path):
                total -= size
    current = cli.binary_digest()
    for directory_ in directories:
        if directory_.name != current:
            try:
                directory_.rmdir()  # only an empty one goes
            except OSError:
                pass
    return total


def answered(answer_bytes: int) -> None:
    """Note an answer of ``answer_bytes``; now and then trim, in the background."""

    global _added_bytes, _checked_at
    cap = settings.PRISM_LAYOUT_CACHE_MAX_BYTES
    now = time.monotonic()
    with _lock:
        _added_bytes += answer_bytes
        due = _checked_at is None or now - _checked_at >= CHECK_SECONDS or _added_bytes >= cap * CHECK_SHARE
        if not due:
            return
        _added_bytes = 0
        _checked_at = now
    threading.Thread(target=_trim_quietly, name="layout-cache-trim", daemon=True).start()


def _trim_quietly() -> None:
    try:
        trim()
    except Exception:  # noqa: BLE001 - a cache that cannot be trimmed must not cost an answer
        logger.exception("layout cache: trim failed")


__all__ = ["answered", "directory", "root", "trim"]
