"""MCP efficiency: one authentication per request, a list of what a caller can use, pages.

``tests/test_mcp_server.py`` covers the protocol. This file covers what changed
for cost: the caller ``/mcp`` authenticates is handed to the routes its tools
call, so a bearer is resolved once and never from anything an outside request
can send; ``tools/list`` leaves out what a caller can never call and
advertises no ``outputSchema``; and the routes behind the list tools page on
request.
"""

from __future__ import annotations

import asyncio
import json
import sys
import tempfile
import unittest
from contextlib import contextmanager
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import MagicMock, patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from fastapi import FastAPI, HTTPException  # noqa: E402
from starlette.requests import HTTPConnection  # noqa: E402

from app.api import pagination, project_bom as bom_api  # noqa: E402
from app.core import internal_caller, security  # noqa: E402
from app.core.config import settings  # noqa: E402
from app.core.errors import BadRequest, install_error_handlers  # noqa: E402
from app.core.security import AuthenticatedUser, require_viewer  # noqa: E402
from app.services import mcp_auth_service, semantic_index_bundle  # noqa: E402
from app.services.mcp import invoke, registry  # noqa: E402
from app.services.mcp import tools as mcp_tools  # noqa: E402
from app.services.postgres_database import PostgresDatabase  # noqa: E402
from support.postgres import seed_comment, seed_project, seed_reply, seed_repository  # noqa: E402
from test_mcp_server import (  # noqa: E402
    BASE,
    DATABASE_URL,
    HAS_TEST_CLIENT,
    TEST_SECRET,
    app_connection,
    call,
    comments_connection,
    unique,
    use_user,
)
from test_project_design_query_api import _RouteHelpers  # noqa: E402

COMMIT = "0123456789abcdef0123456789abcdef01234567"
VIEWER = AuthenticatedUser(email="viewer@example.test", name="Viewer", role="viewer", auth_type="pat")


def _connection(headers: dict[str, str] | None = None, state: dict | None = None) -> HTTPConnection:
    scope = {
        "type": "http",
        "method": "GET",
        "path": "/api/projects/p",
        "headers": [(k.lower().encode(), v.encode()) for k, v in (headers or {}).items()],
        "query_string": b"",
    }
    if state is not None:
        scope["state"] = state
    return HTTPConnection(scope)


class TrustedCallerTests(unittest.TestCase):
    """The internal path is closed: only ``/mcp`` opens it, for its own bearer."""

    BEARER = "Bearer one-bearer"

    def resolve(self, connection: HTTPConnection, resolver: MagicMock) -> AuthenticatedUser:
        with (
            patch.object(settings, "AUTH_ENABLED_OVERRIDE", True),
            patch.object(security, "_resolve_bearer_user", resolver),
        ):
            return asyncio.run(security.get_current_user(connection))

    def test_an_external_request_has_no_trusted_caller_and_is_resolved(self) -> None:
        resolver = MagicMock(side_effect=HTTPException(status_code=401, detail="Invalid bearer token"))
        with self.assertRaises(HTTPException) as caught:
            self.resolve(_connection({"authorization": self.BEARER}, state={}), resolver)
        self.assertEqual(caught.exception.status_code, 401)
        resolver.assert_called_once()

    def test_the_context_alone_grants_nothing(self) -> None:
        # ``trusting`` is in force, but this request's own scope was not stamped:
        # an outside request arriving while ``/mcp`` is mid-call gets nothing.
        resolver = MagicMock(side_effect=HTTPException(status_code=401, detail="Invalid bearer token"))
        with internal_caller.trusting(VIEWER, self.BEARER):
            with self.assertRaises(HTTPException):
                self.resolve(_connection({"authorization": self.BEARER}, state={}), resolver)
        resolver.assert_called_once()

    def test_a_forged_state_is_not_a_trusted_caller(self) -> None:
        class Lookalike:
            user = VIEWER
            authorization = self.BEARER

        for forged in (
            VIEWER,
            {"user": VIEWER, "authorization": self.BEARER},
            (VIEWER, self.BEARER),
            Lookalike(),
            "trusted",
            True,
        ):
            with self.subTest(forged=type(forged).__name__):
                resolver = MagicMock(side_effect=HTTPException(status_code=401, detail="Invalid bearer token"))
                connection = _connection(
                    {"authorization": self.BEARER}, state={internal_caller.STATE_KEY: forged}
                )
                with self.assertRaises(HTTPException):
                    self.resolve(connection, resolver)
                resolver.assert_called_once()

    def test_a_stamped_request_is_the_authenticated_caller_without_a_second_resolution(self) -> None:
        state: dict = {}
        with internal_caller.trusting(VIEWER, self.BEARER):
            internal_caller.stamp(state, self.BEARER)
        resolver = MagicMock()
        user = self.resolve(_connection({"authorization": self.BEARER}, state=state), resolver)
        self.assertIs(user, VIEWER)
        resolver.assert_not_called()

    def test_a_caller_is_trusted_for_its_own_bearer_only(self) -> None:
        state: dict = {}
        with internal_caller.trusting(VIEWER, self.BEARER):
            internal_caller.stamp(state, "Bearer two-bearer")  # not the caller's bearer: not stamped
        self.assertEqual(state, {})

        with internal_caller.trusting(VIEWER, self.BEARER):
            internal_caller.stamp(state, self.BEARER)
        # Stamped for one bearer, presented with another: resolved, not trusted.
        resolver = MagicMock(side_effect=HTTPException(status_code=401, detail="Invalid bearer token"))
        with self.assertRaises(HTTPException):
            self.resolve(_connection({"authorization": "Bearer two-bearer"}, state=state), resolver)
        resolver.assert_called_once()

    def test_nothing_is_stamped_outside_a_trusted_block(self) -> None:
        state: dict = {}
        internal_caller.stamp(state, self.BEARER)
        self.assertEqual(state, {})
        with internal_caller.trusting(VIEWER, self.BEARER):
            pass
        internal_caller.stamp(state, self.BEARER)
        self.assertEqual(state, {})

    def test_a_password_change_still_refuses_the_trusted_caller(self) -> None:
        blocked = AuthenticatedUser(
            email="b@example.test", name="B", role="viewer", auth_type="pat", password_change_required=True
        )
        state: dict = {}
        with internal_caller.trusting(blocked, self.BEARER):
            internal_caller.stamp(state, self.BEARER)
        with self.assertRaises(HTTPException) as caught:
            self.resolve(_connection({"authorization": self.BEARER}, state=state), MagicMock())
        self.assertEqual(caught.exception.status_code, 403)


def mcp_bearer(role: str, scope: str) -> str:
    """An MCP OAuth access token for a fresh account in ``role`` holding ``scope``."""

    from app.services import access_service

    email = f"{unique('mcp-eff')}@example.test"
    access_service.upsert_user(email=email, name="client")
    access_service.upsert_user_role(email, role, updated_by=email)
    grant = mcp_auth_service._create_grant(
        client_id="efficiency-tests",
        client_name="Efficiency tests",
        email=email,
        scopes=scope.split(),
        refresh_token=mcp_auth_service._new_refresh_token(),
    )
    return mcp_auth_service._issue_access_token(
        grant_id=grant,
        client_id="efficiency-tests",
        email=email,
        name="client",
        picture="",
        role=role,
        scope=scope,
        audience=mcp_auth_service.resource_for(BASE),
    )


@unittest.skipUnless(DATABASE_URL, "PRISM_DATABASE_URL is required for the MCP efficiency tests")
@unittest.skipUnless(HAS_TEST_CLIENT, "starlette.testclient needs httpx2 or httpx")
class McpClientTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        from starlette.testclient import TestClient

        cls._patchers = [
            patch.object(settings, "AUTH_ENABLED_OVERRIDE", True),
            patch.object(settings, "PASSWORD_AUTH_ENABLED", True),
            patch.object(settings, "SESSION_SECRET", TEST_SECRET),
            patch.object(settings, "PUBLIC_BASE_URL", BASE),
            patch.object(settings, "PRISM_MCP_ENABLED", True),
        ]
        for patcher in cls._patchers:
            patcher.start()
        import app.main as main

        cls.main = main
        cls.TestClient = TestClient

    @classmethod
    def tearDownClass(cls) -> None:
        for patcher in cls._patchers:
            patcher.stop()

    def setUp(self) -> None:
        self.client = self.TestClient(self.main.app)
        self.projects: list[str] = []
        self.repositories: list[str] = []
        self.addCleanup(self._cleanup)

    def _cleanup(self) -> None:
        with comments_connection() as conn:
            conn.execute("DELETE FROM comments WHERE project_id = ANY(%s)", (self.projects,))
            conn.commit()
        with app_connection() as conn:
            conn.execute("DELETE FROM ws_projects WHERE id = ANY(%s)", (self.projects,))
            conn.execute("DELETE FROM ws_repositories WHERE id = ANY(%s)", (self.repositories,))
            conn.commit()

    def project(self) -> str:
        suffix = unique("p")
        with app_connection() as conn:
            seed_repository(conn, f"repo-{suffix}")
            seed_project(conn, suffix, f"repo-{suffix}", name=f"Board {suffix}")
            conn.commit()
        self.repositories.append(f"repo-{suffix}")
        self.projects.append(suffix)
        return suffix

    def rpc(self, token: str, method: str, params: dict | None = None) -> dict:
        body: dict = {"jsonrpc": "2.0", "id": 1, "method": method}
        if params is not None:
            body["params"] = params
        response = self.client.post("/mcp", json=body, headers={"Authorization": f"Bearer {token}"})
        self.assertEqual(response.status_code, 200, response.text)
        return response.json()

    def listed(self, token: str) -> set[str]:
        return {tool["name"] for tool in self.rpc(token, "tools/list")["result"]["tools"]}

    # ------------------------------------------------- one authentication

    @contextmanager
    def counting(self):
        """Count bearer resolutions, grant reads and DB checkouts made while it is open."""

        counts = {"resolve": 0, "grant": 0, "checkouts": 0}
        original_resolve = security._resolve_bearer_user
        original_grant = mcp_auth_service._grant_is_live
        original_connection = PostgresDatabase.connection

        def resolve(token):
            counts["resolve"] += 1
            return original_resolve(token)

        def grant(grant_id):
            counts["grant"] += 1
            return original_grant(grant_id)

        @contextmanager
        def connection(database):
            counts["checkouts"] += 1
            with original_connection(database) as conn:
                yield conn

        with (
            patch.object(security, "_resolve_bearer_user", resolve),
            patch.object(mcp_auth_service, "_grant_is_live", grant),
            patch.object(PostgresDatabase, "connection", connection),
        ):
            yield counts

    def test_a_tool_call_resolves_the_bearer_once(self) -> None:
        project = self.project()
        token = mcp_bearer("viewer", "api:read")
        self.rpc(token, "tools/call", {"name": "get_project", "arguments": {"project_id": project}})  # warm

        with self.counting() as direct:
            response = self.client.get(f"/api/v1/projects/{project}", headers={"Authorization": f"Bearer {token}"})
        self.assertEqual(response.status_code, 200, response.text)
        self.assertEqual((direct["resolve"], direct["grant"]), (1, 1))

        with self.counting() as via_mcp:
            result = self.rpc(token, "tools/call", {"name": "get_project", "arguments": {"project_id": project}})
        self.assertFalse(result["result"]["isError"])
        # Before: 2 and 2 (``/mcp`` authenticated, then the route did it again).
        self.assertEqual((via_mcp["resolve"], via_mcp["grant"]), (1, 1))
        # The same route costs a checkout for the audit row and nothing else more than a
        # direct call (``governance.current`` is a 2 s cache; it was warm above).
        self.assertLessEqual(via_mcp["checkouts"], direct["checkouts"] + 2)

    def test_a_multi_step_tool_still_resolves_the_bearer_once(self) -> None:
        project = self.project()
        token = mcp_bearer("viewer", "api:read")
        with self.counting() as counts:
            self.rpc(
                token,
                "tools/call",
                {"name": "get_comparison_review", "arguments": {"project_id": project, "job_id": "nope", "domain": "sch"}},
            )
        self.assertEqual(counts["resolve"], 1)

    def test_an_outside_request_cannot_reach_a_route_through_the_internal_path(self) -> None:
        project = self.project()
        token = mcp_bearer("viewer", "api:read")
        forged = {
            "X-Prism-Internal-Caller": "viewer",
            "X-Internal-Caller": "1",
            "X-Authenticated-User": "admin@example.test",
            internal_caller.STATE_KEY: "1",
        }
        # No credential: forged headers do not stand in for one.
        refused = self.client.get(f"/api/v1/projects/{project}", headers=forged)
        self.assertEqual(refused.status_code, 401)
        # A bad bearer is still refused, whatever else is sent.
        refused = self.client.get(
            f"/api/v1/projects/{project}", headers={**forged, "Authorization": "Bearer not-a-token"}
        )
        self.assertEqual(refused.status_code, 401)
        # A real bearer is the caller it is, not what the headers say.
        with self.counting() as counts:
            allowed = self.client.get(
                f"/api/v1/projects/{project}", headers={**forged, "Authorization": f"Bearer {token}"}
            )
        self.assertEqual(allowed.status_code, 200)
        self.assertEqual(counts["resolve"], 1)

    def test_an_mcp_request_with_a_bad_token_never_reaches_a_tool(self) -> None:
        response = self.client.post(
            "/mcp",
            json=call("get_project", {"project_id": "x"}),
            headers={"Authorization": "Bearer not-a-token", "X-Prism-Internal-Caller": "viewer"},
        )
        self.assertEqual(response.status_code, 401)

    def test_the_route_still_applies_its_policy_to_the_trusted_caller(self) -> None:
        # ``sync`` is a designer route: a viewer's trusted call is refused by the route itself.
        project = self.project()
        bearer = f"Bearer {mcp_bearer('viewer', 'api:read design:write')}"
        user = security._resolve_bearer_user(bearer.partition(" ")[2])
        with internal_caller.trusting(user, bearer):
            status, _ = asyncio.run(
                invoke.call_route(
                    self.main.app, "POST", f"/api/v1/projects/{project}/sync", authorization=bearer
                )
            )
        self.assertEqual(status, 403)

    def test_a_revoked_grant_is_refused_before_any_tool_runs(self) -> None:
        token = mcp_bearer("viewer", "api:read")
        payload = security.provider_auth_service.decode_verified_payload(token)
        with app_connection() as conn:
            conn.execute("DELETE FROM ws_mcp_grants WHERE id = %s", (payload["grant"],))
            conn.commit()
        response = self.client.post(
            "/mcp",
            json=call("search_projects", {}),
            headers={"Authorization": f"Bearer {token}"},
        )
        self.assertEqual(response.status_code, 401)

    # ------------------------------------------------------- the tool list

    def test_a_personal_access_token_is_listed_only_what_it_can_call(self) -> None:
        _, read_only = use_user("viewer")
        names = self.listed(read_only)
        reads = {tool.name for tool in registry.tools() if tool.action is None}
        self.assertEqual(names, reads)
        self.assertNotIn("add_comment", names)
        self.assertNotIn("update_catalog_component", names)

        # Hidden is not forbidden: the call is refused exactly as before.
        refused = self.rpc(read_only, "tools/call", {"name": "add_comment", "arguments": {
            "project_id": "x", "content": "hi", "component": "R1"}})["result"]
        self.assertTrue(refused["isError"])
        self.assertIn("comments:write", refused["structuredContent"]["error"]["detail"])

    def test_an_oauth_client_is_still_listed_the_writes_it_can_ask_consent_for(self) -> None:
        # Incremental consent (ADR D14): the 403 challenge is how a client learns it
        # needs ``comments:write``, and it can only call a tool it was listed.
        designer = mcp_bearer("designer", "api:read")
        names = self.listed(designer)
        for tool in ("add_comment", "reply_to_comment", "update_catalog_component", "sync_project"):
            self.assertIn(tool, names)
        challenge = self.client.post(
            "/mcp",
            json=call("add_comment", {"project_id": "x", "content": "hi", "component": "R1"}),
            headers={"Authorization": f"Bearer {designer}"},
        )
        self.assertEqual(challenge.status_code, 403)
        self.assertIn('error="insufficient_scope"', challenge.headers["www-authenticate"])

    def test_a_role_that_cannot_use_a_write_is_not_listed_even_to_an_oauth_client(self) -> None:
        # Consenting to ``design:write`` cannot give a viewer the designer role.
        viewer = self.listed(mcp_bearer("viewer", "api:read"))
        self.assertIn("add_comment", viewer)  # every role may comment
        for tool in ("sync_project", "update_catalog_component", "pi_run", "start_release_build", "import_repository"):
            self.assertNotIn(tool, viewer)

    def test_a_granted_scope_lists_its_writes(self) -> None:
        names = self.listed(mcp_bearer("designer", "api:read comments:write"))
        self.assertIn("add_comment", names)

    def test_listing_is_deterministic_and_is_a_subsequence_of_the_registry(self) -> None:
        token = mcp_bearer("designer", "api:read")
        first = self.rpc(token, "tools/list")["result"]["tools"]
        self.assertEqual(first, self.rpc(token, "tools/list")["result"]["tools"])
        registered = [tool.name for tool in registry.tools()]
        order = [registered.index(tool["name"]) for tool in first]
        self.assertEqual(order, sorted(order))

    # ------------------------------------------------------------ comments

    def comments(self, project: str, count: int) -> None:
        with comments_connection() as conn:
            for index in range(count):
                seed_comment(
                    conn,
                    f"{project}-c{index:03d}",
                    project,
                    status="RESOLVED" if index % 3 == 0 else "OPEN",
                    content=f"note {index}",
                )
            conn.commit()

    def get_comments(self, token: str, project: str, query: str = "") -> dict:
        response = self.client.get(
            f"/api/v1/projects/{project}/comments{query}", headers={"Authorization": f"Bearer {token}"}
        )
        self.assertEqual(response.status_code, 200, response.text)
        return response.json()

    def test_the_comment_listing_is_unchanged_without_paging(self) -> None:
        project = self.project()
        self.comments(project, 7)
        token = mcp_bearer("viewer", "api:read")
        listing = self.get_comments(token, project)
        self.assertEqual(len(listing["comments"]), 7)
        self.assertNotIn("nextCursor", listing)

    def test_comment_pages_cover_the_listing_once_in_order(self) -> None:
        project = self.project()
        self.comments(project, 7)
        token = mcp_bearer("viewer", "api:read")
        everything = [c["id"] for c in self.get_comments(token, project)["comments"]]

        seen: list[str] = []
        query = "?limit=3"
        pages = 0
        while True:
            page = self.get_comments(token, project, query)
            seen += [c["id"] for c in page["comments"]]
            pages += 1
            self.assertLessEqual(len(page["comments"]), 3)
            if not page.get("nextCursor"):
                break
            query = f"?limit=3&cursor={page['nextCursor']}"
        self.assertEqual(pages, 3)
        self.assertEqual(seen, everything)

    def test_comment_status_filters_before_paging(self) -> None:
        project = self.project()
        self.comments(project, 7)  # indexes 0, 3 and 6 are resolved
        token = mcp_bearer("viewer", "api:read")
        page = self.get_comments(token, project, "?status=resolved&limit=2")
        self.assertEqual([c["status"] for c in page["comments"]], ["RESOLVED", "RESOLVED"])
        self.assertTrue(page["nextCursor"])
        rest = self.get_comments(token, project, f"?status=RESOLVED&limit=2&cursor={page['nextCursor']}")
        self.assertEqual(len(rest["comments"]), 1)
        self.assertNotIn("nextCursor", rest)

    def test_a_cursor_for_another_listing_is_refused(self) -> None:
        project, other = self.project(), self.project()
        self.comments(project, 5)
        self.comments(other, 5)
        token = mcp_bearer("viewer", "api:read")
        cursor = self.get_comments(token, project, "?limit=2")["nextCursor"]
        headers = {"Authorization": f"Bearer {token}"}
        for query in (
            f"/api/v1/projects/{other}/comments?limit=2&cursor={cursor}",
            f"/api/v1/projects/{project}/comments?limit=2&status=open&cursor={cursor}",
            f"/api/v1/projects/{project}/comments?limit=2&cursor=garbage",
        ):
            with self.subTest(query=query):
                refused = self.client.get(query, headers=headers)
                self.assertEqual(refused.status_code, 400)
                self.assertEqual(refused.json()["code"], "invalid-cursor")

    def test_pages_do_not_share_an_etag(self) -> None:
        project = self.project()
        self.comments(project, 5)
        token = mcp_bearer("viewer", "api:read")
        headers = {"Authorization": f"Bearer {token}"}
        first = self.client.get(f"/api/v1/projects/{project}/comments?limit=2", headers=headers)
        cursor = first.json()["nextCursor"]
        second = self.client.get(f"/api/v1/projects/{project}/comments?limit=2&cursor={cursor}", headers=headers)
        self.assertNotEqual(first.headers["etag"], second.headers["etag"])
        again = self.client.get(
            f"/api/v1/projects/{project}/comments?limit=2",
            headers={**headers, "If-None-Match": first.headers["etag"]},
        )
        self.assertEqual(again.status_code, 304)
        stale = self.client.get(
            f"/api/v1/projects/{project}/comments?limit=2&cursor={cursor}",
            headers={**headers, "If-None-Match": first.headers["etag"]},
        )
        self.assertEqual(stale.status_code, 200)

    def test_list_comments_pages_through_mcp(self) -> None:
        project = self.project()
        self.comments(project, mcp_tools.DEFAULT_COMMENTS + 5)
        token = mcp_bearer("viewer", "api:read")
        first = self.rpc(token, "tools/call", {"name": "list_comments", "arguments": {"project_id": project}})["result"]
        body = first["structuredContent"]
        self.assertEqual(len(body["comments"]), mcp_tools.DEFAULT_COMMENTS)
        self.assertTrue(body["nextCursor"])
        rest = self.rpc(
            token,
            "tools/call",
            {"name": "list_comments", "arguments": {"project_id": project, "cursor": body["nextCursor"]}},
        )["result"]["structuredContent"]
        self.assertEqual(len(rest["comments"]), 5)
        self.assertNotIn("nextCursor", rest)

        resolved = self.rpc(
            token,
            "tools/call",
            {"name": "list_comments", "arguments": {"project_id": project, "status": "RESOLVED", "limit": 100}},
        )["result"]["structuredContent"]
        self.assertTrue(resolved["comments"])
        self.assertEqual({c["status"] for c in resolved["comments"]}, {"RESOLVED"})


    # ------------------------------------------------- default pages fit the text block

    def _text_of(self, token: str, tool: str, arguments: dict) -> tuple[dict, str]:
        result = self.rpc(token, "tools/call", {"name": tool, "arguments": arguments})["result"]
        self.assertFalse(result["isError"], result)
        return result["structuredContent"], result["content"][0]["text"]

    def _assert_whole(self, text: str) -> None:
        self.assertLessEqual(len(text.encode("utf-8")), invoke.MAX_TEXT_BYTES)
        self.assertNotIn('"truncated"', text[:200])

    def test_the_default_comment_page_fits_the_text_block_whole(self) -> None:
        project = self.project()
        with comments_connection() as conn:
            for index in range(mcp_tools.DEFAULT_COMMENTS * 3):
                comment = f"{project}-f{index:03d}"
                seed_comment(
                    conn,
                    comment,
                    project,
                    status="OPEN" if index % 3 else "RESOLVED",
                    context="PCB" if index % 2 else "SCH",
                    location_x=float(index),
                    location_y=float(index),
                    content=f"Review note {index}: check the clearance near U{index % 40} and the courtyard.",
                )
                for reply in range(index % 3):
                    seed_reply(conn, f"{comment}-r{reply}", comment, project, content=f"Reply {reply} to note {index}")
            conn.commit()
        token = mcp_bearer("viewer", "api:read")
        body, text = self._text_of(token, "list_comments", {"project_id": project})
        self.assertEqual(len(body["comments"]), mcp_tools.DEFAULT_COMMENTS)
        self.assertTrue(body["nextCursor"])
        self._assert_whole(text)
        self.assertIn(body["nextCursor"], text)

    def test_the_default_bom_page_fits_the_text_block_whole(self) -> None:
        project = self.project()
        commit = "d" * 40
        components = [
            {
                "reference": f"{'RC'[index % 2]}{index}",
                "value": f"{index % 37 + 1}k",
                "footprint": "Resistor_SMD:R_0603_1608Metric",
                "libraryRef": "Device:R",
                "fields": {
                    "Manufacturer": f"Maker{index % 11}",
                    "Manufacturer Part Number": f"MPN-{index % 5}",
                    "Description": f"Thin film resistor {index}",
                    "Datasheet": "https://example.invalid/ds.pdf",
                },
            }
            for index in range(1, 91)
        ]
        with tempfile.TemporaryDirectory() as tmp:
            index_path = Path(tmp) / "semantic-index.json"
            index_path.write_text(json.dumps({"components": components}), encoding="utf-8")
            artifact = semantic_index_bundle.ArtifactFile(index_path, "b" * 64, "c" * 64)
            read = MagicMock()
            read.ready.return_value = True
            read.opened = SimpleNamespace(revision_key="b" * 64, generator_digest="c" * 64)
            read.response_headers.return_value = {}
            bom_api.clear_bom_cache()
            self.addCleanup(bom_api.clear_bom_cache)
            with (
                patch.object(bom_api.design_revision, "resolve", return_value=commit),
                patch.object(bom_api.semantic_index_bundle, "ready", return_value=read),
                patch.object(bom_api.semantic_index_bundle, "artifact", return_value=artifact),
            ):
                token = mcp_bearer("viewer", "api:read")
                body, text = self._text_of(token, "get_bom", {"project_id": project, "revision": commit})
        self.assertEqual(len(body["lines"]), mcp_tools.DEFAULT_BOM_LINES)
        self.assertGreater(body["totalLines"], len(body["lines"]))
        self.assertTrue(body["nextCursor"])
        self._assert_whole(text)
        self.assertIn(body["nextCursor"], text)

    def test_the_default_catalog_page_fits_the_text_block_whole_and_says_there_is_more(self) -> None:
        from app.services.component_catalog_service import catalog_service

        tag = unique("fit").replace("-", "")
        made = []
        for index in range(mcp_tools.DEFAULT_CATALOG_HITS * 2 + 1):
            component = catalog_service.create_manual_component(
                actor="tests",
                manufacturer=f"Maker{index % 17}",
                mpn=f"{tag}-{index}",
                name=f"{tag} part {index}",
                value=f"{index}k",
                datasheet_url="https://example.invalid/ds.pdf",
                package="0603",
                description=f"{tag} resistor {index} 0603 1% thin film",
                category="Resistors",
            )
            made.append(component["id"])
        self.addCleanup(lambda: [catalog_service.deactivate_component(cid, actor="tests", reason="test") for cid in made])
        token = mcp_bearer("viewer", "api:read")
        body, text = self._text_of(token, "search_catalog", {"query": tag})
        self.assertEqual(len(body["items"]), mcp_tools.DEFAULT_CATALOG_HITS)
        # No nextCursor: the result's own total and pages say there is more, and the
        # tool's description names them.
        self.assertEqual((body["total"], body["page"], body["pages"]), (len(made), 1, 3))
        self._assert_whole(text)
        self.assertIn('"pages"', text)
        description = registry.tool_named("search_catalog").description
        self.assertIn("total", description)
        self.assertIn("pages", description)

    def test_an_admin_tools_list_stays_within_its_byte_budget(self) -> None:
        token = mcp_bearer("admin", "api:read comments:write design:write catalog:write supply:write")
        response = self.client.post(
            "/mcp", json={"jsonrpc": "2.0", "id": 1, "method": "tools/list"}, headers={"Authorization": f"Bearer {token}"}
        )
        self.assertEqual(response.status_code, 200)
        tools = response.json()["result"]["tools"]
        self.assertTrue(all("outputSchema" not in tool for tool in tools))
        # Measured 48,177 bytes for 49 tools without ``outputSchema`` (it was 188,213 with it).
        # The budget is that plus 10%: a tool added later raises it deliberately.
        self.assertLessEqual(len(response.content), round(48_177 * 1.1), len(response.content))


class TextBlockTests(unittest.TestCase):
    def _page(self, count: int, size: int = 900) -> dict:
        return {
            "comments": [{"id": f"c{index}", "text": "x" * size} for index in range(count)],
            "total": count * 3,
            "totalLines": 77,
            "nextCursor": "opaque-cursor",
            "meta": {"version": "1"},
        }

    def test_a_result_that_fits_is_sent_whole(self) -> None:
        page = self._page(5)
        self.assertEqual(json.loads(invoke.text_block(page).split("\n", 1)[1]), page)

    def test_a_cut_keeps_the_scalars_and_the_leading_items_that_fit(self) -> None:
        page = self._page(60)
        block = invoke.text_block(page)
        self.assertLessEqual(len(block.encode("utf-8")), invoke.MAX_TEXT_BYTES)
        body = json.loads(block.split("\n", 1)[1])
        self.assertTrue(body["truncated"])
        self.assertEqual(body["fields"]["totalLines"], 77)
        self.assertEqual(body["fields"]["total"], 180)
        shown = body["shown"]["comments"]
        self.assertEqual(shown["total"], 60)
        self.assertEqual(shown["shown"], len(body["comments"]))
        self.assertTrue(0 < shown["shown"] < 60)
        self.assertEqual(body["comments"], page["comments"][: shown["shown"]])

    def test_a_cut_page_withholds_its_cursor_and_says_which_limit_fits(self) -> None:
        body = json.loads(invoke.text_block(self._page(60)).split("\n", 1)[1])
        self.assertNotIn("nextCursor", body["fields"])
        self.assertNotIn("nextCursor", body)
        self.assertEqual(body["retry"], f"limit={body['shown']['comments']['shown']}")
        self.assertIn("withheld", body["note"])

    def test_a_page_that_fits_keeps_its_cursor_and_has_no_retry(self) -> None:
        body = json.loads(invoke.text_block(self._page(5)).split("\n", 1)[1])
        self.assertEqual(body["nextCursor"], "opaque-cursor")
        self.assertNotIn("retry", body)

    def test_a_cut_without_a_cursor_adds_no_retry(self) -> None:
        page = self._page(60)
        del page["nextCursor"]
        body = json.loads(invoke.text_block(page).split("\n", 1)[1])
        self.assertTrue(body["truncated"])
        self.assertNotIn("retry", body)

    def test_a_big_field_is_named_not_shown(self) -> None:
        page = {**self._page(2), "blob": {"data": "y" * 30_000}}
        body = json.loads(invoke.text_block(page).split("\n", 1)[1])
        self.assertEqual(body["omitted"], ["blob"])
        self.assertNotIn("blob", body["fields"])
        self.assertLessEqual(len(invoke.text_block(page).encode("utf-8")), invoke.MAX_TEXT_BYTES)

    def test_an_item_larger_than_the_room_shows_none_of_its_list_and_the_next_list_still_shows(self) -> None:
        page = {"a": [{"v": "p" * 25_000}, {"v": "q"}], "b": [{"v": "r" * 100}], "nextCursor": "n"}
        body = json.loads(invoke.text_block(page).split("\n", 1)[1])
        self.assertLessEqual(len(invoke.text_block(page).encode("utf-8")), invoke.MAX_TEXT_BYTES)
        self.assertEqual(body["shown"]["a"], {"shown": 0, "total": 2})
        self.assertEqual(body["shown"]["b"], {"shown": 1, "total": 1})
        self.assertNotIn("nextCursor", body["fields"])
        self.assertEqual(body["retry"], "limit=1")


class ListedDefinitionTests(unittest.TestCase):
    def test_the_input_schema_is_exact(self) -> None:
        for tool in registry.tools():
            with self.subTest(tool=tool.name):
                self.assertEqual(registry.tool_definition(tool)["inputSchema"], tool.advertised_input_schema())

    def test_no_tool_advertises_an_output_schema(self) -> None:
        for definition in registry.tool_definitions():
            with self.subTest(tool=definition["name"]):
                self.assertNotIn("outputSchema", definition)


class ToolDefaultTests(unittest.TestCase):
    def test_list_tools_page_by_default_and_a_resource_asks_for_the_whole_page(self) -> None:
        bom = registry.tool_named("get_bom")
        self.assertEqual(bom.args({"project_id": "p"})[1]["limit"], mcp_tools.DEFAULT_BOM_LINES)
        self.assertEqual(bom.args({"project_id": "p", "limit": 7, "cursor": "c"})[1]["limit"], 7)
        self.assertEqual(bom.args({"project_id": "p", "limit": 7, "cursor": "c"})[1]["cursor"], "c")
        comments = registry.tool_named("list_comments")
        self.assertEqual(comments.args({"project_id": "p"})[1]["limit"], mcp_tools.DEFAULT_COMMENTS)
        catalog = registry.tool_named("search_catalog")
        self.assertEqual(catalog.args({"query": "q"})[1]["page_size"], mcp_tools.DEFAULT_CATALOG_HITS)

        from app.api import mcp as mcp_api

        captured: dict = {}

        async def fake_execute(request, *, method, tool, arguments, authorization, user):
            captured.update(tool=tool.name, arguments=arguments)
            return {"isError": False, "structuredContent": {}}

        with patch.object(mcp_api, "_execute_tool", fake_execute):
            asyncio.run(
                mcp_api._read_resource(
                    SimpleNamespace(), 1, {"uri": f"prism://project/p/rev/{COMMIT}/bom"}, "Bearer x", VIEWER
                )
            )
        self.assertEqual(captured["tool"], "get_bom")
        self.assertEqual(captured["arguments"]["limit"], mcp_tools.MAX_BOM_LINES)

    def test_batch_tools_send_every_name_as_a_repeated_parameter(self) -> None:
        components = registry.tool_named("get_components")
        path, query = components.args({"project_id": "p", "references": ["R1", "R2"], "revision": COMMIT})
        self.assertEqual(path, {"project_id": "p"})
        self.assertEqual(invoke._query_string(query), f"references=R1&references=R2&revision={COMMIT}")
        nets = registry.tool_named("get_nets")
        _, query = nets.args({"project_id": "p", "nets": ["GND", "/pwr/+3V3"]})
        self.assertEqual(invoke._query_string(query), "names=GND&names=%2Fpwr%2F%2B3V3")
        for tool, name in ((components, "references"), (nets, "nets")):
            self.assertEqual(tool.input_schema["properties"][name]["maxItems"], 100)


class PaginationTests(unittest.TestCase):
    ITEMS = list(range(10))

    def test_without_limit_or_cursor_everything_comes_back(self) -> None:
        self.assertEqual(pagination.paged(self.ITEMS, limit=None, cursor=None, scope="s"), (self.ITEMS, None))

    def test_pages_follow_cursors_to_the_end(self) -> None:
        collected, cursor = [], None
        while True:
            page, cursor = pagination.paged(self.ITEMS, limit=4, cursor=cursor, scope="s")
            collected += page
            if cursor is None:
                break
        self.assertEqual(collected, self.ITEMS)

    def test_an_exact_last_page_has_no_cursor(self) -> None:
        page, cursor = pagination.paged(self.ITEMS, limit=5, cursor=pagination.encode_cursor("s", 5), scope="s")
        self.assertEqual((page, cursor), ([5, 6, 7, 8, 9], None))

    def test_a_cursor_alone_pages_at_the_default_size(self) -> None:
        items = list(range(pagination.DEFAULT_LIMIT + 5))
        page, cursor = pagination.paged(items, limit=None, cursor=pagination.encode_cursor("s", 0), scope="s")
        self.assertEqual(len(page), pagination.DEFAULT_LIMIT)
        self.assertIsNotNone(cursor)

    def test_a_cursor_belongs_to_one_listing(self) -> None:
        cursor = pagination.encode_cursor("one", 3)
        self.assertEqual(pagination.decode_cursor(cursor, "one"), 3)
        for bad, scope in ((cursor, "two"), ("!!", "one"), ("", "one"), (pagination.encode_cursor("one", -1), "one")):
            with self.subTest(cursor=bad):
                with self.assertRaises(BadRequest) as caught:
                    pagination.decode_cursor(bad, scope)
                self.assertEqual(caught.exception.code, "invalid-cursor")

    def test_page_key_is_empty_only_when_not_paging(self) -> None:
        self.assertEqual(pagination.page_key(None, None, None), "")
        self.assertNotEqual(pagination.page_key(2, None, None), pagination.page_key(3, None, None))
        self.assertNotEqual(pagination.page_key(None, None, "open"), "")


class BomPageTests(unittest.TestCase):
    COMMIT = "a" * 40

    def setUp(self) -> None:
        bom_api.clear_bom_cache()
        self.addCleanup(bom_api.clear_bom_cache)
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        components = [
            {"reference": f"R{index}", "value": f"{index}k", "footprint": "R_0603", "fields": {}}
            for index in range(1, 8)
        ]
        index_path = Path(self.tmp.name) / "semantic-index.json"
        index_path.write_text(json.dumps({"components": components}), encoding="utf-8")
        read = MagicMock()
        read.ready.return_value = True
        read.opened = SimpleNamespace(revision_key="b" * 64, generator_digest="c" * 64)
        read.response_headers.return_value = {}
        artifact = semantic_index_bundle.ArtifactFile(index_path, "b" * 64, "c" * 64)
        app = FastAPI()
        install_error_handlers(app)
        app.include_router(bom_api.router, prefix="/api/projects")
        app.dependency_overrides[require_viewer] = lambda: AuthenticatedUser(
            email="a@example.test", name="A", role="admin"
        )
        from starlette.testclient import TestClient

        self.client = TestClient(app)
        for patcher in (
            patch.object(bom_api, "get_project_for_role_or_404", return_value=SimpleNamespace(id="p1", path=self.tmp.name)),
            patch.object(bom_api.design_revision, "resolve", return_value=self.COMMIT),
            patch.object(bom_api.semantic_index_bundle, "ready", return_value=read),
            patch.object(bom_api.semantic_index_bundle, "artifact", return_value=artifact),
        ):
            patcher.start()
            self.addCleanup(patcher.stop)

    def get(self, query: str = "", **kwargs):
        return self.client.get(f"/api/projects/p1/bom?commit={self.COMMIT}{query}", **kwargs)

    def test_the_unpaged_answer_has_every_line_and_no_next_page(self) -> None:
        body = self.get().json()
        self.assertEqual(len(body["lines"]), 7)
        self.assertIsNone(body["nextCursor"])
        self.assertIsNone(body["totalLines"])

    def test_pages_cover_the_lines_once_in_order(self) -> None:
        everything = [line["key"] for line in self.get().json()["lines"]]
        seen, query = [], "&limit=3"
        while True:
            body = self.get(query).json()
            seen += [line["key"] for line in body["lines"]]
            self.assertEqual(body["totalLines"], 7)
            if not body["nextCursor"]:
                break
            query = f"&limit=3&cursor={body['nextCursor']}"
        self.assertEqual(seen, everything)

    def test_a_page_has_its_own_etag_and_a_foreign_cursor_is_refused(self) -> None:
        whole = self.get()
        first = self.get("&limit=3")
        second = self.get(f"&limit=3&cursor={first.json()['nextCursor']}")
        self.assertEqual(len({whole.headers["etag"], first.headers["etag"], second.headers["etag"]}), 3)
        self.assertEqual(self.get("&limit=3", headers={"If-None-Match": first.headers["etag"]}).status_code, 304)

        other = self.client.get(
            f"/api/projects/p1/bom?commit={self.COMMIT}&assembly=assembly&limit=3&cursor={first.json()['nextCursor']}"
        )
        self.assertEqual(other.status_code, 400)
        self.assertEqual(other.json()["code"], "invalid-cursor")

    def test_the_limit_is_bounded(self) -> None:
        self.assertEqual(self.get("&limit=0").status_code, 422)
        self.assertEqual(self.get(f"&limit={pagination.MAX_LIMIT + 1}").status_code, 422)


class BatchLookupTests(_RouteHelpers, unittest.TestCase):
    from app.api import project_design_query as api  # noqa: E402 - the route module under test

    def _batch_components(self, references: list[str]) -> dict:
        from fastapi import Response

        payload = asyncio.run(
            self.api.get_design_components("p1", Response(), references=references, revision=None, user=SimpleNamespace(role="viewer"))
        )
        self.api.DesignComponentsOut(**payload)
        return payload

    def _batch_nets(self, names: list[str]) -> dict:
        from fastapi import Response

        payload = asyncio.run(
            self.api.get_design_nets("p1", Response(), names=names, revision=None, user=SimpleNamespace(role="viewer"))
        )
        self.api.DesignNetsOut(**payload)
        return payload

    def test_components_come_back_as_one_lookup_each_in_the_order_asked(self) -> None:
        payload = self._batch_components(["U1", "R2", "R1"])
        self.assertEqual([c["reference"] for c in payload["components"]], ["U1", "R2", "R1"])
        for component in payload["components"]:
            single, _ = self._component(component["reference"])
            self.assertEqual(single["component"], component)
        self.assertEqual(payload["revision"], self._component("U1")[0]["revision"])
        self.assertEqual(payload["missing"], [])

    def test_unknown_components_are_reported_not_fatal_and_repeats_are_one(self) -> None:
        payload = self._batch_components(["U1", "X99", "U1", "Y1"])
        self.assertEqual([c["reference"] for c in payload["components"]], ["U1"])
        self.assertEqual(payload["missing"], ["X99", "Y1"])

    def test_nets_come_back_as_one_lookup_each_including_slashed_names(self) -> None:
        payload = self._batch_nets(["U1/ADJ", "+12V", "NOPE"])
        self.assertEqual([n["name"] for n in payload["nets"]], ["U1/ADJ", "+12V"])
        for net in payload["nets"]:
            single, _ = self._net(net["name"])
            self.assertEqual(single["net"], net)
        self.assertEqual(payload["missing"], ["NOPE"])

    def test_the_batch_is_bounded_and_is_not_the_single_route(self) -> None:
        from fastapi.testclient import TestClient

        app = FastAPI()
        install_error_handlers(app)
        app.include_router(self.api.router, prefix="/api/projects")
        app.dependency_overrides[require_viewer] = lambda: AuthenticatedUser(
            email="a@example.test", name="A", role="admin"
        )
        client = TestClient(app)
        listing = client.get("/api/projects/p1/design/components?references=U1&references=R1")
        self.assertEqual(listing.status_code, 200, listing.text)
        self.assertEqual([c["reference"] for c in listing.json()["components"]], ["U1", "R1"])
        self.assertEqual(client.get("/api/projects/p1/design/components").status_code, 422)
        self.assertEqual(client.get("/api/projects/p1/design/nets").status_code, 422)
        too_many = "&".join(f"references=R{n}" for n in range(self.api.MAX_BATCH + 1))
        self.assertEqual(client.get(f"/api/projects/p1/design/components?{too_many}").status_code, 422)
        long = "R" * (self.api.MAX_BATCH_ITEM + 1)
        self.assertEqual(client.get(f"/api/projects/p1/design/components?references={long}").status_code, 422)
        self.assertEqual(client.get(f"/api/projects/p1/design/nets?names={long}").status_code, 422)
        self.assertEqual(client.get("/api/projects/p1/design/components?references=").status_code, 422)
        for tool, field in (("get_components", "references"), ("get_nets", "nets")):
            items = registry.tool_named(tool).input_schema["properties"][field]["items"]
            self.assertEqual(items["maxLength"], self.api.MAX_BATCH_ITEM)
        net = client.get("/api/projects/p1/design/nets/U1/ADJ")
        self.assertEqual(net.status_code, 200)
        self.assertEqual(net.json()["net"]["name"], "U1/ADJ")


if __name__ == "__main__":
    unittest.main()
