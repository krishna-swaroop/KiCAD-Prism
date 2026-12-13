"""Forgejo issue publishing: auth, issue/comment adapters, recovery, webhooks and attachments."""

from __future__ import annotations

import hashlib
import hmac
import json
import sys
import unittest
from datetime import datetime, timedelta, timezone
from pathlib import Path
from unittest.mock import patch

from pydantic import SecretStr, ValidationError

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.api import tracker_connectors as connectors_api  # noqa: E402
from app.core.config import settings  # noqa: E402
from app.services.trackers import attachment_links, providers  # noqa: E402
from app.services.trackers import forgejo_webhooks as hooks  # noqa: E402
from app.services.trackers.contracts import (  # noqa: E402
    Destination,
    ForbiddenRead,
    GoneConfirmed,
    IssueContextBlock,
    IssueDraft,
    IssuePatch,
    Moved,
    UncertainAbsence,
    UpdateCursor,
)
from app.services.trackers.drafts import DraftAttribution, DraftRenderInput, build_issue_draft  # noqa: E402
from app.services.trackers.errors import ProviderError  # noqa: E402
from app.services.trackers.forgejo_auth import ForgejoBotAuth, ForgejoBotCredentials  # noqa: E402
from app.services.trackers.forgejo_comments import ForgejoCommentAdapter  # noqa: E402
from app.services.trackers.forgejo_issues import ForgejoIssueAdapter  # noqa: E402
from app.services.trackers.github_recovery import RecoveryKind, recover_add_comment, recover_create_issue  # noqa: E402
from app.services.trackers.http import TrackerHttp  # noqa: E402
from app.services.trackers.markers import build_marker  # noqa: E402
from app.services.trackers.mentions import Mention  # noqa: E402
from app.services.trackers.state_mutations import analyze_state_events  # noqa: E402
from app.services.trackers.thread_mutations import compose_outbound_issue_body, should_rewrite_title  # noqa: E402

ORIGIN = "https://forgejo.example.com"
API = f"{ORIGIN}/api/v1"
REPO = f"{API}/repos/hw/openswitch"
TOKEN = "fjpat-fixture-not-a-credential"
BOT = {"id": 900, "login": "prism-bot", "full_name": "Prism Bot"}
HUMAN = {"id": 42, "login": "ana", "full_name": "Ana"}
DEST = Destination(
    connectorId="cn_fj",
    containerKind="repo",
    containerPath="hw/openswitch",
    remoteContainerId="77",
    generation=1,
)


class _Raw:
    def __init__(self, status: int, payload=None, *, headers=None, url: str = "") -> None:
        self.status_code = status
        self.headers = headers or {}
        self.content = json.dumps(payload if payload is not None else {}).encode()
        self.reason = "status"
        self.url = url
        self.text = self.content.decode()

    def json(self):
        return json.loads(self.content.decode())


def _issue(
    number: int = 5,
    *,
    state: str = "open",
    body: str = "Body",
    author=None,
    labels=None,
    assignees=None,
    pull_request=None,
) -> dict:
    payload = {
        "id": 8000 + number,
        "number": number,
        "title": "Fix the TVS diode",
        "body": body,
        "state": state,
        "labels": labels if labels is not None else [{"id": 1, "name": "prism"}, {"id": 2, "name": "severity:major"}],
        "assignees": assignees if assignees is not None else [],
        "user": author or BOT,
        "updated_at": f"2026-09-25T10:0{number}:00Z",
        "html_url": f"{ORIGIN}/hw/openswitch/issues/{number}",
        "repository": {"id": 77, "full_name": "hw/openswitch"},
    }
    if pull_request is not None:
        payload["pull_request"] = pull_request
    return payload


def _comment(comment_id: int = 11, *, body: str = "A reply", author=None) -> dict:
    return {
        "id": comment_id,
        "body": body,
        "user": author or HUMAN,
        "issue_url": f"{REPO}/issues/5",
        "html_url": f"{ORIGIN}/hw/openswitch/issues/5#issuecomment-{comment_id}",
        "created_at": "2026-09-25T10:00:00Z",
        "updated_at": "2026-09-25T10:00:00Z",
    }


class _Forge:
    """Fake Forgejo server: routes by (method, url without query) and records calls."""

    def __init__(self) -> None:
        self.calls: list[dict] = []
        self.routes: dict[tuple[str, str], list[_Raw]] = {}

    def on(self, method: str, url: str, status: int, payload=None, *, headers=None) -> None:
        self.routes.setdefault((method.upper(), url), []).append(_Raw(status, payload, headers=headers, url=url))

    def send(self, method, url, **kwargs):  # noqa: ANN001
        self.calls.append(
            {
                "method": method.upper(),
                "url": url,
                "json_body": kwargs.get("json"),
                "params": kwargs.get("params"),
                "headers": kwargs.get("headers"),
            }
        )
        queued = self.routes.get((method.upper(), url))
        if not queued:
            return _Raw(404, {"message": "404 Not found"}, url=url)
        return queued.pop(0)


class ForgejoAuthTests(unittest.TestCase):
    def setUp(self) -> None:
        self.forge = _Forge()
        self.http = TrackerHttp(extra_hosts=("forgejo.example.com",), sender=self.forge.send)

    def _auth(self, token: str = TOKEN, base_url: str = ORIGIN, **kwargs) -> ForgejoBotAuth:
        return ForgejoBotAuth(ForgejoBotCredentials(access_token=token, base_url=base_url, **kwargs), http=self.http)

    def test_credentials_are_redacted_and_reject_user_oauth(self) -> None:
        creds = ForgejoBotCredentials(access_token=TOKEN, base_url=ORIGIN)
        self.assertNotIn(TOKEN, repr(creds))
        self.assertNotIn(TOKEN, str(creds))
        with self.assertRaises(ProviderError) as caught:
            self._auth("user-oauth:abc").token_for_write()
        self.assertEqual(caught.exception.class_, "invalid_request")
        with self.assertRaises(ProviderError) as expired:
            self._auth(expires_at=datetime.now(timezone.utc) - timedelta(seconds=10)).token_for_write()
        self.assertEqual(expired.exception.class_, "auth_lost")

    def test_connection_probe_verifies_bot_version_scopes_and_visibility(self) -> None:
        self.forge.on("GET", f"{API}/user", 200, BOT, headers={"x-oauth-scopes": "write:issue, read:repository, read:user"})
        self.forge.on("GET", f"{ORIGIN}/api/forgejo/v1/version", 200, {"version": "9.0.3+gitea-1.22.0"})
        self.forge.on("GET", f"{API}/repositories/77", 200, {"id": 77, "full_name": "hw/openswitch", "private": True, "has_issues": True, "permissions": {"admin": True}})
        self.forge.on("POST", f"{REPO}/labels", 422, {"message": "[Name]: Required"})
        result = self._auth().test_connection(remote_container_id="77")
        self.assertTrue(result["ok"])
        self.assertTrue(result["writesEnabled"])
        self.assertEqual(result["bot"]["id"], "900")
        self.assertEqual(result["bot"]["login"], "prism-bot")
        self.assertEqual(result["visibility"], "private")
        self.assertEqual(result["serverVersion"], "9.0.3+gitea-1.22.0")
        self.assertEqual(self.forge.calls[1]["headers"]["Authorization"], f"token {TOKEN}")

    def test_unconfirmed_forge_does_not_receive_bot_token(self) -> None:
        self.forge.on("GET", f"{ORIGIN}/api/forgejo/v1/version", 404, {})
        result = self._auth().test_connection()
        self.assertFalse(result["ok"])
        self.assertEqual(result["permissions"]["instance"], "unconfirmed")
        self.assertNotIn("Authorization", self.forge.calls[0]["headers"])
        self.assertEqual(len(self.forge.calls), 1)

    def test_sign_in_required_forge_is_confirmed_with_the_bot_token(self) -> None:
        version = f"{ORIGIN}/api/forgejo/v1/version"
        self.forge.on("GET", version, 401, {})
        self.forge.on("GET", version, 200, {"version": "17.0.3+gitea-1.22.0"})
        self.forge.on("GET", f"{API}/user", 200, BOT, headers={"x-oauth-scopes": "write:issue, read:repository, read:user"})
        result = self._auth().test_connection()
        self.assertTrue(result["ok"])
        self.assertEqual(result["serverVersion"], "17.0.3+gitea-1.22.0")
        self.assertNotIn("Authorization", self.forge.calls[0]["headers"])
        self.assertEqual(self.forge.calls[1]["headers"]["Authorization"], f"token {TOKEN}")

    def test_readonly_token_and_unknown_visibility_pause_writes(self) -> None:
        self.forge.on("GET", f"{API}/user", 200, BOT, headers={"x-oauth-scopes": "read:user, read:issue"})
        self.forge.on("GET", f"{ORIGIN}/api/forgejo/v1/version", 200, {"version": "9.0.3"})
        readonly = self._auth().test_connection()
        self.assertFalse(readonly["writesEnabled"])
        self.assertEqual(readonly["pausedReason"], "permissions")

        self.forge.on("GET", f"{API}/user", 200, BOT)
        self.forge.on("GET", f"{ORIGIN}/api/forgejo/v1/version", 200, {"version": "9.0.3"})
        self.forge.on("GET", f"{API}/repositories/99", 404, {"message": "not found"})
        unknown = self._auth().test_connection(remote_container_id="99")
        self.assertFalse(unknown["writesEnabled"])
        self.assertEqual(unknown["visibility"], "unknown")
        self.assertEqual(unknown["pausedReason"], "visibility_unknown")

    def test_global_probe_verifies_identity_without_enumerating_repositories(self) -> None:
        self.forge.on("GET", f"{ORIGIN}/api/forgejo/v1/version", 200, {"version": "17"})
        self.forge.on("GET", f"{API}/user", 200, BOT)
        result = self._auth().test_connection()
        self.assertTrue(result["ok"])
        self.assertFalse(result["writesEnabled"])
        self.assertEqual(result["permissions"]["issues"], "unknown")
        self.assertTrue(result["destinationCheckRequired"])
        self.assertEqual(len(self.forge.calls), 2)

    def test_missing_scopes_require_repository_write_evidence(self) -> None:
        for status, message, ready in (
            (403, "insufficient scope", False),
            (422, "Name is required (localized)", True),
            (422, "[Name]: Required", True),
        ):
            with self.subTest(status=status, message=message):
                self.forge.on("GET", f"{API}/user", 200, BOT)
                self.forge.on("GET", f"{ORIGIN}/api/forgejo/v1/version", 200, {"version": "17"})
                self.forge.on("GET", REPO, 200, {"id": 77, "full_name": "hw/openswitch", "has_issues": True, "permissions": {"admin": True}})
                self.forge.on("POST", f"{REPO}/labels", status, {"message": message})
                result = self._auth().test_connection(container_path="hw/openswitch")
                self.assertEqual(result["writesEnabled"], ready)
                self.assertEqual(result["permissions"]["issues"], "write" if ready else "unknown")
                self.assertNotIn("name", self.forge.calls[-1]["json_body"])

    def test_label_permission_only_counts_with_an_issue_writer_grant(self) -> None:
        repo = {"full_name": "hw/openswitch", "has_issues": True}
        for unit, expected in (("repo.pulls", False), ("repo.issues", True)):
            with self.subTest(unit=unit):
                self.forge.on("POST", f"{REPO}/labels", 422, {})
                self.forge.on("GET", f"{REPO}/collaborators/prism-bot", 404, {})
                self.forge.on("GET", f"{REPO}/teams", 200, [{"id": 7, "units_map": {unit: "write"}}])
                self.forge.on("GET", f"{API}/user/teams", 200, [{"id": 7}])
                self.assertEqual(self._auth().repository_writable(repo, "prism-bot"), expected)

    def test_external_issue_tracker_cannot_receive_native_issues(self) -> None:
        repo = {"full_name": "hw/openswitch", "has_issues": True, "external_tracker": {}}
        self.assertFalse(self._auth().repository_writable(repo, "prism-bot"))
        self.assertEqual(self.forge.calls, [])

    def test_direct_collaborator_can_write_without_team_membership(self) -> None:
        repo = {"full_name": "hw/openswitch", "has_issues": True}
        self.forge.on("POST", f"{REPO}/labels", 422, {})
        self.forge.on("GET", f"{REPO}/collaborators/prism-bot", 204, {})
        self.forge.on("GET", f"{REPO}/collaborators/prism-bot/permission", 200, {"permission": "write"})
        self.assertTrue(self._auth().repository_writable(repo, "prism-bot"))

    def test_token_write_scope_does_not_grant_target_repository_access(self) -> None:
        self.forge.on("GET", f"{API}/user", 200, BOT, headers={"x-oauth-scopes": "write:issue"})
        self.forge.on("GET", f"{ORIGIN}/api/forgejo/v1/version", 200, {"version": "17"})
        self.forge.on("GET", REPO, 200, {"id": 77, "full_name": "hw/openswitch", "has_issues": True, "permissions": {"pull": True}})
        self.forge.on("POST", f"{REPO}/labels", 403, {"message": "forbidden"})
        result = self._auth().test_connection(container_path="hw/openswitch")
        self.assertFalse(result["writesEnabled"])
        self.assertEqual(result["pausedReason"], "permissions")

    def test_list_repositories_paginates_and_skips_archived_or_issues_disabled(self) -> None:
        page_two = f"{API}/user/repos?page=2&limit=50"
        self.forge.on(
            "GET",
            f"{API}/user/repos",
            200,
            [
                {"id": 1, "full_name": "hw/board-a", "private": True, "archived": False, "has_issues": True, "html_url": f"{ORIGIN}/hw/board-a"},
                {"id": 2, "full_name": "hw/archived", "private": True, "archived": True, "has_issues": True},
                {"id": 3, "full_name": "hw/no-issues", "private": False, "archived": False, "has_issues": False},
            ],
            headers={"link": f'<{page_two}>; rel="next"'},
        )
        self.forge.on(
            "GET",
            page_two,
            200,
            [
                {"id": 4, "full_name": "hw/internal-board", "private": False, "internal": True, "archived": False, "has_issues": True, "html_url": f"{ORIGIN}/hw/internal-board"},
                {"id": 5, "full_name": "hw/public-board", "private": False, "archived": False, "has_issues": True, "html_url": f"{ORIGIN}/hw/public-board"},
            ],
        )
        repos = self._auth().list_repositories()
        self.assertEqual([r["fullName"] for r in repos], ["hw/board-a", "hw/internal-board", "hw/public-board"])
        self.assertEqual([r["private"] for r in repos], [True, False, False])


class ForgejoAdapterTests(unittest.TestCase):
    def setUp(self) -> None:
        self.forge = _Forge()
        http = TrackerHttp(extra_hosts=("forgejo.example.com",), sender=self.forge.send)
        creds = ForgejoBotCredentials(access_token=TOKEN, base_url=ORIGIN)
        self.auth = ForgejoBotAuth(creds, http=http)
        self.issues = ForgejoIssueAdapter(self.auth, http=http, bot_user_id="900", bot_login="prism-bot")
        self.comments = ForgejoCommentAdapter(self.auth, http=http, bot_user_id="900", bot_login="prism-bot")

    def _allow_write(self) -> None:
        self.forge.on("GET", REPO, 200, {"id": 77, "full_name": "hw/openswitch", "has_issues": True,
                                         "private": True, "permissions": {"admin": True}})
        self.forge.on("POST", f"{REPO}/labels", 422, {})

    def test_newly_internal_target_receives_no_comment_body(self) -> None:
        self.forge.on("GET", REPO, 200, {"id": 77, "full_name": "hw/openswitch", "internal": True})
        with self.assertRaises(ProviderError) as caught:
            self.comments.add_comment(DEST.model_copy(update={"visibility": "private"}), "5", "Design", "op")
        self.assertEqual(caught.exception.class_, "visibility")
        self.assertEqual([call["method"] for call in self.forge.calls], ["GET"])

    def test_get_container_resolves_numeric_and_pending_destinations_with_visibility(self) -> None:
        self.forge.on("GET", f"{API}/repositories/77", 200, {"id": 77, "full_name": "hw/openswitch", "has_issues": True, "permissions": {"admin": True}, "private": False, "internal": True})
        self.forge.on("POST", f"{REPO}/labels", 422, {"message": "[Name]: Required"})
        internal = self.issues.get_container(DEST)
        self.assertEqual((internal.remoteContainerId, internal.path, internal.visibility), ("77", "hw/openswitch", "public"))

        pending = DEST.model_copy(update={"remoteContainerId": "pending:hw/openswitch"})
        self.forge.on("GET", f"{API}/repos/hw/openswitch", 200, {"id": 77, "full_name": "hw/openswitch", "has_issues": True, "permissions": {"admin": True}, "private": False})
        self.forge.on("POST", f"{REPO}/labels", 422, {"message": "[Name]: Required"})
        public = self.issues.get_container(pending)
        self.assertEqual((public.remoteContainerId, public.visibility), ("77", "public"))

    def test_create_issue_resolves_label_ids_assigns_safely_and_renders_mentions(self) -> None:
        self._allow_write()
        draft = build_issue_draft(
            DraftRenderInput(
                project_id="prj_1",
                comment={
                    "id": "c_1",
                    "author": "Priya",
                    "authorKind": "user",
                    "context": "PCB",
                    "severity": "major",
                    "commentClass": "task",
                    "content": "Check U12 @[Ana](user:u_ana) and @[Bo](user:u_bo)",
                    "location": {"x": 12.5, "y": 4.0, "layer": "F.Cu"},
                    "elementRef": "U12",
                    "anchor": {"state": "pinned", "commit": "a" * 40, "projectFile": "openswitch.kicad_pro"},
                },
                connector_id="cn_fj",
                remote_container_id="77",
                op_id="op_1",
                public_base_url="https://prism.example.com",
                attribution=DraftAttribution(display_name="Priya", forge_login="priya-fj", verified=True),
                mentions=[Mention(user_id="u_ana", display_name="Ana"), Mention(user_id="u_bo", display_name="Bo")],
                forge_logins={"u_ana": "ana"},
            )
        )
        self.assertIn("@ana", draft.proseBlock)
        self.assertIn("**Bo**", draft.proseBlock)
        self.assertEqual(draft.assignees, ["ana"])

        self.forge.on("GET", f"{REPO}/labels", 200, [{"id": 10, "name": "prism"}])
        self.forge.on("GET", f"{API}/orgs/hw/labels", 200, [{"id": 11, "name": "severity:major"}])
        self.forge.on("POST", f"{REPO}/labels", 201, {"id": 12, "name": "class:task"})
        self.forge.on("POST", f"{REPO}/labels", 201, {"id": 13, "name": "board:openswitch"})
        self.forge.on("POST", f"{REPO}/issues", 201, _issue(5))
        self.forge.on("GET", f"{REPO}/assignees", 200, [HUMAN])
        self.forge.on("PATCH", f"{REPO}/issues/5", 200, _issue(5, assignees=[HUMAN]))

        issue = self.issues.create_issue(DEST, draft, "op_1")
        post_call = next(c for c in self.forge.calls if c["method"] == "POST" and c["url"] == f"{REPO}/issues")
        self.assertEqual(post_call["json_body"]["labels"], [10, 11, 12, 13])
        self.assertEqual([a.login for a in issue.assignees], ["ana"])
        self.assertEqual((issue.externalId, issue.number), ("8005", 5))

    def test_assignment_failure_does_not_fail_issue_creation(self) -> None:
        self._allow_write()
        self.forge.on("POST", f"{REPO}/issues", 201, _issue(6))
        self.forge.on("GET", f"{REPO}/assignees", 200, [HUMAN])
        self.forge.on("PATCH", f"{REPO}/issues/6", 422, {"message": "cannot assign"})
        draft = IssueDraft(
            title="Check R1", proseBlock="Body", contextBlock=IssueContextBlock(board="b"),
            marker="<!-- prism:v1 -->", labels=[], assignees=["ana"],
        )
        issue = self.issues.create_issue(DEST, draft, "op_2")
        self.assertEqual(issue.number, 6)

    def test_rate_limited_assignee_lookup_preserves_created_issue(self) -> None:
        self._allow_write()
        self.forge.on("POST", f"{REPO}/issues", 201, _issue(6))
        self.forge.on("GET", f"{REPO}/assignees", 429, {})
        draft = IssueDraft(title="R1", proseBlock="Body", contextBlock=IssueContextBlock(board="b"),
                           marker="marker", assignees=["ana"])
        self.assertEqual(self.issues.create_issue(DEST, draft, "op_2").number, 6)

    def test_update_issue_preserves_non_prism_labels_and_respects_title_and_diverged_body(self) -> None:
        self._allow_write()
        existing_labels = [
            {"id": 10, "name": "prism"},
            {"id": 11, "name": "severity:minor"},
            {"id": 99, "name": "hardware-rev-b"},
        ]
        self.forge.on("PATCH", f"{REPO}/issues/5", 200, _issue(5, labels=existing_labels))
        self.forge.on("GET", f"{REPO}/labels", 200, [*existing_labels, {"id": 12, "name": "severity:critical"}])
        self.forge.on("PUT", f"{REPO}/issues/5/labels", 200, [{"id": 99, "name": "hardware-rev-b"}, {"id": 10, "name": "prism"}, {"id": 12, "name": "severity:critical"}])

        updated = self.issues.update_issue(DEST, "5", IssuePatch(proseBlock="Updated", labels=["prism", "severity:critical"]))
        put_call = next(c for c in self.forge.calls if c["method"] == "PUT")
        self.assertEqual(put_call["json_body"], {"labels": [99, 10, 12]})
        self.assertIn("hardware-rev-b", updated.labels)
        self.assertIn("severity:critical", updated.labels)

        # Contract checks: diverged body returns None; human-edited title is preserved.
        self.assertIsNone(compose_outbound_issue_body(local_prose="New", remote_body="Human rewrote everything"))
        self.assertFalse(should_rewrite_title({"last_title_hash": "abc"}, "Human custom title"))

    def test_pull_requests_are_excluded_from_get_updates_and_recovery(self) -> None:
        self.forge.on("GET", f"{REPO}/issues/9", 200, _issue(9, pull_request={"merged": False}))
        self.assertIsInstance(self.issues.get_issue(DEST, "9"), UncertainAbsence)

        self.forge.on("GET", f"{REPO}/issues", 200, [_issue(1), _issue(2, pull_request={"merged": True})])
        changes, cursor = self.issues.list_updates(DEST, UpdateCursor(since="1970-01-01T00:00:00Z"))
        self.assertEqual(self.forge.calls[-1]["params"]["type"], "issues")
        self.assertNotIn("since", self.forge.calls[-1]["params"])
        self.assertEqual([(c.externalId, c.externalNumber) for c in changes], [("8001", 1)])
        self.assertEqual(cursor.since, "2026-09-25T10:01:00Z")

    def test_timeline_maps_close_reopen_events_for_postflight_conflict_detection(self) -> None:
        self.forge.on(
            "GET",
            f"{REPO}/issues/5/timeline",
            200,
            [
                {"id": 1, "type": "comment", "created_at": "2026-09-25T10:01:00Z", "user": HUMAN},
                {"id": 2, "type": "close", "created_at": "2026-09-25T10:02:00Z", "user": HUMAN},
                {"id": 3, "type": "reopen", "created_at": "2026-09-25T10:03:00Z", "user": BOT},
            ],
        )
        events = list(self.issues.list_events(DEST, "5"))
        self.assertEqual([(e.event, e.actor.login) for e in events], [("closed", "ana"), ("reopened", "prism-bot")])
        outcome, editor, restore_state = analyze_state_events(
            events,
            bot_user_id="900",
            bot_login="prism-bot",
            observed_updated_at="2026-09-25T10:00:00Z",
            provider="forgejo",
        )
        self.assertEqual((outcome, restore_state), ("human_precedes", "closed"))
        self.assertEqual(editor.display, "ana (Forgejo)")

    def test_error_mapping_covers_rate_limit_auth_lost_forbidden_moved_gone(self) -> None:
        self.forge.on("GET", f"{REPO}/issues/1", 403, {"message": "limit"}, headers={"retry-after": "60"})
        with self.assertRaises(ProviderError) as rl:
            self.issues.get_issue(DEST, "1")
        self.assertEqual((rl.exception.class_, rl.exception.resume_at), ("rate_limited", "60"))

        self.forge.on("GET", f"{REPO}/issues/2", 429, {"message": "slow down"}, headers={"retry-after": "120"})
        with self.assertRaises(ProviderError) as rl2:
            self.issues.get_issue(DEST, "2")
        self.assertEqual(rl2.exception.class_, "rate_limited")

        self.forge.on("GET", f"{REPO}/issues/3", 301, {}, headers={"location": f"{API}/repos/hw/new/issues/3"})
        self.assertIsInstance(self.issues.get_issue(DEST, "3"), Moved)
        self.forge.on("GET", f"{REPO}/issues/4", 410, {})
        self.assertIsInstance(self.issues.get_issue(DEST, "4"), GoneConfirmed)
        self.forge.on("GET", f"{REPO}/issues/5", 403, {"message": "denied"})
        self.assertIsInstance(self.issues.get_issue(DEST, "5"), ForbiddenRead)

    def test_comments_create_edit_delete_ownership_and_recovery(self) -> None:
        self._allow_write()
        self.forge.on("POST", f"{REPO}/issues/5/comments", 201, _comment(11, body="Reply", author=BOT))
        created = self.comments.add_comment(DEST, "5", "Reply", "op_r1", issue_id="8005")
        self.assertEqual((created.externalCommentId, created.externalNumber), ("11", 5))

        # Bot refuses to edit or delete another user's comment (D5).
        self.forge.on("GET", f"{REPO}/issues/comments/12", 200, _comment(12, author=HUMAN))
        with self.assertRaises(ProviderError) as edit_err:
            self.comments.edit_comment(DEST, "12", "hijack")
        self.assertEqual(edit_err.exception.class_, "capability_missing")
        self.forge.on("GET", f"{REPO}/issues/comments/12", 200, _comment(12, author=HUMAN))
        with self.assertRaises(ProviderError) as del_err:
            self.comments.delete_comment(DEST, "12")
        self.assertEqual(del_err.exception.class_, "capability_missing")

        # Bot edits and deletes its own comment.
        self._allow_write()
        self._allow_write()
        self.forge.on("GET", f"{REPO}/issues/comments/11", 200, _comment(11, author=BOT))
        self.forge.on("PATCH", f"{REPO}/issues/comments/11", 200, _comment(11, body="Edited", author=BOT))
        edited = self.comments.edit_comment(DEST, "11", "Edited")
        self.assertEqual(edited.body, "Edited")
        self.forge.on("GET", f"{REPO}/issues/comments/11", 200, _comment(11, author=BOT))
        self.forge.on("DELETE", f"{REPO}/issues/comments/11", 204, {})
        self.comments.delete_comment(DEST, "11")

        # Reply recovery scan finds bot reply by marker and skips human copy.
        marker = build_marker(connector_id="cn_fj", container_id="77", reply_id="r_1", op_id="op_r2")
        self.forge.on(
            "GET",
            f"{REPO}/issues/5/comments",
            200,
            [_comment(20, body=f"copied {marker}", author=HUMAN), _comment(21, body=f"real\n\n{marker}", author=BOT)],
        )
        outcome = recover_add_comment(
            {"id": "op_r2"},
            dest=DEST,
            reply_id="r_1",
            fetch_page=self.comments.recovery_comment_pages(DEST, "5"),
            bot_user_id="900",
        )
        self.assertEqual(outcome.kind, RecoveryKind.FOUND)
        self.assertEqual(outcome.match.external_id, "21")

    def test_recovery_finds_lost_issue_across_pages_and_drops_prs(self) -> None:
        marker = build_marker(connector_id="cn_fj", container_id="77", comment_id="c_1", op_id="op_lost")
        page_two = f"{REPO}/issues?page=2&limit=50"
        self.forge.on(
            "GET",
            f"{REPO}/issues",
            200,
            [_issue(1, body=f"pr {marker}", pull_request={"merged": False})],
            headers={"link": f'<{page_two}>; rel="next"'},
        )
        self.forge.on("GET", page_two, 200, [_issue(3, body=f"Body\n\n{marker}")])
        outcome = recover_create_issue(
            {"id": "op_lost"},
            dest=DEST,
            comment_id="c_1",
            fetch_page=self.issues.recovery_issue_pages(DEST),
            bot_user_id="900",
        )
        self.assertEqual(outcome.kind, RecoveryKind.FOUND)
        self.assertEqual((outcome.match.external_id, outcome.match.number), ("8003", 3))

    def test_forgejo_reuses_signed_prism_attachment_links_and_degrades_without_secret(self) -> None:
        # ForgejoIssueAdapter intentionally has no pre-create upload_file, so
        # attachment_links falls back to Prism signed expiring links.
        self.assertFalse(hasattr(self.issues, "upload_file"))
        att_id = "0123456789abcdef0123456789abcdef"
        with (
            patch.object(settings, "COMMENT_ATTACHMENT_LINK_SECRET", SecretStr("k" * 48)),
            patch.object(settings, "PUBLIC_BASE_URL", "https://prism.example.com"),
            patch.object(settings, "COMMENT_ATTACHMENT_LINK_TTL_DAYS", 7),
        ):
            url = attachment_links.signed_url("prj_1", att_id, now=1_000)
            self.assertIsNotNone(url)
            self.assertIn(f"/api/public/comment-attachments/prj_1/{att_id}", url)
        with patch.object(settings, "COMMENT_ATTACHMENT_LINK_SECRET", SecretStr("")):
            self.assertIsNone(attachment_links.signed_url("prj_1", att_id, now=1_000))


class ForgejoWebhookTests(unittest.TestCase):
    def _hex_sig(self, body: bytes, secret: str) -> str:
        return hmac.new(secret.encode("utf-8"), body, hashlib.sha256).hexdigest()

    def test_signature_verifies_raw_bytes_across_forgejo_gitea_and_hub_headers(self) -> None:
        body = b'{"action":"opened"}'
        secret = "fj-hook-secret"
        sig = self._hex_sig(body, secret)
        self.assertTrue(hooks.verify_signature({"X-Forgejo-Signature": sig}, body, secret))
        self.assertTrue(hooks.verify_signature({"x-gitea-signature": sig}, body, secret))
        self.assertTrue(hooks.verify_signature({"x-hub-signature-256": f"sha256={sig}"}, body, secret))
        # Tampered raw bytes or mismatched primary signature must never pass.
        self.assertFalse(hooks.verify_signature({"x-forgejo-signature": sig}, body + b" ", secret))
        self.assertFalse(
            hooks.verify_signature(
                {"x-forgejo-signature": "0" * 64, "x-hub-signature-256": f"sha256={sig}"},
                body,
                secret,
            )
        )
        self.assertFalse(hooks.verify_signature({}, body, secret))

    def test_delivery_id_prefers_forgejo_header_with_digest_fallback(self) -> None:
        self.assertEqual(
            hooks.delivery_id({"x-forgejo-delivery": "fj-1", "x-gitea-delivery": "gt-1"}, b"{}"),
            "fj-1",
        )
        self.assertEqual(hooks.delivery_id({"x-gitea-delivery": "gt-1"}, b"{}"), "gt-1")
        self.assertTrue(hooks.delivery_id({}, b'{"a":1}').startswith("sha256:"))

    def test_issue_label_and_assignment_events_enqueue_issue_refresh(self) -> None:
        for event, action in (("issue_label", "label_updated"), ("issue_assign", "assigned")):
            hint, = hooks.parse_forgejo_event(event, {"issue": _issue(5), "action": action,
                                                     "repository": {"id": 77}}, connector_id="cn", delivery_id="d")
            self.assertEqual((hint["objectKind"], hint["externalId"], hint["externalNumber"]), ("issue", "8005", "5"))

    def test_parses_issue_and_comment_events_and_excludes_pull_requests(self) -> None:
        issue_hint = hooks.parse_forgejo_event(
            "issues",
            {"action": "closed", "issue": {"id": 8005, "number": 5}, "repository": {"id": 77}, "sender": HUMAN},
            connector_id="cn_fj",
            delivery_id="d1",
        )[0]
        self.assertEqual((issue_hint["externalId"], issue_hint["externalNumber"], issue_hint["event"]), ("8005", "5", "closed"))

        comment_hint = hooks.parse_forgejo_event(
            "issue_comment",
            {
                "action": "created",
                "is_pull": False,
                "issue": {"id": 8005, "number": 5},
                "comment": {"id": 11},
                "repository": {"id": 77},
                "sender": HUMAN,
            },
            connector_id="cn_fj",
            delivery_id="d2",
        )[0]
        self.assertEqual(
            (comment_hint["objectKind"], comment_hint["externalId"], comment_hint["externalCommentId"]),
            ("comment", "8005", "11"),
        )

        # Pull requests and PR comments are excluded.
        self.assertEqual(
            hooks.parse_forgejo_event(
                "issues",
                {"action": "opened", "issue": {"id": 9, "number": 9, "pull_request": {"merged": False}}, "repository": {"id": 77}},
                connector_id="cn_fj",
                delivery_id="d3",
            ),
            [],
        )
        self.assertEqual(
            hooks.parse_forgejo_event(
                "issue_comment",
                {"action": "created", "is_pull": True, "issue": {"id": 9, "number": 9}, "comment": {"id": 22}, "repository": {"id": 77}},
                connector_id="cn_fj",
                delivery_id="d4",
            ),
            [],
        )
        self.assertEqual(hooks.parse_forgejo_event("ping", {}, connector_id="cn_fj", delivery_id="d5"), [])
        self.assertEqual(hooks.parse_forgejo_event("pull_request", {}, connector_id="cn_fj", delivery_id="d6"), [])


class ForgejoApiContractTests(unittest.TestCase):
    def test_connector_credentials_schema_accepts_access_token_and_forbids_extras(self) -> None:
        creds = connectors_api.ConnectorCredentials(accessToken=TOKEN, webhookSecret="sec")
        self.assertEqual(creds.accessToken, TOKEN)
        with self.assertRaises(ValidationError):
            connectors_api.ConnectorCredentials(unknownField="nope")

    def test_kit_builds_forgejo_adapters_and_rejects_unconfirmed_gitea(self) -> None:
        kit = providers.kit_for("gitea", instance_kind="forgejo")
        self.assertEqual(kit.credential_payload({"access_token": TOKEN}), {"accessToken": TOKEN})
        connector = {
            "id": "cn_fj",
            "provider": "gitea",
            "instance_kind": "forgejo",
            "base_url": ORIGIN,
            "bot_forge_user_id": "900",
            "bot_login": "prism-bot",
        }
        issue = providers.issue_adapter_for(connector, {"accessToken": TOKEN})
        comment = providers.comment_adapter_for(connector, issue)
        self.assertIsInstance(issue, ForgejoIssueAdapter)
        self.assertIsInstance(comment, ForgejoCommentAdapter)
        self.assertIsNotNone(providers.webhook_codec("forgejo"))
        self.assertIsNotNone(providers.webhook_codec("gitea"))
        with self.assertRaises(ProviderError) as refused:
            providers.kit_for("gitea", instance_kind="self-hosted")
        self.assertEqual(refused.exception.class_, "capability_missing")


from contextlib import contextmanager  # noqa: E402
from app.services.trackers.connector_service import ConnectorService  # noqa: E402
from app.services.trackers.github_webhooks import TrackerWebhookService, WebhookRejected  # noqa: E402
from app.services.trackers.inbox_store import apply_schema as apply_inbox_schema  # noqa: E402
from app.services.trackers.migrations import (  # noqa: E402
    migrate_tracker_webhook_oauth_tables,
    migrate_workspace_tracker_tables,
)
from app.services.trackers.publication_policy import DispatchPause, PublicationPolicyService  # noqa: E402
from app.services.comments_schema_migrations import COMMENTS_LEDGER  # noqa: E402
from support.postgres import requires_scratch_postgres, scratch_schema  # noqa: E402
from test_tracker_tr_19 import _settings as _tr19_settings  # noqa: E402


@requires_scratch_postgres("tracker persistence tests")
class ForgejoPersistenceAcceptanceTests(unittest.TestCase):
    def setUp(self) -> None:
        self.scratch = scratch_schema(
            self,
            "forgejo",
            ledgers=(COMMENTS_LEDGER,),
            then=(migrate_workspace_tracker_tables, migrate_tracker_webhook_oauth_tables, apply_inbox_schema),
        )
        self.schema = self.scratch.name
        self.settings = _tr19_settings()
        self._observed_visibility = "private"
        self.connectors = ConnectorService(
            connect=self._factory,
            settings=self.settings,
            tester=lambda _row, _mat: {
                "ok": True,
                "destinationCheckRequired": True,
                "writesEnabled": False,
                "pausedReason": None,
                "bot": {"id": "900", "login": "prism-bot", "isBot": True},
                "permissions": {"issues": "write"},
                "visibility": self._observed_visibility,
            },
            container_observer=lambda _cid, **kw: {
                "visibility": self._observed_visibility,
                "containerPath": kw["container_path"],
                "remoteContainerId": "77" if kw["container_path"] == "hw/openswitch" else "88",
            },
            comments_schema=self.schema,
            workspace_schema=self.schema,
        )
        self.policy = PublicationPolicyService(
            connect=self._factory,
            settings=self.settings,
            connector_service=self.connectors,
            workspace_schema=self.schema,
        )
        self.webhooks = TrackerWebhookService(
            connect=self._factory,
            settings=self.settings,
            comments_schema=self.schema,
            workspace_schema=self.schema,
        )

    @contextmanager
    def _factory(self):
        conn = self.scratch.connect()
        try:
            yield conn
        finally:
            conn.close()

    def test_public_private_unknown_visibility_reack_on_switch_and_revoke(self) -> None:
        connector = self.connectors.create(
            actor_user_id="u_admin",
            provider="gitea",
            instance_kind="forgejo",
            display_name="Hardware Forgejo",
            base_url=ORIGIN,
            credentials={"accessToken": TOKEN, "webhookSecret": "fj-hook-secret"},
        )
        self.connectors.test_connection(connector["id"], actor_user_id="u_admin")

        # Private destination dispatches immediately.
        self._observed_visibility = "private"
        self.policy.update_settings(
            "prj_fj",
            actor_user_id="u_admin",
            connector_id=connector["id"],
            destination={"containerKind": "repo", "containerPath": "hw/openswitch", "remoteContainerId": "77"},
        )
        self.policy.evaluate_dispatch("prj_fj", actor_role="designer")

        # Public destination pauses until acknowledged.
        self._observed_visibility = "public"
        self.policy.update_settings(
            "prj_fj",
            actor_user_id="u_admin",
            connector_id=connector["id"],
            destination={"containerKind": "repo", "containerPath": "hw/openswitch", "remoteContainerId": "77"},
        )
        with self.assertRaises(DispatchPause) as paused:
            self.policy.evaluate_dispatch("prj_fj", actor_role="designer")
        self.assertEqual(paused.exception.reason, "visibility")
        self.policy.acknowledge("prj_fj", actor_user_id="u_admin", visibility="public")
        self.policy.evaluate_dispatch("prj_fj", actor_role="designer")

        # Switching to another public repository requires a fresh acknowledgement.
        self.policy.update_settings(
            "prj_fj",
            actor_user_id="u_admin",
            connector_id=connector["id"],
            destination={"containerKind": "repo", "containerPath": "hw/other-repo", "remoteContainerId": "88"},
        )
        with self.assertRaises(DispatchPause) as switched:
            self.policy.evaluate_dispatch("prj_fj", actor_role="designer")
        self.assertEqual(switched.exception.reason, "visibility")

        # Unknown visibility stays paused.
        self._observed_visibility = "unknown"
        self.policy.update_settings(
            "prj_fj",
            actor_user_id="u_admin",
            connector_id=connector["id"],
            destination={"containerKind": "repo", "containerPath": "hw/other-repo", "remoteContainerId": "88"},
        )
        with self.assertRaises(DispatchPause) as unknown:
            self.policy.evaluate_dispatch("prj_fj", actor_role="admin")
        self.assertEqual(unknown.exception.reason, "visibility_unknown")

        # Revoking credentials pauses connector and blocks dispatch.
        revoked = self.connectors.revoke(connector["id"], actor_user_id="u_admin")
        self.assertEqual(revoked["status"], "revoked")
        with self.assertRaises(DispatchPause) as rev:
            self.policy.evaluate_dispatch("prj_fj", actor_role="designer")
        self.assertEqual(rev.exception.reason, "revoked")

    def test_webhooks_accept_forgejo_dedupe_and_reject_unconfirmed_gitea(self) -> None:
        fj = self.connectors.create(
            actor_user_id="u_admin",
            provider="gitea",
            instance_kind="forgejo",
            display_name="Forgejo",
            base_url=ORIGIN,
            credentials={"accessToken": TOKEN, "webhookSecret": "fj-sec"},
        )
        legacy = self.connectors.create(
            actor_user_id="u_admin",
            provider="gitea",
            instance_kind="self-hosted",
            display_name="Legacy Gitea",
            base_url=ORIGIN,
            credentials={"webhookSecret": "gt-sec"},
        )
        body = json.dumps(
            {"action": "opened", "issue": {"id": 8001, "number": 1}, "repository": {"id": 77}, "sender": HUMAN}
        ).encode("utf-8")
        sig = hmac.new(b"fj-sec", body, hashlib.sha256).hexdigest()
        hdrs = {"X-Forgejo-Delivery": "del-fj-1", "X-Forgejo-Event": "issues", "X-Forgejo-Signature": sig}
        first = self.webhooks.ingest(fj["id"], hdrs, body, provider="forgejo")
        second = self.webhooks.ingest(fj["id"], hdrs, body, provider="forgejo")
        self.assertTrue(first["created"])
        self.assertFalse(second["created"])
        self.assertEqual(first["hintCount"], 1)

        legacy_sig = hmac.new(b"gt-sec", body, hashlib.sha256).hexdigest()
        with self.assertRaises(WebhookRejected):
            self.webhooks.ingest(
                legacy["id"],
                {"X-Forgejo-Delivery": "del-gt-1", "X-Forgejo-Event": "issues", "X-Forgejo-Signature": legacy_sig},
                body,
                provider="gitea",
            )



# Moved from test_tracker_providers.py / test_tracker_code_hosts.py / test_tracker_tr_28.py,
# which dev removed; these cover behaviour this change adds.
from urllib.parse import parse_qs, urlsplit  # noqa: E402
import uuid  # noqa: E402

from app.api import tracker_identity as identity_api  # noqa: E402
from app.services.trackers.connector_runtime import connector_status  # noqa: E402
from app.services.trackers.contracts import ForgeUser, IdentityToken, IssueContainerRef, RemoteComment, RemoteIssue, RemoteVersion  # noqa: E402
from app.services.trackers.identity_service import IdentityService  # noqa: E402
from app.services.trackers.inbound import CallableFetcher, fetch_then_apply_hint  # noqa: E402
from app.services.trackers.inbox_store import InboxStore  # noqa: E402
from app.services.trackers.provenance import resolve_editor  # noqa: E402
from app.services.trackers.state_mutations import supersession_message  # noqa: E402
from app.services.trackers.store import TrackerStore  # noqa: E402
from support.postgres import seed_comment, tracker_schema  # noqa: E402
from test_tracker_tr_21 import _request, _settings as _tr21_settings, run, session  # noqa: E402


class ForgejoProviderRegistryTests(unittest.TestCase):
    def _row(self, **overrides):  # noqa: ANN003
        row = {"provider": "gitea", "instance_kind": "forgejo", "credentialConfigured": True,
               "bot_forge_user_id": "900", "paused": False, "paused_reason": None}
        row.update(overrides)
        return row

    def test_issue_publishing_requires_confirmed_forgejo(self) -> None:
        self.assertTrue(providers.is_issue_provider("github"))
        self.assertTrue(providers.is_issue_provider("gitlab"))
        self.assertFalse(providers.is_issue_provider("gitea"))
        self.assertFalse(providers.is_issue_provider("gitea", instance_kind="self-hosted"))
        self.assertTrue(providers.is_issue_provider("gitea", instance_kind="forgejo"))
        kit = providers.host_kit("gitea")
        self.assertEqual(kit.instance_kinds, ("self-hosted", "forgejo"))
        self.assertFalse(kit.supports_issues("self-hosted"))
        self.assertTrue(kit.supports_issues("forgejo"))

    def test_web_urls_and_names(self) -> None:
        forgejo = {"provider": "gitea", "instance_kind": "forgejo", "base_url": "https://codeberg.org"}
        self.assertEqual(providers.issue_web_url(forgejo, "hw/board", 7), "https://codeberg.org/hw/board/issues/7")
        self.assertEqual(providers.comment_web_url(forgejo, "hw/board", 7, "99"),
                         "https://codeberg.org/hw/board/issues/7#issuecomment-99")
        self.assertEqual(providers.display_name("gitea", instance_kind="forgejo"), "Forgejo")
        self.assertEqual(providers.display_name("gitea", instance_kind="self-hosted"), "Gitea / Forgejo")
        self.assertEqual(providers.effective_provider("gitea", "forgejo"), "forgejo")
        self.assertEqual(providers.effective_provider("gitea", "self-hosted"), "gitea")
        self.assertEqual(resolve_editor(actor_login="ana", provider="forgejo").display, "ana (Forgejo)")
        self.assertEqual(supersession_message(remote_state="closed", local_intent_state="open", provider="forgejo"),
                         "Closed on Forgejo after this thread was reopened in Prism")

    def test_connector_status(self) -> None:
        self.assertEqual(connector_status(self._row(instance_kind="self-hosted", credentialConfigured=False)),
                         "linking-only")
        self.assertEqual(connector_status(self._row(credentialConfigured=False)), "linking-only")
        self.assertEqual(connector_status(self._row(bot_forge_user_id=None)), "needs-test")
        self.assertEqual(connector_status(self._row()), "ready")


class _FakeIdentityAdapter:
    kind = "gitea"

    def pkce_challenge_s256(self, verifier: str) -> str:
        return "challenge"

    def authorize_url(self, state: str, challenge: str) -> str:
        return f"https://codeberg.org/login/oauth/authorize?state={state}"

    def exchange(self, code: str, verifier: str) -> IdentityToken:
        return IdentityToken(accessToken="gt-token", scopes=["read:user"])

    def whoami(self, token: IdentityToken) -> ForgeUser:
        return ForgeUser(id="7", login="ana", isBot=False, displayName="Ana")


@requires_scratch_postgres("tracker persistence tests")
class ForgejoUpgradePostgresTests(unittest.TestCase):
    def setUp(self) -> None:
        self.scratch = scratch_schema(self, "fjup", ledgers=(COMMENTS_LEDGER,), then=(
            migrate_workspace_tracker_tables, migrate_tracker_webhook_oauth_tables,
        ))
        self.schema = self.scratch.name
        self.settings = _tr21_settings()
        self.connectors = ConnectorService(connect=self._factory, settings=self.settings,
                                           comments_schema=self.schema, workspace_schema=self.schema)
        identities = IdentityService(connect=self._factory, settings=self.settings,
                                     connector_service=self.connectors,
                                     adapter_factory=lambda _app: _FakeIdentityAdapter(),
                                     workspace_schema=self.schema)
        identity_api.service = identities
        self.addCleanup(lambda: setattr(identity_api, "service", IdentityService()))

    @contextmanager
    def _factory(self):
        conn = self.scratch.connect()
        try:
            yield conn
        finally:
            conn.close()

    def test_revoked_linking_only_host_can_register_a_new_oauth_app(self) -> None:
        host = self.connectors.create(actor_user_id="admin", provider="gitea",
                                      instance_kind="self-hosted", base_url="https://codeberg.org")
        self.connectors.revoke(host["id"], actor_user_id="admin")
        self.assertEqual(run(identity_api.list_linkable_connectors(user=session("viewer"))), [])
        restored = self.connectors.update(host["id"], actor_user_id="admin", credentials={
            "oauthClientId": "new_app", "oauthClientSecret": "new_secret",
        })
        self.assertEqual(restored["status"], "linking-only")
        self.assertFalse(restored["writesEnabled"])
        listed = run(identity_api.list_linkable_connectors(user=session("viewer")))
        self.assertEqual([item["id"] for item in listed], [host["id"]])

    def test_upgrade_to_forgejo_keeps_connector_and_linked_identities(self) -> None:
        gitea = self.connectors.create(
            actor_user_id="u_admin", provider="gitea", instance_kind="self-hosted", display_name="Codeberg",
            base_url="https://codeberg.org",
            credentials={"oauthClientId": "gt_app", "oauthClientSecret": "gt_secret"},
        )
        self.assertEqual(gitea["capabilities"], {"issues": False, "accountLinking": True})
        with self.assertRaises(ProviderError) as refused:
            self.connectors.update(gitea["id"], actor_user_id="u_admin", credentials={"accessToken": "fj-bot-token"})
        self.assertEqual(refused.exception.class_, "capability_missing")
        user = session("designer", user_id="u_1", session_id="sid_1")
        begun = run(identity_api.begin_oauth(gitea["id"], request=_request(), returnTo="/?settings=accounts", user=user))
        state = parse_qs(urlsplit(begun.authorizeUrl).query)["state"][0]
        run(identity_api.oauth_callback(request=_request(), code="code", state=state, user=user))
        before = run(identity_api.list_identities(user=user))
        self.assertEqual(len(before), 1)

        upgraded = self.connectors.update(gitea["id"], actor_user_id="u_admin", instance_kind="forgejo",
                                          credentials={"accessToken": "fj-bot-token"})
        self.assertEqual(upgraded["id"], gitea["id"])
        self.assertEqual(upgraded["capabilities"], {"issues": True, "accountLinking": True})
        self.assertEqual(upgraded["status"], "needs-test")
        self.assertEqual(upgraded["webhookUrl"],
                         f"{self.settings.PUBLIC_BASE_URL}/api/trackers/webhooks/forgejo/{gitea['id']}")
        with self.assertRaises(ProviderError) as downgrade:
            self.connectors.update(upgraded["id"], actor_user_id="u_admin", instance_kind="self-hosted")
        self.assertEqual(downgrade.exception.class_, "invalid_request")
        self.assertEqual(run(identity_api.list_identities(user=user)), before)


@requires_scratch_postgres("tracker persistence tests")
class ForgejoInboundPostgresTests(unittest.TestCase):
    """Forgejo issues have an immutable id and a per-repository number; hints carry both."""

    def setUp(self) -> None:
        self.scratch = tracker_schema(self, "fjin")
        self.conn = self.scratch.conn
        self.store = TrackerStore(self.conn)
        self.inbox = InboxStore(self.conn)
        self.store.upsert_connector(connector_id="cn_fj", provider="gitea", instance_kind="forgejo",
                                    bot_forge_user_id="900", bot_login="prism-bot")
        self.conn.commit()

    def _seed(self, *, project_id: str, comment_id: str, thread_id: str, external_id: str,
              external_number: str | None) -> None:
        self.store.set_project_tracker(project_tracker_id=f"pt_{project_id}", project_id=project_id,
                                       connector_id="cn_fj", container_kind="repo",
                                       container_path="hw/openswitch", remote_container_id="77", generation=2)
        seed_comment(self.conn, comment_id, project_id, author="Priya", content="root content")
        self.store.insert_thread(thread_id=thread_id, comment_id=comment_id,
                                 project_tracker_id=f"pt_{project_id}", destination_generation=2,
                                 connector_id="cn_fj", remote_container_id="77", external_id=external_id,
                                 external_number=external_number,
                                 external_url=f"{ORIGIN}/hw/openswitch/issues/{external_number or external_id}")

    def test_issue_and_reply_use_distinct_id_and_number(self) -> None:
        self._seed(project_id="first", comment_id="c1", thread_id="tt1", external_id="17", external_number="1")
        self._seed(project_id="second", comment_id="c17", thread_id="tt17", external_id="45", external_number="17")
        self._seed(project_id="pending", comment_id="cp", thread_id="ttp", external_id="pending",
                   external_number=None)
        bot = ForgeUser(id="900", login="prism-bot", isBot=True)
        issue = RemoteIssue(
            externalId="45", url=f"{ORIGIN}/hw/openswitch/issues/17", number=17, title="Issue 17",
            body="Issue 17", state="closed", author=bot, version=RemoteVersion(updatedAt="2026-09-20T16:00:00Z"),
            container=IssueContainerRef(remoteContainerId="77", path="hw/openswitch"),
        )
        reply = RemoteComment(
            externalCommentId="2211003", externalId="", externalNumber=17,
            url=f"{ORIGIN}/hw/openswitch/issues/17#issuecomment-2211003", body="Reply to issue 17",
            author=ForgeUser(id="42", login="ana", isBot=False),
            version=RemoteVersion(updatedAt="2026-09-20T16:01:00Z"),
        )

        def fetch_issue(_connector, _container, number):
            self.assertEqual(number, "17")
            return issue

        fetcher = CallableFetcher(issue=fetch_issue, comment=lambda *_: reply, provider="forgejo")
        for kind in ("issue", "comment"):
            hint = self.inbox.enqueue(connector_id="cn_fj", delivery_id=f"del_{uuid.uuid4().hex[:8]}", hints=[{
                "objectKind": kind, "remoteContainerId": "77", "externalId": "45", "externalNumber": "17",
                "externalCommentId": "2211003", "event": "edited",
            }])["hints"][0]
            self.conn.commit()
            self.assertEqual(hint["external_number"], "17")
            result = fetch_then_apply_hint(self.conn, hint, fetcher=fetcher)
            self.assertEqual(result.detail["threadCount"], 1)
        statuses = self.conn.execute("SELECT id, status FROM comments ORDER BY id").fetchall()
        self.assertEqual([(r["id"], r["status"]) for r in statuses],
                         [("c1", "OPEN"), ("c17", "RESOLVED"), ("cp", "OPEN")])
        replies = self.conn.execute("SELECT comment_id FROM comment_replies WHERE content = %s",
                                    (reply.body,)).fetchall()
        self.assertEqual([r["comment_id"] for r in replies], ["c17"])


if __name__ == "__main__":
    unittest.main()
