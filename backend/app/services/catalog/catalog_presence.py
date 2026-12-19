"""What the catalog holds for a component: its revisions and which asset types they carry (issue #157).

A project part is matched to a catalog component elsewhere (the placement
stamp, the remote symbol name, then the manufacturer part number; see
``project_placements.py``). This module answers the next question for a
matched component: which of symbol, footprint and 3D model its released
revision has, and whether a newer draft exists. It reports presence only.
Contents are never compared: a designer may rearrange a symbol's pins and a
footprint may differ by pad size, so a file comparison would mislead.

Every function takes ``conn`` and only reads.
"""

from __future__ import annotations

from collections import defaultdict
from typing import Any, Iterable, Mapping, Sequence

from app.services.catalog.component_identity import match_part_identities

#: The asset types a presence report names, in display order.
PRESENCE_ASSET_TYPES = ("symbol", "footprint", "3dmodel")

_SETTLED_STATUSES = frozenset({"released", "archived"})


def asset_types_by_revision(conn: Any, revision_ids: Iterable[str]) -> dict[str, set[str]]:
    """``revision id -> {asset type}`` for every revision named."""
    ids = sorted({str(revision_id) for revision_id in revision_ids if revision_id})
    if not ids:
        return {}
    rows = conn.execute(
        "SELECT DISTINCT revision_id, asset_type FROM revision_assets WHERE revision_id = ANY(%s::text[])",
        (ids,),
    ).fetchall()
    types: dict[str, set[str]] = defaultdict(set)
    for row in rows:
        types[str(row["revision_id"])].add(str(row["asset_type"]))
    return dict(types)


def _presence(types: set[str]) -> dict[str, bool]:
    return {asset_type: asset_type in types for asset_type in PRESENCE_ASSET_TYPES}


def component_summaries(conn: Any, component_ids: Iterable[str]) -> dict[str, dict[str, Any]]:
    """``component id -> summary`` for every known component named.

    The summary describes the released revision, which is what KiCad is
    served, and names a newer unreleased draft when there is one. A component
    that never released describes its draft instead (``assetsFrom: "draft"``).
    """
    ids = sorted({str(component_id) for component_id in component_ids if component_id})
    if not ids:
        return {}
    rows = conn.execute(
        """
        SELECT component.id, component.is_active, component.released_revision_id, component.current_revision_id,
               released.version AS released_version,
               head.version AS head_version, head.release_status AS head_status,
               shown.name, shown.manufacturer, shown.mpn
        FROM components component
        LEFT JOIN component_revisions released ON released.id = NULLIF(component.released_revision_id, '')
        LEFT JOIN component_revisions head ON head.id = component.current_revision_id
        LEFT JOIN component_revisions shown ON shown.id = COALESCE(
            NULLIF(component.released_revision_id, ''), component.current_revision_id
        )
        WHERE component.id = ANY(%s::text[])
        """,
        (ids,),
    ).fetchall()
    revision_ids = []
    for row in rows:
        revision_ids.extend([str(row["released_revision_id"] or ""), str(row["current_revision_id"] or "")])
    types = asset_types_by_revision(conn, revision_ids)
    summaries: dict[str, dict[str, Any]] = {}
    for row in rows:
        released_id = str(row["released_revision_id"] or "")
        head_id = str(row["current_revision_id"] or "")
        draft = bool(head_id and head_id != released_id and str(row["head_status"] or "") not in _SETTLED_STATUSES)
        summaries[str(row["id"])] = {
            "componentId": str(row["id"]),
            "name": str(row["name"] or ""),
            "manufacturer": str(row["manufacturer"] or ""),
            "mpn": str(row["mpn"] or ""),
            "active": bool(row["is_active"]),
            "releasedRevisionId": released_id,
            "releasedVersion": row["released_version"],
            "draftRevisionId": head_id if draft else "",
            "draftVersion": row["head_version"] if draft else None,
            "assetsFrom": "released" if released_id else "draft",
            "assets": _presence(types.get(released_id or head_id, set())),
        }
    return summaries


def proposal_catalog_matches(conn: Any, proposals: Sequence[Mapping[str, Any]]) -> list[dict[str, Any] | None]:
    """For each project-import proposal, in order: the component it would land on and the asset types it would add.

    ``None`` means accepting creates a new component. Otherwise ``adds`` lists
    the proposal's asset types the component's current revision lacks: the
    only ones acceptance links (``project_import_acceptance``). A session's
    proposals are matched in a fixed number of queries, however many there are.
    """
    requests = []
    for proposal in proposals:
        draft = dict(proposal.get("draft") or {})
        # A reviewer's saved edits win, as they will when the proposal is accepted.
        metadata = {**dict(proposal.get("metadata") or {}), **dict(draft.get("metadata_overrides") or {})}
        requests.append({"manufacturer": metadata.get("manufacturer"), "mpn": metadata.get("manufacturer_part_number")})
    holders = match_part_identities(conn, requests)
    summaries = component_summaries(conn, [holder["component_id"] for holder in holders if holder])
    have = asset_types_by_revision(conn, [holder["revision_id"] for holder in holders if holder])
    matches: list[dict[str, Any] | None] = []
    for proposal, holder in zip(proposals, holders):
        summary = summaries.get(holder["component_id"]) if holder else None
        if summary is None:
            matches.append(None)
            continue
        offered = {str(asset.get("asset_type") or "") for asset in proposal.get("assets") or []}
        offered.update(str(asset_type) for asset_type in dict(dict(proposal.get("draft") or {}).get("asset_links") or {}))
        present = have.get(holder["revision_id"], set())
        adds = [asset_type for asset_type in PRESENCE_ASSET_TYPES if asset_type in offered and asset_type not in present]
        matches.append({**summary, "adds": adds})
    return matches


__all__ = [
    "PRESENCE_ASSET_TYPES",
    "asset_types_by_revision",
    "component_summaries",
    "proposal_catalog_matches",
]
