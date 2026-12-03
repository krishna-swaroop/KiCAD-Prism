"""Workspace schema migration 148: what a system release contains (design note §8, P1-07).

``contains`` lists every system a release's packages contain, at any depth, so
the cycle guard finds the releases that contain a system with one indexed
lookup. ``system_revision`` records the document revision the release froze.
"""

from __future__ import annotations

from typing import Any


def migrate(conn: Any) -> None:
    conn.execute("ALTER TABLE ws_system_releases ADD COLUMN IF NOT EXISTS contains TEXT[] NOT NULL DEFAULT '{}'")
    conn.execute("ALTER TABLE ws_system_releases ADD COLUMN IF NOT EXISTS system_revision BIGINT")
    conn.execute(
        "CREATE INDEX IF NOT EXISTS ws_system_releases_contains_idx ON ws_system_releases USING GIN (contains)"
    )
