from collections import OrderedDict
import logging
import hashlib
import os
from pathlib import Path, PurePosixPath
import subprocess
import threading
from fastapi import HTTPException
from git import Repo
from git.exc import BadName, GitCommandError
from typing import Callable, Dict, Any
import datetime

from app.services.git_read_cache_service import git_read_cache
from app.services.project_history_scope import HistoryScope, ProjectHistory, history_scope

logger = logging.getLogger(__name__)

_BRANCHES_CACHE_MAX = 256
_BRANCHES_CACHE: "OrderedDict[tuple[str, str, str, str], dict[str, Any]]" = OrderedDict()
_BRANCHES_CACHE_LOCK = threading.Lock()


def _project_history_key(history: ProjectHistory) -> dict[str, Any]:
    directory = history.relative_path.strip("/")
    if directory == ".":
        directory = ""
    return {
        "relative_path": directory,
        "anchor": history.anchor or "",
        "nested": list(history.nested),
    }


def _cached_history_scope(
    repo: Repo,
    repo_key: str,
    resolved_ref_sha: str,
    effective_history: ProjectHistory,
) -> HistoryScope:
    history_params = _project_history_key(effective_history)
    cached_scope = git_read_cache.unwrap(
        git_read_cache.get(
            "history_scope",
            repo_key,
            resolved_ref_sha,
            history_params,
        )
    )
    if (
        isinstance(cached_scope, dict)
        and isinstance(cached_scope.get("pathspecs"), list)
        and isinstance(cached_scope.get("before"), list)
    ):
        return HistoryScope(
            tuple(str(item) for item in cached_scope["pathspecs"]),
            tuple(str(item) for item in cached_scope["before"]),
        )
    scope = history_scope(repo, resolved_ref_sha, effective_history)
    git_read_cache.put(
        "history_scope",
        repo_key,
        resolved_ref_sha,
        history_params,
        {
            "pathspecs": list(scope.pathspecs),
            "before": list(scope.before),
        },
    )
    return scope


def _open_repo(repo_path: str) -> Repo:
    if not os.path.exists(repo_path):
        raise HTTPException(status_code=404, detail=f"Repository not found at {repo_path}")

    try:
        return Repo(repo_path)
    except Exception as error:
        raise HTTPException(status_code=500, detail=f"Git error: {str(error)}") from error


def _serialize_commit(commit) -> Dict[str, str]:
    return {
        "hash": commit.hexsha[:7],
        "full_hash": commit.hexsha,
        "author": commit.author.name,
        "email": commit.author.email,
        "date": datetime.datetime.fromtimestamp(commit.committed_date).isoformat(),
        "message": commit.message.strip(),
    }


def _commit_has_path(commit, relative_path: str | None) -> bool:
    if not relative_path:
        return True
    try:
        commit.tree / relative_path
        return True
    except Exception:
        return False


def _resolve_commit(repo: Repo, ref: str | None):
    try:
        if not ref or ref == "HEAD":
            return repo.head.commit
        return repo.commit(ref)
    except BadName as error:
        # A branch name that exists on the remote but has no local branch here. This
        # repository is Prism's own clone and nothing ever checks branches out in it,
        # so a branch someone pushed arrives as `origin/<name>` and never as `<name>`.
        # Callers name branches the way their user does, so resolve that shape rather
        # than making every one of them know which clone they are talking to.
        for remote in repo.remotes:
            try:
                return repo.commit(f"{remote.name}/{ref}")
            except Exception:
                continue
        raise HTTPException(status_code=404, detail=f"Git ref not found: {ref}") from error
    except Exception as error:
        raise HTTPException(status_code=500, detail=f"Git error: {str(error)}") from error


def _get_commits(
    repo_path: str,
    limit: int,
    relative_path: str = None,
    ref: str = None,
    offset: int = 0,
    include_total: bool = True,
    history: ProjectHistory | None = None,
    *,
    repo: Repo | None = None,
    resolved_ref_sha: str | None = None,
):
    repo = repo if repo is not None else _open_repo(repo_path)
    resolved_ref_sha = resolved_ref_sha or _resolve_commit(repo, ref).hexsha
    normalized_limit = max(1, int(limit))
    normalized_offset = max(0, int(offset))
    effective_history = history or ProjectHistory(relative_path or "")
    repo_key = os.path.realpath(repo_path)
    cache_parameters = {
        "project_history": _project_history_key(effective_history),
        "limit": normalized_limit,
        "offset": normalized_offset,
        "include_total": bool(include_total),
    }
    cached = git_read_cache.unwrap(
        git_read_cache.get(
            "commits",
            repo_key,
            resolved_ref_sha,
            cache_parameters,
        )
    )
    if isinstance(cached, dict):
        return cached

    try:
        scope = _cached_history_scope(repo, repo_key, resolved_ref_sha, effective_history)
    except GitCommandError as error:
        raise HTTPException(status_code=500, detail=f"Git error: {str(error)}") from error

    iter_kwargs = {
        "max_count": normalized_limit + (0 if include_total else 1),
        "skip": normalized_offset,
        "rev": scope.revs(resolved_ref_sha),
    }
    if scope.pathspecs:
        iter_kwargs["paths"] = list(scope.pathspecs)

    try:
        commits = [_serialize_commit(commit) for commit in repo.iter_commits(**iter_kwargs)]
        has_more = len(commits) > normalized_limit
        if has_more:
            commits = commits[:normalized_limit]
        total = None
        if include_total:
            count_args = ["rev-list", "--count", *scope.revs(resolved_ref_sha)]
            if scope.pathspecs:
                count_args.extend(["--", *scope.pathspecs])
            total = int(repo.git.execute(["git", *count_args]))
            has_more = normalized_offset + len(commits) < total
    except HTTPException:
        raise
    except Exception as error:
        raise HTTPException(status_code=500, detail=f"Git error: {str(error)}") from error

    # Cheap enrichment: per-commit counts of which kinds of KiCad files were
    # touched (without running a full diff per commit). One `git log` call
    # covers the whole page. Best-effort — never blocks the commits list.
    try:
        flags_by_hash = _kicad_change_flags(repo, [c["full_hash"] for c in commits], scope.pathspecs)
        for c in commits:
            c["kicad_changes"] = flags_by_hash.get(
                c["full_hash"], {"sch": 0, "pcb": 0, "pro": 0, "other": 0}
            )
    except Exception:
        for c in commits:
            c.setdefault("kicad_changes", {"sch": 0, "pcb": 0, "pro": 0, "other": 0})

    result = {
        "commits": commits,
        "total": total,
        "has_more": has_more,
        "limit": normalized_limit,
        "offset": normalized_offset,
        "resolved_ref_sha": resolved_ref_sha,
    }
    git_read_cache.put(
        "commits",
        repo_key,
        resolved_ref_sha,
        cache_parameters,
        result,
    )
    return result


def get_commits_page_with_head(
    repo_path: str,
    *,
    limit: int = 50,
    ref: str | None = None,
    offset: int = 0,
    include_total: bool = True,
    history: ProjectHistory | None = None,
    etag_matches_fn: Callable[[str], bool] | None = None,
) -> tuple[str, dict[str, Any] | None]:
    """Resolve HEAD and ``ref`` on one ``Repo`` handle, compute an ETag, and return commits.

    When ``etag_matches_fn(etag)`` is true, returns ``(etag, None)`` without
    hitting ``ws_git_read_cache`` or running git history queries.
    """
    repo = _open_repo(repo_path)
    try:
        head = repo.head.commit.hexsha
    except (ValueError, GitCommandError):
        head = None
    resolved_ref_sha = head if (not ref and head) else _resolve_commit(repo, ref).hexsha
    effective_history = history or ProjectHistory("")
    normalized_limit = max(1, int(limit))
    normalized_offset = max(0, int(offset))
    etag_material = hashlib.sha256(
        (
            f"{os.path.realpath(repo_path)}|{resolved_ref_sha}|{head or ''}|"
            f"{effective_history.relative_path.strip('/')}|{effective_history.anchor or ''}|"
            f"{','.join(effective_history.nested)}|{normalized_limit}|{normalized_offset}|{int(bool(include_total))}"
        ).encode("utf-8")
    ).hexdigest()[:24]
    etag = f'"commits-{etag_material}"'
    if etag_matches_fn is not None and etag_matches_fn(etag):
        return etag, None
    page = _get_commits(
        repo_path,
        normalized_limit,
        None,
        ref,
        normalized_offset,
        include_total,
        effective_history,
        repo=repo,
        resolved_ref_sha=resolved_ref_sha,
    )
    return etag, {**page, "head": head}


def _kicad_change_flags(
    repo: Repo, full_hashes: list[str], pathspecs: tuple[str, ...]
) -> dict[str, dict[str, int]]:
    """
    Return {full_hash: {sch, pcb, pro, other}} where each value is the count of
    files of that kind changed in the commit (vs its first parent).

    Uses a single `git log --name-only` call that walks the requested commits.
    """
    if not full_hashes:
        return {}

    args = [
        "log",
        "--no-renames",
        "--name-only",
        "--format=PRISMHASH:%H",
        "--no-walk",
    ] + full_hashes
    if pathspecs:
        args.extend(["--", *pathspecs])

    raw = repo.git.execute(["git", *args])
    out: dict[str, dict[str, int]] = {}
    current = None
    for line in raw.splitlines():
        if line.startswith("PRISMHASH:"):
            current = line[len("PRISMHASH:") :]
            out[current] = {"sch": 0, "pcb": 0, "pro": 0, "other": 0}
            continue
        if not current or not line.strip():
            continue
        if line.endswith(".kicad_sch"):
            out[current]["sch"] += 1
        elif line.endswith(".kicad_pcb"):
            out[current]["pcb"] += 1
        elif line.endswith(".kicad_pro"):
            out[current]["pro"] += 1
        else:
            out[current]["other"] += 1
    return out


def get_commits_list_filtered(
    repo_path: str,
    relative_path: str = None,
    limit: int = 50,
    ref: str = None,
    offset: int = 0,
    include_total: bool = True,
    history: ProjectHistory | None = None,
):
    """
    Get paginated commits from repository, optionally filtered to a subdirectory.
    With ``history``, the commits are the project's own (``project_history_scope``):
    a neighbour's files and the commits before the project existed are left out.
    Returns {commits, total, limit, offset}.
    """
    return _get_commits(
        repo_path,
        limit,
        relative_path,
        ref,
        offset,
        include_total,
        history,
    )


def _count_tree_entries(commit, relative_path: str) -> int | None:
    try:
        target = commit.tree / relative_path
        if target.type == "tree":
            return len(list(target.traverse()))
    except Exception:
        return None
    return None


def _merged_tags(repo: Repo, resolved_ref_sha: str) -> set[str]:
    try:
        output = repo.git.for_each_ref(
            f"--merged={resolved_ref_sha}",
            "--format=%(refname:strip=2)",
            "refs/tags",
        )
    except GitCommandError:
        return set()
    return {line for line in output.split("\n") if line}


def _commits_touching_path(
    repo: Repo,
    commit_shas: list[str],
    relative_path: str,
    *,
    include_root: bool = False,
) -> set[str]:
    if not commit_shas:
        return set()
    args = [
        repo.git.GIT_PYTHON_GIT_EXECUTABLE,
        "--git-dir",
        str(repo.git_dir),
        "diff-tree",
        "--stdin",
        "-r",
        "-m",
    ]
    if include_root:
        args.append("--root")
    args.extend(["-s", "--format=%H", "--", relative_path])
    result = subprocess.run(
        args,
        input="\n".join(commit_shas) + "\n",
        capture_output=True,
        encoding="utf-8",
        errors="replace",
        check=False,
    )
    if result.returncode != 0:
        return set()
    return {line for line in result.stdout.split("\n") if line}


def _get_releases(
    repo_path: str,
    relative_path: str = None,
    ref: str = None,
    limit: int | None = None,
    offset: int = 0,
    include_total: bool = True,
):
    repo = _open_repo(repo_path)
    resolved_ref_sha = _resolve_commit(repo, ref).hexsha
    try:
        tag_state = repo.git.for_each_ref(
            "--format=%(refname):%(objectname)",
            "refs/tags",
        )
    except GitCommandError:
        tag_state = ""
    tag_fingerprint = hashlib.sha256(tag_state.encode("utf-8")).hexdigest()
    cache_parameters = {
        "relative_path": relative_path or "",
        "filter_to_ref": bool(ref),
        "tag_fingerprint": tag_fingerprint,
    }
    cached = git_read_cache.unwrap(
        git_read_cache.get(
            "releases",
            os.path.realpath(repo_path),
            resolved_ref_sha,
            cache_parameters,
        )
    )
    releases = list(cached) if isinstance(cached, list) else []
    try:
        if not isinstance(cached, list):
            repo_tags = list(repo.tags)
            if repo_tags:
                reachable = _merged_tags(repo, resolved_ref_sha) if ref else None
                tags = [
                    (tag, tag.commit)
                    for tag in repo_tags
                    if reachable is None or tag.name in reachable
                ]
                if relative_path and tags:
                    non_root_shas = list(dict.fromkeys(commit.hexsha for _, commit in tags if commit.parents))
                    root_shas = list(dict.fromkeys(commit.hexsha for _, commit in tags if not commit.parents))
                    touched = _commits_touching_path(repo, non_root_shas, relative_path, include_root=False)
                    if root_shas:
                        touched |= _commits_touching_path(repo, root_shas, relative_path, include_root=True)
                    tags = [(tag, commit) for tag, commit in tags if commit.hexsha in touched]
            else:
                tags = []

            for tag, commit in tags:
                release = {
                    "tag": tag.name,
                    "commit_hash": commit.hexsha[:7],
                    "full_hash": commit.hexsha,
                    "date": datetime.datetime.fromtimestamp(commit.committed_date).isoformat(),
                    "message": commit.message.strip(),
                }
                if relative_path:
                    release["subproject_files_changed"] = _count_tree_entries(commit, relative_path)
                releases.append(release)

            releases.sort(key=lambda item: item["date"], reverse=True)
            git_read_cache.put(
                "releases",
                os.path.realpath(repo_path),
                resolved_ref_sha,
                cache_parameters,
                releases,
            )
        total = len(releases)
        start = max(0, offset)
        if limit is None:
            return releases if start == 0 else releases[start:]
        normalized_limit = max(0, int(limit))
        page = releases[start : start + normalized_limit]
        return {
            "releases": page,
            "total": total if include_total else None,
            "has_more": start + len(page) < total,
            "limit": normalized_limit,
            "offset": start,
            "resolved_ref_sha": resolved_ref_sha,
        }
    except HTTPException:
        raise
    except Exception as error:
        raise HTTPException(status_code=500, detail=f"Git error: {str(error)}") from error


def get_releases_filtered(
    repo_path: str,
    relative_path: str = None,
    ref: str = None,
    limit: int | None = None,
    offset: int = 0,
    include_total: bool = True,
):
    """
    Get Git tags/releases from repository.
    For Type-2 projects, shows file count under relative_path for each tag.
    When limit is set, returns {releases, total, limit, offset}; otherwise a list.
    """
    return _get_releases(
        repo_path,
        relative_path,
        ref,
        limit,
        offset,
        include_total,
    )


def get_releases(
    repo_path: str,
    ref: str = None,
    limit: int | None = None,
    offset: int = 0,
    include_total: bool = True,
):
    """
    Get list of Git tags/releases from repository.
    When limit is set, returns {releases, total, limit, offset}; otherwise a list.
    """
    return _get_releases(
        repo_path,
        ref=ref,
        limit=limit,
        offset=offset,
        include_total=include_total,
    )

def get_commits_list(
    repo_path: str,
    limit: int = 50,
    ref: str = None,
    offset: int = 0,
    include_total: bool = True,
):
    """
    Get paginated commits from repository.
    Returns {commits, total, limit, offset}.
    """
    return _get_commits(
        repo_path,
        limit,
        ref=ref,
        offset=offset,
        include_total=include_total,
    )


def get_head_commit(repo_path: str) -> str | None:
    """The checkout's HEAD sha: what a HEAD rebuild targets, whatever branch the history lists."""
    try:
        return _open_repo(repo_path).head.commit.hexsha
    except (HTTPException, ValueError, GitCommandError):
        return None


def get_commit_distance(repo_path: str, commit_hash: str, relative_path: str = None, ref: str = None) -> int:
    """
    Count commits between the requested commit and HEAD.
    When relative_path is provided, only count commits that affect that path.
    """
    try:
        repo = _open_repo(repo_path)
        commit_sha = repo.commit(commit_hash).hexsha
        target_sha = repo.commit(ref or "HEAD").hexsha
        cache_parameters = {
            "commit_sha": commit_sha,
            "relative_path": relative_path or "",
        }
        cached = git_read_cache.unwrap(
            git_read_cache.get(
                "commit_distance",
                os.path.realpath(repo_path),
                target_sha,
                cache_parameters,
            )
        )
        if isinstance(cached, int):
            return cached

        rev_list_args = ["--count", f"{commit_sha}..{target_sha}"]
        if relative_path:
            rev_list_args.extend(["--", relative_path])

        result = int(repo.git.rev_list(*rev_list_args).strip() or "0")
        git_read_cache.put(
            "commit_distance",
            os.path.realpath(repo_path),
            target_sha,
            cache_parameters,
            result,
        )
        return result
    except BadName as error:
        raise HTTPException(status_code=404, detail=f"Commit not found: {commit_hash}") from error
    except GitCommandError as error:
        message = str(error).lower()
        if "bad revision" in message or "unknown revision" in message:
            raise HTTPException(status_code=404, detail=f"Commit not found: {commit_hash}") from error
        raise HTTPException(status_code=500, detail=f"Git error: {str(error)}") from error
    except Exception as error:
        raise HTTPException(status_code=500, detail=f"Git error: {str(error)}") from error


def remote_default_ref(repo: Repo) -> str | None:
    """``origin/<branch>`` that ``origin/HEAD`` points at, or None when it is unset.

    Clones set ``origin/HEAD`` to the remote's default branch; Sync refreshes it
    (``git remote set-head origin --auto``) so a changed default is followed.
    """

    loose_head = Path(repo.git_dir) / "refs" / "remotes" / "origin" / "HEAD"
    try:
        if loose_head.is_file():
            content = loose_head.read_text(encoding="utf-8").strip()
            prefix = "ref: refs/remotes/"
            if content.startswith(prefix):
                target = content[len(prefix):].strip()
                return target if target.startswith("origin/") and target != "origin/HEAD" else None
    except OSError:
        pass
    try:
        target = repo.git.symbolic_ref("--quiet", "--short", "refs/remotes/origin/HEAD").strip()
    except GitCommandError:
        return None
    return target if target.startswith("origin/") and target != "origin/HEAD" else None


def get_branches(
    repo_path: str, relative_path: str | None = None, *, import_branch: str | None = None
) -> dict[str, Any]:
    """
    Show fetched remote branches as the canonical view of a linked repository.
    Fall back to local branches for repositories without fetched remote refs.
    For Type-2 projects, branches that do not contain the subproject path are omitted.
    """
    repo = _open_repo(repo_path)
    repo_key = os.path.realpath(repo_path)

    try:
        active_branch = repo.active_branch.name if not repo.head.is_detached else None
    except (TypeError, ValueError):
        active_branch = None

    origin = next((remote for remote in repo.remotes if remote.name == "origin"), None)
    remotes = [origin] if origin else repo.remotes
    remote_branches = []
    for remote in remotes:
        for remote_ref in remote.refs:
            if remote_ref.remote_head == "HEAD":
                continue
            remote_branches.append(remote_ref)

    tracked_ref = None
    if remote_branches and active_branch:
        tracking = repo.active_branch.tracking_branch()
        tracked_ref = tracking.name if tracking else None

    remote_default = remote_default_ref(repo)

    # Build a refs-fingerprint before checking `_commit_has_path` or serializing commits.
    if remote_branches:
        ref_entries = sorted((ref.name, ref.commit.hexsha) for ref in remote_branches)
    else:
        ref_entries = sorted((branch.name, branch.commit.hexsha) for branch in repo.heads)
    fingerprint_material = "\n".join(
        [
            f"active:{active_branch or ''}",
            f"tracked:{tracked_ref or ''}",
            f"default:{remote_default or ''}",
            *(f"{name}:{sha}" for name, sha in ref_entries),
        ]
    )
    refs_fingerprint = hashlib.sha256(fingerprint_material.encode("utf-8")).hexdigest()
    cache_key = (repo_key, relative_path or "", import_branch or "", refs_fingerprint)
    with _BRANCHES_CACHE_LOCK:
        cached = _BRANCHES_CACHE.get(cache_key)
        if cached is not None:
            _BRANCHES_CACHE.move_to_end(cache_key)
            return {
                "branches": [dict(item) for item in cached["branches"]],
                "current_branch": cached["current_branch"],
                "default_ref": cached["default_ref"],
            }

    branches: list[dict[str, Any]] = []
    seen_refs: set[str] = set()

    def add_branch(*, name: str, ref: str, source: str, is_current: bool = False) -> None:
        if ref in seen_refs:
            return
        commit = _resolve_commit(repo, ref)
        if not _commit_has_path(commit, relative_path):
            return
        seen_refs.add(ref)
        branches.append(
            {
                "name": name,
                "ref": ref,
                "source": source,
                "is_current": is_current,
                "hash": commit.hexsha[:7],
                "commit": commit.hexsha,
                "author": commit.author.name,
                "email": commit.author.email,
                "date": datetime.datetime.fromtimestamp(commit.committed_date).isoformat(),
                "message": commit.message.strip(),
            }
        )

    if remote_branches:
        for remote_ref in remote_branches:
            add_branch(
                name=remote_ref.remote_head,
                ref=remote_ref.name,
                source="remote",
                is_current=(
                    remote_ref.name == tracked_ref
                    or (tracked_ref is None and remote_ref.remote_head == active_branch)
                ),
            )
    else:
        for branch in repo.heads:
            add_branch(
                name=branch.name,
                ref=branch.name,
                source="local",
                is_current=branch.name == active_branch,
            )

    branches.sort(
        key=lambda item: (
            0 if item["is_current"] else 1,
            0 if item["source"] == "local" else 1,
            item["name"].casefold(),
            item["ref"].casefold(),
        )
    )
    # The remote's own default branch comes first, so a repository whose default
    # moved after import (``main`` -> ``release``) opens on the new one. The
    # branch picked at import is next: a monorepo board that exists only on a
    # feature branch is filtered out of the default and lands there.
    by_ref = {item["ref"]: item for item in branches}
    default_branch = (
        (by_ref.get(remote_default) if remote_default else None)
        or (by_ref.get(f"origin/{import_branch}") if import_branch else None)
        or next((item for item in branches if item["is_current"]), branches[0] if branches else None)
    )
    result = {
        "branches": branches,
        "current_branch": active_branch,
        "default_ref": default_branch["ref"] if default_branch else None,
    }
    with _BRANCHES_CACHE_LOCK:
        _BRANCHES_CACHE[cache_key] = {
            "branches": [dict(item) for item in branches],
            "current_branch": active_branch,
            "default_ref": result["default_ref"],
        }
        _BRANCHES_CACHE.move_to_end(cache_key)
        while len(_BRANCHES_CACHE) > _BRANCHES_CACHE_MAX:
            _BRANCHES_CACHE.popitem(last=False)
    return result

_EMPTY_TREE_SHA = "4b825dc642cb6eb9a060e54bf8d69288fbee4904"


def _path_is_within(path: str, relative_path: str | None) -> bool:
    """Match a repository path to a Type-2 project on component boundaries."""
    if not relative_path:
        return True
    candidate = PurePosixPath(path)
    root = PurePosixPath(relative_path.strip("/"))
    try:
        candidate.relative_to(root)
        return True
    except ValueError:
        return False


def _diff_line_stats_map(
    repo: Repo,
    old_sha: str,
    new_sha: str,
) -> dict[str, tuple[int | None, int | None]]:
    """Return every changed path's line statistics with one Git invocation."""
    stats: dict[str, tuple[int | None, int | None]] = {}
    try:
        output = repo.git.diff("--numstat", "--no-renames", old_sha, new_sha)
    except GitCommandError as error:
        logger.debug(
            "Could not calculate line stats for %s..%s: %s",
            old_sha,
            new_sha,
            error,
        )
        return stats

    for line in output.splitlines():
        columns = line.split("\t", 2)
        if len(columns) < 3:
            continue
        additions, deletions, path = columns
        if additions == "-" or deletions == "-":
            stats[path] = (None, None)
            continue
        try:
            stats[path] = (int(additions), int(deletions))
        except ValueError:
            continue
    return stats


def resolve_commit_sha(repo_path: str, commit_hash: str) -> str:
    """Resolve ``commit_hash`` in ``repo_path`` to its full 40-char SHA, or 404."""
    repo = _open_repo(repo_path)
    try:
        return repo.commit(commit_hash).hexsha
    except (BadName, ValueError) as error:
        raise HTTPException(status_code=404, detail=f"Commit not found: {commit_hash}") from error
    except Exception as error:
        raise HTTPException(status_code=500, detail=f"Git error: {str(error)}") from error


def get_commit_file_summary(
    repo_path: str, commit_hash: str, relative_path: str = None
) -> dict[str, Any]:
    """
    Return a commit's changed files with explicit first-parent context.

    Merge commits intentionally compare against their first parent, matching
    the file list and GitHub's default commit view. Root commits compare with
    Git's empty tree.
    """
    try:
        repo = _open_repo(repo_path)
        commit = repo.commit(commit_hash)
        commit_sha = commit.hexsha
        repo_key = os.path.realpath(repo_path)
        cache_parameters = {"relative_path": relative_path or ""}
        cached = git_read_cache.unwrap(
            git_read_cache.get(
                "commit_file_summary",
                repo_key,
                commit_sha,
                cache_parameters,
            )
        )
        if isinstance(cached, dict):
            return cached

        parent = commit.parents[0] if commit.parents else None
        base_sha = parent.hexsha if parent else _EMPTY_TREE_SHA

        diffs = (
            parent.diff(commit)
            if parent
            else repo.tree(_EMPTY_TREE_SHA).diff(commit)
        )
        line_stats = _diff_line_stats_map(repo, base_sha, commit_sha)

        result = []
        for d in diffs:
            path = d.b_path or d.a_path
            if not path or not _path_is_within(path, relative_path):
                continue
            if d.change_type == "A":
                status = "added"
            elif d.change_type == "D":
                status = "removed"
            elif d.change_type == "R":
                status = "renamed"
            else:
                status = "modified"

            additions, deletions = line_stats.get(
                d.b_path or "",
                line_stats.get(d.a_path or "", (None, None)),
            )

            filename = path.split("/")[-1]
            entry: dict[str, Any] = {
                "path": path,
                "filename": filename,
                "status": status,
                "additions": additions,
                "deletions": deletions,
            }

            result.append(entry)

        result.sort(key=lambda x: x["path"])
        summary = {
            "files": result,
            "base_commit": parent.hexsha if parent else None,
            "compare_commit": commit_sha,
            "parent_count": len(commit.parents),
            "comparison_basis": "first-parent" if parent else "root",
        }
        git_read_cache.put(
            "commit_file_summary",
            repo_key,
            commit_sha,
            cache_parameters,
            summary,
        )
        return summary
    except HTTPException:
        raise
    except Exception as error:
        raise HTTPException(status_code=500, detail=f"Git error: {str(error)}") from error
