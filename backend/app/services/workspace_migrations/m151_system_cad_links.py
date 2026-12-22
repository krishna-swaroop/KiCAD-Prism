"""Workspace schema migration 151: CAD designs linked to a system's harnesses.

``ws_system_cad_links`` holds what ``prism systems link`` last read from the CAD
design a harness is routed in. It is not part of the system: taking a length
from it is an ordinary edit. ``seen_at`` moves while the design stays open.
"""

from __future__ import annotations

from typing import Any


def migrate(conn: Any) -> None:
    conn.execute(
        """
        CREATE TABLE IF NOT EXISTS ws_system_cad_links (
            system_id TEXT NOT NULL REFERENCES ws_systems(id) ON DELETE CASCADE,
            harness_id TEXT NOT NULL,
            design_id TEXT NOT NULL,
            link JSONB NOT NULL,
            linked_by TEXT NOT NULL,
            seen_at TIMESTAMPTZ NOT NULL DEFAULT now(),
            PRIMARY KEY (system_id, harness_id)
        )
        """
    )
