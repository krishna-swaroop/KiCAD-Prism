"""Workspace schema migration 148: perf_indexes.

Adds partial active queue indexes for ``ws_jobs`` and ``ws_sim_runs``,
retention/timestamp indexes for jobs, events and webhook deliveries, FK lookup
indexes for job locks, resource slots and release artifacts, and guarded
``pg_trgm`` GIN indexes for project text search.
"""

from __future__ import annotations

import logging
from typing import Any

logger = logging.getLogger(__name__)


def _trgm_opclass(conn: Any) -> str:
    row = conn.execute(
        """
        SELECT n.nspname
        FROM pg_extension e
        JOIN pg_namespace n ON n.oid = e.extnamespace
        WHERE e.extname = 'pg_trgm'
        """
    ).fetchone()
    if not row or not row["nspname"]:
        return "gin_trgm_ops"
    schema = str(row["nspname"]).replace('"', '""')
    return f'"{schema}".gin_trgm_ops'


def migrate(conn: Any) -> None:
    conn.execute(
        """
        CREATE INDEX IF NOT EXISTS idx_ws_jobs_active_claim
            ON ws_jobs(worker_pool, priority, available_at, created_at, id)
            WHERE status IN ('queued', 'retry_wait', 'running', 'cancel_requested');
        CREATE INDEX IF NOT EXISTS idx_ws_jobs_completed_at
            ON ws_jobs(completed_at);
        CREATE INDEX IF NOT EXISTS idx_ws_jobs_updated_at
            ON ws_jobs(updated_at);
        CREATE INDEX IF NOT EXISTS idx_ws_job_locks_job_id
            ON ws_job_locks(job_id);
        CREATE INDEX IF NOT EXISTS idx_ws_job_resource_slots_job_id
            ON ws_job_resource_slots(job_id);
        CREATE INDEX IF NOT EXISTS idx_ws_events_created_at
            ON ws_events(created_at);
        CREATE INDEX IF NOT EXISTS idx_ws_webhook_deliveries_at
            ON ws_webhook_deliveries(at);
        CREATE INDEX IF NOT EXISTS idx_ws_sim_runs_job_id
            ON ws_sim_runs(job_id);
        CREATE INDEX IF NOT EXISTS idx_ws_sim_runs_active_status
            ON ws_sim_runs(status)
            WHERE status NOT IN ('succeeded', 'failed', 'cancelled');
        CREATE INDEX IF NOT EXISTS idx_ws_release_builds_dossier_artifact
            ON ws_release_builds(dossier_artifact_id);
        CREATE INDEX IF NOT EXISTS idx_ws_release_builds_evidence_artifact
            ON ws_release_builds(evidence_artifact_id);
        CREATE INDEX IF NOT EXISTS idx_ws_release_records_attestation_artifact
            ON ws_release_records(attestation_artifact_id);
        """,
        prepare=False,
    )

    conn.execute("SAVEPOINT ws_projects_pg_trgm")
    try:
        conn.execute("CREATE EXTENSION IF NOT EXISTS pg_trgm WITH SCHEMA public")
        opclass = _trgm_opclass(conn)
        # workspace_service.py searches ws_projects with `p.name ILIKE %s OR
        # p.description ILIKE %s`; pg_trgm matches ILIKE directly on raw columns.
        conn.execute(
            "CREATE INDEX IF NOT EXISTS idx_ws_projects_name_trgm "
            f"ON ws_projects USING GIN (name {opclass})"
        )
        conn.execute(
            "CREATE INDEX IF NOT EXISTS idx_ws_projects_description_trgm "
            f"ON ws_projects USING GIN (description {opclass})"
        )
    except Exception:  # noqa: BLE001 - optional extension; migration must succeed without it
        conn.execute("ROLLBACK TO SAVEPOINT ws_projects_pg_trgm")
        logger.warning(
            "pg_trgm unavailable for workspace project search indexes; continuing without trigram indexes",
            exc_info=True,
        )
    finally:
        conn.execute("RELEASE SAVEPOINT ws_projects_pg_trgm")
