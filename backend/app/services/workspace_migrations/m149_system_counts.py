"""Workspace schema migration 149: the finding counts the Systems section lists (P1-09).

Deriving a view runs the engine, so the list does not derive one per system.
An unfiltered, ready view records its counts and the revision they belong to;
the list shows them only while that is still the system's revision.
"""

from __future__ import annotations

from typing import Any


def migrate(conn: Any) -> None:
    conn.execute("ALTER TABLE ws_systems ADD COLUMN IF NOT EXISTS counts JSONB")
    conn.execute("ALTER TABLE ws_systems ADD COLUMN IF NOT EXISTS counts_revision BIGINT")
