"""Supply review API: the decisions matching leaves to people.

Everyone who can read supply data sees the queue. Pinning or rejecting a listing
follows catalog QA (admin, qa).
"""

from __future__ import annotations

from functools import partial
from typing import Any, Optional

from fastapi import APIRouter, Depends

from app.api.supply_store import store as _store
from app.api.supply_call import run_supply
from app.api.supply_review_models import (
    AcceptMatchedRequest, AliasUndone, ChoiceRequest, ChoicesDecided, DecideManyRequest, ListingsRejected, MakerChosen, MatchedAccepted, NumbersCounted, NumbersRequest, PinRequest,
    RejectManyRequest, SettleUndone, SupplyReviewQueue,
)
from app.core.security import AuthenticatedUser, require_supply_approver, require_supply_reader, require_supply_tracker
from app.services.supply import discovery, parts, review, settle

router = APIRouter(prefix="/api/supply/review", tags=["supply"])
_run = partial(run_supply, invalid="invalid_request")


@router.get("", response_model=SupplyReviewQueue)
async def get_review_queue(_user: AuthenticatedUser = Depends(require_supply_reader)) -> dict[str, Any]:
    def read() -> dict[str, Any]:
        with _store().connection() as conn:
            return review.review_queue(conn)

    return await _run(read)


@router.post("/choices/decide-many", response_model=ChoicesDecided)
async def decide_choices(body: DecideManyRequest, user: AuthenticatedUser = Depends(require_supply_tracker)) -> dict[str, Any]:
    """Answer many of Needs a choice at once. An answer that cannot be made is reported and the others are kept."""

    def run() -> dict[str, Any]:
        with _store().connection() as conn:
            decided, failed = settle.decide_many(conn, [item.model_dump() for item in body.decisions], user.email)
            return {"decided": decided, "failed": failed}

    return await _run(run)


@router.post("/choices/{part_id}/choose", response_model=MakerChosen)
async def choose_maker(part_id: str, body: ChoiceRequest, user: AuthenticatedUser = Depends(require_supply_tracker)) -> dict[str, str]:
    """Say which maker a part is (or, for a part with a known maker, that the listed maker is the same)."""

    def run() -> dict[str, str]:
        with _store().connection() as conn:
            return {"result": settle.choose(conn, part_id, body.key, user.email)}

    return await _run(run)


@router.post("/choices/{part_id}/numbers", response_model=NumbersCounted)
async def use_numbers(part_id: str, body: NumbersRequest, user: AuthenticatedUser = Depends(require_supply_tracker)) -> dict[str, int]:
    """Say the part is also sold as these numbers."""

    def run() -> dict[str, int]:
        with _store().connection() as conn:
            return {"counted": settle.use_numbers(conn, part_id, body.keys, user.email)}

    return await _run(run)


@router.post("/choices/{part_id}/other", response_model=ListingsRejected)
async def other_maker(part_id: str, body: ChoiceRequest, user: AuthenticatedUser = Depends(require_supply_tracker)) -> dict[str, int]:
    """Say the listings of one maker are not this part."""

    def run() -> dict[str, int]:
        with _store().connection() as conn:
            return {"rejected": settle.not_this_maker(conn, part_id, body.key, user.email)}

    return await _run(run)


@router.post("/parts/{part_id}/undo", response_model=SettleUndone)
async def undo_settled(part_id: str, approver: AuthenticatedUser = Depends(require_supply_approver)) -> dict[str, bool]:
    """Take back the maker Prism settled for a part: it is asked about again."""

    def run() -> dict[str, bool]:
        with _store().connection() as conn:
            return {"undone": settle.undo_settled(conn, part_id, approver.email)}

    return await _run(run)


@router.post("/aliases/{alias_key}/undo", response_model=AliasUndone)
async def undo_alias(alias_key: str, approver: AuthenticatedUser = Depends(require_supply_approver)) -> dict[str, int]:
    def run() -> dict[str, int]:
        with _store().connection() as conn:
            return {"listings": settle.undo_alias(conn, alias_key, approver.email)}

    return await _run(run)


@router.post("/matched/accept", response_model=MatchedAccepted)
async def accept_matched(body: AcceptMatchedRequest, approver: AuthenticatedUser = Depends(require_supply_approver)) -> dict[str, int]:
    """Keep spellings Prism learned and makers it settled, one or many: they leave Matched by Prism."""

    def run() -> dict[str, int]:
        with _store().connection() as conn:
            return {"accepted": settle.accept_matched(conn, approver.email, body.alias_keys, body.part_ids, body.listing_ids)}

    return await _run(run)


@router.post("/matched/accept-all", response_model=MatchedAccepted)
async def accept_all_matched(approver: AuthenticatedUser = Depends(require_supply_approver)) -> dict[str, int]:
    """Keep everything in Matched by Prism, beyond the first ones the queue lists too."""

    def run() -> dict[str, int]:
        with _store().connection() as conn:
            return {"accepted": review.accept_all_matched(conn, approver.email)}

    return await _run(run)


@router.post("/listings/{listing_id}/pin", status_code=204)
async def pin_listing(listing_id: str, body: Optional[PinRequest] = None, approver: AuthenticatedUser = Depends(require_supply_approver)) -> None:
    """Confirm the listing is the part it is a candidate for."""

    def run() -> None:
        with _store().connection() as conn:
            row = conn.execute("SELECT part_id, raw_mpn FROM supply_listings WHERE id = %s", (listing_id,)).fetchone()
            if row is None:
                raise discovery.ListingNotFound(listing_id)
            if row["part_id"] is None:
                raise ValueError("This listing has no candidate part to confirm.")
            discovery.pin_listing(conn, listing_id, row["part_id"], approver.email)
            if body is not None and body.add_number and row["raw_mpn"]:
                parts.add_number(conn, row["part_id"], row["raw_mpn"], approver.email, "person")

    await _run(run)


@router.post("/listings/reject-many", response_model=ListingsRejected)
async def reject_listings(body: RejectManyRequest, approver: AuthenticatedUser = Depends(require_supply_approver)) -> dict[str, int]:
    """Take several listings off their part in one go (the pins with another number)."""

    def run() -> dict[str, int]:
        with _store().connection() as conn:
            for listing_id in dict.fromkeys(body.listing_ids):
                discovery.reject_listing(conn, listing_id, approver.email)
        return {"rejected": len(set(body.listing_ids))}

    return await _run(run)


@router.post("/listings/{listing_id}/reject", status_code=204)
async def reject_listing(listing_id: str, approver: AuthenticatedUser = Depends(require_supply_approver)) -> None:
    def run() -> None:
        with _store().connection() as conn:
            discovery.reject_listing(conn, listing_id, approver.email)

    await _run(run)
