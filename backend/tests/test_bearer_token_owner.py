"""Agent, MCP and provider tokens take their owner and role from the store, every request.

The token's own name and role claims are stale on purpose here: none may reach the
caller. The audit actor each token type records is pinned exactly.
"""

from __future__ import annotations

import os
import secrets
import sys
import unittest
from pathlib import Path
from unittest.mock import patch

from fastapi import HTTPException

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.api import project_trackers, supply_connectors, tracker_connectors, tracker_identity  # noqa: E402
from app.core import token_audit  # noqa: E402
from app.core.config import settings  # noqa: E402
from app.core.security import _resolve_bearer_user  # noqa: E402
from app.services import (  # noqa: E402
    access_service,
    agent_auth_service,
    comment_permissions,
    mcp_auth_service,
    provider_auth_service,
)
from app.services.comment_permissions import CommentPermissionError  # noqa: E402
from app.services.postgres_database import database  # noqa: E402

BASE = "https://prism.test"
CLAIMS = {"name": "Stale Name", "picture": "https://stale.test/p.png"}
TOKEN_TYPES = {"agent": "agent", "mcp": "mcp", "access": "kicad_provider"}


@unittest.skipUnless(os.environ.get("PRISM_DATABASE_URL", "").strip(), "PRISM_DATABASE_URL is required")
class BearerTokenOwnerTests(unittest.TestCase):
    def setUp(self) -> None:
        for patcher in (
            patch.object(settings, "SESSION_SECRET", secrets.token_urlsafe(48)),
            patch.object(settings, "PUBLIC_BASE_URL", BASE),
            # The grant row is the MCP validator's concern; ownership is under test.
            patch.object(mcp_auth_service, "_grant_is_live", return_value=True),
            patch.object(mcp_auth_service, "_touch_grant"),
        ):
            patcher.start()
            self.addCleanup(patcher.stop)
        self.email = f"owner@{secrets.token_hex(8)}.test"
        self.user_id = str(access_service.upsert_user(
            email=self.email, name="Current Name", picture="https://prism.test/p.png",
        )["user_id"])
        self.set_role("designer")
        self.addCleanup(self.remove_owner)

    def set_role(self, role: str) -> None:
        access_service.upsert_user_role(self.email, role, updated_by="admin@prism.test")

    def remove_owner(self) -> None:
        access_service.delete_user_role(self.email, "admin@prism.test")
        with database.connection() as connection:
            connection.execute("DELETE FROM users WHERE email = %s", (self.email,))
            connection.commit()

    def issue(self, token_type: str, role: str = "designer") -> str:
        if token_type == "agent":
            return agent_auth_service._issue_agent_token(
                email=self.email, role=role, scope="api:read api:write", **CLAIMS,
            )
        if token_type == "mcp":
            return mcp_auth_service._issue_access_token(
                grant_id="grant-1", client_id="https://client.test/c.json", email=self.email, role=role,
                scope="api:read comments:write", audience=f"{BASE}/mcp", **CLAIMS,
            )
        return provider_auth_service.issue_token(
            token_type="access", email=self.email, role=role, scope="remote_symbols.read", ttl_seconds=60, **CLAIMS,
        )

    def assert_refused(self, token: str) -> None:
        with self.assertRaises(HTTPException) as caught:
            _resolve_bearer_user(token)
        self.assertEqual((caught.exception.status_code, caught.exception.detail), (401, "Invalid bearer token"))

    def test_the_caller_is_built_from_the_current_owner(self) -> None:
        expected = {
            "agent": ("kicad-agent", ["api:read", "api:write"], ""),
            "mcp": ("https://client.test/c.json", ["api:read", "comments:write"], self.user_id),
            "access": (provider_auth_service.provider_client_id(), ["remote_symbols.read"], ""),
        }
        for token_type, (client_id, scopes, user_id) in expected.items():
            with self.subTest(token_type=token_type):
                token = self.issue(token_type)
                self.assertEqual(_resolve_bearer_user(token).model_dump(), {
                    "email": self.email,
                    "name": "Current Name",
                    "picture": "https://prism.test/p.png",
                    "role": "designer",
                    "auth_type": TOKEN_TYPES[token_type],
                    "client_id": client_id,
                    "token_id": provider_auth_service.decode_verified_payload(token)["jti"],
                    "scopes": scopes,
                    "session_id": "",
                    "user_id": user_id,
                    "password_change_required": False,
                })

    def test_a_lowered_or_raised_role_applies_to_live_tokens(self) -> None:
        for token_type in TOKEN_TYPES:
            with self.subTest(token_type=token_type):
                self.set_role("designer")
                token = self.issue(token_type)
                self.set_role("viewer")
                self.assertEqual(_resolve_bearer_user(token).role, "viewer")
                self.set_role("admin")
                self.assertEqual(_resolve_bearer_user(token).role, "admin")

    def test_an_owner_disabled_by_losing_their_role_is_refused(self) -> None:
        tokens = {token_type: self.issue(token_type, role="admin") for token_type in TOKEN_TYPES}
        access_service.delete_user_role(self.email, "admin@prism.test")
        for token_type, token in tokens.items():
            with self.subTest(token_type=token_type):
                self.assert_refused(token)

    def test_a_removed_owner_is_refused(self) -> None:
        tokens = {token_type: self.issue(token_type, role="admin") for token_type in TOKEN_TYPES}
        self.remove_owner()
        for token_type, token in tokens.items():
            with self.subTest(token_type=token_type):
                self.assert_refused(token)

    def test_a_missing_owner_is_refused_even_when_a_role_still_resolves(self) -> None:
        for token_type in TOKEN_TYPES:
            token = self.issue(token_type)
            with self.subTest(token_type=token_type), patch.object(
                access_service, "get_user_and_role_by_email", return_value=(None, "admin")
            ):
                self.assert_refused(token)

    def test_a_revoked_token_is_refused_before_the_owner_is_read(self) -> None:
        for token_type in TOKEN_TYPES:
            token = self.issue(token_type)
            provider_auth_service.revoke_token(token)
            with self.subTest(token_type=token_type), patch.object(
                access_service, "get_user_and_role_by_email", side_effect=AssertionError("owner read")
            ), self.assertRaises(HTTPException) as caught:
                _resolve_bearer_user(token)
            self.assertEqual((caught.exception.status_code, caught.exception.detail), (401, "Token revoked"))

    def test_audit_actor_strings(self) -> None:
        # Tracker audit rows name MCP callers by user id, agent and provider callers by email.
        for token_type, actor in (("agent", self.email), ("mcp", self.user_id), ("access", self.email)):
            with self.subTest(token_type=token_type):
                user = _resolve_bearer_user(self.issue(token_type))
                for module in (tracker_connectors, project_trackers, tracker_identity):
                    self.assertEqual(module._actor(user), actor)
                self.assertEqual(supply_connectors._actor(user), self.email)
                row = token_audit.row_for({"type": "http", "method": "POST"}, user, 200, 0.0)
                self.assertEqual(
                    (row["user_email"], row["auth_type"], row["client_id"], row["token_id"]),
                    (self.email, TOKEN_TYPES[token_type], user.client_id, user.token_id),
                )

    def test_comment_actors(self) -> None:
        for token_type, kind in (("agent", "user"), ("mcp", "agent")):
            with self.subTest(token_type=token_type):
                actor = comment_permissions.resolve_actor(_resolve_bearer_user(self.issue(token_type)))
                self.assertEqual((actor.actor_id, actor.actor_kind), (self.user_id, kind))
        with self.assertRaises(CommentPermissionError) as caught:
            comment_permissions.resolve_actor(_resolve_bearer_user(self.issue("access")))
        self.assertEqual(caught.exception.code, "provider_token_read_only")


if __name__ == "__main__":
    unittest.main()
