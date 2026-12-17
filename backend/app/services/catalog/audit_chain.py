"""Append-only, hash-chained audit events for one catalog item.

Components (``catalog_audit_events``, key ``component_id``) and design blocks
(``design_block_audit_events``, key ``block_id``) keep one chain per item. Each
event hashes its canonical form, which includes the hash of the event before
it, so a changed or removed event breaks every hash after it.

The caller serializes appends for one item (a row lock or an advisory lock);
this function does not lock.
"""

from __future__ import annotations

import json
from typing import Any
import uuid

from app.services.catalog.normalization import canonical_json, sha256_text, utc_now_iso

_CHAINS = {
    "catalog_audit_events": "component_id",
    "design_block_audit_events": "block_id",
}


def append_event(
    conn: Any,
    table: str,
    item_id: str,
    *,
    revision_id: str,
    event_type: str,
    actor: str = "",
    details: dict[str, Any] | None = None,
) -> str:
    """Append one event to ``table`` for ``item_id`` and return its hash."""
    key = _CHAINS[table]
    previous = conn.execute(
        f"SELECT sequence, event_hash FROM {table} WHERE {key} = %s ORDER BY sequence DESC LIMIT 1",
        (item_id,),
    ).fetchone()
    previous_hash = str(previous["event_hash"]) if previous else ""
    sequence = int(previous["sequence"] or 0) + 1 if previous else 1
    created_at = utc_now_iso()
    event_id = str(uuid.uuid4())
    details_json = canonical_json(details or {})
    event_hash = sha256_text(
        canonical_json(
            {
                "id": event_id,
                key: item_id,
                "revision_id": revision_id,
                "event_type": event_type,
                "actor": actor,
                "details": json.loads(details_json),
                "previous_hash": previous_hash,
                "created_at": created_at,
            }
        )
    )
    conn.execute(
        f"""
        INSERT INTO {table} (
            id, {key}, sequence, revision_id, event_type, actor, details_json,
            previous_hash, event_hash, created_at
        ) VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
        """,
        (event_id, item_id, sequence, revision_id, event_type, actor, details_json, previous_hash, event_hash, created_at),
    )
    return event_hash


__all__ = ["append_event"]
