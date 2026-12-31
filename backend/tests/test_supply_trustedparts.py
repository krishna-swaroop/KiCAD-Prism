"""TrustedParts.com (ECIA) Inventory API v2 provider & cross-connector deduplication tests.

No network. A scripted transport stands in for ``api.trustedparts.com`` under the real
``SafeHttpClient`` and ``HttpProvider`` stack, replaying payloads matching TrustedParts'
published OpenAPI v2.0 schema (``inventory-api-v2/swagger.json``).
"""

from __future__ import annotations

import json
import sys
import unittest
from datetime import datetime, timezone
from decimal import Decimal
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.services.supply import stock as supply_stock  # noqa: E402
from app.services.supply.http_client import HttpResponse, SafeHttpClient  # noqa: E402
from app.services.supply.models import PartMatch, PriceBreak  # noqa: E402
from app.services.supply.providers import registry, trustedparts  # noqa: E402
from app.services.supply.providers.base import (  # noqa: E402
    AuthError,
    BatchSearch,
    Blocked,
    CallCounting,
    ConnectionCheck,
    FamilySearch,
    ProviderConfig,
    ProviderError,
    RateLimited,
    Unavailable,
)
from app.services.supply.vocabulary import Lifecycle, Packaging  # noqa: E402

NOW = datetime(2026, 12, 23, 1, 0, tzinfo=timezone.utc)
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


def _dist_result(
    *,
    dpn: str = "TTI-AD4115BCPZ",
    stock: int = 3000,
    price1: float = 12.50,
    price100: float = 10.20,
    currency: str = "USD",
    moq: int = 1,
    multiple: int = 1,
    pkg: str = "Cut Tape",
    buy_url: str = "https://www.tti.com/content/ttiinc/en/apps/part-detail.html?partsNumber=AD4115BCPZ",
) -> dict[str, object]:
    return {
        "Description": "24-Bit Sigma-Delta ADC, LFCSP-40",
        "DistributorPartNumber": dpn,
        "Compliance": {
            "RoHS": [
                {"Region": "EU", "IsCompliant": True, "Description": "RoHS Compliant"},
            ]
        },
        "Stock": {"QuantityOnHand": stock, "Availability": "In Stock"},
        "Links": [
            {"Type": "distributor", "Url": buy_url},
            {"Type": "datasheet", "Url": "https://www.analog.com/media/en/technical-documentation/data-sheets/ad4115.pdf"},
        ],
        "Pricing": {
            "CurrencyCode": currency,
            "MinimumQuantity": moq,
            "QuantityMultiple": multiple,
            "Prices": [
                {"Quantity": 1, "Amount": price1, "FormattedAmount": f"${price1:.2f}"},
                {"Quantity": 100, "Amount": price100, "FormattedAmount": f"${price100:.2f}"},
            ],
        },
        "Packaging": [{"PackageType": pkg, "MinimumOrderQuantity": moq}],
    }


def _part_result(
    mpn: str = "AD4115BCPZ",
    mfr: str = "Analog Devices",
    distributors: list[dict[str, object]] | None = None,
    **overrides: object,
) -> dict[str, object]:
    base: dict[str, object] = {
        "PartNumber": mpn,
        "Manufacturer": mfr,
        "ManufacturerId": 10,
        "ProductUrl": f"https://www.trustedparts.com/en/part/analog-devices/{mpn}",
        "DatasheetUrl": "https://www.analog.com/media/en/technical-documentation/data-sheets/ad4115.pdf",
        "IsAffectedByTariff": False,
        "LifecycleRisk": "Active",
        "Specifications": [{"Key": "Package", "Value": "LFCSP-40"}],
        "Distributors": distributors
        if distributors is not None
        else [
            {"Id": 1, "Name": "DigiKey", "DistributorResults": [_dist_result(dpn="DK-AD4115", stock=5000)]},
            {"Id": 2, "Name": "Mouser Electronics", "DistributorResults": [_dist_result(dpn="MS-AD4115", stock=4000)]},
            {"Id": 3, "Name": "element14 APAC", "DistributorResults": [_dist_result(dpn="E14-AD4115", stock=2000)]},
            {"Id": 4, "Name": "Arrow Electronics", "DistributorResults": [_dist_result(dpn="AR-AD4115", stock=1800)]},
            {"Id": 5, "Name": "TTI", "DistributorResults": [_dist_result(dpn="TTI-AD4115", stock=3000, price1=12.50, price100=10.20)]},
            {"Id": 6, "Name": "Future Electronics", "DistributorResults": [_dist_result(dpn="FE-AD4115", stock=1500, price1=12.10, price100=9.95)]},
        ],
    }
    base.update(overrides)
    return base


class _ScriptedTransport:
    def __init__(self, responses: list[HttpResponse]) -> None:
        self._responses = list(responses)
        self.requests: list[tuple[str, str, dict[str, str], dict[str, object]]] = []

    def send(self, *, method, target, headers, body, timeout, max_bytes) -> HttpResponse:
        _ = (timeout, max_bytes)
        parsed = json.loads(body.decode("utf-8")) if body else {}
        self.requests.append((method, target.url, dict(headers), parsed))
        if not self._responses:
            raise AssertionError(f"unexpected request {method} {target.url}")
        return self._responses.pop(0)


def _provider(
    responses: list[HttpResponse],
    *,
    storefront: str = "IN",
    currency: str = "INR",
    api_key: str = "tp-live-key",
    active_providers: frozenset[str] = frozenset(),
) -> tuple[trustedparts.TrustedPartsProvider, _ScriptedTransport]:
    transport = _ScriptedTransport(responses)
    client = SafeHttpClient(trustedparts.ALLOWED_HOSTS, transport=transport, resolve=lambda _h: [PUBLIC])
    config = ProviderConfig(
        connector_id="conn_tp",
        storefront=storefront,
        currency=currency,
        account="acct_tp",
        credentials={"api_key": api_key},
        active_providers=active_providers,
    )
    provider = trustedparts.TrustedPartsProvider(config, client=client, clock=lambda: NOW, sleep=lambda _s: None)
    return provider, transport


class TrustedPartsProviderTests(unittest.TestCase):
    def test_registered_in_registry(self) -> None:
        spec = registry.get_spec("trustedparts")
        self.assertEqual(spec.label, "TrustedParts.com")
        self.assertEqual(spec.hosts, ("api.trustedparts.com",))
        self.assertEqual(spec.max_batch, 50)
        self.assertEqual(spec.search_batch, 50)
        self.assertEqual(spec.stock_pooling, "pooled")
        self.assertTrue(spec.search_reads_offers)
        self.assertTrue(spec.groups_by_part)
        self.assertEqual(spec.required_credentials, ("api_key",))

    def test_native_provider_mapping_covers_regional_variants(self) -> None:
        self.assertEqual(trustedparts.native_provider_for("DigiKey"), "digikey")
        self.assertEqual(trustedparts.native_provider_for("Digi-Key Electronics"), "digikey")
        self.assertEqual(trustedparts.native_provider_for("Mouser Electronics"), "mouser")
        self.assertEqual(trustedparts.native_provider_for("element14 APAC"), "farnell")
        self.assertEqual(trustedparts.native_provider_for("Farnell Europe"), "farnell")
        self.assertEqual(trustedparts.native_provider_for("Newark"), "farnell")
        self.assertEqual(trustedparts.native_provider_for("Arrow Electronics"), "arrow")
        self.assertEqual(trustedparts.native_provider_for("Verical"), "arrow")
        self.assertEqual(trustedparts.native_provider_for("Avnet Abacus"), "avnet")
        self.assertEqual(trustedparts.native_provider_for("EBV Elektronik"), "avnet")
        self.assertEqual(trustedparts.native_provider_for("Transfer Multisort Elektronik"), "tme")
        self.assertEqual(trustedparts.native_provider_for("Texas Instruments"), "ti")
        self.assertEqual(trustedparts.native_provider_for("Samtec"), "samtec")
        self.assertIsNone(trustedparts.native_provider_for("TTI"))
        self.assertIsNone(trustedparts.native_provider_for("Future Electronics"))
        self.assertIsNone(trustedparts.native_provider_for("Rochester Electronics"))

    def test_skips_active_direct_connectors_and_bridges_unconnected_ones(self) -> None:
        # DigiKey, Mouser, element14 (farnell), TME are active; Arrow is NOT yet connected natively.
        active = frozenset({"digikey", "mouser", "farnell", "tme"})
        provider, transport = _provider(
            [_response(200, {"PartResults": [_part_result()]})],
            active_providers=active,
        )
        self.assertIsInstance(provider, CallCounting)
        self.assertIsInstance(provider, BatchSearch)
        self.assertIsInstance(provider, FamilySearch)
        self.assertIsInstance(provider, ConnectionCheck)

        matches = provider.lookup_mpn("AD4115BCPZ")
        self.assertEqual(provider.calls, 1)
        # DigiKey, Mouser, element14 APAC skipped; Arrow, TTI, Future kept!
        kept_dists = [dict(m.parameters)["Authorized distributor"] for m in matches]
        self.assertEqual(kept_dists, ["Arrow Electronics", "TTI", "Future Electronics"])

        # Verify request shape & X-Api-Key header (not leaked in JSON body)
        method, url, headers, body = transport.requests[0]
        self.assertEqual(method, "POST")
        self.assertEqual(url, trustedparts.SEARCH_URL)
        self.assertEqual(headers["X-Api-Key"], "tp-live-key")
        self.assertNotIn("ApiKey", body)
        self.assertEqual(body["CountryCode"], "IN")
        self.assertEqual(body["CurrencyCode"], "INR")
        self.assertTrue(body["ExactMatch"])
        self.assertFalse(body["UseCachedData"])
        self.assertEqual(body["Queries"], [{"SearchToken": "AD4115BCPZ"}])

    def test_enabling_native_arrow_connector_suppresses_arrow_and_prevents_double_counting(self) -> None:
        # Now native Arrow is enabled too -> Arrow Electronics is dropped by TrustedParts.
        active = frozenset({"digikey", "mouser", "farnell", "tme", "arrow"})
        provider, _ = _provider(
            [_response(200, {"PartResults": [_part_result()]})],
            active_providers=active,
        )
        matches = provider.lookup_mpn("AD4115BCPZ")
        kept_dists = [dict(m.parameters)["Authorized distributor"] for m in matches]
        self.assertEqual(kept_dists, ["TTI", "Future Electronics"])

        # Feed native DigiKey (5000) + native element14 (2000) + TrustedParts offers into Prism's real stock.aggregate():
        rows = [
            {"connector_id": "c_dk", "sku": "DK-AD4115", "provider": "digikey", "pool": "p_dk", "stock": 5000, "marketplace": False, "fetched_at": NOW, "packaging": "cut_tape"},
            {"connector_id": "c_e14", "sku": "E14-AD4115", "provider": "farnell", "pool": "p_e14", "stock": 2000, "marketplace": False, "fetched_at": NOW, "packaging": "cut_tape"},
        ]
        for m in matches:
            assert m.offer is not None
            rows.append({
                "connector_id": "c_tp",
                "sku": m.sku,
                "provider": "trustedparts",
                "pool": "p_tp",
                "stock": m.offer.stock,
                "marketplace": False,
                "fetched_at": NOW,
                "packaging": m.offer.packaging.value,
            })
        agg = supply_stock.aggregate(rows)
        # DigiKey 5000 + element14 2000 + TrustedParts pooled max(TTI 3000, Future 1500) = 10000 (zero double-counting!)
        self.assertEqual(agg.total, 10000)
        self.assertEqual(agg.holders, 3)

    def test_batch_search_chunks_at_50_and_matches_normalized_mpn(self) -> None:
        mpns = [f"PART-{i:03d}" for i in range(55)]
        resp1 = {"PartResults": [_part_result(mpn="PART000", distributors=[{"Id": 5, "Name": "TTI", "DistributorResults": [_dist_result(dpn="T0")]}])]}
        resp2 = {"PartResults": [_part_result(mpn="PART-054", distributors=[{"Id": 5, "Name": "TTI", "DistributorResults": [_dist_result(dpn="T54")]}])]}
        provider, transport = _provider([_response(200, resp1), _response(200, resp2)])

        found = provider.lookup_mpns(mpns)
        self.assertEqual(provider.calls, 2)
        self.assertEqual(len(transport.requests[0][3]["Queries"]), 50)
        self.assertEqual(len(transport.requests[1][3]["Queries"]), 5)
        self.assertEqual(len(found["PART-000"]), 1)  # punctuation-insensitive match_key!
        self.assertEqual(len(found["PART-054"]), 1)
        self.assertEqual(found["PART-001"], [])

    def test_get_offers_batches_skus_by_mpn_and_parses_offer_fields(self) -> None:
        sku_tti = trustedparts.sku_of("AD4115BCPZ", 5, "TTI-AD4115")
        sku_fe = trustedparts.sku_of("AD4115BCPZ", 6, "FE-AD4115")
        sku_dk = trustedparts.sku_of("AD4115BCPZ", 1, "DK-AD4115")
        provider, _ = _provider(
            [_response(200, {"PartResults": [_part_result()]})],
            active_providers=frozenset({"digikey"}),
        )
        # Asking for TTI, Future, and a now-suppressed DigiKey SKU in one batch -> 1 API call; DigiKey dropped!
        offers = provider.get_offers([sku_tti, sku_dk, sku_fe])
        self.assertEqual(provider.calls, 1)
        self.assertEqual([o.sku for o in offers], [sku_tti, sku_fe])

        o = offers[0]
        self.assertEqual(o.stock, 3000)
        self.assertEqual(o.currency, "USD")
        self.assertEqual(o.packaging, Packaging.CUT_TAPE)
        self.assertEqual(o.lifecycle, Lifecycle.ACTIVE)
        self.assertTrue(o.rohs)
        self.assertEqual(o.price_breaks, (PriceBreak(1, Decimal("12.50")), PriceBreak(100, Decimal("10.20"))))
        self.assertIn("tti.com", o.product_url)
        self.assertEqual(dict(o.facts)["rohs_status"], "EU: RoHS Compliant")

    def test_family_search_and_check_connection_and_part_data(self) -> None:
        provider, transport = _provider([
            _response(200, {"PartResults": [_part_result()]}),
            _response(200, {"PartResults": []}),
            _response(200, {"PartResults": [_part_result()]}),
        ])
        fam = provider.lookup_family("AD4115")
        self.assertGreater(len(fam), 0)
        self.assertFalse(transport.requests[0][3]["ExactMatch"])

        provider.check_connection()
        self.assertTrue(transport.requests[1][3]["UseCachedData"])

        sku_tti = trustedparts.sku_of("AD4115BCPZ", 5, "TTI-AD4115")
        stub = PartMatch(provider="trustedparts", sku=sku_tti, mpn="AD4115BCPZ", manufacturer="Analog Devices")
        pdata = provider.get_part_data(stub)
        self.assertEqual(dict(pdata.parameters)["Package"], "LFCSP-40")
        self.assertEqual(dict(pdata.parameters)["Authorized distributor"], "TTI")

    def test_errors_and_missing_key(self) -> None:
        no_key, _ = _provider([], api_key="")
        with self.assertRaises(AuthError):
            no_key.check_connection()

        for msg, exc_type in [
            ("Invalid API key provided.", AuthError),
            ("Rate limit exceeded for live data.", RateLimited),
            ("Search query malformed", ProviderError),
        ]:
            p, _ = _provider([_response(200, {"ErrorMessage": msg, "PartResults": []})])
            with self.assertRaises(exc_type):
                p.lookup_mpn("LM358DR")

        for status, exc_type, body, hdrs in [
            (401, AuthError, {"ErrorMessage": "Unauthorized"}, {}),
            (429, RateLimited, {"ErrorMessage": "Too many requests"}, {"retry-after": "10"}),
            (503, Unavailable, {"ErrorMessage": "Down"}, {}),
            (403, Blocked, "<html><body>Blocked</body></html>", {"content-type": "text/html"}),
        ]:
            p, _ = _provider([_response(status, body, **hdrs)])
            with self.assertRaises(exc_type):
                p.lookup_mpn("LM358DR")


if __name__ == "__main__":
    unittest.main()
