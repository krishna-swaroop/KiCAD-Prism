"""Request and response models for the supply review API (``supply_review``)."""

from __future__ import annotations

from typing import Literal, Optional

from pydantic import BaseModel, ConfigDict, Field

from app.api.supply_models import SupplyModel
from app.api.supply_tracking_models import SupplyChoice


class ChoiceRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    key: str = Field(min_length=1, max_length=200)


class NumbersRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    keys: list[str] = Field(min_length=1, max_length=50)


class ReviewDecision(BaseModel):
    model_config = ConfigDict(extra="forbid")

    part_id: str = Field(min_length=1, max_length=64)
    action: Literal["maker", "numbers", "leave"] = Field(
        description="maker: the listed maker behind the key is the part's. numbers: the part is also sold as these. leave: none of them are it.")
    keys: list[str] = Field(default_factory=list, max_length=50)


class DecideManyRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    decisions: list[ReviewDecision] = Field(min_length=1, max_length=500)


class PinRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    # The listing is numbered otherwise than the part: also say the part is sold under that number.
    add_number: bool = False


class RejectManyRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    listing_ids: list[str] = Field(min_length=1, max_length=500)


class AcceptMatchedRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    alias_keys: list[str] = Field(default_factory=list, max_length=500)
    part_ids: list[str] = Field(default_factory=list, max_length=500)
    listing_ids: list[str] = Field(default_factory=list, max_length=5000)


# --- the queue ------------------------------------------------------------------------


class ListingPart(SupplyModel):
    id: str
    mpn: str
    manufacturer: str


class SupplyReviewListing(SupplyModel):
    id: str
    connector_id: str
    connector_name: str
    provider: str
    sku: str
    page_url: str = Field(description="The distributor's page for it, even before it has been read.")
    raw_mpn: str
    raw_manufacturer: str
    match_state: Literal["manufacturer_unresolved", "near"]
    match_reason: str
    packaging: str
    reel_size: Optional[int]
    packaging_inferred: bool
    first_seen_at: str
    part: Optional[ListingPart] = Field(description="The part this listing is a candidate for.")


class OtherNumberListing(SupplyModel):
    id: str
    sku: str
    raw_mpn: str
    connector: str


class SupplyOtherNumberGroup(SupplyModel):
    """Listings pinned as a part although numbered otherwise."""

    part_id: str
    mpn: str
    manufacturer: str
    listings: list[OtherNumberListing]


class LearnedAlias(SupplyModel):
    alias_key: str
    alias_text: str
    manufacturer: str
    first_seen_at: str
    parts: int


class SettledPart(SupplyModel):
    part_id: str
    mpn: str
    manufacturer: str
    at: str


class MatchedNumber(SupplyModel):
    part_id: str
    mpn: str
    manufacturer: str
    listed_mpn: str
    listed_manufacturer: str
    listing_ids: list[str]


class SupplyMatched(SupplyModel):
    """What Prism decided by itself and a person may undo."""

    total: int = Field(description="All of them; the lists hold the first.")
    aliases: list[LearnedAlias]
    parts: list[SettledPart]
    listings: list[MatchedNumber]


class ProposedWaiver(SupplyModel):
    id: str
    part_id: str
    mpn: str
    manufacturer: str
    check_id: str
    scope: str
    reason: str
    proposed_by: str
    proposed_at: str


class ProposedAlternate(SupplyModel):
    component_id: str
    component_name: str
    component_mpn: str
    part_id: str
    mpn: str
    manufacturer: str
    proposed_by: str
    proposed_at: str
    main_part_id: str = Field(description="The component's main part the alternate is judged against; empty when it has none. Sent back with the decision.")
    main_mpn: str
    reviewed_against_part_id: Optional[str] = Field(
        description="The main part it was proposed or last decided against: when it differs from main_part_id, the main part changed since. "
        "Null for proposals from before this was kept; empty for none.")
    reviewed_against_mpn: Optional[str]


class ProposedDismissal(SupplyModel):
    id: str
    component_id: str
    component_name: str
    component_mpn: str
    reasons: list[str]
    proposed_by: str
    proposed_at: str


class ProposedMute(SupplyModel):
    id: str
    part_id: str
    mpn: str
    manufacturer: str
    kind: str
    proposed_by: str
    proposed_at: str


class SupplyToApprove(SupplyModel):
    """What QA and administrators have been asked to approve."""

    waivers: list[ProposedWaiver]
    alternates: list[ProposedAlternate]
    dismissals: list[ProposedDismissal]
    mutes: list[ProposedMute]


class ReviewCounts(SupplyModel):
    unresolved: int
    near: int


class SupplyReviewQueue(SupplyModel):
    listings: list[SupplyReviewListing]
    other_numbers: list[SupplyOtherNumberGroup]
    choices: list[SupplyChoice] = Field(description="Parts whose maker waits for a person.")
    matched: SupplyMatched
    to_approve: SupplyToApprove
    counts: ReviewCounts


# --- decisions -----------------------------------------------------------------------


class MakerChosen(SupplyModel):
    result: Literal["settled", "conflict"]


class NumbersCounted(SupplyModel):
    counted: int


class ReviewDecisionFailed(SupplyModel):
    part_id: str
    reason: str


class ChoicesDecided(SupplyModel):
    decided: int
    failed: list[ReviewDecisionFailed]


class ListingsRejected(SupplyModel):
    rejected: int


class SettleUndone(SupplyModel):
    undone: bool


class AliasUndone(SupplyModel):
    listings: int


class MatchedAccepted(SupplyModel):
    accepted: int
