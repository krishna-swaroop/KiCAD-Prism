"""Workspace schema migration 153: the mechanical team's CAD assemblies.

``ws_system_assemblies`` names each STEP assembly someone brought into a system,
with its parts and where they are, so a review never reads the file again. The
file itself is in the system model store, by digest.
"""

from __future__ import annotations

from typing import Any


def migrate(conn: Any) -> None:
    conn.execute(
        """
        CREATE TABLE IF NOT EXISTS ws_system_assemblies (
            system_id TEXT NOT NULL REFERENCES ws_systems(id) ON DELETE CASCADE,
            key TEXT NOT NULL,
            name TEXT NOT NULL,
            placements JSONB NOT NULL,
            created_by TEXT NOT NULL,
            created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
            PRIMARY KEY (system_id, key)
        )
        """
    )
