"""A bounded on-disk cache of files named by an immutable key.

Derived bytes that are expensive to build and identical for the same inputs (a
gzipped viewer source list, a rewritten placement asset) are published once
under ``KICAD_PROJECTS_ROOT/.kicad-prism/<name>``. That is where Nginx's
``/_protected_projects/`` location reads, so a hit is handed to
``accel_file_response`` and streamed from disk without the API process reading it.

A key must name everything that decides the bytes: an entry is never updated, only
published whole (written aside, then renamed into place) and eventually evicted.
Hits touch the file, and a publish that leaves the cache over its entry or byte
bound evicts the least recently used entries first.
"""

from __future__ import annotations

import hashlib
import json
import logging
import os
import threading
import time
from dataclasses import dataclass
from pathlib import Path
from typing import Any, Mapping

from app.core.config import settings

logger = logging.getLogger(__name__)

#: Writes and renames left by a process that died are removed after this long.
_STAGING_STALE_SECONDS = 600.0
_META_SUFFIX = ".meta"
#: Build locks for ``building``: a fixed set, so the table stays bounded.
_BUILD_LOCKS = tuple(threading.Lock() for _ in range(16))


@dataclass(frozen=True)
class CacheEntry:
    """A published file and the metadata stored beside it."""

    path: Path
    meta: Mapping[str, Any]


class DiskFileCache:
    """Files under one directory, bounded by entry count and total bytes."""

    def __init__(self, name: str, *, max_entries: int, max_bytes: int, suffix: str = ".bin") -> None:
        self._name = name
        self._max_entries = max_entries
        self._max_bytes = max_bytes
        self._suffix = suffix
        self._prune_lock = threading.Lock()
        self._unwritable_logged = False

    @property
    def root(self) -> Path:
        return Path(settings.KICAD_PROJECTS_ROOT).expanduser() / ".kicad-prism" / self._name

    @staticmethod
    def key_for(*parts: object) -> str:
        """A key naming ``parts``; JSON keeps ``("a", "bc")`` apart from ``("ab", "c")``."""

        encoded = json.dumps(list(parts), separators=(",", ":"), sort_keys=True, default=str)
        return hashlib.sha256(encoded.encode("utf-8")).hexdigest()

    def _file(self, key: str) -> Path:
        return self.root / f"{key}{self._suffix}"

    def get(self, key: str) -> CacheEntry | None:
        """The published entry for ``key`` (touched, so it stays recent), or ``None``."""

        path = self._file(key)
        try:
            meta = json.loads(path.with_name(path.name + _META_SUFFIX).read_text(encoding="utf-8"))
            os.stat(path)
            os.utime(path, None)
        except (OSError, ValueError):
            return None
        return CacheEntry(path, meta if isinstance(meta, dict) else {})

    def put(self, key: str, data: bytes, meta: Mapping[str, Any] | None = None) -> CacheEntry:
        """Publish ``data`` for ``key``. The metadata lands first, so a visible file always has it."""

        root = self.root
        root.mkdir(parents=True, exist_ok=True)
        path = self._file(key)
        stamp = f"{os.getpid()}.{threading.get_ident()}"
        staged = path.with_name(f".{path.name}.{stamp}.part")
        staged_meta = path.with_name(f".{path.name}{_META_SUFFIX}.{stamp}.part")
        values = dict(meta or {})
        try:
            staged_meta.write_text(json.dumps(values, separators=(",", ":")), encoding="utf-8")
            staged.write_bytes(data)
            os.replace(staged_meta, path.with_name(path.name + _META_SUFFIX))
            os.replace(staged, path)
        finally:
            staged.unlink(missing_ok=True)
            staged_meta.unlink(missing_ok=True)
        self.prune(keep=path)
        return CacheEntry(path, values)

    def publish_failed(self, error: OSError) -> None:
        """Note that the cache cannot be written (read-only or full disk), once; callers serve what they built.

        Nothing is retried or disabled: the next request tries again, and a
        cache that works again is used again.
        """

        if self._unwritable_logged:
            return
        self._unwritable_logged = True
        logger.warning(
            "The %s cache under %s cannot be written (%s); answers are served uncached.",
            self._name, self.root, error,
        )

    def building(self, key: str) -> threading.Lock:
        """The lock to hold while building ``key``, so concurrent requests build it once.

        Keys share a fixed set of locks: two keys may wait on each other, never deadlock.
        """

        return _BUILD_LOCKS[int(key[:8], 16) % len(_BUILD_LOCKS)]

    def prune(self, *, keep: Path | None = None) -> None:
        """Remove stale staging files, then the least recently used entries past either bound."""

        if not self._prune_lock.acquire(blocking=False):
            return
        try:
            self._prune(keep)
        finally:
            self._prune_lock.release()

    def _prune(self, keep: Path | None) -> None:
        now = time.time()
        entries: list[tuple[float, int, Path]] = []
        total = 0
        try:
            scan = list(os.scandir(self.root))
        except OSError:
            return
        for item in scan:
            try:
                stat = item.stat(follow_symlinks=False)
            except OSError:
                continue
            if item.name.startswith("."):
                if item.name.endswith(".part") and now - stat.st_mtime >= _STAGING_STALE_SECONDS:
                    Path(item.path).unlink(missing_ok=True)
                continue
            if item.name.endswith(_META_SUFFIX):
                total += stat.st_size
                continue
            entries.append((stat.st_mtime, stat.st_size, Path(item.path)))
            total += stat.st_size
        if len(entries) <= self._max_entries and total <= self._max_bytes:
            return
        entries.sort(key=lambda entry: entry[0])
        remaining = len(entries)
        for _mtime, size, path in entries:
            if remaining <= self._max_entries and total <= self._max_bytes:
                break
            if keep is not None and path == keep:
                continue
            path.unlink(missing_ok=True)
            path.with_name(path.name + _META_SUFFIX).unlink(missing_ok=True)
            remaining -= 1
            total -= size


__all__ = ["CacheEntry", "DiskFileCache"]
