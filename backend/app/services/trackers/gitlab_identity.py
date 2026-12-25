"""GitLab user OAuth identity adapter (TR-47, C3, C9).

Authorize / exchange / refresh / whoami with PKCE S256. The stable person is
GitLab's numeric user id; a username rename is not a new identity. User
tokens never substitute for bot/service-account write credentials, and bot
tokens are never sent on these endpoints.

Self-hosted base paths come from the connector; gitlab.com never inherits a
self-hosted root. Granted scopes are documented as actually requested
(``read_user`` by default — identity linking only).
"""

from __future__ import annotations

from dataclasses import dataclass
from typing import Any, ClassVar, Mapping

from app.services.trackers.gitlab_auth import api_root_for, web_root_for
from app.services.trackers.oauth_identity import ACCEPT, OAuthIdentityAdapter
from app.services.trackers._shared import split_scopes as _split_scopes

DEFAULT_SCOPES: tuple[str, ...] = ("read_user",)
AUTH_USER = "user"


@dataclass(frozen=True)
class GitLabOAuthApp:
    """Public OAuth App registration. Client secret never appears in repr."""

    provider: ClassVar[str] = "gitlab"
    client_id: str
    client_secret: str
    instance_kind: str = "gitlab.com"
    base_url: str = ""
    web_url: str = ""
    redirect_uri: str = ""
    scopes: tuple[str, ...] = DEFAULT_SCOPES

    def __repr__(self) -> str:
        return (
            "GitLabOAuthApp("
            f"client_id={self.client_id!r}, instance_kind={self.instance_kind!r}, "
            f"base_url={self.base_url!r}, web_url={self.web_url!r}, "
            f"scopes={self.scopes!r})"
        )

    def __str__(self) -> str:
        return repr(self)


class GitLabIdentityAdapter(OAuthIdentityAdapter):
    """``IdentityProvider`` implementation for gitlab.com and self-hosted GitLab."""

    kind = "gitlab"
    display_name = "GitLab"
    token_owner = "GitLab user"
    default_scopes = DEFAULT_SCOPES
    authorize_path = "/oauth/authorize"
    authorize_params = {"response_type": "code"}
    token_path = "/oauth/token"
    grant_errors = frozenset({"invalid_grant", "invalid_client", "unauthorized_client"})
    profile_headers = {"Accept": ACCEPT}

    def _roots(self, app: GitLabOAuthApp) -> tuple[str, str]:
        return (
            api_root_for(instance_kind=app.instance_kind, base_url=app.base_url),
            web_root_for(instance_kind=app.instance_kind, base_url=app.base_url, web_url=app.web_url),
        )

    def _token_scopes(self, data: Mapping[str, Any]) -> list[str]:
        return _split_scopes(data.get("scope") or data.get("scopes"))

    def _profile_names(self, profile: Mapping[str, Any]) -> tuple[str, str]:
        return str(profile.get("username") or ""), str(profile.get("name") or "")


__all__ = [
    "AUTH_USER",
    "DEFAULT_SCOPES",
    "GitLabIdentityAdapter",
    "GitLabOAuthApp",
]
