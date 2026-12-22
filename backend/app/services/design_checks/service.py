"""Standalone ERC and DRC of a revision: the ``design_checks`` job and its cache.

Release Studio already runs ``kicad-cli sch erc`` and ``kicad-cli pcb drc``
(with ``--schematic-parity``) as evidence of a release. A reviewer wants the same
answer before a release, without a Gerber, drill and dossier build behind it. This
module runs those two commands alone, on the revision's design bundle, and keeps the
canonical reports (``canonicalize_drc_erc_json``, so they compare with a release's)
in the derived-asset store.

A check is identified by the hash of ``(project, commit, KiCad release, design-rules
hash)``; the record under that id holds the canonical report of each kind that has
run. Asking again answers from the record. When the revision has no record yet but
a succeeded release build of the same commit and KiCad release holds
``evidence/erc.json`` / ``evidence/drc.json``, those are the record.

The job reads only the bundle (``sources/`` and the refilled board), as every
revision read does, and runs one ``kicad-cli`` at a time.
"""

from __future__ import annotations

import hashlib
import json
import logging
import os
import shutil
import time
from dataclasses import dataclass
from pathlib import Path
from typing import Any, Mapping, Sequence

from app.core.errors import Invalid, NotFound
from app.release_studio import steps
from app.release_studio.canonical import canonicalize_drc_erc_json
from app.services import derived_assets, kicad_tools
from app.services.design_bundle import consumer
from app.services.design_bundle.errors import DesignDataFailed, DesignDataPending
from app.services.design_checks import evidence, report
from app.services.design_query import revision as design_revision
from app.services.job_kinds import JobKind, JobSubject, memory_units, repository_lock
from app.services.job_runtime import JobContext, JobResult, JobWaiting, PermanentJobError, RetryableJobError
from app.services.workspace_service import workspace

logger = logging.getLogger(__name__)

KIND = "design_checks"
PROJECT_MEMBER = "projections/project.json"
ACTIVE_STATUSES = frozenset({"queued", "running", "retry_wait", "cancel_requested"})
NO_RULES = "none"
UNAVAILABLE = "unavailable"


class ChecksRequestError(Invalid, ValueError):
    """A request the caller must fix; its message is written for them."""

    code = "invalid-checks"


class ChecksNotRun(NotFound):
    """No check of this revision has run, and no release holds its evidence."""

    code = "checks-not-run"


def _jobs() -> Any:
    """The job service, looked up at call time so tests can install their own."""

    from app.services.job_service import jobs

    return jobs


# --------------------------------------------------------------- identity


@dataclass(frozen=True)
class Sources:
    """What a revision's bundle says there is to check, and the hash of its custom rules."""

    board: str | None
    schematic: str | None
    dru_hash: str

    def available(self) -> tuple[str, ...]:
        return tuple(kind for kind, source in (("erc", self.schematic), ("drc", self.board)) if source)


def kicad_release() -> str:
    """The ``X.Y.Z`` release of the KiCad that would run, or ``unavailable``."""

    tool = kicad_tools.kicad_cli()
    return evidence.release_of(tool.version() if tool.available() else "") or UNAVAILABLE


def _dru_hash(manifest: Mapping[str, Any]) -> str:
    """One digest of every custom-rules file the bundle holds (``.kicad_dru``), from the manifest."""

    lines = sorted(
        f"{member.get('path')}:{member.get('sha256')}"
        for member in manifest.get("members") or ()
        if str(member.get("path") or "").lower().endswith(".kicad_dru")
    )
    return hashlib.sha256("\n".join(lines).encode("utf-8")).hexdigest() if lines else NO_RULES


def _sources(manifest: Mapping[str, Any]) -> Sources:
    config = manifest.get("config") or {}
    present = {str(member.get("path") or "") for member in manifest.get("members") or ()}

    def named(key: str) -> str | None:
        value = str(config.get(key) or "")
        return value if value and f"sources/{value}" in present else None

    return Sources(named("board"), named("root_schematic"), _dru_hash(manifest))


def checks_id(project_id: str, commit: str, kicad_version: str, dru_hash: str) -> str:
    """The stable id of one project's revision checked by one KiCad with one set of custom rules."""

    identity = {"project": project_id, "commit": commit, "kicad": kicad_version, "dru": dru_hash}
    return hashlib.sha256(json.dumps(identity, sort_keys=True, separators=(",", ":")).encode("utf-8")).hexdigest()


def normalize_kinds(kinds: Sequence[str] | None, sources: Sources) -> list[str]:
    """The kinds to run, in run order; every kind the revision has a source for when none is named."""

    if not kinds:
        chosen = list(sources.available())
        if not chosen:
            raise ChecksRequestError("the revision has no board or schematic to check")
        return chosen
    wanted = {str(kind).strip().lower() for kind in kinds}
    unknown = wanted - set(report.RUN_KINDS)
    if unknown:
        raise ChecksRequestError(f"unknown check kind: {sorted(unknown)[0]!r} (erc or drc)")
    absent = [kind for kind in report.RUN_KINDS if kind in wanted and kind not in sources.available()]
    if absent:
        what = "a schematic" if absent[0] == "erc" else "a board"
        raise ChecksRequestError(f"the revision has no {what} to run {absent[0].upper()} on")
    return [kind for kind in report.RUN_KINDS if kind in wanted]


def _resolve(project: Any, revision: str | None, requested_by: str) -> tuple[str, Sources]:
    """The commit and what the bundle can check; a bundle still building raises ``DesignDataPending``."""

    commit = design_revision.resolve(project, revision)
    read = consumer.bundle_read("DESIGN_CHECKS", str(project.id), commit, [PROJECT_MEMBER], requested_by=requested_by)
    archive = read.opened.archive
    return commit, _sources(archive.manifest if archive is not None else {})


def _anchor(row: Mapping[str, Any]) -> str | None:
    return str(row.get("project_file_rel") or "") or None


def _path(project: Any) -> str:
    return str(getattr(project, "path", "") or "")


# ------------------------------------------------------------------- start


def _record(identity: str, project_id: str, commit: str, release: str, dru: str) -> dict[str, Any]:
    now = time.time()
    return {
        "checksId": identity,
        "projectId": project_id,
        "commit": commit,
        "kicadVersion": release,
        "druHash": dru,
        "status": "queued",
        "reports": {},
        "sources": {},
        #: Kind -> id of the job that is running it.
        "pending": {},
        #: How the last job that produced no report ended: ``failed``, ``cancelled`` or ``None``.
        "outcome": None,
        "buildId": None,
        "jobId": None,
        "error": None,
        "createdAt": now,
        "updatedAt": now,
    }


def _write(project_path: str, record: dict[str, Any], anchor: str | None) -> None:
    record["updatedAt"] = time.time()
    derived_assets.write_checks_record(project_path, record["checksId"], record, anchor=anchor)


def _refresh(project_path: str, record: dict[str, Any], anchor: str | None) -> dict[str, Any]:
    """Bring ``status`` up to the queue's: the job rows say what is still running.

    A job writes its reports before the queue marks it completed, so call this
    under ``checks_lock`` on a record read under the same lock.
    """

    pending = dict(record.get("pending") or {})
    if not pending:
        return record
    live: tuple[str, str] | None = None
    ended = False
    for kind, job_id in list(pending.items()):
        job = _jobs().get(job_id) or {}
        status = str(job.get("status") or "")
        if status in ACTIVE_STATUSES:
            live = live or (status, job_id)
            continue
        pending.pop(kind)
        ended = True
        if kind not in record["reports"]:
            record["outcome"] = "cancelled" if status == "cancelled" else "failed"
            record["error"] = str(job.get("error_code") or status or "job-missing")
    record["pending"] = pending
    if live:
        record["status"], record["jobId"] = live
    else:
        record["status"] = record.get("outcome") or "completed"
    if ended:
        _write(project_path, record, anchor)
    return record


def _start_body(record: Mapping[str, Any], *, cached: bool, status: str | None = None) -> dict[str, Any]:
    return {
        "checksId": record["checksId"],
        "jobId": record.get("jobId"),
        "status": status or record["status"],
        "commit": record["commit"],
        "kinds": sorted(record.get("reports") or (), key=report.RUN_KINDS.index),
        "sources": dict(record.get("sources") or {}),
        "cached": cached,
    }


def start_checks(
    project: Any, revision: str | None, kinds: Sequence[str] | None = None, *, requested_by: str = ""
) -> dict[str, Any]:
    """Start the checks of a revision, or answer from the stored ones.

    ``status`` is ``completed`` when every requested kind has a report (``cached``
    says it needed no run), or ``queued``/``running`` with the job to poll.
    """

    project_id = str(project.id)
    row = workspace.get_project_by_id(project_id) or {}
    anchor = _anchor(row)
    commit, sources = _resolve(project, revision, requested_by)
    wanted = normalize_kinds(kinds, sources)
    release = kicad_release()
    identity = checks_id(project_id, commit, release, sources.dru_hash)
    path = _path(project)
    with derived_assets.checks_lock(path, anchor=anchor):
        record = derived_assets.find_checks(path, identity, anchor=anchor) or _record(
            identity, project_id, commit, release, sources.dru_hash
        )
        record = _refresh(path, record, anchor)
        missing = [kind for kind in wanted if kind not in record["reports"]]
        if not missing:
            return _start_body(record, cached=True, status="completed")
        # A kind a live job already covers is not queued twice; the others get a job of their own.
        uncovered = [kind for kind in missing if kind not in record["pending"]]
        if not uncovered:
            record["jobId"] = record["pending"][missing[0]]
            job = _jobs().get(record["jobId"]) or {}
            return _start_body(record, cached=False, status=str(job.get("status") or record["status"]))

        record.update(outcome=None, error=None)
        reused = evidence.release_reports(project_id, commit, uncovered, release)
        if reused is not None:
            reports, build_id = reused
            record["reports"].update(reports)
            record["sources"].update({kind: "release" for kind in reports})
            record["buildId"] = build_id
            if all(kind in record["reports"] for kind in wanted):
                record["status"] = "running" if record["pending"] else "completed"
                _write(path, record, anchor)
                return _start_body(record, cached=True, status="completed")
            uncovered = []

        if uncovered:
            queued = DESIGN_CHECKS.enqueue(
                {
                    "project_id": project_id,
                    "project_file_rel": str(row.get("project_file_rel") or ""),
                    "commit": commit,
                    "checks_id": identity,
                    "kinds": uncovered,
                    "kicad_version": release,
                    "dru_hash": sources.dru_hash,
                    "requested_by": requested_by,
                },
                subject=JobSubject.of_project(row, project_id),
                artifact_key=f"{identity}:{'+'.join(uncovered)}",
                requested_by=requested_by,
            )
            record["pending"].update({kind: str(queued["job_id"]) for kind in uncovered})
        record["jobId"] = record["pending"][next(kind for kind in missing if kind not in record["reports"])]
        record["status"] = "queued"
        _write(path, record, anchor)
        return _start_body(record, cached=False)


# -------------------------------------------------------------------- read


def read_checks(project: Any, revision: str | None, *, requested_by: str = "") -> dict[str, Any]:
    """The stored checks of a revision as flat violations and their summary.

    Raises :class:`ChecksNotRun` when nothing has run and no release has the evidence.
    """

    project_id = str(project.id)
    row = workspace.get_project_by_id(project_id) or {}
    anchor = _anchor(row)
    commit, sources = _resolve(project, revision, requested_by)
    release = kicad_release()
    identity = checks_id(project_id, commit, release, sources.dru_hash)
    path = _path(project)
    with derived_assets.checks_lock(path, anchor=anchor):
        record = derived_assets.find_checks(path, identity, anchor=anchor)
        if record is None:
            available = list(sources.available())
            reused = evidence.release_reports(project_id, commit, available, release) if available else None
            if reused is None:
                raise ChecksNotRun("No design checks have run for this revision; start them first")
            record = _record(identity, project_id, commit, release, sources.dru_hash)
            record["reports"] = dict(reused[0])
            record["sources"] = {kind: "release" for kind in reused[0]}
            record.update(status="completed", buildId=reused[1])
            _write(path, record, anchor)
        record = _refresh(path, record, anchor)
    violations: list[dict[str, Any]] = []
    for kind in report.RUN_KINDS:
        if kind in record["reports"]:
            violations.extend(report.flatten(kind, record["reports"][kind]))
    return {
        "checksId": record["checksId"],
        "status": record["status"],
        "commit": record["commit"],
        "kicadVersion": record["kicadVersion"],
        "druHash": record["druHash"],
        "kinds": [kind for kind in report.RUN_KINDS if kind in record["reports"]],
        "sources": dict(record.get("sources") or {}),
        "jobId": record.get("jobId"),
        "buildId": record.get("buildId"),
        "error": record.get("error"),
        "violations": violations,
        "summary": report.summarize(violations),
    }


# --------------------------------------------------------------------- job


def _link_or_copy(source: str, destination: str) -> None:
    try:
        os.link(source, destination)
    except OSError:
        shutil.copy2(source, destination)


def _board_member(manifest: Mapping[str, Any], board: str) -> str:
    """The board the checks read: the refilled copy, or the saved board when the bundle kept its fills."""

    provenance = str(((manifest.get("stages") or {}).get("board") or {}).get("fill_provenance") or "")
    return f"sources/{board}" if provenance == "saved" else f"refilled/{Path(board).name}"


def _run_kind(
    tool: kicad_tools.KicadTool, kind: str, project_dir: Path, sources: Sources, out: Path
) -> dict[str, Any]:
    """One ``kicad-cli`` check on the materialized project; returns the canonical report."""

    board = project_dir / sources.board if sources.board else None
    schematic = project_dir / sources.schematic if sources.schematic else None
    argv = steps.check_argv(
        kind,
        out=out,
        board=board,
        schematic=schematic,
        # The schematics sit beside the board in the materialized project, as in a release.
        parity=kind == "drc" and schematic is not None,
    )
    try:
        result = tool.run(argv, cwd=project_dir, timeout=steps.DEFAULT_CLI_TIMEOUT_SECONDS)
    except kicad_tools.ToolError as error:
        raise PermanentJobError(f"kicad-cli {kind} could not run: {error}", code=f"{kind}-failed") from error
    # kicad-cli exits non-zero precisely when it wrote a report of violations (as a release treats it).
    if not out.is_file():
        raise PermanentJobError(
            f"kicad-cli {kind} wrote no report (exit {result.returncode}): {result.detail()[:400]}", code=f"{kind}-failed"
        )
    try:
        return json.loads(canonicalize_drc_erc_json(out.read_bytes()).decode("utf-8"))
    except ValueError as error:
        raise PermanentJobError(f"kicad-cli {kind} wrote a report that is not JSON: {error}", code=f"{kind}-failed") from error


def _materialize(context: JobContext, read: consumer.BundleRead, sources: Sources, board_member: str | None) -> Path:
    """The bundle's ``sources/`` with the refilled board in place, hard-linked where the file system lets it."""

    staging = context.staging_dir / "design-checks"
    project_dir = staging / "project"
    shutil.rmtree(staging, ignore_errors=True)
    shutil.copytree(read.extract(["sources/"]) / "sources", project_dir, copy_function=_link_or_copy)
    if sources.board and board_member:
        target = project_dir / sources.board
        # A hard link shares the extraction's bytes: unlink before writing.
        target.unlink(missing_ok=True)
        target.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(read.extract([board_member]) / board_member, target)
    return project_dir


def _run(context: JobContext, payload: Mapping[str, Any]) -> dict[str, dict[str, Any]]:
    project_id = str(payload["project_id"])
    commit = str(payload["commit"])
    requested_by = str(payload.get("requested_by") or "")
    kinds = [kind for kind in report.RUN_KINDS if kind in (payload.get("kinds") or ())]

    context.progress(stage="checks-open", message="Opening the revision's design bundle", percent=5, force=True)
    try:
        opened = consumer.bundle_read("DESIGN_CHECKS", project_id, commit, [PROJECT_MEMBER], requested_by=requested_by)
        manifest = opened.opened.archive.manifest
        sources = _sources(manifest)
        board_member = _board_member(manifest, sources.board) if sources.board else None
        needed = [board_member] if board_member and "drc" in kinds else []
        read = consumer.bundle_read("DESIGN_CHECKS", project_id, commit, [PROJECT_MEMBER, *needed], requested_by=requested_by)
    except DesignDataPending as error:
        raise JobWaiting(str(error), code="design-data-pending", retry_after_seconds=30) from error
    except DesignDataFailed as error:
        raise PermanentJobError(str(error), code="design-data-failed") from error
    if sources.dru_hash != payload.get("dru_hash"):
        raise PermanentJobError("The design rules changed after the checks were queued; start them again", code="rules-changed")

    tool = kicad_tools.kicad_cli().with_cancel(context.check_cancelled)
    if not tool.available():
        raise PermanentJobError("kicad-cli is not available", code="kicad-cli-unavailable")

    context.progress(stage="checks-materialize", message="Extracting the revision's sources", percent=20, force=True)
    project_dir = _materialize(context, read, sources, board_member)
    reports: dict[str, dict[str, Any]] = {}
    # DRC first, as a release does: a board that will not open fails before the schematic is read.
    for position, kind in enumerate(sorted(kinds, key=lambda value: value != "drc")):
        context.progress(
            stage=f"checks-{kind}", message=f"Running {kind.upper()}", percent=30 + 30 * position, force=True
        )
        reports[kind] = _run_kind(tool, kind, project_dir, sources, context.staging_dir / "design-checks" / f"{kind}.json")
    return reports


def run_design_checks_job(context: JobContext) -> JobResult:
    """Run the queued kinds and add their reports to the record.

    A failed or cancelled run writes nothing: the job row says how it ended, and
    the next read takes that from the queue (``_refresh``).
    """

    payload = context.payload
    project_id = str(payload["project_id"])
    identity = str(payload["checks_id"])
    row = workspace.get_project_by_id(project_id)
    if not row:
        raise PermanentJobError("Project not found", code="project-not-found")
    anchor = _anchor(row)
    if (anchor or "") != str(payload.get("project_file_rel") or ""):
        raise RetryableJobError("Project anchor changed after the checks were queued; retry them")
    path = str(row.get("path") or "")

    reports = _run(context, payload)

    with derived_assets.checks_lock(path, anchor=anchor):
        record = derived_assets.find_checks(path, identity, anchor=anchor) or _record(
            identity, project_id, str(payload["commit"]), str(payload["kicad_version"]), str(payload["dru_hash"])
        )
        record["reports"].update(reports)
        record["sources"].update({kind: "job" for kind in reports})
        record["pending"] = {
            kind: job_id for kind, job_id in (record.get("pending") or {}).items() if kind not in reports
        }
        if record["pending"]:
            record["status"], record["jobId"] = "running", next(iter(record["pending"].values()))
        else:
            record.update(status="completed", outcome=None, error=None, jobId=context.job_id)
        _write(path, record, anchor)
        derived_assets.prune_checks(path, anchor=anchor)
    counts = report.summarize([v for kind in reports for v in report.flatten(kind, reports[kind])])
    return JobResult(
        message="Design checks ready",
        details={"checksId": identity, "commit": str(payload["commit"]), "kinds": sorted(reports), "total": counts["total"]},
    )


DESIGN_CHECKS = JobKind(
    KIND,
    run_design_checks_job,
    resources={"prism_worker": 1, **memory_units(1280)},
    lock=repository_lock("read"),
    max_attempts=2,
    priority=110,
)
JOB_KINDS = (DESIGN_CHECKS,)

__all__ = [
    "ChecksNotRun",
    "ChecksRequestError",
    "DESIGN_CHECKS",
    "JOB_KINDS",
    "KIND",
    "checks_id",
    "kicad_release",
    "normalize_kinds",
    "read_checks",
    "run_design_checks_job",
    "start_checks",
]
