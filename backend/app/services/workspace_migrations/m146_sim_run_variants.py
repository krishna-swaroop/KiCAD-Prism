"""Workspace schema migration 146: sim_run_variants.

A run can be the child of another: the same frozen setup and board with a
variant applied, a field view (``{"field": {"f_hz", "drive"}}``) or a what-if
(``{"what_if": [JSON Patch operations]}``). Children go with their parent.
"""

from __future__ import annotations

from typing import Any


def migrate(conn: Any) -> None:
    conn.execute(
        "ALTER TABLE ws_sim_runs ADD COLUMN IF NOT EXISTS parent_run_id TEXT "
        "REFERENCES ws_sim_runs(run_id) ON DELETE CASCADE"
    )
    conn.execute("ALTER TABLE ws_sim_runs ADD COLUMN IF NOT EXISTS variant JSONB")
    conn.execute("CREATE INDEX IF NOT EXISTS ws_sim_runs_parent_idx ON ws_sim_runs (parent_run_id, created_at DESC)")
