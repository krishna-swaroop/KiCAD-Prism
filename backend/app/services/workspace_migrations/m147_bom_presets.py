"""BOM presets an administrator defines for every project's Release Studio.

``ws_bom_presets``: one row per preset, keyed by name. ``definition`` is the
validated layout (columns, grouping, sort, filter, DNP) as
``app.services.bom_presets.definition`` writes it. ``row_version`` is the ETag
the console sends back as ``If-Match``. Builds snapshot the definition, so a
row can change or go without touching an earlier build.
"""

from __future__ import annotations

from typing import Any


def migrate(conn: Any) -> None:
    conn.execute(
        """
        CREATE TABLE IF NOT EXISTS ws_bom_presets (
            name TEXT PRIMARY KEY,
            description TEXT NOT NULL DEFAULT '',
            definition JSONB NOT NULL,
            row_version INTEGER NOT NULL DEFAULT 1,
            created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
            updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
            updated_by TEXT NOT NULL DEFAULT ''
        );
        CREATE UNIQUE INDEX IF NOT EXISTS ws_bom_presets_name_ci ON ws_bom_presets (lower(name));
        """
    )
