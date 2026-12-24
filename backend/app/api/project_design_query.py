"""Design-query routes of /api/projects (ADR scripting-and-mcp §3.3, §3.8).

Four reads over a revision's semantic index: search, one component, one net, and a
component's circuit neighbourhood.
Every answer names the resolved ``commit`` and the bundle's ``designKey``, so a
caller can reproduce and cite it. The revision defaults to the checkout's
``HEAD``; a full commit id is immutable and is served with the pinned cache
header, any other revision revalidates.

The project lookup is role-aware and the index read runs off the event loop.
Index parsing is cached by bundle revision key and generator, so a search
followed by a component read parses the member once.
"""

from __future__ import annotations

import asyncio
import hashlib
import json
from typing import Annotated, Any, Dict, List, Literal, Optional

from fastapi import APIRouter, Depends, Query, Request, Response
from pydantic import BaseModel, Field, StringConstraints

from app.api._helpers import PINNED_CACHE_CONTROL, etag_matches, get_project_for_role_or_404
from app.api.pagination import decode_cursor, encode_cursor
from app.core.errors import BadRequest, NotFound
from app.core.security import AuthenticatedUser, require_viewer
from app.services.design_query import board_summary as design_board_summary
from app.services.design_query import index as design_index
from app.services.design_query import neighborhood as design_neighborhood
from app.services.design_query import pins as design_pins
from app.services.design_query import revision as design_revision
from app.services.design_query import through as design_through

router = APIRouter(dependencies=[Depends(require_viewer)])

_DEFAULT_KINDS: List[Literal["component", "net"]] = ["component", "net"]


class DesignRevisionOut(BaseModel):
    commit: str
    designKey: Optional[str] = None


class DesignSearchHit(BaseModel):
    kind: Literal["component", "net"]
    reference: Optional[str] = None
    name: Optional[str] = None
    value: Optional[str] = None
    footprint: Optional[str] = None
    matched: Literal["reference", "value", "field", "name"]
    field: Optional[str] = None


class DesignSearchOut(BaseModel):
    revision: DesignRevisionOut
    query: str
    results: List[DesignSearchHit]


class DesignPinOut(BaseModel):
    pin: str
    pinName: str = ""
    net: Optional[str] = None
    netUid: Optional[str] = None
    pinType: Optional[str] = Field(default=None, description="The electrical type KiCad gives the pin (INPUT, POWER_IN, PASSIVE, ...).")


class DesignAssemblyOut(BaseModel):
    dnp: Optional[bool] = None
    excludeFromBom: Optional[bool] = None
    excludeFromBoard: Optional[bool] = None
    excludeFromSim: Optional[bool] = None
    excludeFromPosFiles: Optional[bool] = None


class DesignComponent(BaseModel):
    reference: str
    componentUid: Optional[str] = None
    value: str = ""
    footprint: str = ""
    libraryRef: Optional[str] = None
    sheet: Optional[str] = None
    page: Optional[str] = None
    dnp: bool = False
    inBom: Optional[bool] = None
    assembly: DesignAssemblyOut = Field(default_factory=DesignAssemblyOut)
    fields: Dict[str, str] = Field(default_factory=dict)
    pins: List[DesignPinOut] = Field(default_factory=list)


class DesignComponentOut(BaseModel):
    revision: DesignRevisionOut
    component: DesignComponent


class DesignNetPin(BaseModel):
    reference: str
    pin: str
    pinName: str = ""
    pinType: Optional[str] = Field(default=None, description="The electrical type KiCad gives the pin (INPUT, POWER_IN, PASSIVE, ...).")
    value: str = Field(default="", description="The value of the part the pin belongs to.")


class DesignNetVia(BaseModel):
    reference: str
    value: str = ""


class DesignNetPath(BaseModel):
    via: List[DesignNetVia] = Field(description="The series passives crossed, in order.")
    net: str = Field(description="The net the path lands on.")
    power: bool = Field(description="True when that net is a rail (a power pin on it, or a ground name).")
    stop: Literal["power", "ic", "depth", "end"] = Field(
        description="Why the path ends: a rail, a part that is not a series passive, the hop limit, or nothing further."
    )
    pinCount: int = Field(description="Non-passive pins on the landing net; pins lists the first few.")
    pins: List[DesignNetPin] = Field(default_factory=list)


class DesignNet(BaseModel):
    name: str
    netUid: Optional[str] = None
    netClass: str = ""
    aliases: List[str] = Field(default_factory=list)
    components: List[str] = Field(default_factory=list)
    pins: List[DesignNetPin] = Field(default_factory=list)
    through: Optional[List[DesignNetPath]] = Field(
        default=None,
        description=(
            "Only with follow_passives: where the net leads through its series passives "
            "(R, L, FB, fuse, jumper), one to two hops, stopping at a rail or a part that is not a series passive."
        ),
    )


class DesignNetOut(BaseModel):
    revision: DesignRevisionOut
    net: DesignNet


class DesignNeighborPart(BaseModel):
    reference: str
    value: str = ""
    footprint: str = ""
    distance: int = Field(description="Hops from the start part (0 is the start part).")
    id: Optional[str] = Field(
        default=None,
        description="Set only when the reference is not unique in the revision: the footprint UUID, else the occurrence id, else the component id.",
    )
    sheet: Optional[str] = Field(default=None, description="The start part's sheet instance path (names form); not set on other parts.")
    sheets: List[str] = Field(
        default_factory=list,
        description="Every sheet instance path the start part's symbol is drawn on (a multi-unit part spans several); not set on other parts.",
    )
    rails: List[str] = Field(
        default_factory=list,
        description="The power nets the part's pins tie to (a pull-up's other pin on its supply); not set on the start part, whose rails are in powerConnections.",
    )


class DesignNeighborPin(BaseModel):
    reference: str
    id: Optional[str] = Field(default=None, description="Set only when the reference is not unique: the part's id, as in the parts rows.")
    pin: str
    pinName: str = ""
    pinType: Optional[str] = None


class DesignNeighborNet(BaseModel):
    name: str
    netClass: str = ""
    distance: int = Field(description="Hops from the start part to the nearest part on the net (0: the start part is on it).")
    power: bool = Field(description="True when a pin on the net is power_in or power_out.")
    boundary: bool = Field(description="True when the net reaches parts outside the neighbourhood; false is internal.")
    pinCount: int = Field(description="Pins on the net that belong to parts inside the neighbourhood.")
    pins: List[DesignNeighborPin] = Field(default_factory=list)


class DesignBoundaryPort(BaseModel):
    net: str
    distance: int
    outsidePartCount: int
    outsidePinCount: int
    outsideParts: List[str] = Field(default_factory=list, description="One entry per component: REF, or REF[id] when the reference is not unique.")


class DesignRailPassive(BaseModel):
    reference: str
    id: Optional[str] = Field(default=None, description="Set only when the reference is not unique, as in the parts rows.")
    value: str = ""


class DesignPowerConnection(BaseModel):
    net: str
    netClass: str = ""
    pinTypes: List[str] = Field(description="The power pin types (POWER_IN, POWER_OUT) found on the net.")
    pinCount: int = Field(description="The start part's pins on the net; pins lists the first few.")
    pins: List[DesignNeighborPin] = Field(default_factory=list, description="The start part's pins on the net.")
    passiveCount: int = Field(
        default=0,
        description=(
            "Two-pin parts on this rail whose other pin is on another of the start part's own rails (its decoupling "
            "and bulk capacitors). Each part is counted once, under the rail of the pair with fewer pins."
        ),
    )
    passives: List[DesignRailPassive] = Field(default_factory=list, description="The first few: same sheet as the start part first, then reference order.")


class DesignFloatingPin(BaseModel):
    reference: str
    id: Optional[str] = None
    pin: str
    net: str


class DesignNeighborTotals(BaseModel):
    parts: int
    nets: int = Field(description="Nets with two or more pins, power nets excluded unless walked.")
    boundaryNets: int
    floatingPins: int
    powerNets: int


class DesignNeighborhood(BaseModel):
    start: DesignNeighborPart
    depth: int
    excludePowerNets: bool
    parts: List[DesignNeighborPart]
    nets: List[DesignNeighborNet]
    boundaryPorts: List[DesignBoundaryPort]
    floatingPins: List[DesignFloatingPin] = Field(description="Single-pin nets (unconnected pins) of parts inside, apart from nets.")
    powerConnections: List[DesignPowerConnection]
    totals: DesignNeighborTotals
    truncated: bool = Field(description="True when parts, nets, pins or outside parts were cut to bound the answer; totals are untruncated.")


class DesignNeighborhoodOut(BaseModel):
    revision: DesignRevisionOut
    neighborhood: DesignNeighborhood


class DesignComponentsOut(BaseModel):
    revision: DesignRevisionOut
    #: The components found, in the order asked.
    components: List[DesignComponent]
    #: The references asked for that the revision has no component for.
    missing: List[str] = Field(default_factory=list)


class DesignNetsOut(BaseModel):
    revision: DesignRevisionOut
    #: The nets found, in the order asked.
    nets: List[DesignNet]
    #: The names asked for that the revision has no net for.
    missing: List[str] = Field(default_factory=list)


class DesignPinRow(BaseModel):
    reference: str
    id: Optional[str] = Field(default=None, description="Set only when the reference is shared by several parts: the part's component uid.")
    pin: str
    pinName: str = ""
    pinType: Optional[str] = Field(default=None, description="INPUT, OUTPUT, BIDIRECTIONAL, POWER_IN, POWER_OUT, PASSIVE, NO_CONNECT, ...")
    net: Optional[str] = None
    sheet: Optional[str] = Field(default=None, description="The part's sheet instance path.")
    floating: bool = Field(description="True when the pin has no net or is alone on its net.")


class DesignPinsOut(BaseModel):
    revision: DesignRevisionOut
    pins: List[DesignPinRow]
    total: int = Field(description="Pins matching every filter, across all pages.")
    nextCursor: Optional[str] = Field(default=None, description="Send back as cursor for the next page; absent on the last.")


class DesignBoardOutline(BaseModel):
    minXMm: float
    minYMm: float
    maxXMm: float
    maxYMm: float
    widthMm: float
    heightMm: float


class DesignBoardSummaryBoard(BaseModel):
    present: bool
    outline: Optional[DesignBoardOutline] = None


class DesignStackupLayer(BaseModel):
    name: str
    kind: str
    type: str = ""
    material: str = ""
    thicknessMm: Optional[float] = None
    epsilonR: Optional[float] = None


class DesignBoardStackup(BaseModel):
    present: bool
    boardThicknessMm: Optional[float] = None
    copperLayerCount: int
    copperLayers: List[str] = Field(default_factory=list)
    layers: List[DesignStackupLayer] = Field(default_factory=list, description="Copper, dielectric and solder-mask layers, top to bottom.")


class DesignBoardCounts(BaseModel):
    components: int
    placements: int = Field(description="Footprints placed on the board.")
    dnp: int = Field(description="Placed footprints marked do-not-populate.")
    nets: int
    routedNets: int = Field(description="Nets that have routing in the board.")
    vias: int
    routeLengthMm: float = Field(description="Routed copper length of every net.")


class DesignBoardNetClass(BaseModel):
    name: str
    trackWidthMm: Optional[float] = None
    clearanceMm: Optional[float] = None
    viaDiameterMm: Optional[float] = None
    viaDrillMm: Optional[float] = None


class DesignNetRouting(BaseModel):
    net: str
    lengthMm: float
    vias: int
    layers: List[str] = Field(default_factory=list)


class DesignBoardProject(BaseModel):
    name: Optional[str] = None
    file: Optional[str] = None


class DesignBoardSummary(BaseModel):
    project: DesignBoardProject
    board: DesignBoardSummaryBoard
    stackup: DesignBoardStackup
    counts: DesignBoardCounts
    netClasses: List[DesignBoardNetClass] = Field(default_factory=list)
    routing: List[DesignNetRouting] = Field(
        default_factory=list,
        description="The nets asked for, else the top_nets longest routes.",
    )
    routingTotal: int = Field(description="Nets with routing in the board.")
    missingNets: List[str] = Field(default_factory=list, description="Nets asked for that have no routing.")


class DesignBoardSummaryOut(BaseModel):
    revision: DesignRevisionOut
    summary: DesignBoardSummary


#: One batch is at most this many lookups, so a request line and an answer stay small.
MAX_BATCH = 100
#: The longest reference or net name one batch item may be; the single-item routes set none.
MAX_BATCH_ITEM = 256
BatchItem = Annotated[str, StringConstraints(min_length=1, max_length=MAX_BATCH_ITEM)]


@router.get("/{project_id}/design/search", response_model=DesignSearchOut)
async def search_design(
    project_id: str,
    response: Response,
    q: str = Query(..., min_length=1),
    kind: Optional[List[Literal["component", "net"]]] = Query(default=None),
    revision: Optional[str] = Query(default=None),
    limit: int = Query(default=50, ge=1, le=200),
    user: AuthenticatedUser = Depends(require_viewer),
):
    """Find components and nets matching ``q`` at ``revision``."""

    project = await asyncio.to_thread(get_project_for_role_or_404, project_id, user.role)
    commit = await _resolve(project, revision)
    index, design_key = await asyncio.to_thread(design_index.load, project, commit)
    results = await asyncio.to_thread(design_index.find, index, q, set(kind or _DEFAULT_KINDS), limit=limit)
    response.headers["Cache-Control"] = _cache_control(revision)
    return {
        "revision": _revision(commit, design_key),
        "query": q,
        "results": results,
    }


@router.get("/{project_id}/design/components", response_model=DesignComponentsOut)
async def get_design_components(
    project_id: str,
    response: Response,
    references: List[BatchItem] = Query(..., min_length=1, max_length=MAX_BATCH),
    revision: Optional[str] = Query(default=None),
    user: AuthenticatedUser = Depends(require_viewer),
):
    """Several components at once: the same answer as one lookup each, from one index read."""

    project = await asyncio.to_thread(get_project_for_role_or_404, project_id, user.role)
    commit = await _resolve(project, revision)
    index, design_key = await asyncio.to_thread(design_index.load, project, commit)
    asked = list(dict.fromkeys(references))
    found = await asyncio.to_thread(lambda: [(ref, design_index.component(index, ref)) for ref in asked])
    response.headers["Cache-Control"] = _cache_control(revision)
    return {
        "revision": _revision(commit, design_key),
        "components": [item for _, item in found if item is not None],
        "missing": [ref for ref, item in found if item is None],
    }


@router.get("/{project_id}/design/components/{ref}", response_model=DesignComponentOut)
async def get_design_component(
    project_id: str,
    response: Response,
    ref: str,
    revision: Optional[str] = Query(default=None),
    id: Optional[str] = Query(default=None, description="Tells apart parts that share a reference: a footprint UUID, occurrence id or component id. ref may also be written REF[id]."),
    user: AuthenticatedUser = Depends(require_viewer),
):
    """One component's fields, footprint, sheet, assembly state and pins."""

    project = await asyncio.to_thread(get_project_for_role_or_404, project_id, user.role)
    commit = await _resolve(project, revision)
    index, design_key = await asyncio.to_thread(design_index.load, project, commit)
    found = await asyncio.to_thread(design_index.component, index, ref, id)
    if found is None:
        raise NotFound("Component not found", code="component-not-found")
    response.headers["Cache-Control"] = _cache_control(revision)
    return {"revision": _revision(commit, design_key), "component": found}


@router.get("/{project_id}/design/components/{ref}/neighborhood", response_model=DesignNeighborhoodOut)
async def get_design_neighborhood(
    project_id: str,
    response: Response,
    ref: str,
    depth: int = Query(default=1, ge=1, le=design_neighborhood.MAX_DEPTH),
    exclude_power_nets: bool = Query(default=True),
    ranked: bool = Query(
        default=False,
        description=(
            "Rows in priority order (the start part's nets, then its neighbours', then depth 2; a neighbour lists a "
            "bounded share of its other nets) up to a pool of 300 a list, instead of the capped lists. For a client "
            "that fills its own size budget; totals stay exact."
        ),
    ),
    revision: Optional[str] = Query(default=None),
    user: AuthenticatedUser = Depends(require_viewer),
):
    """The nets a part touches and the parts reachable through them within ``depth`` hops.

    Power nets (a ``power_in``/``power_out`` pin on the net) are listed as the
    part's power connections and, by default, not walked; with
    ``exclude_power_nets=false`` they are ordinary rows of ``nets`` and
    ``powerConnections`` is empty. A rail with no power pin on it is walked as a
    signal net. Single-pin nets are ``floatingPins``, not ``nets``. Output is
    capped; ``truncated`` says when it was, ``totals`` are the full counts.
    """

    project = await asyncio.to_thread(get_project_for_role_or_404, project_id, user.role)
    commit = await _resolve(project, revision)
    index, design_key = await asyncio.to_thread(design_index.load, project, commit)
    try:
        found = await asyncio.to_thread(
            design_neighborhood.neighborhood, index, ref, depth, exclude_power_nets, ranked
        )
    except design_neighborhood.ReferenceNotFound as error:
        raise NotFound("Component not found", code="component-not-found") from error
    response.headers["Cache-Control"] = _cache_control(revision)
    return {"revision": _revision(commit, design_key), "neighborhood": found}


@router.get("/{project_id}/design/nets", response_model=DesignNetsOut, response_model_exclude_unset=True)
async def get_design_nets(
    project_id: str,
    response: Response,
    names: List[BatchItem] = Query(..., min_length=1, max_length=MAX_BATCH),
    revision: Optional[str] = Query(default=None),
    user: AuthenticatedUser = Depends(require_viewer),
):
    """Several nets at once: the same answer as one lookup each, from one index read."""

    project = await asyncio.to_thread(get_project_for_role_or_404, project_id, user.role)
    commit = await _resolve(project, revision)
    index, design_key = await asyncio.to_thread(design_index.load, project, commit)
    asked = list(dict.fromkeys(names))
    found = await asyncio.to_thread(lambda: [(name, design_index.net(index, name)) for name in asked])
    response.headers["Cache-Control"] = _cache_control(revision)
    return {
        "revision": _revision(commit, design_key),
        "nets": [item for _, item in found if item is not None],
        "missing": [name for name, item in found if item is None],
    }


@router.get("/{project_id}/design/nets/{name:path}", response_model=DesignNetOut, response_model_exclude_unset=True)
async def get_design_net(
    project_id: str,
    response: Response,
    name: str,
    revision: Optional[str] = Query(default=None),
    follow_passives: Annotated[
        bool,
        Query(
            description=(
                "Also trace the net through its series passives (R, L, FB, fuse, jumper) into ``through``: "
                "each path stops at a rail, at a part that is not a series passive, or after follow_depth hops."
            )
        ),
    ] = False,
    follow_depth: Annotated[
        int, Query(ge=1, le=design_through.MAX_DEPTH, description="Hops followed with follow_passives.")
    ] = design_through.MAX_DEPTH,
    user: AuthenticatedUser = Depends(require_viewer),
):
    """One net's pins (with part values and pin types) and connected components. Net names may contain ``/``;
    a name is found spelled either way (``a/b`` or KiCad's ``a{slash}b``)."""

    project = await asyncio.to_thread(get_project_for_role_or_404, project_id, user.role)
    commit = await _resolve(project, revision)
    index, design_key = await asyncio.to_thread(design_index.load, project, commit)

    def _find() -> dict[str, Any] | None:
        found = design_index.net(index, name)
        if found is not None and follow_passives:
            record = design_index.net_record(index, name)
            found["through"] = design_through.trace(index, record, follow_depth) if record is not None else []
        return found

    found = await asyncio.to_thread(_find)
    if found is None:
        raise NotFound("Net not found", code="net-not-found")
    response.headers["Cache-Control"] = _cache_control(revision)
    return {"revision": _revision(commit, design_key), "net": found}


@router.get("/{project_id}/design/pins", response_model=DesignPinsOut)
async def get_design_pins(
    project_id: str,
    response: Response,
    reference: Optional[str] = Query(default=None, description="A designator, or a pattern such as U* (case-insensitive)."),
    pin_name: Optional[str] = Query(default=None, max_length=design_pins.MAX_PATTERN, description="Text the pin name holds, case-insensitive; | separates alternatives, * and ? are wildcards, ^ and $ tie it to the start and end."),
    pin_type: Optional[str] = Query(default=None, description="One or more pin types, comma separated: input, power_in, output, bidirectional, passive, no_connect ..."),
    net: Optional[str] = Query(default=None, description="One net's name."),
    sheet: Optional[str] = Query(default=None, description="Substring of the part's sheet path."),
    floating_only: bool = Query(default=False, description="Only pins with no net or alone on theirs (pins typed NO_CONNECT excepted unless pin_type asks for them)."),
    limit: int = Query(default=100, ge=1, le=500),
    cursor: Optional[str] = Query(default=None),
    revision: Optional[str] = Query(default=None),
    user: AuthenticatedUser = Depends(require_viewer),
):
    """Every pin of the revision that matches all the filters, in reference then pin order, one page at a time.

    One call answers a board-wide question such as "which input or power_in pins float".
    """

    project = await asyncio.to_thread(get_project_for_role_or_404, project_id, user.role)
    commit = await _resolve(project, revision)
    index, design_key = await asyncio.to_thread(design_index.load, project, commit)
    try:
        rows = await asyncio.to_thread(
            lambda: design_pins.find(
                index, reference=reference, pin_name=pin_name, pin_type=pin_type, net=net, sheet=sheet,
                floating_only=floating_only,
            )
        )
    except design_pins.InvalidFilter as error:
        raise BadRequest("pin_name is too long", code="invalid-filter") from error
    scope = design_pins.cursor_scope(
        design_key, reference=reference, pin_name=pin_name, pin_type=pin_type, net=net, sheet=sheet, floating_only=floating_only
    )
    start = decode_cursor(cursor, scope) if cursor else 0
    end = start + limit
    response.headers["Cache-Control"] = _cache_control(revision)
    return {
        "revision": _revision(commit, design_key),
        "pins": rows[start:end],
        "total": len(rows),
        "nextCursor": encode_cursor(scope, end) if end < len(rows) else None,
    }


@router.get("/{project_id}/design/board-summary", response_model=DesignBoardSummaryOut)
async def get_design_board_summary(
    project_id: str,
    request: Request,
    response: Response,
    nets: Optional[List[BatchItem]] = Query(
        default=None, max_length=design_board_summary.MAX_NETS, description="Nets whose routing (length, vias, layers) is wanted."
    ),
    top_nets: int = Query(
        default=design_board_summary.DEFAULT_TOP_NETS, ge=0, le=design_board_summary.MAX_TOP_NETS,
        description="Without nets: how many of the longest routes to list (0 lists none).",
    ),
    revision: Optional[str] = Query(default=None),
    user: AuthenticatedUser = Depends(require_viewer),
):
    """The board at a glance: outline, stackup, component, net and via counts, net classes and per-net routing.

    Read from the revision's design bundle (stackup, route metrics, placements, project members),
    never from KiCad files. Lengths are millimetres.
    """

    project = await asyncio.to_thread(get_project_for_role_or_404, project_id, user.role)
    commit = await _resolve(project, revision)
    index, design_key = await asyncio.to_thread(design_index.load, project, commit)
    members, headers = await asyncio.to_thread(design_board_summary.load, project, commit)

    def _summarize() -> tuple[dict[str, Any], str]:
        summary = design_board_summary.summarize(members, index, nets=nets, top_nets=top_nets)
        # Over the answer itself: a bundle rebuilt by another generator keeps its design key.
        encoded = json.dumps([commit, design_key, summary], sort_keys=True).encode("utf-8")
        return summary, f'"{hashlib.sha256(encoded).hexdigest()}"'

    summary, etag = await asyncio.to_thread(_summarize)
    headers = {**headers, "ETag": etag, "Cache-Control": _cache_control(revision)}
    if etag_matches(request, etag):
        return Response(status_code=304, headers=headers)
    response.headers.update(headers)
    return {"revision": _revision(commit, design_key), "summary": summary}


async def _resolve(project: Any, revision: Optional[str]) -> str:
    """Resolve ``revision`` off the event loop; an unknown name is a 400."""

    try:
        return await asyncio.to_thread(design_revision.resolve, project, revision)
    except ValueError as error:
        raise BadRequest("Unknown revision", code="revision-unknown") from error


def _revision(commit: str, design_key: Optional[str]) -> dict[str, Any]:
    return {"commit": commit, "designKey": design_key}


def _cache_control(revision: Optional[str]) -> str:
    """A full sha is immutable; every other revision may move."""

    return PINNED_CACHE_CONTROL if design_revision.is_full_sha(revision) else "private, no-cache"
