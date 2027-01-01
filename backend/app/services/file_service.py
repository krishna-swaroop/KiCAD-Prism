import gzip
import hashlib
import io
import os
import posixpath
import shutil
import subprocess
import threading
import time
from dataclasses import dataclass
from datetime import datetime
from pathlib import Path
from typing import List, Optional

from fastapi import HTTPException
from git import Repo
from git.exc import BadName
from pydantic import BaseModel

from app.services import path_config_service

class FileItem(BaseModel):
    name: str
    path: str  # relative to output folder
    size: int
    modified_date: str
    type: str  # file extension or 'folder'
    is_dir: bool


@dataclass(frozen=True)
class CommitFile:
    """A file at a commit. Its bytes are read on first use of ``content``;
    a response can stream them instead (``stream``), so serving a large board
    never holds the whole blob in the API process."""

    name: str
    path: str
    repo_path: str
    blob_sha: str
    size: int

    @property
    def content(self) -> bytes:
        completed = subprocess.run(
            ["git", "-C", self.repo_path, "cat-file", "blob", self.blob_sha],
            capture_output=True, check=False,
        )
        if completed.returncode != 0:
            raise HTTPException(status_code=500, detail="Git error: could not read the file")
        return completed.stdout

    def cached_path(self) -> Path:
        """The blob as a file under ``commit-blobs/<sha>``, written once by git.

        Large files are served from here so the API never holds them in
        memory and git never waits on a client. Named by content, so every
        view of the same board reuses one copy; unused copies are swept after
        an hour.
        """

        root = commit_blob_root()
        target = root / self.blob_sha
        if target.is_file():
            os.utime(target)
            return target
        root.mkdir(parents=True, exist_ok=True)
        partial = root / f".{self.blob_sha}.{os.getpid()}.{threading.get_ident()}"
        with partial.open("wb") as sink:
            completed = subprocess.run(
                ["git", "-C", self.repo_path, "cat-file", "blob", self.blob_sha],
                stdout=sink, stderr=subprocess.DEVNULL, check=False,
            )
        if completed.returncode != 0:
            partial.unlink(missing_ok=True)
            raise HTTPException(status_code=500, detail="Git error: could not read the file")
        partial.replace(target)
        _sweep_commit_blobs(root)
        return target


#: Commit blobs not served for this long are removed from the cache.
COMMIT_BLOB_IDLE_SECONDS = 60 * 60


def commit_blob_root() -> Path:
    from app.services.job_runtime import job_state_root

    return job_state_root() / "commit-blobs"


def _sweep_commit_blobs(root: Path) -> None:
    cutoff = time.time() - COMMIT_BLOB_IDLE_SECONDS
    for path in root.iterdir():
        try:
            if path.stat().st_mtime < cutoff:
                path.unlink(missing_ok=True)
        except OSError:
            continue


#: Level 6, as the response middleware (``app.core.gzip_config``) uses.
GZIP_COPY_LEVEL = 6


def gzip_copy(source: Path | bytes, content_key: str) -> Path:
    """``source`` (a file, or the content itself) gzip-compressed once, under ``gzip-copies/`` by ``content_key``.

    A large file compressed by the response middleware costs CPU on the event
    loop for every request, which stalls every other request of the process.
    The copy is made in the caller's worker thread, named by the content it
    holds so every view of the same bytes shares it, and swept like the commit
    blobs after an hour unused.
    """

    from app.services.job_runtime import job_state_root

    root = job_state_root() / "gzip-copies"
    name = hashlib.sha256(content_key.encode("utf-8")).hexdigest()
    target = root / f"{name}.gz"
    if target.is_file():
        os.utime(target)
        return target
    root.mkdir(parents=True, exist_ok=True)
    partial = root / f".{name}.{os.getpid()}.{threading.get_ident()}"
    try:
        opened = io.BytesIO(source) if isinstance(source, bytes) else source.open("rb")
        with opened as reader, partial.open("wb") as sink:
            with gzip.GzipFile(filename="", mode="wb", fileobj=sink, compresslevel=GZIP_COPY_LEVEL, mtime=0) as writer:
                shutil.copyfileobj(reader, writer, 1 << 20)
        partial.replace(target)
    except BaseException:
        partial.unlink(missing_ok=True)
        raise
    _sweep_commit_blobs(root)
    return target


FILE_LISTING_CACHE_TTL = 2.0
_file_listing_cache: dict[str, dict[str, object]] = {}


def _normalize_git_path(path: Optional[str], *, invalid_detail: str = "Invalid file path") -> str:
    if path is None:
        return ""

    normalized = posixpath.normpath(str(path).replace("\\", "/"))
    if normalized in ("", "."):
        return ""

    if normalized.startswith("/") or normalized == ".." or normalized.startswith("../"):
        raise HTTPException(status_code=400, detail=invalid_detail)

    return normalized


def _join_git_paths(*parts: Optional[str], invalid_detail: str = "Invalid file path") -> str:
    cleaned = [
        _normalize_git_path(part, invalid_detail=invalid_detail)
        for part in parts
        if part not in (None, "")
    ]
    if not cleaned:
        return ""
    return posixpath.join(*cleaned)


def _commit_for_repo(repo_path: str, commit_hash: str):
    try:
        return Repo(repo_path).commit(commit_hash)
    except BadName as error:
        raise HTTPException(status_code=404, detail=f"Commit not found: {commit_hash}") from error
    except Exception as error:
        raise HTTPException(status_code=500, detail=f"Git error: {error}") from error


def _entry_at_path(commit, tree_path: str, *, not_found_detail: str):
    try:
        return commit.tree / tree_path if tree_path else commit.tree
    except KeyError as error:
        raise HTTPException(status_code=404, detail=not_found_detail) from error


def _entry_name(entry) -> str:
    # GitPython cannot name a submodule found by walking a tree (its name lives
    # in .gitmodules), so every tree entry is named by its path instead.
    return posixpath.basename(entry.path)


def _scan_commit_tree(tree, *, base_path: str, modified_date: str) -> List[FileItem]:
    items: List[FileItem] = []
    for entry in sorted(tree, key=lambda item: _entry_name(item).casefold()):
        name = _entry_name(entry)
        if name.startswith("."):
            continue

        rel_path = posixpath.join(base_path, name) if base_path else name
        if entry.type == "tree":
            items.append(
                FileItem(
                    name=name,
                    path=rel_path,
                    size=0,
                    modified_date=modified_date,
                    type="folder",
                    is_dir=True,
                )
            )
            items.extend(_scan_commit_tree(entry, base_path=rel_path, modified_date=modified_date))
        elif entry.type == "blob":
            ext = posixpath.splitext(name)[1].lstrip(".")
            items.append(
                FileItem(
                    name=name,
                    path=rel_path,
                    size=entry.size,
                    modified_date=modified_date,
                    type=ext or "file",
                    is_dir=False,
                )
            )

    return items


def get_files_from_commit(
    repo_path: str,
    commit_hash: str,
    directory_path: str,
    *,
    relative_prefix: Optional[str] = None,
) -> List[FileItem]:
    commit = _commit_for_repo(repo_path, commit_hash)
    tree_path = _join_git_paths(relative_prefix, directory_path)

    try:
        entry = _entry_at_path(commit, tree_path, not_found_detail="Folder not found")
    except HTTPException as error:
        if error.status_code == 404:
            return []
        raise

    if entry.type != "tree":
        return []

    modified_date = datetime.fromtimestamp(commit.committed_date).isoformat()
    return _scan_commit_tree(entry, base_path="", modified_date=modified_date)


def read_file_from_commit(
    repo_path: str,
    commit_hash: str,
    file_path: str,
    *,
    relative_prefix: Optional[str] = None,
    not_found_detail: str = "File not found",
    invalid_detail: str = "Invalid file path",
) -> CommitFile:
    commit = _commit_for_repo(repo_path, commit_hash)
    normalized_file_path = _normalize_git_path(file_path, invalid_detail=invalid_detail)
    tree_path = _join_git_paths(relative_prefix, normalized_file_path, invalid_detail=invalid_detail)
    entry = _entry_at_path(commit, tree_path, not_found_detail=not_found_detail)

    if entry.type == "tree":
        raise HTTPException(status_code=400, detail="Cannot read directory")
    if entry.type != "blob":
        raise HTTPException(status_code=404, detail=not_found_detail)

    return CommitFile(
        name=posixpath.basename(normalized_file_path),
        path=normalized_file_path,
        repo_path=repo_path,
        blob_sha=entry.hexsha,
        size=int(entry.size),
    )


def invalidate_file_listing_cache(directory: Optional[str] = None) -> None:
    if directory is None:
        _file_listing_cache.clear()
        return
    _file_listing_cache.pop(os.path.abspath(directory), None)


#: What one listing follows through links: entries read, and folders deep.
#: Folders that link to each other multiply without them.
LINKED_ENTRY_LIMIT = 10_000
LINKED_DEPTH_LIMIT = 40


def _scan_files_recursive(
    directory: str,
    base_path: str = "",
    above: tuple[str, ...] = (),
    in_link: bool = False,
    links_left: Optional[List[int]] = None,
) -> List[FileItem]:
    """
    Recursively list the files in a directory that a reader can open.

    A repository can hold any symlink. One that is broken, loops, or leads out
    of the listed folder is left out: the content routes refuse it as well.
    The folder's own files are always listed; what links lead to is listed up
    to ``LINKED_ENTRY_LIMIT`` entries and ``LINKED_DEPTH_LIMIT`` folders deep.

    Args:
        directory: Absolute path to directory; its real path below the listed folder
        base_path: Relative path from output folder root (for recursion)
        above: Real paths of the listed folder and the folders down to this one
        in_link: Whether this folder was reached through a link
        links_left: One number, shared by the whole listing: linked entries it may still read
    """
    items = []
    above = above or (os.path.realpath(directory),)
    links_left = [LINKED_ENTRY_LIMIT] if links_left is None else links_left

    if not os.path.exists(directory):
        return items

    try:
        for entry in sorted(os.scandir(directory), key=lambda item: item.name):
            # Skip hidden files and .DS_Store
            if entry.name.startswith('.'):
                continue

            through_link = in_link or entry.is_symlink()
            if through_link:
                if links_left[0] <= 0 or len(above) > LINKED_DEPTH_LIMIT:
                    continue
                links_left[0] -= 1
            real_path = os.path.join(above[-1], entry.name)
            if entry.is_symlink():
                real_path = os.path.realpath(real_path)
            if real_path in above or not real_path.startswith(os.path.join(above[0], "")):
                continue
            try:
                is_dir, stat = entry.is_dir(), entry.stat()
            except OSError:
                continue

            rel_path = os.path.join(base_path, entry.name) if base_path else entry.name
            modified_date = datetime.fromtimestamp(stat.st_mtime).isoformat()

            if is_dir:
                items.append(FileItem(
                    name=entry.name,
                    path=rel_path,
                    size=0,
                    modified_date=modified_date,
                    type="folder",
                    is_dir=True
                ))
                # Recursively add subdirectory contents
                items.extend(_scan_files_recursive(real_path, rel_path, (*above, real_path), through_link, links_left))
            else:
                # Get file extension
                ext = os.path.splitext(entry.name)[1].lstrip('.')
                items.append(FileItem(
                    name=entry.name,
                    path=rel_path,
                    size=stat.st_size,
                    modified_date=modified_date,
                    type=ext or "file",
                    is_dir=False
                ))
    except PermissionError:
        pass

    return items


def get_files_recursive(directory: str) -> List[FileItem]:
    directory_path = os.path.abspath(directory)
    if not os.path.exists(directory_path):
        return []

    try:
        directory_mtime = os.path.getmtime(directory_path)
    except OSError:
        return []

    now = time.time()
    cached = _file_listing_cache.get(directory_path)
    if (
        cached
        and cached.get("mtime") == directory_mtime
        and (now - float(cached.get("cached_at", 0))) < FILE_LISTING_CACHE_TTL
    ):
        return cached["items"]  # type: ignore[return-value]

    items = _scan_files_recursive(directory_path)
    _file_listing_cache[directory_path] = {
        "items": items,
        "mtime": directory_mtime,
        "cached_at": now,
    }
    return items

def get_project_files(project_path: str, output_type: str) -> List[FileItem]:
    """
    Get files from Design-Outputs or Manufacturing-Outputs.
    
    Args:
        project_path: Absolute path to project root
        output_type: 'design' or 'manufacturing'
    """
    resolved = path_config_service.resolve_paths(project_path)
    
    if output_type == "design":
        output_dir = resolved.design_outputs_dir
    elif output_type == "manufacturing":
        output_dir = resolved.manufacturing_outputs_dir
    else:
        return []
    
    if not output_dir or not os.path.exists(output_dir):
        return []
    
    return get_files_recursive(output_dir)
