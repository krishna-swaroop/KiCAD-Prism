"""Token flow of the GitHub, GitLab and Gitea identity adapters, over a fake transport.

Each provider spells out its own paths, headers, grant errors and messages, so a
change to shared code cannot quietly move one of them. Credentials are random
per run and every failure is checked for them.
"""

from __future__ import annotations

import base64
import hashlib
import json
import secrets
import sys
import traceback
import unittest
from contextlib import contextmanager
from datetime import datetime, timedelta, timezone
from pathlib import Path
from unittest.mock import patch
from urllib.parse import parse_qs, parse_qsl, urlsplit

import requests
from pydantic import SecretStr

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.core.config import Settings  # noqa: E402
from app.services.comments_schema_migrations import COMMENTS_LEDGER  # noqa: E402
from app.services.trackers import identity_service  # noqa: E402
from app.services.trackers.connector_service import ConnectorService  # noqa: E402
from app.services.trackers.contracts import IdentityToken  # noqa: E402
from app.services.trackers.errors import ProviderError  # noqa: E402
from app.services.trackers.gitea_identity import GiteaIdentityAdapter, GiteaOAuthApp  # noqa: E402
from app.services.trackers.github_auth import API_VERSION  # noqa: E402
from app.services.trackers.github_identity import GitHubIdentityAdapter, GitHubOAuthApp  # noqa: E402
from app.services.trackers.gitlab_identity import GitLabIdentityAdapter, GitLabOAuthApp  # noqa: E402
from app.services.trackers.identity_service import (  # noqa: E402
    IdentityNotFound,
    IdentityService,
    OAuthStateError,
)
from app.services.trackers.migrations import (  # noqa: E402
    migrate_tracker_webhook_oauth_tables,
    migrate_workspace_tracker_tables,
)
from support.postgres import requires_scratch_postgres, scratch_schema  # noqa: E402

NOW = datetime(2026, 1, 2, 3, 4, 5, tzinfo=timezone.utc)
CALLBACK = "https://prism.example/api/trackers/oauth/callback"


def dummy(label: str) -> str:
    return f"{label}-{secrets.token_urlsafe(24)}"


class _Response:
    def __init__(self, status: int, body: object, headers: dict[str, str]) -> None:
        self.status_code = status
        self.headers = headers
        self.content = body if isinstance(body, bytes) else json.dumps(body).encode()
        self.reason = ""
        self.url = ""

    def json(self):
        return json.loads(self.content)


class _Forge:
    """Answers queued replies in order and records every request."""

    def __init__(self) -> None:
        self.calls: list[dict] = []
        self._replies: list[object] = []

    def reply(self, status: int, body: object = b"", headers: dict[str, str] | None = None) -> None:
        self._replies.append(_Response(status, body, headers or {}))

    def fail(self, error: Exception) -> None:
        self._replies.append(error)

    def __call__(self, method: str, url: str, **kwargs):
        self.calls.append({"method": method, "url": url, **kwargs})
        if not self._replies:
            raise AssertionError(f"unexpected request: {method} {url}")
        reply = self._replies.pop(0)
        if isinstance(reply, Exception):
            raise reply
        return reply


class _AdapterContract:
    """Behaviour every provider shares. Subclasses supply the literals."""

    name: str
    token_label: str
    authorize_endpoint: str
    token_endpoint: str
    user_endpoint: str
    authorize_keys: list[str]
    scope: str
    user_headers: dict[str, str]
    grant_errors: tuple[str, ...]
    other_errors: tuple[str, ...]

    def make_app(self, **overrides):
        raise NotImplementedError

    def make_adapter(self, app):
        raise NotImplementedError

    def setUp(self) -> None:
        self.forge = _Forge()
        self.client_id = dummy("client")
        self.client_secret = dummy("client-secret")
        self.code = dummy("code")
        self.verifier = dummy("verifier")
        self.access = dummy("access")
        self.refresh_value = dummy("refresh")
        self.adapter = self.make_adapter(self.make_app())

    def token(self, **overrides) -> IdentityToken:
        return IdentityToken(**{"accessToken": self.access, "refreshToken": self.refresh_value, **overrides})

    def exchange(self) -> IdentityToken:
        return self.adapter.exchange(self.code, self.verifier)

    def token_calls(self):
        return {"exchange": self.exchange, "refresh": lambda: self.adapter.refresh(self.token())}

    def refused(self, call, class_: str, message: str) -> ProviderError:
        with self.assertRaises(ProviderError) as caught:
            call()
        error = caught.exception
        self.assertEqual((error.class_, error.message), (class_, message))
        shown = "".join(traceback.format_exception(error)) + repr(error) + json.dumps(error.to_dto())
        for value in (self.client_secret, self.code, self.verifier, self.access, self.refresh_value):
            self.assertNotIn(value, shown)
        return error

    # Begin

    def test_authorize_url(self) -> None:
        challenge = self.adapter.pkce_challenge_s256(self.verifier)
        url = self.adapter.authorize_url("state-one", challenge)
        self.assertEqual(url.partition("?")[0], self.authorize_endpoint)
        pairs = parse_qsl(urlsplit(url).query)
        self.assertEqual([key for key, _ in pairs], self.authorize_keys)
        expected = {
            "client_id": self.client_id,
            "response_type": "code",
            "state": "state-one",
            "code_challenge": challenge,
            "code_challenge_method": "S256",
            "scope": self.scope,
            "redirect_uri": CALLBACK,
        }
        self.assertEqual(dict(pairs), {key: expected[key] for key in self.authorize_keys})
        self.assertNotIn(self.client_secret, url)
        self.assertNotIn(self.verifier, url)
        self.assertEqual(self.forge.calls, [])

    def test_authorize_url_omits_an_unset_redirect_and_sends_configured_scopes(self) -> None:
        adapter = self.make_adapter(self.make_app(redirect_uri="", scopes=("one", "two")))
        query = parse_qs(urlsplit(adapter.authorize_url("s", "c")).query)
        self.assertNotIn("redirect_uri", query)
        self.assertEqual(query["scope"], ["one two"])
        self.assertEqual(adapter.granted_scopes(), ["one", "two"])
        self.assertEqual(self.make_adapter(self.make_app(scopes=())).granted_scopes(), [self.scope])

    def test_begin_requires_state_and_challenge(self) -> None:
        for blank in ("", "  ", None):
            self.refused(lambda blank=blank: self.adapter.authorize_url(blank, "c"), "invalid_request", "OAuth state is required.")
            self.refused(
                lambda blank=blank: self.adapter.authorize_url("s", blank), "invalid_request", "PKCE code_challenge is required."
            )

    def test_pkce_challenge_is_s256_of_an_ascii_verifier(self) -> None:
        digest = hashlib.sha256(self.verifier.encode("ascii")).digest()
        expected = base64.urlsafe_b64encode(digest).decode().rstrip("=")
        self.assertEqual(self.adapter.pkce_challenge_s256(self.verifier), expected)
        with self.assertRaises(UnicodeEncodeError):
            self.adapter.pkce_challenge_s256("vérifier")

    # Callback exchange and refresh

    def test_exchange_request_and_token(self) -> None:
        self.forge.reply(200, {
            "access_token": self.access, "refresh_token": self.refresh_value,
            "token_type": "Bearer", "scope": "a,b c", "expires_in": "3600",
        })
        token = self.exchange()
        self.assertEqual(token.model_dump(), {
            "accessToken": self.access,
            "refreshToken": self.refresh_value,
            "tokenType": "Bearer",
            "expiresAt": (NOW + timedelta(hours=1)).isoformat(),
            "scopes": ["a", "b", "c"],
        })
        self.assertNotIn(self.access, repr(token) + str(token))
        (call,) = self.forge.calls
        self.assertEqual((call["method"], call["url"]), ("POST", self.token_endpoint))
        self.assertEqual(call["headers"], {"Accept": "application/json"})
        self.assertFalse(call["allow_redirects"])
        self.assertTrue(call["verify"])
        self.assertEqual(call["json"], {
            "client_id": self.client_id,
            "client_secret": self.client_secret,
            "code": self.code,
            "code_verifier": self.verifier,
            "grant_type": "authorization_code",
            "redirect_uri": CALLBACK,
        })

    def test_exchange_omits_an_unset_redirect(self) -> None:
        self.adapter = self.make_adapter(self.make_app(redirect_uri=""))
        self.forge.reply(200, {"access_token": self.access})
        self.exchange()
        self.assertNotIn("redirect_uri", self.forge.calls[0]["json"])

    def test_exchange_requires_code_and_verifier(self) -> None:
        for blank in ("", "  ", None):
            self.refused(
                lambda blank=blank: self.adapter.exchange(blank, self.verifier),
                "invalid_request", "OAuth authorization code is required.",
            )
            self.refused(
                lambda blank=blank: self.adapter.exchange(self.code, blank), "invalid_request", "PKCE code_verifier is required."
            )
        self.assertEqual(self.forge.calls, [])

    def test_refresh_request_and_rotation(self) -> None:
        rotated, next_refresh = dummy("access"), dummy("refresh")
        self.forge.reply(200, {"access_token": rotated, "refresh_token": next_refresh, "expires_in": 60})
        token = self.adapter.refresh(self.token(refreshToken=f" {self.refresh_value} "))
        self.assertEqual((token.accessToken, token.refreshToken), (rotated, next_refresh))
        self.assertEqual(token.expiresAt, (NOW + timedelta(seconds=60)).isoformat())
        (call,) = self.forge.calls
        self.assertEqual((call["method"], call["url"]), ("POST", self.token_endpoint))
        self.assertEqual(call["json"], {
            "client_id": self.client_id,
            "client_secret": self.client_secret,
            "grant_type": "refresh_token",
            "refresh_token": self.refresh_value,
        })

    def test_refresh_without_a_refresh_token_never_reaches_the_forge(self) -> None:
        for blank in (None, "", "  "):
            self.refused(
                lambda blank=blank: self.adapter.refresh(self.token(refreshToken=blank)),
                "auth_lost", f"{self.token_label} refresh token is missing.",
            )
        self.assertEqual(self.forge.calls, [])

    def test_a_minimal_token_reply_gets_defaults(self) -> None:
        self.forge.reply(200, {"access_token": self.access})
        token = self.exchange()
        self.assertEqual((token.refreshToken, token.tokenType, token.expiresAt), (None, "bearer", None))

    def test_unusable_expiry_is_unknown(self) -> None:
        for value in (None, 0, "", "soon", [1], 1e20, "9" * 30):
            with self.subTest(expires_in=value):
                self.forge.reply(200, {"access_token": self.access, "expires_in": value})
                self.assertIsNone(self.exchange().expiresAt)

    def test_oauth_errors_in_a_200_reply(self) -> None:
        cases = [(error, "auth_lost") for error in self.grant_errors]
        cases += [(error, "invalid_request") for error in self.other_errors]
        for flow, call in self.token_calls().items():
            for error, class_ in cases:
                with self.subTest(flow=flow, error=error):
                    # An error wins even when the reply also carries a token.
                    self.forge.reply(200, {
                        "error": error, "access_token": self.access,
                        "error_description": f"{self.client_secret} {self.refresh_value} {self.code}",
                    })
                    refused = self.refused(call, class_, f"{self.name} OAuth token request failed.")
                    self.assertFalse(refused.retryable)
                    self.assertIsNone(refused.status)

    def test_http_errors_keep_their_class_and_lose_the_body(self) -> None:
        cases = (
            (401, {}, "auth_lost", False),
            (403, {}, "forbidden", False),
            (404, {}, "not_found_uncertain", True),
            (410, {}, "gone_confirmed", False),
            (422, {}, "invalid_request", False),
            (429, {"Retry-After": "30"}, "rate_limited", True),
            (500, {}, "transient", True),
        )
        for flow, call in self.token_calls().items():
            for status, headers, class_, retryable in cases:
                with self.subTest(flow=flow, status=status):
                    self.forge.reply(
                        status,
                        {"error": "invalid_grant", "message": f"{self.client_secret} {self.refresh_value} {self.code}"},
                        headers,
                    )
                    refused = self.refused(call, class_, f"{self.name} OAuth token request failed.")
                    self.assertEqual((refused.status, refused.retryable), (status, retryable))
                    self.assertEqual(refused.resume_at, headers.get("Retry-After"))

    def test_a_400_reply_says_whether_the_grant_is_lost(self) -> None:
        cases: list[tuple[object, str]] = [({"error": error}, "auth_lost") for error in self.grant_errors]
        cases += [({"error": error}, "invalid_request") for error in self.other_errors]
        cases += [(body, "invalid_request") for body in ({}, b"", b"<html>Bad Request</html>", ["invalid_grant"])]
        for flow, call in self.token_calls().items():
            for body, class_ in cases:
                with self.subTest(flow=flow, body=body):
                    self.forge.reply(400, body)
                    refused = self.refused(call, class_, f"{self.name} OAuth token request failed.")
                    self.assertEqual((refused.status, refused.retryable), (400, False))

    def test_a_redirected_token_request_is_refused_not_followed(self) -> None:
        for location, class_ in ((self.token_endpoint, "moved"), ("https://evil.example/token", "forbidden")):
            with self.subTest(location=location):
                self.forge.reply(302, b"", {"Location": location})
                refused = self.refused(self.exchange, class_, f"{self.name} OAuth token request failed.")
                self.assertIsNone(refused.new_ref)
        self.assertEqual({call["url"] for call in self.forge.calls}, {self.token_endpoint})

    def test_a_token_timeout_is_ambiguous_and_not_retryable(self) -> None:
        for call in self.token_calls().values():
            self.forge.fail(requests.Timeout())
            self.assertFalse(self.refused(call, "transient", "Request timed out; outcome unknown.").retryable)

    def test_replies_without_a_token_are_refused(self) -> None:
        empty = f"{self.name} OAuth access token was empty."
        for body, class_, message in (
            (b"", "auth_lost", empty),
            ({}, "auth_lost", empty),
            ({"access_token": ""}, "auth_lost", empty),
            ({"access_token": None}, "auth_lost", empty),
            ([self.access], "invalid_request", f"{self.name} token endpoint returned a non-object."),
            (b"access_token=form-encoded", "invalid_request", f"{self.name} token endpoint returned a non-object."),
            (b"<html>Sign in</html>", "invalid_request", f"{self.name} token endpoint returned a non-object."),
            (b"[" * 200_000, "invalid_request", f"{self.name} token endpoint returned a non-object."),
            (b"\xff\xfe", "invalid_request", f"{self.name} token endpoint returned a non-object."),
        ):
            with self.subTest(body=type(body).__name__, class_=class_):
                self.forge.reply(200, body)
                self.refused(self.exchange, class_, message)

    # Whoami

    def test_whoami_request(self) -> None:
        self.forge.reply(200, {"id": 42, "login": "ada", "username": "ada"})
        user = self.adapter.whoami(self.token(accessToken=f" {self.access} "))
        self.assertEqual(user.model_dump(), {"id": "42", "login": "ada", "isBot": False, "displayName": "ada"})
        (call,) = self.forge.calls
        self.assertEqual((call["method"], call["url"]), ("GET", self.user_endpoint))
        self.assertEqual(call["headers"], {"Authorization": f"Bearer {self.access}", **self.user_headers})
        self.assertIsNone(call["json"])

    def test_whoami_without_an_access_token_never_reaches_the_forge(self) -> None:
        for blank in ("", "  "):
            self.refused(
                lambda blank=blank: self.adapter.whoami(self.token(accessToken=blank)),
                "auth_lost", f"{self.token_label} access token is missing.",
            )
        self.assertEqual(self.forge.calls, [])

    def test_whoami_errors(self) -> None:
        gone = f"{self.name} user grant is expired or revoked."
        for status, class_, message in (
            (401, "auth_lost", gone),
            (410, "auth_lost", gone),
            (403, "forbidden", "Forge refused access."),
            (404, "not_found_uncertain", "Forge returned 404; deletion is not proven."),
            (500, "transient", "Forge request failed transiently."),
        ):
            with self.subTest(status=status):
                self.forge.reply(status, {"message": f"{self.access} rejected"})
                refused = self.refused(lambda: self.adapter.whoami(self.token()), class_, message)
                self.assertEqual(refused.status, status)

    def test_an_unidentified_profile_is_refused(self) -> None:
        for body in (b"", b"<html>Sign in</html>", {}, {"id": None, "login": "ada"}, {"id": 0}, [{"id": 1}]):
            with self.subTest(body=body):
                self.forge.reply(200, body)
                self.refused(
                    lambda: self.adapter.whoami(self.token()), "auth_lost", f"{self.name} user profile was empty."
                )

    # Configuration

    def test_the_app_repr_hides_the_secret(self) -> None:
        app = self.make_app()
        self.assertNotIn(self.client_secret, repr(app) + str(app) + f"{app}")
        self.assertIn(self.client_id, repr(app))

    def scopes_for(self, reply: dict) -> list[str]:
        self.forge.reply(200, {"access_token": self.access, **reply})
        return self.exchange().scopes

    def profile_for(self, **profile) -> tuple[str, str | None]:
        self.forge.reply(200, {"id": 7, **profile})
        user = self.adapter.whoami(self.token())
        return user.login, user.displayName


class GitHubIdentityAdapterTests(_AdapterContract, unittest.TestCase):
    name = "GitHub"
    token_label = "GitHub user"
    authorize_endpoint = "https://github.com/login/oauth/authorize"
    token_endpoint = "https://github.com/login/oauth/access_token"
    user_endpoint = "https://api.github.com/user"
    authorize_keys = ["client_id", "state", "code_challenge", "code_challenge_method", "scope", "redirect_uri"]
    scope = "read:user"
    user_headers = {"Accept": "application/vnd.github+json", "X-GitHub-Api-Version": API_VERSION}
    grant_errors = ("bad_verification_code", "bad_refresh_token", "incorrect_client_credentials")
    other_errors = (
        "redirect_uri_mismatch", "invalid_grant", "invalid_client", "unauthorized_client",
    )

    def make_app(self, **overrides):
        return GitHubOAuthApp(**{
            "client_id": self.client_id, "client_secret": self.client_secret, "redirect_uri": CALLBACK, **overrides,
        })

    def make_adapter(self, app):
        return GitHubIdentityAdapter(app, sender=self.forge, clock=lambda: NOW)

    def test_granted_scopes_come_only_from_scope(self) -> None:
        self.assertEqual(self.scopes_for({"scope": ["a", "b"]}), ["a", "b"])
        self.assertEqual(self.scopes_for({"scopes": ["a"]}), [])
        self.assertEqual(self.scopes_for({"scope": ""}), [])

    def test_profile_mapping(self) -> None:
        self.assertEqual(self.profile_for(login="ada", name="Ada L", full_name="No"), ("ada", "Ada L"))
        self.assertEqual(self.profile_for(username="ada"), ("", None))

    def test_ghes_uses_only_its_own_host(self) -> None:
        self.adapter = self.make_adapter(self.make_app(instance_kind="ghes", base_url="https://ghe.example/api/v3"))
        self.assertTrue(self.adapter.authorize_url("s", "c").startswith("https://ghe.example/login/oauth/authorize?"))
        self.forge.reply(200, {"access_token": self.access})
        self.forge.reply(200, {"id": 7, "login": "ada"})
        self.adapter.whoami(self.exchange())
        self.assertEqual(
            [call["url"] for call in self.forge.calls],
            ["https://ghe.example/login/oauth/access_token", "https://ghe.example/api/v3/user"],
        )

    def test_separate_api_and_web_hosts_are_both_reachable(self) -> None:
        self.adapter = self.make_adapter(self.make_app(
            instance_kind="ghes", base_url="https://api.example/api/v3", web_url="https://web.example",
        ))
        self.forge.reply(200, {"access_token": self.access})
        self.forge.reply(200, {"id": 7, "login": "ada"})
        self.adapter.whoami(self.exchange())
        self.assertEqual(
            [call["url"] for call in self.forge.calls],
            ["https://web.example/login/oauth/access_token", "https://api.example/api/v3/user"],
        )

    def test_insecure_roots_are_refused(self) -> None:
        for overrides in ({"web_url": "http://github.example"}, {"instance_kind": "ghes", "base_url": ""}):
            with self.subTest(overrides=overrides), self.assertRaises(ProviderError) as caught:
                self.make_adapter(self.make_app(**overrides))
            self.assertEqual(caught.exception.class_, "invalid_request")


class GitLabIdentityAdapterTests(_AdapterContract, unittest.TestCase):
    name = "GitLab"
    token_label = "GitLab user"
    authorize_endpoint = "https://gitlab.com/oauth/authorize"
    token_endpoint = "https://gitlab.com/oauth/token"
    user_endpoint = "https://gitlab.com/api/v4/user"
    authorize_keys = [
        "client_id", "response_type", "state", "code_challenge", "code_challenge_method", "scope", "redirect_uri",
    ]
    scope = "read_user"
    user_headers = {"Accept": "application/json"}
    grant_errors = ("invalid_grant", "invalid_client", "unauthorized_client")
    other_errors = ("bad_verification_code", "incorrect_client_credentials", "invalid_scope")

    def make_app(self, **overrides):
        return GitLabOAuthApp(**{
            "client_id": self.client_id, "client_secret": self.client_secret, "redirect_uri": CALLBACK, **overrides,
        })

    def make_adapter(self, app):
        return GitLabIdentityAdapter(app, sender=self.forge, clock=lambda: NOW)

    def test_granted_scopes_fall_back_to_the_scopes_key(self) -> None:
        self.assertEqual(self.scopes_for({"scope": "a", "scopes": ["b"]}), ["a"])
        self.assertEqual(self.scopes_for({"scopes": ["b", "c"]}), ["b", "c"])
        self.assertEqual(self.scopes_for({}), [])

    def test_profile_mapping(self) -> None:
        self.assertEqual(self.profile_for(username="ada", login="no", name="Ada L"), ("ada", "Ada L"))
        self.assertEqual(self.profile_for(login="ada"), ("", None))


class GiteaIdentityAdapterTests(_AdapterContract, unittest.TestCase):
    name = "Gitea"
    token_label = "Gitea"
    authorize_endpoint = "https://git.example/sub/login/oauth/authorize"
    token_endpoint = "https://git.example/sub/login/oauth/access_token"
    user_endpoint = "https://git.example/sub/api/v1/user"
    authorize_keys = [
        "client_id", "response_type", "state", "code_challenge", "code_challenge_method", "scope", "redirect_uri",
    ]
    scope = "read:user"
    user_headers = {"Accept": "application/json"}
    grant_errors = ("invalid_grant", "invalid_client", "unauthorized_client")
    other_errors = ("bad_verification_code", "incorrect_client_credentials", "invalid_scope")

    def make_app(self, **overrides):
        return GiteaOAuthApp(**{
            "client_id": self.client_id, "client_secret": self.client_secret,
            "base_url": "https://git.example/sub/api/v1", "redirect_uri": CALLBACK, **overrides,
        })

    def make_adapter(self, app):
        return GiteaIdentityAdapter(app, sender=self.forge, clock=lambda: NOW)

    def test_granted_scopes_fall_back_to_the_requested_ones(self) -> None:
        self.assertEqual(self.scopes_for({}), ["read:user"])
        self.assertEqual(self.scopes_for({"scope": " , "}), ["read:user"])
        self.assertEqual(self.scopes_for({"scopes": ["b"]}), ["read:user"])

    def test_profile_mapping(self) -> None:
        self.assertEqual(self.profile_for(login="ada", username="no", full_name=" Ada L ", name="No"), ("ada", "Ada L"))
        self.assertEqual(self.profile_for(username="ada", full_name="  "), ("ada", "ada"))

    def test_insecure_roots_are_refused(self) -> None:
        for base_url in ("", "http://git.example", "https://git.example?next=x"):
            with self.subTest(base_url=base_url), self.assertRaises(ProviderError) as caught:
                self.make_adapter(self.make_app(base_url=base_url))
            self.assertEqual(caught.exception.class_, "invalid_request")


class _LinkingContract:
    """The stored flow (begin, callback, refresh, revoke) through a real adapter."""

    provider: str
    instance_kind: str
    base_url = ""
    adapter_class: type
    grant_error: str

    def setUp(self) -> None:
        self.scratch = scratch_schema(
            self, "idflow", ledgers=(COMMENTS_LEDGER,),
            then=(migrate_workspace_tracker_tables, migrate_tracker_webhook_oauth_tables),
        )
        self.scratch.conn.commit()
        self.settings = Settings(
            _env_file=None,
            AUTH_ENABLED=True,
            OIDC_ISSUER_URL="https://idp.example.com",
            OIDC_CLIENT_ID="prism",
            OIDC_CLIENT_SECRET=dummy("oidc"),
            SESSION_SECRET=dummy("session"),
            PUBLIC_BASE_URL="https://prism.example",
            PRISM_DATABASE_URL="postgresql://prism@localhost/prism",
            TRACKER_CREDENTIAL_ROOT_KEY=SecretStr(secrets.token_hex(32)),
            TRACKER_CREDENTIAL_ROOT_KEY_ID="v1",
            TRACKER_CREDENTIAL_PREVIOUS_ROOT_KEY=SecretStr(""),
            TRACKER_CREDENTIAL_PREVIOUS_ROOT_KEY_ID="",
        )
        self.forge = _Forge()
        connectors = ConnectorService(connect=self._connect, settings=self.settings, workspace_schema=self.scratch.name)
        self.service = IdentityService(
            connect=self._connect,
            settings=self.settings,
            connector_service=connectors,
            adapter_factory=lambda app: self.adapter_class(app, sender=self.forge),
            workspace_schema=self.scratch.name,
        )
        self.client_secret = dummy("client-secret")
        for connector_id in ("cn_one", "cn_two"):
            connectors.create(
                actor_user_id="u_admin", provider=self.provider, instance_kind=self.instance_kind,
                base_url=self.base_url, connector_id=connector_id,
            )
            self.service.configure_oauth_client(
                connector_id, client_id=dummy("client"), client_secret=self.client_secret
            )
        self.access, self.refresh_value, self.code = dummy("access"), dummy("refresh"), dummy("code")

    @contextmanager
    def _connect(self):
        conn = self.scratch.connect()
        try:
            yield conn
        finally:
            conn.close()

    def begin(self) -> str:
        return self.service.begin_oauth(
            user_id="u_1", session_id="sid_1", connector_id="cn_one", callback_url=CALLBACK,
        )["state"]

    def complete(self, state: str, *, user: str = "u_1", session: str = "sid_1") -> dict:
        return self.service.complete_oauth(
            code=self.code, state_token=state, session_id=session, actor_user_id=user,
        )

    def link(self) -> dict:
        self.forge.reply(200, {"access_token": self.access, "refresh_token": self.refresh_value, "expires_in": 60})
        self.forge.reply(200, {"id": 42, "login": "ada"})
        linked = self.complete(self.begin())
        self.forge.calls.clear()
        return linked

    def rows(self) -> list[dict]:
        with self._connect() as conn:
            return conn.execute("SELECT * FROM user_identities").fetchall()

    def test_link_then_refresh(self) -> None:
        begun = self.service.begin_oauth(
            user_id="u_1", session_id="sid_1", connector_id="cn_one", callback_url=CALLBACK,
        )
        query = parse_qs(urlsplit(begun["authorizeUrl"]).query)
        self.assertEqual(query["state"], [begun["state"]])
        self.forge.reply(200, {"access_token": self.access, "refresh_token": self.refresh_value})
        self.forge.reply(200, {"id": 42, "login": "ada"})
        linked = self.complete(begun["state"])
        posted = self.forge.calls[0]["json"]
        digest = hashlib.sha256(posted["code_verifier"].encode()).digest()
        self.assertEqual(query["code_challenge"], [base64.urlsafe_b64encode(digest).decode().rstrip("=")])
        self.assertEqual((posted["code"], posted["redirect_uri"]), (self.code, CALLBACK))
        self.assertEqual((linked["forgeUserId"], linked["provider"]), ("42", self.provider))

        rotated = dummy("access")
        self.forge.reply(200, {"access_token": rotated, "expires_in": 60})
        refreshed = self.service.refresh_identity_token("u_1", "cn_one")
        self.assertEqual(self.forge.calls[-1]["json"]["refresh_token"], self.refresh_value)
        self.assertEqual(refreshed["status"], "active")
        self.assertIsNotNone(refreshed["expiresAt"])
        shown = json.dumps([linked, refreshed, self.rows()], default=str)
        for value in (self.access, rotated, self.refresh_value, self.client_secret):
            self.assertNotIn(value, shown)

    def test_a_mismatched_state_never_reaches_the_forge(self) -> None:
        state = self.begin()
        state_id = self.service._decode_state(state)[0]
        encode = self.service._encode_state
        version, body, signature = state.split(".")
        cases = {
            "invalid_state": ("", {}),
            "invalid_state_signature": (f"{version}.{body}.{signature[::-1]}x", {}),
            "unknown_or_reused_state": (encode("tos_other", "cn_one", "u_1"), {}),
            "connector_mismatch": (encode(state_id, "cn_two", "u_1"), {}),
            "user_mismatch": (encode(state_id, "cn_one", "u_2"), {"user": "u_2"}),
            "cross_user_callback": (state, {"user": "u_2"}),
            "session_expired": (state, {"session": "sid_2"}),
        }
        for reason, (token, caller) in cases.items():
            with self.subTest(reason=reason), self.assertRaises(OAuthStateError) as caught:
                self.complete(token, **caller)
            self.assertEqual(str(caught.exception), reason)
        self.assertEqual((self.forge.calls, self.rows()), ([], []))

    def test_an_expired_state_never_reaches_the_forge(self) -> None:
        state = self.begin()
        with self._connect() as conn:
            conn.execute("UPDATE tracker_oauth_states SET expires_at = NOW() - INTERVAL '1 second'")
            conn.commit()
        with self.assertRaisesRegex(OAuthStateError, "^state_expired$"):
            self.complete(state)
        with patch.object(identity_service, "STATE_TTL_SECONDS", -1):
            expired_token = self.service._encode_state("tos_x", "cn_one", "u_1")
        with self.assertRaisesRegex(OAuthStateError, "^state_expired$"):
            self.complete(expired_token)
        self.assertEqual((self.forge.calls, self.rows()), ([], []))

    def test_a_refused_exchange_or_profile_links_nothing(self) -> None:
        self.forge.reply(200, {"error": self.grant_error})
        with self.assertRaises(ProviderError) as caught:
            self.complete(self.begin())
        self.assertEqual(caught.exception.class_, "auth_lost")
        self.forge.reply(200, {"access_token": self.access})
        self.forge.reply(401, {"message": self.access})
        with self.assertRaises(ProviderError) as caught:
            self.complete(self.begin())
        self.assertEqual(caught.exception.class_, "auth_lost")
        self.assertEqual(self.rows(), [])

    def test_a_refused_refresh_keeps_the_stored_grant(self) -> None:
        self.link()
        before = self.rows()
        self.forge.reply(200, {"error": self.grant_error, "error_description": self.refresh_value})
        with self.assertRaises(ProviderError) as caught:
            self.service.refresh_identity_token("u_1", "cn_one")
        self.assertEqual(caught.exception.class_, "auth_lost")
        self.assertNotIn(self.refresh_value, str(caught.exception))
        self.assertEqual(self.rows(), before)

    def test_a_revoked_identity_cannot_refresh(self) -> None:
        self.link()
        self.service.admin_revoke(actor_user_id="u_admin", user_id="u_1", connector_id="cn_one")
        with self.assertRaises(IdentityNotFound):
            self.service.refresh_identity_token("u_1", "cn_one")
        self.assertEqual(self.forge.calls, [])
        self.assertIsNone(self.rows()[0]["token_envelope"])


@requires_scratch_postgres("GitHub account linking")
class GitHubLinkingTests(_LinkingContract, unittest.TestCase):
    provider = "github"
    instance_kind = "github.com"
    adapter_class = GitHubIdentityAdapter
    grant_error = "bad_verification_code"


@requires_scratch_postgres("Gitea account linking")
class GiteaLinkingTests(_LinkingContract, unittest.TestCase):
    provider = "gitea"
    instance_kind = "self-hosted"
    base_url = "https://git.example"
    adapter_class = GiteaIdentityAdapter
    grant_error = "invalid_grant"


if __name__ == "__main__":
    unittest.main()
