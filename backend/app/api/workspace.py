import asyncio
from typing import Any, Dict, List

from fastapi import APIRouter, Depends, Request, Response
from pydantic import BaseModel, ConfigDict

from app.core.roles import Role
from app.core.security import AuthenticatedUser, require_viewer
from app.services import project_service
from app.services.workspace_service import workspace
from app.api._helpers import _row_to_project, etag_matches, gzip_json_bytes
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
    # Read, serialized and compressed in one worker thread: with thousands of
    # projects, returning the model would do the last two on the event loop.
    return await asyncio.to_thread(_bootstrap_response, request, user.role)


def _bootstrap_response(request: Request, role: Role) -> Response:
    data = workspace.get_bootstrap_data(role)
    version = int(data.get("version") or 1)
    headers = {"ETag": f'"workspace-{version}-{role}"', "Cache-Control": "private, no-cache"}
    if etag_matches(request, headers["ETag"]):
        return Response(status_code=304, headers=headers)
    document = WorkspaceBootstrap(
        projects=[_row_to_project(row) for row in data["projects"]],
        folders=data["folders"],
        systems=data.get("systems", []),
        version=version,
    )
    return gzip_json_bytes(request, document.model_dump_json(by_alias=True).encode("utf-8"), headers)
