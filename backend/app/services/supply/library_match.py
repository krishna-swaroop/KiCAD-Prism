"""Matching the whole library to each distributor's part numbers, from spare budget.

A library part that nothing follows (no tier) is still worth one search per distributor: the listings it finds are
identifiers, kept for good, so a person who opens the part later is read at once instead of searched first. Prices found on
the way follow the read window (``retention.drop_unused``). A part is searched again after ``RESEARCH_AFTER``.

Distributors that look up many numbers in one call (``search_batch`` of at least ``BATCH_FIRST``) go first. One that looks
up a few at a time only searches the gaps: a part every such distributor has searched and none of them carries. A maker's own
store (``ProviderSpec.makers``) is asked for all of its makers' parts, and for no others.

A connector fed by a file costs nothing to ask, so there only the parts its rows name are searched.

Prices of these parts are read again each month from spare budget (``poller.library_listings``) where ``price_providers``
allows it.

Functions on a connection; none commit.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from datetime import datetime, timedelta
from typing import Any

from app.services.supply import component_parts, parts
from app.services.supply.providers import registry

RESEARCH_AFTER = timedelta(days=90)
BATCH_FIRST = 10
# Parts one run searches at a connector that costs nothing.
FREE_PER_RUN = 200

# Library parts nothing follows, by their searches at connector %(connector)s. Aliases: cp component_parts, d discovery_runs.
_LIBRARY = """
    FROM (SELECT DISTINCT part_id FROM component_parts WHERE approval = 'approved' AND part_id IS NOT NULL) cp
    LEFT JOIN supply_part_tiers pt ON pt.part_id = cp.part_id
    LEFT JOIN supply_discovery_runs d ON d.part_id = cp.part_id AND d.connector_id = %(connector)s
    WHERE pt.part_id IS NULL
      AND (%(sold)s::text[] IS NULL OR EXISTS (SELECT 1 FROM supply_parts sp WHERE sp.id = cp.part_id AND sp.manufacturer_id = ANY(%(sold)s)))
"""

_DUE = "(d.part_id IS NULL OR d.last_run_at <= %(cut)s)"

# For a connector that fills gaps: every active batch connector has searched the part, and no other connector carries it.
_GAP = """
    AND NOT EXISTS (
        SELECT 1 FROM supply_listings l WHERE l.part_id = cp.part_id AND l.connector_id <> %(connector)s AND l.match_state IN ('exact', 'manual'))
    AND NOT EXISTS (
        SELECT 1 FROM supply_connectors b WHERE b.provider = ANY(%(batch)s) AND b.enabled AND b.paused_reason = '' AND b.id <> %(connector)s
          AND NOT EXISTS (SELECT 1 FROM supply_discovery_runs s WHERE s.part_id = cp.part_id AND s.connector_id = b.id))
"""


# For a connector fed by a file: one of its rows has the part's number and is not yet a listing of this part, nor counted for another.
# An import clears the searches, so without this every import would match every part again. An array, so it is worked out once.
_IN_FILE = """
    AND cp.part_id = ANY(ARRAY(
        SELECT k.part_id FROM supply_csv_offers o JOIN (
            SELECT id AS part_id, match_key FROM supply_parts
            UNION SELECT part_id, match_key FROM supply_part_numbers WHERE source IN ('person', 'suggested')
        ) k ON k.match_key = o.match_key
        WHERE o.connector_id = %(connector)s AND NOT EXISTS (
            SELECT 1 FROM supply_listings l WHERE l.connector_id = o.connector_id AND l.sku = o.sku
              AND ((l.part_id = k.part_id AND l.match_state <> 'gone') OR supply_counted(l.match_state)))))
"""


def _csv_fed(provider: str) -> bool:
    try:
        return registry.get_spec(provider).csv_fed
    except registry.UnknownProvider:
        return False


def price_providers() -> tuple[list[str], list[str]]:
    """The providers whose prices of parts nothing follows are refreshed: those that read several listings in a call, a maker's
    own store (few parts) and those that cost nothing. One that reads a part a call (DigiKey) keeps its calls for followed
    parts. Second, those of them that limit storage, read only where the connector may keep the answer (``keep_unused``)."""

    specs = [spec for spec in registry.list_specs(include_dev=True) if spec.max_batch > 1 or spec.makers or not spec.metered]
    return [spec.key for spec in specs], [spec.key for spec in specs if spec.limits_storage]


def _batch_providers() -> list[str]:
    return [spec.key for spec in registry.list_specs(include_dev=True) if spec.search_batch >= BATCH_FIRST]


def _params(conn, connector_id: str, provider: str, now: datetime, **more: Any) -> dict[str, Any]:
    try:
        makers = registry.get_spec(provider).makers
    except registry.UnknownProvider:
        makers = ()
    return {"connector": connector_id, "sold": parts.manufacturers_sold(conn, makers), "cut": now - RESEARCH_AFTER, "batch": _batch_providers(), **more}


def fills_gaps(provider: str) -> bool:
    """Whether a connector of this provider only searches what the batch distributors did not find."""

    try:
        spec = registry.get_spec(provider)
        return spec.search_batch < BATCH_FIRST and not spec.makers
    except registry.UnknownProvider:
        return False


def pending(conn, connector_id: str, provider: str, now: datetime, limit: int) -> list[str]:
    """Library parts due a search at this connector: never searched first, then the longest ago."""

    if not component_parts.library_present(conn):
        return []
    gap = _IN_FILE if _csv_fed(provider) else _GAP if fills_gaps(provider) else ""
    rows = conn.execute(
        f"SELECT cp.part_id {_LIBRARY} AND {_DUE} {gap} "
        "ORDER BY (d.part_id IS NULL) DESC, COALESCE(d.last_run_at, '-infinity'::timestamptz), cp.part_id LIMIT %(limit)s",
        _params(conn, connector_id, provider, now, limit=limit),
    ).fetchall()
    return [row["part_id"] for row in rows]


@dataclass(frozen=True, slots=True)
class Progress:
    total: int
    found: int
    not_found: int
    waiting: int
    calls_a_day: int
    days_left: int | None

    def dto(self) -> dict[str, Any]:
        return {
            "total": self.total, "found": self.found, "not_found": self.not_found, "waiting": self.waiting,
            "calls_a_day": self.calls_a_day, "days_left": self.days_left,
        }


def coverage(conn) -> dict[str, Any]:
    """How much of the Component Database has stock figures and a price, and how many parts nothing follows have a price, in
    all and per connector. A component counts through its main part or an approved alternate."""

    if not component_parts.library_present(conn):
        return {"components": 0, "with_stock_data": 0, "in_stock": 0, "priced": 0, "untracked_parts": 0, "untracked_priced": 0, "connectors": {}}
    whole = conn.execute(
        """
        WITH offered AS MATERIALIZED (
            SELECT l.part_id, bool_or(o.price_breaks <> '[]'::jsonb) AS priced, bool_or(o.stock > 0) AS in_stock
            FROM supply_listings l JOIN supply_offers o ON o.listing_id = l.id WHERE supply_counted(l.match_state) GROUP BY l.part_id
        ), known AS (
            SELECT cp.component_id, bool_or(f.priced) AS priced, bool_or(f.in_stock) AS in_stock
            FROM component_parts cp JOIN offered f ON f.part_id = cp.part_id JOIN components c ON c.id = cp.component_id AND c.is_active = 1
            WHERE cp.approval = 'approved' GROUP BY cp.component_id
        )
        SELECT (SELECT COUNT(*) FROM components WHERE is_active = 1) AS components, COUNT(*) AS with_stock_data,
               COUNT(*) FILTER (WHERE in_stock) AS in_stock, COUNT(*) FILTER (WHERE priced) AS priced
        FROM known
        """
    ).fetchone()
    rows = conn.execute(
        """
        WITH lib AS MATERIALIZED (
            SELECT DISTINCT cp.part_id FROM component_parts cp WHERE cp.approval = 'approved' AND cp.part_id IS NOT NULL
              AND NOT EXISTS (SELECT 1 FROM supply_part_tiers pt WHERE pt.part_id = cp.part_id)
        ), offered AS MATERIALIZED (
            SELECT DISTINCT l.part_id, l.connector_id FROM supply_listings l JOIN supply_offers o ON o.listing_id = l.id JOIN lib ON lib.part_id = l.part_id
            WHERE supply_counted(l.match_state) AND o.price_breaks <> '[]'::jsonb
        )
        SELECT NULL AS connector_id, (SELECT COUNT(*) FROM lib) AS parts, COUNT(DISTINCT part_id) AS priced FROM offered
        UNION ALL SELECT connector_id, 0, COUNT(*) FROM offered GROUP BY connector_id
        """
    ).fetchall()
    untracked = next(row for row in rows if row["connector_id"] is None)
    return {
        **{key: int(value) for key, value in dict(whole).items()},
        "untracked_parts": int(untracked["parts"]), "untracked_priced": int(untracked["priced"]),
        "connectors": {row["connector_id"]: int(row["priced"]) for row in rows if row["connector_id"]},
    }


def progress(conn, connector_id: str, provider: str, now: datetime, calls_a_day: int) -> Progress | None:
    """How far the library pass is at this connector. ``calls_a_day`` is what spare budget is expected to give it; the days
    left are the waiting parts over the parts that many calls search. None when there is no library."""

    if not component_parts.library_present(conn):
        return None
    row = conn.execute(
        f"""
        SELECT COUNT(*) AS total,
               COUNT(*) FILTER (WHERE d.part_id IS NOT NULL AND d.last_run_at > %(cut)s AND d.found > 0) AS found,
               COUNT(*) FILTER (WHERE d.part_id IS NOT NULL AND d.last_run_at > %(cut)s AND d.found = 0) AS not_found
        {_LIBRARY}
        """,
        _params(conn, connector_id, provider, now),
    ).fetchone()
    total, found, not_found = int(row["total"]), int(row["found"]), int(row["not_found"])
    if fills_gaps(provider):
        waiting = int(conn.execute(f"SELECT COUNT(*) AS n {_LIBRARY} AND {_DUE} {_GAP}", _params(conn, connector_id, provider, now)).fetchone()["n"])
    else:
        waiting = total - found - not_found
    try:
        per_call = max(registry.get_spec(provider).search_batch, 1)
    except registry.UnknownProvider:
        per_call = 1
    days_left = 0 if not waiting else (math.ceil(waiting / per_call / calls_a_day) if calls_a_day > 0 else None)
    return Progress(total, found, not_found, waiting, max(calls_a_day, 0), days_left)
