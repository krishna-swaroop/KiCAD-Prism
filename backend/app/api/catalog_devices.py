"""Bought-out devices in the catalog.

A device is a component of kind ``device``, whose record says what its maker's ICD says
about its connectors; or a part whose symbol declares ``Prism.<conn>.*`` fields. These
routes create a device, write its record, read either kind's interface with its findings,
and search the released ones for a system's Add palette. Everything else about a device
(metadata, 3D model, review, release, history) goes through the component routes.
"""

from __future__ import annotations

from typing import Any

from fastapi import APIRouter, Depends, Header, Query, Request
from pydantic import BaseModel, ConfigDict, Field

from app.api import catalog_admin_models as models
from app.core import preconditions
from app.core.errors import caller_errors, value_errors_as
from app.core.security import AuthenticatedUser, require_catalog_browser, require_catalog_writer
from app.services.catalog.device_record import DeviceConnector, DeviceRecord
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


class CreateDeviceRequest(BaseModel):
    manufacturer: str = Field(min_length=1, max_length=200)
    mpn: str = Field(min_length=1, max_length=200, description="The maker's part number.")
    name: str = Field(default="", max_length=200, description="What people call it; the part number when empty.")
    description: str = Field(min_length=1, max_length=2000)
    datasheet_url: str = Field(default="", max_length=2000, description="Where its ICD or datasheet is.")
    connectors: list[DeviceConnector] = Field(default_factory=list, max_length=200)
    change_summary: str = Field(default="Create device", min_length=1, max_length=500)


class DeviceRecordRequest(BaseModel):
    connectors: list[DeviceConnector] = Field(max_length=200, description="All of them; one left out is taken away.")
    change_summary: str = Field(default="Update connectors", min_length=1, max_length=500)


@router.post("/devices", response_model=models.CatalogComponent, response_model_exclude_unset=True, status_code=201,
             summary="Create a bought-out device", responses={400: {"description": "It cannot be stored, or exists already."}})
def create_device(payload: CreateDeviceRequest, user: AuthenticatedUser = Depends(require_catalog_writer)):
    """A draft, reviewed and released like any component."""
    with value_errors_as(400, keep_typed=True):
        component_id = catalog_service.part_relations.create_device(
            {"name": payload.name, "value": payload.name or payload.mpn, "description": payload.description,
             "datasheet_url": payload.datasheet_url, "manufacturer": payload.manufacturer, "mpn": payload.mpn},
            DeviceRecord(connectors=payload.connectors), actor=user.email, change_summary=payload.change_summary)
    return catalog_service.get_component(component_id)


@router.put("/devices/{component_id}", response_model=models.CatalogComponent, response_model_exclude_unset=True,
            summary="Write a device's connectors", responses={400: {"description": "It cannot be stored."},
                                                              404: {"description": "No such device."},
                                                              412: {"description": "Someone changed it since."}})
def write_device(component_id: str, payload: DeviceRecordRequest, request: Request,
                 _if_match: str | None = Header(default=None, alias="If-Match", description="The ETag of the revision it was written from."),
                 user: AuthenticatedUser = Depends(require_catalog_writer)):
    """Makes a new draft revision, unless nothing changed. ``If-Match`` names the revision it was written from."""
    expected = preconditions.if_match(request, "component", component_id, required=True) or ""
    with value_errors_as(400, keep_typed=True):
        catalog_service.part_relations.write_device(
            component_id, DeviceRecord(connectors=payload.connectors), actor=user.email,
            change_summary=payload.change_summary, expected_revision_id=expected)
    return catalog_service.get_component(component_id)


@router.get("/components/{component_id}/device-interface", response_model=DeviceInterfaceOut,
            summary="Read a device's interface and findings")
def get_device_interface(component_id: str, revision_id: str | None = Query(default=None, max_length=200),
                         _user: AuthenticatedUser = Depends(require_catalog_browser)):
    with caller_errors((LookupError, 404), (ValueError, 422)):
        return catalog_service.part_relations.device_interface(component_id, revision_id)


@router.get("/devices", response_model=DevicePage, summary="Search released system devices")
def search_devices(q: str = Query(default="", max_length=200), limit: int = Query(default=20, ge=1, le=100),
                   _user: AuthenticatedUser = Depends(require_catalog_browser)):
    return {"items": catalog_service.part_relations.search_devices(q, limit=limit)}
