"""Texas Instruments Store: Inventory and Pricing API, version 2.

Written against TI's published TI Store API suite documentation (api-portal.ti.com, Inventory and Pricing v2):
host ``transact.ti.com``, product endpoints under ``/v2/store/products``, OAuth 2.0 token URL
``https://transact.ti.com/v1/oauth/accesstoken``. It has not been run against the live service yet; the unit tests
replay answers shaped like the documented v2 payloads.

* Authentication: OAuth 2.0 client credentials. ``POST /v1/oauth/accesstoken`` with ``client_id``,
  ``client_secret`` and ``grant_type=client_credentials``; the answer is a bearer token (typically 3600 s).
* Lookup: ``GET /v2/store/products/{tiPartNumber}`` with optional ``currency`` query parameter returns one orderable
  part number (OPN) with live stock (``quantity``), tiered ``pricing`` (``priceBreaks`` with ``priceBreakQuantity``
  and ``price``), order terms (``minimumOrderQuantity``, ``standardPackQuantity``), packaging (``packageCarrier``),
  ``lifeCycle``, ``buyNowUrl``, compliance fields, and ``futureInventory`` forecasts. Because the lookup already
  carries stock and pricing, ``search_reads_offers`` is True so discovery needs no second call.
* Family search: ``GET /v2/store/products?gpn={mpn}&exclude-evms=true&page={n}&size={k}`` searches by Generic Part
  Number (GPN) when an exact OPN lookup found nothing, paging up to ``MAX_PAGES``.
* Offers: ``GET /v2/store/products/{sku}`` one OPN per call; HTTP 404 is left out, as the contract requires.
* Packaging: ``packageCarrier`` names TI's standard carrier (such as ``LARGE T&R`` or ``REEL`` with
  ``standardPackQuantity``), while TI Store sells from ``minimumOrderQuantity`` (often 1 piece). Setting
  ``standard_packaging`` lets Prism read cut-tape vs full-reel from the price breaks (``packaging_hints.sold_as``).
"""

from __future__ import annotations

from datetime import date, datetime
from typing import Any, Mapping, Sequence
from urllib.parse import quote

from app.services.supply.identity import match_key
from app.services.supply.models import Incoming, Offer, PartData, PartMatch, PriceBreak, https_link
from app.services.supply.providers import normalise
from app.services.supply.providers.base import (
    CAP_INCOMING,
    CAP_LIFECYCLE,
    CAP_OFFERS,
    CAP_SEARCH,
    CredentialField,
    NotFound,
    ProviderConfig,
    ProviderError,
    ProviderSpec,
)
from app.services.supply.providers.http import ClientCredentials, HttpProvider
from app.services.supply.providers.text_values import parse_count
from app.services.supply.providers.unrecognised import note
from app.services.supply.vocabulary import Lifecycle, Packaging

KEY = "ti"
MANUFACTURER = "Texas Instruments"
API_URL = "https://transact.ti.com/v2/store/products"
TOKEN_URL = "https://transact.ti.com/v1/oauth/accesstoken"
ALLOWED_HOSTS = ("transact.ti.com",)
TOKEN_MARGIN_SECONDS = 60
# Conservative pacing below TI's spike arrest; each gap is jittered around this (see pacing.py).
PACE_SECONDS = 0.5
MAX_MATCHES = 20
MAX_PAGES = 5

_LIFECYCLE = {
    "active": Lifecycle.ACTIVE,
    "nrnd": Lifecycle.NRND,
    "not recommended for new designs": Lifecycle.NRND,
    "last time buy": Lifecycle.LAST_TIME_BUY,
    "ltb": Lifecycle.LAST_TIME_BUY,
    "lifetime buy": Lifecycle.LAST_TIME_BUY,
    "obsolete": Lifecycle.OBSOLETE,
}
_HARMLESS_LIFECYCLE = frozenset({"preview", "new", "pre-production"})


class TiProvider(HttpProvider):
    def __init__(self, config: ProviderConfig, **transport: Any) -> None:
        super().__init__(config, hosts=ALLOWED_HOSTS, pace_seconds=PACE_SECONDS, **transport)
        client_id = config.credentials.get("client_id", "")
        client_secret = config.credentials.get("client_secret", "")
        self._currency = config.currency.strip().upper()
        self._token = ClientCredentials(
            TOKEN_URL,
            form={"client_id": client_id, "client_secret": client_secret},
            label="TI Store",
            default_life=3600,
            margin=TOKEN_MARGIN_SECONDS,
            missing="" if client_id and client_secret else "TI Store needs a client ID and a client secret",
        )

    # --- calls --------------------------------------------------------------

    def _headers(self, token: str) -> dict[str, str]:
        return {"Authorization": f"Bearer {token}", "Accept": "application/json"}

    def _params(self, extra: Mapping[str, str] | None = None) -> dict[str, str] | None:
        params: dict[str, str] = {}
        if self._currency:
            params["currency"] = self._currency
        if extra:
            params.update(extra)
        return params or None

    def _call(self, path: str = "", *, params: Mapping[str, str] | None = None) -> Any:
        return self.authorised(self._token, "GET", f"{API_URL}{path}", self._headers, params=params)

    def _product(self, opn: str) -> dict[str, Any] | None:
        try:
            answer = self._call(f"/{quote(opn, safe='')}", params=self._params())
        except NotFound:
            return None
        if not isinstance(answer, dict):
            raise ProviderError("TI Store answered with something other than an object")
        return answer

    # --- the contract ------------------------------------------------------

    def lookup_mpn(self, mpn: str, manufacturer: str | None = None) -> list[PartMatch]:
        # ``manufacturer`` is only a hint; TI Store only lists Texas Instruments orderable part numbers.
        number = mpn.strip()
        if not match_key(number):
            return []
        product = self._product(number)
        if product is None:
            return []
        match = _match(product, self._currency, self._clock())
        return [match] if match is not None else []

    def lookup_family(self, mpn: str) -> list[PartMatch]:
        """Search by Generic Part Number (GPN) when an exact OPN lookup found nothing."""

        number = mpn.strip()
        if not match_key(number):
            return []
        now = self._clock()
        matches: list[PartMatch] = []
        seen: set[str] = set()
        for page in range(MAX_PAGES):
            try:
                answer = self._call(
                    params=self._params({"gpn": number, "exclude-evms": "true", "page": str(page), "size": str(MAX_MATCHES)})
                )
            except NotFound:
                break
            items, total_pages = _page_items(answer)
            for item in items:
                match = _match(item, self._currency, now)
                if match is not None and match.sku not in seen:
                    seen.add(match.sku)
                    matches.append(match)
            if not items:
                break
            if total_pages is not None:
                if page + 1 >= total_pages:
                    break
            elif len(items) < MAX_MATCHES:
                break
        return matches

    def get_offers(self, skus: Sequence[str]) -> list[Offer]:
        offers: list[Offer] = []
        now = self._clock()
        for sku in dict.fromkeys(s.strip() for s in skus if s and s.strip()):
            product = self._product(sku)
            if product is None:
                continue
            offer = _offer(product, self._currency, now, fallback_sku=sku)
            if offer is not None:
                offers.append(offer)
        return offers

    def get_part_data(self, match: PartMatch) -> PartData:
        product = self._product(match.sku)
        if product is None:
            return PartData(match=match)
        return PartData(
            match=match,
            description=str(product.get("description") or match.description).strip(),
            datasheet_url=https_link(normalise.link(product.get("datasheetUrl"))),
            package_name=str(product.get("packageType") or "").strip(),
            category=str(product.get("category") or "").strip(),
            parameters=_parameters(product),
        )


# --- reading an answer -------------------------------------------------------


def _page_items(answer: Any) -> tuple[list[dict[str, Any]], int | None]:
    if isinstance(answer, list):
        return [item for item in answer if isinstance(item, dict)], 1
    if isinstance(answer, dict):
        raw = answer.get("content")
        if raw is None and answer.get("tiPartNumber"):
            return [answer], 1
        items = [item for item in (raw or []) if isinstance(item, dict)] if isinstance(raw, list) else []
        total = parse_count(answer.get("totalPages"))
        return items, total
    raise ProviderError("TI Store answered with something other than an object or list")


def _day(text: object) -> date | None:
    try:
        return date.fromisoformat(str(text or "")[:10])
    except ValueError:
        return None


def _lifecycle(product: Mapping[str, Any]) -> Lifecycle:
    raw = product.get("lifeCycle") if product.get("lifeCycle") is not None else product.get("lifecycle")
    status = str(raw or "").strip().lower()
    if not status:
        return Lifecycle.UNKNOWN
    if status in _LIFECYCLE:
        return _LIFECYCLE[status]
    if status not in _HARMLESS_LIFECYCLE:
        note(KEY, "lifecycle", status)
    return Lifecycle.UNKNOWN


def _packaging(product: Mapping[str, Any]) -> Packaging:
    carrier = str(product.get("packageCarrier") or "").strip()
    if not carrier:
        return Packaging.UNKNOWN
    lowered = carrier.lower()
    if "t&r" in lowered or "tape and reel" in lowered:
        return Packaging.TAPE_REEL
    if "waffle" in lowered:
        return Packaging.TRAY
    found = normalise.packaging_word(carrier)
    if found is Packaging.UNKNOWN:
        note(KEY, "package carrier", lowered)
    return found


def _pricing(product: Mapping[str, Any], preferred_currency: str) -> tuple[str, tuple[PriceBreak, ...]]:
    raw = product.get("pricing")
    entries = [raw] if isinstance(raw, dict) else [item for item in (raw or []) if isinstance(item, dict)]
    parsed: list[tuple[str, tuple[PriceBreak, ...]]] = []
    for entry in entries:
        currency = str(entry.get("currency") or "").strip().upper()
        if len(currency) != 3 or not currency.isalpha():
            continue
        tiers = entry.get("priceBreaks") or []
        breaks = normalise.price_breaks(
            (
                (
                    tier.get("priceBreakQuantity") if tier.get("priceBreakQuantity") is not None else tier.get("quantity"),
                    tier.get("price"),
                )
                for tier in tiers
                if isinstance(tier, dict)
            ),
            free=False,
        )
        if breaks:
            parsed.append((currency, breaks))
    if not parsed:
        return "", ()
    if preferred_currency:
        for currency, breaks in parsed:
            if currency == preferred_currency:
                return currency, breaks
    return parsed[0]


def _incoming(product: Mapping[str, Any]) -> tuple[Incoming, ...]:
    raw = product.get("futureInventory")
    entries = [raw] if isinstance(raw, dict) else [item for item in (raw or []) if isinstance(item, dict)]
    found: list[Incoming] = []
    for item in entries:
        qty = parse_count(item.get("forecastQuantity") if item.get("forecastQuantity") is not None else item.get("quantity"))
        if qty is None or qty < 1:
            continue
        expected = _day(item.get("forecastDate") if item.get("forecastDate") is not None else item.get("date"))
        found.append(Incoming(qty, expected))
    return tuple(found)


def _rohs(product: Mapping[str, Any]) -> bool | None:
    raw = product.get("rohs")
    if isinstance(raw, bool):
        return raw
    found = normalise.rohs_word(raw)
    if found is None and str(raw or "").strip():
        note(KEY, "RoHS wording", " ".join(str(raw).lower().split()))
    return found


def _facts(product: Mapping[str, Any]) -> tuple[tuple[str, str], ...]:
    rohs = product.get("rohs")
    rohs_text = "RoHS Compliant" if rohs is True else "Non-Compliant" if rohs is False else str(rohs or "").strip()
    pairs = [
        ("rohs_status", rohs_text),
        ("eccn", product.get("exportControlClassificationNumber") or product.get("eccn")),
        ("hts_us", product.get("htsCode")),
        ("origin_country", product.get("countryOfOrigin")),
    ]
    return tuple((name, str(value).strip()) for name, value in pairs if value is not None and str(value).strip())


def _parameters(product: Mapping[str, Any]) -> tuple[tuple[str, str], ...]:
    pairs = [
        ("Generic part number", product.get("genericPartNumber")),
        ("Package carrier", product.get("packageCarrier")),
        ("Pin count", product.get("pinCount")),
        ("Standard pack quantity", product.get("standardPackQuantity")),
        ("Order limit", product.get("limit")),
    ]
    return tuple((name, str(value).strip()) for name, value in pairs if value is not None and str(value).strip())


def _offer(product: Mapping[str, Any], preferred_currency: str, now: datetime, *, fallback_sku: str = "") -> Offer | None:
    sku = str(product.get("tiPartNumber") or fallback_sku).strip()
    if not sku:
        return None
    stock = max(parse_count(product.get("quantity")) or 0, 0)
    moq = max(parse_count(product.get("minimumOrderQuantity")) or 1, 1)
    packaging = _packaging(product)
    pack_qty = parse_count(product.get("standardPackQuantity"))
    currency, breaks = _pricing(product, preferred_currency)
    url = https_link(normalise.link(product.get("buyNowUrl")))
    datasheet = https_link(normalise.link(product.get("datasheetUrl")))
    return Offer(
        provider=KEY,
        sku=sku,
        mpn=sku,
        manufacturer=MANUFACTURER,
        stock=stock,
        fetched_at=now,
        incoming=_incoming(product),
        moq=moq,
        packaging=packaging,
        reel_size=pack_qty if packaging is Packaging.TAPE_REEL else None,
        price_breaks=breaks,
        currency=currency,
        lifecycle=_lifecycle(product),
        discontinued=bool(product.get("stopShip")),
        rohs=_rohs(product),
        product_url=url,
        datasheet_url=datasheet,
        facts=_facts(product),
    )


def _match(product: Mapping[str, Any], preferred_currency: str, now: datetime) -> PartMatch | None:
    sku = str(product.get("tiPartNumber") or "").strip()
    if not sku:
        return None
    offer = _offer(product, preferred_currency, now)
    return PartMatch(
        provider=KEY,
        sku=sku,
        mpn=sku,
        manufacturer=MANUFACTURER,
        description=str(product.get("description") or "").strip(),
        product_url=https_link(normalise.link(product.get("buyNowUrl"))),
        datasheet_url=https_link(normalise.link(product.get("datasheetUrl"))),
        parameters=_parameters(product),
        offer=offer,
    )


SPEC = ProviderSpec(
    key=KEY,
    label="TI Store",
    hosts=ALLOWED_HOSTS,
    limits_storage=True,
    capabilities=frozenset({CAP_SEARCH, CAP_OFFERS, CAP_LIFECYCLE, CAP_INCOMING}),
    max_batch=1,
    stock_pooling="separate",
    credential_fields=(
        CredentialField("client_id", "Client ID"),
        CredentialField("client_secret", "Client secret"),
    ),
    factory=lambda config: TiProvider(config),
    default_daily_budget=1000,
    search_reads_offers=True,
    standard_packaging=True,
)
