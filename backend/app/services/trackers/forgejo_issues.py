"""Forgejo issue, destination, label and timeline adapter (TR-52).

Maps Forgejo REST v1 issues onto the frozen tracker DTOs:

- ``externalId`` is Forgejo's immutable numeric issue ``id``; ``number`` is the
  repository-scoped issue index used in REST routes.
- Pull requests are excluded both by requesting ``type=issues`` and by dropping
  any payload carrying a truthy ``pull_request`` object.
- Labels in Forgejo's issue endpoints are integer IDs (not names). This adapter
  resolves and creates repository labels before attaching them, and preserves
  non-Prism human labels when updating an issue (D5).
- State transitions come from ``/issues/{index}/timeline`` (mapping Forgejo's
  ``close`` / ``reopen`` event types to ``closed`` / ``reopened``).
- Forgejo has no pre-issue file upload API (``POST /issues/{index}/assets``
  requires an existing issue and attaches files to the issue card), so this
  adapter intentionally omits ``upload_file`` and lets ``attachment_links``
  issue Prism signed expiring URLs.
"""

from __future__ import annotations

from typing import Any, Mapping, Optional, Sequence

from app.services.trackers.capabilities import ProviderCapabilities
from app.services.trackers.contracts import (
    Container,
    Destination,
    ForgeUser,
    IssueDraft,
    IssuePatch,
    IssueRead,
    NotModified,
    RemoteAssignee,
    RemoteChange,
    RemoteEvent,
    RemoteIssue,
    RemoteVersion,
    UncertainAbsence,
    UpdateCursor,
    assert_no_owner_repo,
)
from app.services.trackers.errors import ProviderError
from app.services.trackers.forge_client import ForgeClient, read_outcome
from app.services.trackers.forgejo_auth import (
    FORGEJO_PAGE_LIMIT,
    ForgejoBotAuth,
    container_from_repo,
    repo_visibility,
)
from app.services.trackers.github_recovery import IssuePage, IssuePageFetcher, RecoveryCandidate
from app.services.trackers.github_updates import parse_iso8601
from app.services.trackers.http import TrackerHttp
from app.services.trackers._shared import compose_body as _compose_body

# Fresh poll checkpoints start here and are never sent as ``since``.
DEFAULT_SINCE = "1970-01-01T00:00:00Z"
_TIMELINE_STATE_EVENTS = {
    "close": "closed",
    "closed": "closed",
    "reopen": "reopened",
    "reopened": "reopened",
}
_PRISM_LABEL_PREFIXES = ("severity:", "class:", "board:")


class ForgejoIssueAdapter:
    """Bot-token issue operations against one Forgejo repository."""

    kind = "gitea"

    def __init__(
        self,
        auth: ForgejoBotAuth,
        *,
        http: TrackerHttp | None = None,
        bot_user_id: str | None = None,
        bot_login: str | None = None,
    ) -> None:
        self.auth = auth
        self.http = http or auth.http
        self.client = ForgeClient(self.http, auth.bot_headers, forge="Forgejo", noun="issue")
        self.bot_user_id = (bot_user_id or "").strip()
        self.bot_login = (bot_login or "").strip()

    def capabilities(self) -> ProviderCapabilities:
        return self.auth.capabilities()

    # --- containers -----------------------------------------------------------

    def get_container(self, dest: Destination) -> Container:
        remote_id = str(dest.remoteContainerId or "").strip()
        if remote_id.isdigit():
            response = self.client.request("GET", self.auth.url(f"/repositories/{remote_id}"))
        else:
            owner, repo = _owner_repo(dest)
            response = self.client.request("GET", self.auth.url(f"/repos/{owner}/{repo}"))
        payload = self.client.json_object(response)
        if not self.auth.repository_writable(payload, self.bot_login):
            raise ProviderError("forbidden", "Forgejo issue write access could not be verified for this repository.")
        container = container_from_repo(
            payload,
            fallback_id=dest.remoteContainerId,
            fallback_path=dest.containerPath,
        )
        assert_no_owner_repo(container)
        return container

    # --- issues ---------------------------------------------------------------

    def create_issue(self, dest: Destination, draft: IssueDraft, op_id: str) -> RemoteIssue:
        del op_id
        owner, repo = _writable_owner_repo(dest, self.auth, self.client, self.bot_login)
        label_ids = self._ensure_label_ids(dest, draft.labels) if draft.labels else []
        payload: dict[str, Any] = {"title": draft.title, "body": _compose_body(draft)}
        if label_ids:
            payload["labels"] = label_ids
        response = self.client.request(
            "POST",
            self.auth.url(f"/repos/{owner}/{repo}/issues"),
            json_body=payload,
        )
        issue = self._issue_from(self.client.json_object(response), dest)
        if draft.assignees:
            assigned = self._try_assign(dest, issue, draft.assignees)
            if assigned is not None:
                return assigned
        return issue

    def find_by_marker(
        self, dest: Destination, marker: str, since: Optional[str] = None
    ) -> Optional[RemoteIssue]:
        needle = (marker or "").strip()
        if not needle:
            return None
        if not self.bot_user_id and not self.bot_login:
            raise ProviderError(
                "capability_missing",
                "Forgejo bot identity is unknown; cannot scan issues by marker.",
            )
        owner, repo = _owner_repo(dest)
        params: dict[str, Any] = {"state": "all", "type": "issues", "limit": FORGEJO_PAGE_LIMIT}
        if self.bot_login:
            params["created_by"] = self.bot_login
        if since:
            params["since"] = since
        cursor: Optional[str] = None
        while True:
            url = cursor or self.auth.url(f"/repos/{owner}/{repo}/issues")
            response = self.client.request("GET", url, params=None if cursor else params)
            for item in self.client.json_list(response):
                if not isinstance(item, dict) or _is_pull_request(item):
                    continue
                if needle not in str(item.get("body") or ""):
                    continue
                if not self._authored_by_bot(item):
                    continue
                return self._issue_from(item, dest)
            cursor = response.next_page()
            if not cursor:
                return None

    def recovery_issue_pages(self, dest: Destination, *, since: Optional[str] = None) -> IssuePageFetcher:
        """Pages of bot-authored issues as recovery candidates; pull requests are dropped."""

        owner, repo = _owner_repo(dest)
        first_url = self.auth.url(f"/repos/{owner}/{repo}/issues")
        params: dict[str, Any] = {"state": "all", "type": "issues", "limit": FORGEJO_PAGE_LIMIT}
        if self.bot_login:
            params["created_by"] = self.bot_login
        if since:
            params["since"] = since

        def fetch(cursor: Optional[str]) -> IssuePage:
            response = self.client.request("GET", cursor or first_url, params=None if cursor else params)
            items = [
                RecoveryCandidate(
                    external_id=str(item.get("id") or ""),
                    number=int(item["number"]) if item.get("number") is not None else None,
                    url=str(item.get("html_url") or item.get("url") or "") or None,
                    body=str(item.get("body") or ""),
                    author_id=str((item.get("user") or {}).get("id") or ""),
                )
                for item in self.client.json_list(response)
                if isinstance(item, dict) and not _is_pull_request(item)
            ]
            return items, response.next_page()

        return fetch

    def get_issue(self, dest: Destination, ext_id: str, etag: Optional[str] = None) -> IssueRead:
        del etag
        owner, repo = _owner_repo(dest)
        url = self.auth.url(f"/repos/{owner}/{repo}/issues/{ext_id}")
        try:
            response = self.client.request("GET", url)
        except ProviderError as exc:
            return read_outcome(exc)
        if response.status == 304:
            return NotModified(etag=response.etag)
        payload = self.client.json_object(response)
        if _is_pull_request(payload):
            return UncertainAbsence(status=404)
        return self._issue_from(payload, dest)

    def update_issue(self, dest: Destination, ext_id: str, patch: IssuePatch) -> RemoteIssue:
        owner, repo = _writable_owner_repo(dest, self.auth, self.client, self.bot_login)
        body: dict[str, Any] = {}
        if patch.title is not None:
            body["title"] = patch.title
        if patch.proseBlock is not None:
            body["body"] = patch.proseBlock

        issue_payload: dict[str, Any]
        if body:
            response = self.client.request(
                "PATCH",
                self.auth.url(f"/repos/{owner}/{repo}/issues/{ext_id}"),
                json_body=body,
            )
            issue_payload = self.client.json_object(response)
        else:
            response = self.client.request("GET", self.auth.url(f"/repos/{owner}/{repo}/issues/{ext_id}"))
            issue_payload = self.client.json_object(response)

        if patch.labels is not None:
            prism_label_ids = self._ensure_label_ids(dest, patch.labels)
            preserved_ids = _non_prism_label_ids(issue_payload.get("labels"))
            merged_ids = list(dict.fromkeys([*preserved_ids, *prism_label_ids]))
            label_resp = self.client.request(
                "PUT",
                self.auth.url(f"/repos/{owner}/{repo}/issues/{ext_id}/labels"),
                json_body={"labels": merged_ids},
            )
            updated_labels = self.client.json_list(label_resp)
            issue_payload = {**issue_payload, "labels": updated_labels}

        return self._issue_from(issue_payload, dest)

    def set_state(self, dest: Destination, ext_id: str, state: str, note: str) -> RemoteIssue:
        del note
        if state not in {"open", "closed"}:
            raise ProviderError("invalid_request", "Issue state must be open or closed.")
        owner, repo = _writable_owner_repo(dest, self.auth, self.client, self.bot_login)
        response = self.client.request(
            "PATCH",
            self.auth.url(f"/repos/{owner}/{repo}/issues/{ext_id}"),
            json_body={"state": state},
        )
        return self._issue_from(self.client.json_object(response), dest)

    def list_updates(
        self, dest: Destination, since_cursor: UpdateCursor
    ) -> tuple[list[RemoteChange], UpdateCursor]:
        owner, repo = _owner_repo(dest)
        params: dict[str, Any] = {"state": "all", "type": "issues", "limit": FORGEJO_PAGE_LIMIT}
        if since_cursor.since and since_cursor.since > DEFAULT_SINCE:
            params["since"] = since_cursor.since
        url = since_cursor.page or self.auth.url(f"/repos/{owner}/{repo}/issues")
        response = self.client.request("GET", url, params=None if since_cursor.page else params)
        changes: list[RemoteChange] = []
        latest = since_cursor.since
        for item in self.client.json_list(response):
            if not isinstance(item, dict) or _is_pull_request(item):
                continue
            if not item.get("id") or not item.get("number"):
                raise ProviderError("transient", "Forgejo returned an incomplete issue reference.")
            updated = str(item.get("updated_at") or "")
            changes.append(
                RemoteChange(
                    objectKind="issue",
                    remoteContainerId=dest.remoteContainerId,
                    externalId=str(item.get("id") or ""),
                    externalNumber=item["number"],
                    observedUpdatedAt=updated or None,
                )
            )
            if updated and (not latest or parse_iso8601(updated) > parse_iso8601(latest)):
                latest = updated
        return changes, UpdateCursor(since=latest or since_cursor.since, page=response.next_page())

    def list_events(self, dest: Destination, ext_id: str) -> Sequence[RemoteEvent]:
        owner, repo = _owner_repo(dest)
        events: list[RemoteEvent] = []
        url: Optional[str] = self.auth.url(f"/repos/{owner}/{repo}/issues/{ext_id}/timeline")
        params: dict[str, Any] | None = {"limit": FORGEJO_PAGE_LIMIT}
        while url:
            response = self.client.request("GET", url, params=params)
            params = None
            for item in self.client.json_list(response):
                if not isinstance(item, dict):
                    continue
                raw_type = str(item.get("type") or "").strip().casefold()
                mapped = _TIMELINE_STATE_EVENTS.get(raw_type)
                if not mapped:
                    continue
                actor_raw = item.get("user")
                actor = forgejo_user(actor_raw) if isinstance(actor_raw, dict) else None
                events.append(
                    RemoteEvent(
                        externalId=str(ext_id),
                        eventId=str(item.get("id") or ""),
                        event=mapped,
                        createdAt=str(item.get("created_at") or ""),
                        actor=actor,
                    )
                )
            url = response.next_page()
        return events

    def ensure_labels(self, dest: Destination, labels: Sequence[str]) -> None:
        _writable_owner_repo(dest, self.auth, self.client, self.bot_login)
        self._ensure_label_ids(dest, labels)

    def can_assign(self, dest: Destination, forge_login: str) -> bool:
        login = (forge_login or "").strip()
        if not login:
            return False
        owner, repo = _owner_repo(dest)
        url: Optional[str] = self.auth.url(f"/repos/{owner}/{repo}/assignees")
        params: dict[str, Any] | None = {"limit": FORGEJO_PAGE_LIMIT}
        while url:
            try:
                response = self.client.request("GET", url, params=params)
            except ProviderError as exc:
                if exc.class_ in {"not_found_uncertain", "forbidden", "gone_confirmed"}:
                    return False
                raise
            params = None
            for user in self.client.json_list(response):
                if not isinstance(user, dict):
                    continue
                candidate = str(user.get("login") or user.get("username") or "").strip()
                if candidate and candidate.casefold() == login.casefold():
                    return True
            url = response.next_page()
        return False

    # --- helpers --------------------------------------------------------------

    def _ensure_label_ids(self, dest: Destination, labels: Sequence[str]) -> list[int]:
        wanted = [str(name or "").strip() for name in labels if str(name or "").strip()]
        if not wanted:
            return []
        owner, repo = _owner_repo(dest)
        existing_by_name = self._label_ids(f"/repos/{owner}/{repo}/labels")
        if any(label.casefold() not in existing_by_name for label in wanted):
            try:
                org_labels = self._label_ids(f"/orgs/{owner}/labels")
            except ProviderError as exc:
                # Personal owners have no organization labels; minimally scoped
                # tokens may have access only to the repository label list.
                if exc.class_ not in {"not_found_uncertain", "forbidden"}:
                    raise
            else:
                existing_by_name = org_labels | existing_by_name

        resolved: list[int] = []
        for label in wanted:
            key = label.casefold()
            label_id = existing_by_name.get(key)
            if label_id is None:
                created = self.client.json_object(
                    self.client.request(
                        "POST",
                        self.auth.url(f"/repos/{owner}/{repo}/labels"),
                        json_body={"name": label, "color": "#ededed"},
                    )
                )
                if created.get("id") is not None:
                    label_id = int(created["id"])
                    existing_by_name[key] = label_id
            if label_id is not None and label_id not in resolved:
                resolved.append(label_id)
        return resolved

    def _label_ids(self, path: str) -> dict[str, int]:
        existing_by_name: dict[str, int] = {}
        url: Optional[str] = self.auth.url(path)
        params: dict[str, Any] | None = {"limit": FORGEJO_PAGE_LIMIT}
        while url:
            response = self.client.request("GET", url, params=params)
            params = None
            for item in self.client.json_list(response):
                if not isinstance(item, dict) or item.get("id") is None:
                    continue
                name = str(item.get("name") or "").strip()
                if name:
                    existing_by_name[name.casefold()] = int(item["id"])
            url = response.next_page()
        return existing_by_name

    def _try_assign(self, dest: Destination, issue: RemoteIssue, logins: Sequence[str]) -> Optional[RemoteIssue]:
        owner, repo = _owner_repo(dest)
        number = issue.number if issue.number is not None else issue.externalId
        max_assignees = self.capabilities().maxAssignees or 10
        try:
            allowed = [login for login in logins if self.can_assign(dest, login)][:max_assignees]
            if not allowed:
                return None
            response = self.client.request(
                "PATCH",
                self.auth.url(f"/repos/{owner}/{repo}/issues/{number}"),
                json_body={"assignees": allowed},
            )
        except ProviderError:
            # D8: assignment failure never fails issue creation.
            return None
        return self._issue_from(self.client.json_object(response), dest)

    def _issue_from(self, payload: Mapping[str, Any], dest: Destination) -> RemoteIssue:
        author_raw = payload.get("user") if isinstance(payload.get("user"), dict) else {}
        repository = payload.get("repository") if isinstance(payload.get("repository"), dict) else {}
        container_id = str(repository.get("id") or dest.remoteContainerId)
        container_path = str(repository.get("full_name") or dest.containerPath)
        labels: list[str] = []
        for item in payload.get("labels") or []:
            if isinstance(item, dict) and item.get("name"):
                labels.append(str(item["name"]))
            elif isinstance(item, str):
                labels.append(item)
        assignees: list[RemoteAssignee] = []
        for item in payload.get("assignees") or []:
            if isinstance(item, dict) and item.get("id") is not None:
                assignees.append(
                    RemoteAssignee(
                        id=str(item["id"]),
                        login=str(item.get("login") or item.get("username") or ""),
                    )
                )
        number = int(payload["number"]) if payload.get("number") is not None else None
        url = str(payload.get("html_url") or "")
        if not url and number is not None:
            url = f"{self.auth.credentials.web_root}/{dest.containerPath.strip('/')}/issues/{number}"
        issue = RemoteIssue(
            externalId=str(payload.get("id") or ""),
            url=url,
            number=number,
            title=str(payload.get("title") or ""),
            body=str(payload.get("body") or ""),
            state="closed" if str(payload.get("state") or "").casefold() == "closed" else "open",
            labels=labels,
            assignees=assignees,
            author=forgejo_user(author_raw),
            version=RemoteVersion(
                updatedAt=str(payload.get("updated_at") or "") or None,
                etag=None,
            ),
            container={"remoteContainerId": container_id, "path": container_path},
            actor=None,
        )
        assert_no_owner_repo(issue)
        return issue

    def _authored_by_bot(self, payload: Mapping[str, Any]) -> bool:
        user = payload.get("user") if isinstance(payload.get("user"), dict) else {}
        author_id = str(user.get("id") or "")
        author_login = str(user.get("login") or user.get("username") or "")
        if self.bot_user_id and author_id != self.bot_user_id:
            return False
        if self.bot_login and author_login.casefold() != self.bot_login.casefold():
            return False
        return bool(self.bot_user_id or self.bot_login)


def forgejo_user(payload: Mapping[str, Any]) -> ForgeUser:
    login = str(payload.get("login") or payload.get("username") or "")
    display = str(payload.get("full_name") or "").strip() or None
    return ForgeUser(
        id=str(payload.get("id") or ""),
        login=login,
        isBot=bool(payload.get("is_bot")) or login.casefold().endswith("[bot]"),
        displayName=display,
    )


def _writable_owner_repo(
    dest: Destination, auth: ForgejoBotAuth, client: ForgeClient, bot_login: str,
) -> tuple[str, str]:
    owner, repo = _owner_repo(dest)
    # The path may have been reassigned since setup, or a private repository
    # opened to the instance. Check before sending any discussion content.
    payload = client.json_object(client.request("GET", auth.url(f"/repos/{owner}/{repo}")))
    if str(payload.get("id")) != dest.remoteContainerId:
        raise ProviderError("moved", "The repository at the configured path has changed.")
    visibility = repo_visibility(payload)
    if visibility == "unknown" or (visibility == "public" and dest.visibility != "public"):
        raise ProviderError("visibility", "Confirm the repository visibility before publishing.")
    if not auth.repository_writable(payload, bot_login):
        raise ProviderError("forbidden", "Forgejo issue write access could not be verified for this repository.")
    return owner, repo


def _owner_repo(dest: Destination) -> tuple[str, str]:
    path = (dest.containerPath or "").strip().strip("/")
    if path.count("/") != 1:
        raise ProviderError("invalid_request", "Forgejo destination path must be owner/repo.")
    owner, repo = path.split("/", 1)
    if not owner or not repo:
        raise ProviderError("invalid_request", "Forgejo destination path must be owner/repo.")
    return owner, repo


def _is_pull_request(payload: Mapping[str, Any]) -> bool:
    return bool(payload.get("pull_request"))


def _non_prism_label_ids(labels: Any) -> list[int]:
    preserved: list[int] = []
    for item in labels or []:
        if not isinstance(item, dict) or item.get("id") is None:
            continue
        name = str(item.get("name") or "").strip().casefold()
        if name == "prism" or name.startswith(_PRISM_LABEL_PREFIXES):
            continue
        preserved.append(int(item["id"]))
    return preserved


__all__ = ["DEFAULT_SINCE", "ForgejoIssueAdapter", "forgejo_user"]
