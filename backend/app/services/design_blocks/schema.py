"""Catalog tables for KiCad design blocks (issue #1374).

Blocks have their own tables, beside the component tables, and the same
evidence rules: review decisions, release records and the audit chain are
append-only (``postgres_integrity``), and a revision is sealed once its
``manifest_hash`` is set.
"""

from __future__ import annotations

from typing import Any

# Evidence that may never be updated or deleted, and identities that may never
# be deleted. ``postgres_integrity`` installs the triggers.
IMMUTABLE_TABLES: dict[str, str] = {
    "design_block_audit_events": "UPDATE OR DELETE",
    "design_block_review_decisions": "UPDATE OR DELETE",
    "design_block_release_records": "UPDATE OR DELETE",
    "design_block_parts": "UPDATE OR DELETE",
    "design_blocks": "DELETE",
    "design_block_revisions": "DELETE",
}


def create_design_block_tables(conn: Any) -> None:
    conn.execute(
        """
        CREATE TABLE IF NOT EXISTS design_blocks (
            id TEXT PRIMARY KEY,
            library TEXT NOT NULL,
            name TEXT NOT NULL,
            current_revision_id TEXT NOT NULL DEFAULT '',
            released_revision_id TEXT NOT NULL DEFAULT '',
            created_by TEXT NOT NULL DEFAULT '',
            created_at TEXT NOT NULL,
            updated_at TEXT NOT NULL,
            UNIQUE (library, name)
        )
        """
    )
    # Windows and macOS keep names that differ only in case in one directory.
    conn.execute(
        "CREATE UNIQUE INDEX IF NOT EXISTS idx_design_blocks_library_name_nocase "
        "ON design_blocks (library, lower(name))"
    )
    conn.execute(
        """
        CREATE TABLE IF NOT EXISTS design_block_revisions (
            id TEXT PRIMARY KEY,
            block_id TEXT NOT NULL REFERENCES design_blocks(id),
            version INTEGER NOT NULL,
            parent_revision_id TEXT NOT NULL DEFAULT '',
            change_summary TEXT NOT NULL DEFAULT '',
            release_status TEXT NOT NULL DEFAULT 'open',
            description TEXT NOT NULL DEFAULT '',
            keywords TEXT NOT NULL DEFAULT '',
            fields_json TEXT NOT NULL DEFAULT '{}',
            schematic_sha256 TEXT NOT NULL,
            board_sha256 TEXT NOT NULL DEFAULT '',
            manifest_hash TEXT NOT NULL DEFAULT '',
            created_by TEXT NOT NULL DEFAULT '',
            created_at TEXT NOT NULL,
            updated_at TEXT NOT NULL,
            UNIQUE (block_id, version)
        )
        """
    )
    conn.execute(
        """
        CREATE TABLE IF NOT EXISTS design_block_parts (
            revision_id TEXT NOT NULL REFERENCES design_block_revisions(id),
            reference TEXT NOT NULL,
            symbol_uuid TEXT NOT NULL,
            lib_id TEXT NOT NULL DEFAULT '',
            component_id TEXT NOT NULL DEFAULT '',
            catalog_revision_id TEXT NOT NULL DEFAULT '',
            basis TEXT NOT NULL DEFAULT '',
            PRIMARY KEY (revision_id, symbol_uuid, reference)
        )
        """
    )
    conn.execute(
        "CREATE INDEX IF NOT EXISTS idx_design_block_parts_component ON design_block_parts (component_id)"
    )
    conn.execute(
        """
        CREATE TABLE IF NOT EXISTS design_block_review_decisions (
            id TEXT PRIMARY KEY,
            block_id TEXT NOT NULL REFERENCES design_blocks(id),
            revision_id TEXT NOT NULL,
            reviewer TEXT NOT NULL DEFAULT '',
            reviewer_role TEXT NOT NULL DEFAULT '',
            decision TEXT NOT NULL,
            note TEXT NOT NULL DEFAULT '',
            manifest_hash TEXT NOT NULL,
            created_at TEXT NOT NULL
        )
        """
    )
    conn.execute(
        """
        CREATE TABLE IF NOT EXISTS design_block_release_records (
            id TEXT PRIMARY KEY,
            block_id TEXT NOT NULL REFERENCES design_blocks(id),
            revision_id TEXT NOT NULL,
            release_label TEXT NOT NULL,
            manifest_hash TEXT NOT NULL,
            released_by TEXT NOT NULL DEFAULT '',
            approval_decision_id TEXT NOT NULL DEFAULT '',
            created_at TEXT NOT NULL,
            UNIQUE (block_id, revision_id, manifest_hash)
        )
        """
    )
    conn.execute(
        """
        CREATE TABLE IF NOT EXISTS design_block_audit_events (
            id TEXT PRIMARY KEY,
            block_id TEXT NOT NULL REFERENCES design_blocks(id),
            sequence INTEGER NOT NULL,
            revision_id TEXT NOT NULL DEFAULT '',
            event_type TEXT NOT NULL,
            actor TEXT NOT NULL DEFAULT '',
            details_json TEXT NOT NULL DEFAULT '{}',
            previous_hash TEXT NOT NULL DEFAULT '',
            event_hash TEXT NOT NULL,
            created_at TEXT NOT NULL,
            UNIQUE (block_id, sequence)
        )
        """
    )
    # Which block each project commit placed, from the groups KiCad writes when
    # it places a block. Replaced as a whole when the commit is scanned again.
    # No foreign key: a group records what the file says, even a block this
    # catalog does not have (``block_id`` is then '').
    conn.execute(
        """
        CREATE TABLE IF NOT EXISTS project_design_block_placements (
            project_id TEXT NOT NULL,
            source_revision TEXT NOT NULL,
            document TEXT NOT NULL,
            document_path TEXT NOT NULL,
            group_uuid TEXT NOT NULL,
            lib_id TEXT NOT NULL,
            block_id TEXT NOT NULL DEFAULT '',
            PRIMARY KEY (project_id, source_revision, document_path, group_uuid)
        )
        """
    )
    conn.execute(
        "CREATE INDEX IF NOT EXISTS idx_project_design_block_placements_block "
        "ON project_design_block_placements (block_id)"
    )


__all__ = ["IMMUTABLE_TABLES", "create_design_block_tables"]
