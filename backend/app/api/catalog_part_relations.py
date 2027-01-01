"""Catalog "mates with" and 3D model alignment.

Routes under ``/api/catalog`` beside ``catalog_admin``, served by the catalog's
``part_relations`` facade.
"""

from __future__ import annotations

import hashlib
import json
import os
import stat
import tempfile
import threading
from pathlib import Path
from typing import Any, Literal

from fastapi import APIRouter, Depends, Header, HTTPException, Query, Request
from fastapi.responses import FileResponse, Response
from pydantic import BaseModel, ConfigDict, Field

from app.api import catalog_admin_models as admin_models
from app.api._helpers import accel_file_response, etag_matches
from app.core import preconditions
from app.core.errors import caller_errors, value_errors_as
from app.core.security import AuthenticatedUser, require_catalog_browser, require_catalog_writer
from app.services.catalog import harness_parts, models as catalog_models
from app.services.catalog_job_service import catalog_jobs
from app.services.component_catalog_service import catalog_service

router = APIRouter(prefix="/api/catalog", tags=["catalog"])

_MODEL_PREVIEW_CACHE_MAX_ENTRIES = 512
_MODEL_PREVIEW_CACHE_LOCK = threading.Lock()


def _model_preview_cache_dir() -> Path:
    return Path(catalog_service.store_root) / "model-previews"


def _model_preview_cache_key(
    component_id: str,
    asset_id: str,
    view: str,
    alignment: dict[str, Any] | None,
    partner: str | None,
) -> str | None:
    """Compute a deterministic cache key for a model preview SVG, or ``None`` if unavailable."""
    try:
        converter = catalog_models.converter_id()
    except Exception:  # noqa: BLE001 - e.g. optional geometer missing in unit tests
        return None
    models = catalog_service.part_relations.list_models(component_id)
    model = next((m for m in models if str(m.get("assetId")) == asset_id), None)
    if model is None:
        raise LookupError("Model not found on this part")
    step_sha256 = str(model.get("stepSha256") or "")
    effective_alignment = catalog_models.normalized_alignment(
        alignment if alignment is not None else model.get("alignment")
    )
    partner_sha256 = ""
    partner_alignment: dict[str, Any] | None = None
    if partner:
        partner_models = catalog_service.part_relations.list_models(partner)
        if not partner_models:
            raise ValueError("the mating part has no STEP model")
        first = partner_models[0]
        partner_sha256 = str(first.get("stepSha256") or "")
        partner_alignment = catalog_models.normalized_alignment(first.get("alignment"))
    raw_key = json.dumps(
        [step_sha256, effective_alignment, view, partner_sha256, partner_alignment, converter],
        sort_keys=True,
        separators=(",", ":"),
    )
    return hashlib.sha256(raw_key.encode("utf-8")).hexdigest()


def _read_cached_preview(cache_key: str) -> bytes | None:
    path = _model_preview_cache_dir() / f"{cache_key}.svg"
    try:
        data = path.read_bytes()
    except OSError:
        return None
    try:
        os.utime(path, None)
    except OSError:
        pass
    return data


def _write_cached_preview(cache_key: str, svg: str) -> None:
    cache_dir = _model_preview_cache_dir()
    payload = svg.encode("utf-8")
    try:
        cache_dir.mkdir(parents=True, exist_ok=True)
        handle, temporary = tempfile.mkstemp(dir=cache_dir, prefix=f".{cache_key}.")
        try:
            with os.fdopen(handle, "wb") as output:
                output.write(payload)
            os.replace(temporary, cache_dir / f"{cache_key}.svg")
        finally:
            Path(temporary).unlink(missing_ok=True)
    except OSError:
        return
    with _MODEL_PREVIEW_CACHE_LOCK:
        try:
            dated: list[tuple[float, Path]] = []
            for entry in cache_dir.iterdir():
                if entry.suffix != ".svg":
                    continue
                try:
                    st = entry.stat()
                except OSError:
                    continue
                if stat.S_ISREG(st.st_mode):
                    dated.append((st.st_mtime, entry))
            dated.sort(key=lambda item: item[0])
            excess = len(dated) - _MODEL_PREVIEW_CACHE_MAX_ENTRIES
            for _mtime, stale in dated[: max(0, excess)]:
                stale.unlink(missing_ok=True)
        except OSError:
            pass


class MateOut(BaseModel):
    model_config = ConfigDict(extra="allow", populate_by_name=True)

    componentId: str
    name: str
    mpn: str
    manufacturer: str
    createdBy: str
    createdAt: str
    matedGapMm: float | None = None
    matedGapTolMm: float | None = None
    keyRelation: str | None = None
    pinMap: dict[str, str] | None = None
    updatedBy: str | None = None
    updatedAt: str | None = None


class MatePage(BaseModel):
    model_config = ConfigDict(extra="allow", populate_by_name=True)

    items: list[MateOut]


class ModelGlb(BaseModel):
    model_config = ConfigDict(extra="allow", populate_by_name=True)

    key: str
    converter: str
    bounds: dict[str, Any]
    materials: int
    sizeBytes: int


class ModelAlignment(BaseModel):
    model_config = ConfigDict(extra="allow", populate_by_name=True)

    offsetMm: list[float]
    rotationDeg: list[float]
    scale: float
    updatedBy: str | None
    updatedAt: str | None


class ModelOut(BaseModel):
    model_config = ConfigDict(extra="allow", populate_by_name=True)

    assetId: str
    name: str
    stepSha256: str
    glb: ModelGlb | None
    alignment: ModelAlignment


class ModelPage(BaseModel):
    model_config = ConfigDict(extra="allow", populate_by_name=True)

    items: list[ModelOut]


class MateRequest(BaseModel):
    componentId: str = Field(min_length=1, max_length=200)


class ModelConversionJob(BaseModel):
    model_config = ConfigDict(extra="allow", populate_by_name=True)

    jobId: str | None
    status: str | None


def _mates_call(action):
    with caller_errors((LookupError, 404), (ValueError, 422)):
        return {"items": action()}


@router.get("/components/{component_id}/mates-with", response_model=MatePage,
            response_model_exclude_unset=True, summary="List the parts this part mates with")
def list_mates_with(component_id: str, user: AuthenticatedUser = Depends(require_catalog_browser)):
    """The parts this part mates with."""
    return _mates_call(lambda: catalog_service.part_relations.list_mates_with(component_id))


@router.post("/components/{component_id}/mates-with", response_model=MatePage,
             response_model_exclude_unset=True, summary="Mark two parts as mating")
def add_mate(component_id: str, body: MateRequest, user: AuthenticatedUser = Depends(require_catalog_writer)):
    return _mates_call(lambda: catalog_service.part_relations.set_mate(component_id, body.componentId, mates=True, actor=user.email))


@router.delete("/components/{component_id}/mates-with/{other_id}", response_model=MatePage,
               response_model_exclude_unset=True, summary="Remove a mating between two parts")
def remove_mate(component_id: str, other_id: str, user: AuthenticatedUser = Depends(require_catalog_writer)):
    return _mates_call(lambda: catalog_service.part_relations.set_mate(component_id, other_id, mates=False, actor=user.email))


class PairDataRequest(BaseModel):
    """How two parts mate. Omitted fields stay; ``null`` clears one."""

    model_config = ConfigDict(extra="forbid")

    matedGapMm: float | None = Field(
        default=None, description="Signed distance between the two datums along the normal when fully mated, mm")
    matedGapTolMm: float | None = Field(default=None, ge=0, description="Allowed deviation of the gap, mm")
    keyRelation: Literal["aligned", "opposite", "either"] | None = Field(
        default=None, description="How the two keys relate when mated")
    pinMap: dict[str, str] | None = Field(
        default=None, description="Overrides the geometric pin mapping: this part's pin to the partner's pin")


@router.patch("/components/{component_id}/mates-with/{other_id}", response_model=MatePage,
              response_model_exclude_unset=True, summary="Set how two parts mate")
def set_pair_data(component_id: str, other_id: str, body: PairDataRequest,
                  user: AuthenticatedUser = Depends(require_catalog_writer)):
    """Set the gap, its tolerance, the key relation and pin map override of a pair, pairing the parts if
    needed. Fields left out keep their value; ``null`` clears one."""
    changes = {name: getattr(body, name) for name in body.model_fields_set}
    return _mates_call(lambda: catalog_service.part_relations.set_pair_data(
        component_id, other_id, changes, actor=user.email))


class PartSet(BaseModel):
    """Parts that finish a harness on this connector, by MPN. At least one is needed."""

    model_config = ConfigDict(extra="forbid")

    name: str = Field(min_length=1, max_length=120)
    default: bool = Field(default=False, description="Offered first. One set at most")
    housing: str | None = None
    contacts: list[str] = Field(default_factory=list, description="To choose from by wire size")
    seals: list[str] = Field(default_factory=list, description="To choose from by wire diameter")
    plug: str | None = Field(default=None, description="What closes an empty cavity")
    backshell: str | None = None


class PartSetPage(BaseModel):
    items: list[PartSet]
    updatedBy: str | None
    updatedAt: str | None = Field(description="Send it back with a change")


class PartSetsRequest(BaseModel):
    """All of the part's sets, in order."""

    model_config = ConfigDict(extra="forbid")

    items: list[PartSet]
    updatedAt: str | None = Field(default=None, description="As read. Refused if someone has changed the sets since")


@router.get("/components/{component_id}/part-sets", response_model=PartSetPage, summary="List a connector's part sets for harnesses")
def list_part_sets(component_id: str, user: AuthenticatedUser = Depends(require_catalog_browser)):
    """Housings, contacts, seals, plugs and backshells that belong together. System Builder offers them where a harness mates this part."""
    with caller_errors((LookupError, 404), (ValueError, 422)):
        return catalog_service.part_relations.list_part_sets(component_id)


@router.put("/components/{component_id}/part-sets", response_model=PartSetPage, summary="Replace a connector's part sets for harnesses",
            responses={409: {"description": "Someone else changed the sets since `updatedAt`."}})
def set_part_sets(component_id: str, body: PartSetsRequest, user: AuthenticatedUser = Depends(require_catalog_writer)):
    """Harnesses that used a set keep the parts they have."""
    with caller_errors((LookupError, 404), (ValueError, 422), (harness_parts.Changed, 409)):
        return catalog_service.part_relations.set_part_sets(
            component_id, [s.model_dump() for s in body.items], seen=body.updatedAt, actor=user.email)


class PinoutWire(BaseModel):
    """A wire the part is bought with. Its size is ``awg`` or ``mm2``."""

    model_config = ConfigDict(extra="forbid")

    pin: str = Field(min_length=1, max_length=120)
    to: str | None = Field(default=None, description="The pin of a ready-made cable's other connector. All of its wires have one, and none of a pre-wired connector")
    color: str | None = None
    stripe: str | None = None
    awg: int | None = None
    mm2: float | None = Field(default=None, description="Its conductor's area, mm²")


class Pinout(BaseModel):
    lengthMm: float | None = Field(default=None, description="How long the wires are, mm")
    wires: list[PinoutWire]


class PinoutRequest(Pinout):
    """The whole pinout. Without wires the part has none."""

    model_config = ConfigDict(extra="forbid")

    manifest_hash: str = Field(max_length=100, description="Of the revision it was written from. A draft keeps its id while its pinout changes")
    change_summary: str = Field(default="Change pinout", min_length=1, max_length=500)


@router.get("/components/{component_id}/pinout", response_model=Pinout, summary="Get the wires a connector or cable is bought with")
def get_pinout(component_id: str, user: AuthenticatedUser = Depends(require_catalog_browser)):
    """Of the current revision. System Builder checks the harness's wires against them. An earlier revision has its own under ``interface``."""
    with caller_errors((LookupError, 404), (ValueError, 422)):
        return catalog_service.part_relations.pinout(component_id)


@router.put("/components/{component_id}/pinout", response_model=admin_models.CatalogComponent, response_model_exclude_unset=True,
            summary="Write the wires a connector or cable is bought with",
            responses={400: {"description": "It cannot be stored."}, 404: {"description": "No such part."}, 412: {"description": "Someone changed it since."}})
def write_pinout(component_id: str, body: PinoutRequest, request: Request,
                 _if_match: str | None = Header(default=None, alias="If-Match", description="The ETag of the revision it was written from."),
                 user: AuthenticatedUser = Depends(require_catalog_writer)):
    """Your own revision that is Open or In progress, and was never reviewed or released, changes in place; after any other a
    new draft is made. Its harness role becomes ``pre-wired-connector``, or
    ``ready-made-cable`` when the wires have a pin at both ends. ``If-Match`` names the revision it was written from."""
    expected = preconditions.if_match(request, "component", component_id, required=True) or ""
    with value_errors_as(400, keep_typed=True):
        catalog_service.part_relations.write_pinout(
            component_id, body.model_dump(include={"lengthMm", "wires"}), actor=user.email, change_summary=body.change_summary,
            expected_revision_id=expected, expected_manifest_hash=body.manifest_hash)
    return catalog_service.get_component(component_id)


class FootprintDatumOut(BaseModel):
    model_config = ConfigDict(extra="allow", populate_by_name=True)

    footprint: str
    origin: str
    normal: str
    key: str
    updatedBy: str
    updatedAt: str


class FootprintDatumPage(BaseModel):
    model_config = ConfigDict(extra="allow", populate_by_name=True)

    items: list[FootprintDatumOut]


class FootprintDatumIn(BaseModel):
    """A connector datum in the footprint's library frame, in the part datum's grammar."""

    model_config = ConfigDict(extra="forbid")

    origin: str = Field(min_length=1, max_length=200, description="Origin `x y z` in mm, KiCad's Y down")
    normal: str = Field(min_length=1, max_length=200, description="Mating direction: an axis such as +Z or (nx, ny, nz)")
    key: str = Field(min_length=1, max_length=200, description="Long axis towards pin 1, perpendicular to the normal")


class FootprintDatumsRequest(BaseModel):
    """Footprint datums to set or, with ``null``, remove. Others stay."""

    model_config = ConfigDict(extra="forbid")

    datums: dict[str, FootprintDatumIn | None] = Field(
        description="Footprint id (`Lib:Name` as the board names it, or the name alone) to its datum; null removes it")


@router.get("/components/{component_id}/footprint-datums", response_model=FootprintDatumPage,
            response_model_exclude_unset=True, summary="List a part's datums per footprint")
def list_footprint_datums(component_id: str, user: AuthenticatedUser = Depends(require_catalog_browser)):
    """The connector datums this part has per footprint; each wins over the part datum for that footprint."""
    return _mates_call(lambda: catalog_service.part_relations.list_footprint_datums(component_id))


@router.patch("/components/{component_id}/footprint-datums", response_model=FootprintDatumPage,
              response_model_exclude_unset=True, summary="Set a part's datums per footprint")
def set_footprint_datums(component_id: str, body: FootprintDatumsRequest,
                         user: AuthenticatedUser = Depends(require_catalog_writer)):
    """Set or remove (``null``) the part's datum for each footprint given; footprints left out stay. A
    board connector placed with a footprint uses its datum (full id first, then the name), else the part
    datum."""
    changes = {name: (value.model_dump() if value is not None else None) for name, value in body.datums.items()}
    return _mates_call(lambda: catalog_service.part_relations.set_footprint_datums(
        component_id, changes, actor=user.email))


class AlignmentRequest(BaseModel):
    offsetMm: list[float] = Field(min_length=3, max_length=3)
    rotationDeg: list[float] = Field(min_length=3, max_length=3)
    scale: float = Field(default=1.0, gt=0, le=100)


def _triple(text: str | None, name: str) -> list[float] | None:
    if text is None:
        return None
    try:
        values = [float(part) for part in text.split(",")]
    except ValueError:
        raise HTTPException(status_code=422, detail=f"{name} takes three comma-separated numbers") from None
    if len(values) != 3:
        raise HTTPException(status_code=422, detail=f"{name} takes three comma-separated numbers")
    return values


def _require_revision(component_id: str, revision_id: str | None) -> None:
    """404 unless ``revisionId`` (when given) is a revision of that component."""
    if revision_id and not catalog_service.get_component_revision(component_id, revision_id):
        raise HTTPException(status_code=404, detail="Component revision not found")


@router.get("/components/{component_id}/models", response_model=ModelPage,
            response_model_exclude_unset=True, summary="List a part's STEP models")
def list_models(component_id: str, revision_id: str | None = Query(None, alias="revisionId"),
                user: AuthenticatedUser = Depends(require_catalog_browser)):
    """STEP models with their GLB and alignment, of the current revision or of ``revisionId`` (a
    pinned one)."""
    _require_revision(component_id, revision_id)
    return _mates_call(lambda: catalog_service.part_relations.list_models(component_id, revision_id))


@router.post("/components/{component_id}/models/convert", response_model=ModelConversionJob,
             response_model_exclude_unset=True, summary="Queue STEP to GLB conversion")
def convert_models(component_id: str, revision_id: str | None = Query(None, alias="revisionId"),
                   user: AuthenticatedUser = Depends(require_catalog_writer)):
    """Queue GLB conversion of the current revision's STEP models, or of ``revisionId``'s (a pinned one)."""
    _mates_call(lambda: catalog_service.part_relations.list_models(component_id))  # 404/422 before queueing
    _require_revision(component_id, revision_id)
    payload = {"componentId": component_id, **({"revisionId": revision_id} if revision_id else {})}
    job = catalog_jobs.enqueue("catalog_model_glb", payload, created_by=user.email,
                               idempotency_key=catalog_models.conversion_job_key(component_id, revision_id))
    return {"jobId": job.get("id"), "status": job.get("status")}


@router.put("/components/{component_id}/models/{asset_id}/alignment", response_model=ModelPage,
            response_model_exclude_unset=True, summary="Save a model's alignment")
def set_model_alignment(component_id: str, asset_id: str, body: AlignmentRequest,
                        user: AuthenticatedUser = Depends(require_catalog_writer)):
    return _mates_call(lambda: catalog_service.part_relations.set_model_alignment(component_id, asset_id, body.model_dump(),
                                                                   actor=user.email))


@router.get("/components/{component_id}/models/{asset_id}/preview.svg", response_class=Response,
            summary="Render a model preview",
            responses={200: {"content": {"image/svg+xml": {}}, "description": "An orthographic model SVG"}})
def model_preview(
    component_id: str, asset_id: str,
    view: str = Query(default="front", pattern="^(front|side|top)$"),
    offset: str | None = Query(default=None, max_length=100), rotation: str | None = Query(default=None, max_length=100),
    scale: float | None = Query(default=None, gt=0, le=100), partner: str | None = Query(default=None, max_length=200),
    request: Request = None,
    user: AuthenticatedUser = Depends(require_catalog_browser),
):
    """An orthographic SVG of the model under a (possibly unsaved) alignment, optionally mated to ``partner``."""
    _ = user
    alignment = None
    if offset is not None or rotation is not None or scale is not None:
        alignment = {"offsetMm": _triple(offset, "offset") or [0.0, 0.0, 0.0],
                     "rotationDeg": _triple(rotation, "rotation") or [0.0, 0.0, 0.0], "scale": scale or 1.0}
    with caller_errors((LookupError, 404), (ValueError, 422)):
        cache_key = _model_preview_cache_key(component_id, asset_id, view, alignment, partner)
        headers: dict[str, str] = {"Cache-Control": "private, max-age=60"}
        if cache_key is not None:
            etag = f'"model-preview-{cache_key[:32]}"'
            headers["ETag"] = etag
            if request is not None and etag_matches(request, etag):
                return Response(status_code=304, headers=headers)
            cached_svg = _read_cached_preview(cache_key)
            if cached_svg is not None:
                return Response(content=cached_svg, media_type="image/svg+xml", headers=headers)
        svg = catalog_service.part_relations.model_preview(component_id, asset_id, view=view, alignment=alignment, partner_id=partner)
        if cache_key is not None:
            _write_cached_preview(cache_key, svg)
    return Response(content=svg, media_type="image/svg+xml", headers=headers)


@router.get("/models/{key}.step", response_class=FileResponse, summary="Read the STEP file a converted model came from",
            responses={200: {"content": {"model/step": {}}, "description": "The STEP file"}, 404: {"description": "No such model"}})
def model_step(key: str, request: Request = None, _user: AuthenticatedUser = Depends(require_catalog_browser)):
    path = catalog_service.part_relations.model_step_path(key) if key.isalnum() and len(key) == 64 else None
    if path is None or not path.is_file():
        raise HTTPException(status_code=404, detail="Model not found")
    return accel_file_response(request, path, media_type="model/step", headers={"Cache-Control": "private, max-age=31536000, immutable"})


@router.get("/models/{key}.glb", response_class=FileResponse, summary="Read a converted model GLB",
            responses={200: {"content": {"model/gltf-binary": {}}, "description": "The converted GLB"}})
def model_glb(key: str, request: Request = None, user: AuthenticatedUser = Depends(require_catalog_browser)):
    _ = user
    if not key.isalnum() or len(key) != 64:
        raise HTTPException(status_code=404, detail="Model not found")
    path = catalog_service.part_relations.model_glb_path(key)
    if path is None or not path.is_file():
        raise HTTPException(status_code=404, detail="Model not found")
    etag = f'"glb-{key}"'
    # Content-addressed: the key names the STEP and the converter, so the bytes never change.
    headers = {"Cache-Control": "private, max-age=31536000, immutable", "ETag": etag}
    if request is not None and etag_matches(request, etag):
        return Response(status_code=304, headers=headers)
    return accel_file_response(request, path, media_type="model/gltf-binary", headers=headers)
