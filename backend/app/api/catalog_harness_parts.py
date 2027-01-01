"""Harness parts in the catalog: housings, contacts, wire, cables, coverings and what is bought with its wires.

Each is a component of kind ``part`` whose harness role is set, or that has a pinout. These
routes find them by what a harness asks for, and say which go together. Everything else about
one (metadata, pinout, review, release, history) goes through the component routes.
"""

from __future__ import annotations

from typing import Any

from fastapi import APIRouter, Depends, Query
from pydantic import BaseModel, ConfigDict, Field

from app.core.errors import caller_errors, value_errors_as
from app.core.security import AuthenticatedUser, require_catalog_browser
from app.services.component_catalog_service import catalog_service

router = APIRouter(prefix="/api/catalog", tags=["catalog"])


class WireSize(BaseModel):
    """Sized in one of the two."""

    awg: int | None
    mm2: float | None


class HarnessPart(BaseModel):
    model_config = ConfigDict(extra="forbid")

    componentId: str
    revisionId: str
    revision: int
    type: str = Field(description="Its harness role. A pinout makes it a pre-wired connector or a ready-made cable")
    name: str
    mpn: str
    manufacturer: str
    description: str
    facts: dict[str, Any] = Field(description="Its harness fields that are set, such as contactFamily or gaugeMinAwg")
    wires: int = Field(description="How many wires its pinout has")
    lengthMm: float | None = Field(description="How long those are, mm")
    wireSizes: list[WireSize] = Field(description="The sizes of those")
    workflowStage: str
    updatedAt: str
    createdBy: str


class HarnessPartDetail(HarnessPart):
    goesWith: list[HarnessPart] = Field(description="A housing's contacts and seals, or the housings a contact or seal goes in, by contact family")


class HarnessPartPage(BaseModel):
    items: list[HarnessPart]
    total: int
    page: int
    page_size: int
    pages: int
    families: list[str] = Field(description="Every contact family in the catalog")


@router.get("/harness-parts", response_model=HarnessPartPage, summary="Search harness parts")
def search_harness_parts(
    q: str = Query(default="", max_length=200),
    type: str = Query(default="", max_length=40, description="A harness role, such as contact"),
    size: str = Query(default="", max_length=20, description="A wire size the part takes or has, such as 28 AWG or 0.5 mm²"),
    family: str = Query(default="", max_length=120, description="Contact family"),
    workflow_stage: str = Query(default="", max_length=20),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=50, ge=1, le=200),
    user: AuthenticatedUser = Depends(require_catalog_browser),
):
    with value_errors_as(400):
        return catalog_service.part_relations.search_harness_parts(
            query=q, kind=type, size=size, family=family, stage=workflow_stage, page=page, page_size=page_size)


@router.get("/components/{component_id}/harness-part", response_model=HarnessPartDetail, summary="Read a harness part and what goes with it")
def read_harness_part(component_id: str, user: AuthenticatedUser = Depends(require_catalog_browser)):
    with caller_errors((LookupError, 404)):
        return catalog_service.part_relations.harness_part(component_id)
