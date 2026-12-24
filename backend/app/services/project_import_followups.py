"""Post-import metadata, thumbnail and design-bundle scheduling.

Import registration stays available even when a derived job cannot be queued.
Outcomes are recorded so a later retry can name the project and operation.
"""

from __future__ import annotations

from functools import partial
from typing import Callable, Optional, Sequence

from app.services.workspace_service import workspace


def schedule_import_follow_up(
    project_id: str,
    operation: str,
    start: Callable[..., Optional[str]],
    *,
    requested_by: str = "",
) -> dict[str, str]:
    """Queue one derived job and record whether it actually started.

    Import must not roll back because metadata or a thumbnail could not be
    queued. The outcome is stored on the import job so a later retry can see
    which operation failed. ``skipped`` without an error means the job had
    nothing to do, such as a design bundle that is already built.
    """
    try:
        job_id = start(project_id, requested_by=requested_by)
    except Exception as error:
        return {
            "project_id": project_id,
            "operation": operation,
            "status": "failed",
            "error": str(error),
        }
    if not job_id:
        outcome = {"project_id": project_id, "operation": operation, "status": "skipped"}
        if not workspace.get_project_by_id(project_id):
            outcome["error"] = "Project not found"
        return outcome
    return {
        "project_id": project_id,
        "operation": operation,
        "status": "queued",
        "job_id": str(job_id),
    }


def schedule_import_follow_ups(
    project_ids: Sequence[str],
    *,
    requested_by: str = "",
    retry_failed: bool = False,
) -> list[dict[str, str]]:
    from app.services.project_import_service import (
        start_project_metadata_job,
        start_thumbnail_job,
    )

    from app.core.config import settings
    from app.services.design_bundle.jobs import queue_for_head

    outcomes: list[dict[str, str]] = []
    for project_id in project_ids:
        if settings.PRISM_DESIGN_BUNDLE_AUTO_BUILD:
            # The design bundle of the imported revision (ADR §4.4); a failure to
            # queue it is recorded like the others and never fails the import.
            outcomes.append(
                schedule_import_follow_up(
                    project_id,
                    "design_bundle",
                    partial(queue_for_head, retry_failed=retry_failed),
                    requested_by=requested_by,
                )
            )
        outcomes.append(
            schedule_import_follow_up(
                project_id,
                "metadata",
                start_project_metadata_job,
                requested_by=requested_by,
            )
        )
        outcomes.append(
            schedule_import_follow_up(
                project_id,
                "thumbnail",
                start_thumbnail_job,
                requested_by=requested_by,
            )
        )
    return outcomes


def retry_import_follow_ups(
    project_id: str,
    *,
    requested_by: str = "",
) -> list[dict[str, str]]:
    """Re-queue derived jobs for one imported project.

    Active metadata/thumbnail jobs are reused via their artifact keys, so a
    retry does not start a second render or metadata pass. The registered
    project row is left untouched. A design bundle whose last build failed is
    built again.
    """
    return schedule_import_follow_ups([project_id], requested_by=requested_by, retry_failed=True)
