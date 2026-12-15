"""Admin settings for organization BOM presets.

An administrator defines a BOM layout once; Release Studio offers it on every
project's Source stage, before the presets saved in the project. Every change
is guarded by the preset's ETag (``If-Match``).
"""

from __future__ import annotations

import asyncio
from datetime import datetime
from typing import Any, Callable

from fastapi import APIRouter, Depends, Request, Response
from pydantic import BaseModel, Field

from app.core import preconditions
from app.core.security import AuthenticatedUser, require_admin
from app.services import bom_preset_store as store

router = APIRouter(prefix="/api/settings/bom-presets", tags=["settings"])


class ColumnModel(BaseModel):
    field: str = Field(max_length=200)
    label: str = Field("", max_length=200)


class PresetBody(BaseModel):
    name: str = Field(max_length=120)
    description: str = Field("", max_length=2000)
    columns: list[ColumnModel] = Field(max_length=60)
    group_by: list[str] = Field(default_factory=list, max_length=60)
    sort_field: str = Field("Reference", max_length=200)
    filter: str = Field("", max_length=500)
    exclude_dnp: bool = False


class PresetView(PresetBody):
    created_at: datetime | None = None
    updated_at: datetime | None = None
    updated_by: str = ""
    etag: str


class PresetList(BaseModel):
    presets: list[PresetView]


async def _run(work: Callable[[], Any]) -> Any:
    return await asyncio.to_thread(work)


def _expected(request: Request, name: str) -> int:
    version = preconditions.int_version(preconditions.if_match(request, store.ETAG_KIND, name))
    return -1 if version is None else version


def _with_etag(view: dict[str, Any], response: Response) -> dict[str, Any]:
    response.headers["ETag"] = view["etag"]
    return view


@router.get("", response_model=PresetList, summary="List organization BOM presets")
async def list_presets(_user: AuthenticatedUser = Depends(require_admin)) -> dict[str, Any]:
    return {"presets": await _run(store.list_all)}


@router.post("", response_model=PresetView, status_code=201, summary="Define an organization BOM preset")
async def create_preset(
    body: PresetBody, response: Response, user: AuthenticatedUser = Depends(require_admin)
) -> dict[str, Any]:
    view = await _run(lambda: store.create(body.model_dump(), updated_by=user.email))
    return _with_etag(view, response)


@router.get("/{name}", response_model=PresetView, summary="Read one organization BOM preset")
async def get_preset(
    name: str, response: Response, _user: AuthenticatedUser = Depends(require_admin)
) -> dict[str, Any]:
    return _with_etag(await _run(lambda: store.get(name)), response)


@router.put("/{name}", response_model=PresetView, summary="Replace an organization BOM preset")
async def update_preset(
    name: str,
    body: PresetBody,
    request: Request,
    response: Response,
    user: AuthenticatedUser = Depends(require_admin),
) -> dict[str, Any]:
    expected = _expected(request, name)
    view = await _run(
        lambda: store.update(name, body.model_dump(), expected_version=expected, updated_by=user.email)
    )
    return _with_etag(view, response)


@router.delete("/{name}", status_code=204, response_model=None, summary="Delete an organization BOM preset")
async def delete_preset(
    name: str, request: Request, _user: AuthenticatedUser = Depends(require_admin)
) -> None:
    expected = _expected(request, name)
    await _run(lambda: store.delete(name, expected_version=expected))
