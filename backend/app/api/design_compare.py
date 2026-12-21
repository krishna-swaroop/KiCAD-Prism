"""Design Comparison API."""

from __future__ import annotations

from datetime import datetime, timezone
import asyncio
import json
from pathlib import Path
import tempfile
import threading
from typing import Any, Optional

from fastapi import APIRouter, Depends, HTTPException, Request
from fastapi.responses import FileResponse, JSONResponse, Response
from pydantic import BaseModel, ConfigDict, Field

from app.api._helpers import (
    _accepts_gzip,
    _compressible,
    accel_file_response,
    etag_matches,
    get_project_for_role_or_404,
    gzip_served_path,
)
from app.core.errors import caller_errors
from app.core.security import AuthenticatedUser, require_viewer
from app.services import design_compare_service
from app.services.job_artifact_service import job_artifacts
from app.services.job_service import ACTIVE_STATUSES

router = APIRouter(dependencies=[Depends(require_viewer)])

_DEBUG_LOG_PATH = (
    Path(tempfile.gettempdir()) / "kicad-prism-design-comparison-debug.jsonl"
)
_DEBUG_LOG_LOCK = threading.Lock()
_DEBUG_LOG_MAX_BYTES = 8 * 1024 * 1024


class DesignCompareRequest(BaseModel):
    base: str = Field(..., description="Explicit base commit SHA")
    head: str = Field(..., description="Explicit compare commit SHA")
    include_unchanged: bool = Field(
        False,
        description="Include unchanged BOM rows in the comparison result",
    )
    semantic_only: bool = Field(
        False,
        description=(
            "Skip the fabrication (Gerber) plots and their image diff: the schematic, PCB, BOM, stackup and "
            "routing tabs only. The job completes in seconds and its fabrication domain is reported as skipped."
        ),
    )


class DesignCompareDebugEvent(BaseModel):
    session_id: str = Field(..., min_length=1, max_length=128)
    sequence: int = Field(..., ge=0)
    event: str = Field(..., min_length=1, max_length=160)
    timestamp: str = Field(..., max_length=64)
    payload: dict[str, Any] = Field(default_factory=dict)
    reset: bool = False


class DesignCompareDebugLogResponse(BaseModel):
    model_config = ConfigDict(extra="allow", populate_by_name=True)

    status: str
    path: str


class StartDesignCompareResponse(BaseModel):
    model_config = ConfigDict(extra="allow", populate_by_name=True)

    job_id: str


class DesignCompareSidecarRef(BaseModel):
    """One sidecar's manifest entry; the route adds its ``url``."""

    model_config = ConfigDict(extra="allow", populate_by_name=True)

    digest: Optional[str] = None
    sizeBytes: Optional[int] = None
    mediaType: Optional[str] = None
    url: Optional[str] = None


class DesignCompareResult(BaseModel):
    """A comparison result: the finished v2 manifest, or the partial tab document.

    The tabs themselves are ``prism-kicad``'s documents and are passed through
    untouched, so they stay ``dict`` and every key the models miss is allowed.
    """

    model_config = ConfigDict(extra="allow", populate_by_name=True)

    # ``schema`` shadows BaseModel's deprecated helper, so the wire name is an alias.
    schema_name: Optional[str] = Field(default=None, alias="schema")
    resultSchema: Optional[str] = None
    base: Optional[str | dict[str, Any]] = None
    head: Optional[str | dict[str, Any]] = None
    revisions: Optional[dict[str, Any]] = None
    readiness: Optional[dict[str, Any]] = None
    counts: Optional[dict[str, Any]] = None
    modes: Optional[dict[str, str]] = None
    sidecars: Optional[dict[str, DesignCompareSidecarRef]] = None
    files: Optional[dict[str, Any]] = None
    schematic: Optional[dict[str, Any]] = None
    pcb: Optional[dict[str, Any]] = None
    bom: Optional[dict[str, Any]] = None
    stackup: Optional[dict[str, Any]] = None
    routeMetrics: Optional[dict[str, Any]] = None
    projectDiff: Optional[dict[str, Any]] = None
    fabrication: Optional[dict[str, Any]] = None


class DeleteDesignCompareResponse(BaseModel):
    model_config = ConfigDict(extra="allow", populate_by_name=True)

    status: str


@router.post(
    "/{project_id}/design-compare/debug-log",
    response_model=DesignCompareDebugLogResponse,
    response_model_exclude_unset=True,
    summary="Append one comparison-view transition event to the debug log",
)
def append_design_compare_debug_log(
    project_id: str,
    request: DesignCompareDebugEvent,
    user: AuthenticatedUser = Depends(require_viewer),
):
    """Append one bounded JSONL transition event to the local temp log.

    This endpoint intentionally stores only the structured client payload and
    rotates a single temporary file. It exists to diagnose the combinatorial
    comparison-view transition paths without requiring users to transcribe the
    browser console.
    """

    get_project_for_role_or_404(project_id, user.role)
    record = {
        "serverTimestamp": datetime.now(timezone.utc).isoformat(),
        "projectId": project_id,
        "sessionId": request.session_id,
        "sequence": request.sequence,
        "event": request.event,
        "clientTimestamp": request.timestamp,
        "payload": request.payload,
    }
    encoded = json.dumps(record, separators=(",", ":"), default=str)
    if len(encoded.encode("utf-8")) > 128 * 1024:
        raise HTTPException(status_code=413, detail="Debug event is too large")

    with _DEBUG_LOG_LOCK:
        _DEBUG_LOG_PATH.parent.mkdir(parents=True, exist_ok=True)
        if request.reset or (
            _DEBUG_LOG_PATH.exists()
            and _DEBUG_LOG_PATH.stat().st_size >= _DEBUG_LOG_MAX_BYTES
        ):
            _DEBUG_LOG_PATH.write_text("", encoding="utf-8")
        with _DEBUG_LOG_PATH.open("a", encoding="utf-8") as handle:
            handle.write(encoded)
            handle.write("\n")

    return {"status": "logged", "path": str(_DEBUG_LOG_PATH)}


@router.post(
    "/{project_id}/design-compare",
    response_model=StartDesignCompareResponse,
    response_model_exclude_unset=True,
    summary="Queue a design comparison between two commits",
)
async def start_design_compare(
    project_id: str,
    request: DesignCompareRequest,
    user: AuthenticatedUser = Depends(require_viewer),
):
    def _start() -> str:
        get_project_for_role_or_404(project_id, user.role)
        return design_compare_service.start_design_compare_job(
            project_id,
            request.base,
            request.head,
            include_unchanged=request.include_unchanged,
            requested_by=user.email,
            semantic_only=request.semantic_only,
        )

    with caller_errors((ValueError, 400), unexpected="Comparison failed to start"):
        job_id = await asyncio.to_thread(_start)
        return {"job_id": job_id}


@router.get(
    "/{project_id}/design-compare/{job_id}",
    response_model=DesignCompareResult,
    response_model_exclude_unset=True,
    summary="Read a comparison's result",
)
async def design_compare_result(
    project_id: str, job_id: str, user: AuthenticatedUser = Depends(require_viewer)
):
    def _load() -> tuple[Optional[dict[str, Any]], Optional[dict[str, Any]]]:
        get_project_for_role_or_404(project_id, user.role)
        status = design_compare_service.get_job_status(job_id)
        if not status or status.get("project_id") != project_id:
            raise HTTPException(status_code=404, detail="Job not found")
        if status.get("status") != "completed" and not status.get("result_version"):
            raise HTTPException(status_code=409, detail=f"Job status: {status.get('status')}")
        result = design_compare_service.get_job_result(job_id)
        if not result:
            raise HTTPException(status_code=404, detail="Result not found")
        return status, result

    _status, result = await asyncio.to_thread(_load)
    # v1: the legacy pipeline; v2: `prism-kicad compare` (ADR amendment C2r §9 step 5).
    if result.get("schema") in ("prism.design_compare_bundle_v1", "prism.design_compare_bundle_v2"):
        sidecars = {
            name: {
                **metadata,
                "url": (
                    f"/api/projects/{project_id}/design-compare/"
                    f"{job_id}/sidecars/{metadata.get('digest')}"
                ),
            }
            for name, metadata in (result.get("sidecars") or {}).items()
        }
        return JSONResponse(
            {**result, "sidecars": sidecars},
            headers={"Cache-Control": "private, no-cache"},
        )
    return result


@router.get(
    "/{project_id}/design-compare/{job_id}/sidecars/{digest}",
    response_class=FileResponse,
    responses={
        200: {
            "content": {"application/json": {}, "image/svg+xml": {}},
            "description": "One comparison sidecar (a tab document or a layer render)",
        }
    },
    summary="Download one comparison sidecar",
)
async def design_compare_sidecar(
    project_id: str,
    job_id: str,
    digest: str,
    request: Request,
    user: AuthenticatedUser = Depends(require_viewer),
):
    if len(digest) != 64 or any(character not in "0123456789abcdef" for character in digest):
        raise HTTPException(status_code=404, detail="Comparison sidecar not found")

    def _resolve() -> tuple[Optional[Path], str, dict[str, str]]:
        get_project_for_role_or_404(project_id, user.role)
        status = design_compare_service.get_job_status(job_id)
        if (
            not status
            or status.get("project_id") != project_id
            or status.get("status") != "completed"
        ):
            raise HTTPException(status_code=404, detail="Comparison sidecar not found")
        artifact = design_compare_service.get_job_sidecar(job_id, digest)
        if not artifact:
            raise HTTPException(status_code=404, detail="Comparison sidecar not found")
        path = job_artifacts.store.contains(str(artifact.get("object_path") or ""))
        if path is None or not path.is_file():
            raise HTTPException(status_code=404, detail="Comparison sidecar not found")
        media_type = str(artifact.get("media_type") or "application/json")
        compressible = _compressible(media_type)
        wants_gzip = compressible and "range" not in request.headers and _accepts_gzip(request)
        etag = f'"{digest}-gzip"' if wants_gzip else f'"{digest}"'
        headers: dict[str, str] = {
            "ETag": etag,
            "Cache-Control": "private, max-age=31536000, immutable",
        }
        if compressible:
            headers["Vary"] = "Accept-Encoding"
        if etag_matches(request, etag):
            return None, media_type, headers
        served = gzip_served_path(request, path, media_type, digest, headers)
        return served, media_type, headers

    served, media_type, headers = await asyncio.to_thread(_resolve)
    if served is None:
        return Response(status_code=304, headers=headers)
    return accel_file_response(
        request,
        served,
        media_type=media_type,
        headers=headers,
    )


@router.delete(
    "/{project_id}/design-compare/{job_id}",
    response_model=DeleteDesignCompareResponse,
    response_model_exclude_unset=True,
    summary="Cancel a comparison or forget its finished result",
)
async def delete_design_compare(
    project_id: str, job_id: str, user: AuthenticatedUser = Depends(require_viewer)
):
    def _delete() -> str:
        get_project_for_role_or_404(project_id, user.role)
        status = design_compare_service.get_job_status(job_id)
        if not status or status.get("project_id") != project_id:
            raise HTTPException(status_code=404, detail="Job not found")
        design_compare_service.delete_job(job_id)
        return "cancel_requested" if status.get("status") in ACTIVE_STATUSES else "retained"

    return {"status": await asyncio.to_thread(_delete)}
