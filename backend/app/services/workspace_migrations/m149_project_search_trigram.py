"""Workspace schema migration 149: project_search_trigram.

The workspace project search (``WorkspaceService.search_projects``) matches a name or description anywhere in the text. A
btree cannot serve that; ``pg_trgm`` GIN indexes on ``ws_projects(name)`` and ``ws_projects(description)`` can, and the
query now has one index-friendly branch per column.

``pg_trgm`` needs a role allowed to install extensions, which a managed instance may not grant. The attempt runs inside a
savepoint, as ``m141`` does: a refusal rolls back only this step's statements, the migration records itself, and the search
keeps working with a sequential scan.
"""

from __future__ import annotations

import logging
from typing import Any

logger = logging.getLogger(__name__)


def migrate(conn: Any) -> None:
    conn.execute("SAVEPOINT project_search_trigram")
    try:
        conn.execute("CREATE EXTENSION IF NOT EXISTS pg_trgm WITH SCHEMA public")
        row = conn.execute(
            "SELECT n.nspname FROM pg_extension e JOIN pg_namespace n ON n.oid = e.extnamespace WHERE e.extname = 'pg_trgm'"
        ).fetchone()
        schema = str(row["nspname"]).replace('"', '""')
        opclass = f'"{schema}".gin_trgm_ops'
        conn.execute(f"CREATE INDEX IF NOT EXISTS idx_ws_projects_name_trgm ON ws_projects USING GIN (name {opclass})")
        conn.execute(f"CREATE INDEX IF NOT EXISTS idx_ws_projects_description_trgm ON ws_projects USING GIN (description {opclass})")
    except Exception:  # noqa: BLE001 - optional extension; the migration must succeed either way
        conn.execute("ROLLBACK TO SAVEPOINT project_search_trigram")
        logger.warning("pg_trgm could not be created; project search keeps scanning ws_projects", exc_info=True)
    finally:
        conn.execute("RELEASE SAVEPOINT project_search_trigram")
