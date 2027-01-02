"""Files read for a system: a spreadsheet someone imports, and a model or CAD assembly from a client that sends only JSON,
such as an MCP tool.

Such a client opens a slot, ``PUT``s the file to the slot's signed URL, then names the slot to bring the file in. A client that can
send the file itself posts it to ``/systems/{id}/models`` or ``/systems/{id}/assemblies`` instead.
"""

from __future__ import annotations

import tempfile

from fastapi import APIRouter, Depends, Query, Request
from fastapi.concurrency import run_in_threadpool
from pydantic import BaseModel, Field

from app.api import systems, systems_assembly
from app.api._blocking import run_import, run_large_read
from app.core import errors
from app.core.config import settings
from app.core.security import AuthenticatedUser, require_designer
from app.services.catalog.staged_uploads import StagedUploads
from app.services.supply import spreadsheet
from app.systems import assembly as system_assembly, models as system_models

router = APIRouter(prefix="/api/systems", tags=["systems"])


def _max_bytes_for(file_name: str) -> int:
    kind = system_models.kind_of(file_name)
    return system_models.MAX_BYTES["glb"] if kind == "glb" else system_assembly.MAX_BYTES


def _uploads(*, max_bytes: int = system_assembly.MAX_BYTES) -> StagedUploads:
    return StagedUploads(systems._models.store().root / "uploads", max_bytes=max_bytes)


class SystemUploadRequest(BaseModel):
    fileName: str = Field(min_length=1, max_length=200, description="The file's name, with its ending.")


class SystemUpload(BaseModel):
    uploadId: str
    #: Where to ``PUT`` the file, relative to Prism's address.
    uploadPath: str
    #: The same in full, when Prism knows its own address.
    uploadUrl: str | None
    #: Seconds since 1970.
    expiresAt: int
    maxBytes: int


class SystemUploadReceipt(BaseModel):
    uploadId: str
    sizeBytes: int
    sha256: str


#: Of an Excel file as sent, and of all in it once unpacked.
SHEET_MAX_BYTES, SHEET_MAX_UNPACKED = 2 * 2**20, 40 * 2**20
MOST_SHEETS = 20


class Sheet(BaseModel):
    name: str
    rows: list[list[str]]


class Sheets(BaseModel):
    sheets: list[Sheet]


@router.post("/spreadsheet", response_model=Sheets, summary="Read a spreadsheet",
             openapi_extra={"requestBody": {"required": True, "content": {
                 "application/octet-stream": {"schema": {"type": "string", "format": "binary"}}}}},
             responses={400: {"description": "Not a readable Excel file (`invalid_spreadsheet`)."}, 413: {"description": "The file is too large."}})
async def read_spreadsheet(request: Request, _user: AuthenticatedUser = Depends(require_designer)):
    """The sheets of an Excel file (.xlsx or .xlsm) as rows of text, to import a wire list from. Nothing is stored."""
    held = bytearray()
    async for chunk in request.stream():
        held += chunk
        if len(held) > SHEET_MAX_BYTES:
            raise errors.BadRequest(f"The file is over {SHEET_MAX_BYTES // 2**20} MiB", status_code=413)
    found = await run_large_read(
        spreadsheet.sheet_rows, bytes(held),
        max_bytes=SHEET_MAX_BYTES, max_unpacked=SHEET_MAX_UNPACKED, sheets=MOST_SHEETS,
    )
    return {"sheets": [{"name": name, "rows": rows} for name, rows in found]}


@router.post("/{system_id}/uploads", response_model=SystemUpload, status_code=201, summary="Open an upload for a CAD file")
def open_system_upload(system_id: str, body: SystemUploadRequest, request: Request,
                       user: AuthenticatedUser = Depends(require_designer)):
    """For a STEP or GLB model, or a STEP assembly. The slot takes one file and closes after 15 minutes."""
    systems._store.check(user.role, system_id)
    limit = _max_bytes_for(body.fileName)
    slot = _uploads(max_bytes=limit).open(owner=user.email, file_name=body.fileName)
    path = f"/api/v1/systems/uploads/{slot['upload_id']}?exp={slot['expires_at']}&sig={slot['signature']}"
    base = settings.PUBLIC_BASE_URL.strip().rstrip("/")
    if not base and request.scope.get("client", ("",))[0] != "mcp":
        base = str(request.base_url).rstrip("/")
    return {"uploadId": slot["upload_id"], "uploadPath": path, "uploadUrl": f"{base}{path}" if base else None,
            "expiresAt": slot["expires_at"], "maxBytes": slot["max_bytes"]}


@router.put("/uploads/{upload_id}", response_model=SystemUploadReceipt, summary="Send an upload's file",
            openapi_extra={"requestBody": {"required": True, "content": {
                "application/octet-stream": {"schema": {"type": "string", "format": "binary"}}}}},
            responses={403: {"description": "The URL is not signed by Prism, or has expired."},
                       413: {"description": "The file is too large."}})
async def write_system_upload(upload_id: str, request: Request, exp: int = Query(), sig: str = Query(max_length=400)):
    """The signature in the URL is its only credential."""
    uploads = _uploads()
    await run_in_threadpool(uploads.check, upload_id, expires_at=exp, signature=sig)
    staging = await run_in_threadpool(systems_assembly._assemblies().staging)
    with tempfile.NamedTemporaryFile(dir=staging) as held:
        size = 0
        async for chunk in request.stream():
            size += len(chunk)
            if size > system_assembly.MAX_BYTES:
                raise errors.BadRequest(f"The file is over {system_assembly.MAX_BYTES // 2**20} MiB", status_code=413)
            await run_in_threadpool(held.write, chunk)
        await run_in_threadpool(held.seek, 0)
        receipt = await run_in_threadpool(uploads.write, upload_id, expires_at=exp, signature=sig, stream=held)
    return {"uploadId": upload_id, "sizeBytes": receipt["size_bytes"], "sha256": receipt["sha256"]}


@router.post("/{system_id}/uploads/{upload_id}/model", response_model=systems.SystemModel, status_code=201,
             summary="Bring in an uploaded model")
async def add_uploaded_system_model(system_id: str, upload_id: str, user: AuthenticatedUser = Depends(require_designer)):
    """As `POST …/models` does with a file sent to it: ``add-body`` puts it in the system."""
    await run_in_threadpool(systems._store.check, user.role, system_id)
    uploads = _uploads()
    name, file = await run_in_threadpool(uploads.path, upload_id, owner=user.email)
    # Keep the slot on size/kind refusals: a large STEP refused here is still valid for /assembly.
    system_models.SystemModels.check_size(system_models.kind_of(name), file.stat().st_size)
    try:
        model = await run_large_read(lambda: systems._models.add(system_id, name, file.read_bytes(), actor=user.email))
    except errors.DomainError as failure:
        if 400 <= failure.status_code < 500:
            await run_in_threadpool(uploads.discard, upload_id)
        raise
    await run_in_threadpool(uploads.discard, upload_id)
    return model


@router.post("/{system_id}/uploads/{upload_id}/assembly", response_model=systems_assembly.AssemblyFile, status_code=201,
             summary="Bring in an uploaded CAD assembly")
async def add_uploaded_system_assembly(system_id: str, upload_id: str, user: AuthenticatedUser = Depends(require_designer)):
    """As `POST …/assemblies` does with a file sent to it: ``set-assembly`` makes the system use it."""
    await run_in_threadpool(systems._store.check, user.role, system_id)
    uploads = _uploads()
    name, file = await run_in_threadpool(uploads.path, upload_id, owner=user.email)
    # Keep the slot on kind refusal: a GLB refused here is still valid for /model.
    if system_models.kind_of(name) != "step":
        raise errors.Invalid("Bring in a STEP or STP file", code="model_unsupported")
    try:
        found = await run_import(lambda: systems_assembly._assemblies().add(system_id, name, file, actor=user.email))
    except errors.DomainError as failure:
        if 400 <= failure.status_code < 500:
            await run_in_threadpool(uploads.discard, upload_id)
        raise
    await run_in_threadpool(uploads.discard, upload_id)
    return found
