"""The ``system_icd`` job: a system's ICD as a PDF or a CSV (design note §9, P1-08).

``POST /systems/{id}/icd`` queues one job per format. For a release the job
lays out what the release froze (its view and exact sources), and the same
release and format reuse the finished artifact. For the current revision it
asks the engine for the view at that revision. If the system has moved on,
the job fails rather than describe another revision. A pending board is
retried. A finished ICD is downloaded from ``GET /jobs/{id}/artifact`` and
announced as ``system.icd-ready``.
"""

from __future__ import annotations

import hashlib
from typing import Any, Mapping

from app.core import errors, preconditions
from app.services import event_log
from app.services.job_kinds import NO_SUBJECT, JobKind
from app.services.workspace_connection import connect as workspace_connection
from app.systems import icd
from app.systems.engine import default_engine, full_commit, resolved
from app.systems.store import ETAG_KIND, topic

JOB_KIND = "system_icd"
EVENT_ICD_READY = "system.icd-ready"
PRIORITY = 120
#: Seconds before a job whose boards are still being prepared tries again.
PENDING_RETRY_SECONDS = 30


class ReleaseNotFound(errors.NotFound):
    code = "system_release_not_found"
    default_detail = "System release not found"


def artifact_key(system_id: str, release: int, fmt: str) -> str:
    """A release's ICD never changes: the same release and format reuse one artifact."""

    text = f"system-icd:{icd.VERSION}:{system_id}@{release}:{fmt}"
    return hashlib.sha256(text.encode("utf-8")).hexdigest()


def queue(system: Mapping[str, Any], *, fmt: str, release: int | None, requested_by: str,
          connect: Any = None) -> dict[str, Any]:
    """Queue the ICD of ``system`` (as the store reads it) at its revision, or of one of its releases."""

    if fmt not in icd.FORMATS:
        raise errors.Invalid(f"format must be one of {', '.join(icd.FORMATS)}")
    payload: dict[str, Any] = {"system_id": system["id"], "format": fmt, "release": release,
                               "revision": int(system["revision"])}
    key = ""
    if release is not None:
        with (connect or workspace_connection)() as conn:
            found = conn.execute("SELECT 1 FROM ws_system_releases WHERE system_id = %s AND number = %s",
                                 (system["id"], release)).fetchone()
        if found is None:
            raise ReleaseNotFound()
        key = artifact_key(system["id"], release, fmt)
    payload["artifact_key"] = key
    job = SYSTEM_ICD.enqueue(payload, subject=NO_SUBJECT, artifact_key=key, requested_by=requested_by)
    return {"job_id": str(job["job_id"]), "status": str(job.get("status") or "queued")}


def of_release(conn: Any, system_id: str, number: int) -> icd.Icd:
    row = conn.execute(
        """
        SELECT r.number, r.label, r.resolved, r.view, r.released_at, s.name
        FROM ws_system_releases r JOIN ws_systems s ON s.id = r.system_id
        WHERE r.system_id = %s AND r.number = %s
        """,
        (system_id, number),
    ).fetchone()
    if row is None:
        raise _permanent(f"release {number} of {system_id} does not exist", "system_release_not_found")
    edition = f"Release {row['number']}" + (f" · {row['label']}" if row["label"] else "")
    return icd.Icd(system_id=system_id, name=row["name"], edition=edition,
                   date=row["released_at"].date().isoformat(), sources=row["resolved"] or [], view=row["view"] or {})


def _read_revision_row(conn: Any, system_id: str, revision: int) -> dict[str, Any]:
    row = conn.execute("SELECT id, name, document, revision, updated_at FROM ws_systems WHERE id = %s",
                       (system_id,)).fetchone()
    if row is None:
        raise _permanent(f"system {system_id} does not exist", "system_not_found")
    if int(row["revision"]) != revision:
        raise _permanent(f"the system is at revision {row['revision']}, not {revision}; ask for the ICD again",
                         "system_stale")
    return dict(row)


def _derive_revision(row: Mapping[str, Any], system_id: str, revision: int) -> icd.Icd:
    from app.services.job_runtime import RetryableJobError

    system = {"id": system_id, "revision": revision, "document": row["document"],
              "etag": preconditions.etag(ETAG_KIND, system_id, revision)}
    view = default_engine().view(system)
    if view["status"] == "pending":
        raise RetryableJobError("a board of the system is still being prepared", code="system_pending",
                                retry_after_seconds=PENDING_RETRY_SECONDS)
    return icd.Icd(system_id=system_id, name=row["name"], edition=f"Revision {revision}",
                   date=row["updated_at"].date().isoformat(), sources=resolved(row["document"], full_commit),
                   view=view)


def of_revision(conn: Any, system_id: str, revision: int) -> icd.Icd:
    row = _read_revision_row(conn, system_id, revision)
    return _derive_revision(row, system_id, revision)


def load_document(system_id: str, release: int | None, revision: int, *, connect: Any = None) -> icd.Icd:
    """Read the DB snapshot in a short connection, then derive the revision outside any DB tx."""
    with (connect or _connect)() as conn:
        if release is not None:
            return of_release(conn, system_id, int(release))
        row = _read_revision_row(conn, system_id, revision)
    return _derive_revision(row, system_id, revision)


def _permanent(message: str, code: str) -> Exception:
    from app.services.job_runtime import PermanentJobError

    return PermanentJobError(message, code=code)


def _connect() -> Any:
    return workspace_connection()


def run_job(context: Any) -> Any:
    """Job handler ``system_icd``: lay out the ICD and store it as the job's artifact."""

    from app.services.job_artifact_service import job_artifacts
    from app.services.job_runtime import JobResult

    payload = context.payload
    system_id, fmt = str(payload["system_id"]), str(payload["format"])
    release = payload.get("release")
    document = load_document(system_id, int(release) if release is not None else None, int(payload["revision"]))
    context.check_cancelled()
    path = context.staging_dir / f"icd.{fmt}"
    path.write_bytes(icd.render(document, fmt))
    artifact = job_artifacts.prepare_file(context, path, kind=JOB_KIND, artifact_key=str(payload.get("artifact_key") or ""), media_type=icd.MEDIA_TYPES[fmt], generator_version=str(icd.VERSION))
    details = {"systemId": system_id, "release": release, "revision": payload.get("revision"), "format": fmt}

    def settle(conn: Any) -> None:
        event_log.record(EVENT_ICD_READY, project_id=None, topic=topic(system_id),
                         payload={**details, "jobId": context.job_id}, conn=conn)

    return JobResult(artifact=artifact, message=f"ICD ready ({fmt})", details=details, settle=settle)


SYSTEM_ICD = JobKind(JOB_KIND, run_job, priority=PRIORITY, max_attempts=5)
JOB_KINDS = (SYSTEM_ICD,)

__all__ = ["EVENT_ICD_READY", "JOB_KIND", "JOB_KINDS", "ReleaseNotFound", "SYSTEM_ICD", "artifact_key", "of_release",
           "of_revision", "queue", "run_job"]
