"""The ``system_harness_drawing`` job: one harness's drawing as a PDF (PHASE2-DESIGN §5, D45).

``POST /systems/{id}/harnesses/{hid}/drawing`` queues it. As with the ICD, a
release's drawing is laid out from what the release froze and is reused for the
same release, and the current revision's is laid out from the engine's view at
that revision. The PDF is downloaded from ``GET /jobs/{id}/artifact`` and
announced as ``system.harness-drawing-ready``.
"""

from __future__ import annotations

import hashlib
import json
from typing import Any, Mapping

from app.services import event_log
from app.services.job_kinds import NO_SUBJECT, JobKind
from app.services.workspace_connection import connect as workspace_connection
from app.systems import harness_docs, icd_job
from app.systems.store import topic

JOB_KIND = "system_harness_drawing"
EVENT_DRAWING_READY = "system.harness-drawing-ready"
PRIORITY = 120
MEDIA_TYPE = "application/pdf"


def artifact_key(system_id: str, release: int, harness_id: str, options: Mapping[str, Any] | None = None) -> str:
    """A release's drawing never changes: the same release, harness and options reuse one artifact."""

    text = f"system-harness-drawing:{harness_docs.VERSION}:{system_id}@{release}:{harness_id}"
    if options:
        text += ":" + json.dumps(options, sort_keys=True, separators=(",", ":"))
    return hashlib.sha256(text.encode("utf-8")).hexdigest()


def queue(system: Mapping[str, Any], *, harness_id: str, release: int | None, requested_by: str,
          options: Mapping[str, Any] | None = None, connect: Any = None) -> dict[str, Any]:
    """Queue the drawing of one harness of ``system`` at its revision, or of one of its releases, laid out
    as ``options`` (:class:`harness_docs.DrawingOptions`, camelCase) asks."""

    payload: dict[str, Any] = {"system_id": system["id"], "harness_id": harness_id, "release": release,
                               "revision": int(system["revision"]), "options": dict(options or {})}
    key = ""
    if release is not None:
        with (connect or workspace_connection)() as conn:
            found = conn.execute("SELECT view FROM ws_system_releases WHERE system_id = %s AND number = %s",
                                 (system["id"], release)).fetchone()
        if found is None:
            raise icd_job.ReleaseNotFound()
        harness_docs.harness(found["view"] or {}, harness_id)
        key = artifact_key(system["id"], release, harness_id, options)
    elif not any(h.get("id") == harness_id for h in (system.get("document") or {}).get("harnesses") or []):
        raise harness_docs.HarnessNotFound()
    payload["artifact_key"] = key
    job = SYSTEM_HARNESS_DRAWING.enqueue(payload, subject=NO_SUBJECT, artifact_key=key, requested_by=requested_by)
    return {"job_id": str(job["job_id"]), "status": str(job.get("status") or "queued")}


def run_job(context: Any) -> Any:
    """Job handler ``system_harness_drawing``: lay out the drawing and store it as the job's artifact."""

    from app.services.job_artifact_service import job_artifacts
    from app.services.job_runtime import JobResult, PermanentJobError

    payload = context.payload
    system_id, harness_id = str(payload["system_id"]), str(payload["harness_id"])
    release = payload.get("release")
    with workspace_connection() as conn:
        document = (icd_job.of_release(conn, system_id, int(release)) if release is not None
                    else icd_job.of_revision(conn, system_id, int(payload["revision"])))
    try:
        h = harness_docs.harness(document.view, harness_id)
    except harness_docs.HarnessNotFound as missing:
        raise PermanentJobError(f"no harness {harness_id} in {system_id}", code="system_harness_not_found") from missing
    context.check_cancelled()
    drawing_context = {"document_name": f"{document.name} · {h['name']}", "revision": document.edition,
                       "release_date": document.date}
    path = context.staging_dir / "harness.pdf"
    path.write_bytes(harness_docs.drawing(drawing_context, h,
                                          harness_docs.DrawingOptions.read(payload.get("options"))))
    artifact = job_artifacts.prepare_file(context, path, kind=JOB_KIND,
                                          artifact_key=str(payload.get("artifact_key") or ""),
                                          media_type=MEDIA_TYPE, generator_version=str(harness_docs.VERSION))
    details = {"systemId": system_id, "harnessId": harness_id, "release": release,
               "revision": payload.get("revision")}

    def settle(conn: Any) -> None:
        event_log.record(EVENT_DRAWING_READY, project_id=None, topic=topic(system_id),
                         payload={**details, "jobId": context.job_id}, conn=conn)

    return JobResult(artifact=artifact, message="Harness drawing ready", details=details, settle=settle)


SYSTEM_HARNESS_DRAWING = JobKind(JOB_KIND, run_job, priority=PRIORITY, max_attempts=5)
JOB_KINDS = (SYSTEM_HARNESS_DRAWING,)

__all__ = ["EVENT_DRAWING_READY", "JOB_KIND", "JOB_KINDS", "MEDIA_TYPE", "SYSTEM_HARNESS_DRAWING", "artifact_key",
           "queue", "run_job"]
