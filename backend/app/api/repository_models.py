"""A project's committed mechanical models, including siblings of its KiCad folder."""
from __future__ import annotations

import asyncio
import hashlib

from fastapi import APIRouter, Depends, Query, Request, Response
from pydantic import BaseModel

from app.api._blocking import run_large_read, run_small_read
from app.api._helpers import COMMIT_FILE_STREAM_BYTES, accel_file_response, accepts_gzip
from app.api.projects import get_project_for_role_or_404
from app.core.security import AuthenticatedUser, require_viewer
from app.services import file_service, project_service, repository_models

router = APIRouter()

GLB_MEDIA_TYPE = "model/gltf-binary"


class RepositoryModel(BaseModel):
    path: str
    name: str
    sizeBytes: int


class RepositoryModels(BaseModel):
    commit: str
    outputFolders: dict[str, str] = {}
    items: list[RepositoryModel]


@router.get("/{project_id}/repository-models", response_model=RepositoryModels,
            summary="List committed STEP and GLB models in the project's repository")
async def list_repository_models(project_id: str, commit: str | None = None,
                                 user: AuthenticatedUser = Depends(require_viewer)):
    project = await asyncio.to_thread(get_project_for_role_or_404, project_id, user.role)
    return await run_small_read(repository_models.list_models, project, commit)


@router.get("/{project_id}/repository-models/preview", response_class=Response,
            responses={200: {"content": {"model/gltf-binary": {}}, "description": "The model as GLB: a STEP file converted, a GLB file as committed"}},
            summary="Preview one committed STEP or GLB model")
async def preview_repository_model(request: Request, project_id: str, path: str = Query(...), commit: str = Query(..., pattern=r"^[0-9a-f]{40}(?:[0-9a-f]{24})?$"),
                                   user: AuthenticatedUser = Depends(require_viewer)):
    project = await asyncio.to_thread(get_project_for_role_or_404, project_id, user.role)
    return await run_large_read(_preview_response, request, project, commit, path)


def _preview_response(request: Request, project: project_service.Project, commit: str, path: str) -> Response:
    data = repository_models.model_glb(project, commit, path)
    headers = {"Cache-Control": "private, max-age=300", "Vary": "Accept-Encoding"}
    if len(data) <= COMMIT_FILE_STREAM_BYTES or not accepts_gzip(request):
        return Response(data, media_type=GLB_MEDIA_TYPE, headers=headers)
    # Compressed once, in this worker thread, and reused by every later view of the same model.
    headers["Content-Encoding"] = "gzip"
    copy = file_service.gzip_copy(data, f"glb:{hashlib.sha256(data).hexdigest()}")
    return accel_file_response(request, copy, media_type=GLB_MEDIA_TYPE, headers=headers)
