"""Gitea / Forgejo user OAuth identity adapter.

Same contract as the GitHub and GitLab adapters: authorize / exchange /
refresh / whoami with PKCE S256. Gitea and Forgejo (including Codeberg) are
always addressed by an https base URL; there is no default public instance.
The stable person is the numeric user id; a username rename is not a new
identity. Only ``read:user`` is requested, which Gitea 1.20+ understands and
older servers ignore.
"""

from __future__ import annotations

from dataclasses import dataclass
from typing import Any, ClassVar, Mapping
from urllib.parse import urlsplit

from app.services.trackers.errors import ProviderError
from app.services.trackers.oauth_identity import ACCEPT, OAuthIdentityAdapter

DEFAULT_SCOPES: tuple[str, ...] = ("read:user",)


def web_root_for(base_url: str) -> str:
    """The instance origin (plus sub-path), which serves both OAuth and ``/api/v1``."""

    raw = (base_url or "").strip().rstrip("/")
    if not raw:
        raise ProviderError("invalid_request", "Gitea connectors require an https base URL.")
    parsed = urlsplit(raw)
    if parsed.scheme.casefold() != "https" or not parsed.netloc:
        raise ProviderError("invalid_request", "Gitea base URL must be https.")
    if parsed.query or parsed.fragment:
        raise ProviderError("invalid_request", "Gitea base URL must not carry a query or fragment.")
    if raw.endswith("/api/v1"):
        raw = raw[: -len("/api/v1")]
    return raw


@dataclass(frozen=True)
class GiteaOAuthApp:
    """OAuth2 application registered on the instance. The secret never appears in repr."""

    provider: ClassVar[str] = "gitea"
    client_id: str
    client_secret: str
    base_url: str
    redirect_uri: str = ""
    scopes: tuple[str, ...] = DEFAULT_SCOPES

    def __repr__(self) -> str:
        return f"GiteaOAuthApp(client_id={self.client_id!r}, base_url={self.base_url!r}, scopes={self.scopes!r})"

    def __str__(self) -> str:
        return repr(self)


class GiteaIdentityAdapter(OAuthIdentityAdapter):
    """``IdentityProvider`` implementation for Gitea and Forgejo."""

    kind = "gitea"
    display_name = "Gitea"
    token_owner = "Gitea"
    default_scopes = DEFAULT_SCOPES
    authorize_path = "/login/oauth/authorize"
    authorize_params = {"response_type": "code"}
    token_path = "/login/oauth/access_token"
    grant_errors = frozenset({"invalid_grant", "invalid_client", "unauthorized_client"})
    profile_headers = {"Accept": ACCEPT}

    def _roots(self, app: GiteaOAuthApp) -> tuple[str, str]:
        web_root = web_root_for(app.base_url)
        return f"{web_root}/api/v1", web_root

    def _token_scopes(self, data: Mapping[str, Any]) -> list[str]:
        # A reply that names no scopes granted what was requested.
        scopes = [part for part in str(data.get("scope") or "").replace(",", " ").split() if part]
        return scopes or self.granted_scopes()

    def _profile_names(self, profile: Mapping[str, Any]) -> tuple[str, str]:
        login = str(profile.get("login") or profile.get("username") or "")
        return login, str(profile.get("full_name") or "").strip()


__all__ = ["DEFAULT_SCOPES", "GiteaIdentityAdapter", "GiteaOAuthApp", "web_root_for"]
