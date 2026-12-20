"""A project's committed mechanical models, including siblings of its KiCad folder."""
from __future__ import annotations

import asyncio
from fastapi import APIRouter, Depends, Query, Response
from pydantic import BaseModel

from app.api._blocking import run_large_read, run_small_read
from app.api.projects import get_project_for_role_or_404
from app.core.security import AuthenticatedUser, require_viewer
from app.services import repository_models

router = APIRouter()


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
async def preview_repository_model(project_id: str, path: str = Query(...), commit: str = Query(..., pattern=r"^[0-9a-f]{40}(?:[0-9a-f]{24})?$"),
                                   user: AuthenticatedUser = Depends(require_viewer)):
    project = await asyncio.to_thread(get_project_for_role_or_404, project_id, user.role)
    data = await run_large_read(repository_models.model_glb, project, commit, path)
    return Response(data, media_type="model/gltf-binary", headers={"Cache-Control": "private, max-age=300"})
