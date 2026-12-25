"""Opt-in ``limit`` / ``cursor`` pages for list routes (the comments listing, the BOM).

A route that took no paging before answers exactly as it did when neither
parameter is sent. With ``limit`` it answers that many items and, when more
remain, ``nextCursor``: an opaque token to send back as ``cursor`` for the next
page. A ``cursor`` alone pages at :data:`DEFAULT_LIMIT`.

A cursor is an offset into one listing, bound to a ``scope`` string naming what
was listed (project, revision, filter). Sent to a different listing, or altered,
it is refused with ``400 invalid-cursor`` rather than read from the wrong place.
Pages are read from the listing as it is now: a list that changes between two
pages can shift by the number of rows added or removed in between.
"""

from __future__ import annotations

import base64
import binascii
import json
from typing import Any, Optional, Sequence

from app.core.errors import BadRequest

DEFAULT_LIMIT = 100
MAX_LIMIT = 1000
MAX_OFFSET = (1 << 63) - 1


def encode_cursor(scope: str, offset: int) -> str:
    raw = json.dumps([scope, offset], separators=(",", ":")).encode("utf-8")
    return base64.urlsafe_b64encode(raw).decode("ascii").rstrip("=")


def decode_cursor(cursor: str, scope: str) -> int:
    try:
        padded = cursor + "=" * (-len(cursor) % 4)
        found_scope, offset = json.loads(base64.urlsafe_b64decode(padded.encode("ascii")))
    except (binascii.Error, ValueError, TypeError, UnicodeError):
        raise BadRequest("The cursor is not valid", code="invalid-cursor") from None
    if (
        found_scope != scope
        or isinstance(offset, bool)
        or not isinstance(offset, int)
        or offset < 0
        or offset > MAX_OFFSET
    ):
        raise BadRequest("The cursor is not for this listing", code="invalid-cursor")
    return offset


def paged(
    items: Sequence[Any], *, limit: Optional[int], cursor: Optional[str], scope: str
) -> tuple[list[Any], Optional[str]]:
    """``items`` as one page and the cursor of the next, or all of them and ``None``."""

    if limit is None and not cursor:
        return list(items), None
    size = max(1, min(limit or DEFAULT_LIMIT, MAX_LIMIT))
    start = decode_cursor(cursor, scope) if cursor else 0
    end = start + size
    return list(items[start:end]), (encode_cursor(scope, end) if end < len(items) else None)


def page_key(limit: Optional[int], cursor: Optional[str], *filters: Any) -> str:
    """What a paged answer adds to an ETag, so two pages never share one. Empty when not paging."""

    if limit is None and not cursor and not any(filters):
        return ""
    return "|".join(str(part or "") for part in (limit, cursor, *filters))


def page_comments(
    listing: dict[str, Any],
    *,
    project_id: str,
    status: Optional[str],
    limit: Optional[int],
    cursor: Optional[str],
) -> dict[str, Any]:
    """The comments listing narrowed to ``status`` and one page; it is untouched when neither is asked for."""

    wanted = (status or "").strip().upper()
    if not (wanted or limit is not None or cursor):
        return listing
    comments = [c for c in listing["comments"] if not wanted or str(c.get("status") or "").upper() == wanted]
    page, next_cursor = paged(comments, limit=limit, cursor=cursor, scope=f"comments:{project_id}:{wanted}")
    listing["comments"] = page
    if next_cursor:
        listing["nextCursor"] = next_cursor
    return listing


__all__ = ["DEFAULT_LIMIT", "MAX_LIMIT", "decode_cursor", "encode_cursor", "page_comments", "page_key", "paged"]
