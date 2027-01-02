"""The CAD design each harness is routed in, and the one a system is placed in, as ``prism systems link`` last read it."""

from __future__ import annotations

import hashlib
import json
from typing import Any, Callable, ContextManager, Mapping, Sequence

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


#: What someone has given a bundle in Prism: the points it runs through, and where the branches at its ends are.
Shape = Mapping[str, Any]
_SAME_MM = 0.001


def shaped_in_prism(harness: Mapping[str, Any]) -> dict[str, Shape]:
    """The shape of each bundle that does not run as a CAD design had it. A branch on one that does is where
    that ends, whatever was said of it here, so nothing is said of it."""
    bundles = harness.get("bundles") or []
    on_cad = {p for b in bundles if b.get("path") for p in (b["a"], b["b"])}
    at = {n["id"]: n.get("at") for n in harness.get("nodes") or [] if n["id"] not in on_cad}
    return {b["id"]: {"points": b.get("points"), **{side: at.get(b[side]) for side in "ab" if b[side] not in on_cad}} for b in bundles if not b.get("path")}


def same_shape(now: Shape, was: Shape | None) -> bool:
    """Whether a bundle is shaped ``now`` as it ``was``, in what is said of it."""
    def near(p: Any, q: Any) -> bool:
        return p is q or p is not None and q is not None and all(abs(u - v) <= _SAME_MM for u, v in zip(p, q))

    was = was or {}
    p, q = now.get("points"), was.get("points")
    return all(near(now[side], was.get(side)) for side in "ab" if side in now) and ((p is None) == (q is None)) and len(p or ()) == len(q or ()) and all(map(near, p or (), q or ()))


def standing(keep: Mapping[str, Shape], shaped: Mapping[str, Shape]) -> dict[str, Shape]:
    """The choices that still hold: the bundle is as it was when someone chose it."""
    return {b: s for b, s in keep.items() if b in shaped and same_shape(shaped[b], s)}


class LinkedElsewhere(errors.Conflict):
    code = "cad_linked_elsewhere"


class CadLinks:
    def __init__(self, connect: Callable[[], ContextManager[Any]] = workspace_connection) -> None:
        self._connect = connect

    def read(self, system_id: str, harness_id: str) -> dict[str, Any] | None:
        with self._connect() as conn:
            row = conn.execute(
                "SELECT link, keep, linked_by, seen_at, seen_at > now() - make_interval(secs => %s) AS live"
                " FROM ws_system_cad_links WHERE system_id = %s AND harness_id = %s",
                (LIVE_SECONDS, system_id, harness_id)).fetchone()
        return None if row is None else {"link": dict(row["link"]), "keep": dict(row["keep"]), "live": bool(row["live"]), "linkedBy": row["linked_by"],
                                         "seenAt": row["seen_at"].isoformat()}

    def live(self, system_id: str) -> dict[str, str]:
        """The harnesses whose design is open now, each with a key that changes when the design does."""
        with self._connect() as conn:
            rows = conn.execute("SELECT harness_id, link_hash AS key FROM ws_system_cad_links"
                                " WHERE system_id = %s AND harness_id <> %s AND seen_at > now() - make_interval(secs => %s)",
                                (system_id, PLACEMENT, LIVE_SECONDS)).fetchall()
        return {row["harness_id"]: row["key"] for row in rows}

    def write(self, system_id: str, harness_id: str, link: Mapping[str, Any], *, actor: str, redrawn: Sequence[str] = (),
              shaped: Mapping[str, Shape] | None = None) -> None:
        """Keep ``link`` as the harness's design. Refused while another design is live on it. The ``redrawn`` bundles are there
        as Prism has them. A choice to keep Prism's path goes with the design it was made for, and with the shape as it was."""
        digest, design = _link_hash(link), link["design"]["id"]
        with self._connect() as conn:
            was = conn.execute("SELECT design_id, keep FROM ws_system_cad_links WHERE system_id = %s AND harness_id = %s FOR UPDATE",
                               (system_id, harness_id)).fetchone()
            keep = standing(was["keep"], shaped or {}) if was and was["design_id"] == design else {}
            stored = conn.execute(
                "INSERT INTO ws_system_cad_links AS l (system_id, harness_id, design_id, link, link_hash, linked_by)"
                " VALUES (%s, %s, %s, %s, %s, %s) ON CONFLICT (system_id, harness_id) DO UPDATE"
                " SET design_id = excluded.design_id, link = excluded.link, link_hash = excluded.link_hash,"
                " linked_by = excluded.linked_by, seen_at = now(), keep = %s"
                " WHERE l.design_id = excluded.design_id OR l.seen_at <= now() - make_interval(secs => %s) RETURNING 1",
                (system_id, harness_id, design, Jsonb(dict(link)), digest, actor, Jsonb({b: s for b, s in keep.items() if b not in redrawn}),
                 LIVE_SECONDS)).fetchone()
            conn.commit()
        if stored is None:
            raise LinkedElsewhere("Another CAD design is linked to this " + ("harness" if harness_id else "system"))

    def keep(self, system_id: str, harness_id: str, shapes: Mapping[str, Shape | None]) -> None:
        """Have the design draw these bundles anew as Prism has them, over what someone shaped there; those without a shape, no more."""
        with self._connect() as conn:
            conn.execute("UPDATE ws_system_cad_links SET keep = (keep - %s::text[]) || %s WHERE system_id = %s AND harness_id = %s",
                         (list(shapes), Jsonb({b: s for b, s in shapes.items() if s is not None}), system_id, harness_id))
            conn.commit()

    def seen(self, system_id: str, harness_ids: list[str], design_id: str) -> dict[str, list[str]]:
        """Those of the harnesses still linked to this design, which is open now, each with the bundles to draw anew."""
        with self._connect() as conn:
            rows = conn.execute("UPDATE ws_system_cad_links SET seen_at = now()"
                                " WHERE system_id = %s AND harness_id = ANY(%s) AND harness_id <> %s AND design_id = %s RETURNING harness_id, keep",
                                (system_id, harness_ids, PLACEMENT, design_id)).fetchall()
            conn.commit()
        return {row["harness_id"]: list(row["keep"]) for row in sorted(rows, key=lambda row: row["harness_id"])}

    def remove(self, system_id: str, harness_id: str) -> None:
        with self._connect() as conn:
            conn.execute("DELETE FROM ws_system_cad_links WHERE system_id = %s AND harness_id = %s", (system_id, harness_id))
            conn.commit()
