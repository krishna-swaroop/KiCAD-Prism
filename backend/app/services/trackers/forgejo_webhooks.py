"""Forgejo webhook verification and hint parsing (TR-53).

Forgejo signs raw request bytes with HMAC-SHA256 using the webhook secret and
transmits the lowercase hex digest in ``X-Forgejo-Signature`` (mirrored in
``X-Gitea-Signature``) and ``sha256=<hex>`` in ``X-Hub-Signature-256``.
Event names arrive in ``X-Forgejo-Event`` (mirrored in ``X-Gitea-Event`` /
``X-GitHub-Event``) and delivery ids in ``X-Forgejo-Delivery`` (with body
digest fallback when absent so retries still deduplicate).

Pull request events and pull request comments (``is_pull: true`` or
``issue.pull_request`` present) are ignored. Hints carry object references and
verified sender evidence only; authoritative state is fetched later (C6).
"""

from __future__ import annotations

import hashlib
import hmac
import logging
from datetime import datetime, timezone
from typing import Any, Mapping
from uuid import uuid4

logger = logging.getLogger(__name__)

DELIVERY_HEADERS = ("x-forgejo-delivery", "x-gitea-delivery", "x-github-delivery")
EVENT_HEADERS = ("x-forgejo-event", "x-gitea-event", "x-github-event")
HEX_SIGNATURE_HEADERS = ("x-forgejo-signature", "x-gitea-signature")
HUB_SIGNATURE_HEADER = "x-hub-signature-256"

_ISSUE_ACTIONS = {
    "opened": "created",
    "created": "created",
    "closed": "closed",
    "reopened": "reopened",
    "deleted": "deleted",
    "edited": "edited",
    "assigned": "edited",
    "unassigned": "edited",
    "label_updated": "labeled",
    "label_cleared": "labeled",
}


def _header(headers: Mapping[str, str], name: str) -> str:
    direct = headers.get(name)
    if direct is not None:
        return str(direct).strip()
    wanted = name.casefold()
    for key, value in headers.items():
        if key.casefold() == wanted:
            return str(value).strip()
    return ""


def delivery_id(headers: Mapping[str, str], raw_body: bytes = b"") -> str:
    for name in DELIVERY_HEADERS:
        value = _header(headers, name)
        if value:
            return value
    if raw_body:
        return "sha256:" + hashlib.sha256(raw_body).hexdigest()
    return ""


def event_type(headers: Mapping[str, str]) -> str:
    for name in EVENT_HEADERS:
        value = _header(headers, name)
        if value:
            return value
    return ""


def verify_signature(headers: Mapping[str, str], raw_body: bytes, secret: str) -> bool:
    if not secret:
        return False
    digest = hmac.new(secret.encode("utf-8"), raw_body, hashlib.sha256).hexdigest()
    for name in HEX_SIGNATURE_HEADERS:
        offered = _header(headers, name)
        if offered:
            return hmac.compare_digest(offered.casefold(), digest)
    hub = _header(headers, HUB_SIGNATURE_HEADER)
    if hub.startswith("sha256="):
        return hmac.compare_digest(hub.casefold(), f"sha256={digest}")
    return False


def parse_forgejo_event(
    event: str,
    payload: Mapping[str, Any],
    *,
    connector_id: str,
    delivery_id: str,
) -> list[dict]:
    """Return durable hint dicts for Forgejo issue/comment events; drop PR events."""

    received_at = datetime.now(timezone.utc).isoformat().replace("+00:00", "Z")
    if event == "ping":
        return []
    if event in {"issues", "issue_label", "issue_assign"}:
        issue = payload.get("issue") if isinstance(payload.get("issue"), dict) else {}
        if not issue.get("id") or not issue.get("number") or issue.get("pull_request"):
            return []
        repo = payload.get("repository") if isinstance(payload.get("repository"), dict) else {}
        action = str(payload.get("action") or "edited")
        return [
            {
                "id": f"hint_{uuid4().hex[:12]}",
                "objectKind": "issue",
                "remoteContainerId": str(repo.get("id") or ""),
                "externalId": str(issue["id"]),
                "externalNumber": str(issue["number"]),
                "event": _ISSUE_ACTIONS.get(action, "edited"),
                "actor": _actor(payload.get("sender")),
                "receivedAt": received_at,
            }
        ]
    if event == "issue_comment":
        issue = payload.get("issue") if isinstance(payload.get("issue"), dict) else {}
        if not issue.get("id") or not issue.get("number") or payload.get("is_pull") or issue.get("pull_request"):
            return []
        comment = payload.get("comment") if isinstance(payload.get("comment"), dict) else {}
        repo = payload.get("repository") if isinstance(payload.get("repository"), dict) else {}
        action = str(payload.get("action") or "created")
        mapped = "deleted" if action == "deleted" else ("created" if action == "created" else "edited")
        return [
            {
                "id": f"hint_{uuid4().hex[:12]}",
                "objectKind": "comment",
                "remoteContainerId": str(repo.get("id") or ""),
                "externalId": str(issue["id"]),
                "externalNumber": str(issue["number"]),
                "externalCommentId": str(comment.get("id") or ""),
                "event": mapped,
                "actor": _actor(payload.get("sender")),
                "receivedAt": received_at,
            }
        ]
    logger.info(
        "Ignored Forgejo webhook event for connector %s delivery %s: %s",
        connector_id,
        delivery_id,
        event,
    )
    return []


def _actor(sender: Any) -> dict | None:
    if not isinstance(sender, dict) or not sender.get("id"):
        return None
    login = str(sender.get("login") or sender.get("username") or "")
    return {
        "id": str(sender["id"]),
        "login": login,
        "isBot": bool(sender.get("is_bot")) or login.casefold().endswith("[bot]"),
        "displayName": str(sender.get("full_name") or "").strip() or login,
    }


__all__ = ["delivery_id", "event_type", "parse_forgejo_event", "verify_signature"]
