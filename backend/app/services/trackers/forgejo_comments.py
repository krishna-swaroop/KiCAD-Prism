"""Forgejo issue-comment adapter (TR-52).

Create/edit/delete/read and complete comment enumeration against Forgejo REST v1.
The bot may edit or delete only comments it authored (D5); attempting to mutate
another user's comment raises ``capability_missing``.
"""

from __future__ import annotations

from typing import Any, Mapping, Optional

from app.services.trackers.capabilities import require_capability
from app.services.trackers.contracts import (
    CommentRead,
    Destination,
    ForbiddenRead,
    GoneConfirmed,
    NotModified,
    PageCursor,
    RemoteComment,
    RemoteVersion,
    assert_no_owner_repo,
)
from app.services.trackers.errors import ProviderError
from app.services.trackers.forge_client import ForgeClient, read_outcome
from app.services.trackers.forgejo_auth import FORGEJO_PAGE_LIMIT, ForgejoBotAuth
from app.services.trackers.forgejo_issues import _owner_repo, _writable_owner_repo, forgejo_user
from app.services.trackers.github_comments import comment_body_hash
from app.services.trackers.github_recovery import CommentPageFetcher, make_comment_page_fetcher
from app.services.trackers.http import TrackerHttp


class ForgejoCommentAdapter:
    """Bot-token comment operations against one Forgejo repository."""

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
        self.client = ForgeClient(self.http, auth.bot_headers, forge="Forgejo", noun="comment")
        self.bot_user_id = (bot_user_id or "").strip()
        self.bot_login = (bot_login or "").strip()

    def add_comment(
        self,
        dest: Destination,
        ext_id: str,
        body: str,
        op_id: str,
        *,
        issue_id: str | None = None,
    ) -> RemoteComment:
        del op_id
        owner, repo = _writable_owner_repo(dest, self.auth, self.client, self.bot_login)
        response = self.client.request(
            "POST",
            self.auth.url(f"/repos/{owner}/{repo}/issues/{ext_id}/comments"),
            json_body={"body": body},
        )
        return self._comment_from(
            self.client.json_object(response),
            dest,
            issue_id=issue_id,
            issue_number=str(ext_id),
        )

    def edit_comment(self, dest: Destination, ext_cid: str, body: str) -> RemoteComment:
        current = self._require_comment(dest, ext_cid)
        self._require_own(current, action="edit")
        require_capability(self.auth.capabilities(), "canEditOwnComment")
        owner, repo = _writable_owner_repo(dest, self.auth, self.client, self.bot_login)
        response = self.client.request(
            "PATCH",
            self.auth.url(f"/repos/{owner}/{repo}/issues/comments/{ext_cid}"),
            json_body={"body": body},
        )
        return self._comment_from(
            self.client.json_object(response),
            dest,
            issue_id=current.externalId or None,
            issue_number=str(current.externalNumber) if current.externalNumber is not None else None,
        )

    def delete_comment(self, dest: Destination, ext_cid: str) -> None:
        current = self._require_comment(dest, ext_cid)
        self._require_own(current, action="delete")
        require_capability(self.auth.capabilities(), "canDeleteOwnComment")
        owner, repo = _writable_owner_repo(dest, self.auth, self.client, self.bot_login)
        self.client.request("DELETE", self.auth.url(f"/repos/{owner}/{repo}/issues/comments/{ext_cid}"))

    def get_comment(self, dest: Destination, ext_cid: str, etag: Optional[str] = None) -> CommentRead:
        del etag
        owner, repo = _owner_repo(dest)
        url = self.auth.url(f"/repos/{owner}/{repo}/issues/comments/{ext_cid}")
        try:
            response = self.client.request("GET", url)
        except ProviderError as exc:
            return read_outcome(exc, allow_moved=False)
        if response.status == 304:
            return NotModified(etag=response.etag)
        return self._comment_from(self.client.json_object(response), dest)

    def list_comments(
        self,
        dest: Destination,
        issue: str,
        cursor: Optional[PageCursor] = None,
        *,
        issue_id: str | None = None,
    ) -> tuple[list[RemoteComment], Optional[PageCursor]]:
        owner, repo = _owner_repo(dest)
        if cursor and cursor.value:
            url, params = cursor.value, None
        else:
            url = self.auth.url(f"/repos/{owner}/{repo}/issues/{issue}/comments")
            params = {"limit": FORGEJO_PAGE_LIMIT}
        # A failed page raises; it is never an empty complete listing (C7).
        response = self.client.request("GET", url, params=params)
        comments = [
            self._comment_from(item, dest, issue_id=issue_id, issue_number=str(issue))
            for item in self.client.json_list(response)
            if isinstance(item, dict)
        ]
        next_page = response.next_page()
        if next_page:
            return comments, PageCursor(value=next_page, exhausted=False)
        return comments, PageCursor(value="", exhausted=True)

    def recovery_comment_pages(self, dest: Destination, issue: str) -> CommentPageFetcher:
        """Pages of the issue's comments for a reply recovery scan."""

        return make_comment_page_fetcher(self, dest, issue)

    def find_comment_by_marker(
        self,
        dest: Destination,
        issue: str,
        marker: str,
        *,
        issue_id: str | None = None,
    ) -> Optional[RemoteComment]:
        needle = (marker or "").strip()
        if not needle:
            return None
        if not self.bot_user_id and not self.bot_login:
            raise ProviderError(
                "capability_missing",
                "Forgejo bot identity is unknown; cannot scan comments by marker.",
            )
        cursor: Optional[PageCursor] = None
        while True:
            page, cursor = self.list_comments(dest, issue, cursor, issue_id=issue_id)
            for comment in page:
                if needle in (comment.body or "") and self._owned(comment):
                    return comment
            if cursor is None or cursor.exhausted or not cursor.value:
                return None

    def comment_hash(self, comment: RemoteComment) -> str:
        return comment_body_hash(comment.body)

    def _require_comment(self, dest: Destination, ext_cid: str) -> RemoteComment:
        result = self.get_comment(dest, ext_cid)
        if isinstance(result, RemoteComment):
            return result
        if isinstance(result, GoneConfirmed):
            raise ProviderError("gone_confirmed", "Comment is gone.", status=410)
        if isinstance(result, ForbiddenRead):
            raise ProviderError("forbidden", "Comment is not readable.", status=result.status)
        raise ProviderError("not_found_uncertain", "Comment was not found.", status=404)

    def _owned(self, comment: RemoteComment) -> bool:
        if self.bot_user_id and comment.author.id == self.bot_user_id:
            return True
        return bool(self.bot_login) and comment.author.login.casefold() == self.bot_login.casefold()

    def _require_own(self, comment: RemoteComment, *, action: str) -> None:
        if not self.bot_user_id and not self.bot_login:
            raise ProviderError("capability_missing", f"Forgejo bot identity is unknown; refuse to {action} a comment.")
        if not self._owned(comment):
            raise ProviderError(
                "capability_missing",
                f"Forgejo bot cannot {action} a comment authored by {comment.author.login or 'another user'}.",
            )

    def _comment_from(
        self,
        payload: Mapping[str, Any],
        dest: Destination,
        *,
        issue_id: str | None = None,
        issue_number: str | None = None,
    ) -> RemoteComment:
        author_raw = payload.get("user") if isinstance(payload.get("user"), dict) else {}
        issue_url = str(payload.get("issue_url") or "")
        derived_number = issue_number or issue_url.rstrip("/").rsplit("/", 1)[-1]
        parsed_number = int(derived_number) if str(derived_number or "").isdigit() else None
        cid = str(payload.get("id") or "")
        url = str(payload.get("html_url") or "")
        if not url and parsed_number is not None and cid:
            url = f"{self.auth.credentials.web_root}/{dest.containerPath.strip('/')}/issues/{parsed_number}#issuecomment-{cid}"
        comment = RemoteComment(
            externalCommentId=cid,
            externalId=str(issue_id or ""),
            externalNumber=parsed_number,
            url=url,
            body=str(payload.get("body") or ""),
            author=forgejo_user(author_raw),
            version=RemoteVersion(
                updatedAt=str(payload.get("updated_at") or "") or None,
                etag=None,
            ),
            createdAt=str(payload.get("created_at") or "") or None,
            actor=None,
        )
        assert_no_owner_repo(comment)
        return comment


__all__ = ["ForgejoCommentAdapter"]
