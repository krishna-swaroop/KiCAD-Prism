"""A system harness's outputs (PHASE2-DESIGN §5): the wire list and BOM, as JSON or CSV, and the drawing job.

Each reads the view: the current revision's, derived now, or what a release
froze (``release``). A view whose boards are still being prepared answers 202
with ``Retry-After``, as ``GET /view`` does.
"""

from __future__ import annotations

from typing import Annotated, Any, Callable, Literal

from fastapi import APIRouter, Depends, Query, Response
from pydantic import BaseModel, Field

from app.core.security import AuthenticatedUser, require_viewer
from app.systems import harness_docs, harness_job, harness_nx, icd_job
from app.api.systems import _IF_MATCH, _apply_pending_headers, _call_engine, _read_checked, _store, _view_service

router = APIRouter(prefix="/api/systems", tags=["systems"])
_RELEASE = Query(default=None, ge=1, description="A release number; absent for the current revision.")
_FORMAT = Query(default="json", description="json, or csv for a spreadsheet.")


class SystemWireRow(BaseModel):
    wire: str
    #: The wire's designator (``W3``), else its id.
    ref: str
    signal: str
    from_occurrence: str
    from_connector: str
    #: The cavity; ``backshell`` or ``open`` for an end that takes none.
    from_cavity: str
    from_pin_name: str
    to_occurrence: str
    to_connector: str
    #: The cavity; ``backshell`` or ``open`` for an end that takes none.
    to_cavity: str
    to_pin_name: str
    awg: int | None
    colour: str
    type: str | None
    #: ``CB1.2``: the cable and core; null when the wire is loose.
    cable: str | None
    #: Null until every bundle on the wire's route has a length.
    length_mm: float | None
    #: ``routed``, ``typed``, ``suggested`` or ``none``.
    length_source: Literal["routed", "typed", "suggested", "none"]
    #: Bundle ids from the wire's first end to its second.
    route: list[str]
    #: One per assembly the wire runs through: ``w1``, or ``w1.1`` and ``w1.2`` across a patch.
    segments: list[str]


class SystemWireList(BaseModel):
    harness: str
    name: str
    items: list[SystemWireRow]


class SystemBomRow(BaseModel):
    assembly: str | None
    #: ``housing``, ``contact``, an accessory kind (``backshell``, ``boot``, ``dust-cover``, ``lock``, ``seal``,
    #: ``cavity-plug``), ``patch-plug``, ``patch-receptacle``, ``splice``, ``wire``, ``cable`` or ``covering``.
    kind: str
    mpn: str | None
    quantity: float
    #: ``pcs``, or ``mm`` for wire, cable and covering.
    unit: str
    awg: int | None
    colour: str | None
    refs: list[str]
    #: Wires of this line whose length is still unknown, left out of ``quantity``.
    unknown_length: int


class SystemHarnessBom(BaseModel):
    harness: str
    name: str
    items: list[SystemBomRow]


class SystemNxPose(BaseModel):
    origin: list[float]
    #: Out of the board connector's mating face (z).
    normal: list[float]
    #: The connector's key direction (x).
    key: list[float]


class SystemNxCavity(BaseModel):
    cavity: str
    pin_name: str | None
    net: str | None
    wire: str | None
    #: The wired cavity's contact part: its own, else the end's.
    contact: str | None


class SystemNxAccessory(BaseModel):
    #: ``backshell``, ``boot``, ``dust-cover``, ``lock``, ``seal`` or ``cavity-plug``.
    kind: str
    mpn: str
    #: A cavity plug's is the end's unwired cavities.
    qty: int


class SystemNxConnector(BaseModel):
    end: str
    ref: str
    occurrence: str | None
    connector: str | None
    subport: str | None
    #: ``ok``, ``missing``, ``unknown`` or ``unbound``.
    status: str
    #: The board connector's part; the harness connector mates with it.
    board_mpn: str | None
    housing: str | None
    contact: str | None
    backshell: str | None
    accessories: list[SystemNxAccessory]
    assembly: str | None
    #: The board connector's mating datum in the system root frame (mm); null while unplaced or without a datum.
    pose: SystemNxPose | None
    cavities: list[SystemNxCavity]


class SystemNxBundle(BaseModel):
    id: str
    a: str | None = None
    b: str | None = None
    assembly: str | None = None
    length_mm: float | None = None
    routed_mm: float | None = None
    od_mm: float | None = None
    covering: str | None = None
    points_mm: list[list[float]] = Field(default_factory=list)
    wires: list[str] = Field(default_factory=list)


class SystemNxNode(BaseModel):
    id: str
    kind: str | None = None
    name: str | None = None
    ways: int | None = None
    plug: str | None = None
    receptacle: str | None = None
    mpn: str | None = None
    pose: dict[str, float] | None = None


class SystemNxExport(BaseModel):
    #: ``prism-harness-exchange``.
    format: str
    version: int
    system: str
    release: int | None
    harness: str
    name: str
    frame: str
    connectors: list[SystemNxConnector]
    wires: list[SystemWireRow]
    parts: list[SystemBomRow]
    bundles: list[SystemNxBundle] = Field(default_factory=list)
    nodes: list[SystemNxNode] = Field(default_factory=list)


class SystemDrawingRequest(BaseModel):
    #: A release number; absent for the revision read.
    release: int | None = Field(default=None, ge=1)
    #: Pages to print, in print order: ``formboard``, ``connectors``, ``wires``, ``bom``; absent for all.
    pages: list[Literal["formboard", "connectors", "wires", "bom"]] | None = Field(default=None, min_length=1)
    #: Sheet size, landscape.
    size: Literal["A4", "A3", "A2"] = "A3"
    #: Extra title-block fields.
    title: str | None = Field(default=None, max_length=80)
    drawing_number: str | None = Field(default=None, max_length=80)
    drawing_revision: str | None = Field(default=None, max_length=16)
    author: str | None = Field(default=None, max_length=80)
    approver: str | None = Field(default=None, max_length=80)
    #: Only wires on these nets in the connector tables and the wire list; absent for every wire.
    nets: list[Annotated[str, Field(max_length=200)]] | None = Field(default=None, max_length=1000)

    def options(self) -> dict[str, Any]:
        """The non-default options, camelCase, as the job reads them."""

        raw = {"pages": self.pages, "size": None if self.size == "A3" else self.size,
               "title": self.title, "drawingNumber": self.drawing_number,
               "drawingRevision": self.drawing_revision, "author": self.author, "approver": self.approver,
               "nets": self.nets}
        return {k: v for k, v in raw.items() if v is not None}


class SystemDrawingQueued(BaseModel):
    job_id: str
    status: str


def _attachment(content: str | bytes, media_type: str, filename: str, response: Response) -> Response:
    headers = {k: v for k, v in response.headers.items() if k.lower() in ("etag", "retry-after")}
    headers["Content-Disposition"] = f'attachment; filename="{filename}"'
    return Response(content=content, media_type=media_type, status_code=response.status_code or 200, headers=headers)


def _view(user: AuthenticatedUser, system_id: str, release: int | None, response: Response) -> dict[str, Any]:
    if release is not None:
        view = _store.release_view(user.role, system_id, release)
        if view is None:
            raise icd_job.ReleaseNotFound()
        return view
    system = _store.read(user.role, system_id)
    view = _call_engine(_view_service().view, system, role=user.role)
    _apply_pending_headers(response, system["etag"], view["status"], view.get("retryAfterSeconds"))
    return view


def _rows(user: AuthenticatedUser, system_id: str, harness_id: str, release: int | None, fmt: str,
          response: Response, rows: Callable[[Any], list[dict[str, Any]]], columns: tuple[str, ...],
          suffix: str) -> Any:
    h = harness_docs.harness(_view(user, system_id, release, response), harness_id)
    items = rows(h)
    if fmt == "csv":
        return _attachment(harness_docs.csv_text(columns, items), "text/csv; charset=utf-8",
                           f"{system_id}-{harness_id}-{suffix}.csv", response)
    return {"harness": h["id"], "name": h["name"], "items": items}


_NOT_FOUND = {404: {"description": "No such system, release or harness."}}


@router.get("/{system_id}/harnesses/{harness_id}/wirelist", response_model=SystemWireList, responses=_NOT_FOUND,
            summary="A harness's wire list (JSON or CSV)")
def get_harness_wire_list(system_id: str, harness_id: str, response: Response, release: int | None = _RELEASE,
                          format: Literal["json", "csv"] = _FORMAT,
                          user: AuthenticatedUser = Depends(require_viewer)):
    return _rows(user, system_id, harness_id, release, format, response, harness_docs.wire_rows,
                 harness_docs.WIRE_COLUMNS, "wires")


@router.get("/{system_id}/harnesses/{harness_id}/bom", response_model=SystemHarnessBom, responses=_NOT_FOUND,
            summary="A harness's bill of materials, per assembly (JSON or CSV)")
def get_harness_bom(system_id: str, harness_id: str, response: Response, release: int | None = _RELEASE,
                    format: Literal["json", "csv"] = _FORMAT, user: AuthenticatedUser = Depends(require_viewer)):
    return _rows(user, system_id, harness_id, release, format, response, harness_docs.bom_rows,
                 harness_docs.BOM_COLUMNS, "bom")


@router.get("/{system_id}/harnesses/{harness_id}/nx", response_model=SystemNxExport, responses=_NOT_FOUND,
            summary="A harness's exchange package for NX (JSON, or a zip with CSV lists)")
def get_harness_nx_export(system_id: str, harness_id: str, response: Response, release: int | None = _RELEASE,
                          format: Literal["json", "zip"] = Query(
                              default="json", description="json, or zip for harness.json, connections.csv and "
                                                          "components.csv."),
                          user: AuthenticatedUser = Depends(require_viewer)):
    h = harness_docs.harness(_view(user, system_id, release, response), harness_id)
    document = harness_nx.package(h, system_id=system_id, release=release)
    if format == "zip":
        return _attachment(harness_nx.archive(document), "application/zip",
                           f"{system_id}-{harness_id}-nx.zip", response)
    return document


@router.post("/{system_id}/harnesses/{harness_id}/drawing", response_model=SystemDrawingQueued, status_code=202,
             summary="Queue a harness drawing (PDF)",
             responses={**_NOT_FOUND, 412: {"description": "If-Match names an older revision."}})
def generate_harness_drawing(system_id: str, harness_id: str, body: SystemDrawingRequest,
                             if_match: str | None = _IF_MATCH,
                             user: AuthenticatedUser = Depends(require_viewer)):
    system = _read_checked(user.role, system_id, if_match)
    return harness_job.queue(system, harness_id=harness_id, release=body.release, requested_by=user.email,
                             options=body.options())


__all__ = ["router"]
