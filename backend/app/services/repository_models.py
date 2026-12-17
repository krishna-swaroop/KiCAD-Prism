"""Read committed mechanical STEP exports without parsing KiCad design files.

These are repository assets, like committed design outputs, not the board's
analytic design bundle. A listing pins HEAD/branch to one immutable commit.
"""
from __future__ import annotations

from pathlib import PurePosixPath

from app.core import errors
from app.services import file_service, project_outputs, project_revision, project_service
from app.services.step_preview import convert_step

STEP_SUFFIXES = {".step", ".stp"}
MAX_STEP_BYTES = 32 * 1024 * 1024


def revision(project: project_service.Project, ref: str | None) -> tuple[str, str]:
    root, _ = project_outputs.repo_context(project)
    try:
        return root, project_revision.resolve_commit(root, ref or "HEAD")
    except project_revision.RevisionNotFound as error:
        raise errors.NotFound("Repository revision not found") from error


def list_models(project: project_service.Project, ref: str | None) -> dict:
    root, commit = revision(project, ref)
    files = file_service.get_files_from_commit(root, commit, "")
    return {"commit": commit, "items": [
        {"path": item.path, "name": item.name, "sizeBytes": item.size}
        for item in files if not item.is_dir and PurePosixPath(item.path).suffix.lower() in STEP_SUFFIXES
    ]}


def model_glb(project: project_service.Project, ref: str, path: str) -> bytes:
    if PurePosixPath(path).suffix.lower() not in STEP_SUFFIXES:
        raise errors.BadRequest("Select a STEP or STP file")
    root, commit = revision(project, ref)
    source = file_service.read_file_from_commit(root, commit, path)
    if source.size > MAX_STEP_BYTES:
        raise errors.BadRequest("STEP preview is limited to 32 MiB", status_code=413)
    return convert_step(source.content)
