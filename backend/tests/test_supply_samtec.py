"""Samtec Direct provider (Catalog v3, Pricing v1, Lead Time v1).

No network. A scripted transport stands in for ``api.samtec.com`` under the real
``SafeHttpClient`` and ``HttpProvider`` stack, replaying payloads matching
Samtec's published OpenAPI specifications:

* ``https://api.samtec.com/catalog/v3/swagger.json``
* ``https://api.samtec.com/pricing/v1/swagger.json``
* ``https://api.samtec.com/leadtime/v1/swagger.json``
"""

from __future__ import annotations

import json
import sys
import unittest
from datetime import datetime, timezone
from decimal import Decimal
from pathlib import Path
from urllib.parse import parse_qs, urlsplit

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
sys.path.insert(0, str(Path(__file__).resolve().parent))

from app.services.supply.http_client import HttpResponse, SafeHttpClient  # noqa: E402
from app.services.supply.models import PartMatch, PriceBreak  # noqa: E402
from app.services.supply.providers import registry, samtec  # noqa: E402
from app.services.supply.providers.base import (  # noqa: E402
    AuthError,
    Blocked,
    CallCounting,
    ConnectionCheck,
    FamilySearch,
    ProviderConfig,
    RateLimited,
    Unavailable,
)
from app.services.supply.vocabulary import Lifecycle, Packaging  # noqa: E402
from supply_provider_kit import load_recording  # noqa: E402

NOW = datetime(2026, 12, 23, 0, 0, tzinfo=timezone.utc)
PUBLIC = "93.184.216.34"


def _response(status: int = 200, body: object = None, **headers: str) -> HttpResponse:
    if isinstance(body, (bytes, bytearray)):
        payload = bytes(body)
    elif isinstance(body, str):
        payload = body.encode("utf-8")
    elif body is None:
        payload = b""
    else:
        payload = json.dumps(body).encode("utf-8")
    return HttpResponse(
        status=status,
        headers={k.lower().replace("_", "-"): v for k, v in headers.items()},
        body=payload,
    )


def _catalog_part(**overrides: object) -> dict[str, object]:
    base: dict[str, object] = {
        "id": "6601a0000000000000000001",
        "part": "SEAM-20-02.0-S-06-2-A-GP-K-TR",
        "description": "SEARAY High-Density Open-Pin-Field Array, 1.27 mm pitch",
        "stockQuantity": 420,
        "minimumOrderQuantity": 1,
        "currency": "USD",
        "price": [
            {"column": 1, "minimumQuantity": 1, "maximumQuantity": 49, "price": 7.45},
            {"column": 2, "minimumQuantity": 50, "maximumQuantity": 99, "price": 6.80},
            {"column": 3, "minimumQuantity": 100, "maximumQuantity": 249, "price": 6.10},
        ],
        "customerBookPrice": [],
        "packaging": {
            "description": "Tape and Reel",
            "standardQuantity": 125,
            "fullIncrementRequired": False,
        },
        "lifecycleStatus": "Production",
        "standardLeadDays": 10,
        "nonCancellableNonReturnable": False,
        "reserve": True,
        "eccnCategory": "EAR99",
        "htsNumber": "853669",
        "probableCountryOfOrigin": "USA",
        "series": "SEAM",
        "seriesWithOption": "SEAM-02.0",
        "buyNowUrl": "https://www.samtec.com/products/seam-20-02.0-s-06-2-a-gp-k-tr",
        "imageUrl": "https://suddendocs.samtec.com/images/seam.jpg",
        "environmentalCompliance": [
            {"regulationName": "EU RoHS 3", "result": "Compliant"},
            {"regulationName": "EU REACH", "result": "Unaffected"},
        ],
        "additionalDocuments": [
            {
                "description": "Product Specification",
                "path": "https://suddendocs.samtec.com/prints/seam-xx-xx.x-x-xx-x-x-xx-mkt.pdf",
                "languageISO": "en",
                "type": "Print",
                "typeFull": "Marketing Print",
            },
            {
                "description": "SEAM Catalog Page",
                "path": "https://suddendocs.samtec.com/catalog_english/seam.pdf",
                "languageISO": "en",
                "type": "Catalog",
                "typeFull": "Catalog Page",
            },
        ],
        "mates": [{"mate": "SEAF", "stackHeight": "7.00 mm", "orientation": "Vertical"}],
        "models": [
            {"modelType": "3D STEP", "url": "https://api.samtec.com/models/v1/model/SEAM-20-02.0-S-06-2-A-GP-K-TR"},
            {"modelType": "KiCad", "url": "https://api.samtec.com/models/v1/symbols/SEAM-20-02.0-S-06-2-A-GP-K-TR"},
        ],
    }
    base.update(overrides)
    return base


class _ScriptedTransport:
    def __init__(self, responses: list[HttpResponse]) -> None:
        self._responses = list(responses)
        self.requests: list[tuple[str, str, dict[str, str]]] = []

    def send(self, *, method, target, headers, body, timeout, max_bytes) -> HttpResponse:
        _ = (body, timeout, max_bytes)
        self.requests.append((method, target.url, dict(headers)))
        if not self._responses:
            raise AssertionError(f"unexpected request {method} {target.url}")
        return self._responses.pop(0)


def _provider(
    responses: list[HttpResponse],
    *,
    currency: str = "INR",
    token: str = "eyJhbGciOiJSUzI1NiJ9.samtec-test-jwt",
    app_name: str = "kicad-prism",
) -> tuple[samtec.SamtecProvider, _ScriptedTransport]:
    transport = _ScriptedTransport(responses)
    client = SafeHttpClient(samtec.ALLOWED_HOSTS, transport=transport, resolve=lambda _h: [PUBLIC])
    config = ProviderConfig(
        connector_id="conn_samtec",
        currency=currency,
        account="acct_samtec",
        credentials={"bearer_token": token, "client_app_name": app_name},
    )
    provider = samtec.SamtecProvider(config, client=client, clock=lambda: NOW, sleep=lambda _s: None)
    return provider, transport


class SamtecProviderTests(unittest.TestCase):
    def test_registered_in_registry(self) -> None:
        spec = registry.get_spec("samtec")
        self.assertEqual(spec.label, "Samtec")
        self.assertEqual(spec.hosts, ("api.samtec.com",))
        self.assertTrue(spec.search_reads_offers)
        self.assertTrue(spec.limits_storage)
        self.assertEqual(spec.required_credentials, ("bearer_token", "client_app_name"))

    def test_exact_lookup_parses_catalog_v3_and_headers(self) -> None:
        provider, transport = _provider([_response(200, _catalog_part())], currency="INR")
        self.assertIsInstance(provider, CallCounting)
        self.assertIsInstance(provider, FamilySearch)
        self.assertIsInstance(provider, ConnectionCheck)

        matches = provider.lookup_mpn("SEAM-20-02.0-S-06-2-A-GP-K-TR")
        self.assertEqual(len(matches), 1)
        self.assertEqual(provider.calls, 1)

        method, url, headers = transport.requests[0]
        self.assertEqual(method, "GET")
        parts = urlsplit(url)
        self.assertEqual(parts.path, "/catalog/v3/SEAM-20-02.0-S-06-2-A-GP-K-TR")
        # INR is unsupported by Samtec, so adapter falls back to USD cleanly.
        self.assertEqual(parse_qs(parts.query)["isoCurrencyCode"], ["USD"])
        self.assertEqual(headers["Authorization"], "Bearer eyJhbGciOiJSUzI1NiJ9.samtec-test-jwt")
        self.assertEqual(headers["client-app-name"], "kicad-prism")

        m = matches[0]
        self.assertEqual(m.provider, "samtec")
        self.assertEqual(m.sku, "SEAM-20-02.0-S-06-2-A-GP-K-TR")
        self.assertEqual(m.manufacturer, "Samtec")
        self.assertEqual(m.datasheet_url, "https://suddendocs.samtec.com/catalog_english/seam.pdf")
        self.assertIsNotNone(m.offer)
        offer = m.offer
        assert offer is not None
        self.assertEqual(offer.stock, 420)
        self.assertEqual(offer.moq, 1)
        self.assertEqual(offer.order_multiple, 1)
        # Tape and Reel with fullIncrementRequired=False and moq=1 < 125 -> cut tape off reel.
        self.assertEqual(offer.packaging, Packaging.CUT_TAPE)
        self.assertEqual(offer.reel_size, 125)
        self.assertEqual(offer.currency, "USD")
        self.assertEqual(
            offer.price_breaks,
            (
                PriceBreak(1, Decimal("7.45")),
                PriceBreak(50, Decimal("6.80")),
                PriceBreak(100, Decimal("6.10")),
            ),
        )
        self.assertIsNone(offer.lead_time_days, "in stock")
        self.assertEqual(offer.lifecycle, Lifecycle.ACTIVE)
        self.assertTrue(offer.rohs)
        self.assertFalse(offer.reach_affected)
        facts = dict(offer.facts)
        self.assertEqual(facts["eccn"], "EAR99")
        self.assertEqual(facts["hts_us"], "853669")
        self.assertEqual(facts["origin_country"], "USA")
        self.assertEqual(facts["ncnr"], "No")
        self.assertEqual(facts["normally_stocking"], "Yes")

    def test_bearer_prefix_stripped_and_supported_currency_forwarded(self) -> None:
        provider, transport = _provider(
            [_response(200, _catalog_part(currency="EUR"))],
            currency="EUR",
            token="Bearer already-prefixed-jwt",
        )
        matches = provider.lookup_mpn("SEAM-20-02.0-S-06-2-A-GP-K-TR")
        self.assertEqual(len(matches), 1)
        _, url, headers = transport.requests[0]
        self.assertEqual(headers["Authorization"], "Bearer already-prefixed-jwt")
        self.assertEqual(parse_qs(urlsplit(url).query)["isoCurrencyCode"], ["EUR"])
        assert matches[0].offer is not None
        self.assertEqual(matches[0].offer.currency, "EUR")

    def test_customer_book_price_preferred_over_list_price(self) -> None:
        payload = _catalog_part(
            customerBookPrice=[
                {"column": 1, "minimumQuantity": 1, "maximumQuantity": 99, "price": 5.50},
            ]
        )
        provider, _ = _provider([_response(200, payload)])
        matches = provider.lookup_mpn("SEAM-20-02.0-S-06-2-A-GP-K-TR")
        assert matches[0].offer is not None
        self.assertEqual(matches[0].offer.price_breaks, (PriceBreak(1, Decimal("5.50")),))

    def test_full_increment_reel_sets_order_multiple_and_tape_reel(self) -> None:
        payload = _catalog_part(
            minimumOrderQuantity=125,
            packaging={"description": "Tape and Reel", "standardQuantity": 125, "fullIncrementRequired": True},
        )
        provider, _ = _provider([_response(200, payload)])
        offers = provider.get_offers(["SEAM-20-02.0-S-06-2-A-GP-K-TR"])
        self.assertEqual(len(offers), 1)
        self.assertEqual(offers[0].packaging, Packaging.TAPE_REEL)
        self.assertEqual(offers[0].order_multiple, 125)
        self.assertEqual(offers[0].reel_size, 125)

    def test_what_samtec_answers_for_a_stocked_part(self) -> None:
        live = load_recording("samtec_live_parts.json")["in_stock"]
        provider, _ = _provider([_response(200, live)])
        offer = provider.get_offers([live["part"]])[0]
        # The live link holds a no-break space and the customer's name in its tracking parameters.
        self.assertEqual(offer.product_url, "https://www.samtec.com/products/TSW-110-08-T-D")
        self.assertEqual(offer.datasheet_url, "https://suddendocs.samtec.com/catalog_english/tsw_th.pdf")
        self.assertEqual((offer.moq, offer.stock, len(offer.price_breaks)), (1, 1805, 8))
        self.assertTrue(offer.rohs)
        self.assertIs(offer.reach_affected, False)

    def test_a_full_reel_part_sells_from_its_first_price_tier(self) -> None:
        live = load_recording("samtec_live_parts.json")["full_reel"]
        self.assertEqual((live["minimumOrderQuantity"], live["standardLeadDays"]), (1, -1))
        provider, _ = _provider([_response(200, live)])
        offer = provider.get_offers([live["part"]])[0]
        self.assertEqual((offer.moq, offer.price_breaks[0].quantity), (500, 500))
        self.assertIsNone(offer.lead_time_days)
        self.assertEqual(provider.calls, 1, "-1 is an answer: the Lead Time API has no better one")

    def test_lead_time_is_kept_when_stock_is_short(self) -> None:
        provider, _ = _provider([_response(200, _catalog_part(stockQuantity=0))])
        self.assertEqual(provider.get_offers(["SEAM-20-02.0-S-06-2-A-GP-K-TR"])[0].lead_time_days, 10)

    def test_204_and_404_and_400_return_empty_on_lookup(self) -> None:
        for status in (204, 404, 400):
            provider, _ = _provider([_response(status)])
            self.assertEqual(provider.lookup_mpn("NOT-A-SAMTEC-PART"), [])

    def test_pricing_v1_and_leadtime_v1_enrichment_when_catalog_omits_them(self) -> None:
        catalog_sparse = _catalog_part(price=[], customerBookPrice=[], standardLeadDays=None, stockQuantity=0)
        pricing_resp = {
            "part": "SEAM-20-02.0-S-06-2-A-GP-K-TR",
            "isoCurrencyCode": "USD",
            "prices": [
                {
                    "suggestedPrice": 6.25,
                    "minimumOrderQuantity": 1,
                    "contract": {
                        "id": 9001,
                        "priceBreaks": [
                            {"1": 6.25, "50": 5.75},
                        ],
                    },
                }
            ],
        }
        leadtime_resp = {
            "part": "SEAM-20-02.0-S-06-2-A-GP-K-TR",
            "businessDaysToShip": 12,
            "nextShipDate": "2027-01-12",
            "adjustedQuantity": 1,
            "error": None,
        }
        provider, transport = _provider(
            [_response(200, catalog_sparse), _response(200, pricing_resp), _response(200, leadtime_resp)]
        )
        offers = provider.get_offers(["SEAM-20-02.0-S-06-2-A-GP-K-TR"])
        self.assertEqual(len(offers), 1)
        self.assertEqual(provider.calls, 3)
        self.assertIn("/pricing/v1/customerpricing/", transport.requests[1][1])
        self.assertIn("/leadtime/v1/scheduling/", transport.requests[2][1])
        self.assertEqual(
            offers[0].price_breaks,
            (PriceBreak(1, Decimal("6.25")), PriceBreak(50, Decimal("5.75"))),
        )
        self.assertEqual(offers[0].lead_time_days, 12)

    def test_optional_enrichment_disables_cleanly_on_403_missing_claims(self) -> None:
        sparse = _catalog_part(price=[], customerBookPrice=[], standardLeadDays=None, stockQuantity=0)
        provider, _ = _provider(
            [
                _response(200, sparse),
                _response(403, {"message": "missing pricing claim"}),
                _response(403, {"message": "missing leadtime claim"}),
                # Second SKU should make only 1 call (Catalog only) since Pricing & Lead Time were disabled.
                _response(200, sparse),
            ]
        )
        offers = provider.get_offers(["SEAM-20-02.0-S-06-2-A-GP-K-TR", "TSW-110-08-T-D"])
        self.assertEqual(len(offers), 2)
        self.assertEqual(provider.calls, 4)
        self.assertEqual(offers[0].price_breaks, ())
        self.assertIsNone(offers[0].lead_time_days)

    def test_leadtime_error_object_or_204_leaves_lead_days_none(self) -> None:
        sparse = _catalog_part(standardLeadDays=None, stockQuantity=0)
        err_resp = {
            "part": "SEAM-20-02.0-S-06-2-A-GP-K-TR",
            "businessDaysToShip": None,
            "nextShipDate": None,
            "adjustedQuantity": 1,
            "error": {"code": 3, "message": "Supply constraint"},
        }
        provider, _ = _provider([_response(200, sparse), _response(200, err_resp)])
        offers = provider.get_offers(["SEAM-20-02.0-S-06-2-A-GP-K-TR"])
        self.assertIsNone(offers[0].lead_time_days)

        provider2, _ = _provider([_response(200, sparse), _response(204)])
        offers2 = provider2.get_offers(["SEAM-20-02.0-S-06-2-A-GP-K-TR"])
        self.assertIsNone(offers2[0].lead_time_days)

    def test_family_search_uses_catalog_search_without_fanout(self) -> None:
        p1 = _catalog_part(part="SEAM-20-02.0-S-06-2-A-GP-K-TR", price=[], standardLeadDays=None, stockQuantity=0)
        p2 = _catalog_part(part="SEAM-20-02.0-L-06-2-A-GP-K-TR")
        provider, transport = _provider([_response(200, [p1, p2])])
        matches = provider.lookup_family("SEAM-20-02.0")
        self.assertEqual(len(matches), 2)
        self.assertEqual(provider.calls, 1)
        qs = parse_qs(urlsplit(transport.requests[0][1]).query)
        self.assertEqual(qs["query"], ["SEAM-20-02.0"])
        self.assertEqual(qs["fullResponse"], ["true"])

    def test_check_connection_uses_samtec_canonical_part(self) -> None:
        provider, transport = _provider([_response(200, _catalog_part(part=samtec.CHECK_PART))])
        provider.check_connection()
        self.assertEqual(provider.calls, 1)
        self.assertTrue(urlsplit(transport.requests[0][1]).path.endswith(f"/{samtec.CHECK_PART}"))

    def test_get_part_data_extracts_series_packaging_and_models(self) -> None:
        provider, _ = _provider([_response(200, _catalog_part())])
        stub = PartMatch(provider="samtec", sku="SEAM-20-02.0-S-06-2-A-GP-K-TR", mpn="SEAM-20-02.0-S-06-2-A-GP-K-TR", manufacturer="Samtec")
        data = provider.get_part_data(stub)
        self.assertEqual(data.category, "SEAM")
        self.assertEqual(data.package_name, "Tape and Reel")
        self.assertEqual(data.datasheet_url, "https://suddendocs.samtec.com/catalog_english/seam.pdf")
        params = dict(data.parameters)
        self.assertEqual(params["Series"], "SEAM")
        self.assertEqual(params["Mating series"], "SEAF")
        self.assertEqual(params["Available CAD models"], "3D STEP, KiCad")

    def test_lifecycle_statuses(self) -> None:
        cases = [
            ("Production", Lifecycle.ACTIVE),
            ("Not Recommended for New Designs", Lifecycle.NRND),
            ("Obsolete", Lifecycle.OBSOLETE),
            ("Pre-Release", Lifecycle.UNKNOWN),
        ]
        for raw, expected in cases:
            provider, _ = _provider([_response(200, _catalog_part(lifecycleStatus=raw))])
            offers = provider.get_offers(["SEAM-20-02.0-S-06-2-A-GP-K-TR"])
            self.assertEqual(offers[0].lifecycle, expected)

    def test_credential_validation_and_http_errors_propagate(self) -> None:
        bad_token, _ = _provider([], token="")
        with self.assertRaises(AuthError):
            bad_token.check_connection()

        short_app, _ = _provider([], app_name="ab")
        with self.assertRaises(AuthError):
            short_app.check_connection()

        for status, exc_type, body, hdrs in [
            (401, AuthError, {"message": "invalid jwt"}, {}),
            (403, AuthError, {"message": "forbidden"}, {}),
            (429, RateLimited, {"message": "slow down"}, {"retry-after": "5"}),
            (503, Unavailable, {"message": "down"}, {}),
            (403, Blocked, "<html><body>Access denied</body></html>", {"content-type": "text/html"}),
        ]:
            provider, _ = _provider([_response(status, body, **hdrs)])
            with self.assertRaises(exc_type):
                provider.lookup_mpn("TSW-110-08-T-D")


if __name__ == "__main__":
    unittest.main()
