"""System Builder V4 systems (design note §4, §14.1).

Mounted only while ``PRISM_SYSTEMS_ENABLED`` is on. Reads follow folder
visibility; writes need the ``design`` action and ``If-Match`` with the
system's ETag. Every edit is a batch of ops on ``POST /systems/{id}/ops``,
with ``dryRun`` to see the result without storing it (D25). A release freezes
the system as the next numbered, immutable snapshot that other systems nest (§8).
"""

from __future__ import annotations

from datetime import datetime, timezone
from typing import Any, Literal

from fastapi import APIRouter, Depends, Header, Query, Response
from pydantic import BaseModel, ConfigDict, Field

from app.core import errors, policy, preconditions
from app.core.security import AuthenticatedUser, require_designer, require_viewer
from app.systems import addables as system_addables, diff as system_diff, eait as system_eait, \
    engine as system_engine, firmware_manifest as system_fw, icd_job, scene as system_scene, \
    store as system_store

router = APIRouter(prefix="/api/systems", tags=["systems"])
_store = system_store.SystemStore()
_engine: system_engine.Engine | None = None
#: Makes the scene's model readers for one request (the caller queues what is missing); tests feed their own.
_scene_builder = system_scene.default_builder


def _view_service() -> system_engine.Engine:
    global _engine
    if _engine is None:
        _engine = system_engine.default_engine()
    return _engine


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


class SystemLatestRelease(BaseModel):
    number: int
    label: str
    releasedAt: str


class SystemListed(SystemSummary):
    #: Finding counts of the last view derived at this revision; null until one is.
    counts: dict[str, int] | None = None
    latestRelease: SystemLatestRelease | None = None


class SystemPage(BaseModel):
    items: list[SystemListed]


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
    """The derived view (design note §5): occurrences, connections, system nets, exports, sub-port suggestions
    (D33, each with the ``accept-subport-suggestion`` op that stores it once the client adds an ``id``), mate
    suggestions (D28, accepted with ``accept-suggestions``), findings."""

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
    subportSuggestions: list[dict[str, Any]] = []
    suggestions: list[dict[str, Any]] = []
    findings: list[dict[str, Any]]
    counts: dict[str, int]


class SystemSceneModel(BaseModel):
    #: The GLB: a board's parts (KiCad's export) or a device's converted STEP.
    url: str
    #: Column-major 4×4: the GLB's own coordinates (as the file stores them) into the body frame, mm.
    toBody: list[float] = Field(min_length=16, max_length=16)
    #: Boards only: the board 3D tab's analytic bundle document (board body, stackup, parts).
    bundleUrl: str | None = None


class SystemSceneBody(BaseModel):
    #: The path joined with ``/``: the occurrence id at the top level.
    id: str
    #: Occurrence ids from the top: ``[package, inner, …]`` inside packages.
    path: list[str]
    name: str
    #: A package draws nothing itself: its contents follow it (their ``parent``).
    kind: Literal["board", "device", "package"]
    #: How the placement placed it: ``root``, ``mate``, ``free`` or ``unplaced``.
    source: str
    #: The id of the package it lies in; null at the top level.
    parent: str | None = None
    #: A key of ``models``; null while its model is pending or when it has none.
    model: str | None
    #: Column-major 4×4: the body frame into the root's body frame, mm.
    matrix: list[float] = Field(min_length=16, max_length=16)


class SystemScene(BaseModel):
    """A system's 3D scene (PHASE3-DESIGN §8): each distinct model once, keyed so equal sources share it, and
    every body's pose in the root's body frame."""

    systemId: str
    revision: int
    status: Literal["ready", "pending"]
    #: The root occurrence; null when the system has none.
    root: str | None
    models: dict[str, SystemSceneModel]
    bodies: list[SystemSceneBody]


class SystemChanges(BaseModel):
    """Each occurrence with a newer source: the interface diff, what it touches and the op that accepts it."""

    systemId: str
    revision: int
    etag: str
    changes: list[dict[str, Any]]


class SystemPart(BaseModel):
    reference: str
    value: str
    mpn: str | None
    libId: str
    footprint: str | None
    pins: int


class SystemParts(BaseModel):
    systemId: str
    revision: int
    occurrence: str
    status: str
    items: list[SystemPart]


class SystemTrace(BaseModel):
    systemId: str
    revision: int
    pin: str
    net: dict[str, Any] | None
    members: list[dict[str, Any]]
    """Each pin once, nearest first: ``via`` says how it was reached (start, net, package, mate, wire,
    passive_bridge) and ``from`` is the index of the hop before it."""
    hops: list[dict[str, Any]] = []


class SystemBatchTraceRequest(BaseModel):
    pins: list[str] = Field(min_length=1, max_length=200, description="Pin keys (occ/ref/pin) or net:<id> targets.")
    depth: Literal["connector", "silicon"] = "connector"
    bridgePassives: bool = False
    release: int | None = Field(default=None, ge=1)


class SystemBatchTrace(BaseModel):
    systemId: str
    revision: int
    items: list[dict[str, Any]]


class SystemDiff(BaseModel):
    systemId: str
    fromRef: str
    toRef: str
    summary: dict[str, Any]
    occurrences: dict[str, Any]
    connections: dict[str, Any]
    harnesses: dict[str, Any]
    nets: dict[str, Any]
    findings: dict[str, Any]


class SystemEaitPackage(BaseModel):
    schema_: str = Field(alias="schema")
    systemId: str
    systemName: str
    ref: str
    summary: dict[str, Any]
    continuity: list[dict[str, Any]]
    isolation: list[dict[str, Any]]
    powerBudget: list[dict[str, Any]]
    safeToMate: list[dict[str, Any]]


class SystemFirmwareManifest(BaseModel):
    schema_: str = Field(alias="schema")
    system: dict[str, Any]
    summary: dict[str, Any]
    powerTree: dict[str, Any]
    buses: list[dict[str, Any]]
    endpoints: list[dict[str, Any]]


class SystemReleaseCreate(BaseModel):
    label: str = Field(default="", max_length=system_store.MAX_LABEL)


class SystemRelease(BaseModel):
    """A frozen, numbered snapshot of a system (design note §8)."""

    systemId: str
    number: int
    label: str
    #: The system revision it froze.
    revision: int | None
    #: Every system its packages contain, at any depth.
    contains: list[str]
    #: Its exports' names: the ports a package of it shows.
    exports: list[str]
    counts: dict[str, int]
    releasedBy: str
    releasedAt: str


class SystemReleasePage(BaseModel):
    items: list[SystemRelease]


class SystemReleaseDetail(SystemRelease):
    """A frozen release with its full snapshot: document, exact sources, derived view, and frozen scene."""

    document: dict[str, Any]
    resolved: list[dict[str, Any]]
    view: dict[str, Any]
    scene: dict[str, Any] | None = None


class SystemPortOrder(BaseModel):
    #: Pin names on the sheet's left edge, top to bottom.
    left: list[str]
    #: Pin names on the right edge, top to bottom.
    right: list[str]


class SystemParent(BaseModel):
    #: The system that places this one as a package.
    systemId: str
    name: str
    #: The package occurrence there.
    occurrence: str
    #: Its sheet's pin sides and order as Arrange stored them; null when never arranged.
    ports: SystemPortOrder | None


class SystemParentPage(BaseModel):
    items: list[SystemParent]


class SystemIcdRequest(BaseModel):
    format: Literal["pdf", "csv", "json"] = "pdf"
    #: A release number; absent for the revision read.
    release: int | None = Field(default=None, ge=1)


class SystemIcdQueued(BaseModel):
    job_id: str
    status: str


class SystemAddable(BaseModel):
    """Something the Add palette places: ``source`` is what ``add-occurrence`` pins (null: cannot be read)."""

    kind: Literal["board", "device", "package"]
    name: str
    detail: str | None
    source: dict[str, Any] | None


class SystemAddablePage(BaseModel):
    items: list[SystemAddable]


#: The system's ``etag`` from a read; a write at an older one is refused (412).
_IF_MATCH = Header(default=None, alias="If-Match", description="The system's etag from the read the change is based on.")


def _with_etag(system: dict[str, Any], response: Response) -> dict[str, Any]:
    response.headers["ETag"] = system["etag"]
    return system


def _expected(if_match: str | None, system_id: str) -> int | None:
    return preconditions.int_version(preconditions.parse_if_match(if_match, system_store.ETAG_KIND, system_id))


@router.get("", response_model=SystemPage, summary="List systems")
def list_systems(user: AuthenticatedUser = Depends(require_viewer)):
    return {"items": _store.list(user.role)}


@router.post("", response_model=SystemOut, status_code=201, summary="Create a system")
def create_system(body: SystemCreate, response: Response, user: AuthenticatedUser = Depends(require_designer)):
    system = _store.create(user.role, name=body.name, folder_id=body.folderId, actor=user.email,
                           actor_type=user.auth_type)
    return _with_etag(system, response)


@router.get("/addables", response_model=SystemAddablePage,
            summary="Search what a system can place: projects, ready devices, package releases")
def search_system_addables(
    q: str = Query(default="", max_length=200, description="Matches names; empty lists everything."),
    system: str | None = Query(default=None, max_length=200,
                               description="The system being edited: it and releases containing it are left out."),
    limit: int = Query(default=20, ge=1, le=100, description="At most this many of each kind."),
    user: AuthenticatedUser = Depends(require_viewer),
):
    return {"items": system_addables.search(user.role, q, system=system, limit=limit,
                                            devices=policy.role_allows(user.role, "catalog_read"))}


@router.get("/{system_id}", response_model=SystemOut, summary="Read a system's document and revision")
def get_system(system_id: str, response: Response, user: AuthenticatedUser = Depends(require_viewer)):
    return _with_etag(_store.read(user.role, system_id), response)


@router.delete("/{system_id}", status_code=204, summary="Delete a system")
def delete_system(system_id: str, if_match: str | None = _IF_MATCH,
                  user: AuthenticatedUser = Depends(require_designer)):
    _store.delete(user.role, system_id, expected_revision=_expected(if_match, system_id), actor=user.email,
                  actor_type=user.auth_type)
    return Response(status_code=204)


def _read_checked(role: Any, system_id: str, if_match: str | None) -> dict[str, Any]:
    system = _store.read(role, system_id)
    expected = _expected(if_match, system_id) if if_match else None
    if expected is not None and expected != system["revision"]:
        raise system_store.StaleSystem(system_id, system["revision"])
    return system


def _apply_pending_headers(response: Response, etag: str, status: str, retry_after: int | None) -> None:
    response.headers["ETag"] = etag
    if status == "pending":
        response.status_code = 202
        response.headers["Retry-After"] = str(retry_after or system_engine.RETRY_AFTER_SECONDS)


def _call_engine(fn: Any, *args: Any, role: Any, **kwargs: Any) -> Any:
    """Thread ``role`` into Engine methods while keeping compatibility with test doubles."""
    try:
        return fn(*args, role=role, **kwargs)
    except TypeError:
        return fn(*args, **kwargs)


def _scene_for(user: AuthenticatedUser) -> system_scene.SceneBuilder:
    if _scene_builder is system_scene.default_builder:
        return system_scene.default_builder(user.email, role=user.role)
    return _scene_builder(user.email)


def _release_document(record: dict[str, Any]) -> dict[str, Any]:
    """The frozen release document with each occurrence pinned to its resolved exact source."""
    doc = dict(record.get("document") or {})
    exact = {str(o["id"]): dict(o["source"]) for o in record.get("resolved") or [] if isinstance(o, dict)}
    occs = [{**o, "source": exact.get(str(o.get("id")), o.get("source"))} for o in doc.get("occurrences") or []]
    return {**doc, "occurrences": occs}


@router.post("/{system_id}/ops", response_model=SystemOpsResult, summary="Apply a batch of ops to a system")
def apply_system_ops(system_id: str, body: SystemOps, response: Response, if_match: str | None = _IF_MATCH,
                     user: AuthenticatedUser = Depends(require_designer)):
    before: list[dict[str, Any]] = []
    result = _store.apply(user.role, system_id, body.ops, expected_revision=_expected(if_match, system_id),
                          dry_run=body.dryRun, actor=user.email, actor_type=user.auth_type,
                          now=datetime.now(timezone.utc).isoformat(), read_sources=_view_service().sources,
                          on_before=before.append if body.dryRun else None)
    if before:
        result["delta"] = _call_engine(_view_service().view, result, baseline=before[0], role=user.role)["delta"]
    return _with_etag(result, response)


@router.get("/{system_id}/view", response_model=SystemView, summary="Derive a system's view",
            responses={202: {"description": "A board is still being prepared; the view is partial. Retry."}})
def get_system_view(
    system_id: str,
    response: Response,
    release: int | None = Query(default=None, ge=1, description="A frozen release number; absent for working revision."),
    occurrence: str | None = Query(default=None, description="Only this occurrence and what touches it."),
    connection: str | None = Query(default=None, description="Only this connection, its nets and findings."),
    net: str | None = Query(default=None, description="Only the system net with this id or name."),
    severity: Literal["error", "warning", "info"] | None = Query(
        default=None, description="Only findings of this severity or worse."),
    user: AuthenticatedUser = Depends(require_viewer),
):
    if release is not None:
        record = _store.release_record(user.role, system_id, release)
        if record is None:
            raise icd_job.ReleaseNotFound()
        rev = int(record["revision"] or 0)
        etag = preconditions.etag(system_store.ETAG_KIND, system_id, rev)
        if not any((occurrence, connection, net, severity)):
            response.headers["ETag"] = etag
            return {"systemId": system_id, "revision": rev, "etag": etag,
                    "status": "ready", "retryAfterSeconds": None, **record["view"]}
        frozen_system = {"id": system_id, "revision": rev, "etag": etag, "document": _release_document(record)}
        view = _call_engine(_view_service().view, frozen_system,
                            filter={"occurrence": occurrence, "connection": connection, "net": net,
                                    "severity": severity}, role=user.role)
        _apply_pending_headers(response, etag, view["status"], view.get("retryAfterSeconds"))
        return view
    system = _store.read(user.role, system_id)
    view = _call_engine(_view_service().view, system,
                        filter={"occurrence": occurrence, "connection": connection, "net": net, "severity": severity},
                        role=user.role)
    if view["status"] == "ready" and not any((occurrence, connection, net, severity)):
        _store.remember_counts(system_id, system["revision"], view["counts"])
    _apply_pending_headers(response, system["etag"], view["status"], view.get("retryAfterSeconds"))
    return view


@router.get("/{system_id}/scene", response_model=SystemScene, summary="A system's 3D scene: models and body poses",
            responses={202: {"description": "A board or model is still being prepared; the scene is partial. Retry."},
                       412: {"description": "`revision` names an older revision."}})
def get_system_scene(
    system_id: str,
    response: Response,
    revision: int | None = Query(default=None, ge=1, description="The revision you read; refused (412) if it moved on."),
    user: AuthenticatedUser = Depends(require_viewer),
):
    system = _store.read(user.role, system_id)
    if revision is not None and revision != system["revision"]:
        raise system_store.StaleSystem(system_id, system["revision"])
    view = _call_engine(_view_service().view, system, role=user.role)
    scene = system_scene.build(system, view, _scene_for(user))
    _apply_pending_headers(response, system["etag"], scene["status"], system_engine.RETRY_AFTER_SECONDS)
    return scene


@router.get("/{system_id}/changes", response_model=SystemChanges, summary="Review a system's available changes")
def get_system_changes(
    system_id: str,
    response: Response,
    occurrence: str | None = Query(default=None, description="Only this occurrence's change."),
    user: AuthenticatedUser = Depends(require_viewer),
):
    system = _store.read(user.role, system_id)
    response.headers["ETag"] = system["etag"]
    return _call_engine(_view_service().changes, system, occurrence=occurrence, role=user.role)


def _trace_target_system(role: Any, system_id: str, release: int | None) -> dict[str, Any]:
    if release is not None:
        record = _store.release_record(role, system_id, release)
        if record is None:
            raise icd_job.ReleaseNotFound()
        return {"id": system_id, "revision": int(record["revision"] or 0), "document": _release_document(record)}
    return _store.read(role, system_id)


def _trace_one(system: dict[str, Any], target: str, *, depth: str, bridge_passives: bool, role: Any) -> dict[str, Any]:
    if depth == "connector" and not bridge_passives:
        return _call_engine(_view_service().trace, system, target, role=role)
    return _call_engine(
        _view_service().trace, system, target, depth=depth, bridge_passives=bridge_passives, role=role
    )


def _snapshot_view(role: Any, system_id: str, ref: str) -> tuple[str, dict[str, Any]]:
    raw = ref.strip().lower()
    if raw in ("working", "head", "current"):
        system = _store.read(role, system_id)
        return f"working@r{system['revision']}", _call_engine(_view_service().view, system, role=role)
    num_text = raw[1:] if raw.startswith("r") else raw
    if not num_text.isdigit() or int(num_text) < 1:
        raise errors.BadRequest(f"Invalid revision reference {ref!r}; expected 'working' or a release number")
    number = int(num_text)
    record = _store.release_record(role, system_id, number)
    if record is None:
        raise icd_job.ReleaseNotFound()
    return f"release/{number}", dict(record.get("view") or {})


@router.get("/{system_id}/trace", response_model=SystemTrace,
            summary="Trace a pin or net through a system's mates, harnesses, and (optionally) board silicon")
def trace_system_net(
    system_id: str,
    pin: str | None = Query(default=None, min_length=3, max_length=300,
                            description="occurrence/connector/pin (e.g. obc1/J202/14) or net:<id>."),
    net: str | None = Query(default=None, min_length=1, max_length=200,
                            description="System net id or name (alternative to `pin`)."),
    depth: Literal["connector", "silicon"] = Query(default="connector",
                                                   description="connector (default) or silicon (ICs & test points)."),
    bridgePassives: bool = Query(default=False,
                                 description="At silicon depth, traverse non-DNP series passives (R/L/FB/F)."),
    release: int | None = Query(default=None, ge=1, description="A frozen release number; absent for working revision."),
    user: AuthenticatedUser = Depends(require_viewer),
):
    target = pin or (f"net:{net}" if net else None)
    if not target:
        raise errors.BadRequest("Provide either `pin` or `net` to trace")
    system = _trace_target_system(user.role, system_id, release)
    return _trace_one(system, target, depth=depth, bridge_passives=bridgePassives, role=user.role)


@router.post("/{system_id}/trace", response_model=SystemBatchTrace,
             summary="Batch-trace multiple pins or nets through a system")
def batch_trace_system_nets(
    system_id: str,
    body: SystemBatchTraceRequest,
    user: AuthenticatedUser = Depends(require_viewer),
):
    system = _trace_target_system(user.role, system_id, body.release)
    items: list[dict[str, Any]] = []
    for target in body.pins:
        try:
            traced = _trace_one(system, target, depth=body.depth, bridge_passives=body.bridgePassives, role=user.role)
            items.append({"pin": target, "found": True, "trace": traced})
        except errors.NotFound:
            items.append({"pin": target, "found": False})
    return {"systemId": system_id, "revision": system["revision"], "items": items}


@router.get("/{system_id}/diff", response_model=SystemDiff,
            summary="Diff two snapshots (releases or working revision) of a system",
            responses={404: {"description": "No such system or release."}})
def diff_system_revisions(
    system_id: str,
    base: str | None = Query(default=None,
                             description="Baseline release number (e.g. '1' or 'r1') or 'working'; defaults to latest release."),
    head: str = Query(default="working",
                      description="Target release number (e.g. '2') or 'working'."),
    user: AuthenticatedUser = Depends(require_viewer),
):
    baseline = base
    if baseline is None:
        releases = _store.releases(user.role, system_id)
        baseline = str(releases[0]["number"]) if releases else "working"
    from_label, before = _snapshot_view(user.role, system_id, baseline)
    to_label, after = _snapshot_view(user.role, system_id, head)
    return system_diff.diff_views(system_id, from_label, before, to_label, after)


def _view_and_doc_for(role: Any, system_id: str, release: int | None) -> tuple[str, str, dict[str, Any], dict[str, Any]]:
    system = _store.read(role, system_id)
    name = str(system.get("name") or system_id)
    if release is not None:
        record = _store.release_record(role, system_id, release)
        if record is None:
            raise icd_job.ReleaseNotFound()
        return name, f"Release {release}", _release_document(record), dict(record.get("view") or {})
    view = _call_engine(_view_service().view, system, role=role)
    return name, f"rev {system['revision']}", dict(system.get("document") or {}), view


@router.get("/{system_id}/eait", response_model=SystemEaitPackage,
            summary="Build the EAIT ring-out, isolation, power/ΔV budget, and safe-to-mate test package",
            responses={404: {"description": "No such system, release, or harness."}})
def get_system_eait_package(
    system_id: str,
    format: Literal["json", "csv", "pdf"] = Query(default="json", description="Output format: json, csv, or pdf."),
    release: int | None = Query(default=None, ge=1, description="A frozen release number; absent for working revision."),
    harness: str | None = Query(default=None, description="Restrict to one harness id."),
    user: AuthenticatedUser = Depends(require_viewer),
):
    name, ref_label, _doc, view = _view_and_doc_for(user.role, system_id, release)
    package = system_eait.build_eait_package(system_id, name, ref_label, view, harness_id=harness)
    if format == "csv":
        return Response(
            content=system_eait.eait_csv(package),
            media_type="text/csv; charset=utf-8",
            headers={"Content-Disposition": f'attachment; filename="{system_id}-eait.csv"'},
        )
    if format == "pdf":
        context = {"project": name, "revision": ref_label, "date": datetime.now(timezone.utc).strftime("%Y-%m-%d")}
        return Response(
            content=system_eait.eait_pdf(context, package),
            media_type="application/pdf",
            headers={"Content-Disposition": f'attachment; filename="{system_id}-eait.pdf"'},
        )
    return package


@router.get("/{system_id}/firmware-manifest", response_model=SystemFirmwareManifest,
            summary="Export the typed firmware hardware manifest (buses, silicon endpoints, and power-tree DAG)",
            responses={404: {"description": "No such system or release."}})
def get_system_firmware_manifest(
    system_id: str,
    release: int | None = Query(default=None, ge=1, description="A frozen release number; absent for working revision."),
    user: AuthenticatedUser = Depends(require_viewer),
):
    name, ref_label, doc, view = _view_and_doc_for(user.role, system_id, release)
    src = _call_engine(_view_service().sources, doc, role=user.role)
    boards = (src or {}).get("boards") or {}
    board_ifaces: dict[str, dict[str, Any] | None] = {}
    for occ in doc.get("occurrences") or []:
        if occ.get("kind") != "board":
            continue
        source = occ.get("source") or {}
        key = f"{source.get('projectId')}@{source.get('commit')}"
        entry = boards.get(key) or {}
        board_ifaces[str(occ["id"])] = entry.get("systemInterface")
    return system_fw.build_firmware_manifest(system_id, name, ref_label, view, board_ifaces)


@router.get("/{system_id}/occurrences/{occ_id}/parts", response_model=SystemParts,
            summary="List a board occurrence's parts")
def list_system_parts(system_id: str, occ_id: str, user: AuthenticatedUser = Depends(require_viewer)):
    """Every part with pins on a board occurrence's pinned commit. Naming one in a connection, sub-port or
    export makes it a connector of the system (D35), so a connector the catalog does not know can still be
    exported or mated. ``status`` is the board source's: ``pending`` while its design data builds."""
    return _call_engine(_view_service().parts, _store.read(user.role, system_id), occ_id, role=user.role)


@router.get("/{system_id}/releases", response_model=SystemReleasePage, summary="List a system's releases")
def list_system_releases(system_id: str, user: AuthenticatedUser = Depends(require_viewer)):
    return {"items": _store.releases(user.role, system_id)}


@router.get("/{system_id}/releases/{number}", response_model=SystemReleaseDetail,
            summary="Read a frozen system release snapshot",
            responses={404: {"description": "No such system or release."}})
def get_system_release(system_id: str, number: int, user: AuthenticatedUser = Depends(require_viewer)):
    record = _store.release_record(user.role, system_id, number)
    if record is None:
        raise icd_job.ReleaseNotFound()
    return record


@router.get("/{system_id}/parents", response_model=SystemParentPage,
            summary="List the systems that place a system as a package")
def list_system_parents(system_id: str, user: AuthenticatedUser = Depends(require_viewer)):
    """Every system you can see whose current document places this one as a package, by name, with how its
    sheet orders the package's pins. Arrange uses it to line export labels up with those pins (S5)."""
    return {"items": _store.parents(user.role, system_id)}


@router.post("/{system_id}/releases", response_model=SystemRelease, status_code=201, summary="Release a system",
             responses={422: {"description": "Blocked: a source is pending, an error is open, or a package "
                                             "contains the system (`system_release_blocked`, with `blockers`)."}})
def release_system(system_id: str, body: SystemReleaseCreate, if_match: str | None = _IF_MATCH,
                   user: AuthenticatedUser = Depends(require_designer)):
    return _store.release(user.role, system_id, label=body.label, expected_revision=_expected(if_match, system_id),
                          engine=_view_service(), actor=user.email, actor_type=user.auth_type)


@router.post("/{system_id}/icd", response_model=SystemIcdQueued, status_code=202,
             summary="Queue a system's interface control document (PDF, CSV, or JSON)",
             responses={404: {"description": "No such system or release."},
                        412: {"description": "If-Match names an older revision."}})
def generate_system_icd(system_id: str, body: SystemIcdRequest, if_match: str | None = _IF_MATCH,
                        user: AuthenticatedUser = Depends(require_viewer)):
    system = _read_checked(user.role, system_id, if_match)
    return icd_job.queue(system, fmt=body.format, release=body.release, requested_by=user.email)
