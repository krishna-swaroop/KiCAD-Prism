"""Queue one bounded background fetch per due repository, not per project.

A repository whose remote has not moved since the last fetch gets no job: a
``git ls-remote`` against the local remote-tracking refs and tags shows it,
and only the synced time is recorded. Background fetches used to start one
worker process, job row, events and log folder per repository every few
minutes whether or not anything had changed.
"""

from __future__ import annotations

from concurrent.futures import ThreadPoolExecutor
import logging
import os
import subprocess
from datetime import datetime, timezone

from app.services.project_import_service import start_sync_job
from app.services.workspace_service import workspace

logger = logging.getLogger(__name__)

MAX_LS_REMOTE_WORKERS = 8
MAX_QUEUED_PER_PASS = 8


def _synced_at(value: object) -> datetime | None:
    if not value:
        return None
    if isinstance(value, datetime):
        parsed = value
    else:
        try:
            parsed = datetime.fromisoformat(str(value).replace("Z", "+00:00"))
        except ValueError:
            return None
    return parsed.replace(tzinfo=parsed.tzinfo or timezone.utc)


LS_REMOTE_TIMEOUT_SECONDS = 30


def _repository_path(project: dict) -> str:
    multi = (project.get("import_type") or "single") == "multi"
    return str((project.get("parent_repo_path") if multi else project.get("path")) or "")


def remote_unchanged(path: str) -> bool:
    """True only when every branch and tag on ``origin`` matches what the last fetch left.

    Any doubt (no checkout, a failed or slow ``ls-remote``, a narrower clone)
    is False, so the fetch job runs as before and reports its own errors.
    """

    from app.services import git_remote_access

    if not path or not os.path.isdir(path):
        return False
    try:
        remote = subprocess.run(
            ["git", "-C", path, "ls-remote", "--heads", "--tags", "origin"],
            capture_output=True, text=True, timeout=LS_REMOTE_TIMEOUT_SECONDS,
            env=git_remote_access.git_env(), check=False,
        )
        local = subprocess.run(
            ["git", "-C", path, "for-each-ref", "--format=%(objectname) %(refname)", "refs/remotes/origin", "refs/tags"],
            capture_output=True, text=True, timeout=LS_REMOTE_TIMEOUT_SECONDS, check=False,
        )
    except (OSError, subprocess.TimeoutExpired):
        return False
    if remote.returncode != 0 or local.returncode != 0:
        return False
    upstream = {
        ref: sha for sha, ref in (line.split("\t", 1) for line in remote.stdout.splitlines() if "\t" in line)
        if not ref.endswith("^{}")
    }
    tracked = {}
    for line in local.stdout.splitlines():
        sha, _, ref = line.partition(" ")
        if ref == "refs/remotes/origin/HEAD":
            continue
        if ref.startswith("refs/remotes/origin/"):
            ref = "refs/heads/" + ref[len("refs/remotes/origin/"):]
        tracked[ref] = sha
    if not upstream or upstream != tracked:
        return False
    return _remote_default_unchanged(path)


def _remote_default_unchanged(path: str) -> bool:
    """Whether ``origin/HEAD`` still names the remote's default branch.

    A default branch can change without any ref moving; the fetch job then
    refreshes ``origin/HEAD``. A remote that does not advertise its HEAD gives
    nothing to compare, so it counts as unchanged.
    """

    from app.services import git_remote_access

    try:
        remote = subprocess.run(
            ["git", "-C", path, "ls-remote", "--symref", "origin", "HEAD"],
            capture_output=True, text=True, timeout=LS_REMOTE_TIMEOUT_SECONDS,
            env=git_remote_access.git_env(), check=False,
        )
        local = subprocess.run(
            ["git", "-C", path, "symbolic-ref", "--quiet", "refs/remotes/origin/HEAD"],
            capture_output=True, text=True, timeout=LS_REMOTE_TIMEOUT_SECONDS, check=False,
        )
    except (OSError, subprocess.TimeoutExpired):
        return False
    if remote.returncode != 0:
        return False
    advertised = next(
        (
            line[len("ref: "):].split("\t", 1)[0]
            for line in remote.stdout.splitlines()
            if line.startswith("ref: ") and line.endswith("\tHEAD")
        ),
        None,
    )
    if advertised is None:
        return True
    if not advertised.startswith("refs/heads/"):
        return False
    expected = "refs/remotes/origin/" + advertised[len("refs/heads/"):]
    return local.returncode == 0 and local.stdout.strip() == expected


def _check_remote_unchanged(path: str) -> bool:
    try:
        return remote_unchanged(path)
    except Exception:
        logger.exception("Failed checking remote state for %s", path)
        return False


def enqueue_due_fetches(
    last_attempts: dict[str, datetime],
    *,
    interval_seconds: int,
    now: datetime,
    max_workers: int = MAX_LS_REMOTE_WORKERS,
) -> int:
    """Use repository sync timestamps and in-process retry throttling.

    Checks due repositories' remotes concurrently with a bounded thread pool so
    a slow or unreachable remote does not serialize every other project's check.
    """
    if interval_seconds <= 0:
        return 0

    projects_by_repo: dict[str, dict] = {}
    for project in workspace.get_all_projects():
        repo_id = str(project.get("repo_id") or "")
        if repo_id and repo_id not in projects_by_repo:
            projects_by_repo[repo_id] = project

    due: list[tuple[str, dict]] = []
    for repo_id, project in projects_by_repo.items():
        last_success = _synced_at(project.get("repo_last_synced"))
        last_attempt = last_attempts.get(repo_id)
        newest = max((stamp for stamp in (last_success, last_attempt) if stamp), default=None)
        if newest and (now - newest).total_seconds() < interval_seconds:
            continue
        due.append((repo_id, project))

    if not due:
        return 0

    worker_count = max(1, min(int(max_workers), len(due)))
    queued = 0
    # Process in bounded waves of ``worker_count`` so we stop once MAX_QUEUED_PER_PASS
    # fetches are queued without marking unvisited repositories as attempted.
    if worker_count == 1:
        for repo_id, project in due:
            last_attempts[repo_id] = now
            if _check_remote_unchanged(_repository_path(project)):
                try:
                    workspace.update_repository_synced(repo_id)
                except Exception:
                    logger.exception("Could not update sync timestamp for repo %s", repo_id)
                continue
            try:
                start_sync_job(str(project["id"]), requested_by="system:auto-sync", fetch_only=True)
                queued += 1
            except Exception:
                logger.exception("Could not queue fetch job for project %s", project.get("id"))
            if queued >= MAX_QUEUED_PER_PASS:
                break
        return queued

    with ThreadPoolExecutor(
        max_workers=worker_count, thread_name_prefix="auto-sync-ls-remote"
    ) as executor:
        for offset in range(0, len(due), worker_count):
            wave = due[offset : offset + worker_count]
            futures = [
                (repo_id, project, executor.submit(_check_remote_unchanged, _repository_path(project)))
                for repo_id, project in wave
            ]
            for repo_id, project, future in futures:
                unchanged = future.result()
                if unchanged:
                    last_attempts[repo_id] = now
                    try:
                        workspace.update_repository_synced(repo_id)
                    except Exception:
                        logger.exception("Could not update sync timestamp for repo %s", repo_id)
                    continue
                if queued >= MAX_QUEUED_PER_PASS:
                    continue
                last_attempts[repo_id] = now
                try:
                    start_sync_job(str(project["id"]), requested_by="system:auto-sync", fetch_only=True)
                    queued += 1
                except Exception:
                    logger.exception("Could not queue fetch job for project %s", project.get("id"))
            if queued >= MAX_QUEUED_PER_PASS:
                break
    return queued
