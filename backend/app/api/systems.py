"""System Builder's systems. Mounted only while ``PRISM_SYSTEMS_ENABLED`` is on.

Reads follow folder visibility; writes need the ``design`` action and
``If-Match`` with the system's ETag. Every edit is a batch of ops on
``POST /systems/{id}/ops`` that saves the working copy; ``dryRun`` shows its
effect without saving. Only ``POST /systems/{id}/revisions``, an export, makes
a revision.
"""

from __future__ import annotations

import json
import re
from typing import Annotated, Any, Literal

from fastapi import APIRouter, Depends, Header, Path as PathParam, Query, Request, Response
from fastapi.concurrency import run_in_threadpool
from fastapi.responses import FileResponse, JSONResponse
from pydantic import BaseModel, ConfigDict, Field

from app.core import errors, policy, preconditions
from app.core.security import AuthenticatedUser, require_designer, require_viewer
from app.api._blocking import run_large_read, run_picture
from app.api.mcp_base_url import base_url
from app.systems import addables as system_addables, cad_links, engine as system_engine, harness_files, harness_outputs, masking, models as system_models, ops_reference, pictures
from app.systems import scene as system_scene, store as system_store

router = APIRouter(prefix="/api/systems", tags=["systems"])
_store = system_store.SystemStore()
_cad_links = cad_links.CadLinks()
_models = system_models.SystemModels()
_engine: system_engine.Engine | None = None


def _engine_service() -> system_engine.Engine:
    global _engine
    if _engine is None:
        _engine = system_engine.default_engine()
    return _engine


class SystemLatestRevision(BaseModel):
    number: int
    label: str
    exportedAt: str


class SystemSummary(BaseModel):
    model_config = ConfigDict(extra="allow", populate_by_name=True)

    etag: str
    id: str
    name: str
    folderId: str | None
    #: The last exported version; null until one is exported.
    latestRevision: SystemLatestRevision | None
    #: Whether the design differs from ``latestRevision``. Moving blocks on the sheet does not count.
    unexportedChanges: bool
    createdBy: str
    createdAt: str
    updatedBy: str
    updatedAt: str


class SystemOut(SystemSummary):
    #: The working copy.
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
    #: With ``dryRun``: findings raised and cleared, connection status changes and net counts.
    delta: dict[str, Any] | None = None


class SystemViewBody(BaseModel):
    """What the engine derives: occurrences, connections, system nets, exports, harnesses, suggestions and findings."""

    model_config = ConfigDict(extra="allow")

    status: Literal["ready", "pending"]
    retryAfterSeconds: int | None = None
    occurrences: list[dict[str, Any]]
    connections: list[dict[str, Any]]
    nets: list[dict[str, Any]]
    exports: list[dict[str, Any]]
    #: Each with its ends, wires and lengths, what each cavity takes, the wires it could add (``proposed``) and its ``bom``.
    harnesses: list[dict[str, Any]] = []
    #: Where each occurrence and body sits in 3D, and what decided it.
    places: list[dict[str, Any]] = []
    #: Each with the ``accept-subport-suggestion`` op that stores it once the client adds an ``id``.
    subportSuggestions: list[dict[str, Any]] = []
    #: Mates, accepted with ``accept-suggestions``.
    suggestions: list[dict[str, Any]] = []
    findings: list[dict[str, Any]]
    counts: dict[str, int]


class SystemView(SystemViewBody):
    systemId: str
    etag: str


class SystemChanges(BaseModel):
    """Each occurrence with a newer source: the interface diff, what it touches and the op that accepts it."""

    systemId: str
    etag: str
    changes: list[dict[str, Any]]


class SystemNets(BaseModel):
    """Nets that match a search, best first. Each has the ``start`` a trace takes, the ``board`` it matched on, its
    other ``names``, and how many ``boards`` and connector ``pins`` it reaches."""

    systemId: str
    status: Literal["ready", "pending"]
    retryAfterSeconds: int | None = None
    nets: list[dict[str, Any]]
    total: int


class SystemTrace(BaseModel):
    """Everything a net reaches, nearest first. A segment is the net on one board: ``from`` says how it was reached,
    ``pins`` are its connector pins with what each meets (``to``) or why it stops (``stop``), ``parts`` its chips, and
    ``series`` the two-pin parts a trace can go on ``through``."""

    systemId: str
    status: Literal["ready", "pending"]
    retryAfterSeconds: int | None = None
    names: list[str]
    segments: list[dict[str, Any]]


class SystemPlacement(BaseModel):
    systemId: str
    system: str
    #: The board's occurrence ids from the system down, joined by ``/``, as a trace takes them.
    at: str
    #: Their names.
    path: list[str]
    commit: str


class SystemPlacementPage(BaseModel):
    items: list[SystemPlacement]


class SystemPart(BaseModel):
    reference: str
    value: str
    mpn: str | None
    libId: str
    footprint: str | None
    pins: int


class SystemParts(BaseModel):
    systemId: str
    occurrence: str
    status: Literal["ready", "pending", "failed", "restricted"]
    items: list[SystemPart]


class SystemExport(BaseModel):
    label: str = Field(default="", max_length=system_store.MAX_LABEL)


class SystemRevision(BaseModel):
    """An exported version of a system. It never changes."""

    systemId: str
    number: int
    label: str
    #: Every system its packages contain, at any depth.
    contains: list[str]
    exportedBy: str
    exportedAt: str


class SystemRevisionPage(BaseModel):
    items: list[SystemRevision]


class SystemExported(SystemRevision):
    #: False when nothing had changed since this revision, so no new one was made.
    created: bool


class SystemRevisionDetail(SystemRevision):
    #: The document with every source pinned exactly.
    document: dict[str, Any]
    view: SystemViewBody
    #: True when it holds a board you do not have access to, whose pins and nets are left out.
    partial: bool


class SystemAddable(BaseModel):
    """Something a system can place: ``source`` is what ``add-occurrence`` pins (null: it cannot be read)."""

    kind: Literal["board", "device", "package"]
    name: str
    detail: str | None
    source: dict[str, Any] | None


class SystemAddablePage(BaseModel):
    items: list[SystemAddable]


_IF_MATCH = Header(default=None, alias="If-Match", description="The system's etag from the read the change is based on.")
_PENDING: dict[int | str, dict[str, Any]] = {
    202: {"description": "A board is still being prepared; the answer is partial. Retry."}}


def _with_etag(system: dict[str, Any], response: Response) -> dict[str, Any]:
    response.headers["ETag"] = system["etag"]
    return system


def _expected(if_match: str | None, system_id: str) -> int | None:
    return preconditions.int_version(preconditions.parse_if_match(if_match, system_store.ETAG_KIND, system_id))


def _retry(response: Response, view: dict[str, Any]) -> None:
    if view["status"] == "pending":
        response.status_code = 202
        response.headers["Retry-After"] = str(view["retryAfterSeconds"])


@router.get("", response_model=SystemPage, summary="List systems")
def list_systems(user: AuthenticatedUser = Depends(require_viewer)):
    return {"items": _store.list(user.role)}


@router.post("", response_model=SystemOut, status_code=201, summary="Create a system")
def create_system(body: SystemCreate, response: Response, user: AuthenticatedUser = Depends(require_designer)):
    return _with_etag(_store.create(user.role, name=body.name, folder_id=body.folderId, actor=user.email,
                                    actor_type=user.auth_type), response)


@router.get("/addables", response_model=SystemAddablePage,
            summary="Search what a system can place: projects, ready devices, system revisions")
def search_system_addables(
    q: str = Query(default="", max_length=200, description="Matches names; empty lists everything."),
    system: str | None = Query(default=None, max_length=200,
                               description="The system being edited: it and revisions containing it are left out."),
    limit: int = Query(default=20, ge=1, le=100, description="At most this many of each kind."),
    user: AuthenticatedUser = Depends(require_viewer),
):
    return {"items": system_addables.search(user.role, q, system=system, limit=limit,
                                            devices=policy.role_allows(user.role, "catalog_read"))}


@router.get("/placements", response_model=SystemPlacementPage, summary="Find the systems a board is placed in")
def list_system_placements(project: str = Query(min_length=1, max_length=200, description="The board's project."),
                           user: AuthenticatedUser = Depends(require_viewer)):
    """Every place it has in a system you can see, inside packages too."""
    return {"items": _store.placements(user.role, project)}


class SystemOpField(BaseModel):
    name: str
    required: bool
    description: str
    #: The entries of ``shapes`` it takes.
    shapes: list[str] = []


class SystemOpShape(BaseModel):
    name: str
    description: str
    fields: list[SystemOpField]


class SystemOpEntry(BaseModel):
    op: str
    group: str
    description: str
    fields: list[SystemOpField]
    #: The op as it is sent, on a system with the items it names.
    example: dict[str, Any]


class SystemOpsReference(BaseModel):
    #: What holds for every op.
    about: list[str]
    ops: list[SystemOpEntry]
    shapes: list[SystemOpShape]


@router.get("/ops", response_model=SystemOpsReference, summary="Read what each op takes")
def get_system_ops_reference(op: list[str] = Query(default=[], max_length=100, description="Only these ops, with the shapes they take."),
                             user: AuthenticatedUser = Depends(require_viewer)):
    """The edits `POST /systems/{id}/ops` applies: their fields, the shapes those take, and an example of each."""
    return ops_reference.read(op)


@router.get("/{system_id}", response_model=SystemOut, summary="Read a system's working copy")
def get_system(system_id: str, response: Response, user: AuthenticatedUser = Depends(require_viewer)):
    return _with_etag(_store.read(user.role, system_id, engine=_engine_service()), response)


class SystemEtag(BaseModel):
    etag: str


@router.get("/{system_id}/etag", response_model=SystemEtag, summary="Read only the etag of a system's working copy")
def get_system_etag(system_id: str, user: AuthenticatedUser = Depends(require_viewer)):
    """To see cheaply whether the document has changed. The system's name, folder and revisions are not in it."""
    return {"etag": _store.etag(user.role, system_id)}


@router.delete("/{system_id}", status_code=204, summary="Delete a system",
               responses={409: {"description": "Another system places it (`system_in_use`)."}})
def delete_system(system_id: str, if_match: str | None = _IF_MATCH,
                  user: AuthenticatedUser = Depends(require_designer)):
    _store.delete(user.role, system_id, expected=_expected(if_match, system_id), actor=user.email,
                  actor_type=user.auth_type)
    return Response(status_code=204)


@router.post("/{system_id}/ops", response_model=SystemOpsResult, summary="Edit a system's working copy")
def apply_system_ops(system_id: str, body: SystemOps, response: Response, if_match: str | None = _IF_MATCH,
                     user: AuthenticatedUser = Depends(require_designer)):
    """Applies the batch all or nothing and saves it. This never makes a revision."""
    return _with_etag(_store.apply(user.role, system_id, body.ops, expected=_expected(if_match, system_id),
                                   dry_run=body.dryRun, engine=_engine_service(), actor=user.email,
                                   actor_type=user.auth_type), response)


@router.get("/{system_id}/view", response_model=SystemView, summary="Derive a system's view", responses=_PENDING)
def get_system_view(
    system_id: str,
    response: Response,
    occurrence: str | None = Query(default=None, description="Only this occurrence and what touches it."),
    connection: str | None = Query(default=None, description="Only this connection, its nets and findings."),
    harness: str | None = Query(default=None, description="Only this harness, its links, nets and findings."),
    net: str | None = Query(default=None, description="Only the system net with this id or name."),
    severity: Literal["error", "warning", "info"] | None = Query(
        default=None, description="Only findings of this severity or worse."),
    user: AuthenticatedUser = Depends(require_viewer),
):
    engine = _engine_service()
    reader = engine.reader(user.role)
    system = _with_etag(_store.read_document(user.role, system_id, engine=engine, reader=reader), response)
    status, retry_after, raw = engine.view_raw(
        system["document"], role=user.role, system_id=system_id, etag=system["etag"], reader=reader,
        filter={"occurrence": occurrence, "connection": connection, "harness": harness, "net": net, "severity": severity},
    )
    _retry(response, {"status": status, "retryAfterSeconds": retry_after})
    # Pass the engine's JSON bytes straight through without parsing or re-dumping multi-megabyte views.
    prefix = json.dumps(
        {"systemId": system_id, "etag": system["etag"], "retryAfterSeconds": retry_after},
        ensure_ascii=False, separators=(",", ":"),
    )[:-1].encode("utf-8")
    body = prefix + (b"," if len(raw) > 2 else b"") + raw[1:]
    return Response(content=body, media_type="application/json", status_code=response.status_code or 200,
                    headers=dict(response.headers))


@router.get("/{system_id}/nets", response_model=SystemNets, summary="Search a system's nets", responses=_PENDING)
def search_system_nets(
    system_id: str,
    response: Response,
    q: str = Query(min_length=1, max_length=200, description="Part of a net or pin name, a connector and pin (`J4 12`), or a whole wire number (`H1-W7`, `W7`)."),
    limit: int = Query(default=50, ge=1, le=200),
    user: AuthenticatedUser = Depends(require_viewer),
):
    """Finds a net by its name on any board, packages included, or by a wire or patch connector pin (`PC1 12`) that carries
    it. Nets that only share a name are listed apart."""
    engine = _engine_service()
    reader = engine.reader(user.role)
    system = _with_etag(_store.read_document(user.role, system_id, engine=engine, reader=reader), response)
    found = engine.nets(system["document"], q, role=user.role, limit=limit, reader=reader)
    _retry(response, found)
    return {"systemId": system_id, **found}


@router.get("/{system_id}/trace", response_model=SystemTrace, summary="Follow a net from board to board",
            responses={**_PENDING, 404: {"description": "No such net or pin that you can see (`system_net_not_found`)."}})
def trace_system_net(
    system_id: str,
    response: Response,
    at: str = Query(default="", max_length=1000, description="The board's occurrence ids from the system down, joined by `/`. With `item`, the package it is in, if any."),
    net: str | None = Query(default=None, max_length=1000, description="The board's net."),
    conn: str | None = Query(default=None, max_length=200, description="With `pin`: a connector or part, instead of `net`."),
    pin: str | None = Query(default=None, max_length=200),
    item: str | None = Query(default=None, max_length=200, description="A wire or patch connector pin instead, such as `h1/w7` or `pc1/12`."),
    through: list[str] = Query(default=[], max_length=100, description="Series parts to go on through, by `series[].id`."),
    user: AuthenticatedUser = Depends(require_viewer),
):
    """Follows mates and links, packages included. A net never continues by name alone, and stops at a series part
    unless ``through`` names it."""
    if item is None and (not at or (net is None and (conn is None or pin is None))):
        raise errors.Invalid("Name a board with a net or a connector and pin, or a wire")
    engine = _engine_service()
    reader = engine.reader(user.role)
    system = _with_etag(_store.read_document(user.role, system_id, engine=engine, reader=reader), response)
    found = engine.trace(system["document"], {"at": at, "net": net, "conn": conn, "pin": pin, "item": item},
                         role=user.role, through=through, reader=reader)
    if found is None:
        raise errors.NotFound("This system has no such net", code="system_net_not_found")
    _retry(response, found)
    return {"systemId": system_id, **found}


@router.get("/{system_id}/changes", response_model=SystemChanges, summary="Review a system's available changes")
def get_system_changes(
    system_id: str,
    response: Response,
    occurrence: str | None = Query(default=None, description="Only this occurrence's change."),
    user: AuthenticatedUser = Depends(require_viewer),
):
    engine = _engine_service()
    reader = engine.reader(user.role)
    system = _with_etag(_store.read_document(user.role, system_id, engine=engine, reader=reader), response)
    changes = engine.changes(system["document"], role=user.role, occurrence=occurrence, reader=reader)
    return {"systemId": system_id, "etag": system["etag"], "changes": changes}


@router.get("/{system_id}/occurrences/{occurrence_id}/parts", response_model=SystemParts,
            summary="List a placed board's parts")
def list_system_parts(system_id: str, occurrence_id: str, user: AuthenticatedUser = Depends(require_viewer)):
    """Every part with pins at the board's pinned commit. Naming one in a mate, link, sub-port or export makes
    it a connector of the system. ``status`` is ``pending`` while the board's design data builds."""
    system = _store.read_document(user.role, system_id, engine=_engine_service())
    return {"systemId": system_id, **_engine_service().parts(system["document"], occurrence_id, role=user.role)}


@router.get("/{system_id}/revisions", response_model=SystemRevisionPage, summary="List a system's revisions")
def list_system_revisions(system_id: str, user: AuthenticatedUser = Depends(require_viewer)):
    return {"items": _store.revisions(user.role, system_id)}


@router.post("/{system_id}/revisions", response_model=SystemExported, status_code=201,
             summary="Export a system as its next revision",
             responses={200: {"model": SystemExported, "description": "Nothing changed since the latest revision, which is returned."},
                        422: {"description": "Blocked (`system_export_blocked`, with `blockers`): a source is pending, "
                                             "an error is open, a board is not visible to you, or a package contains "
                                             "the system."}})
def export_system(system_id: str, body: SystemExport, response: Response, if_match: str | None = _IF_MATCH,
                  user: AuthenticatedUser = Depends(require_designer)):
    exported = _store.export(user.role, system_id, label=body.label, expected=_expected(if_match, system_id),
                             engine=_engine_service(), actor=user.email, actor_type=user.auth_type)
    if not exported["created"]:
        response.status_code = 200
    return exported


@router.get("/{system_id}/revisions/{number}", response_model=SystemRevisionDetail, summary="Read a revision",
            responses=_PENDING)
def get_system_revision(system_id: str, number: int, response: Response,
                        user: AuthenticatedUser = Depends(require_viewer)):
    revision = _store.revision(user.role, system_id, number, engine=_engine_service())
    _retry(response, revision["view"])
    return revision


class SystemModel(BaseModel):
    """A 3D model someone brought in. ``add-body`` places it by its ``key``."""

    key: str
    name: str
    kind: Literal["step", "glb"]
    #: Which way is up in the file ``url`` serves.
    up: Literal["y", "z"]
    #: Its box in the model's own frame, Z up.
    boundsMm: dict[str, list[float]]
    #: The model as a GLB.
    url: str


class SceneItem(BaseModel):
    #: Its ids from the system down, joined by `/`.
    path: str
    parent: str | None
    kind: Literal["board", "device", "package", "body", "patch"]
    name: str
    #: `set` by someone, lined up by a `mate`, or `unplaced` and set beside the rest.
    source: Literal["set", "mate", "unplaced"]
    #: Where it sits in its parent's frame. A board's zero is halfway through it, Z out of its top.
    translationMm: tuple[float, float, float]
    rotation: tuple[float, float, float, float]
    #: Null when its size is not known.
    boundsMm: dict[str, list[float]] | None
    #: The CAD design its place was taken from.
    measured: dict[str, Any] | None
    restricted: bool
    #: A board's entry in ``assets``.
    asset: str | None
    model: SystemModel | None
    #: Whether a package's contents are listed too.
    opened: bool


class SceneAsset(BaseModel):
    id: str
    status: Literal["ready", "building", "failed"]
    bundleUrl: str | None
    detail: str | None = None


class SceneMate(BaseModel):
    #: ``h1``, or ``package/h1``.
    harness: str
    end: str
    model: SystemModel
    #: Takes the model to its mating frame: zero on the mating face, Z the way it mates, pin 1 at -X. Column-major.
    matrixMm: list[float]


class SystemScene(BaseModel):
    systemId: str
    etag: str
    status: Literal["ready", "pending"]
    retryAfterSeconds: int | None = None
    items: list[SceneItem]
    assets: list[SceneAsset]
    #: The harnesses in opened packages. The system's own are in its view.
    harnesses: list[dict[str, Any]]
    #: The harness connectors whose part has a 3D model.
    mates: list[SceneMate]


@router.get("/{system_id}/scene", response_model=SystemScene, summary="Read what a system's 3D view draws", responses=_PENDING)
def get_system_scene(system_id: str, response: Response, user: AuthenticatedUser = Depends(require_viewer)):
    """Everything in the system, packages opened down to their boards, and where each sits."""
    engine = _engine_service()
    reader = engine.reader(user.role)
    system = _with_etag(_store.read_document(user.role, system_id, engine=engine, reader=reader), response)
    found = system_scene.scene(system["document"], system_id, engine=engine, models=_models, role=user.role,
                               etag=system["etag"], reader=reader,
                               read_bundle=lambda project, commit: system_scene.board_bundle(project, commit, requested_by=user.email),
                               read_device=lambda component, revision: system_scene.device_model(component, revision, requested_by=user.email),
                               read_devices=lambda pairs: system_scene.device_models(pairs, requested_by=user.email),
                               read_mate=lambda mpn: system_scene.mating_model(mpn, requested_by=user.email),
                               read_mates=lambda mpns: system_scene.mating_models(mpns, requested_by=user.email))
    _retry(response, found)
    return JSONResponse({"systemId": system_id, "etag": system["etag"], **found}, status_code=response.status_code or 200,
                        headers=dict(response.headers))


@router.get("/{system_id}/board-file", response_class=Response, summary="Download a placed board for a CAD tool",
            responses={200: {"content": {"application/octet-stream": {}}, "description": "The file."},
                       404: {"description": "No such board that you can see, or it has no such file."}})
async def get_system_board_file(
    system_id: str,
    at: str = Query(min_length=1, max_length=1000, description="The board's occurrence ids from the system down, joined by `/`."),
    file: Literal["board.kicad_pcb", "parts.glb"] = Query(description="A KiCad board with only its outline and holes, or its parts as one mesh, Z up, in the board's frame."),
    user: AuthenticatedUser = Depends(require_viewer),
):
    def read() -> bytes:
        document = _store.read_document(user.role, system_id, engine=_engine_service())["document"]
        source = system_scene.find_board(document, at, engine=_engine_service(), role=user.role)
        return system_scene.board_file(source["projectId"], source["commit"], file)

    return Response(content=await run_large_read(read), media_type="application/octet-stream")


@router.post("/{system_id}/models", response_model=SystemModel, status_code=201, summary="Bring in a STEP or GLB model",
             openapi_extra={"requestBody": {"required": True, "content": {
                 "application/octet-stream": {"schema": {"type": "string", "format": "binary"}}}}},
             responses={413: {"description": "The file is too large."},
                        422: {"description": "Not a STEP or GLB file, or one that cannot be read."}})
async def add_system_model(system_id: str, request: Request,
                           name: str = Query(min_length=1, max_length=200, description="The file's name, with its ending."),
                           user: AuthenticatedUser = Depends(require_designer)):
    """The body is the file. This only stores it: ``add-body`` puts it in the system."""
    await run_in_threadpool(_store.check, user.role, system_id)
    most = system_models.MAX_BYTES[system_models.kind_of(name)]
    held = bytearray()
    async for chunk in request.stream():
        held += chunk
        if len(held) > most:
            raise errors.BadRequest(f"The file is over {most // 2**20} MiB", status_code=413)
    return await run_large_read(lambda: _models.add(system_id, name, bytes(held), actor=user.email))


@router.get("/{system_id}/models/{file}", response_class=FileResponse, summary="Download a model",
            responses={200: {"content": {"model/gltf-binary": {}, "model/step": {}}, "description": "The file."},
                       404: {"description": "No such model."}})
def get_system_model(system_id: str, file: Annotated[str, PathParam(pattern=r"^[0-9a-f]{64}\.(glb|step)$")],
                     user: AuthenticatedUser = Depends(require_viewer)):
    """`<key>.glb`, or `<key>.step` for a model that came as one."""
    _store.check_ever(user.role, system_id)
    key, kind = file.split(".")
    return FileResponse(_models.file(system_id, key, kind), media_type="model/gltf-binary" if kind == "glb" else "model/step",
                        headers={"Cache-Control": "private, max-age=31536000, immutable"})


class SystemPicture(BaseModel):
    """A picture someone brought in. ``set-harness`` prints it with a harness's notes, by its ``file``."""

    file: str
    url: str


@router.post("/{system_id}/pictures", response_model=SystemPicture, status_code=201, summary="Bring in a picture",
             openapi_extra={"requestBody": {"required": True, "content": {
                 "application/octet-stream": {"schema": {"type": "string", "format": "binary"}}}}},
             responses={413: {"description": "The file is too large."},
                        422: {"description": "Not a PNG, JPEG or WebP picture (`picture_unsupported`)."}})
async def add_system_picture(system_id: str, request: Request, user: AuthenticatedUser = Depends(require_designer)):
    """The body is the file. It is kept no larger than it prints, and without what a camera writes in it."""
    await run_in_threadpool(_store.check, user.role, system_id)
    held = bytearray()
    async for chunk in request.stream():
        held += chunk
        if len(held) > pictures.MAX_BYTES:
            raise errors.BadRequest(f"The file is over {pictures.MAX_BYTES // 2**20} MiB", status_code=413)
    name = await run_picture(lambda: pictures.SystemPictures().add(system_id, bytes(held)))
    return {"file": name, "url": f"/api/systems/{system_id}/pictures/{name}"}


@router.get("/{system_id}/pictures/{file}", response_class=FileResponse, summary="Download a picture",
            responses={200: {"content": {"image/png": {}, "image/jpeg": {}}, "description": "The file."},
                       404: {"description": "No such picture."}})
def get_system_picture(system_id: str, file: Annotated[str, PathParam(pattern=r"^[0-9a-f]{64}\.(png|jpg)$")],
                       user: AuthenticatedUser = Depends(require_viewer)):
    _store.check_ever(user.role, system_id)
    return FileResponse(pictures.SystemPictures().file(system_id, file), media_type=pictures.MEDIA[file.rsplit(".", 1)[1]],
                        headers={"Cache-Control": "private, max-age=31536000, immutable", "X-Content-Type-Options": "nosniff"})


Coordinate = Annotated[float, Field(ge=-1e6, le=1e6, allow_inf_nan=False)]
Unit = Annotated[float, Field(ge=-1.001, le=1.001, allow_inf_nan=False)]
Millimetres = Annotated[float, Field(gt=0, le=1e6, allow_inf_nan=False)]


class CadAnchor(BaseModel):
    #: Where it is, x, y and z in mm; null when the tool lost the part it was on.
    at: tuple[Coordinate, Coordinate, Coordinate] | None = None
    #: The bend the cable rounds this corner with, instead of passing through it.
    roundMm: Millimetres | None = None


class CadCurve(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    start: tuple[Coordinate, Coordinate, Coordinate] = Field(alias="from")
    to: tuple[Coordinate, Coordinate, Coordinate]
    lengthMm: Millimetres


class CadRoute(BaseModel):
    #: The bundle it routes: `B4`, or `h1/b4`.
    name: str = Field(max_length=200)
    odMm: Millimetres | None = None
    #: Each span's length, when the tool cuts the cable to length.
    lengthsMm: list[Millimetres] | None = Field(default=None, max_length=64)
    anchors: list[CadAnchor] = Field(default=[], max_length=64)
    #: A drawn path's curves, in any order and direction, instead of anchors.
    curves: list[CadCurve] = Field(default=[], max_length=256)


class CadPiece(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    curve: str = Field(max_length=100)
    start: tuple[Coordinate, Coordinate, Coordinate] = Field(alias="from")
    to: tuple[Coordinate, Coordinate, Coordinate]
    lengthMm: Millimetres
    #: Nobody has moved the curve since Prism drew it.
    asDrawn: bool = False
    #: Points along it, close together, for drawing it.
    points: list[tuple[Coordinate, Coordinate, Coordinate]] = Field(default=[], max_length=2000)


class CadDrawn(BaseModel):
    bundle: str = Field(max_length=100)
    a: str = Field(max_length=100)
    b: str = Field(max_length=100)
    curves: list[str] = Field(default=[], max_length=256)


class CadSketch(BaseModel):
    """The harness as Prism drew it in the design, and as someone has shaped it since."""

    #: Its curves, cut wherever another one ends on them.
    pieces: list[CadPiece] = Field(max_length=2000)
    #: Where each connector and branch was last seen.
    places: dict[str, tuple[Coordinate, Coordinate, Coordinate]] = Field(max_length=2000)
    drawn: list[CadDrawn] = Field(max_length=1000)


class CadDesign(BaseModel):
    #: What tells this design from another: its path, or an id while it has never been saved.
    id: str = Field(min_length=1, max_length=2000)
    name: str = Field(min_length=1, max_length=400)


class CadGiven(BaseModel):
    """The points a bundle runs through, and where someone put the branches at its ends."""

    points: list[tuple[Coordinate, Coordinate, Coordinate]] | None = Field(default=None, max_length=100)
    a: tuple[Coordinate, Coordinate, Coordinate] | None = None
    b: tuple[Coordinate, Coordinate, Coordinate] | None = None


class CadLink(BaseModel):
    tool: Literal["solidcraft"]
    design: CadDesign
    routes: list[CadRoute] = Field(max_length=1000)
    sketch: CadSketch | None = None
    #: Bundles whose path there is the one Prism last took from it, which nobody has shaped there since, each with that path's middle point.
    agreed: dict[str, tuple[Coordinate, Coordinate, Coordinate]] = Field(default={}, max_length=1000)
    #: What each bundle shaped in Prism was last drawn from there.
    shapes: dict[str, CadGiven] = Field(default={}, max_length=1000)
    #: The link may draw in the design.
    draws: bool = False
    #: Bundles just drawn there as Prism has them, which answers a ``keep``.
    redrawn: list[str] = Field(default=[], max_length=1000)


class CadLinkInfo(BaseModel):
    tool: str
    #: The design's name.
    design: str
    #: The design is open and being followed now.
    live: bool
    seenAt: str
    linkedBy: str
    #: It may draw in the design, and not only read it.
    draws: bool = False


class CadItem(BaseModel):
    """Something in the design. One whose ``id`` the system does not have is a part to take in."""

    id: str = Field(min_length=1, max_length=200)
    name: str = Field(default="", max_length=400)
    translationMm: tuple[Coordinate, Coordinate, Coordinate]
    #: A unit quaternion, x, y, z and w.
    rotation: tuple[Unit, Unit, Unit, Unit]
    #: The model that draws it, from `POST …/models`, when the design's own part.
    model: str | None = Field(default=None, max_length=200)


class CadPlaces(BaseModel):
    tool: Literal["solidcraft"]
    design: CadDesign
    items: list[CadItem] = Field(max_length=2000)
    #: The system's etag the design has caught up with: what Prism moved since is not in it yet.
    caughtUp: str | None = Field(default=None, max_length=400)


class CadPlace(CadItem):
    model: SystemModel | None = None  # type: ignore[assignment]


class SystemCad(BaseModel):
    #: Null when no design is linked.
    link: CadLinkInfo | None
    caughtUp: str | None
    #: Where the design has each thing now. None of it is in the system until ``set-poses`` takes it.
    items: list[CadPlace]
    #: The harnesses with a design open now, each with a key that changes when the design does.
    harnesses: dict[str, str]


def _system_cad(system_id: str) -> dict[str, Any]:
    harnesses = _cad_links.live(system_id)
    found = _cad_links.read(system_id, cad_links.PLACEMENT)
    if found is None:
        return {"link": None, "caughtUp": None, "items": [], "harnesses": harnesses}
    link = found.pop("link")
    found.pop("keep")
    known = _models.read(system_id, sorted({item["model"] for item in link["items"] if "model" in item}))
    return {"link": {**found, "tool": link["tool"], "design": link["design"]["name"]}, "caughtUp": link.get("caughtUp"), "harnesses": harnesses,
            "items": [{**item, "model": known.get(item.get("model"))} for item in link["items"]]}


@router.get("/{system_id}/cad", response_model=SystemCad, summary="Read where a system's CAD design has things")
def get_system_cad(system_id: str, user: AuthenticatedUser = Depends(require_viewer)):
    _store.check(user.role, system_id)
    return _system_cad(system_id)


@router.put("/{system_id}/cad", response_model=SystemCad, summary="Send where a CAD design has things",
            responses={409: {"description": "Another design is live on this system (`cad_linked_elsewhere`)."}})
def put_system_cad(system_id: str, body: CadPlaces, user: AuthenticatedUser = Depends(require_designer)):
    """What `prism systems link` sends, on every change and every few seconds. The system itself does not change."""
    _store.check(user.role, system_id)
    _cad_links.write(system_id, cad_links.PLACEMENT, body.model_dump(mode="json", exclude_none=True), actor=user.email)
    return _system_cad(system_id)


@router.delete("/{system_id}/cad", status_code=204, summary="Unlink a system's CAD design")
def delete_system_cad(system_id: str, user: AuthenticatedUser = Depends(require_designer)):
    """Places already taken from it stay."""
    _store.check(user.role, system_id)
    _cad_links.remove(system_id, cad_links.PLACEMENT)


class CadBundle(BaseModel):
    bundle: str
    #: `changed` also covers a bundle with no length yet; `missing` has no route named after it.
    state: Literal["same", "changed", "broken", "ambiguous", "missing"]
    lengthMm: float | None
    odMm: float | None
    path: list[list[float]]
    reason: str | None


class CadPortion(BaseModel):
    bundle: str
    share: float


class CadShaped(BaseModel):
    #: The bundle it is, or is most of; null for a new one.
    id: str | None
    a: str
    b: str
    lengthMm: float | None
    source: list[CadPortion] = Field(alias="from")
    #: Where it runs, from ``a``. Null while the design does not say.
    path: list[list[float]] | None
    curves: list[str]
    #: It joins the same connectors as the bundle in Prism does.
    kept: bool


class CadShape(BaseModel):
    """How the harness's own sketch branches. A new branch is ``new1``, ``new2`` and so on."""

    state: Literal["same", "proposed", "behind", "held"]
    reason: str | None
    point: str | None
    bundles: list[CadShaped]
    points: dict[str, list[float]]


class HarnessCad(BaseModel):
    #: Null when no design is linked.
    link: CadLinkInfo | None
    bundles: list[CadBundle]
    #: Routes named after no bundle of this harness.
    unmatched: list[str]
    #: Null when the design has no drawing of this harness.
    shape: CadShape | None = None
    #: Bundles the design is still to draw anew as Prism has them.
    keep: list[str] = []
    #: Bundles shaped in Prism and in the design, where someone has to choose.
    clashes: list[str] = []


def _harness_cad(document: dict[str, Any], system_id: str, harness_id: str) -> dict[str, Any]:
    found = _cad_links.read(system_id, harness_id)
    if found is None:
        return {"link": None, "bundles": [], "unmatched": [], "shape": None}
    link, keep = found.pop("link"), found.pop("keep")
    compared = _engine_service().cad(document, harness_id, {k: v for k, v in link.items() if k not in ("agreed", "shapes", "draws")})
    harness = _harness_of(document, harness_id)
    shaped, agreed = cad_links.shaped_in_prism(harness), link.get("agreed") or {}
    drawn = link.get("shapes") or {}
    changed = {b for b, shape in shaped.items() if not cad_links.same_shape(shape, drawn.get(b))}
    # Shaped in Prism on the very path that is there: the design only has still to be drawn anew.
    behind = {b["id"] for b in harness.get("bundles") or [] if b["id"] in changed and b.get("replaces") and cad_links.near(b["replaces"], agreed.get(b["id"]))}
    bundles = [{**b, "state": "missing", "lengthMm": None, "path": [], "reason": None} if b["bundle"] in behind else b for b in compared["bundles"]]
    kept = sorted(cad_links.standing(keep, shaped))
    return {"link": {**found, "tool": link["tool"], "design": link["design"]["name"], "draws": bool(link.get("draws"))}, **compared, "bundles": bundles,
            "keep": kept, "clashes": [b["bundle"] for b in bundles if b["state"] in ("changed", "same") and b["bundle"] in changed and b["bundle"] not in kept]}


def _harness_of(document: dict[str, Any], harness_id: str) -> dict[str, Any]:
    return next(h for h in document["harnesses"] if h["id"] == harness_id)


def _harness_document(role: Any, system_id: str, harness_id: str) -> dict[str, Any]:
    document = _store.read_document(role, system_id, engine=_engine_service())["document"]
    if not any(h["id"] == harness_id for h in document.get("harnesses") or []):
        raise harness_outputs.HarnessNotFound("No such harness in this system")
    return document


@router.get("/{system_id}/harnesses/{harness_id}/cad", response_model=HarnessCad, summary="Compare a harness with its CAD design")
def get_harness_cad(system_id: str, harness_id: str, user: AuthenticatedUser = Depends(require_viewer)):
    """The linked design's cable routes against the harness's bundles. Nothing here is in the system until an edit
    takes it."""
    return _harness_cad(_harness_document(user.role, system_id, harness_id), system_id, harness_id)


@router.put("/{system_id}/harnesses/{harness_id}/cad", response_model=HarnessCad, summary="Send a CAD design's cable routes",
            responses={409: {"description": "Another design is live on this harness (`cad_linked_elsewhere`)."}})
def put_harness_cad(system_id: str, harness_id: str, body: CadLink, user: AuthenticatedUser = Depends(require_designer)):
    """What `prism systems link` sends, on every change and every few seconds. The system itself does not change."""
    document = _harness_document(user.role, system_id, harness_id)
    link = body.model_dump(mode="json", exclude_none=True, by_alias=True, exclude={"redrawn"})
    _cad_links.write(system_id, harness_id, link, actor=user.email, redrawn=body.redrawn,
                     shaped=cad_links.shaped_in_prism(_harness_of(document, harness_id)))
    return _harness_cad(document, system_id, harness_id)


class CadKeep(BaseModel):
    bundles: list[str] = Field(min_length=1, max_length=1000)
    #: False takes the choice back.
    keep: bool = True


@router.post("/{system_id}/harnesses/{harness_id}/cad/keep", response_model=HarnessCad, summary="Keep Prism's path for bundles shaped in CAD")
def keep_harness_path(system_id: str, harness_id: str, body: CadKeep, user: AuthenticatedUser = Depends(require_designer)):
    """The linked design draws these bundles anew, over what someone shaped there. It does so when it is next open."""
    document = _harness_document(user.role, system_id, harness_id)
    shaped = cad_links.shaped_in_prism(_harness_of(document, harness_id))
    _cad_links.keep(system_id, harness_id, {b: shaped[b] if body.keep else None for b in body.bundles if b in shaped})
    return _harness_cad(document, system_id, harness_id)


class CadSeen(BaseModel):
    #: The design's id, as the links were sent with.
    design: str = Field(min_length=1, max_length=2000)
    harnesses: list[str] = Field(max_length=5000)


class CadStillLinked(BaseModel):
    #: Of those asked for, the ones linked to this design. Any other has to be sent whole.
    harnesses: list[str]
    #: Of those, the bundles to draw anew as Prism has them, by harness.
    keep: dict[str, list[str]] = {}


@router.put("/{system_id}/harnesses/cad/seen", response_model=CadStillLinked, summary="Say that a CAD design is still open")
def put_cad_seen(system_id: str, body: CadSeen, user: AuthenticatedUser = Depends(require_designer)):
    """What `prism systems link` sends every few seconds for harnesses nobody has changed in the design."""
    _store.check(user.role, system_id)
    found = _cad_links.seen(system_id, body.harnesses, body.design)
    return {"harnesses": list(found), "keep": {h: bundles for h, bundles in found.items() if bundles}}


@router.delete("/{system_id}/harnesses/{harness_id}/cad", status_code=204, summary="Unlink a harness's CAD design")
def delete_harness_cad(system_id: str, harness_id: str, user: AuthenticatedUser = Depends(require_designer)):
    """Lengths already taken from it stay."""
    _harness_document(user.role, system_id, harness_id)
    _cad_links.remove(system_id, harness_id)


def _printable(role: Any, system_id: str, revision: int | None) -> tuple[dict[str, Any], dict[str, Any], dict[str, Any], bool, str, str, str]:
    """The system, then the document, view, whether some of it is hidden, label and date of a revision or the working copy, and
    what its files are named for."""
    engine = _engine_service()
    reader = engine.reader(role)
    system = _store.read(role, system_id, engine=engine, reader=reader)
    if revision is None:
        document, label, date = system["document"], "", system["updatedAt"]
        view = engine.view(document, role=role, system_id=system_id, etag=system["etag"], reader=reader)
        partial = not engine.sees_all(document.get("occurrences") or [], role=role, reader=reader)
    else:
        found = _store.revision(role, system_id, revision, engine=engine)
        document, view, partial, label, date = found["document"], found["view"], found["partial"], found["label"], found["exportedAt"]
    # Two drafts of one day are not the same draft.
    date = date[:10] if revision is not None else f"{date[:10]} {date[11:16]} UTC"
    # Half a wire list looks like a whole one, so nothing is printed from a partial view.
    if view["status"] == "pending":
        raise errors.Conflict("A board in this system is still being prepared. Try again shortly.", code="system_pending",
                              headers={"Retry-After": str(view.get("retryAfterSeconds") or 5)})
    return system, document, masking.plain(view) if partial else view, partial, label, date, f"r{revision}" if revision is not None else f"draft-{re.sub(r'[^0-9]', '', date)}"


def _download(body: bytes, name: str, left_out: list[str] | None = None) -> Response:
    headers = {"Content-Disposition": f'attachment; filename="{name}"'}
    if left_out:
        headers["X-Left-Out"] = ", ".join(left_out)
    return Response(content=body, media_type=harness_files.MEDIA[name.rsplit(".", 1)[1]], headers=headers)


@router.get("/{system_id}/bom.csv", response_class=Response, summary="Download a system's harness BOM",
            responses={200: {"content": {"text/csv": {}}, "description": "The file."},
                       404: {"description": "No such system or revision, or a revision with no BOM of the whole system (`system_bom_not_found`)."},
                       409: {"description": "A board is still being prepared (`system_pending`). Retry."}})
def get_system_bom(
    system_id: str,
    revision: int | None = Query(default=None, ge=1, description="An exported revision. Without it, the working copy, marked as a draft."),
    user: AuthenticatedUser = Depends(require_viewer),
):
    """What to buy and cut for all its harnesses together, with feed-throughs and connector savers. The boards' own parts are not in it."""
    system, _, view, partial, _, date, version = _printable(user.role, system_id, revision)
    if view.get("bom") is None:
        raise errors.NotFound(f"Revision {revision} was exported without a BOM of the whole system. Export the system again.", code="system_bom_not_found")
    about = harness_files.about(system["name"], "All", revision, date, partial)
    return _download(harness_files.encoded(harness_outputs.csv_text(harness_outputs.BOM_COLUMNS, harness_outputs.system_bom_rows(view), about)),
                     "_".join([harness_files.clean(system["name"]) or "System", version, "bom.csv"]))


@router.get("/{system_id}/harnesses/{harness_id}/{output}", response_class=Response, summary="Download a harness output",
            responses={200: {"content": {"application/pdf": {}, "text/csv": {}, "application/zip": {}}, "description": "The file. Of `all.zip`, `X-Left-Out` names the files it has to go without."},
                       404: {"description": "No such system, revision or harness, or a revision with no continuity checks (`system_continuity_not_found`)."},
                       409: {"description": "A board is still being prepared (`system_pending`). Retry."},
                       422: {"description": "The harness cannot be printed at 1:1, usually because a bundle has no length (`system_formboard_blocked`)."}})
def get_harness_output(
    system_id: str,
    harness_id: str,
    request: Request,
    output: harness_files.HarnessFile | Literal["all.zip"],
    revision: int | None = Query(default=None, ge=1, description="An exported revision. Without it, the working copy, marked as a draft."),
    paper: Literal["a4", "a3", "single"] = Query(default="a4", description="What `formboard.pdf` prints on: sheets to join, or a single one as large as the harness."),
    label: list[Literal["connectors", "bundles", "wires"]] = Query(default=["connectors", "bundles"], description="What the labels files hold labels for."),
    label_size: Literal["small", "large"] = Query(default="small", description="The A4 label sheet of `labels.pdf`: 65 of 38.1 × 21.2 mm, or 21 of 63.5 × 38.1 mm."),
    to_scale: bool = Query(default=False, description="Draw `drawing.pdf` as Layout shows it with To scale on, each bundle in proportion to its length."),
    user: AuthenticatedUser = Depends(require_viewer),
):
    """The drawing holds the layout and every table, `formboard.pdf` the harness at 1:1, and the CSV files one table each;
    `matings.csv` says what plugs into what. The continuity files are the checks to make on the harness unplugged at every
    end: what joins, what each resistor or diode reads, and what stays open. `cut-list.csv` has a row for each cut a machine makes,
    and `tester.csv` what joins as a from-to list. `all.zip` holds every file. A label carries a QR code: a wire's opens its trace, a connector's or
    bundle's the harness with it selected. A board you cannot see keeps its pins and nets out, as in the view."""
    system, document, view, partial, note, date, version = _printable(user.role, system_id, revision)
    try:
        harness = harness_outputs.harness(view, harness_id)
    except harness_outputs.HarnessNotFound:
        if revision is None:
            raise
        raise harness_outputs.HarnessNotFound(f"Revision {revision} does not have this harness") from None
    source = harness_files.Source(system_id=system_id, system=system["name"], harness=harness, layout=document.get("layout") or {}, revision=revision,
                                  date=date, version=version, label=note, partial=partial, base_url=base_url(request),
                                  picture=lambda name: pictures.SystemPictures().file(system_id, name).read_bytes())
    options = harness_files.Options(paper=paper, label=label, label_size=label_size, to_scale=to_scale)
    name = harness_files.file_name(source, output, to_scale)
    if output == harness_files.ALL:
        body, left_out = harness_files.make_all(source, options)
        return _download(body, name, left_out)
    return _download(harness_files.make(source, output, options), name)
