"""Workspace schema migration 150: the scene a system release freezes (PHASE3-DESIGN D53, P3-02b).

``scene`` holds every occurrence's pose in the system's root body frame, with its kind and
exact pinned source, so a package places as one body and a scene reader flattens nested
packages release by release. Releases made before it have none (NULL).
"""

from __future__ import annotations

from typing import Any


def migrate(conn: Any) -> None:
    conn.execute("ALTER TABLE ws_system_releases ADD COLUMN IF NOT EXISTS scene JSONB")
