"""Validate and record the displayed design revision a comment is about.

Callers pass the revision the user was looking at. This module never reads
HEAD, never invents a commit for a worktree or a legacy row, and never
fabricates sheet/net/variant identity. Persistence still happens in the
comments store; this is only the check-and-shape step (contract C1 / D6).
"""

from __future__ import annotations

from collections import OrderedDict
from dataclasses import dataclass
import os
from pathlib import Path, PurePosixPath
import re
import subprocess
import threading
from typing import Any, Callable, Iterable, Optional

from git import Repo
from git.exc import GitCommandError, GitError
from gitdb.exc import ODBError

from app.core import errors
from app.services import (
    comment_anchor_bindings,
    path_config_service,
    project_revision,
    project_source_snapshot,
    semantic_index_service,
)
from app.services.design_bundle import design_keys

ANCHOR_PINNED = "pinned"
ANCHOR_UNPINNED = "unpinned"
SOURCE_CLIENT = "client"
SOURCE_MANUAL = "manual"
NOT_PROMOTABLE_UNPINNED = "unpinned_anchor"

_ANCESTRY_CACHE_MAX = 8192
_ANCESTRY_CACHE: "OrderedDict[tuple[str, str, str], bool]" = OrderedDict()
_ANCESTRY_LOCK = threading.Lock()

_BLOBS_CACHE_MAX = 2048
_BLOBS_CACHE: "OrderedDict[tuple[str, str, str], dict[str, str]]" = OrderedDict()
_BLOBS_LOCK = threading.Lock()


_FULL_SHA_RE = re.compile(r"^[0-9a-f]{40}$")


def clear_anchor_caches() -> None:
    """Clear cross-request immutable git ancestry and blob caches."""
    with _ANCESTRY_LOCK:
        _ANCESTRY_CACHE.clear()
    with _BLOBS_LOCK:
        _BLOBS_CACHE.clear()


def validate_displayed_revision(project: Any, displayed_commit: str) -> str:
    """Validate that ``displayed_commit`` is a full 40-char SHA present in the repo."""
    sha = _full_sha(displayed_commit, "revision")
    if not sha:
        raise AnchorValidationError("revision is required", code="invalid_commit")
    _identity(project, sha)
    return sha


def _cached_is_ancestor(
    repo_key: str,
    older: str,
    newer: str,
    repo_getter: Callable[[], Repo],
) -> bool:
    cacheable_keys = bool(_FULL_SHA_RE.fullmatch(older) and _FULL_SHA_RE.fullmatch(newer))
    key = (repo_key, older, newer)
    if cacheable_keys:
        with _ANCESTRY_LOCK:
            cached = _ANCESTRY_CACHE.get(key)
            if cached is not None:
                _ANCESTRY_CACHE.move_to_end(key)
                return cached
    try:
        repo_getter().git.merge_base("--is-ancestor", older, newer)
        result = True
        cacheable_result = cacheable_keys
    except GitCommandError as exc:
        result = False
        # Only exit code 1 definitively means "not an ancestor". Exit code 128+
        # indicates missing/unfetched objects or transient git errors and must
        # never be cached permanently.
        cacheable_result = cacheable_keys and getattr(exc, "status", None) == 1
    if cacheable_result:
        with _ANCESTRY_LOCK:
            _ANCESTRY_CACHE[key] = result
            _ANCESTRY_CACHE.move_to_end(key)
            while len(_ANCESTRY_CACHE) > _ANCESTRY_CACHE_MAX:
                _ANCESTRY_CACHE.popitem(last=False)
    return result


def _store_ancestry_entries(repo_key: str, newer: str, entries: dict[str, bool]) -> None:
    if not entries:
        return
    with _ANCESTRY_LOCK:
        for older, is_anc in entries.items():
            key = (repo_key, older, newer)
            _ANCESTRY_CACHE[key] = is_anc
            _ANCESTRY_CACHE.move_to_end(key)
        while len(_ANCESTRY_CACHE) > _ANCESTRY_CACHE_MAX:
            _ANCESTRY_CACHE.popitem(last=False)


def _resolve_commit_tokens(repo_root: Path, tokens: list[str]) -> tuple[dict[str, str], list[str]]:
    """Classify candidate tokens via one ``git cat-file --batch-check`` call.

    Returns ``(peeled, invalid)`` where ``peeled`` maps each token that peels to
    a commit to its 40-char commit SHA, and ``invalid`` lists tokens that are
    missing, ambiguous, or non-commit objects. Returns ``({}, [])`` if git
    itself fails so callers fall back without caching.
    """
    proc = subprocess.run(
        ["git", "-C", str(repo_root), "cat-file", "--batch-check=%(objecttype) %(objectname)"],
        input="\n".join(f"{tok}^{{commit}}" for tok in tokens) + "\n",
        capture_output=True,
        text=True,
        check=False,
    )
    if proc.returncode != 0:
        return {}, []
    lines = proc.stdout.splitlines()
    if len(lines) != len(tokens):
        return {}, []
    peeled: dict[str, str] = {}
    invalid: list[str] = []
    for tok, line in zip(tokens, lines):
        parts = line.split()
        if len(parts) == 2 and parts[0] == "commit" and _FULL_SHA_RE.fullmatch(parts[1]):
            peeled[tok] = parts[1]
        else:
            invalid.append(tok)
    return peeled, invalid


def _rev_list_outside(repo_root: Path, commits: list[str], exclude: str) -> Optional[set[str]]:
    """Return commits reachable from ``commits`` but not ``exclude``, or ``None`` on error."""
    proc = subprocess.run(
        ["git", "-C", str(repo_root), "rev-list", "--stdin"],
        input="\n".join([*(f"{c}^{{commit}}" for c in commits), f"^{exclude}"]) + "\n",
        capture_output=True,
        text=True,
        check=False,
    )
    if proc.returncode != 0:
        return None
    return set(proc.stdout.split())


def _prefill_ancestry(
    repo_root: Path,
    repo_key: str,
    commits: Iterable[str],
    newer: str,
    local_ancestry: dict[tuple[str, str], bool],
) -> None:
    """Batch-check ancestry of ``commits`` against validated commit ``newer``.

    Classifies and peels candidate tokens via ``git cat-file --batch-check``
    before calling ``git rev-list --stdin`` so annotated tags are evaluated
    against their peeled commit SHA and missing/non-commit tokens are recorded
    as ``False`` in ``local_ancestry`` only, never cached in ``_ANCESTRY_CACHE``.
    """
    if not _FULL_SHA_RE.fullmatch(newer):
        return
    sha_candidates: list[str] = []
    other_safe: list[str] = []
    seen: set[str] = set()
    for commit in commits:
        if not commit or commit in seen:
            continue
        seen.add(commit)
        if commit == newer:
            local_ancestry[(commit, newer)] = True
            _store_ancestry_entries(repo_key, newer, {commit: True})
        elif _FULL_SHA_RE.fullmatch(commit):
            sha_candidates.append(commit)
        elif "\x00" not in commit and not any(ch.isspace() for ch in commit) and not commit.startswith("-"):
            other_safe.append(commit)

    missing_cache: list[str] = []
    if sha_candidates:
        with _ANCESTRY_LOCK:
            for commit in sha_candidates:
                key = (repo_key, commit, newer)
                cached = _ANCESTRY_CACHE.get(key)
                if cached is not None:
                    _ANCESTRY_CACHE.move_to_end(key)
                    local_ancestry[(commit, newer)] = cached
                else:
                    missing_cache.append(commit)

    if len(missing_cache) >= 2:
        peeled, invalid = _resolve_commit_tokens(repo_root, sorted(missing_cache))
        for commit in invalid:
            local_ancestry[(commit, newer)] = False
        if peeled:
            unique_targets = sorted(set(peeled.values()))
            outside = _rev_list_outside(repo_root, unique_targets, newer)
            if outside is not None:
                resolved = {commit: target not in outside for commit, target in peeled.items()}
                for commit, is_anc in resolved.items():
                    local_ancestry[(commit, newer)] = is_anc
                _store_ancestry_entries(repo_key, newer, resolved)

    if len(other_safe) >= 2:
        peeled, invalid = _resolve_commit_tokens(repo_root, sorted(other_safe))
        for tok in invalid:
            local_ancestry[(tok, newer)] = False
        if peeled:
            outside = _rev_list_outside(repo_root, sorted(set(peeled.values())), newer)
            if outside is not None:
                for tok, target in peeled.items():
                    local_ancestry[(tok, newer)] = target not in outside


def _blobs_via_repo(
    repo: Repo,
    commit_sha: str,
    project_dir: str,
    tree_cache: dict[bytes, dict[str, str]],
) -> Optional[dict[str, str]]:
    """Read semantic-source blob SHAs at ``commit_sha`` via ``repo``'s object db.

    Returns ``None`` when ``commit_sha`` cannot be resolved (so callers never
    cache transient/missing-object errors). Returns ``{}`` when the commit
    exists and ``project_dir`` is absent or not a directory there.
    """
    try:
        tree = repo.commit(commit_sha).tree
    except (ValueError, GitError, ODBError, OSError):
        return None
    if project_dir:
        try:
            target = tree / project_dir
        except KeyError:
            return {}
        except (ValueError, GitError, ODBError, OSError):
            return None
        if getattr(target, "type", None) != "tree":
            return {}
        tree = target
    cached = tree_cache.get(tree.binsha)
    if cached is not None:
        return dict(cached)
    prefix = f"{project_dir}/" if project_dir else ""
    out: dict[str, str] = {}
    try:
        for item in tree.traverse():
            if item.type != "blob":
                continue
            path = item.path.encode("utf-8", errors="surrogateescape").decode("utf-8", errors="replace")
            if prefix:
                if not path.startswith(prefix):
                    continue
                rel = path[len(prefix):]
            else:
                rel = path
            if project_revision.SEMANTIC_SOURCES.includes(rel):
                out[rel] = item.hexsha
    except (ValueError, GitError, ODBError, OSError):
        return None
    tree_cache[tree.binsha] = out
    return dict(out)


def _prefill_blobs(
    repo_key: str,
    project_dir: str,
    commits: Iterable[str],
    repo_getter: Callable[[], Repo],
    local_blobs: dict[str, dict[str, str]],
) -> None:
    """Batch-load semantic-source blob maps via one persistent ``Repo`` odb."""
    missing: list[str] = []
    seen: set[str] = set()
    with _BLOBS_LOCK:
        for commit in commits:
            if not commit or commit in seen or not _FULL_SHA_RE.fullmatch(commit):
                continue
            seen.add(commit)
            key = (repo_key, commit, project_dir)
            cached = _BLOBS_CACHE.get(key)
            if cached is not None:
                _BLOBS_CACHE.move_to_end(key)
                local_blobs[commit] = cached
            else:
                missing.append(commit)
    if len(missing) < 2:
        return
    repo = repo_getter()
    tree_cache: dict[bytes, dict[str, str]] = {}
    loaded: dict[str, dict[str, str]] = {}
    for commit in missing:
        entries = _blobs_via_repo(repo, commit, project_dir, tree_cache)
        if entries is None:
            local_blobs[commit] = {}
        else:
            local_blobs[commit] = entries
            loaded[commit] = entries
    if not loaded:
        return
    with _BLOBS_LOCK:
        for commit, entries in loaded.items():
            key = (repo_key, commit, project_dir)
            _BLOBS_CACHE[key] = entries
            _BLOBS_CACHE.move_to_end(key)
        while len(_BLOBS_CACHE) > _BLOBS_CACHE_MAX:
            _BLOBS_CACHE.popitem(last=False)


def _cached_blobs_at(
    repo_root: Path,
    repo_key: str,
    commit: str,
    project_dir: str,
) -> dict[str, str]:
    cacheable = bool(_FULL_SHA_RE.fullmatch(commit))
    key = (repo_key, commit, project_dir)
    if cacheable:
        with _BLOBS_LOCK:
            cached = _BLOBS_CACHE.get(key)
            if cached is not None:
                _BLOBS_CACHE.move_to_end(key)
                return cached
    try:
        result = dict(
            semantic_index_service._source_entries_in_commit(repo_root, commit, project_dir)
        )
    except ValueError:
        return {}
    if cacheable:
        with _BLOBS_LOCK:
            _BLOBS_CACHE[key] = result
            _BLOBS_CACHE.move_to_end(key)
            while len(_BLOBS_CACHE) > _BLOBS_CACHE_MAX:
                _BLOBS_CACHE.popitem(last=False)
    return result


class AnchorValidationError(errors.Invalid):
    """A displayed revision the server will not store (HTTP 422)."""

    def __init__(self, detail: str, *, code: str = "unknown_revision"):
        super().__init__(detail, code=code)


@dataclass(frozen=True)
class ResolvedAnchor:
    state: str
    source: Optional[str]
    commit: Optional[str]
    source_revision_key: Optional[str]
    base_commit: Optional[str] = None
    compare_commit: Optional[str] = None
    selected_side: Optional[str] = None
    file_path: Optional[str] = None
    project_relative_path: Optional[str] = None
    not_promotable_reason: Optional[str] = None
    #: The displayed commit's design key (ADR amendment K2 §3.6), when a bundle serves it.
    design_key: Optional[str] = None


def _full_sha(value: Optional[str], field: str) -> Optional[str]:
    if value is None:
        return None
    normalized = value.strip().lower()
    if not normalized:
        return None
    if len(normalized) != 40 or any(ch not in "0123456789abcdef" for ch in normalized):
        raise AnchorValidationError(f"{field} must be a full 40-character SHA", code="invalid_commit")
    return normalized


def _identity(project: Any, commit: str) -> tuple[str, str]:
    """Resolve ``commit`` inside the project's repository only.

    ``project_revision_identity`` still talks to git; wrapping it here is
    what keeps every comments caller from falling through to HEAD.
    """
    try:
        key, resolved = project_source_snapshot.project_revision_identity(project, commit)
    except ValueError as exc:
        raise AnchorValidationError("unknown revision", code="unknown_revision") from exc
    if not resolved:
        raise AnchorValidationError("unknown revision", code="unknown_revision")
    resolved_sha = resolved.strip().lower()
    if resolved_sha != commit:
        # A 40-hex string that git treated as a prefix/alias is not the
        # displayed object. Never silently accept a different commit.
        raise AnchorValidationError("unknown revision", code="unknown_revision")
    return key, resolved_sha


def _design_key(project: Any, commit: Optional[str]) -> Optional[str]:
    """The commit's design key, or ``None`` while no bundle serves it (never builds one)."""
    if not commit:
        return None
    return design_keys.of_commit(str(project.id), commit)


def _design_keys(project: Any, commits: Iterable[str]) -> dict[str, Optional[str]]:
    """Batch :func:`_design_key` across distinct commits in one database query."""
    wanted = [commit for commit in dict.fromkeys(commits) if commit]
    if not wanted:
        return {}
    return design_keys.of_commits(str(project.id), wanted)


def _project_relative_path(project: Any) -> Optional[str]:
    project_path = Path(getattr(project, "path", "") or "")
    if not project_path:
        return None
    try:
        return project_revision.project_file_rel(project_revision.locate(project))
    except (ValueError, OSError):
        anchor = getattr(project, "project_file", None)
        return str(anchor).replace("\\", "/") if anchor else None


def _project_dir_in_repo(project: Any) -> tuple[Path, str]:
    location = project_revision.locate(project)
    repo_root = location.repo_root
    anchor_source = project_source_snapshot._anchor_source(project, require_file=True)
    if anchor_source is not None:
        project_rel = anchor_source.relative_to(repo_root).as_posix()
    else:
        project_rel = project_revision.project_file_rel(location)
    project_dir = PurePosixPath(project_rel).parent.as_posix()
    if project_dir == ".":
        project_dir = ""
    return repo_root, project_dir


def _source_file(project: Any, commit: Optional[str], context: str) -> Optional[str]:
    """The project's own PCB or SCH file at ``commit``, if it exists.

    Uses ``git ls-tree`` for one revision listing instead of checking out the
    whole commit tree. Absence is left blank; we do not pick a sibling or HEAD.
    """
    if not commit:
        return None
    try:
        repo_root, project_dir = _project_dir_in_repo(project)
        entries = semantic_index_service._source_entries_in_commit(
            repo_root, commit, project_dir
        )
        return _pick_source_file(project, [path for path, _ in entries], context)
    except (ValueError, OSError):
        return None


def _pick_source_file(project: Any, paths: list[str], context: str) -> Optional[str]:
    """The board, or the root sheet, among a revision's project-relative paths."""
    suffix = ".kicad_pcb" if context.upper() == "PCB" else ".kicad_sch"
    candidates = sorted(path for path in paths if path.endswith(suffix))
    if not candidates:
        return None
    anchor = path_config_service.anchor_for_project(project) or ""
    stem = PurePosixPath(anchor).stem if anchor else ""
    if stem:
        for path in candidates:
            if PurePosixPath(path).stem == stem:
                return path
    return candidates[0]


def _drawn_on(project: Any, binding: dict, context: str, paths: list[str]) -> Optional[str]:
    """The one file an area was drawn on: its schematic page, else the board or root sheet.

    A schematic page id is the sheet's project-relative path, followed by
    ``:<instance path>`` for a sheet placed more than once.
    """
    page = str((binding.get("location") or {}).get("page") or "")
    page = page.split(":", 1)[0].replace("\\", "/")
    if page and context.upper() != "PCB":
        return page
    return _pick_source_file(project, paths, context)


def resolve_canvas_anchor(
    project: Any,
    *,
    revision: Optional[dict],
    context: str,
    file_path: Optional[str] = None,
) -> ResolvedAnchor:
    """Shape the displayed canvas revision. Omitted revision → unpinned, not HEAD."""
    project_rel = _project_relative_path(project)
    if not revision:
        return ResolvedAnchor(
            state=ANCHOR_UNPINNED,
            source=None,
            commit=None,
            source_revision_key=None,
            file_path=file_path,
            project_relative_path=project_rel,
            not_promotable_reason=NOT_PROMOTABLE_UNPINNED,
        )

    worktree = bool(revision.get("worktree"))
    commit = _full_sha(revision.get("commit"), "revision.commit")
    key = (revision.get("sourceRevisionKey") or "").strip() or None

    if worktree and commit:
        raise AnchorValidationError(
            "revision cannot be both a commit and a worktree",
            code="invalid_commit",
        )
    if worktree:
        return ResolvedAnchor(
            state=ANCHOR_UNPINNED,
            source=SOURCE_CLIENT,
            commit=None,
            source_revision_key=key,
            file_path=file_path,
            project_relative_path=project_rel,
            not_promotable_reason=NOT_PROMOTABLE_UNPINNED,
        )
    if not commit:
        return ResolvedAnchor(
            state=ANCHOR_UNPINNED,
            source=None,
            commit=None,
            source_revision_key=key,
            file_path=file_path,
            project_relative_path=project_rel,
            not_promotable_reason=NOT_PROMOTABLE_UNPINNED,
        )

    source_key, resolved = _identity(project, commit)
    stored_file = file_path or _source_file(project, resolved, context)
    return ResolvedAnchor(
        state=ANCHOR_PINNED,
        source=SOURCE_CLIENT,
        commit=resolved,
        source_revision_key=key or source_key,
        file_path=stored_file,
        project_relative_path=project_rel,
        design_key=_design_key(project, resolved),
    )


def resolve_comparison_anchor(
    project: Any,
    *,
    base_commit: str,
    compare_commit: str,
    selected_side: Optional[str],
    file_path: Optional[str] = None,
    context: str = "PCB",
) -> ResolvedAnchor:
    """Keep the ordered pair the client displayed; never swap or fill from HEAD."""
    base = _full_sha(base_commit, "baseCommit")
    compare = _full_sha(compare_commit, "compareCommit")
    if not base or not compare:
        raise AnchorValidationError("comparison requires baseCommit and compareCommit", code="invalid_commit")
    side = (selected_side or "").strip().lower() or "compare"
    if side not in {"base", "compare"}:
        raise AnchorValidationError("selectedSide must be 'base' or 'compare'", code="invalid_commit")

    base_key, base_sha = _identity(project, base)
    compare_key, compare_sha = _identity(project, compare)
    displayed = compare_sha if side == "compare" else base_sha
    source_key = compare_key if side == "compare" else base_key
    stored_file = file_path or _source_file(project, displayed, context)
    return ResolvedAnchor(
        state=ANCHOR_PINNED,
        source=SOURCE_CLIENT,
        commit=displayed,
        source_revision_key=source_key,
        base_commit=base_sha,
        compare_commit=compare_sha,
        selected_side=side,
        file_path=stored_file,
        project_relative_path=_project_relative_path(project),
        design_key=_design_key(project, displayed),
    )


def resolve_manual_pin(project: Any, *, commit: str, context: str = "PCB") -> ResolvedAnchor:
    """Admin-chosen pin for a previously unpinned row. Still never uses HEAD."""
    sha = _full_sha(commit, "commit")
    if not sha:
        raise AnchorValidationError("commit must be a full 40-character SHA", code="invalid_commit")
    key, resolved = _identity(project, sha)
    return ResolvedAnchor(
        state=ANCHOR_PINNED,
        source=SOURCE_MANUAL,
        commit=resolved,
        source_revision_key=key,
        file_path=_source_file(project, resolved, context),
        project_relative_path=_project_relative_path(project),
        design_key=_design_key(project, resolved),
    )


def resolve_displayed_bindings(
    project: Any,
    comments: list[dict],
    displayed_commit: str,
    manual_bindings: dict[str, list[dict]],
    record_design_keys: Optional[Callable[[dict[str, str]], None]] = None,
) -> list[dict]:
    """Add ancestry selection to rail comments without hiding any thread.

    ``candidate`` is deliberately not ``resolved``: only the loaded viewer can
    prove that a source UUID and schematic instance still exist at this commit.

    A freehand area follows to a commit with the same design key. The
    comment's stored ``designKey`` wins; an anchor without one is looked up
    through the bundles once and handed to ``record_design_keys`` (comment id
    to key) to be stored, so it survives its bundle's retention (K2 §3.6).
    """
    sha = _full_sha(displayed_commit, "revision")
    if not sha:
        raise AnchorValidationError("revision is required", code="invalid_commit")
    _identity(project, sha)
    repo_root, project_dir = _project_dir_in_repo(project)
    repo_key = os.path.realpath(str(repo_root))
    repo_holder: list[Repo] = []

    def _get_repo() -> Repo:
        if not repo_holder:
            repo_holder.append(Repo(repo_root))
        return repo_holder[0]

    try:
        anchor_commits: set[str] = set()
        freehand_commits: set[str] = set()
        missing_stored_dk: set[str] = set()
        stored: dict[str, str] = {}
        for comment in comments:
            origin = comment.get("anchor") or {}
            origin_commit = origin.get("commit")
            origin_dk = origin.get("designKey")
            if origin_commit:
                anchor_commits.add(origin_commit)
                if origin_dk:
                    stored[origin_commit] = origin_dk
                else:
                    missing_stored_dk.add(origin_commit)
                if not comment.get("elementId"):
                    freehand_commits.add(origin_commit)
            for binding in manual_bindings.get(comment["id"], []):
                binding_commit = binding.get("commit")
                if binding_commit:
                    anchor_commits.add(binding_commit)
                    if not binding.get("elementId"):
                        freehand_commits.add(binding_commit)

        ancestry: dict[tuple[str, str], bool] = {}
        _prefill_ancestry(repo_root, repo_key, anchor_commits, sha, ancestry)

        def is_ancestor(older: str, newer: str) -> bool:
            key = (older, newer)
            if key not in ancestry:
                ancestry[key] = _cached_is_ancestor(repo_key, older, newer, _get_repo)
            return ancestry[key]

        ancestral_freehand = [commit for commit in freehand_commits if commit != sha and is_ancestor(commit, sha)]

        keys: dict[str, Optional[str]] = dict(stored)
        dk_need: set[str] = set(missing_stored_dk)
        if ancestral_freehand:
            dk_need.update(ancestral_freehand)
            dk_need.add(sha)
        uncached_dk = dk_need - keys.keys()
        if uncached_dk:
            keys.update(_design_keys(project, uncached_dk))

        def design_key(commit: str) -> Optional[str]:
            if commit not in keys:
                keys[commit] = stored.get(commit) or _design_key(project, commit)
            return keys[commit]

        def same_design(older: str, newer: str) -> bool:
            older_key = design_key(older)
            return older_key is not None and older_key == design_key(newer)

        blobs: dict[str, dict[str, str]] = {}
        sha_dk = keys.get(sha)
        blob_need = [
            commit for commit in ancestral_freehand
            if not ((commit_dk := keys.get(commit)) is not None and commit_dk == sha_dk)
        ]
        if blob_need:
            blob_need.append(sha)
            _prefill_blobs(repo_key, project_dir, blob_need, _get_repo, blobs)

        def blobs_at(commit: str) -> dict[str, str]:
            if commit not in blobs:
                blobs[commit] = _cached_blobs_at(repo_root, repo_key, commit, project_dir)
            return blobs[commit]

        def drawn_on_present_for(context: str) -> Callable[[dict, str], bool]:
            def drawn_on_present(binding: dict, newer: str) -> bool:
                older = blobs_at(binding["commit"])
                path = _drawn_on(project, binding, context, list(older))
                return path is not None and path in older and path in blobs_at(newer)
            return drawn_on_present

        result: list[dict] = []
        for comment in comments:
            resolved = dict(comment)
            origin = comment.get("anchor") or {}
            original_commit = origin.get("commit")
            bindings = list(manual_bindings.get(comment["id"], []))
            if original_commit:
                bindings.insert(0, {
                    "sequence": 0, "commit": original_commit,
                    "elementId": comment.get("elementId"), "filePath": comment.get("filePath"),
                    "location": comment["location"],
                    "relativePoint": (comment.get("metadata") or {}).get("anchorRelativePoint"),
                })
            if not bindings:
                resolved["anchorResolution"] = {"state": "unresolved", "reason": "unpinned"}
            else:
                resolved["anchorResolution"] = comment_anchor_bindings.select_binding(
                    bindings, sha, is_ancestor, same_design, drawn_on_present_for(str(comment.get("context") or "")),
                )
            result.append(resolved)
        found = {
            comment["id"]: key
            for comment in comments
            if (origin := comment.get("anchor") or {}).get("commit") and not origin.get("designKey")
            and (key := design_key(origin["commit"]))
        }
        if found and record_design_keys is not None:
            record_design_keys(found)
        return result
    finally:
        if repo_holder:
            repo_holder[0].close()
