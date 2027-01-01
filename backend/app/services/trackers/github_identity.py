"""GitHub user OAuth identity adapter (TR-20, C3).

Authorize / exchange / refresh / whoami with PKCE S256. The stable person
is GitHub's numeric user id; a login rename is not a new identity. User
tokens never substitute for installation tokens, and installation tokens
are never sent on these endpoints.
"""

from __future__ import annotations

from dataclasses import dataclass
from typing import Any, ClassVar, Mapping
from urllib.parse import urlsplit, urlunsplit

from app.services.trackers.errors import ProviderError
from app.services.trackers.github_auth import API_VERSION, api_root_for
from app.services.trackers.oauth_identity import OAuthIdentityAdapter
from app.services.trackers._shared import split_scopes as _split_scopes

GITHUB_COM_WEB = "https://github.com"
API_ACCEPT = "application/vnd.github+json"
DEFAULT_SCOPES: tuple[str, ...] = ("read:user",)
AUTH_USER = "user"


@dataclass(frozen=True)
class GitHubOAuthApp:
    """Public OAuth App registration. Client secret never appears in repr."""

    provider: ClassVar[str] = "github"
    client_id: str
    client_secret: str
    instance_kind: str = "github.com"
    base_url: str = ""
    web_url: str = ""
    redirect_uri: str = ""
    scopes: tuple[str, ...] = DEFAULT_SCOPES

    def __repr__(self) -> str:
        return (
            "GitHubOAuthApp("
            f"client_id={self.client_id!r}, instance_kind={self.instance_kind!r}, "
            f"base_url={self.base_url!r}, web_url={self.web_url!r}, "
            f"scopes={self.scopes!r})"
        )

    def __str__(self) -> str:
        return repr(self)


class GitHubIdentityAdapter(OAuthIdentityAdapter):
    """``IdentityProvider`` implementation for github.com and GHES."""

    kind = "github"
    display_name = "GitHub"
    token_owner = "GitHub user"
    default_scopes = DEFAULT_SCOPES
    authorize_path = "/login/oauth/authorize"
    # GitHub alone is not sent ``response_type``.
    authorize_params = {}
    token_path = "/login/oauth/access_token"
    grant_errors = frozenset({"bad_verification_code", "bad_refresh_token", "incorrect_client_credentials"})
    profile_headers = {"Accept": API_ACCEPT, "X-GitHub-Api-Version": API_VERSION}

    def _roots(self, app: GitHubOAuthApp) -> tuple[str, str]:
        return (
            api_root_for(instance_kind=app.instance_kind, base_url=app.base_url),
            web_root_for(instance_kind=app.instance_kind, web_url=app.web_url, base_url=app.base_url),
        )

    def _token_scopes(self, data: Mapping[str, Any]) -> list[str]:
        return _split_scopes(data.get("scope"))

    def _profile_names(self, profile: Mapping[str, Any]) -> tuple[str, str]:
        return str(profile.get("login") or ""), str(profile.get("name") or "")


def web_root_for(*, instance_kind: str, base_url: str = "", web_url: str = "") -> str:
    """Web origin of github.com or a GHES instance (OAuth pages, issue and comment links)."""

    kind = (instance_kind or "").strip().casefold()
    explicit = (web_url or "").strip().rstrip("/")
    if explicit:
        parsed = urlsplit(explicit)
        if parsed.scheme.casefold() != "https" or not parsed.netloc:
            raise ProviderError("invalid_request", "GitHub OAuth web URL must be https.")
        return explicit
    if kind in {"ghes", "github_enterprise", "github-enterprise"}:
        api = (base_url or "").strip().rstrip("/")
        parsed = urlsplit(api)
        if parsed.scheme.casefold() != "https" or not parsed.netloc:
            raise ProviderError("invalid_request", "GHES OAuth requires an https base URL.")
        path = parsed.path.rstrip("/")
        if path.endswith("/api/v3"):
            path = path[: -len("/api/v3")]
        return urlunsplit((parsed.scheme, parsed.netloc, path, "", "")).rstrip("/")
    return GITHUB_COM_WEB


__all__ = [
    "AUTH_USER",
    "DEFAULT_SCOPES",
    "GitHubIdentityAdapter",
    "GitHubOAuthApp",
]
