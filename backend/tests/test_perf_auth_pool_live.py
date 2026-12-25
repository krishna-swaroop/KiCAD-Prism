"""Regression tests for auth dispatch, single-checkout sessions, idle-aware pool
checks, topic-filtered event broker, comment broker/socket idle behavior,
ops stats batching, and gzip content-type exclusions.
"""

from __future__ import annotations

import asyncio
from datetime import datetime, timezone
import gzip
import os
import sys
import unittest
import uuid
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import MagicMock, patch

from fastapi import HTTPException
from starlette.applications import Starlette
from starlette.middleware.gzip import GZipMiddleware
from starlette.responses import Response
from starlette.routing import Route
from starlette.testclient import TestClient

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.api import comment_live as comment_live_api  # noqa: E402
from app.core import security  # noqa: E402
from app.core.config import settings  # noqa: E402
from app.core.gzip_config import (  # noqa: E402
    GZIP_COMPRESS_LEVEL,
    GZIP_EXCLUDED_CONTENT_TYPES,
    GZIP_MINIMUM_SIZE,
)
from app.services import (  # noqa: E402
    access_service,
    agent_auth_service,
    mcp_auth_service,
    provider_auth_service,
    service_client_service,
    session_store_service,
)
from app.services.catalog.provider_tokens import CatalogProviderTokens  # noqa: E402
from app.services import comment_live_broker as comment_broker_module  # noqa: E402
from app.services.comment_live_broker import CommentLiveBroker  # noqa: E402
from app.services.event_live_broker import EventLiveBroker, _parse_notification  # noqa: E402
from app.services.ops import stats as ops_stats  # noqa: E402
from app.services.postgres_database import PostgresDatabase, database  # noqa: E402

DATABASE_URL = os.environ.get("PRISM_DATABASE_URL", "").strip()
SECRET = "test-secret-at-least-32-characters-long-x"


class _ReadOnlyRevocationConn:
    """Fails if any write SQL (DELETE/INSERT/UPDATE) is issued on a read check."""

    def __init__(self, rows: dict[str, int]) -> None:
        self.rows = dict(rows)
        self.statements: list[str] = []

    def execute(self, sql: str, params=()):
        statement = " ".join(sql.split()).upper()
        self.statements.append(statement)
        if statement.startswith("DELETE FROM OAUTH_REVOKED_TOKENS WHERE EXP <= %S"):
            cutoff = params[0]
            before = len(self.rows)
            self.rows = {jti: exp for jti, exp in self.rows.items() if exp > cutoff}
            return SimpleNamespace(rowcount=before - len(self.rows))
        if statement.startswith("INSERT INTO OAUTH_REVOKED_TOKENS"):
            self.rows[params[0]] = params[1]
            return SimpleNamespace(rowcount=1)
        if statement.startswith("SELECT 1 FROM OAUTH_REVOKED_TOKENS WHERE JTI = %S"):
            hit = {"1": 1} if params[0] in self.rows else None
            return SimpleNamespace(fetchone=lambda: hit)
        raise AssertionError(f"unexpected SQL: {statement}")


class RevocationReadOnlyTests(unittest.TestCase):
    def test_is_token_revoked_is_strictly_read_only(self) -> None:
        conn = _ReadOnlyRevocationConn({"revoked-jti": 9999, "expired-jti": 10})
        self.assertTrue(CatalogProviderTokens.is_token_revoked(conn, "revoked-jti", now=100))
        self.assertFalse(CatalogProviderTokens.is_token_revoked(conn, "live-jti", now=100))
        self.assertTrue(all(stmt.startswith("SELECT ") for stmt in conn.statements))
        # Expired row was NOT deleted during read checks.
        self.assertIn("expired-jti", conn.rows)

    def test_add_revoked_token_prunes_expired_entries_on_write(self) -> None:
        conn = _ReadOnlyRevocationConn({"expired-jti": 50, "still-valid": 200})
        CatalogProviderTokens.add_revoked_token(conn, "new-jti", 300, now=100)
        self.assertNotIn("expired-jti", conn.rows)
        self.assertIn("still-valid", conn.rows)
        self.assertIn("new-jti", conn.rows)


class V1TokenDispatchTests(unittest.TestCase):
    def _token(self, token_type: str, **extra) -> str:
        payload = {
            "type": token_type,
            "email": "u@example.test",
            "name": "User",
            "role": "designer",
            "scope": "api:read",
            "jti": f"jti-{token_type}",
            "exp": provider_auth_service._now() + 120,
            **extra,
        }
        return provider_auth_service._encode_payload(payload)

    def test_provider_token_dispatches_directly_without_calling_agent_or_mcp(self) -> None:
        current = {"user_id": "u1", "email": "u@example.test", "name": "User", "picture": ""}
        with patch.object(settings, "SESSION_SECRET", SECRET), patch.object(
            agent_auth_service, "validate_agent_token", side_effect=AssertionError("agent must not run")
        ), patch.object(
            mcp_auth_service, "validate_access_token", side_effect=AssertionError("mcp must not run")
        ), patch.object(
            service_client_service, "validate_service_access_token", side_effect=AssertionError("service must not run")
        ), patch.object(
            provider_auth_service, "_is_token_revoked", return_value=False
        ) as revoked_check, patch.object(
            access_service, "get_user_and_role_by_email", return_value=(current, "designer")
        ):
            token = self._token("access", scope="remote_symbols.read", client_id="kicad-prism-kicad")
            caller = security._resolve_bearer_user(token)

        self.assertEqual(caller.auth_type, "kicad_provider")
        revoked_check.assert_called_once_with("jti-access")

    def test_mcp_token_dispatches_directly_without_calling_agent_or_provider(self) -> None:
        current = {"user_id": "u1", "email": "u@example.test", "name": "User", "picture": ""}
        with patch.object(settings, "SESSION_SECRET", SECRET), patch.object(
            settings, "PUBLIC_BASE_URL", "https://prism.example.test"
        ), patch.object(
            agent_auth_service, "validate_agent_token", side_effect=AssertionError("agent must not run")
        ), patch.object(
            provider_auth_service, "validate_access_token", side_effect=AssertionError("provider must not run")
        ), patch.object(
            service_client_service, "validate_service_access_token", side_effect=AssertionError("service must not run")
        ), patch.object(
            provider_auth_service, "_is_token_revoked", return_value=False
        ) as revoked_check, patch.object(
            mcp_auth_service, "_grant_is_live", return_value=True
        ), patch.object(
            mcp_auth_service, "_touch_grant"
        ), patch.object(
            access_service, "get_user_and_role_by_email", return_value=(current, "designer")
        ):
            token = self._token("mcp", aud="https://prism.example.test/mcp", grant="mcpg_123")
            caller = security._resolve_bearer_user(token)

        self.assertEqual(caller.auth_type, "mcp")
        revoked_check.assert_called_once_with("jti-mcp")

    def test_non_bearer_v1_token_types_fail_closed_with_zero_db_checks(self) -> None:
        with patch.object(settings, "SESSION_SECRET", SECRET), patch.object(
            provider_auth_service, "_is_token_revoked", side_effect=AssertionError("DB must not be hit")
        ):
            for forbidden_type in ("refresh", "bootstrap", "provider_oidc_state", "unknown"):
                with self.subTest(token_type=forbidden_type):
                    token = self._token(forbidden_type)
                    with self.assertRaises(HTTPException) as ctx:
                        security._resolve_bearer_user(token)
                    self.assertEqual(ctx.exception.status_code, 401)

    def test_forged_or_expired_v1_token_fails_closed_with_zero_db_checks(self) -> None:
        with patch.object(settings, "SESSION_SECRET", SECRET), patch.object(
            provider_auth_service, "_is_token_revoked", side_effect=AssertionError("DB must not be hit")
        ):
            expired = self._token("access", exp=provider_auth_service._now() - 10)
            for bad in (expired, "v1.eyJ0eXBlIjoiYWNjZXNzIn0.bad-signature"):
                with self.assertRaises(HTTPException) as ctx:
                    security._resolve_bearer_user(bad)
                self.assertEqual(ctx.exception.status_code, 401)


class IdleAwarePoolCheckTests(unittest.TestCase):
    def test_active_connection_skips_ping_and_idle_or_broken_connection_pings(self) -> None:
        db = PostgresDatabase()
        ping = MagicMock()
        db._ping_connection = ping

        class _Conn:
            closed = False
            broken = False

        conn = _Conn()
        clock = [100.0]
        with patch("app.services.postgres_database.time.monotonic", side_effect=lambda: clock[0]):
            db._mark_connection_active(conn)
            # Active (10s later < 30s threshold): 0 pings
            clock[0] = 110.0
            db._check_connection_if_idle(conn)
            self.assertEqual(ping.call_count, 0)

            # Idle (45s later >= 30s threshold): 1 ping + refreshes timestamp
            clock[0] = 145.0
            db._check_connection_if_idle(conn)
            self.assertEqual(ping.call_count, 1)

            # Immediately active again (5s later): 0 additional pings
            clock[0] = 150.0
            db._check_connection_if_idle(conn)
            self.assertEqual(ping.call_count, 1)

            # Broken connection always pings even when recently active
            conn.broken = True
            clock[0] = 151.0
            db._check_connection_if_idle(conn)
            self.assertEqual(ping.call_count, 2)


class EventLiveBrokerTopicTests(unittest.TestCase):
    def test_parse_notification_handles_json_and_legacy_payloads(self) -> None:
        self.assertEqual(
            _parse_notification('{"id":7,"topic":"project:a","projectId":"a"}'),
            ("project:a", "a"),
        )
        self.assertEqual(_parse_notification(""), (None, None))
        self.assertEqual(_parse_notification("42"), (None, None))
        self.assertEqual(_parse_notification("not-json"), (None, None))

    def test_topic_filtered_wake_and_broadcast_fallback(self) -> None:
        broker = EventLiveBroker()
        q_a = broker.subscribe(topics=["project:A"])
        q_b = broker.subscribe(topics=["project:B"])
        q_wild = broker.subscribe(topics=None)
        q_prefix = broker.subscribe(topics=["project:*"])
        q_none = broker.subscribe(topics=())

        broker.wake(topic="project:A", project_id="A")
        self.assertEqual(q_a.qsize(), 1)
        self.assertEqual(q_b.qsize(), 0)
        self.assertEqual(q_wild.qsize(), 1)
        self.assertEqual(q_prefix.qsize(), 1)
        self.assertEqual(q_none.qsize(), 0)

        # Drain and test set_topics + empty/broadcast fallback
        for q in (q_a, q_wild, q_prefix):
            q.get_nowait()
        broker.set_topics(q_b, ["project:A"])
        broker.wake(topic="project:A", project_id="A")
        self.assertEqual(q_b.qsize(), 1)

        for q in (q_a, q_b, q_wild, q_prefix):
            q.get_nowait()
        broker.wake()  # broadcast fallback
        for q in (q_a, q_b, q_wild, q_prefix, q_none):
            self.assertEqual(q.qsize(), 1)

        for q in (q_a, q_b, q_wild, q_prefix, q_none):
            broker.unsubscribe(q)
        self.assertEqual(broker._subscribers, set())
        self.assertEqual(broker._wildcard_subscribers, set())
        self.assertEqual(dict(broker._topic_subscribers), {})
        self.assertEqual(dict(broker._prefix_subscribers), {})


class CommentLiveIdleBehaviorTests(unittest.IsolatedAsyncioTestCase):
    async def test_broker_skips_polling_when_listen_is_ready(self) -> None:
        broker = CommentLiveBroker()

        async def ready_listener() -> None:
            broker.ready.set()
            await asyncio.Event().wait()

        with patch.object(broker, "_listen", new=ready_listener), patch.object(
            comment_broker_module, "_project_cursor", return_value=1
        ) as read_cursor, patch.object(comment_broker_module, "_PROJECT_REPLAY_CHECK_SECONDS", 0.01):
            broker.start()
            await broker.ready.wait()
            queue = broker.subscribe("project-a")
            try:
                await asyncio.sleep(0.06)
                self.assertEqual(read_cursor.call_count, 0)
                self.assertTrue(queue.empty())
            finally:
                await broker.stop()

    async def test_socket_access_recheck_timeout_does_not_re_read_without_wake(self) -> None:
        disconnect_gate = asyncio.Event()

        class _Socket:
            def __init__(self) -> None:
                self.accepted = False
                self.closed: int | None = None
                self.frames: list[dict] = []

            async def accept(self) -> None:
                self.accepted = True

            async def close(self, code: int) -> None:
                self.closed = code

            async def send_json(self, frame: dict) -> None:
                self.frames.append(frame)

            async def receive(self) -> dict:
                await disconnect_gate.wait()
                return {"type": "websocket.disconnect"}

        socket = _Socket()
        access_calls = 0

        async def fake_access(_ws, _project_id) -> bool:
            nonlocal access_calls
            access_calls += 1
            if access_calls >= 3:
                disconnect_gate.set()
            return True

        with patch.object(comment_live_api, "_ACCESS_RECHECK_SECONDS", 0.02), patch.object(
            comment_live_api, "_check_socket_access", side_effect=fake_access
        ), patch.object(
            comment_live_api, "_read_batch", return_value={"cursor": 0, "changes": [], "hasMore": False}
        ) as read_batch:
            await asyncio.wait_for(comment_live_api.live_comments(socket, "project-idle", 0), timeout=2.0)

        # Initial connect access check + at least 2 recheck timeouts, yet _read_batch ran ONLY ONCE (on connect).
        self.assertGreaterEqual(access_calls, 3)
        self.assertEqual(read_batch.call_count, 1)


class GzipConfigExclusionTests(unittest.TestCase):
    def test_binary_and_zstd_types_are_excluded_from_gzip(self) -> None:
        self.assertIn("application/pdf", GZIP_EXCLUDED_CONTENT_TYPES)
        self.assertNotIn("model/gltf-binary", GZIP_EXCLUDED_CONTENT_TYPES)
        self.assertIn("application/zstd", GZIP_EXCLUDED_CONTENT_TYPES)

        payload = b"A" * 4096
        app = Starlette(
            routes=[
                Route("/glb", lambda _req: Response(payload, media_type="model/gltf-binary")),
                Route("/zst", lambda _req: Response(payload, media_type="application/zstd")),
                Route("/json", lambda _req: Response(payload, media_type="application/json")),
            ]
        )
        app.add_middleware(
            GZipMiddleware,
            minimum_size=GZIP_MINIMUM_SIZE,
            compresslevel=GZIP_COMPRESS_LEVEL,
            exclude_content_types=GZIP_EXCLUDED_CONTENT_TYPES,
        )
        client = TestClient(app)
        headers = {"Accept-Encoding": "gzip"}
        with client.stream("GET", "/glb", headers=headers) as glb_gzip:
            wire_glb = b"".join(glb_gzip.iter_raw())
            self.assertEqual(glb_gzip.headers.get("content-encoding"), "gzip")
            self.assertIn("accept-encoding", (glb_gzip.headers.get("vary") or "").lower())
            self.assertLess(len(wire_glb), len(payload))
            self.assertEqual(gzip.decompress(wire_glb), payload)

        with client.stream("GET", "/glb", headers={"Accept-Encoding": "identity"}) as glb_plain:
            raw_glb = b"".join(glb_plain.iter_raw())
            self.assertIsNone(glb_plain.headers.get("content-encoding"))
            self.assertEqual(raw_glb, payload)

        with client.stream("GET", "/glb", headers={"Accept-Encoding": ""}) as glb_no_header:
            raw_glb_no_header = b"".join(glb_no_header.iter_raw())
            self.assertIsNone(glb_no_header.headers.get("content-encoding"))
            self.assertEqual(raw_glb_no_header, payload)

        self.assertIsNone(client.get("/zst", headers=headers).headers.get("content-encoding"))
        self.assertEqual(client.get("/json", headers=headers).headers.get("content-encoding"), "gzip")


@unittest.skipUnless(DATABASE_URL, "PRISM_DATABASE_URL is required for Postgres integration tests")
class SingleCheckoutSessionAndOpsBatchPostgresTests(unittest.TestCase):
    def test_session_resolution_uses_single_checkout_and_respects_role_rules(self) -> None:
        session_store_service.initialize_session_store()
        access_service.initialize_role_store()
        email = f"single-checkout-{uuid.uuid4().hex[:10]}@example.test"
        user = access_service.upsert_user(email=email, name="Single Checkout")
        access_service.upsert_user_role(email, "qa", updated_by=email)
        session_id, _ = session_store_service.create_session(
            email=email, name="Single Checkout", picture="", user_id=user["user_id"]
        )
        self.addCleanup(self._cleanup_user, email, session_id)

        checkouts = 0
        orig_connection = database.connection
        orig_read = database.read_connection

        from contextlib import contextmanager

        @contextmanager
        def counting_connection():
            nonlocal checkouts
            checkouts += 1
            with orig_connection() as conn:
                yield conn

        @contextmanager
        def counting_read_connection():
            nonlocal checkouts
            checkouts += 1
            with orig_read() as conn:
                yield conn

        with patch.object(database, "connection", counting_connection), patch.object(
            database, "read_connection", counting_read_connection
        ), patch.object(
            access_service,
            "_load_explicit_user_role",
            side_effect=AssertionError("second role query must not execute"),
        ):
            resolved = security._resolve_session_user(session_id)

        self.assertEqual(checkouts, 1)
        self.assertEqual(resolved.email, email)
        self.assertEqual(resolved.role, "qa")

        # Bootstrap admin overrides explicit role without extra queries
        with patch.object(settings, "BOOTSTRAP_ADMIN_USERS_STR", email), patch.object(
            access_service, "_load_explicit_user_role", side_effect=AssertionError("no extra query")
        ):
            self.assertEqual(security._resolve_session_user(session_id).role, "admin")

        # Removing explicit role falls back to DEFAULT_VIEWER_DOMAINS or raises 403
        access_service.delete_user_role(email, updated_by=email)
        with patch.object(settings, "DEFAULT_VIEWER_DOMAINS_STR", "example.test"):
            self.assertEqual(security._resolve_session_user(session_id).role, "viewer")
        with patch.object(settings, "DEFAULT_VIEWER_DOMAINS_STR", ""):
            with self.assertRaises(HTTPException) as ctx:
                security._resolve_session_user(session_id)
            self.assertEqual(ctx.exception.status_code, 403)

    def _cleanup_user(self, email: str, session_id: str) -> None:
        session_store_service.revoke_session(session_id)
        with database.connection() as conn:
            conn.execute("SET search_path TO workspace, public")
            conn.execute("DELETE FROM user_sessions WHERE email = %s", (email,))
            conn.execute("DELETE FROM user_roles WHERE email = %s", (email,))
            conn.execute("DELETE FROM users WHERE email = %s", (email,))
            conn.commit()

    def test_ops_stats_write_batches_routes_counters_and_requests(self) -> None:
        from app.services.workspace_schema_migrations import WORKSPACE_LEDGER

        WORKSPACE_LEDGER.migrate(database.connection)
        tag = f"batch-{uuid.uuid4().hex[:8]}"
        minute = 1700000040
        now = datetime.now(timezone.utc)
        routes = {
            (minute, "GET", f"/test/{tag}/a"): [2, 0, 0, [1] + [0] * len(ops_stats.BUCKETS_MS)],
            (minute, "POST", f"/test/{tag}/b"): [1, 1, 0, [0, 1] + [0] * (len(ops_stats.BUCKETS_MS) - 1)],
        }
        counters = {(minute, f"cnt.{tag}.1"): 3, (minute, f"cnt.{tag}.2"): 5}
        requests = [
            {
                "request_id": f"{tag}-{i}",
                "at": now,
                "method": "GET",
                "route": f"/test/{tag}",
                "status": 200,
                "duration_ms": 5.0,
                "db_ms": 1.0,
            }
            for i in range(25)
        ]

        try:
            ops_stats._write(routes, counters, requests)
            with database.connection() as conn:
                conn.execute("SET search_path TO workspace, public")
                req_count = conn.execute(
                    "SELECT COUNT(*) AS c FROM ws_ops_requests WHERE request_id LIKE %s",
                    (f"{tag}-%",),
                ).fetchone()["c"]
                cnt_sum = conn.execute(
                    "SELECT SUM(value) AS s FROM ws_ops_counters WHERE name LIKE %s",
                    (f"cnt.{tag}.%",),
                ).fetchone()["s"]
                route_sum = conn.execute(
                    "SELECT SUM(count) AS s FROM ws_ops_route_stats WHERE route LIKE %s",
                    (f"/test/{tag}/%",),
                ).fetchone()["s"]
            self.assertEqual(int(req_count), 25)
            self.assertEqual(int(cnt_sum), 8)
            self.assertEqual(int(route_sum), 3)
        finally:
            with database.connection() as conn:
                conn.execute("SET search_path TO workspace, public")
                conn.execute("DELETE FROM ws_ops_requests WHERE request_id LIKE %s", (f"{tag}-%",))
                conn.execute("DELETE FROM ws_ops_counters WHERE name LIKE %s", (f"cnt.{tag}.%",))
                conn.execute("DELETE FROM ws_ops_route_stats WHERE route LIKE %s", (f"/test/{tag}/%",))
                conn.commit()


if __name__ == "__main__":
    unittest.main()
