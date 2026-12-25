"""Regression tests for SQL-pushed pagination on GET /api/projects/{id}/comments.

Verifies output/ETag/cursor parity with in-memory ``page_comments`` slicing,
deterministic ``(timestamp, id)`` tie-breaking, error handling, revision anchor
scoping, and that replies/reactions/edits/attachments/tracker projections are
only hydrated for the sliced page's comment IDs.
"""

from __future__ import annotations

import hashlib
import sys
import tempfile
import unittest
from datetime import datetime, timezone
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from fastapi import FastAPI  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402

from app.api import comments as comments_api  # noqa: E402
from app.api.pagination import MAX_OFFSET, encode_cursor, page_comments  # noqa: E402
from app.core.errors import install_error_handlers  # noqa: E402
from app.core.security import AuthenticatedUser, require_viewer  # noqa: E402
from app.services import (  # noqa: E402
    comment_anchor_service,
    comment_attachments,
    comment_social,
    comments_schema_migrations,
    comments_store_service,
)
from app.services.comment_permissions import ActorIdentity  # noqa: E402
from app.services.trackers import projections as tracker_projections  # noqa: E402
from support.postgres import comments_store_on, requires_scratch_postgres, scratch_schema  # noqa: E402

VIEWER = AuthenticatedUser(email="viewer@example.com", name="Viewer", role="viewer")
ACTOR = ActorIdentity("u_viewer", "user", "Viewer", "viewer", "session")
REV_A = "a" * 40


def _make_client() -> TestClient:
    app = FastAPI()
    install_error_handlers(app)
    app.include_router(comments_api.router, prefix="/api/projects")
    app.dependency_overrides[require_viewer] = lambda: VIEWER
    return TestClient(app)


@requires_scratch_postgres()
class CommentsSqlPaginationTests(unittest.TestCase):
    def setUp(self) -> None:
        self.scratch = scratch_schema(self, "comments_sql_page", create=False)
        self.store = comments_store_on(self.scratch)
        self.store.initialize()
        self.tempdir = tempfile.TemporaryDirectory()
        self.addCleanup(self.tempdir.cleanup)
        self.project_id = "prj_page"
        self.other_project_id = "prj_other"
        self.project = SimpleNamespace(id=self.project_id, path=self.tempdir.name)
        self.other_project = SimpleNamespace(id=self.other_project_id, path=self.tempdir.name)
        self.client = _make_client()

    def _seed_comments(self, project_id: str, count: int, *, ties: bool = False) -> list[str]:
        """Seed ``count`` comments with mixed statuses, replies, edits, and reactions."""
        ids: list[str] = []
        base_ts = datetime(2026, 1, 1, 12, 0, 0, tzinfo=timezone.utc)
        with self.store._connect() as conn:
            with conn.transaction():
                self.store._bootstrap_project_if_needed(conn, project_id, self.tempdir.name)
                for idx in range(count):
                    cid = f"{project_id}_c{idx:03d}"
                    # Deliberately create timestamp ties every 3 rows to exercise id tie-breaking.
                    ts = base_ts if ties and (idx % 3 in (0, 1)) else base_ts.replace(minute=idx % 60, hour=12 + idx // 60)
                    # Include mixed-case status values so UPPER(status) parity is tested.
                    if idx % 3 == 0:
                        status = "resolved" if idx % 6 == 0 else "RESOLVED"
                    else:
                        status = "open" if idx % 5 == 0 else "OPEN"
                    conn.execute(
                        """
                        INSERT INTO comments (
                            id, project_id, author, timestamp, status, context,
                            location_x, location_y, location_layer, location_page, content,
                            comment_class, severity, mentions, metadata, scope,
                            author_user_id, author_kind, revision, updated_at,
                            anchor_state, anchor_commit
                        )
                        VALUES (
                            %s, %s, 'Author', %s, %s, 'PCB',
                            %s, %s, 'F.Cu', '', %s,
                            'general', 'info', '[]'::jsonb, '{}'::jsonb, 'canvas',
                            'u_author', 'user', 1, %s,
                            'pinned', %s
                        )
                        """,
                        (cid, project_id, ts, status, float(idx), float(idx), f"Body {idx}", ts, REV_A),
                    )
                    conn.execute(
                        """
                        INSERT INTO comment_replies (
                            id, comment_id, project_id, author, timestamp, content,
                            author_user_id, author_kind, revision, updated_at, origin
                        )
                        VALUES (%s, %s, %s, 'Replier', %s, %s, 'u_rep', 'user', 1, %s, 'prism')
                        """,
                        (f"{cid}_r0", cid, project_id, ts, f"Reply {idx}", ts),
                    )
                    conn.execute(
                        """
                        INSERT INTO comment_reactions (project_id, comment_id, target_id, user_id, user_display, reaction)
                        VALUES (%s, %s, %s, 'u_viewer', 'Viewer', 'thumbs_up')
                        """,
                        (project_id, cid, cid),
                    )
                    conn.execute(
                        """
                        INSERT INTO comment_revisions (
                            project_id, target_kind, target_id, revision, change_kind,
                            content, editor_user_id, editor_kind, editor_display, origin
                        )
                        VALUES (%s, 'root', %s, 2, 'edit', %s, 'u_author', 'user', 'Author', 'prism')
                        """,
                        (project_id, cid, f"Edited {idx}"),
                    )
                    ids.append(cid)
                # Add a comparison row and a tombstoned row that must stay excluded.
                conn.execute(
                    """
                    INSERT INTO comments (
                        id, project_id, author, timestamp, status, context,
                        location_x, location_y, content, scope, base_commit, compare_commit,
                        comparison_domain, author_kind, revision, updated_at, anchor_state
                    )
                    VALUES (
                        %s, %s, 'Author', %s, 'OPEN', 'PCB', 0, 0, 'cmp',
                        'comparison', %s, %s, 'PCB', 'user', 1, %s, 'pinned'
                    )
                    """,
                    (f"{project_id}_cmp", project_id, base_ts, "1" * 40, "2" * 40, base_ts),
                )
                conn.execute(
                    """
                    INSERT INTO comments (
                        id, project_id, author, timestamp, status, context,
                        location_x, location_y, content, scope,
                        author_kind, revision, updated_at, deleted_at, anchor_state
                    )
                    VALUES (
                        %s, %s, 'Author', %s, 'OPEN', 'PCB', 0, 0, 'gone',
                        'canvas', 'user', 1, %s, %s, 'unpinned'
                    )
                    """,
                    (f"{project_id}_del", project_id, base_ts, base_ts, base_ts),
                )
        return ids

    def _route_patches(self, project=None):
        target = project or self.project
        return (
            patch.object(comments_api, "comments_store", self.store),
            patch.object(comments_api, "get_project_for_role_or_404", return_value=target),
            patch.object(comments_api, "_read_actor", return_value=ACTOR),
        )

    def _expected_page(self, *, status: str | None = None, limit: int | None = None, cursor: str | None = None) -> dict:
        full = self.store.get_comments_file(self.project_id, self.tempdir.name)
        paged = page_comments(
            full,
            project_id=self.project_id,
            status=status,
            limit=limit,
            cursor=cursor,
        )
        paged["comments"] = [comments_api.with_capabilities(c, ACTOR) for c in paged["comments"]]
        return paged

    def test_sql_pages_match_unpaginated_slice_across_filters_and_ties(self) -> None:
        self._seed_comments(self.project_id, 12, ties=True)
        p1, p2, p3 = self._route_patches()
        with p1, p2, p3:
            # Unfiltered walk to EOF
            cursor = None
            seen_ids: list[str] = []
            while True:
                params = {"limit": 3}
                if cursor is not None:
                    params["cursor"] = cursor
                resp = self.client.get(f"/api/projects/{self.project_id}/comments", params=params)
                self.assertEqual(resp.status_code, 200, resp.text)
                body = resp.json()
                expected = self._expected_page(limit=3, cursor=cursor)
                self.assertEqual(body, expected)
                seen_ids.extend(c["id"] for c in body["comments"])
                cursor = body.get("nextCursor")
                if not cursor:
                    break
            full_ids = [c["id"] for c in self.store.get_comments_file(self.project_id, self.tempdir.name)["comments"]]
            self.assertEqual(seen_ids, full_ids)
            self.assertEqual(len(seen_ids), 12)

            # Filtered walks (case-insensitive status matching + status-only without limit)
            for status in ("open", "OPEN", "resolved", "RESOLVED"):
                resp = self.client.get(f"/api/projects/{self.project_id}/comments", params={"status": status})
                self.assertEqual(resp.status_code, 200, resp.text)
                self.assertEqual(resp.json(), self._expected_page(status=status))
                self.assertNotIn("nextCursor", resp.json())

                cur = None
                while True:
                    params = {"status": status, "limit": 2}
                    if cur is not None:
                        params["cursor"] = cur
                    resp = self.client.get(f"/api/projects/{self.project_id}/comments", params=params)
                    self.assertEqual(resp.status_code, 200, resp.text)
                    body = resp.json()
                    self.assertEqual(body, self._expected_page(status=status, limit=2, cursor=cur))
                    cur = body.get("nextCursor")
                    if not cur:
                        break

            # limit larger than total count
            big = self.client.get(f"/api/projects/{self.project_id}/comments", params={"limit": 500})
            self.assertEqual(big.status_code, 200)
            self.assertEqual(big.json(), self._expected_page(limit=500))
            self.assertNotIn("nextCursor", big.json())

            # cursor past EOF returns empty list with no nextCursor
            past_eof_cursor = encode_cursor(f"comments:{self.project_id}:", 100)
            past = self.client.get(
                f"/api/projects/{self.project_id}/comments",
                params={"limit": 5, "cursor": past_eof_cursor},
            )
            self.assertEqual(past.status_code, 200)
            self.assertEqual(past.json(), self._expected_page(limit=5, cursor=past_eof_cursor))
            self.assertEqual(past.json()["comments"], [])
            self.assertNotIn("nextCursor", past.json())

    def test_cursor_alone_uses_default_limit(self) -> None:
        self._seed_comments(self.project_id, 105)
        p1, p2, p3 = self._route_patches()
        with p1, p2, p3:
            first_cursor = encode_cursor(f"comments:{self.project_id}:", 0)
            resp = self.client.get(
                f"/api/projects/{self.project_id}/comments",
                params={"cursor": first_cursor},
            )
            self.assertEqual(resp.status_code, 200)
            body = resp.json()
            self.assertEqual(len(body["comments"]), 100)
            self.assertEqual(body, self._expected_page(cursor=first_cursor))
            self.assertIn("nextCursor", body)

            rest = self.client.get(
                f"/api/projects/{self.project_id}/comments",
                params={"cursor": body["nextCursor"]},
            )
            self.assertEqual(rest.status_code, 200)
            self.assertEqual(len(rest.json()["comments"]), 5)
            self.assertEqual(rest.json(), self._expected_page(cursor=body["nextCursor"]))
            self.assertNotIn("nextCursor", rest.json())

    def test_empty_project_and_invalid_cursors(self) -> None:
        self._seed_comments(self.other_project_id, 5)
        p1, p2, p3 = self._route_patches()
        with p1, p2, p3:
            for params in ({"limit": 10}, {"status": "open", "limit": 10}):
                resp = self.client.get(f"/api/projects/{self.project_id}/comments", params=params)
                self.assertEqual(resp.status_code, 200)
                self.assertEqual(resp.json()["comments"], [])
                self.assertNotIn("nextCursor", resp.json())

            other_cursor = encode_cursor(f"comments:{self.other_project_id}:", 2)
            open_cursor = encode_cursor(f"comments:{self.project_id}:OPEN", 2)
            for params in (
                {"limit": 2, "cursor": "not-base64!"},
                {"limit": 2, "cursor": other_cursor},
                {"status": "resolved", "limit": 2, "cursor": open_cursor},
            ):
                bad = self.client.get(f"/api/projects/{self.project_id}/comments", params=params)
                self.assertEqual(bad.status_code, 400, params)
                self.assertEqual(bad.json()["code"], "invalid-cursor")

    def test_hydration_is_scoped_strictly_to_sliced_page_ids(self) -> None:
        self._seed_comments(self.project_id, 15)
        recorded_sql: list[tuple[str, tuple | None]] = []
        original_connect = self.store._connect

        class SpyConn:
            def __init__(self, inner):
                self._inner = inner

            def execute(self, query, params=None):
                recorded_sql.append((str(query), params))
                return self._inner.execute(query, params)

            def transaction(self):
                return self._inner.transaction()

        from contextlib import contextmanager

        @contextmanager
        def spy_connect():
            with original_connect() as conn:
                yield SpyConn(conn)

        decorated_reply_ids: list[str] = []
        decorated_social_ids: list[str] = []
        decorated_attachment_ids: list[str] = []
        decorated_tracker_ids: list[str] = []
        orig_social = comment_social.decorate
        orig_attach = comment_attachments.decorate
        orig_tracker = tracker_projections.attach_tracker_projections

        def spy_social(conn, project_id, comments):
            decorated_social_ids.extend(c["id"] for c in comments)
            return orig_social(conn, project_id, comments)

        def spy_attach(conn, project_id, comments):
            decorated_attachment_ids.extend(c["id"] for c in comments)
            return orig_attach(conn, project_id, comments)

        def spy_tracker(conn, project_id, comments, **kwargs):
            decorated_tracker_ids.extend(c["id"] for c in comments)
            return orig_tracker(conn, project_id, comments, **kwargs)

        p1, p2, p3 = self._route_patches()
        with (
            p1,
            p2,
            p3,
            patch.object(self.store, "_connect", side_effect=spy_connect),
            patch.object(self.store, "get_comments_file", side_effect=AssertionError("must not load full snapshot")),
            patch.object(comment_social, "decorate", side_effect=spy_social),
            patch.object(comment_attachments, "decorate", side_effect=spy_attach),
            patch.object(comments_store_service, "attach_tracker_projections", side_effect=spy_tracker),
        ):
            resp = self.client.get(f"/api/projects/{self.project_id}/comments", params={"limit": 3})
            self.assertEqual(resp.status_code, 200, resp.text)
            page_ids = [c["id"] for c in resp.json()["comments"]]
            self.assertEqual(len(page_ids), 3)

        self.assertEqual(decorated_social_ids, page_ids)
        self.assertEqual(decorated_attachment_ids, page_ids)
        self.assertEqual(decorated_tracker_ids, page_ids)

        tracked_thread_queries = 0
        for sql, params in recorded_sql:
            if "FROM comment_replies" in sql:
                self.assertIn("comment_id = ANY(%s)", sql)
                assert params is not None
                decorated_reply_ids.extend(params[1])
            elif "FROM comment_reactions" in sql:
                self.assertIn("comment_id = ANY(%s)", sql)
                assert params is not None
                self.assertEqual(list(params[1]), page_ids)
            elif "FROM comment_revisions" in sql:
                self.assertIn("target_id = ANY(%s)", sql)
                assert params is not None
                expected_targets = set(page_ids) | {f"{cid}_r0" for cid in page_ids}
                self.assertEqual(set(params[1]), expected_targets)
            elif "FROM tracked_threads" in sql:
                tracked_thread_queries += 1
                self.assertIn("comment_id = ANY(%s)", sql)
                assert params is not None
                self.assertEqual(list(params[0]), page_ids)

        self.assertEqual(tracked_thread_queries, 1)
        self.assertEqual(decorated_reply_ids, page_ids)

    def test_unpaginated_route_still_calls_get_comments_file(self) -> None:
        self._seed_comments(self.project_id, 4)
        p1, p2, p3 = self._route_patches()
        with (
            p1,
            p2,
            p3,
            patch.object(self.store, "get_comments_page", side_effect=AssertionError("must not call paged path")),
        ):
            resp = self.client.get(f"/api/projects/{self.project_id}/comments")
            self.assertEqual(resp.status_code, 200)
            self.assertEqual(len(resp.json()["comments"]), 4)

    def test_revision_with_limit_resolves_only_page_and_preserves_etag_and_422(self) -> None:
        self._seed_comments(self.project_id, 6)
        resolved_ids: list[str] = []

        def fake_resolve(project, comments, displayed, bindings, **kwargs):
            resolved_ids.extend(c["id"] for c in comments)
            return comments

        p1, p2, p3 = self._route_patches()
        with (
            p1,
            p2,
            p3,
            patch.object(comments_api, "resolve_displayed_bindings", side_effect=fake_resolve),
            patch.object(comments_api, "validate_displayed_revision", return_value=REV_A),
        ):
            first = self.client.get(f"/api/projects/{self.project_id}/comments", params={"revision": REV_A, "limit": 2})
            self.assertEqual(first.status_code, 200)
            page_ids = [c["id"] for c in first.json()["comments"]]
            self.assertEqual(resolved_ids, page_ids)
            self.assertEqual(len(page_ids), 2)

            # ETag matches 304 for identical page + revision
            not_mod = self.client.get(
                f"/api/projects/{self.project_id}/comments",
                params={"revision": REV_A, "limit": 2},
                headers={"If-None-Match": first.headers["etag"]},
            )
            self.assertEqual(not_mod.status_code, 304)

            # ETag differs from unpaged and from next page
            cursor = first.json()["nextCursor"]
            second = self.client.get(
                f"/api/projects/{self.project_id}/comments",
                params={"revision": REV_A, "limit": 2, "cursor": cursor},
            )
            self.assertEqual(second.status_code, 200)
            self.assertNotEqual(first.headers["etag"], second.headers["etag"])

            # Empty page past EOF with unknown revision still returns 422
            past = encode_cursor(f"comments:{self.project_id}:", 99)
            with patch.object(
                comments_api,
                "resolve_displayed_bindings",
                side_effect=comment_anchor_service.AnchorValidationError("unknown revision"),
            ):
                bad_rev = self.client.get(
                    f"/api/projects/{self.project_id}/comments",
                    params={"revision": REV_A, "limit": 2, "cursor": past},
                )
            self.assertEqual(bad_rev.status_code, 422)

    def test_etag_matches_page_key_format_for_unfiltered_and_filtered(self) -> None:
        self._seed_comments(self.project_id, 5)
        p1, p2, p3 = self._route_patches()
        with p1, p2, p3:
            resp = self.client.get(f"/api/projects/{self.project_id}/comments", params={"status": "open", "limit": 2})
            self.assertEqual(resp.status_code, 200)
            cursor = resp.json()["cursor"]
            actor_key = comments_api._actor_etag_key(ACTOR, VIEWER)
            tracker_fp = self.store.get_tracker_policy_fingerprint(self.project_id)
            expected_etag = comments_api._comments_etag(
                self.project_id, cursor, actor_key, revision=None, tracker_fingerprint=tracker_fp + "2||open",
            )
            self.assertEqual(resp.headers["etag"], expected_etag)
            self.assertEqual(
                hashlib.sha256(
                    "|".join([self.project_id, str(cursor), actor_key, "", tracker_fp + "2||open"]).encode("utf-8")
                ).hexdigest()[:24],
                resp.headers["etag"].split("-")[-1].strip('"'),
            )

    def test_crafted_bool_and_overflow_cursors_and_wildcard_inm(self) -> None:
        self._seed_comments(self.project_id, 5)
        scope = f"comments:{self.project_id}:"
        crafted = [
            "not-base64!",
            encode_cursor(scope, True),
            encode_cursor(scope, False),
            encode_cursor(scope, MAX_OFFSET + 1),
            encode_cursor(scope, 1 << 70),
        ]
        p1, p2, p3 = self._route_patches()
        with p1, p2, p3:
            # Verify the project is bootstrapped so the If-None-Match fast path is active.
            self.assertIsNotNone(self.store.get_etag_state_if_bootstrapped(self.project_id))
            for bad_cursor in crafted:
                for headers in ({}, {"If-None-Match": "*"}):
                    resp = self.client.get(
                        f"/api/projects/{self.project_id}/comments",
                        params={"limit": 2, "cursor": bad_cursor},
                        headers=headers,
                    )
                    self.assertEqual(resp.status_code, 400, (bad_cursor, headers, resp.text))
                    self.assertEqual(resp.json()["code"], "invalid-cursor")

    def test_get_comments_page_validates_bounds_and_handles_offset_without_limit(self) -> None:
        all_ids = self._seed_comments(self.project_id, 6)
        for bad_limit in (0, -1, True, False, MAX_OFFSET, MAX_OFFSET + 1):
            with self.assertRaises(ValueError, msg=f"limit={bad_limit!r}"):
                self.store.get_comments_page(self.project_id, self.tempdir.name, limit=bad_limit)  # type: ignore[arg-type]
        for bad_offset in (-1, True, False, MAX_OFFSET + 1):
            with self.assertRaises(ValueError, msg=f"offset={bad_offset!r}"):
                self.store.get_comments_page(self.project_id, self.tempdir.name, offset=bad_offset)  # type: ignore[arg-type]

        tail, has_more = self.store.get_comments_page(self.project_id, self.tempdir.name, limit=None, offset=3)
        self.assertFalse(has_more)
        self.assertEqual([c["id"] for c in tail["comments"]], all_ids[3:])

    def test_status_pagination_partial_index_exists_and_is_idempotent(self) -> None:
        with self.store._connect() as conn:
            comments_schema_migrations._m103_comments_project_status_live_index(conn)
            comments_schema_migrations._m103_comments_project_status_live_index(conn)
            conn.commit()
            row = conn.execute(
                """
                SELECT indexdef
                FROM pg_indexes
                WHERE schemaname = %s AND tablename = 'comments' AND indexname = 'idx_comments_project_status_live'
                """,
                (self.store.schema,),
            ).fetchone()
        self.assertIsNotNone(row)
        indexdef = row["indexdef"]
        self.assertIn("upper(status)", indexdef)
        self.assertIn("timestamp", indexdef)
        self.assertIn("WHERE", indexdef)


if __name__ == "__main__":
    unittest.main()
