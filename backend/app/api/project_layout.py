"""Layout review routes of /api/projects: one per ``prism-kicad layout`` query.

Each reads the revision's stored design bundle, never a KiCad file, and answers
with measurements: no score, no severity. The revision is chosen as on the
design-query routes and defaults to the checkout's ``HEAD``. The routes are
``POST`` because a request is a document; none changes anything.

A refusal is the shared error body. 400 names what the request got wrong
(``unknown-net``, ``unknown-component``, ``unknown-layer``, ``invalid-request``,
``picture-too-large`` ...), 422 ``no-board`` is a project without a board, 504
``layout-timeout`` a query that ran too long. While the design data is being
prepared the answer is 202 ``pending``, as on every design-bundle route.
"""

from __future__ import annotations

import asyncio
import base64
from typing import Any, Dict, Optional

from fastapi import APIRouter, Depends, Query, Response

from app.api import project_layout_models as models
from app.api._helpers import PINNED_CACHE_CONTROL, get_project_for_role_or_404
from app.core.errors import BadRequest
from app.core.security import AuthenticatedUser, require_viewer
from app.services.design_query import index as design_index
from app.services.design_query import revision as design_revision
from app.services.layout_review import connected, engine

router = APIRouter(dependencies=[Depends(require_viewer)])

Revision = Query(default=None, description="A full commit sha, branch or tag; omitted reads the checkout's HEAD.")


async def _project(project_id: str, revision: Optional[str], user: AuthenticatedUser) -> tuple[Any, str]:
    """The project the caller may read, and the commit the query is about."""

    def _open() -> tuple[Any, str]:
        project = get_project_for_role_or_404(project_id, user.role)
        try:
            return project, design_revision.resolve(project, revision)
        except ValueError as error:
            raise BadRequest("Unknown revision", code="revision-unknown") from error

    return await asyncio.to_thread(_open)


def _headers(response: Response, bundle: engine.Bundle, revision: Optional[str]) -> None:
    response.headers.update(bundle.headers)
    pinned = design_revision.is_full_sha(revision)
    response.headers["Cache-Control"] = PINNED_CACHE_CONTROL if pinned else "private, no-cache"


async def _answer(
    project_id: str,
    revision: Optional[str],
    user: AuthenticatedUser,
    response: Response,
    query: str,
    request: Any,
) -> tuple[Dict[str, Any], Dict[str, Any]]:
    """The query's document and the revision it is about."""

    project, commit = await _project(project_id, revision, user)
    body = request.model_dump(by_alias=True, exclude_none=True)

    def _run() -> tuple[engine.Bundle, engine.Answer]:
        bundle = engine.open_bundle(project.id, commit, user.email)
        return bundle, engine.run(bundle, query, body)

    bundle, answer = await engine.offload(_run)
    _headers(response, bundle, revision)
    return answer.document, {"commit": commit, "designKey": bundle.revision_key}


@router.post(
    "/{project_id}/layout/digest",
    response_model=models.LayoutDigestOut,
    response_model_exclude_unset=True,
    summary="The board in numbers: size, stackup, dense parts, rails and differential pairs",
)
async def layout_digest(
    project_id: str,
    request: models.LayoutDigestRequest,
    response: Response,
    revision: Optional[str] = Revision,
    user: AuthenticatedUser = Depends(require_viewer),
):
    document, about = await _answer(project_id, revision, user, response, "digest", request)
    return {"revision": about, "digest": document}


@router.post(
    "/{project_id}/layout/geometry",
    response_model=models.LayoutGeometryOut,
    response_model_exclude_unset=True,
    summary="Measure copper: what is near, distances, vias, nearest parts, area, parallel runs",
)
async def layout_geometry(
    project_id: str,
    request: models.LayoutGeometryRequest,
    response: Response,
    revision: Optional[str] = Revision,
    user: AuthenticatedUser = Depends(require_viewer),
):
    document, about = await _answer(project_id, revision, user, response, "geometry", request)
    return {"revision": about, "geometry": document}


@router.post(
    "/{project_id}/layout/route-topology",
    response_model=models.LayoutRouteTopologyOut,
    response_model_exclude_unset=True,
    summary="Follow nets along their copper: paths, stubs, islands and unrouted pads",
)
async def layout_route_topology(
    project_id: str,
    request: models.LayoutRouteTopologyRequest,
    response: Response,
    revision: Optional[str] = Revision,
    user: AuthenticatedUser = Depends(require_viewer),
):
    document, about = await _answer(project_id, revision, user, response, "route-topology", request)
    return {"revision": about, "topology": document}


@router.post(
    "/{project_id}/layout/reference-plane",
    response_model=models.LayoutReferencePlaneOut,
    response_model_exclude_unset=True,
    summary="Where routes run without a reference plane, cross its splits or change it",
)
async def layout_reference_plane(
    project_id: str,
    request: models.LayoutReferencePlaneRequest,
    response: Response,
    revision: Optional[str] = Revision,
    user: AuthenticatedUser = Depends(require_viewer),
):
    document, about = await _answer(project_id, revision, user, response, "reference-plane", request)
    return {"revision": about, "plane": document}


@router.post(
    "/{project_id}/layout/plane-voids",
    response_model=models.LayoutPlaneVoidsOut,
    response_model_exclude_unset=True,
    summary="Openings in reference copper under parts or in a region",
)
async def layout_plane_voids(
    project_id: str,
    request: models.LayoutPlaneVoidsRequest,
    response: Response,
    revision: Optional[str] = Revision,
    user: AuthenticatedUser = Depends(require_viewer),
):
    document, about = await _answer(project_id, revision, user, response, "plane-voids", request)
    return {"revision": about, "voids": document}


@router.post(
    "/{project_id}/layout/render-copper",
    response_model=models.LayoutPictureOut,
    response_model_exclude_unset=True,
    summary="Draw the board's copper as an SVG or a PNG",
)
async def layout_render_copper(
    project_id: str,
    request: models.LayoutRenderRequest,
    response: Response,
    revision: Optional[str] = Revision,
    user: AuthenticatedUser = Depends(require_viewer),
):
    project, commit = await _project(project_id, revision, user)
    start = request.connectedTo
    body = request.model_dump(by_alias=True, exclude_none=True, exclude={"connectedTo", "format"})

    def _draw() -> tuple[engine.Bundle, Dict[str, Any]]:
        bundle = engine.open_bundle(project.id, commit, user.email)
        found = None

        def _run(asked: Dict[str, Any]) -> engine.Answer:
            return engine.run(bundle, "render-copper", {"region": "board", **asked}, png=request.format == "png")

        if start is None:
            answer = _run(body)
        else:
            # The index of the same commit, so the picture and its nets are of one revision.
            index, _design_key = design_index.load(project, commit)
            if start.component is not None:
                found = connected.of_component(
                    index, start.component, depth=start.depth or 1, include_power_nets=start.includePowerNets
                )
            else:
                found = connected.of_net(index, str(start.net), include_power_nets=start.includePowerNets)
            answer, found = connected.draw(body, found, _run)
        picture = answer.document
        if found is not None:
            picture["connected"] = found
        if answer.png is not None:
            picture["png"] = base64.b64encode(answer.png).decode("ascii")
        return bundle, picture

    bundle, picture = await engine.offload(_draw)
    _headers(response, bundle, revision)
    return {"revision": {"commit": commit, "designKey": bundle.revision_key}, "picture": picture}


__all__ = ["router"]
