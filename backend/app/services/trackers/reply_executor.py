"""Outbound reply create/edit/delete execution and recovery (TR-29, C4/C5/D2).

Dispatches ``add_comment``, ``edit_comment`` and ``delete_comment`` ops via the
provider comment adapter. Recovery scans issue comments by reply marker and
bot identity. GitHub REST routes use ``external_number`` (R2-H1).

Handlers register on the composition op-kind dispatch table (R3-H2); there is
no @wraps monkey-patch of ``create_executor.execute_claimed_op``.
"""

from __future__ import annotations

import logging
import uuid
from dataclasses import dataclass
from datetime import datetime, timezone
from typing import Any, Mapping

from app.services import comment_write
from app.services.trackers.contracts import Destination, RemoteComment
from app.services.trackers.drafts import escape_generated_text, guard_generated_text_no_email
from app.services.trackers import attachment_links
from app.services.trackers.errors import ProviderError
from app.services.trackers.executor_support import (
    apply_provider_error,
    policy_check,
    policy_check_for_ctx as _policy_check,
)
from app.services.trackers.github_recovery import (
    RecoveryKind,
    next_quarantine_at,
    recover_add_comment,
)
from app.services.trackers.markers import build_marker
from app.services.trackers.op_store import EXECUTE_DISPATCH, LIVE_STATES, RECOVERY_DISPATCH, OpStore
from app.services.trackers.provenance import body_hash, stored_hash_matches
from app.services.trackers.connector_runtime import connector_runtime
from app.services.trackers.providers import comment_web_url
from app.services.trackers.reply_mutations import decode_reply_target, encode_reply_target
from app.services.trackers.store import TrackerStore, issue_number_for_api

logger = logging.getLogger(__name__)


@dataclass(frozen=True)
class _ReplyContext:
    op: dict
    thread: dict
    reply: dict
    reply_id: str
    project_id: str
    policy: dict
    connector: dict
    destination: Destination


def build_reply_body(
    *,
    content: str,
    connector_id: str,
    container_id: str,
    reply_id: str,
    op_id: str,
    attribution: str | None = None,
) -> str:
    marker = build_marker(
        connector_id=connector_id,
        container_id=container_id,
        reply_id=reply_id,
        op_id=op_id,
    )
    blocks: list[str] = []
    if attribution:
        blocks.append(attribution)
    blocks.append(content)
    blocks.append(marker)
    return "\n\n".join(blocks)


def execute_reply_claimed_op(claimed: Mapping[str, Any]) -> str | None:
    """Dispatch one claimed reply op. Confirms in-DB when complete."""

    dispatch = str(claimed.get("dispatch") or EXECUTE_DISPATCH)
    with connector_runtime().connection() as conn:
        ops = OpStore(conn)
        op_id = str(claimed["id"])
        fresh = ops.get(op_id)
        if str(fresh.get("state") or "") == "confirmed":
            conn.commit()
            return None
        if dispatch == RECOVERY_DISPATCH:
            recover_reply_op(conn, fresh)
        else:
            _execute_reply(conn, fresh, ops)
        conn.commit()
    return None


def recover_reply_op(conn: Any, op: Mapping[str, Any]) -> None:
    ops = OpStore(conn)
    if str(op.get("state") or "") == "confirmed":
        return
    kind = str(op.get("op") or "")
    if kind == "add_comment":
        _recover_add(conn, op, ops)
        return
    if kind == "edit_comment":
        _recover_edit(conn, op, ops)
        return
    if kind == "delete_comment":
        _recover_delete(conn, op, ops)
        return


def _load_reply_context(conn: Any, op: Mapping[str, Any]) -> _ReplyContext:
    reply_id = decode_reply_target(op.get("expected_remote_state"))
    if not reply_id:
        raise ProviderError("invalid_request", "reply op is missing reply target", retryable=False)
    op_row = conn.execute("SELECT * FROM sync_ops WHERE id = %s", (str(op["id"]),)).fetchone()
    if op_row is None:
        raise ProviderError("invalid_request", "reply op is missing")
    thread_row = conn.execute(
        "SELECT * FROM tracked_threads WHERE id = %s",
        (str(op_row["tracked_thread_id"]),),
    ).fetchone()
    if thread_row is None:
        raise ProviderError("invalid_request", "tracked thread is missing")
    if thread_row.get("unlinked_at") is not None:
        raise ProviderError("invalid_request", "thread is unlinked", retryable=False)
    reply_row = conn.execute(
        """
        SELECT * FROM comment_replies
        WHERE id = %s AND comment_id = %s
        """,
        (reply_id, str(thread_row["comment_id"])),
    ).fetchone()
    if reply_row is None:
        raise ProviderError("invalid_request", "reply is missing", retryable=False)
    comment_row = conn.execute(
        "SELECT * FROM comments WHERE id = %s",
        (str(thread_row["comment_id"]),),
    ).fetchone()
    if comment_row is None:
        raise ProviderError("invalid_request", "comment is missing")
    meta = conn.execute(
        """
        SELECT pt.*, tc.provider, tc.instance_kind, tc.base_url, tc.credential_envelope,
               tc.bot_forge_user_id, tc.bot_login, tc.paused AS connector_paused
        FROM project_trackers pt
        JOIN tracker_connectors tc ON tc.id = pt.connector_id
        WHERE pt.id = %s
        """,
        (str(thread_row["project_tracker_id"]),),
    ).fetchone()
    if meta is None:
        raise ProviderError("invalid_request", "project tracker is missing")
    container_path = str(thread_row.get("container_path") or meta.get("container_path") or "")
    destination = Destination(
        connectorId=str(thread_row["connector_id"]),
        containerKind=str(meta.get("container_kind") or "repo"),  # type: ignore[arg-type]
        containerPath=container_path,
        remoteContainerId=str(thread_row["remote_container_id"]),
        generation=int(thread_row.get("destination_generation") or meta.get("destination_generation") or 1),
        visibility=str(meta.get("visibility") or "unknown"),  # type: ignore[arg-type]
    )
    policy = {
        "connector_id": str(thread_row["connector_id"]),
        "remote_container_id": str(thread_row["remote_container_id"]),
        "container_path": container_path,
        "container_kind": str(meta.get("container_kind") or "repo"),
        "destination_generation": int(thread_row.get("destination_generation") or meta.get("destination_generation") or 1),
        "visibility": str(meta.get("visibility") or "unknown"),
        "promote_min_role": str(meta.get("promote_min_role") or "designer"),
        "connector_paused": bool(meta.get("connector_paused")),
        "connector_provider": str(meta.get("provider") or "github"),
    }
    thread = {
        "id": str(thread_row["id"]),
        "comment_id": str(thread_row["comment_id"]),
        "project_tracker_id": str(thread_row["project_tracker_id"]),
        "destination_generation": int(thread_row.get("destination_generation") or 1),
        "connector_id": str(thread_row["connector_id"]),
        "remote_container_id": str(thread_row["remote_container_id"]),
        "container_path": container_path,
        "external_id": str(thread_row.get("external_id") or ""),
        "external_number": thread_row.get("external_number"),
        "external_url": thread_row.get("external_url"),
        "link_state": thread_row.get("link_state"),
    }
    reply = {
        "id": str(reply_row["id"]),
        "content": reply_row.get("content") or "",
        "contentFormat": reply_row.get("content_format") or "plain",
        "revision": int(reply_row.get("revision") or 1),
        "author": reply_row.get("author") or "",
        "origin": reply_row.get("origin") or "prism",
        "deleted_at": reply_row.get("deleted_at"),
    }
    return _ReplyContext(
        op=dict(op_row),
        thread=thread,
        reply=reply,
        reply_id=reply_id,
        project_id=str(comment_row["project_id"]),
        policy=policy,
        connector={
            "id": str(thread_row["connector_id"]),
            "provider": str(meta.get("provider") or "github"),
            "instance_kind": str(meta.get("instance_kind") or "github.com"),
            "base_url": str(meta.get("base_url") or ""),
            "credential_envelope": meta.get("credential_envelope"),
            "bot_forge_user_id": str(meta.get("bot_forge_user_id") or ""),
            "bot_login": str(meta.get("bot_login") or ""),
        },
        destination=destination,
    )


def _covering_edit_op(conn: Any, ctx: _ReplyContext, *, min_revision: int) -> dict | None:
    row = conn.execute(
        """
        SELECT * FROM sync_ops
        WHERE tracked_thread_id = %s
          AND op = 'edit_comment'
          AND state = ANY(%s)
          AND expected_remote_state = %s
          AND COALESCE(local_revision, 0) >= %s
        ORDER BY local_revision DESC, created_at DESC, id DESC
        LIMIT 1
        """,
        (
            str(ctx.thread["id"]),
            list(LIVE_STATES),
            encode_reply_target(ctx.reply_id),
            min_revision,
        ),
    ).fetchone()
    return dict(row) if row else None


def _stale_intent(conn: Any, ctx: _ReplyContext, ops: OpStore) -> bool:
    current = conn.execute(
        "SELECT revision, deleted_at FROM comment_replies WHERE id = %s",
        (ctx.reply_id,),
    ).fetchone()
    if current is None:
        ops.supersede(str(ctx.op["id"]), int(ctx.op["fence"]), reason="reply missing")
        return True
    op_kind = str(ctx.op.get("op") or "")
    if op_kind in {"add_comment", "edit_comment"} and current.get("deleted_at") is not None:
        ops.supersede(str(ctx.op["id"]), int(ctx.op["fence"]), reason="reply tombstoned")
        return True
    op_revision = int(ctx.op.get("local_revision") or 0)
    live_revision = int(current.get("revision") or 0)
    if op_revision < live_revision:
        if op_kind == "add_comment":
            # Only let a stale add_comment publish live_revision when an
            # authorized live edit_comment covering live_revision is queued
            # behind it (D4). Otherwise supersede so unauthorized edits are
            # never published under this op's earlier actor_role.
            if _covering_edit_op(conn, ctx, min_revision=live_revision) is not None:
                return False
        ops.supersede(str(ctx.op["id"]), int(ctx.op["fence"]), reason="stale local revision")
        return True
    return False


def _reply_attribution(reply: Mapping[str, Any]) -> str | None:
    """Build a D8-safe generated attribution line for outbound reply bodies."""

    author = str(reply.get("author") or "").strip()
    if not author:
        return None
    display = escape_generated_text(author)
    line = f"*{display}* (via Prism)"
    try:
        guard_generated_text_no_email(line, what="reply attribution")
    except ValueError:
        # D8: never send an email in Prism-generated attribution; omit the block.
        logger.warning(
            "omitting reply attribution for reply %s: generated text contains an email address",
            reply.get("id"),
        )
        return None
    return line


def _confirm_reply_link(
    conn: Any,
    store: TrackerStore,
    *,
    thread_id: str,
    reply_id: str,
    remote: RemoteComment,
    op_id: str,
    fence: int,
    ops: OpStore,
    connector: Mapping[str, Any],
    container_path: str,
    issue_number: str,
) -> None:
    existing = conn.execute(
        "SELECT id FROM tracked_replies WHERE reply_id = %s",
        (reply_id,),
    ).fetchone()
    if existing is None:
        store.insert_reply_link(
            link_id=f"trl_{uuid.uuid4().hex[:8]}",
            tracked_thread_id=thread_id,
            reply_id=reply_id,
            external_comment_id=str(remote.externalCommentId),
            remote_author_id=remote.author.id,
            remote_author_login=remote.author.login,
        )
    url = remote.url or comment_web_url(connector, container_path, issue_number, remote.externalCommentId)
    conn.execute(
        """
        UPDATE tracked_replies
        SET external_url = %s
        WHERE reply_id = %s
        """,
        (url, reply_id),
    )
    # Streamed by this transaction's link rows and the op confirm below,
    # through the tracker projection trigger.
    comment_write.set_reply_sync_state(conn, reply_id=reply_id, state=None, streamed_by_caller=True)
    ops.confirm(op_id, fence, external_result_id=str(remote.externalCommentId))


def _execute_reply(conn: Any, op: Mapping[str, Any], ops: OpStore) -> None:
    ctx = _load_reply_context(conn, op)
    op_id = str(op["id"])
    fence = int(op["fence"])
    if _stale_intent(conn, ctx, ops):
        return
    external_id = str(ctx.thread.get("external_id") or "")
    if external_id in ("", "pending"):
        return
    kind = str(ctx.op.get("op") or "")
    link = conn.execute(
        "SELECT external_comment_id FROM tracked_replies WHERE reply_id = %s",
        (ctx.reply_id,),
    ).fetchone()
    if kind == "add_comment" and link is not None:
        ops.confirm(op_id, fence, external_result_id=str(link["external_comment_id"]))
        return
    try:
        _policy_check(conn, ctx)
        if kind == "add_comment" and int(ctx.op.get("local_revision") or 0) < int(ctx.reply.get("revision") or 0):
            covering = _covering_edit_op(conn, ctx, min_revision=int(ctx.reply.get("revision") or 0))
            if covering is not None:
                policy_check(
                    conn,
                    project_id=ctx.project_id,
                    op=covering,
                    destination_generation=int(ctx.policy.get("destination_generation") or 0),
                )
    except ProviderError as exc:
        # Policy pauses are pre-I/O: hand the op back to pending, never to recovery.
        apply_provider_error(
            conn,
            ops,
            op=op,
            fence=fence,
            exc=exc,
            connector_id=str(ctx.connector["id"]),
            remote_container_id=str(ctx.destination.remoteContainerId),
            pre_io=True,
        )
        return
    body: str | None = None
    if kind in ("add_comment", "edit_comment"):
        try:
            content = attachment_links.render_outbound(
                conn, str(ctx.reply.get("content") or ""), str(ctx.reply.get("contentFormat") or "plain"),
                project_id=ctx.project_id, destination=ctx.destination,
                # Uploads are a project capability; the issue adapter owns them.
                adapter_factory=lambda: connector_runtime().issue_adapter(ctx.connector),
            )
        except ProviderError as exc:
            apply_provider_error(
                conn,
                ops,
                op=op,
                fence=fence,
                exc=exc,
                connector_id=str(ctx.connector["id"]),
                remote_container_id=str(ctx.destination.remoteContainerId),
                pre_io=True,
            )
            return
        body = build_reply_body(
            content=content,
            connector_id=ctx.destination.connectorId,
            container_id=ctx.destination.remoteContainerId,
            reply_id=ctx.reply_id,
            op_id=op_id,
            attribution=_reply_attribution(ctx.reply),
        )
        # The forge will echo this rendered body back through poll/webhook;
        # the hash recorded at enqueue only covered the prose (TR-46).
        ops.record_expected_body_hash(op_id, fence, body_hash(body))
    try:
        conn.commit()
        adapter = connector_runtime().comment_adapter(ctx.connector)
        issue_ref = issue_number_for_api(ctx.thread)
        if kind == "add_comment":
            assert body is not None
            remote = adapter.add_comment(
                ctx.destination,
                issue_ref,
                body,
                op_id,
                issue_id=external_id,
            )
            _confirm_reply_link(
                conn,
                TrackerStore(conn),
                thread_id=str(ctx.thread["id"]),
                reply_id=ctx.reply_id,
                remote=remote,
                op_id=op_id,
                fence=fence,
                ops=ops,
                connector=ctx.connector,
                container_path=str(ctx.policy.get("container_path") or ""),
                issue_number=issue_ref,
            )
            return
        if link is None:
            ops.fail(op_id, fence, error={"class": "invalid_request", "message": "reply is not linked"})
            return
        ext_cid = str(link["external_comment_id"])
        if kind == "edit_comment":
            assert body is not None
            remote = adapter.edit_comment(ctx.destination, ext_cid, body)
            ops.confirm(op_id, fence, external_result_id=str(remote.externalCommentId))
            return
        if kind == "delete_comment":
            adapter.delete_comment(ctx.destination, ext_cid)
            ops.confirm(op_id, fence, external_result_id=ext_cid)
    except ProviderError as exc:
        apply_provider_error(
            conn,
            ops,
            op=op,
            fence=fence,
            exc=exc,
            connector_id=str(ctx.connector["id"]),
            remote_container_id=str(ctx.destination.remoteContainerId),
        )
        return


def _recover_add(conn: Any, op: Mapping[str, Any], ops: OpStore) -> None:
    ctx = _load_reply_context(conn, op)
    op_id = str(op["id"])
    fence = int(op["fence"])
    link = conn.execute(
        "SELECT external_comment_id FROM tracked_replies WHERE reply_id = %s",
        (ctx.reply_id,),
    ).fetchone()
    if link is not None:
        ops.confirm(op_id, fence, external_result_id=str(link["external_comment_id"]))
        return
    adapter = connector_runtime().comment_adapter(ctx.connector)
    issue_ref = issue_number_for_api(ctx.thread)
    marker_text = build_marker(
        connector_id=ctx.destination.connectorId,
        container_id=ctx.destination.remoteContainerId,
        reply_id=ctx.reply_id,
        op_id=op_id,
    )
    try:
        remote = adapter.find_comment_by_marker(
            ctx.destination,
            issue_ref,
            marker_text,
            issue_id=str(ctx.thread.get("external_id") or ""),
        )
    except ProviderError:
        remote = None
    if isinstance(remote, RemoteComment):
        _confirm_reply_link(
            conn,
            TrackerStore(conn),
            thread_id=str(ctx.thread["id"]),
            reply_id=ctx.reply_id,
            remote=remote,
            op_id=op_id,
            fence=fence,
            ops=ops,
            connector=ctx.connector,
            container_path=str(ctx.policy.get("container_path") or ""),
            issue_number=issue_ref,
        )
        return
    sent_at = op.get("sent_at")
    if isinstance(sent_at, datetime) and sent_at.tzinfo is None:
        sent_at = sent_at.replace(tzinfo=timezone.utc)
    outcome = recover_add_comment(
        op,
        dest=ctx.destination,
        reply_id=ctx.reply_id,
        fetch_page=adapter.recovery_comment_pages(ctx.destination, issue_ref),
        bot_user_id=str(ctx.connector.get("bot_forge_user_id") or ""),
    )
    if outcome.kind == RecoveryKind.FOUND and outcome.match is not None:
        fallback = adapter.get_comment(ctx.destination, str(outcome.match.external_id), etag=None)
        if isinstance(fallback, RemoteComment):
            _confirm_reply_link(
                conn,
                TrackerStore(conn),
                thread_id=str(ctx.thread["id"]),
                reply_id=ctx.reply_id,
                remote=fallback,
                op_id=op_id,
                fence=fence,
                ops=ops,
                connector=ctx.connector,
                container_path=str(ctx.policy.get("container_path") or ""),
                issue_number=issue_ref,
            )
        return
    if outcome.kind == RecoveryKind.INCOMPLETE:
        ops.schedule(op_id, fence, next_attempt_at=datetime.now(timezone.utc), consume_attempt=False)
        return
    if str(op.get("state") or "") == "sent":
        ops.enter_recovery(op_id, fence)
    attempt_index = max(0, int(op.get("attempts") or 1) - 1)
    resume = next_quarantine_at(attempt_index)
    ops.enter_quarantine(op_id, fence, next_attempt_at=resume)
    detail = (
        "ambiguous reply recovery scan"
        if outcome.kind == RecoveryKind.AMBIGUOUS
        else "reply not found during recovery scan"
    )
    ops.schedule(
        op_id,
        fence,
        next_attempt_at=resume,
        error={"class": "transient", "message": detail, "retryable": True},
        consume_attempt=False,
    )


def _recover_edit(conn: Any, op: Mapping[str, Any], ops: OpStore) -> None:
    ctx = _load_reply_context(conn, op)
    op_id = str(op["id"])
    fence = int(op["fence"])
    if _stale_intent(conn, ctx, ops):
        return
    link = conn.execute(
        "SELECT external_comment_id FROM tracked_replies WHERE reply_id = %s",
        (ctx.reply_id,),
    ).fetchone()
    if link is None:
        ops.fail(op_id, fence, error={"class": "invalid_request", "message": "reply is not linked"})
        return
    adapter = connector_runtime().comment_adapter(ctx.connector)
    result = adapter.get_comment(ctx.destination, str(link["external_comment_id"]), etag=None)
    if isinstance(result, RemoteComment):
        expected = str(op.get("expected_body_hash") or "")
        if stored_hash_matches(expected, result.body or ""):
            ops.confirm(op_id, fence, external_result_id=str(result.externalCommentId))
            return
    if str(op.get("state") or "") == "sent":
        ops.enter_recovery(op_id, fence)
    attempt_index = max(0, int(op.get("attempts") or 1) - 1)
    resume = next_quarantine_at(attempt_index)
    ops.enter_quarantine(op_id, fence, next_attempt_at=resume)
    ops.schedule(
        op_id,
        fence,
        next_attempt_at=resume,
        error={"class": "transient", "message": "edit not yet visible on provider", "retryable": True},
        consume_attempt=False,
    )


def _recover_delete(conn: Any, op: Mapping[str, Any], ops: OpStore) -> None:
    ctx = _load_reply_context(conn, op)
    op_id = str(op["id"])
    fence = int(op["fence"])
    link = conn.execute(
        "SELECT external_comment_id FROM tracked_replies WHERE reply_id = %s",
        (ctx.reply_id,),
    ).fetchone()
    if link is None:
        ops.confirm(op_id, fence)
        return
    adapter = connector_runtime().comment_adapter(ctx.connector)
    result = adapter.get_comment(ctx.destination, str(link["external_comment_id"]), etag=None)
    from app.services.trackers.contracts import GoneConfirmed

    if isinstance(result, GoneConfirmed):
        ops.confirm(op_id, fence, external_result_id=str(link["external_comment_id"]))
        return
    if str(op.get("state") or "") == "sent":
        ops.enter_recovery(op_id, fence)
    attempt_index = max(0, int(op.get("attempts") or 1) - 1)
    resume = next_quarantine_at(attempt_index)
    ops.enter_quarantine(op_id, fence, next_attempt_at=resume)
    ops.schedule(
        op_id,
        fence,
        next_attempt_at=resume,
        error={"class": "transient", "message": "delete not yet visible on provider", "retryable": True},
        consume_attempt=False,
    )


__all__ = [
    "build_reply_body",
    "execute_reply_claimed_op",
    "recover_reply_op",
]
