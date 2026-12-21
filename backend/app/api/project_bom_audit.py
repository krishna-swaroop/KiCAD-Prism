"""The BOM and schematic-to-PCB hygiene audit of a revision.

``GET .../bom/audit`` reads the revision's semantic index and placements from the
design bundle and reports what ``app.services.design_query.bom_audit`` finds. It
needs no distributor access and no supply permission.
"""

from __future__ import annotations

import asyncio
from typing import Any, Dict, List, Literal, Optional

from fastapi import APIRouter, Depends, Query, Response
from pydantic import BaseModel, Field

from app.api._helpers import PINNED_CACHE_CONTROL, get_project_for_role_or_404
from app.api.project_bom import _read_index
from app.core.errors import caller_errors
from app.core.security import AuthenticatedUser, require_viewer
from app.services import semantic_index_bundle
from app.services.design_bundle import consumer
from app.services.design_bundle.errors import DesignDataFailed
from app.services.design_query import bom_audit
from app.services.design_query import revision as design_revision

router = APIRouter(dependencies=[Depends(require_viewer)])

PLACEMENTS = "projections/placements.json"


class AuditLimitsOut(BaseModel):
    minTempC: Optional[float] = None
    maxTempC: float


class AuditCountsOut(BaseModel):
    error: int
    warning: int
    info: int


class AuditStatsOut(BaseModel):
    components: int
    placed: Optional[int] = Field(default=None, description="Footprints with a reference; null without a board.")
    bomLines: int
    ratedParts: int = Field(description="Assembled parts that state a temperature rating.")


class AuditGroupOut(BaseModel):
    code: str
    severity: Literal["error", "warning", "info"]
    findings: int
    parts: int


class AuditFindingOut(BaseModel):
    code: str
    severity: Literal["error", "warning", "info"]
    message: str
    references: List[str]
    value: Optional[str] = None


class BomAuditOut(BaseModel):
    commit: str
    designKey: str
    assembly: Literal["all", "assembly"]
    placementsAvailable: bool
    limits: AuditLimitsOut
    counts: AuditCountsOut
    stats: AuditStatsOut
    groups: List[AuditGroupOut]
    findings: List[AuditFindingOut]


def _placements(project_id: str, commit: str) -> Optional[Dict[str, Any]]:
    """The board's footprints, or ``None`` for a revision whose bundle has none (no board)."""

    try:
        read = consumer.bundle_read("BOM_AUDIT", project_id, commit, [PLACEMENTS])
    except DesignDataFailed:
        return None
    return read.json(PLACEMENTS) if read.ready(PLACEMENTS) else None


@router.get(
    "/{project_id}/bom/audit",
    response_model=BomAuditOut,
    summary="BOM and schematic-to-PCB hygiene findings of a revision",
)
async def get_bom_audit(
    project_id: str,
    response: Response,
    commit: Optional[str] = Query(default=None, description="A full commit sha, branch or tag; omitted reads HEAD."),
    assembly: Literal["all", "assembly"] = Query(
        default="assembly", description="Which BOM the line checks read; `assembly` is what gets built."
    ),
    min_temp_c: Optional[float] = Query(
        default=None, ge=-273, le=1000, description="Flag parts whose Temp_min rating is above this."
    ),
    max_temp_c: Optional[float] = Query(
        default=None, ge=-273, le=1000, description="Flag parts whose Temp_max rating is below this (default 85)."
    ),
    user: AuthenticatedUser = Depends(require_viewer),
):
    def _load() -> Dict[str, Any]:
        project = get_project_for_role_or_404(project_id, user.role)
        resolved = design_revision.resolve(project, commit)
        read = semantic_index_bundle.ready(str(project.id), resolved)
        if not read.ready(semantic_index_bundle.MEMBER):
            raise DesignDataFailed([semantic_index_bundle.MEMBER], "this project has no semantic index")
        path, _key = semantic_index_bundle.artifact(read)
        components = _read_index(path).get("components") or []
        found = bom_audit.audit(
            components,
            _placements(str(project.id), resolved),
            assembly=assembly,
            min_temp_c=min_temp_c,
            max_temp_c=max_temp_c,
        )
        return {"commit": resolved, "designKey": str(read.opened.revision_key), **found}

    with caller_errors((ValueError, 400), (RuntimeError, 503)):
        payload = await asyncio.to_thread(_load)
    response.headers["Cache-Control"] = (
        PINNED_CACHE_CONTROL if design_revision.is_full_sha(commit) else "private, no-cache"
    )
    return payload
