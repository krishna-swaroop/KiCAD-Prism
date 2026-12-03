"""System Builder V4 systems (design note §4, §14.1).

Mounted only while ``PRISM_SYSTEMS_ENABLED`` is on. Reads follow folder
visibility; writes need the ``design`` action and ``If-Match`` with the
system's ETag. Every edit is a batch of ops on ``POST /systems/{id}/ops``,
with ``dryRun`` to see the result without storing it (D25).
"""

from __future__ import annotations

from datetime import datetime, timezone
from typing import Any

from fastapi import APIRouter, Depends, Header, Response
from pydantic import BaseModel, ConfigDict, Field

from app.core import preconditions
from app.core.security import AuthenticatedUser, require_designer, require_viewer
from app.systems import store as system_store

router = APIRouter(prefix="/api/systems", tags=["systems"])
_store = system_store.SystemStore()


class SystemSummary(BaseModel):
    model_config = ConfigDict(extra="allow", populate_by_name=True)

    etag: str
    id: str
    name: str
    folderId: str | None
    revision: int
    createdBy: str
    createdAt: str
    updatedBy: str
    updatedAt: str


class SystemOut(SystemSummary):
    document: dict[str, Any]


class SystemPage(BaseModel):
    items: list[SystemSummary]


class SystemCreate(BaseModel):
    name: str = Field(min_length=1, max_length=120)
    folderId: str | None = Field(default=None, max_length=200)


class SystemOps(BaseModel):
    ops: list[dict[str, Any]] = Field(min_length=1, max_length=system_store.MAX_OPS)
    dryRun: bool = False


class SystemOpsResult(SystemOut):
    dryRun: bool
    changed: bool


#: The system's ``etag`` from a read; a write at an older one is refused (412).
_IF_MATCH = Header(default=None, alias="If-Match", description="The system's etag from the read the change is based on.")


def _with_etag(system: dict[str, Any], response: Response) -> dict[str, Any]:
    response.headers["ETag"] = system["etag"]
    return system


def _expected(if_match: str | None, system_id: str) -> int | None:
    return preconditions.int_version(preconditions.parse_if_match(if_match, system_store.ETAG_KIND, system_id))


@router.get("", response_model=SystemPage, summary="List systems")
def list_systems(user: AuthenticatedUser = Depends(require_viewer)):
    return {"items": [{k: v for k, v in s.items() if k != "document"} for s in _store.list(user.role)]}


@router.post("", response_model=SystemOut, status_code=201, summary="Create a system")
def create_system(body: SystemCreate, response: Response, user: AuthenticatedUser = Depends(require_designer)):
    system = _store.create(user.role, name=body.name, folder_id=body.folderId, actor=user.email,
                           actor_type=user.auth_type)
    return _with_etag(system, response)


@router.get("/{system_id}", response_model=SystemOut, summary="Read a system's document and revision")
def get_system(system_id: str, response: Response, user: AuthenticatedUser = Depends(require_viewer)):
    return _with_etag(_store.read(user.role, system_id), response)


@router.delete("/{system_id}", status_code=204, summary="Delete a system")
def delete_system(system_id: str, if_match: str | None = _IF_MATCH,
                  user: AuthenticatedUser = Depends(require_designer)):
    _store.delete(user.role, system_id, expected_revision=_expected(if_match, system_id), actor=user.email,
                  actor_type=user.auth_type)
    return Response(status_code=204)


@router.post("/{system_id}/ops", response_model=SystemOpsResult, summary="Apply a batch of ops to a system")
def apply_system_ops(system_id: str, body: SystemOps, response: Response, if_match: str | None = _IF_MATCH,
                     user: AuthenticatedUser = Depends(require_designer)):
    result = _store.apply(user.role, system_id, body.ops, expected_revision=_expected(if_match, system_id),
                          dry_run=body.dryRun, actor=user.email, actor_type=user.auth_type,
                          now=datetime.now(timezone.utc).isoformat())
    return _with_etag(result, response)
