"""Workspace schema migration 155: the bundles a linked CAD design is to draw anew as Prism has them,
each with the shape that was chosen."""

from __future__ import annotations

from typing import Any


def migrate(conn: Any) -> None:
    conn.execute("ALTER TABLE ws_system_cad_links ADD COLUMN IF NOT EXISTS keep JSONB NOT NULL DEFAULT '{}'")
