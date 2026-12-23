"""TrustedParts.com (ECIA): Inventory API v2 (authorized multi-distributor aggregator).

Written against TrustedParts.com's published OpenAPI specification
(``https://api.trustedparts.com/swagger/inventory-api-v2/swagger.json``, v2.0)
and documentation (``https://www.trustedparts.com/en/docs/api/trustedparts-api``).

* Endpoint: ``POST https://api.trustedparts.com/v2/search``.
* Authentication: ``X-Api-Key: <apiKey>`` header (``CompanyId`` in the JSON body is
  marked deprecated and optional in the v2.0 spec, so only ``api_key`` is required).
* Batching: up to 50 part numbers per ``POST /v2/search`` call via ``Queries``
  (``ExactMatch: true`` for multi-part batches; ``ExactMatch: false`` for single-part
  ``FamilySearch``). Each search already carries stock, pricing, packaging, and RoHS,
  so ``search_reads_offers = True`` and ``groups_by_part = True``.
* Playing nicely with direct connectors (zero double-counting):
  TrustedParts aggregates authorized distributors (DigiKey, Mouser, element14/Farnell/
  Newark, Arrow, Avnet, TME, TI, Samtec, TTI, Future, Master, Rochester, etc.).
  Every connector in Prism writes only to its own ``connector_id`` — TrustedParts never
  overwrites rows owned by direct connectors. To prevent double-counting stock, seller
  counts, and BOM health scores across connectors, ``ConnectorService.load_provider``
  passes ``config.active_providers`` (the other enabled, unpaused direct providers in
  this workspace). Any TrustedParts distributor belonging to an active direct provider
  is automatically skipped here:
  - While Arrow / Avnet / TI / Samtec are NOT yet connected directly, TrustedParts
    bridges the gap with live authorized stock & pricing from them plus TTI, Future,
    Master, Rochester, etc.
  - The moment a direct connector (e.g. Arrow or element14) is enabled, TrustedParts
    automatically stops returning that distributor's listings so the direct connector
    remains the sole authoritative source of truth.
  - Within TrustedParts itself, ``stock_pooling = "pooled"`` takes the conservative
    maximum stock across remaining non-overlapping authorized distributors while
    exposing every individual distributor's price breaks, MOQ, and buy URL so Prism's
    price picker still finds the cheapest authorized offer.
* SKU format: ``{partNumber}|{distributorId}|{distributorPartNumber}`` so ``get_offers``
  can batch-fetch up to 50 parts in one call and match each distributor line back to
  its exact listing.
"""

from __future__ import annotations

import re
from datetime import datetime
from typing import Any, Mapping, Sequence

from app.services.supply import facts as supply_facts
from app.services.supply.http_client import USER_AGENT
from app.services.supply.identity import match_key
from app.services.supply.models import Offer, PartData, PartMatch, PriceBreak, https_link
from app.services.supply.providers import normalise, packaging_hints
from app.services.supply.providers.base import (
    CAP_BATCH,
    CAP_LIFECYCLE,
    CAP_OFFERS,
    CAP_PARAMETRICS,
    CAP_SEARCH,
    AuthError,
    CredentialField,
    ProviderConfig,
    ProviderError,
    ProviderSpec,
    RateLimited,
)
from app.services.supply.providers.http import HttpProvider
from app.services.supply.providers.text_values import parse_count
from app.services.supply.vocabulary import Lifecycle, Packaging

KEY = "trustedparts"
SEARCH_URL = "https://api.trustedparts.com/v2/search"
ALLOWED_HOSTS = ("api.trustedparts.com",)
# TrustedParts hard limit: 50 SearchQuery items per POST /v2/search request.
MAX_PARTS = 50
MIN_TOKEN_LEN = 2
MAX_TOKEN_LEN = 100
# Soft live rate limit is ~2,000 req/hr (~0.55 req/s); 2.0 s target keeps every call live rather than falling back to cache.
PACE_SECONDS = 2.0
SEPARATOR = "|"
CHECK_MPN = "LM358DR"

# Two-letter ISO country codes (optional storefront; empty lets TrustedParts geolocate).
STOREFRONTS = (
    "IN", "US", "GB", "DE", "CA", "FR", "IT", "NL", "PL", "ES", "SE", "CH",
    "JP", "SG", "AU", "KR", "TW", "CN", "HK", "IL", "MX", "BR",
)

# Canonical mapping from TrustedParts authorized distributor names to native Prism provider keys.
# Used to suppress duplicate offers whenever the workspace already has an active direct connector.
_EXACT_DISTRIBUTOR_PROVIDER: Mapping[str, str] = {
    "digikey": "digikey",
    "digi-key": "digikey",
    "digi key": "digikey",
    "digikey electronics": "digikey",
    "digi-key electronics": "digikey",
    "mouser": "mouser",
    "mouser electronics": "mouser",
    "farnell": "farnell",
    "newark": "farnell",
    "element14": "farnell",
    "premier farnell": "farnell",
    "cpc": "farnell",
    "arrow": "arrow",
    "arrow electronics": "arrow",
    "verical": "arrow",
    "avnet": "avnet",
    "ebv": "avnet",
    "ebv elektronik": "avnet",
    "tme": "tme",
    "transfer multisort elektronik": "tme",
    "texas instruments": "ti",
    "ti store": "ti",
    "samtec": "samtec",
    "lcsc": "lcsc",
    "lcsc electronics": "lcsc",
}

_PREFIX_DISTRIBUTOR_PROVIDER: tuple[tuple[str, str], ...] = (
    ("digikey ", "digikey"),
    ("digi-key ", "digikey"),
    ("digi key ", "digikey"),
    ("mouser ", "mouser"),
    ("farnell ", "farnell"),
    ("newark ", "farnell"),
    ("element14 ", "farnell"),
    ("cpc ", "farnell"),
    ("arrow ", "arrow"),
    ("verical ", "arrow"),
    ("avnet ", "avnet"),
    ("ebv ", "avnet"),
    ("tme ", "tme"),
    ("transfer multisort", "tme"),
    ("texas instruments ", "ti"),
    ("samtec ", "samtec"),
    ("lcsc ", "lcsc"),
)

_WHITESPACE = re.compile(r"\s+")
_LINEBREAKS = re.compile(r"[\r\n]+")


def native_provider_for(distributor_name: str) -> str | None:
    """Return the native Prism provider key represented by a TrustedParts distributor name, or ``None``."""

    normalized = _WHITESPACE.sub(" ", (distributor_name or "").strip().lower())
    if not normalized:
        return None
    exact = _EXACT_DISTRIBUTOR_PROVIDER.get(normalized)
    if exact is not None:
        return exact
    for prefix, provider_key in _PREFIX_DISTRIBUTOR_PROVIDER:
        if normalized.startswith(prefix):
            return provider_key
    return None


def _clean_token(raw: str) -> str:
    return _LINEBREAKS.sub("", raw or "").strip()[:MAX_TOKEN_LEN]


def _safe_segment(raw: str) -> str:
    return _WHITESPACE.sub(" ", (raw or "").replace(SEPARATOR, "/").strip())


def sku_of(part_number: str, distributor_id: object, distributor_pn: str) -> str:
    mpn = _safe_segment(part_number)
    dist_id = _safe_segment(str(distributor_id if distributor_id is not None else ""))
    dpn = _safe_segment(distributor_pn) or mpn
    return f"{mpn}{SEPARATOR}{dist_id}{SEPARATOR}{dpn}"


def split_sku(sku: str) -> tuple[str, str, str]:
    """Return ``(part_number, distributor_id, distributor_pn)`` from a composite TrustedParts SKU."""

    parts = (sku or "").split(SEPARATOR, 2)
    if len(parts) == 3:
        return parts[0].strip(), parts[1].strip(), parts[2].strip()
    if len(parts) == 2:
        return parts[0].strip(), parts[1].strip(), ""
    return (sku or "").strip(), "", ""


class TrustedPartsProvider(HttpProvider):
    def __init__(self, config: ProviderConfig, **transport: Any) -> None:
        super().__init__(config, hosts=ALLOWED_HOSTS, pace_seconds=PACE_SECONDS, **transport)
        self._api_key = (config.credentials.get("api_key") or "").strip()
        self._country = (config.storefront or "").strip().upper()
        self._currency = (config.currency or "").strip().upper()
        self._active_providers = frozenset(p.strip().lower() for p in config.active_providers if p and p.strip())

    # --- HTTP helpers -------------------------------------------------

    def _headers(self) -> dict[str, str]:
        if not self._api_key:
            raise AuthError("TrustedParts needs an API key")
        return {"X-Api-Key": self._api_key}

    def _search(
        self,
        queries: Sequence[Mapping[str, Any]],
        *,
        exact_match: bool = True,
        use_cached: bool = False,
        paced: bool = True,
    ) -> list[Mapping[str, Any]]:
        if not queries:
            return []
        payload: dict[str, Any] = {
            "Queries": list(queries),
            "ExactMatch": exact_match,
            "UseCachedData": use_cached,
            "IsCrawler": False,
            "LanguageCode": "en",
            "UserAgent": USER_AGENT,
        }
        if len(self._country) == 2 and self._country.isalpha():
            payload["CountryCode"] = self._country
        if len(self._currency) == 3 and self._currency.isalpha():
            payload["CurrencyCode"] = self._currency

        answer = self.request("POST", SEARCH_URL, paced=paced, headers=self._headers(), json=payload)
        if not isinstance(answer, Mapping):
            raise ProviderError("TrustedParts returned an unexpected response")

        err = str(answer.get("ErrorMessage") or "").strip()
        part_results = answer.get("PartResults")
        if err and not part_results:
            low = err.lower()
            if any(word in low for word in ("api key", "apikey", "unauthorized", "invalid key", "not authorized", "forbidden")):
                raise AuthError(err)
            if any(word in low for word in ("rate limit", "too many", "quota", "throttle")):
                raise RateLimited(err)
            raise ProviderError(err)

        if not isinstance(part_results, list):
            return []
        return [item for item in part_results if isinstance(item, Mapping)]

    def _is_covered_by_direct(self, distributor_name: str) -> bool:
        native = native_provider_for(distributor_name)
        return native is not None and native in self._active_providers

    def _extract_matches(self, part_result: Mapping[str, Any], now: datetime) -> list[PartMatch]:
        mpn = str(part_result.get("PartNumber") or "").strip()
        mfr = str(part_result.get("Manufacturer") or "").strip()
        if not mpn:
            return []
        part_url = https_link(normalise.link(part_result.get("ProductUrl")))
        part_datasheet = https_link(normalise.link(part_result.get("DatasheetUrl")))
        lifecycle = _lifecycle(part_result.get("LifecycleRisk"))
        base_specs = _specifications(part_result)
        tariff_affected = part_result.get("IsAffectedByTariff") is True

        distributors = part_result.get("Distributors")
        if not isinstance(distributors, list):
            return []

        matches: list[PartMatch] = []
        seen_skus: set[str] = set()
        for dist in distributors:
            if not isinstance(dist, Mapping):
                continue
            dist_id = dist.get("Id")
            dist_name = str(dist.get("Name") or "").strip()
            if not dist_name or self._is_covered_by_direct(dist_name):
                continue
            results = dist.get("DistributorResults")
            if not isinstance(results, list):
                continue
            for item in results:
                if not isinstance(item, Mapping):
                    continue
                dpn = str(item.get("DistributorPartNumber") or "").strip()
                sku = sku_of(mpn, dist_id, dpn)
                if sku in seen_skus:
                    continue
                seen_skus.add(sku)
                offer = _build_offer(
                    item,
                    sku=sku,
                    mpn=mpn,
                    manufacturer=mfr,
                    fallback_currency=self._currency,
                    part_url=part_url,
                    part_datasheet=part_datasheet,
                    lifecycle=lifecycle,
                    now=now,
                )
                if offer is None:
                    continue
                params = _match_parameters(dist_name, dpn, item, base_specs, tariff_affected=tariff_affected)
                matches.append(
                    PartMatch(
                        provider=KEY,
                        sku=sku,
                        mpn=mpn,
                        manufacturer=mfr,
                        description=str(item.get("Description") or "").strip(),
                        product_url=offer.product_url,
                        datasheet_url=offer.datasheet_url,
                        parameters=params,
                        offer=offer,
                    )
                )
        return matches

    # --- SupplyProvider / BatchSearch / FamilySearch / ConnectionCheck ---

    def check_connection(self) -> None:
        """Verify the TrustedParts API key with one fast cached query."""

        self._search(
            [{"SearchToken": CHECK_MPN}],
            exact_match=True,
            use_cached=True,
            paced=False,
        )

    def lookup_mpn(self, mpn: str, manufacturer: str | None = None) -> list[PartMatch]:
        token = _clean_token(mpn)
        if len(token) < MIN_TOKEN_LEN:
            return []
        _ = manufacturer  # Prism matches manufacturer spellings itself; do not exclude results.
        results = self._search([{"SearchToken": token}], exact_match=True)
        now = self._clock()
        matches: list[PartMatch] = []
        for item in results:
            matches.extend(self._extract_matches(item, now))
        return matches

    def lookup_mpns(self, mpns: Sequence[str]) -> Mapping[str, list[PartMatch]]:
        """Batch-search up to 50 part numbers per ``POST /v2/search`` call."""

        out: dict[str, list[PartMatch]] = {mpn: [] for mpn in mpns}
        cleaned_pairs: list[tuple[str, str]] = []
        seen_tokens: set[str] = set()
        for raw in mpns:
            token = _clean_token(raw)
            if len(token) < MIN_TOKEN_LEN:
                continue
            key = match_key(token)
            if key not in seen_tokens:
                seen_tokens.add(key)
                cleaned_pairs.append((raw, token))

        for start in range(0, len(cleaned_pairs), MAX_PARTS):
            chunk = cleaned_pairs[start : start + MAX_PARTS]
            queries = [{"SearchToken": token} for _raw, token in chunk]
            results = self._search(queries, exact_match=True)
            now = self._clock()
            by_key: dict[str, list[PartMatch]] = {}
            for item in results:
                mpn_val = str(item.get("PartNumber") or "").strip()
                if not mpn_val:
                    continue
                k = match_key(mpn_val)
                by_key.setdefault(k, []).extend(self._extract_matches(item, now))
            for raw in mpns:
                token = _clean_token(raw)
                if not token:
                    continue
                hits = by_key.get(match_key(token))
                if hits:
                    out[raw] = list(hits)
        return out

    def lookup_family(self, mpn: str) -> list[PartMatch]:
        """Single-part partial search (``ExactMatch: false``)."""

        token = _clean_token(mpn)
        if len(token) < MIN_TOKEN_LEN:
            return []
        results = self._search([{"SearchToken": token}], exact_match=False)
        now = self._clock()
        matches: list[PartMatch] = []
        for item in results:
            matches.extend(self._extract_matches(item, now))
        return matches

    def get_offers(self, skus: Sequence[str]) -> list[Offer]:
        wanted: list[str] = [s.strip() for s in skus if s and s.strip()]
        if not wanted:
            return []
        wanted_set = set(wanted)

        unique_mpns: list[str] = []
        seen_mpns: set[str] = set()
        for sku in wanted:
            mpn, _dist_id, _dpn = split_sku(sku)
            token = _clean_token(mpn)
            if len(token) < MIN_TOKEN_LEN:
                continue
            k = match_key(token)
            if k not in seen_mpns:
                seen_mpns.add(k)
                unique_mpns.append(token)

        found_by_sku: dict[str, Offer] = {}
        for start in range(0, len(unique_mpns), MAX_PARTS):
            chunk = unique_mpns[start : start + MAX_PARTS]
            results = self._search([{"SearchToken": token} for token in chunk], exact_match=True)
            now = self._clock()
            for item in results:
                for match in self._extract_matches(item, now):
                    if match.offer is not None and match.sku in wanted_set:
                        found_by_sku[match.sku] = match.offer

        return [found_by_sku[sku] for sku in wanted if sku in found_by_sku]

    def get_part_data(self, match: PartMatch) -> PartData:
        mpn, _dist_id, _dpn = split_sku(match.sku)
        query = _clean_token(mpn or match.mpn)
        if len(query) < MIN_TOKEN_LEN:
            return PartData(
                match=match,
                description=match.description,
                datasheet_url=match.datasheet_url,
                parameters=match.parameters,
            )
        results = self._search([{"SearchToken": query}], exact_match=True)
        now = self._clock()
        for item in results:
            for candidate in self._extract_matches(item, now):
                if candidate.sku == match.sku:
                    return PartData(
                        match=match,
                        description=candidate.description or match.description,
                        datasheet_url=candidate.datasheet_url or match.datasheet_url,
                        parameters=candidate.parameters or match.parameters,
                    )
        return PartData(
            match=match,
            description=match.description,
            datasheet_url=match.datasheet_url,
            parameters=match.parameters,
        )


# --- Mapping helpers --------------------------------------------------


def _lifecycle(raw: object) -> Lifecycle:
    text = str(raw or "").strip().lower()
    if not text:
        return Lifecycle.UNKNOWN
    if "obsolete" in text or "end of life" in text or text == "eol":
        return Lifecycle.OBSOLETE
    if "last time" in text or text == "ltb":
        return Lifecycle.LAST_TIME_BUY
    if "nrnd" in text or "not recommended" in text:
        return Lifecycle.NRND
    if text in ("active", "production", "low"):
        return Lifecycle.ACTIVE
    return Lifecycle.UNKNOWN


def _links(item: Mapping[str, Any], *, part_url: str, part_datasheet: str) -> tuple[str, str]:
    raw = item.get("Links")
    entries = [e for e in raw if isinstance(e, Mapping)] if isinstance(raw, list) else []
    product_url = ""
    datasheet_url = ""
    for entry in entries:
        kind = str(entry.get("Type") or "").strip().lower()
        url = https_link(normalise.link(entry.get("Url")))
        if not url:
            continue
        if "datasheet" in kind and not datasheet_url:
            datasheet_url = url
        elif any(w in kind for w in ("distributor", "buy", "product", "order")) and not product_url:
            product_url = url
    return product_url or part_url, datasheet_url or part_datasheet


def _rohs(item: Mapping[str, Any]) -> tuple[bool | None, list[tuple[str, str]]]:
    comp = item.get("Compliance")
    if not isinstance(comp, Mapping):
        return None, []
    entries = comp.get("RoHS")
    if not isinstance(entries, list):
        return None, []
    rohs: bool | None = None
    fact_pairs: list[tuple[str, str]] = []
    for entry in entries:
        if not isinstance(entry, Mapping):
            continue
        region = str(entry.get("Region") or "").strip()
        desc = str(entry.get("Description") or "").strip()
        flag = entry.get("IsCompliant")
        label = f"{region}: {desc}" if (region and desc) else (desc or region)
        if label and not fact_pairs:
            fact_pairs.append(("rohs_status", label))
        if rohs is None:
            if isinstance(flag, bool):
                rohs = flag
            elif desc:
                cls = supply_facts.rohs_class(desc)
                if cls in ("compliant", "compliant_exemption"):
                    rohs = True
                elif cls == "not_compliant":
                    rohs = False
    return rohs, fact_pairs


def _packaging(item: Mapping[str, Any]) -> tuple[Packaging, int]:
    raw = item.get("Packaging")
    if not isinstance(raw, list) or not raw:
        return Packaging.UNKNOWN, 1
    first = next((e for e in raw if isinstance(e, Mapping)), None)
    if first is None:
        return Packaging.UNKNOWN, 1
    pkg_type = str(first.get("PackageType") or "").strip()
    pkg = packaging_hints.from_text(pkg_type) if pkg_type else Packaging.UNKNOWN
    pkg_moq = parse_count(first.get("MinimumOrderQuantity")) or 1
    return pkg, max(pkg_moq, 1)


def _pricing(item: Mapping[str, Any], fallback_currency: str) -> tuple[str, tuple[PriceBreak, ...], int, int]:
    pricing = item.get("Pricing")
    if not isinstance(pricing, Mapping):
        return "", (), 1, 1
    currency = str(pricing.get("CurrencyCode") or fallback_currency).strip().upper()
    if len(currency) != 3 or not currency.isalpha():
        currency = fallback_currency if (len(fallback_currency) == 3 and fallback_currency.isalpha()) else ""
    moq = max(parse_count(pricing.get("MinimumQuantity")) or 1, 1)
    multiple = max(parse_count(pricing.get("QuantityMultiple")) or 1, 1)
    prices = pricing.get("Prices")
    breaks = normalise.price_breaks(
        (
            (tier.get("Quantity"), tier.get("Amount"))
            for tier in (prices if isinstance(prices, list) else [])
            if isinstance(tier, Mapping)
        ),
        free=False,
    )
    if not breaks or not currency:
        return "", (), moq, multiple
    return currency, breaks, moq, multiple


def _specifications(part_result: Mapping[str, Any]) -> tuple[tuple[str, str], ...]:
    raw = part_result.get("Specifications")
    if not isinstance(raw, list):
        return ()
    out: list[tuple[str, str]] = []
    for spec in raw:
        if not isinstance(spec, Mapping):
            continue
        k = str(spec.get("Key") or "").strip()
        v = str(spec.get("Value") or "").strip()
        if k and v:
            out.append((k, v))
    return tuple(out)


def _match_parameters(
    dist_name: str,
    dpn: str,
    item: Mapping[str, Any],
    base_specs: Sequence[tuple[str, str]],
    *,
    tariff_affected: bool = False,
) -> tuple[tuple[str, str], ...]:
    stock_obj = item.get("Stock") if isinstance(item.get("Stock"), Mapping) else {}
    avail = str(stock_obj.get("Availability") or "").strip()
    pairs: list[tuple[str, str]] = [("Authorized distributor", dist_name)]
    if dpn:
        pairs.append(("Distributor part number", dpn))
    if avail:
        pairs.append(("Availability", avail))
    if tariff_affected:
        pairs.append(("US tariff affected", "Yes"))
    pairs.extend(base_specs)
    return tuple(pairs)


def _build_offer(
    item: Mapping[str, Any],
    *,
    sku: str,
    mpn: str,
    manufacturer: str,
    fallback_currency: str,
    part_url: str,
    part_datasheet: str,
    lifecycle: Lifecycle,
    now: datetime,
) -> Offer | None:
    stock_obj = item.get("Stock") if isinstance(item.get("Stock"), Mapping) else {}
    stock = max(parse_count(stock_obj.get("QuantityOnHand")) or 0, 0)
    currency, breaks, price_moq, multiple = _pricing(item, fallback_currency)
    packaging, pkg_moq = _packaging(item)
    moq = max(price_moq, pkg_moq, 1)
    product_url, datasheet_url = _links(item, part_url=part_url, part_datasheet=part_datasheet)
    rohs, rohs_facts = _rohs(item)
    return Offer(
        provider=KEY,
        sku=sku,
        mpn=mpn,
        manufacturer=manufacturer,
        stock=stock,
        fetched_at=now,
        moq=moq,
        order_multiple=multiple,
        packaging=packaging,
        price_breaks=breaks,
        currency=currency if breaks else "",
        lifecycle=lifecycle,
        rohs=rohs,
        product_url=product_url,
        datasheet_url=datasheet_url,
        facts=tuple((k, v) for k, v in rohs_facts if v),
    )


SPEC = ProviderSpec(
    key=KEY,
    label="TrustedParts.com",
    hosts=ALLOWED_HOSTS,
    limits_storage=True,
    capabilities=frozenset({CAP_SEARCH, CAP_OFFERS, CAP_BATCH, CAP_LIFECYCLE, CAP_PARAMETRICS}),
    max_batch=MAX_PARTS,
    search_batch=MAX_PARTS,
    # Pooled across non-overlapping authorized distributors inside this connector: conservative stock total
    # (never double-counts shelves or inflates holder counts), while preserving each distributor's price breaks.
    stock_pooling="pooled",
    credential_fields=(CredentialField("api_key", "API key"),),
    factory=lambda config: TrustedPartsProvider(config),
    storefronts=STOREFRONTS,
    default_daily_budget=1000,
    groups_by_part=True,
    search_reads_offers=True,
)
