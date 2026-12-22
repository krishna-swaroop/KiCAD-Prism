"""Workspace schema migration 152: 3D models a system's bodies show.

``ws_system_models`` names each GLB or STEP file someone brought into a system.
The bytes are in the system model store, by digest. A model stays as long as its
system: a revision, or undoing a removal, may still show it.
"""

from __future__ import annotations

from typing import Any


def migrate(conn: Any) -> None:
    conn.execute(
        """
        CREATE TABLE IF NOT EXISTS ws_system_models (
            system_id TEXT NOT NULL REFERENCES ws_systems(id) ON DELETE CASCADE,
            key TEXT NOT NULL,
            name TEXT NOT NULL,
            kind TEXT NOT NULL CHECK (kind IN ('step', 'glb')),
            glb_sha256 TEXT NOT NULL,
            up TEXT NOT NULL CHECK (up IN ('y', 'z')),
            bounds JSONB NOT NULL,
            created_by TEXT NOT NULL,
            created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
            PRIMARY KEY (system_id, key)
        )
        """
    )
