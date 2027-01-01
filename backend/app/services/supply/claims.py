"""Whether a listing may count for a part that it names only indirectly: under who sells the maker's parts today
(``makers.SUCCESSORS``), or under the part's number plus a packaging ending (``number_suffixes``). Functions on a connection.

Such a match is Prism's own conclusion, so it gives way to everything said outright: another part the library holds under
that very number and maker, and a person who took the number off the part or took the spelling back for the maker.
"""

from __future__ import annotations

from app.services.supply.identity import alias_key, match_key
from app.services.supply.makers import same_maker, sold_as

SUCCESSOR = "sold by this maker today"
ENDING = "packaging or lead-free ending"
INDIRECT = frozenset({SUCCESSOR, ENDING})


def taken_back(conn, part, manufacturer: str) -> bool:
    """Whether a person took this spelling back for the part's maker (the maker's own name always names it)."""

    return not same_maker(manufacturer, part.manufacturer_name) and conn.execute(
        "SELECT 1 FROM supply_alias_rejections WHERE alias_key = %s AND manufacturer_id = %s", (alias_key(manufacturer), part.manufacturer_id)
    ).fetchone() is not None


def may_count(conn, part, mpn: str, manufacturer: str) -> bool:
    """Whether the listing (``mpn`` by ``manufacturer``) is free to count for ``part`` (a ``parts.PartRecord``). A part's own number
    under its successor comes before another part's number plus an ending."""

    key = match_key(mpn)
    if taken_back(conn, part, manufacturer):
        return False
    refused = conn.execute("SELECT raw_mpn, raw_manufacturer FROM supply_listings WHERE part_id = %s AND match_state = 'rejected'", (part.id,)).fetchall()
    if any(match_key(row["raw_mpn"] or "") == key and same_maker(row["raw_manufacturer"] or "", manufacturer) for row in refused):
        return False
    owners = conn.execute(
        "SELECT m.name FROM supply_parts p JOIN supply_manufacturers m ON m.id = p.manufacturer_id WHERE p.match_key = %s AND p.id <> %s", (key, part.id)
    ).fetchall()
    owns = same_maker if key == part.match_key else sold_as
    return not any(owns(manufacturer, row["name"]) for row in owners)
