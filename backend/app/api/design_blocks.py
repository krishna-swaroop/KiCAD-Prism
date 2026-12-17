"""KiCad design blocks in Library Manager (issue #1374).

Routes under ``/api/catalog/design-blocks``, served by
``catalog_service.design_blocks``. The catalog roles apply: viewers browse,
designers edit, QA signs off, and ``workflow_policy`` decides each transition.
Writes to one block take ``If-Match: "design-block:<id>:<revision id>"``.
"""

from __future__ import annotations

import asyncio
from typing import Any, Literal

from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, Request, UploadFile
from fastapi.responses import Response
from pydantic import BaseModel, ConfigDict, Field

from app.api._helpers import attachment_disposition, read_bounded_upload
from app.core import policy, preconditions
from app.core.security import (
    AuthenticatedUser,
    require_catalog_browser,
    require_catalog_reader,
    require_catalog_writer,
)
from app.services.catalog import workflow_policy
from app.services.component_catalog_service import catalog_service
from app.services.workspace_service import workspace
from app.services.design_blocks.kicad_format import MAX_ARCHIVE_BYTES

router = APIRouter(prefix="/api/catalog/design-blocks", tags=["design-blocks"])

_MEDIA_TYPES = {"schematic": "application/x-kicad-schematic", "board": "application/x-kicad-pcb",
                "metadata": "application/json"}


class DesignBlockPart(BaseModel):
    model_config = ConfigDict(extra="allow")

    reference: str
    symbol_uuid: str
    lib_id: str
    component_id: str
    catalog_revision_id: str
    basis: str
    component_name: str
    component_mpn: str
    # The catalog placement statuses, and a symbol no component matched.
    status: Literal[
        "current", "update_available", "unreleased", "retired", "unknown_revision", "unknown_component",
        "not_in_catalog",
    ]


class DesignBlockRevision(BaseModel):
    model_config = ConfigDict(extra="allow")

    id: str
    version: int
    parent_revision_id: str
    change_summary: str
    workflow_stage: str
    description: str
    keywords: str
    fields: dict[str, str]
    has_board: bool
    schematic_sha256: str
    board_sha256: str
    manifest_hash: str
    created_by: str
    created_at: str
    parts: list[DesignBlockPart] | None = None


class DesignBlock(BaseModel):
    model_config = ConfigDict(extra="allow")

    id: str
    library: str
    name: str
    kicad_lib_id: str
    released_revision_id: str
    created_by: str
    created_at: str
    updated_at: str
    etag: str
    current_revision: DesignBlockRevision


class DesignBlockSummary(BaseModel):
    model_config = ConfigDict(extra="allow")

    id: str
    library: str
    name: str
    kicad_lib_id: str
    current_revision_id: str
    released_revision_id: str
    version: int
    workflow_stage: str
    description: str
    keywords: str
    has_board: bool
    updated_at: str


class DesignBlockPage(BaseModel):
    items: list[DesignBlockSummary]
    total: int


class DesignBlockList(BaseModel):
    items: list[DesignBlock]


class DesignBlockRevisionList(BaseModel):
    items: list[DesignBlockRevision]


class DesignBlockAuditEvent(BaseModel):
    model_config = ConfigDict(extra="allow")

    id: str
    sequence: int
    revision_id: str
    event_type: str
    actor: str
    details: dict[str, Any]
    previous_hash: str
    event_hash: str
    created_at: str


class DesignBlockAuditList(BaseModel):
    items: list[DesignBlockAuditEvent]


class DesignBlockReviewEvidence(BaseModel):
    decisions: list[dict[str, Any]]
    releases: list[dict[str, Any]]


class ReleasedBlockFiles(BaseModel):
    schematic: str
    board: str
    metadata: str


class ReleasedBlock(BaseModel):
    block_id: str
    name: str
    revision_id: str
    version: int
    manifest_hash: str
    files: ReleasedBlockFiles


class ReleasedLibrary(BaseModel):
    library: str
    kicad_nickname: str
    blocks: list[ReleasedBlock]


class ReleasedLibraryList(BaseModel):
    items: list[ReleasedLibrary]


class ComponentBlockUse(BaseModel):
    model_config = ConfigDict(extra="allow")

    id: str
    library: str
    name: str
    version: int
    release_status: str
    reference: str


class ComponentBlockUseList(BaseModel):
    items: list[ComponentBlockUse]


class DesignBlockProjectUse(BaseModel):
    project_id: str
    project_name: str
    commit: str
    scanned_at: str
    documents: list[str]
    groups: int


class DesignBlockProjectUseList(BaseModel):
    items: list[DesignBlockProjectUse]


class DesignBlockMetadataUpdate(BaseModel):
    description: str | None = Field(default=None, max_length=4000)
    keywords: str | None = Field(default=None, max_length=1000)
    fields: dict[str, str] | None = None


class DesignBlockTransition(BaseModel):
    workflow_stage: str = Field(min_length=1)
    review_note: str = ""
    self_approval_override_reason: str = ""
    # The revision the caller decided on: a newer revision is a 409, never a silent approval.
    expected_manifest_hash: str = Field(pattern=r"^[0-9a-f]{64}$")


def _expected_revision(request: Request, block_id: str, *, required: bool = True) -> str:
    return preconditions.if_match(request, "design-block", block_id, required=required) or ""


@router.get("", response_model=DesignBlockPage, summary="List design blocks")
def list_design_blocks(
    q: str = Query("", max_length=200),
    library: str = Query("", max_length=64),
    stage: str = Query("", max_length=32),
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
    _user: AuthenticatedUser = Depends(require_catalog_browser),
):
    return catalog_service.design_blocks.list_blocks(query=q, library=library, stage=stage, limit=limit, offset=offset)


@router.post("/import", status_code=201, response_model=DesignBlockList, summary="Import KiCad design blocks")
async def import_design_blocks(
    file: UploadFile = File(...),
    library: str = Form(""),
    user: AuthenticatedUser = Depends(require_catalog_writer),
):
    """Import a zip of a ``.kicad_blocks`` library or of ``.kicad_block`` directories."""
    payload = await read_bounded_upload(file, MAX_ARCHIVE_BYTES, "Design block archive")
    items = await asyncio.to_thread(
        catalog_service.design_blocks.import_archive, payload, library=library.strip(), actor=user.email
    )
    return {"items": items}


@router.get("/released", response_model=ReleasedLibraryList, summary="Released design blocks per library")
def list_released_design_blocks(_user: AuthenticatedUser = Depends(require_catalog_browser)):
    """What the desktop agent installs into KiCad's design block library table.

    Every role that may browse the catalog may place what it released.
    """
    return {"items": catalog_service.design_blocks.released_libraries()}


@router.get("/by-component/{component_id}", response_model=ComponentBlockUseList,
            summary="Design blocks that place a component")
def list_blocks_using_component(component_id: str, _user: AuthenticatedUser = Depends(require_catalog_browser)):
    return {"items": catalog_service.design_blocks.blocks_using_component(component_id)}


@router.get("/{block_id}", response_model=DesignBlock, summary="Get a design block")
def get_design_block(block_id: str, _user: AuthenticatedUser = Depends(require_catalog_browser)):
    return catalog_service.design_blocks.get_block(block_id)


@router.get("/{block_id}/revisions", response_model=DesignBlockRevisionList, summary="List a design block's revisions")
def list_design_block_revisions(block_id: str, _user: AuthenticatedUser = Depends(require_catalog_browser)):
    return {"items": catalog_service.design_blocks.list_revisions(block_id)}


@router.get("/{block_id}/revisions/{revision_id}", response_model=DesignBlockRevision,
            summary="Get a design block revision")
def get_design_block_revision(
    block_id: str, revision_id: str, _user: AuthenticatedUser = Depends(require_catalog_browser)
):
    return catalog_service.design_blocks.get_revision(block_id, revision_id)


@router.get("/{block_id}/revisions/{revision_id}/files/{kind}", summary="Download a design block file",
            response_class=Response)
def get_design_block_file(
    block_id: str,
    revision_id: str,
    kind: Literal["schematic", "board", "metadata"],
    _user: AuthenticatedUser = Depends(require_catalog_browser),
):
    payload, filename = catalog_service.design_blocks.revision_file(block_id, revision_id, kind)
    # A revision never changes, so its files can be cached for good.
    return Response(
        payload,
        media_type=_MEDIA_TYPES[kind],
        headers={
            "Content-Disposition": attachment_disposition(filename),
            "Cache-Control": "private, max-age=31536000, immutable",
        },
    )


@router.get("/{block_id}/usage", response_model=DesignBlockProjectUseList,
            summary="Projects that placed a design block")
def get_design_block_usage(block_id: str, user: AuthenticatedUser = Depends(require_catalog_browser)):
    """Only projects the caller may see are listed."""
    items = []
    for use in catalog_service.design_blocks.project_usage(block_id):
        project = workspace.get_project_for_role(use["project_id"], user.role)
        if project:
            items.append({**use, "project_name": project.get("display_name") or project["name"]})
    return {"items": items}


@router.get("/{block_id}/audit", response_model=DesignBlockAuditList, summary="A design block's audit events")
def get_design_block_audit(block_id: str, _user: AuthenticatedUser = Depends(require_catalog_browser)):
    return {"items": catalog_service.design_blocks.audit(block_id)}


@router.get("/{block_id}/reviews", response_model=DesignBlockReviewEvidence,
            summary="A design block's review decisions and release records")
def get_design_block_reviews(block_id: str, _user: AuthenticatedUser = Depends(require_catalog_browser)):
    return catalog_service.design_blocks.review_evidence(block_id)


@router.patch("/{block_id}", response_model=DesignBlock, summary="Update a design block's metadata")
def update_design_block(
    block_id: str,
    payload: DesignBlockMetadataUpdate,
    request: Request,
    user: AuthenticatedUser = Depends(require_catalog_writer),
):
    return catalog_service.design_blocks.update_metadata(
        block_id,
        description=payload.description,
        keywords=payload.keywords,
        fields=payload.fields,
        expected_revision_id=_expected_revision(request, block_id),
        actor=user.email,
    )


@router.put("/{block_id}/files", response_model=DesignBlock, summary="Replace a design block's KiCad files")
async def replace_design_block_files(
    block_id: str,
    request: Request,
    schematic: UploadFile = File(...),
    board: UploadFile | None = File(None),
    user: AuthenticatedUser = Depends(require_catalog_writer),
):
    """A new revision with these files. Without ``board`` the block becomes schematic-only."""
    expected_revision_id = _expected_revision(request, block_id)
    schematic_bytes = await read_bounded_upload(schematic, MAX_ARCHIVE_BYTES, "Schematic")
    board_bytes = await read_bounded_upload(board, MAX_ARCHIVE_BYTES, "Board") if board is not None else None
    return await asyncio.to_thread(
        catalog_service.design_blocks.replace_files,
        block_id,
        schematic=schematic_bytes,
        board=board_bytes,
        expected_revision_id=expected_revision_id,
        actor=user.email,
    )


@router.post("/{block_id}/release", response_model=DesignBlock, summary="Transition a design block's workflow stage")
def transition_design_block(
    block_id: str,
    payload: DesignBlockTransition,
    request: Request,
    user: AuthenticatedUser = Depends(require_catalog_reader),
):
    next_stage = workflow_policy.normalize_workflow_stage(payload.workflow_stage)
    policy.authorize(user, workflow_policy.transition_action(next_stage), check_role=False)
    override_reason = payload.self_approval_override_reason.strip()
    if override_reason and not policy.role_allows(user.role, "catalog_admin"):
        raise HTTPException(status_code=403, detail="Only administrators may override two-person approval")
    return catalog_service.design_blocks.set_release_status(
        block_id,
        next_stage,
        actor=user.email,
        actor_role=user.role,
        review_note=payload.review_note,
        self_approval_override_reason=override_reason,
        expected_revision_id=_expected_revision(request, block_id, required=False),
        expected_manifest_hash=payload.expected_manifest_hash,
    )
