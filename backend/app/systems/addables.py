"""What the Add palette can place: projects, ready devices and system revisions.

One search returns each kind's matches with the ``source`` an ``add-occurrence``
op pins: a board at its branch tip, a device at its released revision, a package
at its system's latest revision. Projects and systems follow folder visibility.
With ``system``, the system being edited and every revision that contains it
are left out, so the palette never offers a cycle.
"""

from __future__ import annotations

from typing import Any, Callable, ContextManager, Optional

from app.core import policy
from app.core.roles import Role
from app.services.workspace_connection import connect as workspace_connection


def _like(query: str) -> str:
    escaped = query.strip().lower().replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")
    return f"%{escaped}%"


def _projects(conn: Any, role: Role, query: str, limit: int) -> list[dict[str, Any]]:
    return conn.execute(
        f"""
        SELECT p.id, p.name, coalesce(nullif(p.display_name, ''), p.name) AS label
        FROM ws_projects p LEFT JOIN ws_folders f ON f.id = p.folder_id
        WHERE (f.id IS NULL OR {policy.folder_visible_sql("f")})
          AND (lower(p.name) LIKE %(q)s OR lower(coalesce(p.display_name, '')) LIKE %(q)s)
        ORDER BY lower(coalesce(nullif(p.display_name, ''), p.name)), p.id
        LIMIT %(limit)s
        """,
        {"q": _like(query), "limit": limit, **policy.folder_visibility_params(role)},
    ).fetchall()


def _revisions(conn: Any, role: Role, query: str, limit: int, system: Optional[str]) -> list[dict[str, Any]]:
    return conn.execute(
        f"""
        SELECT id, name, number, label FROM (
            SELECT DISTINCT ON (s.id) s.id, s.name, r.number, r.label
            FROM ws_systems s
            LEFT JOIN ws_system_revisions r ON r.system_id = s.id
            LEFT JOIN ws_folders f ON f.id = s.folder_id
            WHERE s.deleted_at IS NULL AND {policy.folder_visible_sql("f")}
              AND lower(s.name) LIKE %(q)s
              AND (%(system)s::text IS NULL OR (s.id <> %(system)s AND NOT %(system)s = ANY(coalesce(r.contains, '{{}}'))))
            ORDER BY s.id, r.number DESC NULLS LAST
        ) latest
        ORDER BY lower(name), id
        LIMIT %(limit)s
        """,
        {"q": _like(query), "system": system, "limit": limit, **policy.folder_visibility_params(role)},
    ).fetchall()


def search(role: Role, query: str = "", *, system: Optional[str] = None, limit: int = 20, devices: bool = True,
           connect: Callable[[], ContextManager[Any]] = workspace_connection,
           read_tip: Callable[[str], Optional[str]] | None = None,
           search_devices: Callable[[str, int], list[dict[str, Any]]] | None = None) -> list[dict[str, Any]]:
    """Every kind's matches for ``query``: boards, then devices, then packages, each sorted by name."""

    if read_tip is None:
        from app.systems.engine import board_tip as read_tip
    if search_devices is None:
        from app.services.component_catalog_service import catalog_service

        def search_devices(q: str, n: int) -> list[dict[str, Any]]:
            return catalog_service.part_relations.search_devices(q, limit=n, waiting=True)

    with connect() as conn:
        projects = _projects(conn, role, query, limit)
        revisions = sorted(_revisions(conn, role, query, limit, system), key=lambda r: (r["name"].lower(), r["id"]))
    items: list[dict[str, Any]] = []
    for row in projects:
        commit = read_tip(row["id"])
        items.append({"kind": "board", "name": row["label"], "detail": commit[:12] if commit else None,
                      "source": {"projectId": row["id"], "commit": commit} if commit else None})
    for device in search_devices(query, limit) if devices else []:
        released = bool(device["revisionId"])  # one that is not is listed, not placeable
        items.append({"kind": "device", "name": device["name"] or device["mpn"],
                      "detail": " · ".join(x for x in (device.get("manufacturer"), device.get("mpn")) if x) or None if released else "not released",
                      "source": {"componentId": device["componentId"], "revisionId": device["revisionId"]} if released else None})
    for row in revisions:
        if row["number"] is None:  # never exported: listed, not placeable (source null)
            items.append({"kind": "package", "name": row["name"], "detail": "no revision", "source": None})
            continue
        label = f"Rev {row['number']}" + (f" · {row['label']}" if row["label"] else "")
        items.append({"kind": "package", "name": row["name"], "detail": label,
                      "source": {"systemId": row["id"], "revision": int(row["number"])}})
    return items


__all__ = ["search"]
