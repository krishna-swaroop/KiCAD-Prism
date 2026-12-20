"""What a request pays the database for before its handler runs (perf finding A1).

* A pooled connection opens on the ``workspace`` schema, so a store working there
  sends no ``SET search_path``; a store on another path moves a connection and
  the next checkout moves it back, on a fresh connection, a reused one and one
  the pool replaced.
* A lookup runs on a read-only checkout: no transaction, no commit, and a
  statement that could write is refused.
* The session lookup and the project lookup of a ``GET /projects/{id}...`` share
  one checkout, and everyone sees what they saw before: the role matrix of the
  project routes is the same with and without the read-ahead.
"""

from __future__ import annotations

import os
import sys
import unittest
import uuid
from pathlib import Path
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

import psycopg  # noqa: E402
from fastapi import HTTPException  # noqa: E402
from psycopg import pq  # noqa: E402

from app.core import request_context  # noqa: E402
from app.core.config import settings  # noqa: E402
from app.core.security import AuthenticatedUser  # noqa: E402
from app.core.session import SESSION_COOKIE_NAME, create_session_token  # noqa: E402
from app.services.postgres_database import (  # noqa: E402
    DEFAULT_SEARCH_PATH,
    PostgresDatabase,
    ReadOnlyCheckoutError,
    database,
    pool_connection_kwargs,
)

DATABASE_URL = os.environ.get("PRISM_DATABASE_URL", "").strip()
SECRET = "test-secret-at-least-32-characters-long-x"
COMMENTS_PATH = '"comments", public'


def schemas(connection) -> list[str]:
    """The schemas on the connection's ``search_path``, in order."""
    row = connection.execute("SHOW search_path").fetchone()
    return [part.strip().strip('"') for part in row["search_path"].split(",")]


class ConnectionOptionTests(unittest.TestCase):
    def test_the_default_path_is_a_connection_option_after_any_the_dsn_carries(self) -> None:
        plain = pool_connection_kwargs("postgresql://u@h/db")
        self.assertEqual(plain["options"], "-c search_path=workspace,public")

        carried = pool_connection_kwargs("postgresql://u@h/db?options=-c%20statement_timeout%3D5s")
        self.assertEqual(carried["options"], "-c statement_timeout=5s -c search_path=workspace,public")

    def test_the_shared_connection_defaults_stay_with_the_other_connections(self) -> None:
        # The live-event listeners use the same defaults and must not inherit the pool's cursor.
        from app.services.postgres_database import connection_kwargs

        self.assertNotIn("options", connection_kwargs("postgresql://u@h/db"))
        self.assertNotIn("cursor_factory", connection_kwargs("postgresql://u@h/db"))


@unittest.skipUnless(DATABASE_URL, "PRISM_DATABASE_URL is required for Postgres integration tests")
class SearchPathTests(unittest.TestCase):
    def setUp(self) -> None:
        # One connection, so every checkout is a reuse of the same session.
        for name, value in (("PRISM_DATABASE_POOL_MIN_SIZE", 1), ("PRISM_DATABASE_POOL_MAX_SIZE", 1)):
            patcher = patch.object(settings, name, value)
            patcher.start()
            self.addCleanup(patcher.stop)
        self.db = PostgresDatabase()
        self.addCleanup(self.db.close)

    def statements(self):
        """Record what Python code sends on a connection (not the BEGIN and COMMIT psycopg adds)."""
        sent: list[str] = []
        original = psycopg.Cursor.execute

        def record(cursor, query, *args, **kwargs):
            sent.append(" ".join(str(query).split()))
            return original(cursor, query, *args, **kwargs)

        patcher = patch.object(psycopg.Cursor, "execute", record)
        patcher.start()
        self.addCleanup(patcher.stop)
        return sent

    def test_a_fresh_connection_is_on_the_workspace_schema_without_a_statement_for_it(self) -> None:
        sent = self.statements()
        with self.db.connection() as connection:
            sent.clear()
            connection.execute("SELECT 1")
            self.assertEqual(sent, ["SELECT 1"])
        with self.db.connection() as connection:
            self.assertEqual(schemas(connection), ["workspace", "public"])

    def test_a_reused_connection_is_moved_back_after_another_store_moved_it(self) -> None:
        with self.db.connection(COMMENTS_PATH) as connection:
            self.assertEqual(schemas(connection), ["comments", "public"])
            pid = connection.info.backend_pid
        with self.db.read_connection() as connection:
            self.assertEqual(connection.info.backend_pid, pid)
            self.assertEqual(schemas(connection), ["workspace", "public"])
        with self.db.connection() as connection:
            self.assertEqual(schemas(connection), ["workspace", "public"])

    def test_a_store_that_sets_its_own_path_by_hand_does_not_leak_it(self) -> None:
        with self.db.connection() as connection:
            connection.execute("SET search_path TO comments, public")
            connection.commit()
            pid = connection.info.backend_pid
        with self.db.connection() as connection:
            self.assertEqual(connection.info.backend_pid, pid)
            self.assertEqual(schemas(connection), ["workspace", "public"])

    def test_a_rolled_back_change_of_path_does_not_decide_the_next_checkout(self) -> None:
        with self.assertRaises(RuntimeError):
            with self.db.connection(COMMENTS_PATH):
                raise RuntimeError("the checkout fails after the path was moved")
        with self.db.connection() as connection:
            self.assertEqual(schemas(connection), ["workspace", "public"])
        with self.assertRaises(RuntimeError):
            with self.db.connection() as connection:
                connection.execute("SET search_path TO comments, public")
                raise RuntimeError("rolled back")
        with self.db.connection() as connection:
            self.assertEqual(schemas(connection), ["workspace", "public"])

    def test_a_connection_the_pool_replaced_is_on_the_workspace_schema(self) -> None:
        with self.db.connection(COMMENTS_PATH) as connection:
            before = connection.info.backend_pid
            connection.close()  # the pool throws a closed connection away and opens another
        with self.db.connection() as connection:
            self.assertNotEqual(connection.info.backend_pid, before)
            self.assertEqual(schemas(connection), ["workspace", "public"])
            self.assertEqual(connection.search_path, DEFAULT_SEARCH_PATH)

    def test_reading_the_path_does_not_make_the_next_checkout_move_it(self) -> None:
        with self.db.connection() as connection:
            connection.execute("SHOW search_path").fetchone()
            connection.execute("SELECT current_setting('search_path')").fetchone()
        sent = self.statements()
        with self.db.connection() as connection:
            connection.execute("SELECT 1")
        self.assertEqual(sent, ["SELECT 1"])


@unittest.skipUnless(DATABASE_URL, "PRISM_DATABASE_URL is required for Postgres integration tests")
class ReadOnlyCheckoutTests(unittest.TestCase):
    def setUp(self) -> None:
        for name, value in (("PRISM_DATABASE_POOL_MIN_SIZE", 1), ("PRISM_DATABASE_POOL_MAX_SIZE", 1)):
            patcher = patch.object(settings, name, value)
            patcher.start()
            self.addCleanup(patcher.stop)
        self.db = PostgresDatabase()
        self.addCleanup(self.db.close)
        with self.db.connection() as connection:
            connection.execute("CREATE TEMP TABLE read_only_probe (n integer)")
            connection.execute("INSERT INTO read_only_probe VALUES (1)")

    def test_a_lookup_leaves_no_transaction_and_commits_nothing(self) -> None:
        with self.db.read_connection() as connection:
            self.assertEqual(connection.execute("SELECT 1 AS one").fetchone(), {"one": 1})
            self.assertEqual(connection.info.transaction_status, pq.TransactionStatus.IDLE)
            self.assertTrue(connection.autocommit)
        with self.db.connection() as connection:
            # Handed back as every other checkout expects it.
            self.assertFalse(connection.autocommit)
            self.assertFalse(connection.read_only_checkout)

    def test_no_pooled_connection_is_left_idle_in_a_transaction_by_a_lookup(self) -> None:
        with self.db.read_connection() as connection:
            connection.execute("SELECT 1")
            pid = connection.info.backend_pid
        with psycopg.connect(self.dsn(), autocommit=True) as monitor:
            row = monitor.execute("SELECT state FROM pg_stat_activity WHERE pid = %s", (pid,)).fetchone()
        self.assertEqual(row[0], "idle")

    def dsn(self) -> str:
        from app.services.postgres_database import postgres_dsn

        return postgres_dsn()

    def test_a_statement_that_could_write_is_refused_and_nothing_changes(self) -> None:
        writes = [
            "INSERT INTO read_only_probe VALUES (2)",
            "UPDATE read_only_probe SET n = 5",
            "DELETE FROM read_only_probe",
            "TRUNCATE read_only_probe",
            "CREATE TABLE sneaky (n integer)",
            "DROP TABLE read_only_probe",
            "WITH gone AS (DELETE FROM read_only_probe RETURNING n) SELECT n FROM gone",
            "SELECT n FROM read_only_probe FOR UPDATE",
            "SELECT nextval('some_sequence')",
            "SELECT 1; DELETE FROM read_only_probe",
            "SET search_path TO public",
            "COMMIT",
        ]
        with self.db.read_connection() as connection:
            for statement in writes:
                with self.subTest(statement=statement), self.assertRaises(ReadOnlyCheckoutError):
                    connection.execute(statement)
            with self.assertRaises(ReadOnlyCheckoutError):
                connection.cursor().executemany("INSERT INTO read_only_probe VALUES (%s)", [(3,)])
        with self.db.connection() as connection:
            self.assertEqual(connection.execute("SELECT n FROM read_only_probe").fetchall(), [{"n": 1}])

    def test_reads_of_every_shape_the_lookups_use_are_allowed(self) -> None:
        with self.db.read_connection() as connection:
            for statement in (
                "SELECT n FROM read_only_probe WHERE n = %s",
                "  select n from read_only_probe",
                "WITH x AS (SELECT n FROM read_only_probe) SELECT n FROM x",
                "SELECT 'it''s an update; delete' AS text",
                "SELECT n FROM read_only_probe ORDER BY n -- updated_at is a column name\n",
            ):
                with self.subTest(statement=statement):
                    connection.execute(statement, (1,) if "%s" in statement else None).fetchall()

    def test_a_failure_inside_the_block_still_hands_the_connection_back_clean(self) -> None:
        with self.assertRaises(psycopg.errors.UndefinedTable):
            with self.db.read_connection() as connection:
                pid = connection.info.backend_pid
                connection.execute("SELECT * FROM missing_table")
        with self.db.connection() as connection:
            self.assertEqual(connection.info.backend_pid, pid)
            self.assertFalse(connection.autocommit)
            self.assertFalse(connection.read_only_checkout)
            self.assertEqual(connection.execute("SELECT 1 AS one").fetchone(), {"one": 1})

    def test_a_writing_checkout_still_commits(self) -> None:
        with self.db.connection() as connection:
            connection.execute("INSERT INTO read_only_probe VALUES (7)")
            connection.commit()
        with self.db.read_connection() as connection:
            rows = connection.execute("SELECT n FROM read_only_probe ORDER BY n").fetchall()
        self.assertEqual([row["n"] for row in rows], [1, 7])


# ---------------------------------------------------------------------------
# The request path

@unittest.skipUnless(DATABASE_URL, "PRISM_DATABASE_URL is required for Postgres integration tests")
class RequestPathTests(unittest.TestCase):
    """One signed-in request per role against a project in an open folder and in a restricted one."""

    @classmethod
    def setUpClass(cls) -> None:
        from fastapi.testclient import TestClient

        from app.services import access_service, session_store_service
        from app.services.schema_head import bring_every_schema_to_head
        from app.services.workspace_service import workspace

        bring_every_schema_to_head()
        import app.main as main

        cls.main = main
        cls.workspace = workspace
        cls.access = access_service
        cls.sessions = session_store_service
        cls.client = TestClient(main.app)
        tag = uuid.uuid4().hex[:8]
        cls.tag = tag
        repo = workspace.register_repository(f"a1-{tag}", f"https://example.invalid/{tag}.git", f"/tmp/a1-{tag}", origin_owner="none")
        cls.repo_id = repo
        cls.cookies: dict[str, str] = {}
        cls.emails: list[str] = []
        cls.folder_ids: list[str] = []
        cls.addClassCleanup(cls._remove_fixtures)
        cls.open_folder = workspace.create_folder(f"open-{tag}")
        cls.closed_folder = workspace.create_folder(
            f"closed-{tag}", visibility_mode="roles", allowed_roles=["designer", "admin"]
        )
        cls.folder_ids = [cls.open_folder["id"], cls.closed_folder["id"]]
        cls.open_project = workspace.register_project(
            repo, f"open-{tag}", relative_path="open", folder_id=cls.open_folder["id"]
        )
        cls.closed_project = workspace.register_project(
            repo, f"closed-{tag}", relative_path="closed", folder_id=cls.closed_folder["id"]
        )
        with patch.object(settings, "SESSION_SECRET", SECRET):
            for role in ("viewer", "qa", "designer", "admin", None):
                label = role or "norole"
                email = f"a1-{label}-{tag}@example.test"
                person = access_service.upsert_user(email=email, name=label)
                if role:
                    access_service.upsert_user_role(email, role, updated_by=email)
                session_id, _ = session_store_service.create_session(
                    email=email, name=label, picture="", user_id=person["user_id"]
                )
                cls.cookies[label] = create_session_token(session_id)
                cls.emails.append(email)

    @classmethod
    def _remove_fixtures(cls) -> None:
        with database.connection() as connection:
            connection.execute("DELETE FROM user_sessions WHERE email = ANY(%s)", (cls.emails,))
            connection.execute("DELETE FROM user_roles WHERE email = ANY(%s)", (cls.emails,))
            connection.execute("DELETE FROM users WHERE email = ANY(%s)", (cls.emails,))
            connection.execute("DELETE FROM ws_projects WHERE repo_id = %s", (cls.repo_id,))
            connection.execute("DELETE FROM ws_repositories WHERE id = %s", (cls.repo_id,))
            connection.execute("DELETE FROM ws_folders WHERE id = ANY(%s)", (cls.folder_ids,))
            connection.commit()

    def setUp(self) -> None:
        for patcher in (
            patch.object(settings, "SESSION_SECRET", SECRET),
            patch.object(settings, "AUTH_ENABLED_OVERRIDE", True),
        ):
            patcher.start()
            self.addCleanup(patcher.stop)

    def get(self, path: str, who: str | None):
        self.client.cookies.clear()
        if who is not None:
            self.client.cookies.set(SESSION_COOKIE_NAME, self.cookies[who])
        return self.client.get(path)

    def checkouts_for(self, path: str, who: str | None):
        before = database.metrics_snapshot()["connectionWaitCount"]
        response = self.get(path, who)
        return response, database.metrics_snapshot()["connectionWaitCount"] - before

    # -- the permission matrix ------------------------------------------------

    EXPECTED = {
        # who: (open folder, restricted folder)
        "viewer": (200, 404),
        "qa": (200, 404),
        "designer": (200, 200),
        "admin": (200, 200),
        "norole": (403, 403),
        None: (401, 401),
    }

    def test_each_role_sees_what_the_folder_allows_with_and_without_the_read_ahead(self) -> None:
        for who, (open_status, closed_status) in self.EXPECTED.items():
            for project, expected in ((self.open_project, open_status), (self.closed_project, closed_status)):
                path = f"/api/projects/{project}"
                with self.subTest(who=who, project=project):
                    ahead = self.get(path, who)
                    with patch("app.core.security._project_to_read_ahead", return_value=None):
                        plain = self.get(path, who)
                    self.assertEqual((ahead.status_code, plain.status_code), (expected, expected), ahead.text)
                    self.assertEqual(ahead.json(), plain.json())
                    if expected == 200:
                        self.assertEqual(ahead.json()["id"], project)

    def test_a_project_that_does_not_exist_is_a_404_for_everyone_allowed_in(self) -> None:
        for who in ("viewer", "designer", "admin"):
            with self.subTest(who=who):
                self.assertEqual(self.get("/api/projects/prj_missing", who).status_code, 404)

    def test_the_guest_of_an_open_deployment_sees_what_its_role_sees(self) -> None:
        for guest_role, expected in (("viewer", (200, 404)), ("designer", (200, 200)), ("admin", (200, 200))):
            with self.subTest(guest=guest_role), patch.object(settings, "AUTH_ENABLED_OVERRIDE", False), patch.object(
                settings, "DEV_GUEST_ROLE", guest_role
            ):
                statuses = (
                    self.get(f"/api/projects/{self.open_project}", None).status_code,
                    self.get(f"/api/projects/{self.closed_project}", None).status_code,
                )
                self.assertEqual(statuses, expected)

    def test_a_row_read_ahead_for_one_role_is_never_handed_to_another(self) -> None:
        from app.api._helpers import authorized_project, get_project_for_role_or_404

        context, token = request_context.begin()
        self.addCleanup(request_context.end, token)
        row = self.workspace.get_project_for_role(self.closed_project, "designer")
        context.prefetch_project(self.closed_project, "designer", row)
        viewer = AuthenticatedUser(email="v@example.test", name="v", role="viewer")
        with self.assertRaises(HTTPException) as refused:
            authorized_project(viewer, self.closed_project)
        self.assertEqual(refused.exception.status_code, 404)
        with self.assertRaises(HTTPException):
            get_project_for_role_or_404(self.closed_project, "viewer")
        # The designer's row is still waiting, and is handed over once.
        designer = AuthenticatedUser(email="d@example.test", name="d", role="designer")
        with patch.object(self.workspace, "get_project_for_role", side_effect=AssertionError("must not read")):
            self.assertEqual(authorized_project(designer, self.closed_project), row)
        with patch.object(self.workspace, "get_project_for_role", return_value={"id": "fresh"}) as read:
            self.assertEqual(authorized_project(designer, self.closed_project), {"id": "fresh"})
        read.assert_called_once()

    def test_an_action_the_role_lacks_is_refused_before_any_row_is_used(self) -> None:
        from app.api._helpers import authorized_project

        context, token = request_context.begin()
        self.addCleanup(request_context.end, token)
        row = self.workspace.get_project_for_role(self.open_project, "viewer")
        context.prefetch_project(self.open_project, "viewer", row)
        viewer = AuthenticatedUser(email="v@example.test", name="v", role="viewer")
        with self.assertRaises(HTTPException) as refused:
            authorized_project(viewer, self.open_project, "design")
        self.assertEqual(refused.exception.status_code, 403)
        self.assertEqual(authorized_project(viewer, self.open_project), row)

    def test_only_a_safe_request_for_a_project_is_read_ahead(self) -> None:
        from starlette.requests import HTTPConnection

        from app.core import security

        def scope(method: str, **params):
            return {"type": "http", "method": method, "path_params": params, "headers": []}

        self.assertEqual(security._project_to_read_ahead(HTTPConnection(scope("GET", project_id="p1"))), "p1")
        self.assertEqual(security._project_to_read_ahead(HTTPConnection(scope("HEAD", project_id="p1"))), "p1")
        for method in ("POST", "PUT", "PATCH", "DELETE"):
            self.assertIsNone(security._project_to_read_ahead(HTTPConnection(scope(method, project_id="p1"))))
        self.assertIsNone(security._project_to_read_ahead(HTTPConnection(scope("GET"))))
        self.assertIsNone(security._project_to_read_ahead(HTTPConnection({**scope("GET", project_id="p1"), "type": "websocket"})))

    # -- how many checkouts a request makes -----------------------------------

    def test_a_signed_in_project_read_makes_one_checkout(self) -> None:
        for who in ("viewer", "designer", "admin"):
            with self.subTest(who=who):
                self.get(f"/api/projects/{self.open_project}", who)  # warm the pool and the stores' init
                response, checkouts = self.checkouts_for(f"/api/projects/{self.open_project}", who)
                self.assertEqual(response.status_code, 200)
                self.assertLessEqual(checkouts, 1)

    def test_a_refused_project_read_makes_no_more_checkouts_than_an_allowed_one(self) -> None:
        response, checkouts = self.checkouts_for(f"/api/projects/{self.closed_project}", "viewer")
        self.assertEqual(response.status_code, 404)
        self.assertLessEqual(checkouts, 1)

    def test_the_design_query_dependency_path_makes_one_checkout(self) -> None:
        from app.api import project_design_query as api
        from app.services import semantic_index_bundle
        from app.services.design_query import index as design_index

        fixture = Path(__file__).resolve().parent / "fixtures" / "design_query" / "semantic_index.json"
        artifact = semantic_index_bundle.ArtifactFile(fixture, "b" * 64, "c" * 64)
        design_index.clear_cache()
        self.addCleanup(design_index.clear_cache)
        with patch.object(design_index.semantic_index_service, "artifact_file", return_value=artifact), patch.object(
            api.design_revision, "resolve", return_value="1234567890abcdef1234567890abcdef12345678"
        ):
            path = f"/api/projects/{self.open_project}/design/search?q=R1"
            self.get(path, "viewer")
            response, checkouts = self.checkouts_for(path, "viewer")
        self.assertEqual(response.status_code, 200, response.text)
        self.assertLessEqual(checkouts, 1)

    def test_an_expired_session_still_has_its_idle_revocation_recorded(self) -> None:
        email = f"a1-idle-{self.tag}@example.test"
        with patch.object(settings, "SESSION_SECRET", SECRET):
            person = self.access.upsert_user(email=email, name="idle")
            self.access.upsert_user_role(email, "viewer", updated_by=email)
            session_id, _ = self.sessions.create_session(email=email, name="idle", picture="", user_id=person["user_id"])
            token = create_session_token(session_id)
        self.addCleanup(self._forget, email)
        digest = self.sessions.session_id_digest(session_id)
        with database.connection() as connection:
            connection.execute(
                "UPDATE user_sessions SET last_seen_at = NOW() - interval '3 hours' WHERE session_digest = %s", (digest,)
            )
            connection.commit()
        self.client.cookies.clear()
        self.client.cookies.set(SESSION_COOKIE_NAME, token)
        with patch.object(settings, "SESSION_IDLE_TIMEOUT_MINUTES", 60):
            response = self.client.get(f"/api/projects/{self.open_project}")
        self.assertEqual(response.status_code, 401)
        with database.read_connection() as connection:
            row = connection.execute(
                "SELECT revoked_reason FROM user_sessions WHERE session_digest = %s", (digest,)
            ).fetchone()
        self.assertEqual(row["revoked_reason"], "idle_timeout")

    def _forget(self, email: str) -> None:
        with database.connection() as connection:
            connection.execute("DELETE FROM user_sessions WHERE email = %s", (email,))
            connection.execute("DELETE FROM user_roles WHERE email = %s", (email,))
            connection.execute("DELETE FROM users WHERE email = %s", (email,))
            connection.commit()

    def test_the_session_read_charges_its_checkout_to_the_request(self) -> None:
        context, token = request_context.begin()
        try:
            with database.read_connection() as connection:
                connection.execute("SELECT pg_sleep(0.02)")
        finally:
            request_context.end(token)
        self.assertGreater(context.db_seconds, 0.015)


if __name__ == "__main__":
    unittest.main()
