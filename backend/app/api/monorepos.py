"""Browse the folders of repositories that hold several projects.

Everything follows project visibility: a repository, or a folder in it, that
holds only projects hidden from the caller is reported as if it did not exist.
"""

from __future__ import annotations

from pathlib import Path, PurePosixPath
from typing import Any, Optional

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel

from app.api._helpers import resolve_path_within_root
from app.core.security import AuthenticatedUser, require_viewer
from app.services import project_service
from app.services.workspace_service import workspace

router = APIRouter(dependencies=[Depends(require_viewer)])

ARCHIVE_DIR_NAMES = {"archive", "archived", "old", "backup", "backups", "obsolete"}


class Monorepo(BaseModel):
    name: str
    project_count: int
    last_synced: Optional[str]
    repo_url: Optional[str]


class MonorepoFolder(BaseModel):
    name: str
    path: str
    item_count: int


class MonorepoProject(BaseModel):
    id: str
    name: str
    display_name: Optional[str]
    relative_path: str
    has_thumbnail: bool
    last_modified: Optional[str]


class MonorepoStructure(BaseModel):
    repo_name: str
    current_path: str
    folders: list[MonorepoFolder]
    projects: list[MonorepoProject]


def _projects_by_repo(user: AuthenticatedUser) -> tuple[dict[str, dict[str, dict[str, Any]]], dict[str, set[str]]]:
    """Per repository id: the caller's projects by folder, and the folders of hidden ones."""
    visible: dict[str, dict[str, dict[str, Any]]] = {}
    seen: set[str] = set()
    for row in workspace.get_all_projects(user.role):
        visible.setdefault(str(row["repo_id"]), {})[str(row["relative_path"])] = row
        seen.add(str(row["id"]))
    hidden: dict[str, set[str]] = {}
    for row in workspace.get_all_projects():
        if str(row["id"]) not in seen:
            hidden.setdefault(str(row["repo_id"]), set()).add(str(row["relative_path"]))
    return visible, hidden


def _entries(folder: Path) -> list[Path]:
    try:
        return sorted(item for item in folder.iterdir() if not item.name.startswith("."))
    except OSError:  # a sync can remove the folder meanwhile
        return []


def _holds(folder: PurePosixPath, project_folders: Any) -> bool:
    return any(PurePosixPath(path).is_relative_to(folder) for path in project_folders)


@router.get("/monorepos", response_model=list[Monorepo], summary="List repositories that hold several projects")
def list_monorepos(user: AuthenticatedUser = Depends(require_viewer)):
    visible, _hidden = _projects_by_repo(user)
    return [
        Monorepo(
            name=repo["name"],
            project_count=len(visible[str(repo["id"])]),
            last_synced=repo.get("last_synced_at"),
            repo_url=repo.get("url"),
        )
        for repo in workspace.get_repositories("multi")
        if str(repo["id"]) in visible
    ]


@router.get(
    "/monorepos/{repo_name}/structure",
    response_model=MonorepoStructure,
    summary="Folders and projects under one monorepo path",
)
def get_monorepo_structure(repo_name: str, subpath: str = "", user: AuthenticatedUser = Depends(require_viewer)):
    visible, hidden = _projects_by_repo(user)
    # The name is only looked up, never joined into a path.
    repo = next(
        (r for r in workspace.get_repositories("multi") if r["name"] == repo_name and str(r["id"]) in visible), None
    )
    if repo is None:
        raise HTTPException(status_code=404, detail="Monorepo not found")
    mine, others = visible[str(repo["id"])], hidden.get(str(repo["id"]), set())

    def concealed(folder: PurePosixPath) -> bool:
        return _holds(folder, others) and not _holds(folder, mine)

    root = Path(workspace._abs_clone_path(repo["clone_path"])).resolve()
    current = resolve_path_within_root(str(root), subpath, invalid_detail="Invalid path")
    here = PurePosixPath(current.relative_to(root).as_posix())
    inside_hidden = any(path != "." and here.is_relative_to(PurePosixPath(path)) for path in others) and not _holds(here, mine)
    if not current.is_dir() or any(part.startswith(".") for part in here.parts) or concealed(here) or inside_hidden:
        raise HTTPException(status_code=404, detail="Path not found")

    def relative_to_root(item: Path) -> PurePosixPath:
        return PurePosixPath(item.relative_to(root).as_posix())

    folders, projects = [], []
    for item in _entries(current):
        if item.name.lower() in ARCHIVE_DIR_NAMES or item.is_symlink() or not item.is_dir():
            continue
        relative = relative_to_root(item)
        if concealed(relative):
            continue
        item_count = sum(1 for child in _entries(item) if not concealed(relative_to_root(child)))
        folders.append(MonorepoFolder(name=item.name, path=str(relative), item_count=item_count))
        project = mine.get(str(relative))
        if project:
            projects.append(MonorepoProject(
                id=project["id"],
                name=project["name"],
                display_name=project.get("display_name"),
                relative_path=str(relative),
                has_thumbnail=project_service.get_project_thumbnail_path(project["id"]) is not None,
                last_modified=project.get("last_modified"),
            ))
    return MonorepoStructure(
        repo_name=repo_name, current_path="" if str(here) == "." else str(here), folders=folders, projects=projects
    )
