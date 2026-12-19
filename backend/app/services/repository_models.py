"""Read committed 3D models (STEP exports and GLB files) without parsing KiCad design files.

These are repository assets, like committed design outputs, not the board's
analytic design bundle. A listing pins HEAD/branch to one immutable commit.
"""
from __future__ import annotations

from pathlib import PurePosixPath

from app.core import errors
from app.services import file_service, project_outputs, project_revision, project_service
from app.services.step_preview import MAX_GLB_BYTES, convert_step

STEP_SUFFIXES = {".step", ".stp"}
GLB_SUFFIX = ".glb"
MODEL_SUFFIXES = STEP_SUFFIXES | {GLB_SUFFIX}
MAX_STEP_BYTES = 32 * 1024 * 1024


def revision(project: project_service.Project, ref: str | None) -> tuple[str, str]:
    root, _ = project_outputs.repo_context(project)
    try:
        return root, project_revision.resolve_commit(root, ref or "HEAD")
    except project_revision.RevisionNotFound as error:
        raise errors.NotFound("Repository revision not found") from error


def output_folders(project: project_service.Project, commit: str) -> dict[str, str]:
    """Each configured output folder as a repository path, so its STEP files can open here."""
    _, sub_path = project_outputs.repo_context(project)
    config = project_outputs.path_config_at(project, commit)
    folders = {}
    for output_type in ("design", "manufacturing"):
        try:
            folders[output_type] = project_outputs.settings_path_in_repo(
                sub_path, project_outputs.output_dir_in(config, output_type))
        except errors.DomainError:
            continue
    return folders


def list_models(project: project_service.Project, ref: str | None) -> dict:
    root, commit = revision(project, ref)
    files = file_service.get_files_from_commit(root, commit, "")
    return {"commit": commit, "outputFolders": output_folders(project, commit), "items": [
        {"path": item.path, "name": item.name, "sizeBytes": item.size}
        for item in files if not item.is_dir and PurePosixPath(item.path).suffix.lower() in MODEL_SUFFIXES
    ]}


def model_glb(project: project_service.Project, ref: str, path: str) -> bytes:
    suffix = PurePosixPath(path).suffix.lower()
    if suffix not in MODEL_SUFFIXES:
        raise errors.BadRequest("Select a STEP, STP or GLB file")
    root, commit = revision(project, ref)
    source = file_service.read_file_from_commit(root, commit, path)
    if suffix == GLB_SUFFIX:
        # Already the viewer's format: served as committed, within the converter's output cap.
        if source.size > MAX_GLB_BYTES:
            raise errors.BadRequest("GLB preview is limited to 64 MiB", status_code=413)
        content = source.content
        if not content.startswith(b"glTF"):
            raise errors.BadRequest("This GLB file is not a binary glTF model", status_code=422)
        return content
    if source.size > MAX_STEP_BYTES:
        raise errors.BadRequest("STEP preview is limited to 32 MiB", status_code=413)
    return convert_step(source.content)
