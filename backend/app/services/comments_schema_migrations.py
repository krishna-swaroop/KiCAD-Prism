"""Versioned, additive migrations for the ``comments`` schema.

Step 0 creates the base tables (``comments_store_schema``); the rest build on
them. :mod:`app.services.schema_ledger` applies them in order under the schema
advisory lock, recording each in ``comment_schema_migrations`` so a restart
never re-runs or skips one. Every step must be safe to apply to a
populated database and safe to apply twice: ``ADD COLUMN IF NOT EXISTS``,
backfills guarded by ``WHERE ... IS NULL``, indexes ``IF NOT EXISTS``.

Table names are unqualified on purpose; the caller has already set the
search path to the comments schema (or a disposable test schema).
"""

from __future__ import annotations

from typing import Callable, List, Tuple

from app.services import comment_live_events, comment_social
from app.services.comments_store_schema import create_base_tables
from app.services.schema_ledger import Ledger, Step
from app.services.trackers import attachment_links
from app.services.trackers.inbox_store import (
    apply_perf_indexes as apply_inbox_perf_indexes,
    apply_schema as apply_inbox_schema,
)
from app.services.trackers.migrations import (
    cascade_comments_tracker_fks,
    migrate_comments_tracked_links,
    migrate_tracked_threads_container_path,
    migrate_tracked_threads_external_number,
)
from app.services.trackers.op_store import (
    apply_perf_indexes as apply_op_perf_indexes,
    apply_schema as apply_op_schema,
)
from app.services.trackers.projection_events import apply_schema as apply_tracker_projection_events


def _m001_identity_revisions_tombstones(conn) -> None:
    """Stable authorship, edit revisions, tombstones and anchor provenance.

    Rows that exist before this migration were written with free-text
    authors and no pinned revision: they become ``author_kind='legacy'`` and
    ``anchor_state='unpinned'`` by the column defaults, exactly the D6
    reading. New writes set both explicitly.
    """
    conn.execute(
        ";\n".join((
            "ALTER TABLE comments ADD COLUMN IF NOT EXISTS author_user_id TEXT",
            "ALTER TABLE comments ADD COLUMN IF NOT EXISTS author_kind TEXT NOT NULL DEFAULT 'legacy'",
            "ALTER TABLE comments ADD COLUMN IF NOT EXISTS revision INTEGER NOT NULL DEFAULT 1",
            "ALTER TABLE comments ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ",
            "ALTER TABLE comments ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ",
            "ALTER TABLE comments ADD COLUMN IF NOT EXISTS deleted_by TEXT",
            "ALTER TABLE comments ADD COLUMN IF NOT EXISTS anchor_commit TEXT",
            "ALTER TABLE comments ADD COLUMN IF NOT EXISTS anchor_revision_key TEXT",
            "ALTER TABLE comments ADD COLUMN IF NOT EXISTS anchor_source TEXT",
            "ALTER TABLE comments ADD COLUMN IF NOT EXISTS anchor_state TEXT NOT NULL DEFAULT 'unpinned'",
            "ALTER TABLE comment_replies ADD COLUMN IF NOT EXISTS author_user_id TEXT",
            "ALTER TABLE comment_replies ADD COLUMN IF NOT EXISTS author_kind TEXT NOT NULL DEFAULT 'legacy'",
            "ALTER TABLE comment_replies ADD COLUMN IF NOT EXISTS revision INTEGER NOT NULL DEFAULT 1",
            "ALTER TABLE comment_replies ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ",
            "ALTER TABLE comment_replies ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ",
            "ALTER TABLE comment_replies ADD COLUMN IF NOT EXISTS deleted_by TEXT",
            "ALTER TABLE comment_replies ADD COLUMN IF NOT EXISTS origin TEXT NOT NULL DEFAULT 'prism'",
        )),
        prepare=False,
    )
    conn.execute("UPDATE comments SET updated_at = timestamp WHERE updated_at IS NULL")
    conn.execute("UPDATE comment_replies SET updated_at = timestamp WHERE updated_at IS NULL")
    conn.execute(
        """
        CREATE TABLE IF NOT EXISTS comment_revisions (
            id BIGSERIAL PRIMARY KEY,
            project_id TEXT NOT NULL,
            target_kind TEXT NOT NULL,
            target_id TEXT NOT NULL,
            revision INTEGER NOT NULL,
            change_kind TEXT NOT NULL,
            content TEXT,
            severity TEXT,
            comment_class TEXT,
            status TEXT,
            mentions JSONB,
            editor_user_id TEXT,
            editor_kind TEXT NOT NULL,
            editor_display TEXT NOT NULL DEFAULT '',
            origin TEXT NOT NULL DEFAULT 'prism',
            created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            UNIQUE (target_kind, target_id, revision)
        );
        CREATE INDEX IF NOT EXISTS idx_comment_revisions_target
            ON comment_revisions(project_id, target_kind, target_id, revision);
        CREATE INDEX IF NOT EXISTS idx_comments_project_live
            ON comments(project_id, deleted_at);
        """,
        prepare=False,
    )


def _m002_backfill_create_revisions(conn) -> None:
    """Snapshot pre-identity rows into history so a later edit cannot erase them.

    Idempotent: skips any target that already has a revision row. Uses only
    columns the identity migration guarantees (content/status/author), because
    older databases may not yet have severity or class.
    """
    conn.execute(
        """
        INSERT INTO comment_revisions (
            project_id, target_kind, target_id, revision, change_kind,
            content, status, editor_user_id, editor_kind, editor_display, origin
        )
        SELECT
            c.project_id, 'root', c.id, COALESCE(c.revision, 1), 'create',
            c.content, c.status, c.author_user_id,
            COALESCE(NULLIF(c.author_kind, ''), 'legacy'), COALESCE(c.author, ''), 'prism'
        FROM comments c
        WHERE NOT EXISTS (
            SELECT 1 FROM comment_revisions r
            WHERE r.target_kind = 'root' AND r.target_id = c.id
        )
        """
    )
    conn.execute(
        """
        INSERT INTO comment_revisions (
            project_id, target_kind, target_id, revision, change_kind,
            content, editor_user_id, editor_kind, editor_display, origin
        )
        SELECT
            r.project_id, 'reply', r.id, COALESCE(r.revision, 1), 'create',
            r.content, r.author_user_id,
            COALESCE(NULLIF(r.author_kind, ''), 'legacy'), COALESCE(r.author, ''), 'prism'
        FROM comment_replies r
        WHERE NOT EXISTS (
            SELECT 1 FROM comment_revisions h
            WHERE h.target_kind = 'reply' AND h.target_id = r.id
        )
        """
    )


def _m004_sync_ops_inbox_and_delete_cascade(conn) -> None:
    apply_op_schema(conn)
    apply_inbox_schema(conn)
    cascade_comments_tracker_fks(conn)


def _m006_reply_sync_state(conn) -> None:
    conn.execute("ALTER TABLE comment_replies ADD COLUMN IF NOT EXISTS sync_state TEXT", prepare=False)


def _m009_anchor_binding_history(conn) -> None:
    """Append-only reattachments; original provenance remains on comments."""
    conn.execute(
        """
        CREATE TABLE IF NOT EXISTS comment_anchor_bindings (
            id BIGSERIAL PRIMARY KEY,
            project_id TEXT NOT NULL,
            comment_id TEXT NOT NULL REFERENCES comments(id) ON DELETE CASCADE,
            effective_commit TEXT NOT NULL,
            element_id TEXT,
            file_path TEXT,
            location_x DOUBLE PRECISION NOT NULL,
            location_y DOUBLE PRECISION NOT NULL,
            location_layer TEXT NOT NULL DEFAULT '',
            location_page TEXT NOT NULL DEFAULT '',
            area_bounds JSONB,
            relative_point JSONB,
            editor_user_id TEXT,
            editor_kind TEXT NOT NULL,
            created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );
        CREATE INDEX IF NOT EXISTS idx_comment_anchor_bindings_thread
            ON comment_anchor_bindings(project_id, comment_id, id);
        """,
        prepare=False,
    )


def _m011_comment_scope_columns(conn) -> None:
    """Keep standalone schema migrations compatible with pre-comparison rows.

    The main store also adds these columns during initialization, but tracker
    workers and migration callers must not depend on that ordering.
    """
    conn.execute(
        ";\n".join((
            "ALTER TABLE comments ADD COLUMN IF NOT EXISTS scope TEXT NOT NULL DEFAULT 'canvas'",
            "ALTER TABLE comments ADD COLUMN IF NOT EXISTS base_commit TEXT",
            "ALTER TABLE comments ADD COLUMN IF NOT EXISTS compare_commit TEXT",
        )),
        prepare=False,
    )


def _m013_rich_content_and_attachments(conn) -> None:
    """Markdown bodies and first-class attachments (issue #417).

    Rows written before this stay ``plain`` and render exactly as before.
    Attachments are soft-owned by the root or reply that first referenced
    them; tombstoned threads keep theirs so revision history still resolves.
    """
    conn.execute(
        """
        ALTER TABLE comments ADD COLUMN IF NOT EXISTS content_format TEXT NOT NULL DEFAULT 'plain';
        ALTER TABLE comment_replies ADD COLUMN IF NOT EXISTS content_format TEXT NOT NULL DEFAULT 'plain';
        ALTER TABLE comment_revisions ADD COLUMN IF NOT EXISTS content_format TEXT;
        CREATE TABLE IF NOT EXISTS comment_attachments (
            id TEXT PRIMARY KEY,
            project_id TEXT NOT NULL,
            comment_id TEXT REFERENCES comments(id) ON DELETE CASCADE,
            reply_id TEXT REFERENCES comment_replies(id) ON DELETE CASCADE,
            uploader_user_id TEXT,
            uploader_display TEXT NOT NULL DEFAULT '',
            sha256 TEXT NOT NULL,
            filename TEXT NOT NULL,
            media_type TEXT NOT NULL,
            size_bytes BIGINT NOT NULL,
            width INTEGER,
            height INTEGER,
            state TEXT NOT NULL DEFAULT 'pending',
            created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );
        CREATE INDEX IF NOT EXISTS idx_comment_attachments_project
            ON comment_attachments(project_id, state, created_at);
        CREATE INDEX IF NOT EXISTS idx_comment_attachments_sha
            ON comment_attachments(sha256);
        """,
        prepare=False,
    )


def _m016_actor_columns(conn) -> None:
    """Record which client and token wrote a comment and its history (ADR §3.5).

    ``author_client_id`` names the MCP or service client on a root or reply;
    the revision columns name the door (``auth_type``), the client, and the
    token id, which stays internal for audit. Sessions write NULL.
    """
    conn.execute(
        ";\n".join((
            "ALTER TABLE comment_revisions ADD COLUMN IF NOT EXISTS editor_auth_type TEXT",
            "ALTER TABLE comment_revisions ADD COLUMN IF NOT EXISTS editor_client_id TEXT",
            "ALTER TABLE comment_revisions ADD COLUMN IF NOT EXISTS editor_token_id TEXT",
            "ALTER TABLE comments ADD COLUMN IF NOT EXISTS author_client_id TEXT",
            "ALTER TABLE comment_replies ADD COLUMN IF NOT EXISTS author_client_id TEXT",
        )),
        prepare=False,
    )


def _m100_anchor_design_key(conn) -> None:
    """Store the displayed revision's design key beside its commit (K2 §3.6).

    The key is the identity derived from the revision, not an edit: it is
    written when the comment is created or pinned and filled in later for
    older rows, so it never bumps ``revision`` or ``updated_at``.
    """
    conn.execute(
        "ALTER TABLE comments ADD COLUMN IF NOT EXISTS anchor_design_key TEXT",
        prepare=False,
    )


def _m101_remote_hint_issue_number(conn) -> None:
    conn.execute("ALTER TABLE remote_hints ADD COLUMN IF NOT EXISTS external_number TEXT")


def _m102_perf_indexes(conn) -> None:
    """Partial edit-lookup index, FK lookup indexes, and active tracker queue indexes."""
    conn.execute(
        """
        CREATE INDEX IF NOT EXISTS idx_comment_revisions_edits
            ON comment_revisions(project_id, target_id, created_at DESC)
            WHERE change_kind = 'edit' AND content IS NOT NULL;
        CREATE INDEX IF NOT EXISTS idx_comment_replies_comment_id
            ON comment_replies(comment_id);
        CREATE INDEX IF NOT EXISTS idx_comment_attachments_comment_id
            ON comment_attachments(comment_id);
        CREATE INDEX IF NOT EXISTS idx_comment_attachments_reply_id
            ON comment_attachments(reply_id);
        CREATE INDEX IF NOT EXISTS idx_comment_anchor_bindings_comment_id
            ON comment_anchor_bindings(comment_id);
        """,
        prepare=False,
    )
    apply_op_perf_indexes(conn)
    apply_inbox_perf_indexes(conn)


def _m103_comments_project_status_live_index(conn) -> None:
    """Partial composite index for SQL-pushed status/cursor pagination on live canvas comments."""
    conn.execute(
        """
        CREATE INDEX IF NOT EXISTS idx_comments_project_status_live
            ON comments(project_id, UPPER(status), timestamp, id)
            WHERE scope <> 'comparison' AND deleted_at IS NULL;
        """,
        prepare=False,
    )


MIGRATIONS: List[Tuple[int, str, Callable[[object], None]]] = [
    (0, "base_tables", create_base_tables),
    (1, "identity_revisions_tombstones", _m001_identity_revisions_tombstones),
    (2, "backfill_create_revisions", _m002_backfill_create_revisions),
    (3, "tracked_threads_and_replies", migrate_comments_tracked_links),
    (4, "sync_ops_inbox_and_delete_cascade", _m004_sync_ops_inbox_and_delete_cascade),
    (5, "tracked_threads_external_number", migrate_tracked_threads_external_number),
    (6, "reply_sync_state", _m006_reply_sync_state),
    (7, "tracked_threads_container_path", migrate_tracked_threads_container_path),
    (8, "durable_comment_change_stream", comment_live_events.apply_schema),
    (9, "anchor_binding_history", _m009_anchor_binding_history),
    (10, "tracker_projection_change_stream", apply_tracker_projection_events),
    (11, "comment_scope_columns", _m011_comment_scope_columns),
    # Re-installs the v10 trigger function without retry-bookkeeping columns.
    (12, "tracker_projection_ignores_retry_bookkeeping", apply_tracker_projection_events),
    (13, "rich_content_and_attachments", _m013_rich_content_and_attachments),
    (14, "attachment_remote_links", attachment_links.apply_schema),
    (15, "comment_reactions", comment_social.apply_schema),
    (16, "actor_columns", _m016_actor_columns),
    (100, "anchor_design_key", _m100_anchor_design_key),
    (101, "remote_hint_issue_number", _m101_remote_hint_issue_number),
    (102, "perf_indexes", _m102_perf_indexes),
    (103, "comments_project_status_live_index", _m103_comments_project_status_live_index),
]


COMMENTS_LEDGER = Ledger(
    name="comments",
    schema="comments",
    table="comment_schema_migrations",
    steps=tuple(Step(version, name, body) for version, name, body in MIGRATIONS),
)
