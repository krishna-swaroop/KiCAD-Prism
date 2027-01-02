"""The mechanical team's CAD assembly of a system: bring in the file, see its parts, and take models of them.

Nothing here changes the system: ``set-assembly``, ``set-assembly-parts`` and the ops that add what a
part is do, on ``POST /systems/{id}/ops``.
"""

from __future__ import annotations

import tempfile
from pathlib import Path
from typing import Annotated, Any, Literal

from fastapi import APIRouter, Depends, Path as PathParam, Query, Request
from fastapi.concurrency import run_in_threadpool
from pydantic import BaseModel, Field

from app.api import systems
from app.api._blocking import run_import
from app.core import errors
from app.core.security import AuthenticatedUser, require_designer, require_viewer
from app.systems import assembly as system_assembly, models as system_models

router = APIRouter(prefix="/api/systems", tags=["systems"])

Key = Annotated[str, PathParam(pattern=r"^[0-9a-f]{64}$")]


def _assemblies() -> system_assembly.SystemAssemblies:
    return system_assembly.SystemAssemblies(systems._models)


class AssemblyFile(BaseModel):
    key: str
    name: str


class AssemblyPlace(BaseModel):
    translationMm: tuple[float, float, float]
    rotation: tuple[float, float, float, float]


class AssemblyPlacement(AssemblyPlace):
    #: Its name and those of what holds it, from the top down. The second of several alike ends in ``[2]``.
    path: str
    name: str
    #: What holds it, by its place in this list.
    parent: int | None
    #: Where its first part that has a shape is.
    anchor: AssemblyPlace
    #: How many parts it holds itself.
    children: int
    #: Whether it has a shape of its own.
    shape: bool


class AssemblyPart(BaseModel):
    #: The occurrence, body, patch connector or section.
    id: str
    state: Literal["same", "moved", "renamed", "unclear", "gone"]
    path: str | None
    at: AssemblyPlace | None
    #: Where taking the new place puts it.
    pose: AssemblyPlace | None
    #: The parts it may be, when unclear.
    candidates: list[str]


class Assembly(AssemblyFile):
    placements: list[AssemblyPlacement]
    #: What the file does to everything taken from an assembly so far.
    parts: list[AssemblyPart]
    #: Parts whose name has a use, that nothing is taken from.
    added: list[str]


class AssemblyPaths(BaseModel):
    paths: list[Annotated[str, Field(min_length=1, max_length=4000)]] = Field(min_length=1, max_length=50)


class AssemblyModel(BaseModel):
    path: str
    model: systems.SystemModel | None
    #: Why there is no model.
    reason: str | None


class AssemblyModels(BaseModel):
    items: list[AssemblyModel]


@router.post("/{system_id}/assemblies", response_model=AssemblyFile, status_code=201, summary="Bring in a CAD assembly",
             openapi_extra={"requestBody": {"required": True, "content": {
                 "application/octet-stream": {"schema": {"type": "string", "format": "binary"}}}}},
             responses={413: {"description": "The file is too large."}, 422: {"description": "Not a STEP assembly."}})
async def add_system_assembly(system_id: str, request: Request,
                              name: str = Query(min_length=1, max_length=200, description="The file's name, with its ending."),
                              user: AuthenticatedUser = Depends(require_designer)) -> dict[str, Any]:
    """The body is the STEP file. This only stores it."""
    await run_in_threadpool(systems._store.check, user.role, system_id)
    if system_models.kind_of(name) != "step":
        raise errors.Invalid("Bring in a STEP or STP file", code="model_unsupported")
    kept = _assemblies()
    with tempfile.NamedTemporaryFile(dir=await run_in_threadpool(kept.staging), suffix=".step") as held:
        size = 0
        async for chunk in request.stream():
            size += len(chunk)
            if size > system_assembly.MAX_BYTES:
                raise errors.BadRequest(f"The file is over {system_assembly.MAX_BYTES // 2**20} MiB", status_code=413)
            await run_in_threadpool(held.write, chunk)
        await run_in_threadpool(held.flush)
        return await run_import(lambda: kept.add(system_id, name, Path(held.name), actor=user.email))


class NewestAssembly(BaseModel):
    #: Null when none was brought in. The system uses it once ``set-assembly`` names it.
    newest: AssemblyFile | None


@router.get("/{system_id}/assemblies", response_model=NewestAssembly, summary="Read which CAD assembly came in last")
def get_newest_system_assembly(system_id: str, user: AuthenticatedUser = Depends(require_viewer)) -> dict[str, Any]:
    systems._store.check(user.role, system_id)
    return {"newest": _assemblies().newest(system_id)}


@router.get("/{system_id}/assemblies/{key}", response_model=Assembly, summary="Read a CAD assembly against the system")
def get_system_assembly(system_id: str, key: Key, user: AuthenticatedUser = Depends(require_viewer)) -> dict[str, Any]:
    system = systems._store.read(user.role, system_id, engine=systems._engine_service())
    found = _assemblies().read(system_id, key)
    return {**found, **systems._engine_service().assembly(system["document"], found["placements"])}


@router.post("/{system_id}/assemblies/{key}/models", response_model=AssemblyModels, summary="Make models of an assembly's parts")
async def add_system_assembly_models(system_id: str, key: Key, body: AssemblyPaths,
                                     user: AuthenticatedUser = Depends(require_designer)) -> dict[str, Any]:
    """Each part as a model of its own, in the frame of its ``anchor``. A part that cannot be made says why."""
    await run_in_threadpool(systems._store.check, user.role, system_id)
    items = await run_import(lambda: _assemblies().cut(system_id, key, body.paths, actor=user.email))
    return {"items": items}
