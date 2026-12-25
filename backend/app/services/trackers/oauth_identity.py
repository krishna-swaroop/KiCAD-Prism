"""User OAuth flow shared by the GitHub, GitLab and Gitea identity adapters.

Authorize / exchange / refresh / whoami with PKCE S256. What differs between
hosts is declared by each adapter: its roots, paths, grant errors, granted
scopes and profile mapping. Provider error bodies never reach a raised message.
"""

from __future__ import annotations

import hashlib
from datetime import datetime, timedelta, timezone
from typing import Any, Callable, ClassVar, Mapping
from urllib.parse import urlencode, urlsplit

from app.core.b64url import b64_encode
from app.services.trackers.contracts import ForgeUser, IdentityToken
from app.services.trackers.errors import ProviderError
from app.services.trackers.http import ForgeHttpResponse, TrackerHttp

ACCEPT = "application/json"


def _json_reply(response: ForgeHttpResponse) -> Any:
    """The decoded body: ``{}`` when empty, ``None`` when it is not JSON (a proxy's HTML page, say)."""

    if not response.content:
        return {}
    try:
        return response.json()
    except (ValueError, RecursionError):
        return None


class OAuthIdentityAdapter:
    """``IdentityProvider`` flow. Subclasses declare everything host-specific."""

    kind: ClassVar[str]
    #: Provider name in messages.
    display_name: ClassVar[str]
    #: Whose token a "token is missing" message names.
    token_owner: ClassVar[str]
    default_scopes: ClassVar[tuple[str, ...]]
    authorize_path: ClassVar[str]
    #: Authorize parameters only this host is sent, placed after ``client_id``.
    authorize_params: ClassVar[Mapping[str, str]]
    token_path: ClassVar[str]
    #: OAuth ``error`` codes that mean the grant or client is no longer accepted.
    grant_errors: ClassVar[frozenset[str]]
    #: Headers of the profile request, besides ``Authorization``.
    profile_headers: ClassVar[Mapping[str, str]]

    def __init__(
        self,
        app: Any,
        *,
        http: TrackerHttp | None = None,
        forge_hosts_raw: str = "",
        sender: Callable[..., Any] | None = None,
        clock: Callable[[], datetime] | None = None,
    ) -> None:
        self.app = app
        self._clock = clock or (lambda: datetime.now(timezone.utc))
        self.api_root, self.web_root = self._roots(app)
        hosts = (urlsplit(url).hostname for url in (self.api_root, self.web_root))
        self.http = http or TrackerHttp(
            forge_hosts_raw=forge_hosts_raw,
            extra_hosts=tuple(host for host in hosts if host),
            sender=sender,
        )

    def _roots(self, app: Any) -> tuple[str, str]:
        """The host's API and web roots; raises ``ProviderError`` when misconfigured."""

        raise NotImplementedError

    def _token_scopes(self, data: Mapping[str, Any]) -> list[str]:
        """The scopes a token reply grants."""

        raise NotImplementedError

    def _profile_names(self, profile: Mapping[str, Any]) -> tuple[str, str]:
        """The login and the (possibly empty) display name of a user profile."""

        raise NotImplementedError

    def granted_scopes(self) -> list[str]:
        """Documented grant actually requested."""

        return list(self.app.scopes or self.default_scopes)

    def authorize_url(self, state: str, pkce_challenge: str) -> str:
        if not (state or "").strip():
            raise ProviderError("invalid_request", "OAuth state is required.")
        if not (pkce_challenge or "").strip():
            raise ProviderError("invalid_request", "PKCE code_challenge is required.")
        params = {
            "client_id": self.app.client_id,
            **self.authorize_params,
            "state": state,
            "code_challenge": pkce_challenge,
            "code_challenge_method": "S256",
            "scope": " ".join(self.granted_scopes()),
        }
        if self.app.redirect_uri:
            params["redirect_uri"] = self.app.redirect_uri
        return f"{self.web_root}{self.authorize_path}?{urlencode(params)}"

    def exchange(self, code: str, pkce_verifier: str) -> IdentityToken:
        if not (code or "").strip():
            raise ProviderError("invalid_request", "OAuth authorization code is required.")
        if not (pkce_verifier or "").strip():
            raise ProviderError("invalid_request", "PKCE code_verifier is required.")
        payload = {
            "client_id": self.app.client_id,
            "client_secret": self.app.client_secret,
            "code": code,
            "code_verifier": pkce_verifier,
            "grant_type": "authorization_code",
        }
        if self.app.redirect_uri:
            payload["redirect_uri"] = self.app.redirect_uri
        return self._token_request(payload)

    def refresh(self, token: IdentityToken) -> IdentityToken:
        refresh = (token.refreshToken or "").strip()
        if not refresh:
            raise ProviderError("auth_lost", f"{self.token_owner} refresh token is missing.")
        return self._token_request({
            "client_id": self.app.client_id,
            "client_secret": self.app.client_secret,
            "grant_type": "refresh_token",
            "refresh_token": refresh,
        })

    def whoami(self, token: IdentityToken) -> ForgeUser:
        access = (token.accessToken or "").strip()
        if not access:
            raise ProviderError("auth_lost", f"{self.token_owner} access token is missing.")
        # Always the user's own Bearer token; bot credentials are never sent here.
        response = self.http.request(
            "GET",
            f"{self.api_root.rstrip('/')}/user",
            headers={"Authorization": f"Bearer {access}", **self.profile_headers},
        )
        try:
            body = self.http.outcome(response)
        except ProviderError as exc:
            if exc.class_ in {"auth_lost", "gone_confirmed"}:
                raise ProviderError(
                    "auth_lost",
                    f"{self.display_name} user grant is expired or revoked.",
                    status=exc.status,
                    retryable=False,
                ) from exc
            raise
        payload = _json_reply(body)
        if not isinstance(payload, dict) or not payload.get("id"):
            raise ProviderError("auth_lost", f"{self.display_name} user profile was empty.")
        login, name = self._profile_names(payload)
        return ForgeUser(id=str(payload["id"]), login=login, isBot=False, displayName=name or login or None)

    def pkce_challenge_s256(self, verifier: str) -> str:
        # RFC 7636 verifiers are ASCII; anything else raises instead of being hashed.
        return b64_encode(hashlib.sha256(verifier.encode("ascii")).digest())

    def _refused(self, reply: Any, message: str, *, status: int | None = None) -> ProviderError:
        """The refusal an OAuth ``error`` reply means: a lost grant, or a request that was wrong."""

        error = str(reply.get("error") or "") if isinstance(reply, dict) else ""
        return ProviderError("auth_lost" if error in self.grant_errors else "invalid_request", message, status=status)

    def _token_request(self, payload: Mapping[str, str]) -> IdentityToken:
        response = self.http.request(
            "POST",
            f"{self.web_root}{self.token_path}",
            headers={"Accept": ACCEPT},
            json_body=dict(payload),
        )
        failed = f"{self.display_name} OAuth token request failed."
        if response.status == 400:
            # RFC 6749 §5.2: the host refused the request and says why; asking again changes nothing.
            raise self._refused(_json_reply(response), failed, status=400)
        try:
            body = self.http.outcome(response)
        except ProviderError as exc:
            raise ProviderError(
                exc.class_, failed, status=exc.status, retryable=exc.retryable, resume_at=exc.resume_at,
            ) from exc
        data = _json_reply(body)
        if not isinstance(data, dict):
            raise ProviderError("invalid_request", f"{self.display_name} token endpoint returned a non-object.")
        if data.get("error"):
            raise self._refused(data, failed)
        access = str(data.get("access_token") or "")
        if not access:
            raise ProviderError("auth_lost", f"{self.display_name} OAuth access token was empty.")
        expires_in = data.get("expires_in")
        expires_at = None
        if expires_in:
            try:
                expires_at = (self._clock() + timedelta(seconds=int(expires_in))).isoformat()
            except (TypeError, ValueError, OverflowError):
                expires_at = None
        return IdentityToken(
            accessToken=access,
            refreshToken=str(data.get("refresh_token") or "") or None,
            tokenType=str(data.get("token_type") or "bearer"),
            expiresAt=expires_at,
            scopes=self._token_scopes(data),
        )


__all__ = ["ACCEPT", "OAuthIdentityAdapter"]
