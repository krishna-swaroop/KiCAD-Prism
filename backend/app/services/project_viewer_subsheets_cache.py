"""The ``schematic/subsheets?include=content`` answer, gzipped once per revision on disk.

With every sheet's text inlined the answer is up to
:data:`~app.services.project_viewer_sources_bundle.MAX_INLINE_SUBSHEET_CONTENT_BYTES`
of JSON. Building it reads each sheet out of the bundle, decodes, serializes and
compresses it, and every client that had not seen the revision paid that again.
The gzip of the finished body is published under ``.kicad-prism/viewer-subsheets``
instead, named by the revision's bundle and the URLs the body carries, and a hit is
streamed from disk by Nginx (``accel_file_response``) without the API reading it.
"""

from __future__ import annotations

import gzip
import json
from pathlib import Path
from typing import Any, Callable, Optional

from app.services import file_service
from app.services.disk_file_cache import DiskFileCache

#: Bump when the body's shape changes; older entries are then never named again and age out.
CACHE_VERSION = "subsheets.a1"
MAX_ENTRIES = 64
MAX_BYTES = 512 * 1024 * 1024

_cache = DiskFileCache("viewer-subsheets", max_entries=MAX_ENTRIES, max_bytes=MAX_BYTES, suffix=".json.gz")


def gzipped_subsheets(
    bundle_id: str,
    project_id: str,
    commit: Optional[str],
    build: Callable[[], Optional[list[dict[str, str]]]],
) -> tuple[Optional[Path], Optional[list[dict[str, str]]]]:
    """``(path, files)``: the gzip file of ``{"files": ...}`` for this revision, built by ``build`` on a miss.

    ``bundle_id`` names the revision's bundle, which is a pure function of the
    tree; the project id and the commit as asked are in the key because the body
    carries per-file URLs made of both. A body is published only when every sheet
    carries its text: one the bundle could not give, or one past the size cap,
    leaves the answer to be built again, and then ``files`` holds it unpublished,
    as it does when the disk cannot be written.
    Both are ``None`` when ``build`` finds no schematic.
    """

    key = DiskFileCache.key_for(CACHE_VERSION, bundle_id, project_id, commit or "")
    entry = _cache.get(key)
    if entry is not None:
        return entry.path, None
    # Concurrent first requests for one revision build it once.
    with _cache.building(key):
        entry = _cache.get(key)
        if entry is not None:
            return entry.path, None
        files = build()
        if files is None:
            return None, None
        if not all("content" in item for item in files):
            return None, files
        try:
            return _cache.put(key, _gzip_json({"files": files})).path, None
        except OSError as error:
            # A read-only or full disk: answer from what was built.
            _cache.publish_failed(error)
            return None, files


def _gzip_json(payload: Any) -> bytes:
    body = json.dumps(payload, separators=(",", ":"), ensure_ascii=False).encode("utf-8")
    return gzip.compress(body, compresslevel=file_service.GZIP_COPY_LEVEL, mtime=0)
