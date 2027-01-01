"""Finding a part's listings at a distributor, and the review actions on them.

Discovery asks a provider for a part number and sorts each answer into a match
state (design: section 6.3). Only ``exact`` and ``manual`` listings count
toward stock and price. Everything else waits for a person.

Network calls happen outside any database transaction.
"""

from __future__ import annotations

import json
import uuid
from dataclasses import dataclass
from datetime import datetime
from typing import Callable

from app.services.supply import claims, clock, counted, number_suffixes, parts, settle
from app.services.supply.audit import actor_text, write_audit
from app.services.supply.claims import ENDING, SUCCESSOR
from app.services.supply.identity import alias_key, match_key
from app.services.supply.makers import sold_as, same_maker, successor
from app.services.supply.models import Offer, PartMatch
from app.services.supply.providers.base import SupplyProvider
from app.services.supply.store import SupplyStore, supply_store
from app.services.supply.errors import Missing

EXACT = "exact"
MANUAL = "manual"
UNRESOLVED = "manufacturer_unresolved"
NEAR = "near"
LONGER = "longer number"
SAME_MAKER = "same maker as the part"
OTHER_MAKER = "same part number, different manufacturer"
REJECTED = "rejected"
GONE = "gone"

# A person's decision is never overwritten by discovery.
_STICKY = frozenset({MANUAL, REJECTED})
_WAITING = frozenset({UNRESOLVED, NEAR})


class ListingNotFound(Missing):
    """No listing with this id."""


@dataclass(frozen=True, slots=True)
class DiscoveryResult:
    part_id: str
    connector_id: str
    exact: int
    unresolved: int
    near: int

    @property
    def total(self) -> int:
        return self.exact + self.unresolved + self.near


def classify(
    part: parts.PartRecord, match: PartMatch, resolution: parts.Resolution, known: frozenset[str] = frozenset(), numbers: frozenset[str] = frozenset(),
    spellings: tuple[str, ...] = (), endings: frozenset[str] = frozenset(),
) -> tuple[str, str]:
    """The match state and the reason, from facts alone.

    The same number counts when the distributor's spelling names the part's maker: its manufacturer, a spelling of it, one
    the part has been seen under (``known``), who sells its parts today (``makers.SUCCESSORS``), or the same maker by ``makers.same_maker`` as its name or any of its maker's
    ``spellings`` ("MAXIM" and the learned "Analog Devices Inc./Maxim Integrated"). Another maker's listing of the
    number is ``near``, kept and shown on the part but never counted. ``endings`` are those of ``numbers`` Prism added for a
    packaging ending: a match on one, like one on the successor, still has to pass ``claims.may_count``.
    """

    key = match_key(match.mpn)
    # The part number is this distributor's own order number (an LCSC C-number in the number field): that names the listing outright.
    if match.sku and match_key(match.sku) == part.match_key:
        return EXACT, "the part number is this distributor's own number"
    if key != part.match_key and key not in numbers:
        return NEAR, (LONGER if key.startswith(part.match_key) else "different part number")
    state, reason = _by_maker(part, match, resolution, known, spellings)
    return state, ENDING if state == EXACT and key != part.match_key and key in endings else reason


def _by_maker(part: parts.PartRecord, match: PartMatch, resolution: parts.Resolution, known: frozenset[str], spellings: tuple[str, ...]) -> tuple[str, str]:
    if resolution.status == "confirmed" and resolution.manufacturer_id == part.manufacturer_id:
        return EXACT, "part number and manufacturer match"
    if alias_key(match.manufacturer) in known or same_maker(match.manufacturer, part.manufacturer_name):
        return EXACT, SAME_MAKER
    # Before the learned spellings: a joint one ("Analog Devices Inc./Maxim Integrated") must not teach Maxim the successor's name.
    if successor(match.manufacturer, part.manufacturer_name):
        return EXACT, SUCCESSOR
    if any(same_maker(match.manufacturer, name) for name in spellings):
        return EXACT, SAME_MAKER
    return NEAR, OTHER_MAKER


def refused(conn, part: parts.PartRecord, match: PartMatch, reason: str, known: frozenset[str]) -> bool:
    """Whether a match ``classify`` found gives way to another part or to what a person took back (``claims``)."""

    if reason in claims.INDIRECT:
        return not claims.may_count(conn, part, match.mpn, match.manufacturer)
    return reason == SAME_MAKER and alias_key(match.manufacturer) not in known and claims.taken_back(conn, part, match.manufacturer)


class DiscoveryService:
    def __init__(
        self,
        provider_for: Callable[[str], SupplyProvider],
        store: SupplyStore = supply_store,
        clock: Callable[[], datetime] = clock.now,
    ) -> None:
        self._provider_for = provider_for
        self._store = store
        self._clock = clock
        # Set for a provider whose search answer is also a read: called with the listing ids and offers of the exact matches.
        self.record_offers: Callable[[str, list[tuple[str, Offer]]], None] | None = None

    def discover(self, part_id: str, connector_id: str, spend: Callable[[], bool] | None = None) -> DiscoveryResult:
        """Search for the part's number, and for each other number a person gave it that the answer did not bring back.
        ``spend`` pays for one more call; without it the other numbers are not searched."""

        with self._store.connection() as conn:
            part = parts.get_part(conn, part_id)
            others = parts.searched_numbers(conn, part_id)
        provider = self._provider_for(connector_id)
        matches = provider.lookup_mpn(part.mpn, part.manufacturer_name)
        found = {match_key(match.mpn) for match in matches}
        for number in others:
            if match_key(number) in found or spend is None or not spend():
                continue
            matches = matches + [m for m in provider.lookup_mpn(number, part.manufacturer_name) if m.sku not in {x.sku for x in matches}]
        return self.apply(part, matches, connector_id)

    def discover_family(self, part_id: str, connector_id: str) -> DiscoveryResult:
        """The looser search for the part's longer numbers, for a connector whose exact search is too strict to bring them back."""

        with self._store.connection() as conn:
            part = parts.get_part(conn, part_id)
        matches = self._provider_for(connector_id).lookup_family(part.mpn)  # type: ignore[attr-defined]
        return self.apply(part, matches, connector_id)

    def apply(self, part: parts.PartRecord, matches: list[PartMatch], connector_id: str) -> DiscoveryResult:
        """Sort a provider's answer for ``part`` into listings. Split from ``discover`` so one search call can serve many parts."""

        counts = {EXACT: 0, UNRESOLVED: 0, NEAR: 0}
        with self._store.connection() as conn:
            number_suffixes.refresh(conn)
            known = frozenset(parts.part_spelling_keys(conn, part.id))
            spellings = parts.maker_spellings(conn, part.id)
            numbers = frozenset(parts.part_number_keys(conn, part.id))
            numbers = numbers | frozenset(self._suffixed(conn, part, matches, numbers))
            endings = parts.ending_keys(conn, part.id)
            for match in matches:
                resolution = parts.resolve_manufacturer(conn, match.manufacturer, provider=match.provider)
                state, reason = classify(part, match, resolution, known, numbers, spellings, endings)
                if state == EXACT and refused(conn, part, match, reason, known):
                    state, reason = NEAR, LONGER if match_key(match.mpn) != part.match_key else OTHER_MAKER
                state = self._upsert(conn, connector_id, part.id, match, state, reason, self._clock())
                if state == EXACT and reason == SAME_MAKER:
                    parts.record_spelling(conn, part.id, match.manufacturer, "learned")
                if state == EXACT and match.datasheet_url:
                    remember_datasheet(conn, part.id, match.datasheet_url)
                if state == EXACT and match.parameters:
                    remember_parameters(conn, part.id, match.provider, match.parameters)
                if state in counts:
                    counts[state] += 1
            if part.provisional:
                # The answers may settle who makes it; the listings are sorted again by what they say.
                settle.settle_part(conn, part.id)
            read = [
                (row["id"], match.offer)
                for match, row in (
                    (match, conn.execute("SELECT id, match_state FROM supply_listings WHERE connector_id = %s AND sku = %s", (connector_id, match.sku)).fetchone())
                    for match in matches if match.offer is not None
                )
                if row is not None and row["match_state"] in counted.STATES
            ] if self.record_offers is not None else []
        if read and self.record_offers is not None:
            self.record_offers(connector_id, read)
        return DiscoveryResult(part.id, connector_id, counts[EXACT], counts[UNRESOLVED], counts[NEAR])

    @staticmethod
    def _suffixed(conn, part: parts.PartRecord, matches: list[PartMatch], numbers: frozenset[str]) -> list[str]:
        """When no distributor lists the part's own number under its maker, the same maker's number plus a packaging ending
        (``LM358D`` -> ``LM358DR``, ``74AHC1G09GV`` -> ``74AHC1G09GV,125``) is the same part: those numbers are added to it.
        Grades (``-Q100H``) are never added here. Returns the keys added."""

        if part.provisional:
            return []
        if any(
            match_key(match.mpn) in numbers and sold_as(match.manufacturer, part.manufacturer_name) for match in matches
        ):
            return []
        added = []
        for match in matches:
            if number_suffixes.same_part(part.mpn, match.mpn, part.manufacturer_name) and sold_as(match.manufacturer, part.manufacturer_name):
                if claims.may_count(conn, part, match.mpn, match.manufacturer) and parts.add_number(conn, part.id, match.mpn, "system", "suffix"):
                    added.append(match_key(match.mpn))
        return added

    @staticmethod
    def _upsert(conn, connector_id: str, part_id: str, match: PartMatch, state: str, reason: str, now: datetime) -> str:
        """Record one listing. Returns the state it ends up in."""

        existing = conn.execute(
            "SELECT id, match_state, match_reason, part_id FROM supply_listings WHERE connector_id = %s AND sku = %s FOR UPDATE",
            (connector_id, match.sku),
        ).fetchone()
        if existing is None:
            conn.execute(
                """
                INSERT INTO supply_listings (id, connector_id, sku, part_id, raw_mpn, raw_manufacturer, match_state, match_reason, first_seen_at, last_seen_at)
                VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
                ON CONFLICT (connector_id, sku) DO NOTHING
                """,
                (uuid.uuid4().hex, connector_id, match.sku, part_id, match.mpn, match.manufacturer, state, reason, now, now),
            )
            # A sibling number that turns up in a later search, once the part has been searched here before, is news; the first
            # search finds every sibling at once and says nothing.
            if state == NEAR and part_id and conn.execute(
                "SELECT 1 FROM supply_discovery_runs WHERE part_id = %s AND connector_id = %s", (part_id, connector_id)
            ).fetchone():
                conn.execute(
                    "INSERT INTO supply_events (kind, part_id, payload) VALUES ('family_member_new', %s, %s::jsonb)",
                    (part_id, json.dumps({"sku": match.sku, "mpn": match.mpn, "manufacturer": match.manufacturer})),
                )
            return state
        current = existing["match_state"]
        elsewhere = existing["part_id"] not in (None, part_id)
        # Rejected for one part, a listing is still free for the part whose own maker and number it names.
        sticky = current in _STICKY and not (current == REJECTED and elsewhere and state == EXACT and reason not in claims.INDIRECT)
        keep = sticky or (current == EXACT and state != EXACT)
        # A listing waiting for review stays a candidate for the first part it was
        # found for, so searching for another part does not keep moving it.
        if current in _WAITING and state in _WAITING and elsewhere:
            keep = True
        # What another part counts is not taken by a match that only follows from a takeover or an ending, but for a part's own
        # number under its successor against another's ending.
        taken = current == EXACT and state == EXACT and elsewhere and (
            reason == ENDING or (reason == SUCCESSOR and existing["match_reason"] != ENDING)
        )
        if keep or taken:
            conn.execute(
                "UPDATE supply_listings SET last_seen_at = %s, raw_mpn = %s, raw_manufacturer = %s WHERE id = %s",
                (now, match.mpn, match.manufacturer, existing["id"]),
            )
            return NEAR if taken else current
        conn.execute(
            "UPDATE supply_listings SET last_seen_at = %s, raw_mpn = %s, raw_manufacturer = %s, part_id = %s, "
            # Who matched a listing that already counts for this part stays: a person may have kept it.
            "match_state = %s, match_reason = %s, matched_by = CASE WHEN match_state = 'exact' AND part_id = %s THEN matched_by ELSE 'discovery' END WHERE id = %s",
            (now, match.mpn, match.manufacturer, part_id, state, reason, part_id, existing["id"]),
        )
        return state


def remember_datasheet(conn, part_id: str, url: str) -> None:
    """Keep the first datasheet address a distributor gives for a part. A person's choice later replaces it."""

    url = url.strip()
    if url.lower().startswith("https://") and len(url) <= 500:
        conn.execute("UPDATE supply_parts SET datasheet_url = %s WHERE id = %s AND datasheet_url = ''", (url, part_id))


MAX_PARAMETERS = 80


def remember_parameters(conn, part_id: str, provider: str, attributes) -> None:
    """Keep the latest attributes a distributor gave for a part."""

    for name, raw in list(attributes)[:MAX_PARAMETERS]:
        name, raw = str(name).strip()[:120], str(raw).strip()[:300]
        if name and raw:
            # A distributor changing a listed attribute without a notice is worth a line.
            before = conn.execute(
                "SELECT raw FROM supply_part_params WHERE part_id = %s AND provider = %s AND name = %s", (part_id, provider, name)
            ).fetchone()
            if before is not None and before["raw"] != raw:
                conn.execute(
                    "INSERT INTO supply_events (kind, part_id, payload) VALUES ('param_changed', %s, %s::jsonb)",
                    (part_id, json.dumps({"provider": provider, "name": name, "from": before["raw"], "to": raw})),
                )
            conn.execute(
                """
                INSERT INTO supply_part_params (part_id, provider, name, raw, observed_at) VALUES (%s, %s, %s, %s, %s)
                ON CONFLICT (part_id, provider, name) DO UPDATE SET raw = EXCLUDED.raw, observed_at = EXCLUDED.observed_at
                """,
                (part_id, provider, name, raw, clock.now()),
            )


def pin_listing(conn, listing_id: str, part_id: str, actor: str) -> None:
    """A person says this listing is this part. It counts, and discovery will not undo it."""

    actor = actor_text(actor)
    parts.get_part(conn, part_id)
    result = conn.execute(
        "UPDATE supply_listings SET part_id = %s, match_state = %s, match_reason = %s, matched_by = %s WHERE id = %s",
        (part_id, MANUAL, "pinned by a person", actor, listing_id),
    )
    if result.rowcount == 0:
        raise ListingNotFound(listing_id)
    write_audit(conn, actor, "listing.pin", listing_id, {"part_id": part_id}, subject_kind="listing")


def reject_listing(conn, listing_id: str, actor: str) -> None:
    """A person says this listing is not the part. It stops counting and is not suggested again. A number Prism added to the
    part for the listing's packaging ending goes too."""

    actor = actor_text(actor)
    row = conn.execute(
        "UPDATE supply_listings SET match_state = %s, match_reason = %s, matched_by = %s WHERE id = %s RETURNING part_id, raw_mpn",
        (REJECTED, "rejected by a person", actor, listing_id),
    ).fetchone()
    if row is None:
        raise ListingNotFound(listing_id)
    conn.execute(
        "DELETE FROM supply_part_numbers WHERE part_id = %s AND match_key = %s AND source = 'suffix'", (row["part_id"], match_key(row["raw_mpn"] or ""))
    )
    write_audit(conn, actor, "listing.reject", listing_id, {}, subject_kind="listing")
