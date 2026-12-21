"""The engineering BOM of /api/projects (ADR scripting-and-mcp §3.8).

The route reads the revision's semantic index and serves the same grouped BOM
the UI computes (`frontend/src/lib/engineering-bom.ts`). Both sides are held to
`fixtures/bom/`, so an API client and a person see one answer.

The project lookup is role-aware. The index is read and parsed in a worker
thread: it is the multi-megabyte bundle member, and the event loop must not
inflate it.
"""

from __future__ import annotations

import asyncio
from collections import OrderedDict
import hashlib
import json
from pathlib import Path
import threading
from typing import Any, Literal, Optional

from fastapi import APIRouter, Depends, Query, Request, Response
from pydantic import BaseModel

from app.api._helpers import PINNED_CACHE_CONTROL, etag_matches, get_project_for_role_or_404
from app.api.pagination import MAX_LIMIT, decode_cursor, page_key, paged
from app.core.errors import caller_errors
from app.core.security import AuthenticatedUser, require_viewer
from app.services import bom_default_preset, semantic_index_bundle
from app.services.mcp.compact_core import bom_populated
from app.services.design_bundle.errors import DesignDataFailed
from app.services.design_query import revision as design_revision
from app.services.design_query.bom import build_bom

router = APIRouter(dependencies=[Depends(require_viewer)])

_BOM_CACHE_MAX = 128
_BOM_CACHE: "OrderedDict[tuple[str, str, str], dict[str, Any]]" = OrderedDict()
_BOM_CACHE_LOCK = threading.Lock()


class BomLineOut(BaseModel):
    key: str
    quantity: int
    references: list[str]
    fields: dict[str, str]


class BomPresetColumnOut(BaseModel):
    field: str
    label: str


class BomPresetOut(BaseModel):
    """The organization BOM preset the project's Release Studio defaults to: what a BOM table prints."""

    name: str
    columns: list[BomPresetColumnOut]
    #: Labels of the columns with a value on some line of the whole BOM, whatever page ``lines`` is.
    populated: list[str] = []
    #: The item number of the first line in ``lines`` (``${ITEM_NUMBER}``).
    firstItem: int = 1


class BomOut(BaseModel):
    #: The commit read: the one requested, or the checkout's HEAD resolved to
    #: its full id, so a caller can pin later reads to it.
    commit: Optional[str]
    #: The bundle's design revision key.
    designKey: str
    columns: list[str]
    lines: list[BomLineOut]
    #: Every line of the revision at this assembly filter, whatever page ``lines`` is.
    totalLines: Optional[int] = None
    #: With ``limit``: send it back as ``cursor`` for the next page; null on the last one.
    nextCursor: Optional[str] = None
    #: The organization preset this project's BOM follows; null when its default is not one.
    preset: Optional[BomPresetOut] = None


def _read_index(path: Path) -> dict[str, Any]:
    return json.loads(Path(path).read_text(encoding="utf-8"))


def _cached_bom(design_key: str, generator_digest: str, assembly: str) -> dict[str, Any] | None:
    key = (design_key, generator_digest, assembly)
    with _BOM_CACHE_LOCK:
        cached = _BOM_CACHE.get(key)
        if cached is None:
            return None
        _BOM_CACHE.move_to_end(key)
        return cached


def _store_bom(design_key: str, generator_digest: str, assembly: str, bom: dict[str, Any]) -> None:
    key = (design_key, generator_digest, assembly)
    with _BOM_CACHE_LOCK:
        _BOM_CACHE[key] = bom
        _BOM_CACHE.move_to_end(key)
        while len(_BOM_CACHE) > _BOM_CACHE_MAX:
            _BOM_CACHE.popitem(last=False)


def _bom_etag(
    design_key: str, generator_digest: str, resolved_commit: str, assembly: str, page: str = "", preset: str = ""
) -> str:
    material = f"{design_key}:{generator_digest}:{resolved_commit}:{assembly}" + (f":{page}" if page else "")
    material += f":preset={preset}" if preset else ""
    digest = hashlib.sha256(material.encode("utf-8")).hexdigest()[:32]
    return f'"bom-{digest}"'


def clear_bom_cache() -> None:
    with _BOM_CACHE_LOCK:
        _BOM_CACHE.clear()


@router.get("/{project_id}/bom", response_model=BomOut)
async def get_project_bom(
    project_id: str,
    request: Request,
    response: Response,
    commit: Optional[str] = Query(default=None),
    assembly: Literal["all", "assembly"] = Query(default="all"),
    limit: Optional[int] = Query(default=None, ge=1, le=MAX_LIMIT),
    cursor: Optional[str] = Query(default=None, max_length=512),
    user: AuthenticatedUser = Depends(require_viewer),
):
    """The grouped BOM; ``limit`` and ``cursor`` (``nextCursor``) page its lines, and are opt-in."""
    requested_commit = commit
    page = page_key(limit, cursor)
    cache_control = (
        PINNED_CACHE_CONTROL
        if design_revision.is_full_sha(requested_commit)
        else "private, no-cache"
    )

    def _load() -> tuple[str, Optional[BomOut], dict[str, str]]:
        project = get_project_for_role_or_404(project_id, user.role)
        resolved_commit = design_revision.resolve(project, requested_commit)
        read = semantic_index_bundle.ready(str(project.id), resolved_commit)
        if not read.ready(semantic_index_bundle.MEMBER):
            raise DesignDataFailed(
                [semantic_index_bundle.MEMBER],
                "this project has no semantic index",
            )
        design_key = str(read.opened.revision_key)
        generator_digest = str(getattr(read.opened, "generator_digest", "") or "")
        preset = bom_default_preset.for_project(project, resolved_commit)
        preset_key = json.dumps(preset, sort_keys=True, separators=(",", ":")) if preset else ""
        etag = _bom_etag(design_key, generator_digest, resolved_commit, assembly, page, preset_key)
        extra_headers = read.response_headers()
        if etag_matches(request, etag):
            return etag, None, extra_headers
        bom = _cached_bom(design_key, generator_digest, assembly)
        if bom is None:
            path, _key = semantic_index_bundle.artifact(read)
            bom = build_bom(_read_index(path).get("components") or [], assembly)
            _store_bom(design_key, generator_digest, assembly, bom)
        shown_preset = (
            {**preset, "populated": bom_populated(bom["lines"], preset), "firstItem": 1} if preset else None
        )
        if not page:
            return etag, BomOut(commit=resolved_commit, designKey=design_key, preset=shown_preset, **bom), extra_headers
        scope = f"bom:{design_key}:{assembly}"
        lines, next_cursor = paged(bom["lines"], limit=limit, cursor=cursor, scope=scope)
        if shown_preset:
            shown_preset["firstItem"] = (decode_cursor(cursor, scope) if cursor else 0) + 1
        shown = {**bom, "lines": lines, "totalLines": len(bom["lines"]), "nextCursor": next_cursor}
        return etag, BomOut(commit=resolved_commit, designKey=design_key, preset=shown_preset, **shown), extra_headers

    with caller_errors((ValueError, 400), (RuntimeError, 503)):
        etag, payload, extra_headers = await asyncio.to_thread(_load)

    headers = {**extra_headers, "ETag": etag, "Cache-Control": cache_control}
    if payload is None:
        return Response(status_code=304, headers=headers)
    response.headers.update(headers)
    return payload
