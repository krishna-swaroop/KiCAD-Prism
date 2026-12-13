"""Forgejo bot-token credentials, connection probing and repository discovery (TR-51).

Bot writes use a dedicated Forgejo bot user's access token only
(``Authorization: token <token>``). A revoked or expired bot token is
``auth_lost`` and never falls back to a user OAuth grant. Forgejo instances are
always addressed by an explicit https ``base_url`` (``<web_root>/api/v1``).
"""

from __future__ import annotations

import threading
from dataclasses import dataclass, field
from datetime import datetime, timedelta, timezone
from typing import Any, Callable, Mapping, Optional
from urllib.parse import quote, urlsplit

from app.services.trackers.capabilities import ProviderCapabilities
from app.services.trackers.contracts import Container
from app.services.trackers.errors import ProviderError
from app.services.trackers.gitea_identity import web_root_for as _gitea_web_root_for
from app.services.trackers.http import TrackerHttp
from app.services.trackers._shared import split_scopes

FORGEJO_REPOSITORY_LIMIT = 1000
FORGEJO_PAGE_LIMIT = 50
TOKEN_REFRESH_SKEW = timedelta(seconds=60)
# Forgejo fine-grained token scopes that allow creating/editing issues, comments and labels.
REQUIRED_WRITE_SCOPES = frozenset({"all", "write:issue"})

Clock = Callable[[], datetime]


def _utcnow() -> datetime:
    return datetime.now(timezone.utc)


def web_root_for(base_url: str) -> str:
    """Resolve the Forgejo web root (validates https and strips optional ``/api/v1``)."""

    return _gitea_web_root_for(base_url)


def api_root_for(base_url: str) -> str:
    """Resolve the Forgejo REST v1 root."""

    return f"{web_root_for(base_url)}/api/v1"


def forgejo_capabilities(*, api_version: str = "v1") -> ProviderCapabilities:
    """Confirmed Forgejo instance capabilities (D5)."""

    return ProviderCapabilities(
        provider="gitea",
        canEditOwnComment=True,
        canDeleteOwnComment=True,
        canEditIssueBody=True,
        # Forgejo exposes /repos/{owner}/{repo}/issues/{index}/timeline with close/reopen events.
        hasStateEvents=True,
        # Forgejo does not emit a dedicated issue-transfer timeline event.
        hasTransferEvents=False,
        # Forgejo REST JSON endpoints do not guarantee ETag/If-None-Match 304 handling.
        supportsConditionalGet=False,
        maxAssignees=10,
        apiVersion=api_version,
        instanceKind="forgejo",
    )


@dataclass
class ForgejoBotCredentials:
    """Bot writing material. The access token never appears in repr."""

    access_token: str
    base_url: str
    expires_at: Optional[datetime] = None

    def __repr__(self) -> str:
        return f"ForgejoBotCredentials(base_url={self.base_url!r})"

    def __str__(self) -> str:
        return repr(self)

    @property
    def web_root(self) -> str:
        return web_root_for(self.base_url)

    @property
    def api_root(self) -> str:
        return api_root_for(self.base_url)


@dataclass
class BotToken:
    token: str
    expires_at: Optional[datetime] = None
    scopes: list[str] = field(default_factory=list)

    def __repr__(self) -> str:
        return (
            "BotToken(redacted, "
            f"expires_at={self.expires_at.isoformat() if self.expires_at else None}, "
            f"scopes={sorted(self.scopes)})"
        )

    def __str__(self) -> str:
        return repr(self)


class ForgejoBotAuth:
    """Bot-token credentials for confirmed Forgejo instances."""

    def __init__(
        self,
        credentials: ForgejoBotCredentials,
        *,
        http: TrackerHttp | None = None,
        forge_hosts_raw: str = "",
        clock: Clock | None = None,
        sender: Callable[..., Any] | None = None,
    ) -> None:
        self.credentials = credentials
        self._clock = clock or _utcnow
        self._lock = threading.Lock()
        self._cached: BotToken | None = None
        host = urlsplit(credentials.api_root).hostname or ""
        self.http = http or TrackerHttp(
            forge_hosts_raw=forge_hosts_raw,
            extra_hosts=(host,) if host else (),
            sender=sender,
        )

    def url(self, path: str) -> str:
        root = self.credentials.api_root.rstrip("/")
        suffix = path if path.startswith("/") else f"/{path}"
        return f"{root}{suffix}"

    def bot_headers(self) -> dict[str, str]:
        return self._headers(self.token_for_write().token)

    def token_for_write(self) -> BotToken:
        """Bot token only. User OAuth material is not accepted."""

        with self._lock:
            cached = self._cached
            if cached is not None and not self._needs_refresh(cached):
                return cached
            minted = self._materialize_token()
            self._cached = minted
            return minted

    def capabilities(self, *, api_version: str = "v1") -> ProviderCapabilities:
        return forgejo_capabilities(api_version=api_version)

    def test_connection(
        self,
        *,
        remote_container_id: str | None = None,
        container_path: str | None = None,
    ) -> dict[str, Any]:
        """Probe bot identity, server version, token scopes and optional repository access.

        Does not enable writes when auth, scopes or visibility fail. Never sends
        a user OAuth token.
        """

        token = self.token_for_write()
        headers = self._headers(token.token)
        server_version = self._probe_version(headers)
        if not server_version:
            return {"ok": False, "writesEnabled": False, "pausedReason": "test_failed",
                    "permissions": {"instance": "unconfirmed"}}
        user_response = self._get_response("/user", headers=headers)
        user = user_response.json() if user_response.content else {}
        if not isinstance(user, dict) or not user.get("id"):
            raise ProviderError("auth_lost", "Forgejo bot profile was empty.")
        bot_id = str(user["id"]).strip()
        bot_login = str(user.get("login") or user.get("username") or "").strip()
        bot = {
            "id": bot_id,
            "login": bot_login,
            "isBot": True,
            "displayName": str(user.get("full_name") or "").strip() or bot_login or None,
        }

        scopes = split_scopes(user_response.headers.get("x-oauth-scopes") or "")
        token.scopes = list(scopes)
        self._cached = token

        permissions: dict[str, Any] = {"scopes": list(scopes)}
        paused_reason: str | None = None
        scopes_ok = bool(REQUIRED_WRITE_SCOPES.intersection(scope.casefold() for scope in scopes))
        permissions["issues"] = "write" if scopes_ok else "unknown"
        if scopes and not scopes_ok:
            permissions["issues"] = "read"
            paused_reason = "permissions"

        visibility: str | None = None
        container: Container | None = None
        target_id = (remote_container_id or "").strip()
        target_path = (container_path or "").strip().strip("/")
        if target_id or target_path:
            try:
                if target_id.isdigit():
                    repo_resp = self._get_response(f"/repositories/{target_id}", headers=headers)
                elif target_path and target_path.count("/") == 1:
                    repo_resp = self._get_response(f"/repos/{target_path}", headers=headers)
                else:
                    raise ProviderError("invalid_request", "Forgejo repository destination must be numeric id or owner/repo.")
                repo = repo_resp.json() if repo_resp.content else {}
                if not isinstance(repo, dict):
                    raise ProviderError("transient", "Forgejo returned a non-object repository payload.")
                container = container_from_repo(repo, fallback_id=target_id or target_path, fallback_path=target_path)
                visibility = container.visibility
                if paused_reason is None and not self.repository_writable(repo, bot_login):
                    permissions["issues"] = "unknown"
                    paused_reason = "permissions"
            except ProviderError as exc:
                if exc.class_ in {"not_found_uncertain", "forbidden", "auth_lost"}:
                    visibility = "unknown"
                    if paused_reason is None:
                        paused_reason = "visibility_unknown"
                else:
                    raise

        writes_enabled = paused_reason is None and container is not None
        if paused_reason is None:
            permissions["issues"] = "write" if writes_enabled else "unknown"
        return {
            "ok": paused_reason is None,
            "destinationCheckRequired": paused_reason is None and container is None,
            "writesEnabled": writes_enabled,
            "pausedReason": paused_reason,
            "bot": bot,
            "permissions": permissions,
            "visibility": visibility,
            "container": container.model_dump() if container is not None else None,
            "apiRoot": self.credentials.api_root,
            "serverVersion": server_version,
            "capabilities": self.capabilities().to_dto(),
        }

    def repository_writable(self, repo: Mapping[str, Any], bot_login: str) -> bool:
        path = str(repo.get("full_name") or "")
        if not path or repo.get("archived") or repo.get("has_issues") is not True or repo.get("external_tracker") is not None:
            return False
        headers = self.bot_headers()
        # The label route checks the token's write:issue scope before binding.
        # Omitting its required name cannot create a label. The repository
        # guard also accepts PR writers, so verify the issue unit separately.
        response = self.http.request(
            "POST", self.url(f"/repos/{path}/labels"), headers=headers, json_body={"color": "#ededed"},
        )
        if response.status != 422:
            if response.status not in (403, 404):
                self.http.outcome(response)
            return False

        if (repo.get("permissions") or {}).get("admin") is True:
            return True
        if not bot_login:
            return False
        # A direct collaborator's repository role covers the Issues unit.
        collaborator = self.url(f"/repos/{path}/collaborators/{quote(bot_login, safe='')}")
        membership = self.http.request("GET", collaborator, headers=headers)
        if membership.status == 204:
            role = self._get_response(
                f"/repos/{path}/collaborators/{quote(bot_login, safe='')}/permission", headers=headers,
            ).json()
            if role.get("permission") in {"write", "admin", "owner"}:
                return True
        elif membership.status != 404:
            self.http.outcome(membership)

        # For team grants, intersect this repository's issue-writing teams
        # with the authenticated bot's memberships. IDs are instance-wide.
        teams = self.http.request("GET", self.url(f"/repos/{path}/teams"), headers=headers)
        if teams.status == 405:  # personal repository
            return False
        writers = {
            team["id"] for team in self.http.outcome(teams).json()
            if (team.get("units_map") or {}).get("repo.issues") in {"write", "admin", "owner"}
        }
        page = self.url("/user/teams")
        while writers and page:
            response = self.http.outcome(self.http.request("GET", page, headers=headers))
            if any(team.get("id") in writers for team in response.json()):
                return True
            page = response.next_page()
        return False

    def list_repositories(self) -> list[dict[str, Any]]:
        """Repositories the bot user can reach, for the admin destination picker."""

        headers = self.bot_headers()
        url: Optional[str] = self.url("/user/repos")
        params: Optional[dict[str, Any]] = {"page": 1, "limit": FORGEJO_PAGE_LIMIT}
        repositories: list[dict[str, Any]] = []
        seen_ids: set[str] = set()
        while url and len(repositories) < FORGEJO_REPOSITORY_LIMIT:
            response = self.http.outcome(self.http.request("GET", url, headers=headers, params=params))
            params = None
            payload = response.json() if response.content else []
            for item in payload if isinstance(payload, list) else []:
                if not isinstance(item, dict) or item.get("id") is None:
                    continue
                if item.get("archived") is True:
                    continue
                if item.get("has_issues") is False or item.get("external_tracker") is not None:
                    continue
                repo_id = str(item["id"])
                if repo_id in seen_ids:
                    continue
                seen_ids.add(repo_id)
                repositories.append(
                    {
                        "id": repo_id,
                        "fullName": str(item.get("full_name") or ""),
                        "private": repo_visibility(item) == "private",
                        "archived": bool(item.get("archived")),
                        "htmlUrl": str(item.get("html_url") or ""),
                    }
                )
            url = response.next_page()
        return repositories

    def _probe_version(self, headers: Mapping[str, str]) -> str | None:
        url = f"{self.credentials.web_root}/api/forgejo/v1/version"
        response = self.http.request("GET", url, headers={"Accept": "application/json"})
        if response.status in (401, 403):
            # Servers with REQUIRE_SIGNIN_VIEW answer only signed-in callers.
            response = self.http.request("GET", url, headers=headers)
        if response.status in (401, 403, 404, 410):
            return None
        self.http.outcome(response)
        try:
            payload = response.json()
        except ValueError:
            return None
        version = payload.get("version") if isinstance(payload, dict) else None
        return version.strip() or None if isinstance(version, str) else None

    def _get_response(self, path: str, *, headers: Mapping[str, str]):
        response = self.http.request("GET", self.url(path), headers=headers)
        try:
            return self.http.outcome(response)
        except ProviderError as exc:
            if exc.class_ in {"auth_lost", "gone_confirmed"}:
                raise ProviderError(
                    "auth_lost",
                    "Forgejo bot token is expired or revoked.",
                    status=exc.status,
                    retryable=False,
                ) from exc
            raise

    def _materialize_token(self) -> BotToken:
        raw = (self.credentials.access_token or "").strip()
        if not raw:
            raise ProviderError("auth_lost", "Forgejo bot access token is missing.")
        if raw.startswith("user-oauth:") or raw.startswith("oauth:"):
            raise ProviderError(
                "invalid_request",
                "Bot writes require a dedicated bot access token, not a user OAuth grant.",
            )
        expires = self.credentials.expires_at
        if expires is not None and self._is_expired(expires):
            raise ProviderError("auth_lost", "Forgejo bot token is expired.")
        return BotToken(token=raw, expires_at=expires, scopes=[])

    def _needs_refresh(self, token: BotToken) -> bool:
        if token.expires_at is None:
            return False
        return self._is_expired(token.expires_at, skew=TOKEN_REFRESH_SKEW)

    def _is_expired(self, expires_at: datetime, *, skew: timedelta = timedelta(0)) -> bool:
        now = self._clock()
        if now.tzinfo is None:
            now = now.replace(tzinfo=timezone.utc)
        expires = expires_at
        if expires.tzinfo is None:
            expires = expires.replace(tzinfo=timezone.utc)
        return expires <= now + skew

    def _headers(self, token: str) -> dict[str, str]:
        return {"Authorization": f"token {token}", "Accept": "application/json"}


def repo_visibility(payload: Mapping[str, Any]) -> str:
    """Map Forgejo repository visibility onto ``public | private | unknown``."""

    if payload.get("internal") is True:
        return "public"
    if "private" in payload and payload["private"] is not None:
        return "private" if bool(payload["private"]) else "public"
    return "unknown"


def container_from_repo(
    payload: Mapping[str, Any],
    *,
    fallback_id: str,
    fallback_path: str = "",
) -> Container:
    return Container(
        remoteContainerId=str(payload.get("id") or fallback_id),
        path=str(payload.get("full_name") or fallback_path),
        visibility=repo_visibility(payload),  # type: ignore[arg-type]
    )


__all__ = [
    "BotToken",
    "FORGEJO_PAGE_LIMIT",
    "FORGEJO_REPOSITORY_LIMIT",
    "ForgejoBotAuth",
    "ForgejoBotCredentials",
    "REQUIRED_WRITE_SCOPES",
    "api_root_for",
    "container_from_repo",
    "forgejo_capabilities",
    "repo_visibility",
    "web_root_for",
]
