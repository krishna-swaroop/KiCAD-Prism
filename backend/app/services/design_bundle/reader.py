"""How a consumer reads bundle members (bundle-format.md §3.3, §8, §9).

A consumer names the revision and the members it needs. :func:`open_revision`
keys the revision, opens the archive that serves it (its own, else the one an
alias row points to, ADR amendment K2 §3.6) and answers readiness per member; ``read_json`` and ``extract`` return
verified bytes or files. Nothing here builds a bundle: ``queue=True`` asks for
one when the archive is missing or pending, deduplicated on the bundle key.
"""

from __future__ import annotations

import json
import logging
import threading
from collections import OrderedDict
from dataclasses import dataclass
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any, Iterable, Mapping

from app.services import kicad_libraries, model_files
from app.services.design_bundle import cli, jobs, reuse, rows, stage_models, store
from app.services.design_bundle.archive import Archive
from app.services.design_bundle.manifest import Readiness, readiness

logger = logging.getLogger(__name__)

_ACTIVE = ("queued", "running", "retry_wait", "cancel_requested")


@dataclass
class OpenedRevision:
    """A revision as a consumer reads it.

    ``revision_key`` is the key asked for, which is what a consumer reports.
    ``bundle_key`` names the archive that serves it, built for
    ``archive_revision_key``: another revision's when ``aliased``.
    """

    project_id: str
    commit: str | None
    revision_key: str | None
    generator_digest: str
    bundle_key: str | None
    archive: Archive | None
    job_active: bool
    absent: bool = False
    archive_revision_key: str | None = None
    aliased: bool = False
    #: The error of a build that ended failed and is not being retried; ``None`` otherwise.
    failure: str | None = None
    #: The error of the last models refresh over this served bundle when it failed; ``None`` otherwise.
    #: The archive still serves its earlier parts, so this is not a ``failure``.
    refresh_failure: str | None = None
    #: A no-commit request served HEAD while the checkout held uncommitted
    #: changes in the files the bundle reads (``consumer.BundleRead``).
    working_tree_dirty: bool = False
    #: Active or last job id for this bundle (avoids a duplicate ws_design_bundles query in callers).
    job_id: str | None = None

    def readiness(self, paths: Iterable[str]) -> dict[str, Readiness]:
        manifest = self.archive.manifest if self.archive is not None else None
        return {path: readiness(manifest, path, job_active=self.job_active) for path in paths}

    def _need(self) -> Archive:
        if self.archive is None:
            raise LookupError("the bundle is not stored yet")
        if self.bundle_key:
            rows.touch_bundle(self.project_id, self.bundle_key)
        if self.aliased and self.revision_key:
            rows.touch_alias(self.project_id, self.revision_key, self.generator_digest)
        return self.archive

    def archive_file(self) -> Path:
        """The stored archive itself, for a program that reads the bundle format; this counts as a read."""

        return self._need().path

    def read(self, path: str) -> bytes:
        """A member's bytes, checked for size, SHA-256 and schema (§9 steps 6-7)."""

        return self._need().read(path)

    def read_json(self, path: str) -> Any:
        return json.loads(self.read(path).decode("utf-8"))

    def extract(self, paths: Iterable[str]) -> Path:
        """Members as files in the archive's verified version directory (§8)."""

        archive = self._need()
        stored_as = self.archive_revision_key or self.revision_key
        assert stored_as is not None
        return store.extract(archive, self.project_id, stored_as, self.generator_digest, paths)


def _working_tree_dirty(row: Mapping[str, Any], key: Any) -> bool:
    """Whether the checkout's read set differs from HEAD's (uncommitted changes).

    Only names: ``git status`` lists what ``git add -A`` would touch, and a name
    is compared against the HEAD key's selected entries or the §5.2 name rules.
    A bundle is never built from a dirty tree; the caller serves HEAD and says so.
    """

    if key.absent or key.key is None or key.config is None:
        return False
    from app.services import project_revision
    from app.services.design_bundle import revision_key as rk

    repo = project_revision.locate(row).repo_root
    selected = {entry["path"].encode("utf-8") for entry in key.key.entries}
    excluded = [str(directory).encode("utf-8") for directory in key.config.get("excluded_dirs") or ()]
    for path in rk.worktree_changes(repo):
        if path in selected:
            return True
        if any(path == directory or path.startswith(directory + b"/") for directory in excluded):
            continue
        if rk.category_of(path.rsplit(b"/", 1)[-1], "regular") is not None:
            return True
    return False


def open_revision(project_id: str, commit: str | None = None, *, queue: bool = False, requested_by: str = "") -> OpenedRevision:
    """The stored bundle at the requested commit or the project default, as far as it got."""

    from app.services.workspace_service import workspace

    row = workspace.get_project_by_id(project_id)
    if not row:
        raise LookupError(f"Project '{project_id}' not found")
    key = jobs.project_key(row, commit)
    dirty = False
    if commit is None and not row.get("import_branch"):
        try:
            dirty = _working_tree_dirty(row, key)
        except Exception:  # noqa: BLE001 - a status read must not lose the bundle
            logger.warning("design bundle: could not read %s's working tree", project_id, exc_info=True)
    generator = cli.generator()
    if key.absent:
        return OpenedRevision(project_id, key.commit, None, generator.digest, None, None, False, absent=True)
    revision_key = key.key.revision_key  # type: ignore[union-attr]
    bundle_key, stored_as, aliased, archive = _stored(project_id, revision_key, generator)
    bundle = rows.get_bundle(project_id, bundle_key)
    bundle_job_id = str(bundle["job_id"]) if bundle and bundle.get("job_id") else None
    complete = archive is not None and all(
        archive.manifest["stages"][stage]["status"] != "pending" for stage in ("parse", "board", "models")
    )
    job_outline = None
    if bundle_job_id:
        if complete:
            job_outline = rows.job_outline(bundle_job_id)
            active = bool(job_outline and job_outline.get("status") in _ACTIVE)
        else:
            active = rows.job_status(bundle_job_id) in _ACTIVE
    else:
        active = False
    if queue and not active and not complete:
        # An aliased archive's later stages are its own revision's job.
        build_commit = (bundle or {}).get("commit_sha") if aliased else key.commit
        started_job = jobs.start_design_bundle_job(project_id, commit=build_commit or key.commit, requested_by=requested_by)
        active = bool(started_job)
        if started_job:
            bundle_job_id = str(started_job)
    failure = None
    if not active and not complete and bundle and bundle["state"] == "failed":
        failure = str(bundle.get("error") or "the design bundle build failed")
    refresh_failure = _refresh_failure_from_outline(job_outline) if complete and not active else None
    return OpenedRevision(
        project_id, key.commit, revision_key, generator.digest, bundle_key, archive, active,
        archive_revision_key=stored_as, aliased=aliased, failure=failure, working_tree_dirty=dirty,
        refresh_failure=refresh_failure, job_id=bundle_job_id if active else None,
    )


def _refresh_failure_from_outline(job: Mapping[str, Any] | None) -> str | None:
    if not job or job["status"] != "failed" or not (job.get("payload") or {}).get("refresh_models"):
        return None
    return str(job.get("error_message") or "the parts could not be exported")


def _refresh_failure(bundle: Mapping[str, Any] | None) -> str | None:
    """The error of the bundle's job when it was a models refresh that failed.

    A refresh over a served bundle leaves its row ``complete`` (the archive keeps
    serving), so the job is the only record that the parts were not updated.
    """

    job = rows.job_outline(str((bundle or {}).get("job_id") or ""))
    return _refresh_failure_from_outline(job)


_unaffected: dict[tuple[str, str], None] = {}
_UNAFFECTED_LIMIT = 2048


_references: OrderedDict[str, model_files.References] = OrderedDict()
_REFERENCES_KEPT = 256
_references_lock = threading.Lock()
#: A status read's looks at the model files: bounded in time, and shared between polls.
_looks = model_files.Paced()


def _model_references(archive: Archive) -> model_files.References:
    """The archive's model paths, parsed out of its placements once."""

    with _references_lock:
        found = _references.get(archive.manifest_sha256)
        if found is not None:
            _references.move_to_end(archive.manifest_sha256)
            return found
    found = stage_models.model_references(archive)
    with _references_lock:
        _references[archive.manifest_sha256] = found
        while len(_references) > _REFERENCES_KEPT:
            _references.popitem(last=False)
    return found


@dataclass(frozen=True)
class _Files:
    """The model files as they are now, and whether they differ from what the parts were exported with."""

    digests: Mapping[str, str]
    changed: bool


def _files_now(
    opened: OpenedRevision, recorded: Mapping[str, Any], taken: kicad_libraries.Snapshot, *, wait: bool
) -> _Files | None:
    """The files behind the board's variables whose folders can change in place; ``None`` when not known now.

    A board whose variables all point at git libraries costs nothing here.
    ``wait`` looks directly, for a caller with time (the backfill); otherwise a
    slow mount is given one second and "not known" leaves the parts as they are.
    """

    archive = opened.archive
    stored_as = opened.archive_revision_key or opened.revision_key
    folders = {name: str(folder) for name in recorded["variables"] if (folder := taken.live_folder(name)) is not None}
    if archive is None or stored_as is None or not folders:
        return _Files({}, False)

    def work() -> _Files | None:
        try:
            found = model_files.look(_model_references(archive), taken, strict=True)
        except model_files.Unreadable as error:
            logger.info("design bundle %s: could not look at its model files: %s", opened.bundle_key, error)
            return None
        before = recorded.get("files")
        if isinstance(before, dict):
            return _Files(found.digests, dict(found.digests) != before)
        # Exported before files were recorded. Judged by what the record does say, so an upgrade
        # refreshes only the boards whose parts can be seen to be old.
        exported = store.models_recorded_at(opened.project_id, stored_as, opened.generator_digest)
        changed = exported is not None and found.newest > exported
        if not changed:
            live = {name: count for name, count in stage_models.missing_models(archive, taken).items() if name in folders}
            changed = live != {name: int(n) for name, n in (recorded.get("missing") or {}).items() if name in folders}
        return _Files(found.digests, changed)

    # The record is in the key, so an answer from before a refresh is not held against the refresh's record.
    key = (opened.project_id, archive.manifest_sha256, model_files.tag(recorded), tuple(sorted(folders.items())))
    if not wait:
        return _looks.get(key, work)
    answer = work()
    _looks.put(key, answer)
    return answer


def model_digests(opened: OpenedRevision) -> dict[str, str]:
    """The files behind the board's variables whose folders can change in place, for the key of a picture of it.

    Takes at most the second a status read does. When the files are not known
    now, they are the ones the parts were exported with, so a mount that is
    away keeps the pictures already drawn. Empty when no bundle is stored yet.
    """

    archive = opened.archive
    if archive is None:
        return {}
    taken = kicad_libraries.current()
    found = _model_references(archive)
    named = {name for names in found.paths.values() for name in names}
    folders = {name: str(folder) for name in named if (folder := taken.live_folder(name)) is not None}
    if not folders:
        return {}

    def work() -> dict[str, str] | None:
        try:
            return dict(model_files.look(found, taken, strict=True).digests)
        except model_files.Unreadable as error:
            logger.info("design bundle %s: could not look at its model files: %s", opened.bundle_key, error)
            return None

    now = _looks.get(("digests", archive.manifest_sha256, tuple(sorted(folders.items()))), work)
    if now is not None:
        return now
    stored_as = opened.archive_revision_key or opened.revision_key
    recorded = store.read_models_record(opened.project_id, stored_as, opened.generator_digest) if stored_as else None
    return dict((recorded or {}).get("files") or {})


def watches_files(opened: OpenedRevision, taken: kicad_libraries.Snapshot) -> bool:
    """Whether the bundle's parts can go out of date without any binding changing."""

    stored_as = opened.archive_revision_key or opened.revision_key
    recorded = store.read_models_record(opened.project_id, stored_as, opened.generator_digest) if stored_as else None
    return recorded is not None and any(taken.may_change(name) for name in recorded["variables"])


def adopt_files(opened: OpenedRevision, taken: kicad_libraries.Snapshot) -> None:
    """Add the files as they are to a record from before files were recorded, when nothing says they changed.

    The backfill does this on the worker, which is the side that exports, so later
    changes are compared exactly and no board is rebuilt only to learn its files.
    """

    stored_as = opened.archive_revision_key or opened.revision_key
    if stored_as is None or opened.job_active:
        return
    recorded = store.read_models_record(opened.project_id, stored_as, opened.generator_digest)
    if recorded is None or "files" in recorded or taken.fingerprints(recorded["variables"]) != recorded["variables"]:
        return
    now = _files_now(opened, recorded, taken, wait=False)  # what ``models_outdated`` just saw
    if now is not None and not now.changed:
        store.write_models_record(
            opened.project_id, stored_as, opened.generator_digest, {**recorded, "files": dict(now.digests)}
        )


def models_outdated(
    opened: OpenedRevision, *, snapshot: kicad_libraries.Snapshot | None = None, wait: bool = False
) -> bool:
    """Whether the stored component GLB was exported with other libraries than are bound now.

    A board's models resolve through KiCad path variables bound to libraries
    fetched at runtime, and a bundle is otherwise never rebuilt. A bundle
    records, for the variables its board uses, what each pointed at when its
    models were exported (``store.write_models_record``); it is outdated when
    any of those differs now, or when the model files behind one whose folder
    can change in place do (``_files_now``, which ``wait`` lets take its time).
    Only the variables the board uses count, so a
    library its board does not use changes nothing. A bundle with no record
    predates this: it is outdated only if a variable its placements name is
    bound now, which is read from the archive once per set of bindings. A
    bundle still being built is not outdated.
    """

    archive = opened.archive
    if archive is None or opened.job_active or not manifest_models_built(archive):
        return False
    stored_as = opened.archive_revision_key or opened.revision_key
    if stored_as is None:
        return False
    taken = snapshot or kicad_libraries.current()
    recorded = store.read_models_record(opened.project_id, stored_as, opened.generator_digest)
    if recorded is not None:
        wanted = taken.fingerprints(recorded["variables"])
        if wanted != recorded["variables"]:
            return not _refresh_futile(opened, wanted, recorded["variables"])
        files = _files_now(opened, recorded, taken, wait=wait)
        if files is None or not files.changed:
            return False
        return not _refresh_futile(opened, wanted, recorded["variables"], files=files.digests)
    if not taken.bindings:
        return False
    memo = (archive.manifest_sha256, "|".join(sorted(f"{n}={b.fingerprint}" for n, b in taken.bindings.items())))
    if memo in _unaffected:
        return False
    named = stage_models.referenced_variables(archive).variables
    if any(name in taken.bindings for name in named):
        return True
    if len(_unaffected) >= _UNAFFECTED_LIMIT:
        _unaffected.clear()
    _unaffected[memo] = None
    return False


_futile_warned: set[tuple[str, str]] = set()
#: How long a futile refresh holds: past it one more is tried, so a mount fixed on the worker is picked up.
FUTILE_FOR = timedelta(hours=1)
#: Changed files refresh a bundle at most this often: a copy in progress, or a mount whose times never
#: settle, would otherwise queue an export on every read.
FILES_REFRESH_EVERY = timedelta(minutes=10)


def _refresh_futile(
    opened: OpenedRevision,
    wanted: Mapping[str, str | None],
    recorded: Mapping[str, Any],
    *,
    files: Mapping[str, str] | None = None,
) -> bool:
    """Whether the bundle's last job was a refresh that completed for exactly these bindings and still recorded others.

    The worker records what it bound; this process compares what it binds. When
    they disagree for good (a path library's mount root mounted into one
    container only), another refresh would record the same and every status read
    would queue one. It is futile until the bindings change again, or for
    ``FUTILE_FOR`` after it ended: the worker's side may be what gets fixed.
    ``files`` is given when only the model files differ; other files than the
    last refresh was queued for wait ``FILES_REFRESH_EVERY``.
    """

    bundle = rows.get_bundle(opened.project_id, opened.bundle_key) if opened.bundle_key else None
    job = rows.job_outline(str((bundle or {}).get("job_id") or ""))
    payload = (job or {}).get("payload") or {}
    if not job or job["status"] != "completed" or not payload.get("refresh_models"):
        return False
    if payload.get("models_wanted") != dict(wanted):
        return False
    ended = job.get("ended_at")
    if ended is None:
        return False
    since = datetime.now(timezone.utc) - ended
    if files is not None and payload.get("files_wanted") != dict(files):
        return since < FILES_REFRESH_EVERY
    if since >= FUTILE_FOR:
        return False
    key = (opened.project_id, str(opened.bundle_key))
    if key not in _futile_warned:
        if len(_futile_warned) >= _UNAFFECTED_LIMIT:
            _futile_warned.clear()
        _futile_warned.add(key)
        differs = sorted(files) if files is not None else sorted(
            name for name in wanted if wanted[name] != recorded.get(name)
        )
        logger.warning(
            "design bundle %s: the worker sees %s differently from this process after a refresh; "
            "is every library mounted in both containers, from the same folder?", opened.bundle_key, ", ".join(differs),
        )
    return True


def manifest_models_built(archive: Archive) -> bool:
    from app.services.design_bundle.manifest import models_built

    return models_built(archive.manifest)


def refresh_models(
    opened: OpenedRevision, *, requested_by: str = "", priority: int | None = None, head: bool = False
) -> str | None:
    """Queue the models stage again over a stored bundle; returns the job id, ``None`` if none was queued.

    An aliased revision's archive is its target's, so the target's commit is
    the one refreshed (once, for every revision aliased to it).
    """

    if opened.bundle_key is None:
        return None
    bundle = rows.get_bundle(opened.project_id, opened.bundle_key)
    commit = (bundle or {}).get("commit_sha") if opened.aliased else opened.commit
    stored_as = opened.archive_revision_key or opened.revision_key
    recorded = store.read_models_record(opened.project_id, stored_as, opened.generator_digest) if stored_as else None
    # What this process binds for the board's variables: a refresh that completes and still records
    # otherwise is not queued again for the same bindings (``_refresh_futile``).
    taken = kicad_libraries.current()
    wanted = taken.fingerprints(recorded["variables"]) if recorded is not None else {}
    # The look ``models_outdated`` just took, from its short cache.
    files = _files_now(opened, recorded, taken, wait=False) if recorded is not None else None
    try:
        return jobs.start_design_bundle_job(
            opened.project_id,
            commit=commit or opened.commit,
            requested_by=requested_by,
            priority=priority,
            head=head,
            refresh_models=True,
            models_wanted=wanted,
            files_wanted=files.digests if files is not None else None,
            models_before=model_files.tag(recorded),
        )
    except cli.CliUnavailable:
        return None


def _stored(project_id: str, revision_key: str, generator: Any) -> tuple[str, str, bool, Archive | None]:
    """The bundle key, the revision key it is stored under, whether that is an alias, and the archive."""

    resolved = reuse.resolve(project_id, revision_key, generator)
    bundle_key = resolved.bundle_key if resolved else generator.bundle_key(revision_key)
    stored_as = resolved.archive_revision_key if resolved else revision_key
    archive = store.open_bundle(project_id, stored_as, generator.digest, bundle_key)
    return bundle_key, stored_as, bool(resolved and resolved.aliased), archive


def open_revision_key(project_id: str, revision_key: str, generator_digest: str) -> OpenedRevision | None:
    """The stored bundle that serves ``revision_key`` for ``generator_digest``, by key, not commit.

    For URLs that name a revision (a viewer's asset, cached forever): ``None``
    when nothing is stored for it, or the generator is not the running one.
    Nothing is queued.
    """

    generator = cli.generator()
    if generator_digest != generator.digest:
        return None
    bundle_key, stored_as, aliased, archive = _stored(project_id, revision_key, generator)
    if archive is None:
        return None
    return OpenedRevision(
        project_id, None, revision_key, generator.digest, bundle_key, archive, False,
        archive_revision_key=stored_as, aliased=aliased,
    )


def member_states(opened: OpenedRevision, paths: Iterable[str]) -> Mapping[str, str]:
    return {path: answer.state for path, answer in opened.readiness(paths).items()}
