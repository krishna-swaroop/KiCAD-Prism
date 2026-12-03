"""Workspace schema migration 147: systems (System Builder V4, design note §4.1).

``ws_systems`` holds each system's ``prism.system.v4`` document with an integer
``revision`` that guards writes through ``If-Match``. A deleted system keeps its
row (``deleted_at``) so its releases, which other systems may nest, stay intact.

``ws_system_releases`` are numbered, frozen snapshots; a trigger refuses any
update or delete. ``ws_system_events`` is the durable audit of every applied op
batch with its author and the revision it made; the event log (``ws_events``)
only carries the short-lived ``system.revised`` notification.
"""

from __future__ import annotations

from typing import Any


def migrate(conn: Any) -> None:
    conn.execute(
        """
        CREATE TABLE IF NOT EXISTS ws_systems (
            id TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            folder_id TEXT REFERENCES ws_folders(id) ON DELETE SET NULL,
            document JSONB NOT NULL,
            revision BIGINT NOT NULL DEFAULT 1,
            created_by TEXT NOT NULL,
            created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
            updated_by TEXT NOT NULL,
            updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
            deleted_at TIMESTAMPTZ
        )
        """
    )
    conn.execute(
        "CREATE INDEX IF NOT EXISTS ws_systems_live_idx ON ws_systems (updated_at DESC) WHERE deleted_at IS NULL"
    )
    conn.execute(
        """
        CREATE TABLE IF NOT EXISTS ws_system_releases (
            system_id TEXT NOT NULL REFERENCES ws_systems(id),
            number INTEGER NOT NULL CHECK (number >= 1),
            label TEXT NOT NULL DEFAULT '',
            document JSONB NOT NULL,
            resolved JSONB NOT NULL,
            view JSONB NOT NULL,
            released_by TEXT NOT NULL,
            released_at TIMESTAMPTZ NOT NULL DEFAULT now(),
            PRIMARY KEY (system_id, number)
        )
        """
    )
    conn.execute(
        """
        CREATE OR REPLACE FUNCTION ws_system_release_guard()
        RETURNS TRIGGER AS $$
        BEGIN
            RAISE EXCEPTION 'a system release is immutable' USING ERRCODE = '55000';
        END;
        $$ LANGUAGE plpgsql
        """
    )
    conn.execute("DROP TRIGGER IF EXISTS ws_system_release_guard ON ws_system_releases")
    conn.execute(
        "CREATE TRIGGER ws_system_release_guard BEFORE UPDATE OR DELETE ON ws_system_releases "
        "FOR EACH ROW EXECUTE FUNCTION ws_system_release_guard()"
    )
    conn.execute(
        """
        CREATE TABLE IF NOT EXISTS ws_system_events (
            id BIGSERIAL PRIMARY KEY,
            system_id TEXT NOT NULL REFERENCES ws_systems(id),
            revision BIGINT NOT NULL,
            kind TEXT NOT NULL,
            ops JSONB NOT NULL DEFAULT '[]'::jsonb,
            actor TEXT NOT NULL,
            actor_type TEXT NOT NULL DEFAULT '',
            created_at TIMESTAMPTZ NOT NULL DEFAULT now()
        )
        """
    )
    conn.execute(
        "CREATE INDEX IF NOT EXISTS ws_system_events_system_idx ON ws_system_events (system_id, id DESC)"
    )
