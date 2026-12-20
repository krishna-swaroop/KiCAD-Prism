"""Workspace schema migration 148: perf_indexes.

Adds partial active queue indexes for ``ws_jobs`` and ``ws_sim_runs``,
retention/timestamp indexes for jobs, events and webhook deliveries, and FK
lookup indexes for job locks, resource slots and release artifacts.
"""

from __future__ import annotations

from typing import Any


def migrate(conn: Any) -> None:
    conn.execute(
        """
        CREATE INDEX IF NOT EXISTS idx_ws_jobs_active_claim
            ON ws_jobs(worker_pool, priority, available_at, created_at, id)
            WHERE status IN ('queued', 'retry_wait', 'running', 'cancel_requested');
        CREATE INDEX IF NOT EXISTS idx_ws_jobs_terminal_finished_at
            ON ws_jobs (COALESCE(completed_at, updated_at))
            WHERE status IN ('completed', 'failed', 'cancelled');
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
            ON ws_sim_runs(job_id)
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
