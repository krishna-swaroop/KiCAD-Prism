"""Workspace schema migration 150: active_artifact_dedup_excludes_cancelling.

A ``cancel_requested`` job is winding down and must not be returned by active
job deduplication or block a new caller from enqueueing a replacement job for
the same ``(kind, artifact_key)``. Rebuild ``uq_ws_jobs_active_artifact`` to
cover only ``('queued', 'running', 'retry_wait')``.
"""

from __future__ import annotations

from typing import Any


def migrate(conn: Any) -> None:
    conn.execute("DROP INDEX IF EXISTS uq_ws_jobs_active_artifact")
    conn.execute(
        """
        CREATE UNIQUE INDEX IF NOT EXISTS uq_ws_jobs_active_artifact
        ON ws_jobs(kind, artifact_key)
        WHERE artifact_key IS NOT NULL
          AND artifact_key <> ''
          AND status IN ('queued', 'running', 'retry_wait')
        """
    )
