"""Per-footprint 3D model diagnostics of a project revision (#1404).

``GET .../design/3d-models`` lists the footprint model paths that do not resolve,
with the reason, as JSON or CSV. The analysis lives in
``app.services.model_diagnostics``.
"""

from __future__ import annotations

import asyncio
import csv
import io
from typing import Any, Dict, List, Literal, Optional

from fastapi import APIRouter, Depends, Query
from fastapi.responses import Response
from pydantic import BaseModel, Field

from app.api._helpers import attachment_disposition, get_project_for_role_or_404
from app.api.pagination import MAX_LIMIT, paged
from app.core.errors import BadRequest, caller_errors
from app.core.security import AuthenticatedUser, require_viewer
from app.services import model_diagnostics
from app.services.design_query import revision as design_revision

router = APIRouter(dependencies=[Depends(require_viewer)])

DEFAULT_PAGE = 100
_CSV_COLUMNS = ("reference", "raw_path", "status", "reason", "variable", "detail")
#: A cell a spreadsheet would read as a formula.
_FORMULA_LEADS = ("=", "+", "-", "@", "\t", "\r")


class ModelDiagnosticOut(BaseModel):
    reference: str
    raw_path: str = Field(description="The model path as the footprint writes it.")
    status: Literal["unresolved", "not_checked"] = Field(
        description="`not_checked`: an absolute path, which the server does not look up."
    )
    reason: Literal["undefined_variable", "missing_in_library", "absolute_path", "bare_filename", "conversion_failed"]
    detail: str
    variable: Optional[str] = None


class ModelDiagnosticsOut(BaseModel):
    commit: str
    models: int = Field(description="Every footprint model reference on the board, the healthy ones included.")
    source: Literal["recorded", "computed"]
    boardAvailable: bool
    counts: Dict[str, int] = Field(description="Entries per reason, over the whole board.")
    matched: int = Field(description="Entries matching the `status` filter.")
    entries: List[ModelDiagnosticOut]
    nextCursor: Optional[str] = None


def _cell(value: Any) -> str:
    text = "" if value is None else str(value)
    return f"'{text}" if text.startswith(_FORMULA_LEADS) else text


def _csv(entries: List[Dict[str, Any]]) -> str:
    buffer = io.StringIO()
    writer = csv.writer(buffer, lineterminator="\n")
    writer.writerow(_CSV_COLUMNS)
    for entry in entries:
        writer.writerow([_cell(entry.get(column)) for column in _CSV_COLUMNS])
    return buffer.getvalue()


@router.get(
    "/{project_id}/design/3d-models",
    response_model=ModelDiagnosticsOut,
    responses={200: {"content": {"text/csv": {}}, "description": "Diagnostics as JSON, or CSV with `format=csv`."}},
    summary="Footprint 3D model paths that do not resolve, and why",
)
async def get_model_diagnostics(
    project_id: str,
    revision: Optional[str] = Query(default=None, description="A full commit sha, branch or tag; omitted reads HEAD."),
    status: Optional[Literal["unresolved", "not_checked"]] = Query(default=None),
    format: Literal["json", "csv"] = Query(default="json"),
    limit: int = Query(default=DEFAULT_PAGE, ge=1, le=MAX_LIMIT, description="JSON only; CSV is the whole list."),
    cursor: Optional[str] = Query(default=None, max_length=512),
    user: AuthenticatedUser = Depends(require_viewer),
):
    def _read() -> Dict[str, Any]:
        project = get_project_for_role_or_404(project_id, user.role)
        try:
            commit = design_revision.resolve(project, revision)
        except ValueError as error:
            raise BadRequest("Unknown revision", code="revision-unknown") from error
        return model_diagnostics.diagnostics(str(project.id), commit, requested_by=user.email)

    with caller_errors((LookupError, 404)):
        found = await asyncio.to_thread(_read)
    entries = [entry for entry in found["entries"] if not status or entry["status"] == status]
    if format == "csv":
        name = f"3d-models-{found['commit'][:8]}.csv"
        return Response(
            content=_csv(entries),
            media_type="text/csv; charset=utf-8",
            headers={"Content-Disposition": attachment_disposition(name)},
        )
    page, next_cursor = paged(entries, limit=limit, cursor=cursor, scope=f"3d:{found['commit']}:{status or ''}")
    return {**found, "matched": len(entries), "entries": page, "nextCursor": next_cursor}
