"""System Builder V4 systems (design note §4, §14.1).

Mounted only while ``PRISM_SYSTEMS_ENABLED`` is on. Reads follow folder
visibility; writes need the ``design`` action and ``If-Match`` with the
system's ETag. Every edit is a batch of ops on ``POST /systems/{id}/ops``,
with ``dryRun`` to see the result without storing it (D25).
"""

from __future__ import annotations

from datetime import datetime, timezone
from typing import Any, Literal

from fastapi import APIRouter, Depends, Header, Query, Response
from pydantic import BaseModel, ConfigDict, Field

from app.core import preconditions
from app.core.security import AuthenticatedUser, require_designer, require_viewer
from app.systems import changes as system_changes, store as system_store, view as system_view

router = APIRouter(prefix="/api/systems", tags=["systems"])
_store = system_store.SystemStore()
_views: system_view.ViewService | None = None


def _view_service() -> system_view.ViewService:
    global _views
    if _views is None:
        _views = system_view.default_service()
    return _views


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
    #: With ``dryRun``: findings raised and cleared, connection status changes and net counts (D25).
    delta: dict[str, Any] | None = None


class SystemView(BaseModel):
    """The derived view (design note §5): occurrences, connections, system nets, exports, findings."""

    model_config = ConfigDict(extra="allow")

    systemId: str
    revision: int
    etag: str
    status: Literal["ready", "pending"]
    retryAfterSeconds: int | None = None
    occurrences: list[dict[str, Any]]
    connections: list[dict[str, Any]]
    nets: list[dict[str, Any]]
    exports: list[dict[str, Any]]
    findings: list[dict[str, Any]]
    counts: dict[str, int]


class SystemChanges(BaseModel):
    """Each occurrence with a newer source: the interface diff, what it touches and the op that accepts it."""

    systemId: str
    revision: int
    etag: str
    changes: list[dict[str, Any]]


class SystemTrace(BaseModel):
    systemId: str
    revision: int
    pin: str
    net: dict[str, Any] | None
    members: list[dict[str, Any]]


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
    before = _store.read(user.role, system_id) if body.dryRun else None
    result = _store.apply(user.role, system_id, body.ops, expected_revision=_expected(if_match, system_id),
                          dry_run=body.dryRun, actor=user.email, actor_type=user.auth_type,
                          now=datetime.now(timezone.utc).isoformat())
    if before is not None:
        views = _view_service()
        result["delta"] = system_view.delta(views.view(before), views.view(result))
    return _with_etag(result, response)


@router.get("/{system_id}/view", response_model=SystemView, summary="Derive a system's view",
            responses={202: {"description": "A board is still being prepared; the view is partial. Retry."}})
def get_system_view(
    system_id: str,
    response: Response,
    occurrence: str | None = Query(default=None, description="Only this occurrence and what touches it."),
    connection: str | None = Query(default=None, description="Only this connection, its nets and findings."),
    net: str | None = Query(default=None, description="Only the system net with this id or name."),
    severity: Literal["error", "warning", "info"] | None = Query(
        default=None, description="Only findings of this severity or worse."),
    user: AuthenticatedUser = Depends(require_viewer),
):
    system = _store.read(user.role, system_id)
    view = _view_service().view(system)
    response.headers["ETag"] = system["etag"]
    if view["status"] == "pending":
        response.status_code = 202
        response.headers["Retry-After"] = str(view["retryAfterSeconds"])
    return system_view.filtered(view, occurrence=occurrence, connection=connection, net=net, severity=severity)


@router.get("/{system_id}/changes", response_model=SystemChanges, summary="Review a system's available changes")
def get_system_changes(
    system_id: str,
    response: Response,
    occurrence: str | None = Query(default=None, description="Only this occurrence's change."),
    user: AuthenticatedUser = Depends(require_viewer),
):
    system = _store.read(user.role, system_id)
    response.headers["ETag"] = system["etag"]
    return system_changes.review(_view_service(), system, occurrence=occurrence)


@router.get("/{system_id}/trace", response_model=SystemTrace, summary="Trace a pin through a system's mates")
def trace_system_net(
    system_id: str,
    pin: str = Query(min_length=5, max_length=300, description="occurrence/connector/pin, such as obc1/J202/14."),
    user: AuthenticatedUser = Depends(require_viewer),
):
    return _view_service().trace(_store.read(user.role, system_id), pin)
