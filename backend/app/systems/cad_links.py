"""The CAD design each harness is routed in, and the one a system is placed in, as ``prism systems link`` last read it."""

from __future__ import annotations

import hashlib
import json
from typing import Any, Callable, ContextManager, Mapping

from psycopg.types.json import Jsonb

from app.core import errors
from app.services.workspace_connection import connect as workspace_connection

#: A design not heard from for this long is no longer open, or its companion has stopped.
LIVE_SECONDS = 10

#: The harness id of the design the whole system is placed in.
PLACEMENT = ""


def _link_hash(link: Mapping[str, Any]) -> str:
    payload = json.dumps(dict(link), sort_keys=True, separators=(",", ":")).encode("utf-8")
    return hashlib.md5(payload).hexdigest()


class LinkedElsewhere(errors.Conflict):
    code = "cad_linked_elsewhere"


class CadLinks:
    def __init__(self, connect: Callable[[], ContextManager[Any]] = workspace_connection) -> None:
        self._connect = connect

    def read(self, system_id: str, harness_id: str) -> dict[str, Any] | None:
        with self._connect() as conn:
            row = conn.execute(
                "SELECT link, linked_by, seen_at, seen_at > now() - make_interval(secs => %s) AS live"
                " FROM ws_system_cad_links WHERE system_id = %s AND harness_id = %s",
                (LIVE_SECONDS, system_id, harness_id)).fetchone()
        return None if row is None else {"link": dict(row["link"]), "live": bool(row["live"]), "linkedBy": row["linked_by"],
                                         "seenAt": row["seen_at"].isoformat()}

    def live(self, system_id: str) -> dict[str, str]:
        """The harnesses whose design is open now, each with a key that changes when the design does."""
        with self._connect() as conn:
            rows = conn.execute("SELECT harness_id, link_hash AS key FROM ws_system_cad_links"
                                " WHERE system_id = %s AND harness_id <> %s AND seen_at > now() - make_interval(secs => %s)",
                                (system_id, PLACEMENT, LIVE_SECONDS)).fetchall()
        return {row["harness_id"]: row["key"] for row in rows}

    def write(self, system_id: str, harness_id: str, link: Mapping[str, Any], *, actor: str) -> None:
        """Keep ``link`` as the harness's design. Refused while another design is live on it."""
        digest = _link_hash(link)
        with self._connect() as conn:
            stored = conn.execute(
                "INSERT INTO ws_system_cad_links AS l (system_id, harness_id, design_id, link, link_hash, linked_by)"
                " VALUES (%s, %s, %s, %s, %s, %s) ON CONFLICT (system_id, harness_id) DO UPDATE"
                " SET design_id = excluded.design_id, link = excluded.link, link_hash = excluded.link_hash,"
                " linked_by = excluded.linked_by, seen_at = now()"
                " WHERE l.design_id = excluded.design_id OR l.seen_at <= now() - make_interval(secs => %s) RETURNING 1",
                (system_id, harness_id, link["design"]["id"], Jsonb(dict(link)), digest, actor, LIVE_SECONDS)).fetchone()
            conn.commit()
        if stored is None:
            raise LinkedElsewhere("Another CAD design is linked to this " + ("harness" if harness_id else "system"))

    def seen(self, system_id: str, harness_ids: list[str], design_id: str) -> list[str]:
        """Those of the harnesses still linked to this design, which is open now."""
        with self._connect() as conn:
            rows = conn.execute("UPDATE ws_system_cad_links SET seen_at = now()"
                                " WHERE system_id = %s AND harness_id = ANY(%s) AND harness_id <> %s AND design_id = %s RETURNING harness_id",
                                (system_id, harness_ids, PLACEMENT, design_id)).fetchall()
            conn.commit()
        return sorted(row["harness_id"] for row in rows)

    def remove(self, system_id: str, harness_id: str) -> None:
        with self._connect() as conn:
            conn.execute("DELETE FROM ws_system_cad_links WHERE system_id = %s AND harness_id = %s", (system_id, harness_id))
            conn.commit()
