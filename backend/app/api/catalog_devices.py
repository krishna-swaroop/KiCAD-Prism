"""Catalog system devices (System Builder V4, scope §9).

A device is a catalog part whose symbol declares ``Prism.<conn>.*`` fields. These
routes read its parsed interface with the "System device" readiness findings, and
search released devices for a system's Add palette. Served by the catalog's
``part_relations`` facade.
"""

from __future__ import annotations

from typing import Any

from fastapi import APIRouter, Depends, Query
from pydantic import BaseModel, ConfigDict

from app.core.errors import caller_errors
from app.core.security import AuthenticatedUser, require_catalog_browser
from app.services.component_catalog_service import catalog_service

router = APIRouter(prefix="/api/catalog", tags=["catalog"])


class DeviceFinding(BaseModel):
    model_config = ConfigDict(extra="allow", populate_by_name=True)

    code: str
    severity: str
    connector: str | None = None
    message: str


class DeviceInterfaceOut(BaseModel):
    model_config = ConfigDict(extra="allow", populate_by_name=True)

    componentId: str
    revisionId: str
    isDevice: bool
    interface: dict[str, Any] | None
    findings: list[DeviceFinding]
    errorCount: int
    warningCount: int
    parsedAt: str


class DeviceSummary(BaseModel):
    model_config = ConfigDict(extra="allow", populate_by_name=True)

    componentId: str
    revisionId: str
    name: str
    mpn: str
    manufacturer: str
    connectors: list[str]


class DevicePage(BaseModel):
    model_config = ConfigDict(extra="allow", populate_by_name=True)

    items: list[DeviceSummary]


@router.get("/components/{component_id}/device-interface", response_model=DeviceInterfaceOut,
            summary="Read a part's system device interface and readiness findings")
def get_device_interface(component_id: str, revision_id: str | None = Query(default=None, max_length=200),
                         _user: AuthenticatedUser = Depends(require_catalog_browser)):
    with caller_errors((LookupError, 404), (ValueError, 422)):
        return catalog_service.part_relations.device_interface(component_id, revision_id)


@router.get("/devices", response_model=DevicePage, summary="Search released system devices")
def search_devices(q: str = Query(default="", max_length=200), limit: int = Query(default=20, ge=1, le=100),
                   _user: AuthenticatedUser = Depends(require_catalog_browser)):
    return {"items": catalog_service.part_relations.search_devices(q, limit=limit)}
