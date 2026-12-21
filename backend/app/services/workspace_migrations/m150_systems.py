"""Workspace schema migration 150: systems.

``ws_systems`` holds each System Builder system's working copy. ``edit`` counts
its saves so that a write based on an older read is refused; it is not a
revision and is never shown as one. ``ws_system_revisions`` holds the exported
versions, which are the only revisions and never change: ``document`` with every
source pinned exactly, the ``view`` derived from it, and ``working``, the design
as it was in the working copy, to tell whether that has changed since.
``ws_system_events`` records who changed what.
"""

from __future__ import annotations

from typing import Any


def migrate(conn: Any) -> None:
    for statement in (
        """
        CREATE TABLE IF NOT EXISTS ws_systems (
            id TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            folder_id TEXT REFERENCES ws_folders(id) ON DELETE SET NULL,
            document JSONB NOT NULL,
            edit BIGINT NOT NULL DEFAULT 1,
            created_by TEXT NOT NULL,
            created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
            updated_by TEXT NOT NULL,
            updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
            deleted_at TIMESTAMPTZ
        )
        """,
        """
        CREATE TABLE IF NOT EXISTS ws_system_revisions (
            system_id TEXT NOT NULL REFERENCES ws_systems(id),
            number INTEGER NOT NULL CHECK (number >= 1),
            label TEXT NOT NULL DEFAULT '',
            working JSONB NOT NULL,
            document JSONB NOT NULL,
            view JSONB NOT NULL,
            contains TEXT[] NOT NULL DEFAULT '{}',
            exported_by TEXT NOT NULL,
            exported_at TIMESTAMPTZ NOT NULL DEFAULT now(),
            PRIMARY KEY (system_id, number)
        )
        """,
        "CREATE INDEX IF NOT EXISTS ws_system_revisions_contains_idx ON ws_system_revisions USING GIN (contains)",
        """
        CREATE OR REPLACE FUNCTION ws_system_revision_guard()
        RETURNS TRIGGER AS $$
        BEGIN
            RAISE EXCEPTION 'a system revision is immutable' USING ERRCODE = '55000';
        END;
        $$ LANGUAGE plpgsql
        """,
        "DROP TRIGGER IF EXISTS ws_system_revision_guard ON ws_system_revisions",
        "CREATE TRIGGER ws_system_revision_guard BEFORE UPDATE OR DELETE ON ws_system_revisions "
        "FOR EACH ROW EXECUTE FUNCTION ws_system_revision_guard()",
        """
        CREATE TABLE IF NOT EXISTS ws_system_events (
            id BIGSERIAL PRIMARY KEY,
            system_id TEXT NOT NULL REFERENCES ws_systems(id),
            edit BIGINT NOT NULL,
            kind TEXT NOT NULL,
            ops JSONB NOT NULL DEFAULT '[]'::jsonb,
            actor TEXT NOT NULL,
            actor_type TEXT NOT NULL DEFAULT '',
            created_at TIMESTAMPTZ NOT NULL DEFAULT now()
        )
        """,
        "CREATE INDEX IF NOT EXISTS ws_system_events_system_idx ON ws_system_events (system_id, id DESC)",
    ):
        conn.execute(statement)
