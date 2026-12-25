"""Browse the folders of repositories that hold several projects.

Everything follows project visibility: a repository, or a folder in it, that
holds only projects hidden from the caller is reported as if it did not exist.
"""

from __future__ import annotations

from pathlib import Path, PurePosixPath
from typing import Any, Optional

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel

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


def _projects_by_repo(user: AuthenticatedUser) -> tuple[dict[str, list[dict[str, Any]]], dict[str, list[dict[str, Any]]]]:
    """Per repository id: the projects the caller can see, and the ones hidden from them."""
    visible: dict[str, list[dict[str, Any]]] = {}
    for row in workspace.get_all_projects(user.role):
        visible.setdefault(str(row["repo_id"]), []).append(row)
    seen = {str(row["id"]) for rows in visible.values() for row in rows}
    hidden: dict[str, list[dict[str, Any]]] = {}
    for row in workspace.get_all_projects():
        if str(row["id"]) not in seen:
            hidden.setdefault(str(row["repo_id"]), []).append(row)
    return visible, hidden


def _folder_of(project: dict[str, Any]) -> PurePosixPath:
    return PurePosixPath(str(project["relative_path"]))


def _remote_url(url: Optional[str]) -> Optional[str]:
    """The repository's address, unless it is a folder on the server."""
    return None if not url or url.startswith(("/", "file:", ".", "~")) else url


def _subfolders(folder: Path) -> list[Path]:
    try:
        return sorted(
            item for item in folder.iterdir()
            if not item.name.startswith(".") and not item.is_symlink() and item.is_dir()
        )
    except OSError:  # a sync can remove the folder meanwhile
        return []


class _FolderAccess:
    """Which folders of one repository the caller may know about."""

    def __init__(self, visible: list[dict[str, Any]], hidden: list[dict[str, Any]]) -> None:
        self._visible = {_folder_of(project) for project in visible}
        self._hidden = {_folder_of(project) for project in hidden}

    def allows(self, folder: PurePosixPath) -> bool:
        if any(path.is_relative_to(folder) for path in self._visible):
            return True  # the way to a visible project
        if any(path.is_relative_to(folder) for path in self._hidden):
            return False
        # Neither holds a project, so the nearest project around it decides.
        for parent in folder.parents:
            if parent in self._visible:
                return True
            if parent in self._hidden:
                return False
        return True


@router.get("/monorepos", response_model=list[Monorepo], summary="List repositories that hold several projects")
def list_monorepos(user: AuthenticatedUser = Depends(require_viewer)):
    visible, _hidden = _projects_by_repo(user)
    return [
        Monorepo(
            name=repo["name"],
            project_count=len(visible[str(repo["id"])]),
            last_synced=repo.get("last_synced_at"),
            repo_url=_remote_url(repo.get("url")),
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
    repo = next(
        (r for r in workspace.get_repositories("multi") if r["name"] == repo_name and str(r["id"]) in visible), None
    )
    if repo is None:
        raise HTTPException(status_code=404, detail="Monorepo not found")
    projects = visible[str(repo["id"])]
    access = _FolderAccess(projects, hidden.get(str(repo["id"]), []))

    # Walk the folders that exist instead of joining the request into a path:
    # nothing outside the repository, and no other spelling of a name, matches.
    current, here = Path(workspace._abs_clone_path(repo["clone_path"])), PurePosixPath(".")
    for part in PurePosixPath(subpath).parts:
        match = next((folder for folder in _subfolders(current) if folder.name == part), None)
        if match is None or not access.allows(here / part):
            raise HTTPException(status_code=404, detail="Path not found")
        current, here = match, here / part

    # A project at the repository root has no folder of its own to be listed by.
    listed = {here} if here == PurePosixPath(".") else set()
    folders = []
    for item in _subfolders(current):
        relative = here / item.name
        if item.name.lower() in ARCHIVE_DIR_NAMES or not access.allows(relative):
            continue
        listed.add(relative)
        folders.append(MonorepoFolder(
            name=item.name,
            path=str(relative),
            item_count=sum(1 for child in _subfolders(item) if access.allows(relative / child.name)),
        ))
    return MonorepoStructure(
        repo_name=repo_name,
        current_path="" if here == PurePosixPath(".") else str(here),
        folders=folders,
        projects=[
            MonorepoProject(
                id=project["id"],
                name=project["name"],
                display_name=project.get("display_name"),
                relative_path=str(_folder_of(project)),
                has_thumbnail=project_service.get_project_thumbnail_path(project["id"]) is not None,
                last_modified=project.get("last_modified"),
            )
            for project in projects
            if _folder_of(project) in listed
        ],
    )
