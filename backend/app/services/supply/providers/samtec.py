"""Samtec Direct: Catalog (v3), Pricing (v1), and Lead Time (v1) APIs.

Written against Samtec's published OpenAPI specifications and Developer Portal
(https://developer.samtec.com/docs/getting-started/):

* ``Catalog`` v3 (``https://api.samtec.com/catalog/v3/swagger.json``)
* ``Pricing`` v1 (``https://api.samtec.com/pricing/v1/swagger.json``)
* ``Lead Time`` v1 (``https://api.samtec.com/leadtime/v1/swagger.json``)

Authentication & headers (every API on ``api.samtec.com``):
* ``Authorization: Bearer <jwt>`` — long-lived JWT provisioned via Samtec onboarding
  (``apionboarding@samtec.com``).
* ``client-app-name`` — required header, 3 to 100 characters identifying the caller.
* Rate limit: 1,000 requests/second across all APIs; HTTP 429 on excess.

How lookups work:
* ``lookup_mpn`` calls ``GET https://api.samtec.com/catalog/v3/{part}`` (one call).
  ``CatalogPartV3`` already carries ``stockQuantity``, tiered ``price`` and
  ``customerBookPrice``, ``currency``, ``minimumOrderQuantity``, ``packaging``,
  ``standardLeadDays``, ``lifecycleStatus``, ``nonCancellableNonReturnable``,
  ``environmentalCompliance``, ``additionalDocuments``, ``eccnCategory``, ``htsNumber``,
  ``probableCountryOfOrigin``, ``reserve``, ``buyNowUrl``, ``models``, and ``mates``.
  Because search returns the full offer, ``search_reads_offers`` is True.
* ``lookup_family`` (``FamilySearch``) calls ``GET https://api.samtec.com/catalog/v3/search``
  with ``fullResponse=true`` when an exact part lookup finds nothing.
* ``check_connection`` (``ConnectionCheck``) calls ``GET /catalog/v3/TSW-110-08-T-D``
  (Samtec's canonical docs part) rather than Prism's generic ``LM358DR`` sample.
* Opportunistic enrichment (0 extra calls when Catalog already answers):
  - When ``CatalogPartV3`` has empty ``customerBookPrice`` and ``price``, the adapter
    queries ``GET /pricing/v1/customerpricing/{part}`` once for contract/book pricing.
  - When ``CatalogPartV3`` omits ``standardLeadDays`` for a part that is out of stock, the adapter queries
    ``GET /leadtime/v1/scheduling/{part}?quantity={moq}`` for ``businessDaysToShip``.
  - If the provisioned JWT lacks claims for Pricing or Lead Time (HTTP 403), that
    optional enrichment disables itself for the session without failing the connector.
* Currencies: Samtec's Catalog and Pricing APIs accept ``USD``, ``EUR``, ``GBP``, ``CNY``
  via ``isoCurrencyCode`` and return HTTP 400 for other codes (e.g. ``INR``). When the
  connector names an unsupported currency, ``USD`` is requested so Prism's FX conversion
  can price BOMs in the workspace currency.
* HTTP 400: how Catalog answers a part number that is not Samtec's, or not a valid one.
* ``standardLeadDays`` of -1 means Samtec cannot calculate a lead time; the Lead Time API answers the same.
* ``minimumOrderQuantity`` can be 1 for a full-reel part (``-FR``) whose first price tier is the reel; Samtec has no
  price below that tier, so it is the minimum.
* ``buyNowUrl`` ends in tracking parameters that name the customer the token belongs to, and can hold a space. They are dropped.
* HTTP 204: Both Catalog ``/v3/{part}`` and Lead Time ``/v1/scheduling/{part}`` answer
  ``204 No Content`` when a part is unknown or unscheduled; the adapter reads raw
  responses so ``204`` is treated cleanly as no result rather than invalid JSON.
"""

from __future__ import annotations

import re
from datetime import datetime
from typing import Any, Mapping, Sequence
from urllib.parse import quote

from app.services.supply import facts as supply_facts
from app.services.supply.models import Offer, PartData, PartMatch, PriceBreak, https_link
from app.services.supply.providers import normalise, packaging_hints
from app.services.supply.providers.base import (
    CAP_LIFECYCLE,
    CAP_OFFERS,
    CAP_PARAMETRICS,
    CAP_SEARCH,
    AuthError,
    CredentialField,
    NotFound,
    ProviderConfig,
    ProviderError,
    ProviderSpec,
)
from app.services.supply.providers.http import HttpProvider
from app.services.supply.providers.text_values import parse_count
from app.services.supply.providers.unrecognised import note
from app.services.supply.vocabulary import Lifecycle, Packaging

KEY = "samtec"
MANUFACTURER = "Samtec"
ALLOWED_HOSTS = ("api.samtec.com",)
CATALOG_URL = "https://api.samtec.com/catalog/v3"
PRICING_URL = "https://api.samtec.com/pricing/v1/customerpricing"
LEADTIME_URL = "https://api.samtec.com/leadtime/v1/scheduling"
# Canonical example part from developer.samtec.com/docs/getting-started/authentication/
CHECK_PART = "TSW-110-08-T-D"

# Samtec's published limit is 1,000 req/s; 0.5 s is a polite background pace (jittered 0.375..0.75 s).
PACE_SECONDS = 0.5
MAX_SEARCH_RESULTS = 20
SUPPORTED_CURRENCIES = frozenset({"USD", "EUR", "GBP", "CNY"})
MIN_APP_NAME_LEN = 3
MAX_APP_NAME_LEN = 100

_LIFECYCLE = {
    "production": Lifecycle.ACTIVE,
    "active": Lifecycle.ACTIVE,
    "not recommended for new designs": Lifecycle.NRND,
    "nrnd": Lifecycle.NRND,
    "obsolete": Lifecycle.OBSOLETE,
}
_HARMLESS_LIFECYCLE = frozenset({"pre-release", "prerelease", "pre release"})
# Not a count: Samtec cannot calculate a lead time.
_NO_LEAD_TIME = -1
_LINEBREAKS = re.compile(r"[\r\n]+")
_BEARER_PREFIX = re.compile(r"^bearer\s+", re.IGNORECASE)


def _clean_part(number: str) -> str:
    return _LINEBREAKS.sub("", number).strip()


def _normalize_token(raw: str) -> str:
    return _BEARER_PREFIX.sub("", (raw or "").strip()).strip()


def _requested_currency(raw: str) -> str:
    code = (raw or "").strip().upper()
    return code if code in SUPPORTED_CURRENCIES else "USD"


class _Rejected(ProviderError):
    """Samtec refused the request itself (HTTP 400): the part number is not one of its own, or not a valid one."""


class SamtecProvider(HttpProvider):
    def __init__(self, config: ProviderConfig, **transport: Any) -> None:
        super().__init__(config, hosts=ALLOWED_HOSTS, pace_seconds=PACE_SECONDS, **transport)
        self._token = _normalize_token(config.credentials.get("bearer_token", ""))
        self._app_name = (config.credentials.get("client_app_name") or "").strip()
        self._currency = _requested_currency(config.currency)
        # Optional enrichment APIs; auto-disabled if the token lacks claims (403) for them.
        self._pricing_allowed = True
        self._leadtime_allowed = True

    # --- HTTP helpers -------------------------------------------------

    def _headers(self) -> dict[str, str]:
        if not self._token:
            raise AuthError("Samtec needs a bearer token")
        if not (MIN_APP_NAME_LEN <= len(self._app_name) <= MAX_APP_NAME_LEN):
            raise AuthError(
                f"Samtec client-app-name must be {MIN_APP_NAME_LEN} to {MAX_APP_NAME_LEN} characters"
            )
        return {
            "Authorization": f"Bearer {self._token}",
            "client-app-name": self._app_name,
        }

    def _get_json(
        self,
        url: str,
        *,
        params: Mapping[str, str] | None = None,
        paced: bool = True,
    ) -> Any:
        """GET JSON, returning ``None`` on HTTP 204 No Content or an empty body."""

        headers = self._headers()
        if paced:
            self._pacer.wait()
        self.calls += 1
        try:
            response = self._client.request("GET", url, params=params, headers=headers)
        except ProviderError as exc:
            if type(exc) is ProviderError:
                raise _Rejected(str(exc)) from None
            raise
        if response.status == 204 or not response.body.strip():
            return None
        return response.json()

    def _fetch_catalog_part(self, part: str) -> Mapping[str, Any] | None:
        encoded = quote(part, safe="")
        try:
            payload = self._get_json(
                f"{CATALOG_URL}/{encoded}",
                params={"isoCurrencyCode": self._currency},
            )
        except (NotFound, _Rejected):
            return None
        return payload if isinstance(payload, Mapping) else None

    def _fetch_customer_pricing(self, part: str, moq: int) -> tuple[str, tuple[PriceBreak, ...]]:
        """Optional Pricing v1 fallback when Catalog v3 returns no price breaks."""

        if not self._pricing_allowed:
            return "", ()
        encoded = quote(part, safe="")
        try:
            payload = self._get_json(
                f"{PRICING_URL}/{encoded}",
                params={
                    "quantity": str(max(moq, 1)),
                    "isoCurrencyCode": self._currency,
                },
            )
        except AuthError:
            self._pricing_allowed = False
            return "", ()
        except (NotFound, _Rejected):
            # 400 happens for CM accounts without oemPart/customerName or non-quoteable parts.
            return "", ()
        if not isinstance(payload, Mapping):
            return "", ()
        return _parse_customer_pricing(payload, self._currency)

    def _fetch_lead_days(self, part: str, moq: int) -> int | None:
        """Optional Lead Time v1 fallback when Catalog v3 omits standardLeadDays."""

        if not self._leadtime_allowed:
            return None
        encoded = quote(part, safe="")
        try:
            payload = self._get_json(
                f"{LEADTIME_URL}/{encoded}",
                params={"quantity": str(max(moq, 1))},
            )
        except AuthError:
            self._leadtime_allowed = False
            return None
        except (NotFound, _Rejected):
            return None
        if not isinstance(payload, Mapping):
            return None
        # Lead Time API can return HTTP 200 with error.code in {1, 2, 3} and null businessDaysToShip.
        if payload.get("error") is not None:
            return None
        days = parse_count(payload.get("businessDaysToShip"))
        return days if days is not None and days >= 0 else None

    def _enrich_and_build_offer(
        self,
        item: Mapping[str, Any],
        now: datetime,
        *,
        fallback_sku: str = "",
        allow_enrichment: bool = True,
    ) -> Offer | None:
        sku = str(item.get("part") or fallback_sku).strip()
        if not sku:
            return None
        moq = max(parse_count(item.get("minimumOrderQuantity")) or 1, 1)
        currency, breaks = _catalog_pricing(item, self._currency)
        if allow_enrichment and not breaks:
            currency, breaks = self._fetch_customer_pricing(sku, moq)
        if breaks:
            moq = max(moq, breaks[0].quantity)
        lead_days = None
        if _stock(item) < moq:
            stated = item.get("standardLeadDays")
            lead_days = parse_count(stated) if stated != _NO_LEAD_TIME else None
            if allow_enrichment and stated is None:
                lead_days = self._fetch_lead_days(sku, moq)
        return _build_offer(
            item,
            now,
            fallback_sku=sku,
            currency=currency,
            breaks=breaks,
            moq=moq,
            lead_days=lead_days,
        )

    # --- SupplyProvider / ConnectionCheck / FamilySearch --------------

    def check_connection(self) -> None:
        """Verify credentials and Catalog API claims with Samtec's canonical example part."""

        self._get_json(
            f"{CATALOG_URL}/{quote(CHECK_PART, safe='')}",
            params={"isoCurrencyCode": self._currency},
            paced=False,
        )

    def lookup_mpn(self, mpn: str, manufacturer: str | None = None) -> list[PartMatch]:
        _ = manufacturer
        query = _clean_part(mpn)
        if not query:
            return []
        item = self._fetch_catalog_part(query)
        if item is None:
            return []
        now = self._clock()
        offer = self._enrich_and_build_offer(item, now, fallback_sku=query)
        match = _match(item, offer=offer)
        return [match] if match is not None else []

    def lookup_family(self, mpn: str) -> list[PartMatch]:
        """Prefix/family search via ``GET /catalog/v3/search`` with full part records."""

        query = _clean_part(mpn)
        if not query:
            return []
        try:
            payload = self._get_json(
                f"{CATALOG_URL}/search",
                params={
                    "query": query,
                    "resultCount": str(MAX_SEARCH_RESULTS),
                    "fullResponse": "true",
                    "isoCurrencyCode": self._currency,
                },
            )
        except (NotFound, _Rejected):
            return []
        if not isinstance(payload, list):
            return []
        now = self._clock()
        matches: list[PartMatch] = []
        seen: set[str] = set()
        for item in payload:
            if not isinstance(item, Mapping):
                continue
            # Family search may return many candidates; avoid per-candidate Pricing/Lead Time fan-out here.
            offer = self._enrich_and_build_offer(item, now, allow_enrichment=False)
            match = _match(item, offer=offer)
            if match is None or match.sku in seen:
                continue
            seen.add(match.sku)
            matches.append(match)
        return matches

    def get_offers(self, skus: Sequence[str]) -> list[Offer]:
        cleaned = [_clean_part(sku) for sku in skus if _clean_part(sku)]
        if not cleaned:
            return []
        offers: list[Offer] = []
        for sku in cleaned:
            item = self._fetch_catalog_part(sku)
            if item is None:
                continue
            offer = self._enrich_and_build_offer(item, self._clock(), fallback_sku=sku)
            if offer is not None:
                offers.append(offer)
        return offers

    def get_part_data(self, match: PartMatch) -> PartData:
        sku = _clean_part(match.sku or match.mpn)
        item = self._fetch_catalog_part(sku) if sku else None
        if item is None:
            return PartData(
                match=match,
                description=match.description,
                datasheet_url=match.datasheet_url,
                parameters=match.parameters,
            )
        return PartData(
            match=match,
            description=str(item.get("description") or match.description).strip(),
            datasheet_url=_datasheet_url(item) or match.datasheet_url,
            package_name=_packaging_name(item),
            category=str(item.get("series") or "").strip(),
            parameters=_parameters(item),
        )


# --- Mapping helpers --------------------------------------------------


def _lifecycle(item: Mapping[str, Any]) -> Lifecycle:
    raw = str(item.get("lifecycleStatus") or "").strip()
    if not raw:
        return Lifecycle.UNKNOWN
    lowered = raw.lower()
    mapped = _LIFECYCLE.get(lowered)
    if mapped is not None:
        return mapped
    if lowered not in _HARMLESS_LIFECYCLE:
        note(KEY, "lifecycle", raw)
    return Lifecycle.UNKNOWN


def _packaging_name(item: Mapping[str, Any]) -> str:
    pkg = item.get("packaging")
    if isinstance(pkg, Mapping):
        return str(pkg.get("description") or "").strip()
    return ""


def _packaging_terms(item: Mapping[str, Any], moq: int) -> tuple[Packaging, int, int | None, bool]:
    """Return ``(packaging, order_multiple, reel_size, packaging_inferred)``."""

    pkg = item.get("packaging")
    if not isinstance(pkg, Mapping):
        return Packaging.UNKNOWN, 1, None, False
    desc = str(pkg.get("description") or "").strip()
    parsed = packaging_hints.from_text(desc) if desc else Packaging.UNKNOWN
    std_qty = parse_count(pkg.get("standardQuantity"))
    full_inc = bool(pkg.get("fullIncrementRequired"))
    order_multiple = std_qty if (full_inc and std_qty is not None and std_qty >= 1) else 1

    if parsed is Packaging.TAPE_REEL:
        if full_inc:
            return Packaging.TAPE_REEL, order_multiple, std_qty if (std_qty and std_qty >= 1) else None, False
        if std_qty is not None and std_qty > 1 and moq < std_qty:
            # Samtec explicitly allows non-full-increment orders below the reel size: pieces come off a reel as cut tape.
            return Packaging.CUT_TAPE, 1, std_qty, False
        return Packaging.TAPE_REEL, order_multiple, std_qty if (std_qty and std_qty >= 1) else None, False

    return parsed, order_multiple, None, False


def _catalog_pricing(item: Mapping[str, Any], fallback_currency: str) -> tuple[str, tuple[PriceBreak, ...]]:
    """Read price breaks from ``CatalogPartV3`` (preferring ``customerBookPrice`` over list ``price``)."""

    currency = str(item.get("currency") or fallback_currency).strip().upper()
    if len(currency) != 3 or not currency.isalpha():
        currency = fallback_currency
    for key in ("customerBookPrice", "price"):
        raw = item.get(key)
        if not isinstance(raw, list) or not raw:
            continue
        breaks = normalise.price_breaks(
            (
                (tier.get("minimumQuantity"), tier.get("price"))
                for tier in raw
                if isinstance(tier, Mapping)
            ),
            free=False,
        )
        if breaks:
            return currency, breaks
    return "", ()


def _parse_break_map(entries: object) -> tuple[PriceBreak, ...]:
    """Parse Samtec Pricing v1 break objects (either ``{minimumQuantity, price}`` or ``{qty: price}`` maps)."""

    pairs: list[tuple[object, object]] = []
    if isinstance(entries, list):
        for entry in entries:
            if not isinstance(entry, Mapping):
                continue
            if "minimumQuantity" in entry or "quantity" in entry:
                qty = entry.get("minimumQuantity") if "minimumQuantity" in entry else entry.get("quantity")
                price = entry.get("price") if "price" in entry else entry.get("unitPrice")
                pairs.append((qty, price))
            else:
                for key, val in entry.items():
                    if str(key).strip().isdigit():
                        pairs.append((key, val))
    elif isinstance(entries, Mapping):
        for key, val in entries.items():
            if str(key).strip().isdigit():
                pairs.append((key, val))
    return normalise.price_breaks(pairs, free=False)


def _parse_customer_pricing(
    payload: Mapping[str, Any],
    fallback_currency: str,
) -> tuple[str, tuple[PriceBreak, ...]]:
    """Extract price breaks from Samtec Pricing v1 ``ClientResponseV1``."""

    currency = str(payload.get("isoCurrencyCode") or fallback_currency).strip().upper()
    if len(currency) != 3 or not currency.isalpha():
        currency = fallback_currency

    prices = payload.get("prices")
    if isinstance(prices, list):
        for entry in prices:
            if not isinstance(entry, Mapping):
                continue
            contract = entry.get("contract")
            if isinstance(contract, Mapping):
                breaks = _parse_break_map(contract.get("priceBreaks"))
                if breaks:
                    return currency, breaks
            suggested = entry.get("suggestedPrice")
            if suggested is not None:
                qty = max(parse_count(entry.get("minimumOrderQuantity")) or 1, 1)
                breaks = normalise.price_breaks([(qty, suggested)], free=False)
                if breaks:
                    return currency, breaks

    book = payload.get("bookPrice")
    if isinstance(book, Mapping):
        for subkey in ("oem", "distributor"):
            breaks = _parse_break_map(book.get(subkey))
            if breaks:
                return currency, breaks
        breaks = _parse_break_map(book)
        if breaks:
            return currency, breaks

    return "", ()


def _compliance(item: Mapping[str, Any]) -> tuple[bool | None, bool | None, list[tuple[str, str]]]:
    """Extract RoHS, REACH, and compliance facts from ``environmentalCompliance``."""

    raw = item.get("environmentalCompliance")
    entries = [e for e in raw if isinstance(e, Mapping)] if isinstance(raw, list) else []
    rohs: bool | None = None
    reach_affected: bool | None = None
    fact_pairs: list[tuple[str, str]] = []

    for entry in entries:
        reg = str(entry.get("regulationName") or "").strip()
        result = str(entry.get("result") or "").strip()
        if not reg or not result:
            continue
        reg_low = reg.lower()
        if "rohs" in reg_low and rohs is None:
            fact_pairs.append(("rohs_status", f"{reg}: {result}"))
            cls = supply_facts.rohs_class(result)
            if cls in ("compliant", "compliant_exemption"):
                rohs = True
            elif cls == "not_compliant":
                rohs = False
        elif "reach" in reg_low and reach_affected is None:
            fact_pairs.append(("reach_status", f"{reg}: {result}"))
            cls = supply_facts.reach_class(result)
            if cls == "affected":
                reach_affected = True
            elif cls == "unaffected":
                reach_affected = False
            else:
                low_res = result.lower()
                if "compliant" in low_res or "no svhc" in low_res or "free" in low_res:
                    reach_affected = False
                elif "contains" in low_res or "svhc" in low_res:
                    reach_affected = True
    return rohs, reach_affected, fact_pairs


def _stock(item: Mapping[str, Any]) -> int:
    return max(parse_count(item.get("stockQuantity")) or 0, 0)


def _product_url(item: Mapping[str, Any]) -> str:
    """The part's page, without the tracking parameters that name the customer."""

    return https_link(normalise.link(item.get("buyNowUrl")).partition("?")[0])


def _datasheet_url(item: Mapping[str, Any]) -> str:
    """Pick the best English catalog page / product specification link from ``additionalDocuments``."""

    raw = item.get("additionalDocuments")
    if not isinstance(raw, list):
        return ""
    scored: list[tuple[int, str]] = []
    for doc in raw:
        if not isinstance(doc, Mapping):
            continue
        url = https_link(normalise.link(doc.get("path")))
        if not url:
            continue
        lang = str(doc.get("languageISO") or "").strip().lower()
        kind = " ".join(
            str(doc.get(field) or "").strip().lower()
            for field in ("type", "typeFull", "description")
        )
        score = 0
        if not lang or lang.startswith("en"):
            score += 10
        if "catalog" in kind or "datasheet" in kind:
            score += 5
        elif "product specification" in kind or "technical" in kind or "print" in kind:
            score += 3
        if url.lower().endswith(".pdf"):
            score += 1
        scored.append((score, url))
    if not scored:
        return ""
    scored.sort(key=lambda pair: pair[0], reverse=True)
    return scored[0][1]


def _facts(item: Mapping[str, Any], compliance_facts: Sequence[tuple[str, str]]) -> tuple[tuple[str, str], ...]:
    pairs: list[tuple[str, str]] = list(compliance_facts)
    if item.get("eccnCategory"):
        pairs.append(("eccn", str(item["eccnCategory"]).strip()))
    if item.get("htsNumber"):
        pairs.append(("hts_us", str(item["htsNumber"]).strip()))
    if item.get("probableCountryOfOrigin"):
        pairs.append(("origin_country", str(item["probableCountryOfOrigin"]).strip()))
    if item.get("nonCancellableNonReturnable") is True:
        pairs.append(("ncnr", "Yes"))
    elif item.get("nonCancellableNonReturnable") is False:
        pairs.append(("ncnr", "No"))
    if item.get("reserve") is True:
        pairs.append(("normally_stocking", "Yes"))
    return tuple((name, value) for name, value in pairs if value)


def _parameters(item: Mapping[str, Any]) -> tuple[tuple[str, str], ...]:
    pkg = item.get("packaging") if isinstance(item.get("packaging"), Mapping) else {}
    mates_raw = item.get("mates")
    mate_names = [
        str(m.get("mate")).strip()
        for m in (mates_raw if isinstance(mates_raw, list) else [])
        if isinstance(m, Mapping) and str(m.get("mate") or "").strip()
    ]
    models_raw = item.get("models")
    model_types = sorted({
        str(m.get("modelType")).strip()
        for m in (models_raw if isinstance(models_raw, list) else [])
        if isinstance(m, Mapping) and str(m.get("modelType") or "").strip()
    })
    pairs = [
        ("Series", item.get("series")),
        ("Series with option", item.get("seriesWithOption")),
        ("Packaging", pkg.get("description") if isinstance(pkg, Mapping) else None),
        ("Standard pack quantity", pkg.get("standardQuantity") if isinstance(pkg, Mapping) else None),
        ("Samtec Reserve", "Yes" if item.get("reserve") is True else None),
        ("Mating series", ", ".join(mate_names[:10]) if mate_names else None),
        ("Available CAD models", ", ".join(model_types) if model_types else None),
    ]
    return tuple((name, str(value).strip()) for name, value in pairs if value is not None and str(value).strip())


def _build_offer(
    item: Mapping[str, Any],
    now: datetime,
    *,
    fallback_sku: str,
    currency: str,
    breaks: tuple[PriceBreak, ...],
    moq: int,
    lead_days: int | None,
) -> Offer | None:
    sku = str(item.get("part") or fallback_sku).strip()
    if not sku:
        return None
    packaging, order_multiple, reel_size, inferred = _packaging_terms(item, moq)
    rohs, reach_affected, compliance_facts = _compliance(item)
    return Offer(
        provider=KEY,
        sku=sku,
        mpn=sku,
        manufacturer=MANUFACTURER,
        stock=_stock(item),
        fetched_at=now,
        moq=moq,
        order_multiple=order_multiple,
        packaging=packaging,
        reel_size=reel_size,
        packaging_inferred=inferred,
        price_breaks=breaks,
        currency=currency if breaks else "",
        lead_time_days=lead_days,
        lifecycle=_lifecycle(item),
        rohs=rohs,
        reach_affected=reach_affected,
        product_url=_product_url(item),
        datasheet_url=_datasheet_url(item),
        facts=_facts(item, compliance_facts),
    )


def _match(item: Mapping[str, Any], *, offer: Offer | None) -> PartMatch | None:
    sku = str(item.get("part") or "").strip()
    if not sku:
        return None
    return PartMatch(
        provider=KEY,
        sku=sku,
        mpn=sku,
        manufacturer=MANUFACTURER,
        description=str(item.get("description") or "").strip(),
        product_url=_product_url(item),
        datasheet_url=_datasheet_url(item),
        parameters=_parameters(item),
        offer=offer,
    )


SPEC = ProviderSpec(
    key=KEY,
    label="Samtec",
    makers=(MANUFACTURER,),
    hosts=ALLOWED_HOSTS,
    limits_storage=True,
    capabilities=frozenset({CAP_SEARCH, CAP_OFFERS, CAP_LIFECYCLE, CAP_PARAMETRICS}),
    max_batch=1,
    stock_pooling="separate",
    credential_fields=(
        CredentialField("bearer_token", "Bearer token"),
        CredentialField("client_app_name", "Client app name", secret=False),
    ),
    factory=lambda config: SamtecProvider(config),
    default_daily_budget=1000,
    search_reads_offers=True,
    guesses_packaging=False,
)
