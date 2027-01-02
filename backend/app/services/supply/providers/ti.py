"""Texas Instruments Store: Inventory and Pricing API, version 2.

Written against TI's OpenAPI 3.0.3 specification ``TI store inventory and pricing API`` v2.0.0
(``inventory-pricing-api.yaml``) and ``order-api-authentication``: host ``transact.ti.com``, product endpoints under
``/v2/store/products``, OAuth 2.0 client-credentials token URL ``https://transact.ti.com/v1/oauth/accesstoken``.
Checked against the live service on 1 Jan 2027.

* Authentication: OAuth 2.0 client credentials. ``POST /v1/oauth/accesstoken`` with ``client_id``,
  ``client_secret`` and ``grant_type=client_credentials``; the answer is a bearer token (typically 3600 s).
* Lookup: ``GET /v2/store/products/{tiPartNumber}`` with optional ``currency`` query parameter returns one ``Product``
  (Orderable Part Number, URL-encoded so suffixes such as ``/NOPB`` become ``%2FNOPB``) with live stock
  (``quantity``), tiered ``pricing`` (``priceBreaks`` with ``priceBreakQuantity`` and ``price``), order terms
  (``minimumOrderQuantity``, ``standardPackQuantity``, ``limit``), packaging (``packageType``, ``packageCarrier``,
  ``customReel``), ``lifeCycle``, ``buyNowUrl``, trade compliance (``exportControlClassificationNumber``, ``htsCode``),
  and ``futureInventory`` forecasts. Because the lookup already carries stock and pricing, ``search_reads_offers`` is
  True so discovery needs no second call.
* Family search: ``GET /v2/store/products?gpn={mpn}&exclude-evms=true&page={n}&size={k}`` returns a ``ProductPage``
  (``content``, ``last``, ``totalPages``) for Generic Part Numbers (GPNs) when an exact OPN lookup found nothing,
  paging up to ``MAX_PAGES``.
* Offers: ``GET /v2/store/products/{sku}`` one OPN per call; HTTP 404 is left out, as the contract requires.
* Part numbers are matched by case: ``lm358dr`` is a 404, so the number is asked for in capitals.
* Packaging: ``packageCarrier`` is ``CUT TAPE``, ``TUBE``, ``TRAY`` or ``See ti.com``. The specification also shows the
  standard carrier (``Large T&R``) for a part sold from one piece; ``standard_packaging`` lets Prism read cut tape or a
  full reel from the price breaks there (``packaging_hints.sold_as``).
* ``packageType`` holds the part, pins, package and TI's package code: ``LM358D_8_SOIC_D``.
* ``limit`` is the most TI sells in one order, often 10 with hundreds in stock. The prices hold only up to it
  (``price_up_to``), so a larger order is not priced here. A limit of the whole stock says nothing the stock does not.
* Limits, as TI's "Response codes and rate limits" page gives them for ``/v2/store/products/``: 20 a second, 600 a minute,
  100,000 a day. The default budget is a tenth of that; 3,257 calls in one day went through on 1 Jan 2027.
* ``currency``: prices come in the currency asked for (INR included), or in USD when TI does not know it.
"""

from __future__ import annotations

import re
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
# Well below TI's 20 a second and 600 a minute; each gap is jittered around this (see pacing.py).
PACE_SECONDS = 0.5
# OpenAPI sizeParameter accepts 1..100 (default 20).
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
# TI says nothing about the carrier.
_NO_CARRIER = "see ti.com"
_PACKAGE_TYPE = re.compile(r"_\d+_(.+)_([A-Z0-9]+)$")
_LINEBREAKS = re.compile(r"[\r\n]+")


def _clean_opn(number: str) -> str:
    """A part number as TI finds it: in capitals, without line breaks (TI's v2 spec notes that %0A in a path causes a 404)."""

    return _LINEBREAKS.sub("", number).strip().upper()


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
        clean = _clean_opn(opn)
        if not clean:
            return None
        try:
            answer = self._call(f"/{quote(clean, safe='')}", params=self._params())
        except NotFound:
            return None
        if not isinstance(answer, dict):
            raise ProviderError("TI Store answered with something other than an object")
        return answer

    # --- the contract ------------------------------------------------------

    def lookup_mpn(self, mpn: str, manufacturer: str | None = None) -> list[PartMatch]:
        # ``manufacturer`` is only a hint; TI Store only lists Texas Instruments orderable part numbers.
        number = _clean_opn(mpn)
        if not match_key(number):
            return []
        product = self._product(number)
        if product is None:
            return []
        match = _match(product, self._currency, self._clock())
        return [match] if match is not None else []

    def lookup_family(self, mpn: str) -> list[PartMatch]:
        """Search by Generic Part Number (GPN) when an exact OPN lookup found nothing."""

        number = _clean_opn(mpn)
        if not match_key(number):
            return []
        now = self._clock()
        matches: list[PartMatch] = []
        seen: set[str] = set()
        for page in range(MAX_PAGES):
            try:
                answer = self._call(
                    params=self._params(
                        {"gpn": number, "exclude-evms": "true", "page": str(page), "size": str(MAX_MATCHES)}
                    )
                )
            except NotFound:
                break
            items, is_last, total_pages = _page_items(answer)
            for item in items:
                match = _match(item, self._currency, now)
                if match is not None and match.sku not in seen:
                    seen.add(match.sku)
                    matches.append(match)
            if not items or is_last:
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
        for sku in dict.fromkeys(_clean_opn(s) for s in skus if s and _clean_opn(s)):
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
            package_name=_package(product),
            parameters=_parameters(product),
        )


# --- reading an answer -------------------------------------------------------


def _page_items(answer: Any) -> tuple[list[dict[str, Any]], bool, int | None]:
    if not isinstance(answer, dict):
        raise ProviderError("TI Store answered with something other than a page object")
    raw = answer.get("content")
    if raw is None and answer.get("tiPartNumber"):
        return [answer], True, 1
    items = [item for item in (raw or []) if isinstance(item, dict)] if isinstance(raw, list) else []
    is_last = answer.get("last") is True
    total = parse_count(answer.get("totalPages"))
    return items, is_last, total


def _day(text: object) -> date | None:
    try:
        return date.fromisoformat(str(text or "")[:10])
    except ValueError:
        return None


def _lifecycle(product: Mapping[str, Any]) -> Lifecycle:
    status = str(product.get("lifeCycle") or "").strip().lower()
    if not status:
        return Lifecycle.UNKNOWN
    if status in _LIFECYCLE:
        return _LIFECYCLE[status]
    if status not in _HARMLESS_LIFECYCLE:
        note(KEY, "lifecycle", status)
    return Lifecycle.UNKNOWN


def _package(product: Mapping[str, Any]) -> str:
    """``SOIC (D)`` from ``LM358D_8_SOIC_D``; anything else as TI writes it."""

    text = str(product.get("packageType") or "").strip()
    found = _PACKAGE_TYPE.search(text)
    return f"{found[1]} ({found[2]})" if found else text


def _order_limit(product: Mapping[str, Any], stock: int) -> int | None:
    """The most TI sells in one order, when that is less than what it has."""

    limit = parse_count(product.get("limit"))
    return limit if limit is not None and 0 < limit < stock else None


def _packaging(product: Mapping[str, Any]) -> Packaging:
    carrier = str(product.get("packageCarrier") or "").strip()
    if not carrier or carrier.lower() == _NO_CARRIER:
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
    entries = [item for item in (raw or []) if isinstance(item, dict)] if isinstance(raw, list) else []
    parsed: list[tuple[str, tuple[PriceBreak, ...]]] = []
    for entry in entries:
        currency = str(entry.get("currency") or "").strip().upper()
        if len(currency) != 3 or not currency.isalpha():
            continue
        tiers = entry.get("priceBreaks") or []
        breaks = normalise.price_breaks(
            (
                (tier.get("priceBreakQuantity"), tier.get("price"))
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
    entries = [item for item in (raw or []) if isinstance(item, dict)] if isinstance(raw, list) else []
    found: list[Incoming] = []
    for item in entries:
        # TI's schema documents that forecastQuantity may be null when the estimated quantity is unknown.
        qty = parse_count(item.get("forecastQuantity"))
        if qty is None or qty < 1:
            continue
        found.append(Incoming(qty, _day(item.get("forecastDate"))))
    return tuple(found)


def _facts(product: Mapping[str, Any]) -> tuple[tuple[str, str], ...]:
    pairs = [
        ("eccn", product.get("exportControlClassificationNumber")),
        ("hts_us", product.get("htsCode")),
    ]
    return tuple((name, str(value).strip()) for name, value in pairs if value is not None and str(value).strip())


def _parameters(product: Mapping[str, Any]) -> tuple[tuple[str, str], ...]:
    custom_reel = product.get("customReel")
    pairs = [
        ("Generic part number", product.get("genericPartNumber")),
        ("Package type", _package(product)),
        ("Package carrier", product.get("packageCarrier")),
        ("Pin count", product.get("pinCount")),
        ("Standard pack quantity", product.get("standardPackQuantity")),
        ("Order limit", product.get("limit")),
        ("Custom reel available", "Yes" if custom_reel is True else "No" if custom_reel is False else None),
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
    limit = _order_limit(product, stock)
    if limit is not None:
        breaks = tuple(brk for brk in breaks if brk.quantity <= limit)
    url = https_link(normalise.link(product.get("buyNowUrl")))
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
        price_up_to=limit if breaks else None,
        currency=currency if breaks else "",
        lifecycle=_lifecycle(product),
        product_url=url,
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
        parameters=_parameters(product),
        offer=offer,
    )


SPEC = ProviderSpec(
    key=KEY,
    label="TI Store",
    makers=(MANUFACTURER,),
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
    default_daily_budget=10_000,
    search_reads_offers=True,
    standard_packaging=True,
)
