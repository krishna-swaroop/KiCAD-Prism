"""Texas Instruments Store provider (Inventory and Pricing API v2.0.0).

No network. A scripted transport stands in for ``transact.ti.com`` under the real
``SafeHttpClient`` and ``HttpProvider`` stack, using payloads matching TI's
OpenAPI 3.0.3 ``inventory-pricing-api.yaml`` schema.
"""

from __future__ import annotations

import json
import sys
import unittest
from datetime import date, datetime, timezone
from decimal import Decimal
from pathlib import Path
from urllib.parse import parse_qs, urlsplit

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
sys.path.insert(0, str(Path(__file__).resolve().parent))

from app.services.supply.http_client import HttpResponse, SafeHttpClient  # noqa: E402
from app.services.supply.models import Incoming, PartMatch, PriceBreak  # noqa: E402
from app.services.supply.providers import packaging_hints, registry, ti  # noqa: E402
from app.services.supply.providers.base import (  # noqa: E402
    AuthError,
    Blocked,
    CallCounting,
    FamilySearch,
    ProviderConfig,
    ProviderError,
    RateLimited,
    Unavailable,
)
from app.services.supply.vocabulary import Lifecycle, Packaging  # noqa: E402
from supply_provider_kit import load_recording  # noqa: E402

NOW = datetime(2026, 12, 22, 12, 0, tzinfo=timezone.utc)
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


def _token_ok(token: str = "ti-tok-1", expires_in: int = 3600) -> HttpResponse:
    return _response(200, {"access_token": token, "token_type": "Bearer", "expires_in": expires_in})


def _product_payload(**overrides: object) -> dict[str, object]:
    base: dict[str, object] = {
        "tiPartNumber": "LM358DR",
        "genericPartNumber": "LM358",
        "description": "Dual Operational Amplifier",
        "buyNowUrl": "https://www.ti.com/product/LM358/part-details/LM358DR",
        "quantity": 12400,
        "limit": 10000,
        "minimumOrderQuantity": 1,
        "standardPackQuantity": 2500,
        "exportControlClassificationNumber": "EAR99",
        "htsCode": "8542330001",
        "pinCount": 8,
        "packageType": "SOIC (D)",
        "packageCarrier": "Large T&R",
        "customReel": True,
        "lifeCycle": "ACTIVE",
        "pricing": [
            {
                "currency": "USD",
                "priceBreaks": [
                    {"priceBreakQuantity": 1, "price": 0.42},
                    {"priceBreakQuantity": 100, "price": 0.28},
                    {"priceBreakQuantity": 1000, "price": 0.19},
                ],
            },
            {
                "currency": "INR",
                "priceBreaks": [
                    {"priceBreakQuantity": 1, "price": 35.5},
                    {"priceBreakQuantity": 100, "price": 23.75},
                ],
            },
        ],
        "futureInventory": [
            {"forecastQuantity": 5000, "forecastDate": "2027-01-15"},
            {"forecastQuantity": None, "forecastDate": "2027-01-22"},
        ],
    }
    base.update(overrides)
    return base


class ScriptedTransport:
    def __init__(self, *steps: HttpResponse) -> None:
        self.steps = list(steps)
        self.calls: list[dict[str, object]] = []

    def send(self, *, method, target, headers, body, timeout, max_bytes):
        self.calls.append(
            {
                "method": method,
                "url": target.url,
                "host": target.host,
                "headers": dict(headers),
                "body": body,
            }
        )
        return self.steps.pop(0)


def _provider(
    *steps: HttpResponse,
    currency: str = "INR",
    credentials: dict[str, str] | None = None,
    monotonic=None,
) -> tuple[ti.TiProvider, ScriptedTransport]:
    transport = ScriptedTransport(*steps)
    client = SafeHttpClient(ti.ALLOWED_HOSTS, transport=transport, resolve=lambda _h: [PUBLIC])
    creds = {"client_id": "ti-cid", "client_secret": "ti-sec"} if credentials is None else credentials
    config = ProviderConfig(connector_id="c-ti", currency=currency, account="acct-ti", credentials=creds)
    provider = ti.TiProvider(
        config,
        client=client,
        clock=lambda: NOW,
        monotonic=monotonic or (lambda: 100.0),
        sleep=lambda _s: None,
    )
    return provider, transport


class TiProviderTests(unittest.TestCase):
    def test_spec_is_registered_with_expected_contract(self) -> None:
        spec = registry.get_spec("ti")
        self.assertEqual(spec.label, "TI Store")
        self.assertEqual(spec.hosts, ("transact.ti.com",))
        self.assertTrue(spec.search_reads_offers)
        self.assertTrue(spec.standard_packaging)
        self.assertTrue(spec.limits_storage)
        self.assertEqual(spec.max_batch, 1)
        provider, _ = _provider()
        self.assertIsInstance(provider, FamilySearch)
        self.assertIsInstance(provider, CallCounting)

    def test_lookup_mpn_acquires_token_reads_offer_and_reuses_token(self) -> None:
        provider, transport = _provider(
            _token_ok("tok-abc"),
            _response(200, _product_payload()),
            _response(200, _product_payload(tiPartNumber="LP2982AIM5-3.3/NOPB", quantity=320)),
        )
        matches = provider.lookup_mpn("LM358DR", manufacturer="TI")
        self.assertEqual(len(matches), 1)
        match = matches[0]
        self.assertEqual(match.provider, "ti")
        self.assertEqual(match.sku, "LM358DR")
        self.assertEqual(match.mpn, "LM358DR")
        self.assertEqual(match.manufacturer, "Texas Instruments")
        self.assertEqual(match.product_url, "https://www.ti.com/product/LM358/part-details/LM358DR")

        offer = match.offer
        self.assertIsNotNone(offer)
        assert offer is not None
        self.assertEqual(offer.stock, 12400)
        self.assertEqual(offer.moq, 1)
        self.assertEqual(offer.packaging, Packaging.TAPE_REEL)
        self.assertEqual(offer.reel_size, 2500)
        self.assertEqual(offer.currency, "INR")
        self.assertEqual(
            offer.price_breaks,
            (PriceBreak(1, Decimal("35.5")), PriceBreak(100, Decimal("23.75"))),
        )
        self.assertEqual(offer.lifecycle, Lifecycle.ACTIVE)
        # Null forecastQuantity entries are skipped per TI's OpenAPI spec.
        self.assertEqual(offer.incoming, (Incoming(5000, date(2027, 1, 15)),))
        self.assertEqual(dict(offer.facts), {"eccn": "EAR99", "hts_us": "8542330001"})
        # Standard packaging + 1-piece first break => Prism reads cut tape for partial reel sales.
        self.assertEqual(
            packaging_hints.sold_as(offer.packaging, offer.reel_size, offer.price_breaks[0].quantity),
            (Packaging.CUT_TAPE, None, True),
        )

        # Second call reuses the cached token and encodes /NOPB without embedded newlines.
        second = provider.lookup_mpn("LP2982AIM5-3.3/NOPB\n")
        self.assertEqual(len(second), 1)
        self.assertEqual(second[0].sku, "LP2982AIM5-3.3/NOPB")
        self.assertEqual(provider.calls, 3)
        self.assertEqual(len(transport.calls), 3)

        token_call, first_call, second_call = transport.calls
        self.assertEqual(token_call["method"], "POST")
        self.assertEqual(token_call["url"], ti.TOKEN_URL)
        form = parse_qs(bytes(token_call["body"]).decode("utf-8"))
        self.assertEqual(form["grant_type"], ["client_credentials"])
        self.assertEqual(form["client_id"], ["ti-cid"])
        self.assertEqual(form["client_secret"], ["ti-sec"])

        parsed = urlsplit(str(first_call["url"]))
        self.assertEqual(parsed.path, "/v2/store/products/LM358DR")
        self.assertEqual(parse_qs(parsed.query), {"currency": ["INR"]})
        self.assertEqual(first_call["headers"]["Authorization"], "Bearer tok-abc")
        self.assertEqual(urlsplit(str(second_call["url"])).path, "/v2/store/products/LP2982AIM5-3.3%2FNOPB")

    def _listed(self, number: str):
        live = next(item for item in load_recording("ti_parts.json")["answers"] if item["tiPartNumber"] == number)
        provider, transport = _provider(_token_ok(), _response(200, live), currency="USD")
        return provider, transport, live

    def test_a_number_is_asked_for_in_capitals(self) -> None:
        provider, transport, _ = self._listed("LM5164DDAR")
        self.assertEqual([match.sku for match in provider.lookup_mpn("lm5164ddar")], ["LM5164DDAR"])
        self.assertIn("/v2/store/products/LM5164DDAR?", transport.calls[1]["url"])

    def test_an_order_limit_below_the_stock_caps_the_prices(self) -> None:
        provider, _, live = self._listed("TXB0108RGYR")
        self.assertEqual((live["limit"], live["quantity"]), (10, 300))
        offer = provider.get_offers(["TXB0108RGYR"])[0]
        self.assertEqual((offer.stock, offer.price_up_to, [brk.quantity for brk in offer.price_breaks]), (300, 10, [1]))

    def test_a_limit_of_the_whole_stock_leaves_the_prices(self) -> None:
        provider, _, live = self._listed("TPS62130RGTT")
        self.assertEqual(live["limit"], live["quantity"])
        offer = provider.get_offers(["TPS62130RGTT"])[0]
        self.assertIsNone(offer.price_up_to)
        self.assertEqual([brk.quantity for brk in offer.price_breaks], [1, 100, 250, 1000])

    def test_package_and_carrier_words(self) -> None:
        provider, _, _ = self._listed("LM5164DDAR")
        match = provider.lookup_mpn("LM5164DDAR")[0]
        self.assertEqual(dict(match.parameters)["Package type"], "HSOIC (DDA)")
        assert match.offer is not None
        self.assertEqual(match.offer.packaging, Packaging.CUT_TAPE)
        provider, _, live = self._listed("TL431ACLP")
        self.assertEqual(live["packageCarrier"], "See ti.com")
        with self.assertNoLogs("app.services.supply", level="INFO"):
            self.assertEqual(provider.get_offers(["TL431ACLP"])[0].packaging, Packaging.UNKNOWN)

    def test_lookup_mpn_returns_empty_on_404_and_drops_non_https_links(self) -> None:
        provider, _ = _provider(
            _token_ok(),
            _response(404, {"errors": [{"errorCode": "ERR-TICOM-INV-API-1002"}]}),
            _response(200, _product_payload(buyNowUrl="http://insecure.example.com/p")),
        )
        self.assertEqual(provider.lookup_mpn("RC0402FR-0710KL"), [])
        found = provider.lookup_mpn("LM358DR")
        self.assertEqual(len(found), 1)
        self.assertEqual(found[0].product_url, "")
        assert found[0].offer is not None
        self.assertEqual(found[0].offer.product_url, "")

    def test_lookup_family_pages_across_gpn_results(self) -> None:
        page0 = {
            "content": [_product_payload(tiPartNumber="LM358DR"), _product_payload(tiPartNumber="LM358PWR")],
            "first": True,
            "last": False,
            "number": 0,
            "size": 20,
            "numberOfElements": 2,
            "totalElements": 3,
            "totalPages": 2,
        }
        page1 = {
            "content": [_product_payload(tiPartNumber="LM358DGKR"), _product_payload(tiPartNumber="LM358DR")],
            "first": False,
            "last": True,
            "number": 1,
            "size": 20,
            "numberOfElements": 2,
            "totalElements": 3,
            "totalPages": 2,
        }
        provider, transport = _provider(_token_ok(), _response(200, page0), _response(200, page1), currency="USD")
        matches = provider.lookup_family("LM358")
        self.assertEqual([m.sku for m in matches], ["LM358DR", "LM358PWR", "LM358DGKR"])
        self.assertEqual(len(transport.calls), 3)
        q0 = parse_qs(urlsplit(str(transport.calls[1]["url"])).query)
        q1 = parse_qs(urlsplit(str(transport.calls[2]["url"])).query)
        self.assertEqual(q0, {"currency": ["USD"], "gpn": ["LM358"], "exclude-evms": ["true"], "page": ["0"], "size": ["20"]})
        self.assertEqual(q1["page"], ["1"])

    def test_get_offers_skips_404_maps_lifecycle_packaging_and_currency_fallback(self) -> None:
        provider, _ = _provider(
            _token_ok(),
            _response(404, {}),
            _response(
                200,
                _product_payload(
                    tiPartNumber="OPA211AIDR",
                    lifeCycle="NRND",
                    packageCarrier="TRAY",
                    pricing=[{"currency": "USD", "priceBreaks": [{"priceBreakQuantity": 1, "price": 4.5}]}],
                ),
            ),
            _response(
                200,
                _product_payload(
                    tiPartNumber="TPS7A2033PDBVR",
                    lifeCycle="PREVIEW",
                    packageCarrier="WAFFLE",
                    pricing=[{"currency": "USD", "priceBreaks": [{"priceBreakQuantity": 1, "price": 0.15}]}],
                ),
            ),
            currency="EUR",
        )
        offers = provider.get_offers(["MISSING", "OPA211AIDR", "OPA211AIDR", "TPS7A2033PDBVR"])
        self.assertEqual([o.sku for o in offers], ["OPA211AIDR", "TPS7A2033PDBVR"])

        nrnd, preview = offers
        self.assertEqual(nrnd.lifecycle, Lifecycle.NRND)
        self.assertEqual(nrnd.packaging, Packaging.TRAY)
        self.assertIsNone(nrnd.reel_size)
        # EUR wasn't returned, so it falls back to the first valid currency returned (USD).
        self.assertEqual(nrnd.currency, "USD")
        self.assertEqual(nrnd.price_breaks, (PriceBreak(1, Decimal("4.5")),))

        self.assertEqual(preview.lifecycle, Lifecycle.UNKNOWN)
        self.assertEqual(preview.packaging, Packaging.TRAY)

    def test_get_part_data_and_404_fallback(self) -> None:
        provider, _ = _provider(_token_ok(), _response(200, _product_payload()), _response(404, {}))
        match = PartMatch(provider="ti", sku="LM358DR", mpn="LM358DR", manufacturer="Texas Instruments", description="Old")
        data = provider.get_part_data(match)
        self.assertEqual(data.description, "Dual Operational Amplifier")
        self.assertEqual(data.package_name, "SOIC (D)")
        self.assertIn(("Generic part number", "LM358"), data.parameters)
        self.assertIn(("Custom reel available", "Yes"), data.parameters)

        missing = provider.get_part_data(PartMatch(provider="ti", sku="GONE", mpn="GONE", manufacturer="Texas Instruments"))
        self.assertEqual(missing.package_name, "")

    def test_missing_credentials_and_token_renewal_on_401(self) -> None:
        missing, transport = _provider(credentials={"client_id": "", "client_secret": ""})
        with self.assertRaises(AuthError):
            missing.lookup_mpn("LM358DR")
        self.assertEqual(transport.calls, [])

        provider, transport = _provider(
            _token_ok("stale"),
            _response(401, {"errors": [{"errorCode": "ERR-TICOM-INV-API-1004"}]}),
            _token_ok("fresh"),
            _response(200, _product_payload()),
        )
        matches = provider.lookup_mpn("LM358DR")
        self.assertEqual(len(matches), 1)
        self.assertEqual(provider.calls, 4)
        self.assertEqual(transport.calls[3]["headers"]["Authorization"], "Bearer fresh")

    def test_error_responses_map_to_contract_errors(self) -> None:
        for step, expected in (
            (_response(429, {"errors": [{"errorCode": "TI-API-00235"}]}, Retry_After="30"), RateLimited),
            (_response(500, {"errors": [{"errorCode": "TI-API-00556"}]}), Unavailable),
            (_response(200, "<html>Access Denied</html>", Content_Type="text/html"), Blocked),
            (_response(200, "not-json", Content_Type="application/json"), ProviderError),
        ):
            with self.subTest(expected=expected.__name__):
                provider, _ = _provider(_token_ok(), step)
                with self.assertRaises(expected):
                    provider.lookup_mpn("LM358DR")


if __name__ == "__main__":
    unittest.main()
