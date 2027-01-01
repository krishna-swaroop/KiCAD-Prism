"""What every registered provider must offer, and every built-in web adapter, and the template, through the contract kit
(``supply_provider_kit``).

DigiKey, Mouser, Farnell, Samtec and TME replay what the live services answered. TI replays
made-up figures in the shape of its live answers, which its API terms do not allow to be published. Avnet and Arrow replay answers shaped by their
documentation (no key was available to record them); replace them with recordings as soon as one is.
"""

from __future__ import annotations

import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
sys.path.insert(0, str(Path(__file__).resolve().parent))

from app.services.supply.providers import arrow, avnet, digikey, farnell, mouser, registry, samtec, template, ti, tme  # noqa: E402
from app.services.supply.providers.base import CAPABILITIES, CAP_OFFERS, CAP_SEARCH, ProviderConfig  # noqa: E402
from supply_provider_kit import ContractChecks, load_recording  # noqa: E402

PRICE_PATH = "/external/getPriceAndQuantity/"


def variation(sku="296-1395-1-ND", package="Cut Tape (CT)", stock=5000, moq=1, prices=((1, 0.5), (100, 0.3)), marketplace=False):
    return {
        "DigiKeyProductNumber": sku, "PackageType": {"Id": 1, "Name": package}, "QuantityAvailableforPackageType": stock,
        "MinimumOrderQuantity": moq, "MarketPlace": marketplace,
        "StandardPricing": [{"BreakQuantity": q, "UnitPrice": p, "TotalPrice": q * p} for q, p in prices],
    }


def dk_product(variations=None, *, status="Active", discontinued=False, end_of_life=False, weeks="14", rohs="ROHS3 Compliant"):
    return {
        "Description": {"ProductDescription": "IC OPAMP GP 2 CIRCUIT 8SOIC", "DetailedDescription": "..."},
        "Manufacturer": {"Id": 296, "Name": "Texas Instruments"}, "ManufacturerProductNumber": "LM358DR",
        "ProductUrl": "https://www.digikey.it/it/products/detail/texas-instruments/LM358DR/404606",
        "DatasheetUrl": "https://www.ti.com/lit/ds/symlink/lm358.pdf", "ProductVariations": variations or [variation()],
        "ProductStatus": {"Id": 0, "Status": status}, "Discontinued": discontinued, "EndOfLife": end_of_life,
        "ManufacturerLeadWeeks": weeks, "Classifications": {"RohsStatus": rohs, "ReachStatus": "REACH Unaffected"},
        "Category": {"CategoryId": 685, "Name": "Linear - Amplifiers"},
        "Parameters": [{"ParameterId": 1, "ParameterText": "Number of Circuits", "ValueText": "2"}],
    }


def dk_details(product, currency="EUR"):
    return {"SearchLocaleUsed": {"Site": "IT", "Language": "en", "Currency": currency}, "Product": product}


def source_part(identifier="V72:1", **over):
    part = {
        "packSize": 3000, "minimumOrderQuantity": 3000, "sourcePartId": identifier,
        "Prices": {"resaleList": [
            {"displayPrice": "$0.0990", "price": 0.099, "minQty": 3000, "maxQty": 5999},
            {"displayPrice": "$0.0800", "price": 0.08, "minQty": 6000, "maxQty": 9999999, "vipPrice": 0.05},
        ]},
        "Availability": [{"fohQty": 12000, "availabilityCd": "INSTK", "availabilityMessage": "In Stock", "pipeline": []}],
        "inStock": True, "mfrLeadTime": 12, "arrowLeadTime": 8, "isNcnr": False, "isNpi": False, "isASA": False,
        "eccnCode": "EAR99", "htsCode": "8541100080", "containerType": "Reel", "resources": [{"type": "detail", "uri": "https://arrow.example/line"}],
    }
    return part | over


def arrow_source(code="ACNA", currency="USD", parts=None):
    return {"currency": currency, "sourceCd": code, "displayName": code.title(), "sourceParts": parts if parts is not None else [source_part()]}


def arrow_item(number="BAV99", sources=None, **over):
    row = {
        "itemId": 1, "partNum": number, "manufacturer": {"mfrCd": "NXP", "mfrName": "Nexperia"}, "desc": "DIODE ARRAY", "packageType": "SOT-23",
        "resources": [{"type": "part_detail", "uri": "https://www.arrow.com/en/products/bav99/nexperia"}, {"type": "api_part_detail", "uri": "http://api/x"}],
        "EnvData": {"compliance": [{"displayLabel": "eurohs", "displayValue": "Compliant"}, {"displayLabel": "cnrohs", "displayValue": "Unknown"}]},
        "InvOrg": {"webSites": [{"code": "arrow.com", "name": "Arrow", "sources": sources if sources is not None else [arrow_source()]}]},
        "hasDatasheet": True, "categoryName": "Diodes", "status": "Active",
    }
    return row | over


def arrow_answer(*items, success=True, message="", code=0):
    return {"itemserviceresult": {
        "serviceMetaData": [{"version": "4.0.0"}],
        "transactionArea": [{"response": {"returnCode": code, "returnMsg": message, "success": success}, "responseSequence": {"totalItems": len(items)}}],
        "data": [{"resources": [], "PartList": list(items)}],
    }}


def avnet_line(asked="CR0402-FX-1003GLF", **over):
    row = {
        "ORIGINAL_LINE": 1, "PART_NUMBER": asked, "DEMAND_QTY": 1, "PART_NUMBER_OUT": asked, "MANUFACTURER_NAME_OUT": "BOURNS",
        "DEMAND_QTY_OUT": 1, "FREE_STOCK": 25000, "MIN_ORDER_QTY": 100, "PACKAGE_TYPE": "Tape & Reel", "PACK_SIZE": 10000,
        "MATERIAL_STATUS": "Active", "ROHSL": "RoHS Compliant", "MARKET_PRICE": 0.0123, "CURRENCY_OUT": "EUR", "LEAD_TIME": 70,
        "ECCN_NUMBER": "EAR99", "EOL_PCN": "", "PART_NUMBER_DESC": "RES 100K 1% 0402", "ERROR": "",
    }
    return row | over


SECRET = "s3cr3t-value-0123456789"


def build(spec):
    credentials = {field.name: SECRET for field in spec.credential_fields}
    storefront = spec.storefronts[0] if spec.storefronts else ""
    return spec.factory(ProviderConfig(connector_id="c1", storefront=storefront, currency="EUR", credentials=credentials))


class ProviderContractTests(unittest.TestCase):
    def specs(self):
        registry.load_plugins()
        return registry.list_specs(include_dev=True)

    def test_there_are_providers_to_check(self) -> None:
        self.assertGreaterEqual({spec.key for spec in self.specs()} & {"tme", "mouser", "digikey", "farnell", "lcsc", "csv", "fake"}, {"tme", "mouser", "digikey", "farnell", "lcsc", "csv", "fake"})

    def test_every_spec_describes_itself_completely(self) -> None:
        for spec in self.specs():
            with self.subTest(provider=spec.key):
                self.assertTrue(spec.label.strip())
                self.assertTrue(spec.capabilities <= CAPABILITIES)
                self.assertIn(CAP_OFFERS, spec.capabilities, "a provider that cannot read offers has no use")
                self.assertGreaterEqual(spec.max_batch, 1)
                self.assertIn(spec.stock_pooling, ("pooled", "separate"))
                self.assertEqual(len(spec.storefronts), len(set(spec.storefronts)), "storefronts repeat")
                self.assertTrue(all(field.label.strip() for field in spec.credential_fields))
                self.assertEqual(spec.required_credentials, tuple(field.name for field in spec.credential_fields))
                if not spec.metered:
                    self.assertEqual(spec.default_daily_budget, 0, "a free provider has no call budget")
                if spec.metered and not spec.dev_only:
                    self.assertTrue(spec.hosts, "a provider that calls out names the hosts it calls")
                if spec.csv_fed:
                    self.assertEqual(spec.hosts, (), "a file upload calls nothing")

    def test_every_factory_builds_without_touching_the_network(self) -> None:
        for spec in self.specs():
            with self.subTest(provider=spec.key):
                provider = build(spec)
                for method in ("lookup_mpn", "get_offers", "get_part_data"):
                    self.assertTrue(callable(getattr(provider, method, None)), method)
                if CAP_SEARCH in spec.capabilities:
                    self.assertTrue(callable(provider.lookup_mpn))

    def test_credentials_never_show_in_a_config_or_a_provider_repr(self) -> None:
        for spec in self.specs():
            with self.subTest(provider=spec.key):
                config = ProviderConfig(connector_id="c1", credentials={field.name: SECRET for field in spec.credential_fields})
                self.assertNotIn(SECRET, repr(config))
                self.assertNotIn(SECRET, repr(build(spec)))


def _tme_recording() -> dict:
    """The TME answers recorded on 11 Oct 2026, in the order the kit asks: search, the two offers calls, part data."""

    live = load_recording("tme_live_lm358dr.json")
    return {"name": "tme_live_lm358dr.json", "provider": "tme", "mpn": "LM358DR", "calls": [
        {"method": "GET", "path": "/products", "answer": live["products_lookup"]},
        {"method": "GET", "path": "/products", "answer": live["products"]},
        {"method": "GET", "path": "/products/data", "answer": live["products_data"]},
        {"method": "GET", "path": "/products", "answer": live["products"]},
    ]}


def _digikey_pages() -> dict:
    """A search of 13 products over two pages, then one details call per offer read and one for the part data."""

    products = [dk_product([variation(sku=f"{n}-ND")]) for n in range(13)]
    keyword = "/products/v4/search/keyword"

    def details(n: int) -> dict:
        return {"method": "GET", "path": f"/products/v4/search/{n}-ND/productdetails", "answer": dk_details(products[n])}

    return {"name": "two search pages", "provider": "digikey", "mpn": "LM358DR", "calls": [
        {"method": "POST", "path": keyword, "answer": {"ExactMatches": [], "Products": products[:10], "ProductsCount": 13}},
        {"method": "POST", "path": keyword, "answer": {"ExactMatches": [], "Products": products[10:], "ProductsCount": 13}},
        details(0), details(1), details(2), details(0),
    ]}


def _avnet_recording() -> dict:
    asked = "CR0402-FX-1003GLF"
    return {"name": "avnet documented", "provider": "avnet", "mpn": asked, "calls": [
        {"method": "POST", "path": PRICE_PATH, "answer": [avnet_line(asked)]},
        {"method": "POST", "path": PRICE_PATH, "answer": [avnet_line(asked)]},
    ]}


def _arrow_recording() -> dict:
    found = arrow_item(sources=[arrow_source("ACNA", parts=[source_part("V72:1"), source_part("V72:2", containerType="Cut Tape")])])
    path = "/itemservice/v4/en/search/list"
    return {"name": "arrow documented", "provider": "arrow", "mpn": "BAV99", "calls": [
        {"method": "GET", "path": path, "answer": arrow_answer(found)},
        {"method": "GET", "path": path, "answer": arrow_answer(found)},
    ]}


def _samtec_recording() -> dict:
    """Samtec's answer recorded on 1 Jan 2027. One catalog address answers the search, the offers and the part data."""

    part = load_recording("samtec_live_parts.json")["in_stock"]
    call = {"method": "GET", "path": f"/catalog/v3/{part['part']}", "answer": part}
    return {"name": "samtec_live_parts.json", "provider": "samtec", "mpn": part["part"], "calls": [call, call, call]}


def _ti_recording() -> dict:
    """Made-up figures in the shape of TI's answer. One product address answers the search, the offers and the part data."""

    part = load_recording("ti_parts.json")["answers"][0]
    call = {"method": "GET", "path": f"/v2/store/products/{part['tiPartNumber']}", "answer": part}
    return {"name": "ti_parts.json", "provider": "ti", "mpn": part["tiPartNumber"], "calls": [call, call, call]}


class TemplateContract(ContractChecks, unittest.TestCase):
    spec = template.SPEC
    build = staticmethod(template.ExampleProvider)
    recordings = ("template_live_lm358dr.json",)
    currency = "EUR"

    def test_both_pages_are_read(self) -> None:
        run = self.replay("template_live_lm358dr.json")
        self.assertEqual([match.sku for match in run.matches], ["EX-LM358DR-CT", "EX-LM358DR-RL"])
        self.assertEqual(run.offer_calls, 1)
        self.assertEqual(run.data.parameters, (("Channels", "2"), ("Supply voltage", "3 V to 32 V")))


class DigiKeyContract(ContractChecks, unittest.TestCase):
    spec = digikey.SPEC
    build = staticmethod(digikey.DigiKeyProvider)
    recordings = ("digikey_live_calls_lm358dr.json", "digikey_live_abs07_32_768khz_7_t.json", _digikey_pages())
    storefront = "IT"


class MouserContract(ContractChecks, unittest.TestCase):
    spec = mouser.SPEC
    build = staticmethod(mouser.MouserProvider)
    recordings = ("mouser_live_calls_lm358dr.json", "mouser_live_abs07_32_768khz_7_t.json")


class FarnellContract(ContractChecks, unittest.TestCase):
    spec = farnell.SPEC
    build = staticmethod(farnell.FarnellProvider)
    recordings = ("farnell_live_calls_lm358dr.json",)
    storefront = "il.farnell.com"
    currency = "EUR"


class TmeContract(ContractChecks, unittest.TestCase):
    spec = tme.SPEC
    build = staticmethod(tme.TmeProvider)
    recordings = (_tme_recording(),)
    storefront = "AT"


class AvnetContract(ContractChecks, unittest.TestCase):
    spec = avnet.SPEC
    build = staticmethod(avnet.AvnetProvider)
    recordings = (_avnet_recording(),)


class ArrowContract(ContractChecks, unittest.TestCase):
    spec = arrow.SPEC
    build = staticmethod(arrow.ArrowProvider)
    recordings = (_arrow_recording(),)
    credentials = {"remote_ip": "198.51.100.7"}


class SamtecContract(ContractChecks, unittest.TestCase):
    spec = samtec.SPEC
    build = staticmethod(samtec.SamtecProvider)
    recordings = (_samtec_recording(),)


class TiContract(ContractChecks, unittest.TestCase):
    spec = ti.SPEC
    build = staticmethod(ti.TiProvider)
    recordings = (_ti_recording(),)


CONTRACTS = (DigiKeyContract, MouserContract, FarnellContract, TmeContract, AvnetContract, ArrowContract, SamtecContract, TiContract)


class EveryAdapterTests(unittest.TestCase):
    def test_every_registered_web_adapter_has_a_contract_test(self) -> None:
        web = {spec.key for spec in registry.list_specs(include_dev=True) if spec.hosts}
        self.assertEqual(web, {case.spec.key for case in CONTRACTS})

    def test_the_rest_call_nothing(self) -> None:
        for spec in registry.list_specs(include_dev=True):
            if not spec.hosts:
                with self.subTest(provider=spec.key):
                    self.assertTrue(spec.csv_fed or spec.dev_only, "an adapter without hosts reads a file or makes figures up")

    def test_the_template_is_not_registered(self) -> None:
        with self.assertRaises(registry.UnknownProvider):
            registry.get_spec(template.KEY)


if __name__ == "__main__":
    unittest.main()
