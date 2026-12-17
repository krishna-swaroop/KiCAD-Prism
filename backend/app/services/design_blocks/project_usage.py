"""Which design blocks a project commit placed (issue #1374).

KiCad writes ``(group "<name>" (lib_id "<nickname>:<block>") (members …))`` in
the schematic and the board when it places a design block as a group. The
native parser lists those groups in the bundle member
``projections/design-block-groups.json``; the catalog usage scan passes them
here, in its own transaction. The desktop agent registers each Prism library as
``Prism_<library>``, so a ``lib_id`` with that nickname names one block.
A group from another library is kept with an empty ``block_id``.

KiCad does not record which block revision it placed, so a placement names the
block only.
"""

from __future__ import annotations

from typing import Any, Iterable, Mapping

from app.services.design_blocks.nicknames import library_item_for


def record_block_groups(conn: Any, project_id: str, commit: str, groups: Iterable[Mapping[str, Any]]) -> int:
    """Replace the commit's placements with ``groups``; return how many name a known block."""
    rows = [
        (
            str(group.get("document") or ""),
            str(group.get("documentPath") or ""),
            str(group.get("uuid") or ""),
            str(group.get("libId") or ""),
        )
        for group in groups
    ]
    keys = {item for *_place, lib_id in rows if (item := library_item_for(lib_id))}
    blocks: dict[tuple[str, str], str] = {}
    if keys:
        found = conn.execute(
            """
            SELECT id, library, name FROM design_blocks
            WHERE (library, name) IN (SELECT * FROM unnest(%s::text[], %s::text[]))
            """,
            ([library for library, _name in keys], [name for _library, name in keys]),
        ).fetchall()
        blocks = {(str(row["library"]), str(row["name"])): str(row["id"]) for row in found}
    conn.execute(
        "DELETE FROM project_design_block_placements WHERE project_id = %s AND source_revision = %s",
        (project_id, commit),
    )
    known = 0
    for document, document_path, group_uuid, lib_id in rows:
        block_id = blocks.get(library_item_for(lib_id) or ("", ""), "")
        known += bool(block_id)
        conn.execute(
            """
            INSERT INTO project_design_block_placements
                (project_id, source_revision, document, document_path, group_uuid, lib_id, block_id)
            VALUES (%s, %s, %s, %s, %s, %s, %s)
            ON CONFLICT DO NOTHING
            """,
            (project_id, commit, document, document_path, group_uuid, lib_id, block_id),
        )
    return known


def block_usage(conn: Any, block_id: str) -> list[dict[str, Any]]:
    """Projects whose newest scanned commit places ``block_id``, with where it is placed."""
    rows = conn.execute(
        """
        WITH newest AS (
            SELECT DISTINCT ON (project_id) project_id, source_revision, scanned_at
            FROM project_catalog_scans
            ORDER BY project_id, scanned_at DESC
        )
        SELECT placement.project_id, placement.source_revision, newest.scanned_at,
               array_agg(DISTINCT placement.document ORDER BY placement.document) AS documents,
               COUNT(*) AS groups
        FROM project_design_block_placements placement
        JOIN newest ON newest.project_id = placement.project_id
                   AND newest.source_revision = placement.source_revision
        WHERE placement.block_id = %s
        GROUP BY placement.project_id, placement.source_revision, newest.scanned_at
        ORDER BY placement.project_id
        """,
        (block_id,),
    ).fetchall()
    return [
        {
            "project_id": row["project_id"],
            "commit": row["source_revision"],
            "scanned_at": row["scanned_at"],
            "documents": list(row["documents"]),
            "groups": int(row["groups"]),
        }
        for row in rows
    ]


__all__ = ["block_usage", "record_block_groups"]
