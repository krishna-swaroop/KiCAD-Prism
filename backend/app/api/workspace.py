import asyncio
from typing import Any, Dict, List

from fastapi import APIRouter, Depends, Request, Response
from pydantic import BaseModel, ConfigDict

from app.core.security import AuthenticatedUser, require_viewer
from app.services import project_service
from app.services.workspace_service import workspace
from app.api._helpers import _row_to_project, etag_matches
from app.api.folders import FolderNode

router = APIRouter(dependencies=[Depends(require_viewer)])


class WorkspaceBootstrap(BaseModel):
    """Everything the workspace needs to paint before its first refresh."""

    model_config = ConfigDict(extra="allow", populate_by_name=True)

    projects: List[project_service.Project]
    folders: List[FolderNode]
    # No system exists in this tree yet (System Builder was removed); the key
    # stays because the workspace reads it.
    systems: List[Dict[str, Any]]
    version: int


@router.get("/bootstrap", response_model=WorkspaceBootstrap, summary="Projects, folders and version for the workspace")
async def get_workspace_bootstrap(
    request: Request,
    response: Response,
    user: AuthenticatedUser = Depends(require_viewer),
):
    if request.headers.get("if-none-match"):
        current_version = await asyncio.to_thread(workspace.get_workspace_version)
        current_etag = f'"workspace-{current_version}-{user.role}"'
        if etag_matches(request, current_etag):
            return Response(
                status_code=304,
                headers={"ETag": current_etag, "Cache-Control": "private, no-cache"},
            )
    data = await asyncio.to_thread(workspace.get_bootstrap_data, user.role)
    version = int(data.get("version") or 1)
    etag = f'"workspace-{version}-{user.role}"'
    if etag_matches(request, etag):
        return Response(
            status_code=304,
            headers={"ETag": etag, "Cache-Control": "private, no-cache"},
        )
    response.headers["ETag"] = etag
    response.headers["Cache-Control"] = "private, no-cache"
    projects = [_row_to_project(r) for r in data["projects"]]
    return {
        "projects": projects,
        "folders": data["folders"],
        "systems": data.get("systems", []),
        "version": version,
    }
