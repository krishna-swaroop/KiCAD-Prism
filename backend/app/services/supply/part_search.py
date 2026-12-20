"""One search over library components and supply parts, with a part found once.

A library component and a supply part are often one physical part. The palette asks for "LM358" and should see one row, with a
library badge and a supply badge, not two. Identity is the one BOM lines use: the maker (through aliases) and the match key of the
part number. What stays separate on purpose: two components with the same number (two rows), an approved alternate (its own row,
named for the component it stands in for), and a supply part no component uses (a supply-only row).

A person sees what their role may: a reader of supply without the library gets supply rows, and the other way round.
"""

from __future__ import annotations

from typing import Any, Callable, Iterable, Mapping, Sequence

from app.services.supply import catalog_read, component_parts, parts, parts_view
from app.services.supply.identity import alias_key, match_key
from app.services.supply.makers import same_maker

RELEASED = ("released", "done")
MIN_QUERY = 2
MAX_LIMIT = 20


def _like(text: str) -> str:
    return "%" + text.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_") + "%"


def _rank(query: str, *numbers: str) -> int:
    """0 for an exact part number, 1 for one that starts with the query, 2 for the rest."""

    key = match_key(query)
    keys = [match_key(number) for number in numbers if number]
    if key and key in keys:
        return 0
    if key and any(found.startswith(key) for found in keys):
        return 1
    return 2


def supply_hits(conn, query: str, limit: int) -> list[dict[str, Any]]:
    """Supply parts whose number, other number, distributor SKU or maker contains the query, best match first."""

    text, key = query.strip(), match_key(query)
    if len(text) < MIN_QUERY:
        return []
    # One index-friendly branch per place a part can match (an OR across joined tables and EXISTS cannot use a trigram index),
    # merged by part id: the same rows as OR-ing the conditions, each branch served by its own ``gin_trgm_ops`` index.
    rows = conn.execute(
        """
        SELECT p.id, p.mpn, p.match_key, m.name AS manufacturer
        FROM supply_parts p JOIN supply_manufacturers m ON m.id = p.manufacturer_id
        WHERE p.id IN (
            SELECT id FROM supply_parts WHERE mpn ILIKE %(like)s
            UNION SELECT id FROM supply_parts WHERE %(key)s <> '' AND match_key LIKE %(keylike)s
            UNION SELECT part.id FROM supply_manufacturers maker JOIN supply_parts part ON part.manufacturer_id = maker.id WHERE maker.name ILIKE %(like)s
            UNION SELECT part_id FROM supply_part_numbers WHERE mpn ILIKE %(like)s
            UNION SELECT part_id FROM supply_part_numbers WHERE %(key)s <> '' AND match_key LIKE %(keylike)s
            UNION SELECT part_id FROM supply_listings WHERE match_state <> 'rejected' AND sku ILIKE %(like)s
        )
        ORDER BY (p.match_key = %(key)s) DESC, (p.match_key LIKE %(prefix)s) DESC, lower(p.mpn)
        LIMIT %(limit)s
        """,
        {"like": _like(text), "key": key, "keylike": "%" + key + "%", "prefix": key + "%", "limit": limit * 3},
    ).fetchall()
    hits = [{"part_id": row["id"], "mpn": row["mpn"], "manufacturer": row["manufacturer"], "rank": _rank(text, row["mpn"])} for row in rows]
    return sorted(hits, key=lambda hit: hit["rank"])[:limit]


def _library_rank(query: str, component: Mapping[str, Any]) -> int:
    return _rank(query, str(component.get("mpn") or ""), str(component.get("name") or ""))


def _stage(component: Mapping[str, Any]) -> str:
    return str(component.get("workflow_stage") or component.get("stage") or "")


def merge(
    query: str,
    library: Sequence[Mapping[str, Any]],
    supply: Sequence[Mapping[str, Any]],
    supply_of: Callable[[str, str], str | None],
    component_of: Callable[[str, str], str | None],
    info: Mapping[str, Mapping[str, Any]],
) -> list[dict[str, Any]]:
    """Rows for the palette.

    ``supply_of(maker, mpn)`` is the supply part id of a library component, ``component_of(maker, mpn)`` the library component
    id of a supply part (both None when there is none) and ``info`` the status and stock of each supply part.
    """

    rows: dict[str, dict[str, Any]] = {}
    by_part: dict[str, str] = {}
    # The supply part goes to the best component of those that share it: an exact number, then a released one.
    for component in sorted(library, key=lambda found: (_library_rank(query, found), 0 if _stage(found) in RELEASED else 1)):
        part_id = supply_of(str(component.get("manufacturer") or ""), str(component.get("mpn") or ""))
        row = {
            "key": f"component:{component['id']}",
            "label": str(component.get("mpn") or component.get("name") or component.get("value") or "Untitled component"),
            "manufacturer": str(component.get("manufacturer") or ""),
            "library": {"component_id": str(component["id"]), "name": str(component.get("name") or ""), "stage": _stage(component)},
            "supply": None, "rank": _library_rank(query, component),
        }
        rows[row["key"]] = row
        if part_id and part_id not in by_part:
            by_part[part_id] = row["key"]
            row["supply"] = dict(info.get(part_id) or {"part_id": part_id})
    for hit in supply:
        part_id = hit["part_id"]
        if part_id in by_part:
            row = rows[by_part[part_id]]
            row["rank"] = min(row["rank"], hit["rank"])
            continue
        component_id = component_of(hit["manufacturer"], hit["mpn"])
        if component_id and f"component:{component_id}" in rows:
            row = rows[f"component:{component_id}"]
            row["supply"] = dict(info.get(part_id) or {"part_id": part_id})
            by_part[part_id] = row["key"]
            row["rank"] = min(row["rank"], hit["rank"])
            continue
        rows[f"part:{part_id}"] = {
            "key": f"part:{part_id}", "label": hit["mpn"], "manufacturer": hit["manufacturer"], "library": None,
            "supply": dict(info.get(part_id) or {"part_id": part_id}), "rank": hit["rank"],
        }
    return sorted(rows.values(), key=_order)


def _order(row: Mapping[str, Any]) -> tuple[int, int, int, str]:
    """An exact number, then a prefix; then released before draft, then tracked before not; then by name."""

    released = 0 if row["library"] and row["library"]["stage"] in RELEASED else 1
    tracked = 0 if row["supply"] and row["supply"].get("tracked") else 1
    return row["rank"], released, tracked, row["label"].lower()


def _supply_info(conn, part_ids: Iterable[str]) -> dict[str, dict[str, Any]]:
    found = {}
    for item in parts_view.summaries_for(conn, list(part_ids)):
        found[item["id"]] = {
            "part_id": item["id"], "status": item["status"], "stock": item["stock"], "lifecycle": item["lifecycle"],
            "tracked": item["tracking"] is not None or item["watch"] is not None,
        }
    return found


def _with_claimed(
    components: list[dict[str, Any]],
    hits: Sequence[Mapping[str, Any]],
    *,
    conn=None,
) -> list[dict[str, Any]]:
    """The components, plus the component of any supply hit the first search did not return (batched)."""

    found = list(components)
    known = catalog_read.component_ids_by_part(iter(found))
    missing_hits = [
        hit for hit in hits
        if known.get((alias_key(hit["manufacturer"]), match_key(hit["mpn"]))) is None
    ]
    if not missing_hits:
        return found

    existing_ids = {str(component["id"]) for component in found}
    still_missing: list[Mapping[str, Any]] = []

    # Fast path: single batched join over component_parts when catalog tables live in the same DB.
    if conn is not None and component_parts.library_present(conn):
        holders = component_parts.components_holding(conn, [hit["part_id"] for hit in missing_hits])
        for hit in missing_hits:
            wanted = (alias_key(hit["manufacturer"]), match_key(hit["mpn"]))
            matched = None
            for candidate in holders.get(hit["part_id"], []):
                if catalog_read.component_ids_by_part(iter([candidate])).get(wanted) is not None:
                    matched = candidate
                    break
            if matched is not None:
                cid = str(matched["id"])
                if cid not in existing_ids:
                    found.append(matched)
                    existing_ids.add(cid)
                known.add(str(matched.get("manufacturer") or ""), match_key(str(matched.get("mpn") or "")), cid)
            else:
                still_missing.append(hit)
    else:
        still_missing = list(missing_hits)

    # Fallback: single batched identity lookup through the catalog service (covers schemas
    # without synced component_parts rows or calls without a connection).
    if still_missing:
        from app.services.component_catalog_service import catalog_service

        exact_matches = catalog_service.match_component_identities(
            [{"manufacturer": hit["manufacturer"], "mpn": hit["mpn"]} for hit in still_missing]
        )
        unresolved: list[Mapping[str, Any]] = []
        for hit, holder in zip(still_missing, exact_matches):
            if holder is not None and holder.get("is_active"):
                cid = str(holder["component_id"])
                candidate = {
                    "id": cid,
                    "name": str(holder.get("name") or holder.get("manufacturer_part_number") or ""),
                    "manufacturer": str(holder.get("manufacturer") or ""),
                    "mpn": str(holder.get("manufacturer_part_number") or ""),
                    "workflow_stage": str(holder.get("workflow_stage") or holder.get("release_status") or ""),
                }
                if cid not in existing_ids:
                    found.append(candidate)
                    existing_ids.add(cid)
                known.add(candidate["manufacturer"], match_key(candidate["mpn"]), cid)
            else:
                unresolved.append(hit)

        if unresolved:
            compact_keys = sorted({match_key(hit["mpn"]) for hit in unresolved if match_key(hit["mpn"])})
            if compact_keys:
                by_number = catalog_service.components_by_compact_number(compact_keys)
                by_id = {str(item["id"]): item for item in by_number}
                compact_index = catalog_read.component_ids_by_part(iter(by_number))
                for hit in unresolved:
                    wanted = (alias_key(hit["manufacturer"]), match_key(hit["mpn"]))
                    cid = compact_index.get(wanted)
                    if cid is not None and str(cid) not in existing_ids:
                        item = by_id[str(cid)]
                        found.append({
                            "id": str(item["id"]),
                            "name": str(item.get("name") or item.get("mpn") or ""),
                            "manufacturer": str(item.get("manufacturer") or ""),
                            "mpn": str(item.get("mpn") or ""),
                            "workflow_stage": str(item.get("workflow_stage") or item.get("release_status") or ""),
                        })
                        existing_ids.add(str(cid))
                        known.add(str(item.get("manufacturer") or ""), match_key(str(item.get("mpn") or "")), str(cid))
    return found


def _batch_supply_of(conn, pairs: Iterable[tuple[str, str]]) -> dict[tuple[str, str], str | None]:
    """Resolve many ``(manufacturer, mpn)`` pairs to supply part ids in one batched lookup.

    Matches ``parts.find_part`` semantics (exact manufacturer, confirmed alias, part spelling,
    or ``same_maker``) without per-component queries.
    """

    unique_pairs = list(dict.fromkeys((maker, mpn) for maker, mpn in pairs if maker and mpn))
    if not unique_pairs:
        return {}
    keys = sorted({match_key(mpn) for _, mpn in unique_pairs if match_key(mpn)})
    if not keys:
        return {pair: None for pair in unique_pairs}
    rows = conn.execute(
        "SELECT p.id, p.manufacturer_id, p.match_key, m.name "
        "FROM supply_parts p JOIN supply_manufacturers m ON m.id = p.manufacturer_id "
        "WHERE p.match_key = ANY(%s)",
        (keys,),
    ).fetchall()
    if not rows:
        return {pair: None for pair in unique_pairs}
    by_key: dict[str, list[dict[str, Any]]] = {}
    candidate_ids: list[str] = []
    for row in rows:
        by_key.setdefault(row["match_key"], []).append(dict(row))
        candidate_ids.append(row["id"])
    known = parts._known_keys(conn)  # noqa: SLF001
    spellings: dict[str, set[str]] = {}
    for row in conn.execute(
        "SELECT part_id, alias_key FROM supply_part_spellings WHERE part_id = ANY(%s)", (candidate_ids,)
    ).fetchall():
        spellings.setdefault(row["part_id"], set()).add(row["alias_key"])

    resolved: dict[tuple[str, str], str | None] = {}
    for maker, mpn in unique_pairs:
        key, name_key = match_key(mpn), alias_key(maker)
        candidates = by_key.get(key, [])
        if not candidates:
            resolved[(maker, mpn)] = None
            continue
        if not name_key:
            resolved[(maker, mpn)] = candidates[0]["id"] if len(candidates) == 1 else None
            continue
        matched_id: str | None = None
        for row in candidates:
            if (
                known.get(name_key) == row["manufacturer_id"]
                or name_key in spellings.get(row["id"], ())
                or same_maker(maker, row["name"], known.get)
            ):
                matched_id = row["id"]
                break
        resolved[(maker, mpn)] = matched_id
    return resolved


def search(conn, query: str, limit: int = 8, *, library: bool = True, supply: bool = True) -> list[dict[str, Any]]:
    """Library components and supply parts for a query, one row each part."""

    text = query.strip()
    limit = max(1, min(limit, MAX_LIMIT))
    if len(text) < MIN_QUERY or not (library or supply):
        return []
    components = catalog_read.search(text, limit) if library else []
    hits = supply_hits(conn, text, limit) if supply else []
    components = _with_claimed(components, hits, conn=conn) if library else []
    known = catalog_read.component_ids_by_part(iter(components))

    def component_of(maker: str, mpn: str) -> str | None:
        found = known.get((alias_key(maker), match_key(mpn)))
        return str(found) if found else None

    supply_cache = (
        _batch_supply_of(
            conn,
            ((str(c.get("manufacturer") or ""), str(c.get("mpn") or "")) for c in components),
        )
        if supply
        else {}
    )

    def supply_of(maker: str, mpn: str) -> str | None:
        return supply_cache.get((maker, mpn)) if supply and maker and mpn else None

    part_ids = {supply_of(str(c.get("manufacturer") or ""), str(c.get("mpn") or "")) for c in components} | {h["part_id"] for h in hits}
    part_ids.discard(None)
    info = _supply_info(conn, sorted(part_ids)) if supply else {}
    return merge(text, components, hits, supply_of, component_of, info)[:limit]
