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
from app.core.errors import caller_errors
from app.core.security import AuthenticatedUser, require_viewer
from app.services import semantic_index_bundle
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


class BomOut(BaseModel):
    #: The commit read: the one requested, or the checkout's HEAD resolved to
    #: its full id, so a caller can pin later reads to it.
    commit: Optional[str]
    #: The bundle's design revision key.
    designKey: str
    columns: list[str]
    lines: list[BomLineOut]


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


def _bom_etag(design_key: str, generator_digest: str, resolved_commit: str, assembly: str) -> str:
    material = f"{design_key}:{generator_digest}:{resolved_commit}:{assembly}"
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
    user: AuthenticatedUser = Depends(require_viewer),
):
    requested_commit = commit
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
        etag = _bom_etag(design_key, generator_digest, resolved_commit, assembly)
        extra_headers = read.response_headers()
        if etag_matches(request, etag):
            return etag, None, extra_headers
        cached = _cached_bom(design_key, generator_digest, assembly)
        if cached is not None:
            return etag, BomOut(commit=resolved_commit, designKey=design_key, **cached), extra_headers
        artifact = semantic_index_bundle.artifact(read)
        path, _key = artifact
        index = _read_index(path)
        bom = build_bom(index.get("components") or [], assembly)
        _store_bom(design_key, generator_digest, assembly, bom)
        return etag, BomOut(commit=resolved_commit, designKey=design_key, **bom), extra_headers

    with caller_errors((ValueError, 400), (RuntimeError, 503)):
        etag, payload, extra_headers = await asyncio.to_thread(_load)

    headers = {**extra_headers, "ETag": etag, "Cache-Control": cache_control}
    if payload is None:
        return Response(status_code=304, headers=headers)
    response.headers.update(headers)
    return payload
