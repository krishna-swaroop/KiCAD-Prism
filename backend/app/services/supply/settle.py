"""Settling who makes a part, from what distributors say about its number. Functions on a connection; none commit.

A part made from a line nobody has checked is provisional: its maker is the name as written (or "Not known yet"). Each
search or read of it brings listings of its number, each with the maker the distributor names. Spellings are grouped into
makers (``makers.same_maker``) and counted by how many distributors list each:

* a maker that is the written name, or who sells its parts today (``makers.SUCCESSORS``), settles it, and the part keeps the
  written name;
* without a written name, one maker settles it, and so does one of several that at least two distributors list and more than
  any other (the original against clones, as for FDN308P);
* otherwise a person chooses (``needs_choice``). A written name is never overruled by makers it has nothing to do with: a bare
  number ("12345") is a transformer at one and a screwdriver at another.

A part whose maker is known never asks, except when no distributor lists its number under that maker while some list it
under another (a rename, an acquisition): then the question is whether they are the same maker.
"""

from __future__ import annotations

from collections import Counter
from typing import Any

from app.services.supply import claims, parts
from app.services.supply.audit import actor_text, write_audit
from app.services.supply.identity import alias_key, match_key
from app.services.supply.makers import might_be_same, same_maker, sold_as, successor

SYSTEM = "system"
LEARNED = "learned"
MIN_SUPPORT = 2
# What people write in the maker field when they do not know it, as ``alias_key``s.
_NO_MAKER = frozenset(alias_key(text) for text in ("N/A", "NA", "None", "Unknown", "TBD", "Not applicable"))


def _written(name: str) -> bool:
    """Whether a part's maker field names a maker."""

    return bool(alias_key(name)) and name != parts.UNKNOWN_NAME and alias_key(name) not in _NO_MAKER


def _evidence(conn, part_id: str, key: str) -> list[dict[str, Any]]:
    return _evidence_of(conn, {part_id: key}).get(part_id, [])


def _evidence_of(conn, keys: dict[str, str]) -> dict[str, list[dict[str, Any]]]:
    """``_evidence`` of many parts (id to own number key) in two queries: each part's listings that carry one of its numbers."""

    if not keys:
        return {}
    ids = list(keys)
    numbers: dict[str, set[str]] = {part_id: {key} for part_id, key in keys.items()}
    for row in conn.execute("SELECT part_id, match_key FROM supply_part_numbers WHERE part_id = ANY(%s)", (ids,)).fetchall():
        numbers[row["part_id"]].add(row["match_key"])
    found: dict[str, list[dict[str, Any]]] = {}
    for row in conn.execute(
        """
        SELECT l.part_id, l.id, l.connector_id, c.display_name AS connector, l.raw_mpn, l.raw_manufacturer, l.match_state
        FROM supply_listings l JOIN supply_connectors c ON c.id = l.connector_id
        WHERE l.part_id = ANY(%s) AND l.match_state <> 'rejected' ORDER BY l.part_id, l.first_seen_at, l.id
        """,
        (ids,),
    ).fetchall():
        if match_key(row["raw_mpn"] or "") in numbers[row["part_id"]]:
            found.setdefault(row["part_id"], []).append({key: value for key, value in row.items() if key != "part_id"})
    return found


def _clusters(rows: list[dict[str, Any]], canon) -> list[dict[str, Any]]:
    """The makers the listings name: spellings that are the same maker are one."""

    found: list[dict[str, Any]] = []
    for row in rows:
        spelling = (row["raw_manufacturer"] or "").strip()
        if not alias_key(spelling):
            continue
        cluster = next((item for item in found if any(same_maker(spelling, other, canon) for other in item["spellings"])), None)
        if cluster is None:
            cluster = {"spellings": Counter(), "connectors": {}, "listings": []}
            found.append(cluster)
        cluster["spellings"][spelling] += 1
        cluster["connectors"][row["connector_id"]] = row["connector"]
        cluster["listings"].append(row)
    return found


def _leader(clusters: list[dict[str, Any]], written: str, canon) -> dict[str, Any] | None:
    if _written(written):
        for matches in (lambda spelling: same_maker(spelling, written, canon), lambda spelling: successor(spelling, written)):
            ours = next((item for item in clusters if any(matches(spelling) for spelling in item["spellings"])), None)
            if ours is not None:
                return ours
        return None
    if len(clusters) == 1:
        return clusters[0]
    return _ahead(clusters)


def _ahead(clusters: list[dict[str, Any]]) -> dict[str, Any] | None:
    """The maker that at least two distributors list, and more than list any other."""

    ranked = sorted(clusters, key=lambda item: len(item["connectors"]), reverse=True)
    if ranked and len(ranked[0]["connectors"]) >= MIN_SUPPORT and (len(ranked) == 1 or len(ranked[0]["connectors"]) > len(ranked[1]["connectors"])):
        return ranked[0]
    return None


def _settled_by(conn, part: parts.PartRecord, clusters: list[dict[str, Any]], canon) -> dict[str, Any] | None:
    """The maker the listings settle the part on by themselves, or None: a person chooses. Of a successor's listings only those
    free to count (``claims``) do."""

    leader = _leader(clusters, part.manufacturer_name, canon)
    if leader is None or not _written(part.manufacturer_name):
        return leader
    own = [
        row for row in leader["listings"]
        if same_maker(row["raw_manufacturer"], part.manufacturer_name, canon) or claims.may_count(conn, part, row["raw_mpn"] or "", row["raw_manufacturer"])
    ]
    return {**leader, "listings": own} if own else None


def _held(conn, part: parts.PartRecord, leader: dict[str, Any]) -> bool:
    """Whether the maker ``leader`` already has another part of this number, so the part cannot become it."""

    target = parts.similar_manufacturer(conn, leader["spellings"].most_common(1)[0][0])
    return target is not None and target != part.manufacturer_id and conn.execute(
        "SELECT 1 FROM supply_parts WHERE manufacturer_id = %s AND match_key = %s AND id <> %s", (target, part.match_key, part.id)
    ).fetchone() is not None


def _apply(conn, part: parts.PartRecord, clusters: list[dict[str, Any]], leader: dict[str, Any], actor: str) -> str:
    """Make ``leader`` this part's maker: its listings count, the others are another maker's."""

    canon = parts._known_keys(conn).get  # noqa: SLF001
    own = any(sold_as(spelling, part.manufacturer_name, canon) for spelling in leader["spellings"]) and _written(part.manufacturer_name)
    target = part.manufacturer_id
    if not own:
        if _held(conn, part, leader):
            return "conflict"
        maker = leader["spellings"].most_common(1)[0][0]
        target = parts.similar_manufacturer(conn, maker) or parts.ensure_manufacturer(conn, maker, actor)
        if target != part.manufacturer_id:
            conn.execute("UPDATE supply_parts SET manufacturer_id = %s WHERE id = %s", (target, part.id))
            if _written(part.manufacturer_name):
                parts.record_spelling(conn, part.id, part.manufacturer_name, LEARNED)
            conn.execute("DELETE FROM supply_manufacturers WHERE id = %s AND provisional AND NOT EXISTS (SELECT 1 FROM supply_parts WHERE manufacturer_id = %s)", (part.manufacturer_id, part.manufacturer_id))
    conn.execute("UPDATE supply_manufacturers SET provisional = FALSE WHERE id = %s", (target,))
    conn.execute("UPDATE supply_parts SET ask_maker = FALSE WHERE id = %s", (part.id,))
    counted = {row["id"] for row in leader["listings"]}
    for cluster in clusters:
        for row in cluster["listings"]:
            if row["match_state"] == "manual":
                continue
            if row["id"] in counted:
                conn.execute(
                    "UPDATE supply_listings SET match_state = 'exact', match_reason = %s, matched_by = %s WHERE id = %s AND match_state NOT IN ('manual', 'rejected')",
                    ("same maker as the part", actor, row["id"]),
                )
            else:
                conn.execute(
                    "UPDATE supply_listings SET match_state = 'near', match_reason = %s, matched_by = %s WHERE id = %s AND match_state NOT IN ('manual', 'rejected')",
                    ("same part number, different maker", actor, row["id"]),
                )
    # The name Prism keeps, not the one listed: a joint name holds both makers.
    maker = conn.execute("SELECT name FROM supply_manufacturers WHERE id = %s", (target,)).fetchone()["name"]
    for spelling in leader["spellings"]:
        # Who sells the maker's parts today is not a spelling of the maker, nor the other way round.
        if same_maker(spelling, maker) or not (successor(spelling, maker) or successor(maker, spelling)):
            parts.record_spelling(conn, part.id, spelling, LEARNED if actor == SYSTEM else "person")
    write_audit(conn, actor, "part.settle", part.id, {"manufacturer_id": target, "by": "distributors" if actor == SYSTEM else "person"}, subject_kind="part")
    return "settled"


def settle_part(conn, part_id: str, actor: str = SYSTEM) -> str:
    """Settle a provisional part from its listings. Returns settled, confirmed, choice, conflict or unchanged."""

    part = parts.get_part(conn, part_id)
    if not part.provisional:
        return "unchanged"
    if conn.execute("SELECT ask_maker FROM supply_parts WHERE id = %s", (part_id,)).fetchone()["ask_maker"]:
        return "choice"  # a person took it back: they are asked
    canon = parts._known_keys(conn).get  # noqa: SLF001
    clusters = _clusters(_evidence(conn, part_id, part.match_key), canon)
    if not clusters:
        searched = conn.execute("SELECT 1 FROM supply_discovery_runs WHERE part_id = %s LIMIT 1", (part_id,)).fetchone()
        if searched and _written(part.manufacturer_name):
            conn.execute("UPDATE supply_manufacturers SET provisional = FALSE WHERE id = %s", (part.manufacturer_id,))
            return "confirmed"
        return "unchanged"
    leader = _settled_by(conn, part, clusters, canon)
    if leader is None:
        return "choice"
    return _apply(conn, part, clusters, leader, actor_text(actor))


LEAVE = "part.choice_leave"


def _left(conn, part_ids: list[str]) -> dict[str, set[str]]:
    """The makers and numbers a person was asked about for each part and left off it, as option keys: they are not asked about again."""

    found: dict[str, set[str]] = {}
    for row in conn.execute(
        "SELECT subject_id, detail FROM supply_audit_events WHERE subject_kind = 'part' AND action = %s AND subject_id = ANY(%s)", (LEAVE, part_ids)
    ).fetchall():
        found.setdefault(row["subject_id"], set()).update((row["detail"] or {}).get("keys") or [])
    return found


def _not_left(clusters: list[dict[str, Any]], left: set[str]) -> list[dict[str, Any]]:
    return [item for item in clusters if not any(alias_key(spelling) in left for spelling in item["spellings"])] if left else clusters


def leave(conn, part_id: str, actor: str) -> int:
    """A person says none of the makers or numbers the part is asked about are it. The part keeps its maker and the listings stay
    with it as another maker's or number's, not counted. Only a maker or number not seen yet asks again. Returns how many were left."""

    actor = actor_text(actor)
    asked = needs_choice(conn, {part_id})
    if not asked:
        return 0
    keys = sorted({key for item in asked for option in item["options"] for key in (
        [option["key"]] if item["kind"] == "number" else [alias_key(spelling) for spelling in option["spellings"]])})
    part = parts.get_part(conn, part_id)
    if part.provisional and _written(part.manufacturer_name):
        conn.execute("UPDATE supply_manufacturers SET provisional = FALSE WHERE id = %s", (part.manufacturer_id,))
    write_audit(conn, actor, LEAVE, part_id, {"keys": keys}, subject_kind="part")
    return len(keys)


def decide_many(conn, decisions: list[dict[str, Any]], actor: str) -> tuple[int, list[dict[str, str]]]:
    """Several answers at once: ``{part_id, action, keys}`` with action ``maker`` (one key), ``numbers`` or ``leave``. Each stands
    alone: one that cannot be made is reported, with why, and the others are kept."""

    done, failed = 0, []
    for item in decisions:
        part_id, keys = item["part_id"], list(item.get("keys") or [])
        try:
            with conn.transaction():
                if item["action"] == "leave":
                    made = leave(conn, part_id, actor) > 0
                elif item["action"] == "numbers":
                    made = use_numbers(conn, part_id, keys, actor) > 0
                elif len(keys) != 1:
                    raise ValueError("Name one maker.")
                elif choose(conn, part_id, keys[0], actor) == "conflict":
                    raise ValueError("The library has another part with this number and maker.")
                else:
                    made = True
                if not made:
                    raise ValueError("Nothing is asked about this part any more.")
            done += 1
        except (ValueError, LookupError) as exc:
            failed.append({"part_id": part_id, "reason": str(exc) or "Not found."})
    return done, failed


def _worth_asking(clusters: list[dict[str, Any]], maker: str) -> bool:
    """Whether a maker other than the part's is plausibly the same one: its name shares a distinctive word with the part's, or two
    distributors list the number under it and more than under any other. Several unrelated makers with no clear first are second
    sources of a common number (BAV99), not a rename."""

    if any(might_be_same(spelling, maker) for cluster in clusters for spelling in cluster["spellings"]):
        return True
    return _ahead(clusters) is not None


def _option(cluster: dict[str, Any]) -> dict[str, Any]:
    spelling = cluster["spellings"].most_common(1)[0][0]
    return {
        "key": alias_key(spelling),
        "spelling": spelling,
        "spellings": sorted(cluster["spellings"]),
        "connectors": sorted(cluster["connectors"].values()),
        "listings": len(cluster["listings"]),
    }


def needs_choice(conn, part_ids: set[str] | None = None) -> list[dict[str, Any]]:
    """Parts whose maker the distributors' answers do not settle, with what each distributor says.

    With ``part_ids``, only those parts (the ones a project's BOM uses).
    """

    canon = parts._known_keys(conn).get  # noqa: SLF001
    found: list[dict[str, Any]] = []
    only = "AND p.id = ANY(%s)" if part_ids is not None else ""
    rows = conn.execute(
        f"""
        SELECT p.id, p.mpn, p.match_key, p.ask_maker, p.manufacturer_id, m.name AS maker, m.provisional FROM supply_parts p JOIN supply_manufacturers m ON m.id = p.manufacturer_id
        WHERE (m.provisional OR NOT EXISTS (SELECT 1 FROM supply_listings l WHERE l.part_id = p.id AND supply_counted(l.match_state))) {only}
        ORDER BY lower(p.mpn)
        """,
        (list(part_ids),) if part_ids is not None else (),
    ).fetchall()
    evidence = _evidence_of(conn, {part["id"]: part["match_key"] for part in rows})
    left = _left(conn, [part["id"] for part in rows])
    for part in rows:
        clusters = _not_left(_clusters(evidence.get(part["id"], []), canon), left.get(part["id"], set()))
        if not clusters:
            continue
        if part["provisional"]:
            record = parts.PartRecord(part["id"], part["manufacturer_id"], part["maker"], part["mpn"], part["match_key"], True)
            leader = None if part["ask_maker"] else _settled_by(conn, record, clusters, canon)
            if leader is None or (not _written(part["maker"]) and _held(conn, record, leader)):
                found.append({"part_id": part["id"], "mpn": part["mpn"], "manufacturer": part["maker"], "kind": "maker", "options": [_option(c) for c in clusters]})
        elif _worth_asking(clusters, part["maker"]):
            found.append({"part_id": part["id"], "mpn": part["mpn"], "manufacturer": part["maker"], "kind": "unlisted", "options": [_option(c) for c in clusters]})
    return found + _number_questions(conn, canon, part_ids)


def _number_questions(conn, canon, part_ids: set[str] | None = None) -> list[dict[str, Any]]:
    """Parts no distributor lists by their own number, while the same maker lists numbers that begin with it (a family number)."""

    questions = []
    only = "AND p.id = ANY(%s)" if part_ids is not None else ""
    rows = conn.execute(
        f"""
        SELECT p.id, p.mpn, p.match_key, m.name AS maker FROM supply_parts p JOIN supply_manufacturers m ON m.id = p.manufacturer_id
        WHERE NOT m.provisional AND NOT EXISTS (SELECT 1 FROM supply_listings l WHERE l.part_id = p.id AND supply_counted(l.match_state))
          AND EXISTS (SELECT 1 FROM supply_listings l WHERE l.part_id = p.id AND l.match_state = 'near') {only}
        ORDER BY lower(p.mpn)
        """,
        (list(part_ids),) if part_ids is not None else (),
    ).fetchall()
    left = _left(conn, [part["id"] for part in rows])
    near: dict[str, list[dict[str, Any]]] = {}
    for listing in conn.execute(
        "SELECT l.part_id, l.raw_mpn, l.raw_manufacturer, c.display_name AS connector FROM supply_listings l JOIN supply_connectors c ON c.id = l.connector_id "
        "WHERE l.part_id = ANY(%s) AND l.match_state = 'near' ORDER BY l.part_id, l.first_seen_at, l.id", ([part["id"] for part in rows],)
    ).fetchall():
        near.setdefault(listing["part_id"], []).append(listing)
    for part in rows:
        seen: dict[str, dict[str, Any]] = {}
        for listing in near.get(part["id"], []):
            key = match_key(listing["raw_mpn"] or "")
            if key and key not in left.get(part["id"], ()) and key != part["match_key"] and key.startswith(part["match_key"]) and sold_as(listing["raw_manufacturer"] or "", part["maker"], canon):
                item = seen.setdefault(key, {"key": key, "spelling": listing["raw_mpn"], "spellings": [listing["raw_mpn"]], "connectors": set(), "listings": 0})
                item["connectors"].add(listing["connector"])
                item["listings"] += 1
        if seen:
            options = [{**item, "connectors": sorted(item["connectors"])} for item in seen.values()]
            questions.append({"part_id": part["id"], "mpn": part["mpn"], "manufacturer": part["maker"], "kind": "number", "options": options})
    return questions


def use_numbers(conn, part_id: str, keys: list[str], actor: str) -> int:
    """A person says the part is also sold as these numbers: its listings of them count."""

    actor = actor_text(actor)
    part = parts.get_part(conn, part_id)
    moved = 0
    for listing in conn.execute(
        "SELECT id, raw_mpn, match_state FROM supply_listings WHERE part_id = %s AND match_state IN ('near', 'exact')", (part_id,)
    ).fetchall():
        key = match_key(listing["raw_mpn"] or "")
        if key in keys and key != part.match_key:
            parts.add_number(conn, part_id, listing["raw_mpn"], actor, "suggested")
            if listing["match_state"] != "exact":
                conn.execute(
                    "UPDATE supply_listings SET match_state = 'exact', match_reason = 'another number of the part, said by a person', matched_by = %s WHERE id = %s",
                    (actor, listing["id"]),
                )
                moved += 1
    return moved


def choose(conn, part_id: str, key: str, actor: str) -> str:
    """A person says which maker the part is: the one behind ``key``. For a part with a known maker, that the maker is the same."""

    actor = actor_text(actor)
    part = parts.get_part(conn, part_id)
    canon = parts._known_keys(conn).get  # noqa: SLF001
    clusters = _clusters(_evidence(conn, part_id, part.match_key), canon)
    chosen = next((item for item in clusters if any(alias_key(spelling) == key for spelling in item["spellings"])), None)
    if chosen is None:
        raise ValueError("That maker is not listed for this part.")
    if part.provisional:
        return _apply(conn, part, clusters, chosen, actor)
    for row in chosen["listings"]:
        if row["match_state"] != "manual":
            conn.execute(
                "UPDATE supply_listings SET match_state = 'exact', match_reason = %s, matched_by = %s WHERE id = %s",
                ("same maker, said by a person", actor, row["id"]),
            )
    for spelling in chosen["spellings"]:
        parts.record_spelling(conn, part_id, spelling, "person")
    write_audit(conn, actor, "part.same_maker", part_id, {"spellings": sorted(chosen["spellings"])}, subject_kind="part")
    return "settled"


def not_this_maker(conn, part_id: str, key: str, actor: str) -> int:
    """A person says the listings of the maker behind ``key`` are not this part: they stop counting and are not asked about again."""

    actor = actor_text(actor)
    part = parts.get_part(conn, part_id)
    canon = parts._known_keys(conn).get  # noqa: SLF001
    clusters = _clusters(_evidence(conn, part_id, part.match_key), canon)
    chosen = next((item for item in clusters if any(alias_key(spelling) == key for spelling in item["spellings"])), None)
    if chosen is None:
        return 0
    for row in chosen["listings"]:
        conn.execute("UPDATE supply_listings SET match_state = 'rejected', match_reason = 'another maker, said by a person', matched_by = %s WHERE id = %s", (actor, row["id"]))
    write_audit(conn, actor, "part.other_maker", part_id, {"spellings": sorted(chosen["spellings"])}, subject_kind="part")
    return len(chosen["listings"])


def undo_settled(conn, part_id: str, actor: str) -> bool:
    """Take back a part's maker that Prism settled: the part goes back to "Not known yet", its listings of the number wait, and
    a person is asked which maker it is. False when the part already is unsettled, or another part holds the number there."""

    actor = actor_text(actor)
    part = parts.get_part(conn, part_id)
    unknown = parts._unknown_manufacturer(conn)  # noqa: SLF001
    if part.manufacturer_id == unknown:
        return False
    if conn.execute("SELECT 1 FROM supply_parts WHERE manufacturer_id = %s AND match_key = %s AND id <> %s", (unknown, part.match_key, part_id)).fetchone():
        return False
    parts.record_spelling(conn, part_id, part.manufacturer_name, "learned")
    old = part.manufacturer_id
    conn.execute("UPDATE supply_parts SET manufacturer_id = %s, ask_maker = TRUE WHERE id = %s", (unknown, part_id))
    conn.execute(
        "UPDATE supply_listings SET match_state = 'near', match_reason = 'the maker is being asked again', matched_by = %s "
        "WHERE part_id = %s AND match_state = 'exact'", (actor, part_id),
    )
    conn.execute("DELETE FROM supply_manufacturers WHERE id = %s AND provisional AND NOT EXISTS (SELECT 1 FROM supply_parts WHERE manufacturer_id = %s)", (old, old))
    write_audit(conn, actor, "part.settle_undo", part_id, {}, subject_kind="part")
    return True


def undo_alias(conn, key: str, actor: str) -> int:
    """Take back a spelling Prism learned for a maker. It is not learned again for that maker. Returns the listings that stop counting."""

    actor = actor_text(actor)
    row = conn.execute("SELECT manufacturer_id FROM supply_manufacturer_aliases WHERE alias_key = %s AND source = 'learned'", (key,)).fetchone()
    if row is None:
        raise ValueError("Prism did not learn that spelling.")
    conn.execute("INSERT INTO supply_alias_rejections (alias_key, manufacturer_id, rejected_by) VALUES (%s, %s, %s) ON CONFLICT DO NOTHING", (key, row["manufacturer_id"], actor))
    conn.execute("DELETE FROM supply_manufacturer_aliases WHERE alias_key = %s", (key,))
    conn.execute("DELETE FROM supply_part_spellings WHERE alias_key = %s AND source = 'learned'", (key,))
    moved = 0
    for listing in conn.execute(
        "SELECT l.id, l.sku, l.raw_mpn, l.raw_manufacturer, l.part_id FROM supply_listings l WHERE l.match_state = 'exact' AND l.part_id IS NOT NULL"
    ).fetchall():
        if alias_key(listing["raw_manufacturer"] or "") != key:
            continue
        part = parts.get_part(conn, listing["part_id"])
        if same_maker(listing["raw_manufacturer"], part.manufacturer_name, parts._known_keys(conn).get) or key in parts.part_spelling_keys(conn, part.id):  # noqa: SLF001
            continue
        conn.execute("UPDATE supply_listings SET match_state = 'near', match_reason = 'same part number, different manufacturer', matched_by = %s WHERE id = %s", (actor, listing["id"]))
        moved += 1
    write_audit(conn, actor, "alias.undo", key, {"listings": moved}, subject_kind="manufacturer_alias")
    return moved


def accept_matched(conn, actor: str, alias_keys: list[str], part_ids: list[str], listing_ids: list[str] | None = None) -> int:
    """Keep what Prism matched by itself: a learned spelling becomes a person's (it leaves Matched by Prism and is never
    undone as learned), a settled part's maker is marked seen, a listing that counts is a person's match. Returns how many were kept."""

    actor = actor_text(actor)
    kept = conn.execute(
        "UPDATE supply_manufacturer_aliases SET source = 'person', confirmed_by = %s WHERE alias_key = ANY(%s) AND source = 'learned' RETURNING alias_key",
        (actor, alias_keys),
    ).fetchall()
    for row in kept:
        write_audit(conn, actor, "alias.accept", row["alias_key"], {}, subject_kind="manufacturer_alias")
    settled = conn.execute(
        "SELECT DISTINCT subject_id FROM supply_audit_events WHERE subject_kind = 'part' AND subject_id = ANY(%s) AND action = 'part.settle' AND actor = %s", (part_ids, SYSTEM),
    ).fetchall()
    for row in settled:
        write_audit(conn, actor, "part.settle_accept", row["subject_id"], {}, subject_kind="part")
    listings = conn.execute(
        "UPDATE supply_listings SET matched_by = %s WHERE id = ANY(%s) AND match_state = 'exact' AND matched_by = 'discovery' RETURNING id", (actor, listing_ids or []),
    ).fetchall()
    for row in listings:
        write_audit(conn, actor, "listing.accept", row["id"], {}, subject_kind="listing")
    return len(kept) + len(settled) + len(listings)


def learn_aliases(conn) -> int:
    """A spelling that two or more parts of one maker carry becomes a spelling of that maker for every part.

    Never when it was undone for that maker, and never when parts of different makers carry it.
    """

    rows = conn.execute(
        """
        SELECT s.alias_key, MIN(s.alias_text) AS alias_text, MIN(p.manufacturer_id) AS manufacturer_id
        FROM supply_part_spellings s JOIN supply_parts p ON p.id = s.part_id
        GROUP BY s.alias_key HAVING COUNT(DISTINCT s.part_id) >= 2 AND COUNT(DISTINCT p.manufacturer_id) = 1
        """
    ).fetchall()
    known = parts._known_keys(conn)  # noqa: SLF001
    learned = 0
    for row in rows:
        if row["alias_key"] in known:
            continue
        if conn.execute("SELECT 1 FROM supply_alias_rejections WHERE alias_key = %s AND manufacturer_id = %s", (row["alias_key"], row["manufacturer_id"])).fetchone():
            continue
        conn.execute(
            "INSERT INTO supply_manufacturer_aliases (alias_key, alias_text, manufacturer_id, status, confirmed_by, source) "
            "VALUES (%s, %s, %s, 'confirmed', %s, 'learned') ON CONFLICT (alias_key) DO NOTHING",
            (row["alias_key"], row["alias_text"], row["manufacturer_id"], SYSTEM),
        )
        learned += 1
    return learned
