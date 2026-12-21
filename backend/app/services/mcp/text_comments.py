"""Compact text for the review-comment tools: ``list_comments``, ``add_comment``, ``reply_to_comment``.

A comment is identified by its ``id`` and anchored to a design element: ``ref``
(the designator or net), ``element`` (the design id, kept: a comment on a part
that is not uniquely named needs it), ``item`` (the comparison change's
``semanticItemId``) and ``domain``. Replies are a second table keyed by the
comment they answer. The forge-sync, tracker and permission bookkeeping stays in
the API; only a link out to a forge issue and a sync state that needs attention
are shown.
"""

from __future__ import annotations

from typing import Any

from app.services.mcp import compact
from app.services.mcp.compact import Output, items

#: Comment text is the content: it gets a longer cell than other fields.
CONTENT_LIMIT = 4_000


def _reactions(entries: Any) -> str:
    if not isinstance(entries, list):
        return ""
    return ",".join(f"{entry.get('reaction')}x{entry.get('count')}" for entry in entries if isinstance(entry, dict) and entry.get("reaction"))


def _files(entries: Any) -> str:
    if not isinstance(entries, list):
        return ""
    return items(f"{entry.get('id')}:{entry.get('filename')}" for entry in entries if isinstance(entry, dict))


def _where(comment: dict[str, Any]) -> str:
    location = comment.get("location")
    if not isinstance(location, dict) or location.get("x") is None:
        return ""
    page = f"{location['page']}@" if location.get("page") else ""
    layer = f" {location['layer']}" if location.get("layer") else ""
    return f"{page}{compact.number(location['x'])},{compact.number(location.get('y') or 0)}{layer}"


def _commit(comment: dict[str, Any]) -> str:
    base, head = comment.get("baseCommit"), comment.get("compareCommit")
    if base and head:
        return f"{base}..{head}"
    anchor = comment.get("anchor")
    return str(comment.get("commit") or (anchor.get("commit") if isinstance(anchor, dict) else "") or "")


def _sync(comment: dict[str, Any]) -> str:
    tracker = comment.get("tracker")
    state = str(comment.get("forgeSyncState") or (tracker.get("syncState") if isinstance(tracker, dict) else "") or "")
    return "" if state in {"", "synced", "none"} else state


def _author(entry: dict[str, Any]) -> str:
    name = entry.get("author") or entry.get("authorUserId")
    client = entry.get("authorClientName")
    return f"{name} via {client}" if client and name else str(name or client or "")


COMMENT_HEADER = ["id", "author", "status", "severity", "class", "ref", "element", "item", "domain", "commit", "loc", "at", "content", "files", "reactions", "replies", "forge", "sync", "version"]


def comment_row(comment: dict[str, Any]) -> list[Any]:
    replies = comment.get("replies")
    return [
        comment.get("id"),
        _author(comment),
        comment.get("status"),
        comment.get("severity"),
        comment.get("commentClass"),
        comment.get("elementRef"),
        comment.get("elementId"),
        comment.get("semanticItemId"),
        comment.get("comparisonDomain"),
        _commit(comment),
        _where(comment),
        comment.get("timestamp"),
        compact.long_text(comment.get("content"), CONTENT_LIMIT),
        _files(comment.get("attachments")),
        _reactions(comment.get("reactions")),
        len(replies) if isinstance(replies, list) else None,
        comment.get("forgeIssueUrl"),
        _sync(comment),
        comment.get("revision"),
    ]


REPLY_HEADER = ["of", "id", "author", "at", "content", "files", "reactions"]


def reply_rows(comments: list[dict[str, Any]]) -> list[list[Any]]:
    rows: list[list[Any]] = []
    for comment in comments:
        for reply in comment.get("replies") or []:
            if isinstance(reply, dict):
                rows.append(
                    [
                        comment.get("id"),
                        reply.get("id"),
                        _author(reply),
                        reply.get("timestamp"),
                        compact.long_text(reply.get("content"), CONTENT_LIMIT),
                        _files(reply.get("attachments")),
                        _reactions(reply.get("reactions")),
                    ]
                )
    return rows


def _prune(header: list[str], rows: list[list[Any]], keep: int = 1) -> tuple[list[str], list[list[Any]]]:
    live = [index for index in range(len(header)) if index < keep or any(not compact.empty(row[index]) for row in rows)]
    return [header[index] for index in live], [[row[index] for index in live] for row in rows]


def _list(arguments: dict[str, Any], structured: dict[str, Any]) -> Output:
    out = Output()
    out.scalar("project", arguments.get("project_id"))
    comments = [entry for entry in structured.get("comments") or [] if isinstance(entry, dict)]
    header, rows = _prune(COMMENT_HEADER, [comment_row(entry) for entry in comments])
    out.table("comments", header, rows)
    replies = reply_rows(comments)
    if replies:
        reply_header, reply_body = _prune(REPLY_HEADER, replies, keep=2)
        out.table("replies", reply_header, reply_body)
    out.more = compact.page_more("list_comments", "comments", arguments, structured.get("nextCursor"))
    return out


compact.renders("list_comments", _list)


def _written(arguments: dict[str, Any], structured: dict[str, Any], *, reply: bool) -> Output:
    comment = structured.get("comment") if isinstance(structured.get("comment"), dict) else structured
    out = Output()
    out.scalar("comment", comment.get("id"))
    if reply:
        replies = [entry for entry in comment.get("replies") or [] if isinstance(entry, dict)]
        if replies:
            out.scalar("reply", replies[-1].get("id"))
        out.scalar("replies", len(replies))
    out.scalar("status", comment.get("status"))
    out.scalar("ref", comment.get("elementRef"))
    out.scalar("element", comment.get("elementId"))
    out.scalar("item", comment.get("semanticItemId"))
    out.scalar("version", comment.get("revision"))
    out.scalar("link", structured.get("link") or comment.get("link"))
    return out


compact.renders("add_comment", lambda arguments, structured: _written(arguments, structured, reply=False))
compact.renders("reply_to_comment", lambda arguments, structured: _written(arguments, structured, reply=True))
