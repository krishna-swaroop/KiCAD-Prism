"""Workspace schema migration 154: precomputed hash on CAD link rows.

Avoids computing ``md5(link::text)`` over TOASTed JSONB on every CAD poll.
"""

from __future__ import annotations

from typing import Any


def migrate(conn: Any) -> None:
    conn.execute("ALTER TABLE ws_system_cad_links ADD COLUMN IF NOT EXISTS link_hash TEXT NOT NULL DEFAULT ''")
    conn.execute("UPDATE ws_system_cad_links SET link_hash = md5(link::text) WHERE link_hash = ''")
