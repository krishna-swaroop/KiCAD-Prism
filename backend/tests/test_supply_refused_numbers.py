"""A distributor that refuses a whole search for one part number it does not accept.

Needs ``PRISM_DATABASE_URL``. Uses a disposable schema.
"""

from __future__ import annotations

import os
import sys
import unittest
import uuid
from datetime import datetime, timezone
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.services.supply.identity import match_key  # noqa: E402
from app.services.supply.models import PartMatch  # noqa: E402
from app.services.supply.providers.base import ProviderSpec, RequestRefused, Unavailable  # noqa: E402

POSTGRES_URL = os.environ.get("PRISM_DATABASE_URL", "").strip()
NOW = datetime(2026, 3, 1, 12, 0, tzinfo=timezone.utc)
BAD = "ACME100\u2212H"  # a typed minus sign


class OneByOne:
    """Finds every number but those it refuses, and refuses everything when ``down``."""

    def __init__(self, *refused: str, down: bool = False) -> None:
        self.refused, self.down, self.calls, self.asked = set(refused), down, 0, []

    def _answer(self, numbers: list[str]) -> list[PartMatch]:
        self.calls += 1
        self.asked.append(list(numbers))
        if self.down or self.refused & set(numbers):
            raise RequestRefused("HTTP 400")
        return [PartMatch(provider="picky", sku=f"S-{number}", mpn=number, manufacturer="Acme") for number in numbers]

    def lookup_mpn(self, mpn: str, manufacturer: str | None = None) -> list[PartMatch]:
        return self._answer([mpn])

    def get_offers(self, skus):
        return []

    def get_part_data(self, match):
        raise NotImplementedError


class Batched(OneByOne):
    def lookup_mpns(self, mpns):
        return {match_key(match.mpn): [match] for match in self._answer(list(mpns))}


@unittest.skipUnless(POSTGRES_URL, "PRISM_DATABASE_URL is required for supply database tests")
class RefusedNumberTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        from app.services.supply import discoverer, ledger, parts
        from app.services.supply.connectors import ConnectorService
        from app.services.supply.providers import registry
        from app.services.supply.store import SupplyStore
        from app.services.trackers.secrets import CredentialKeyring

        cls.discoverer, cls.ledger, cls.parts, cls.registry = discoverer, ledger, parts, registry
        cls.store = type("TestSupplyStore", (SupplyStore,), {"schema": f"supply_refused_test_{uuid.uuid4().hex[:8]}"})()
        cls.store.initialize()
        ring = CredentialKeyring({"t": os.urandom(32)}, "t")
        cls.connectors = ConnectorService(cls.store, keyring_factory=lambda: ring, allow_dev=lambda: True)
        for key, batch in (("picky", 10), ("picky_one", 1)):
            registry.register(ProviderSpec(
                key=key, label=key, capabilities=frozenset({"search", "offers"}), max_batch=10, search_batch=batch,
                stock_pooling="separate", credential_fields=(), factory=lambda config: Batched(), default_daily_budget=100,
            ), replace=True)

    @classmethod
    def tearDownClass(cls) -> None:
        from support.postgres import APPLICATION_URL, drop_schema

        for key in ("picky", "picky_one"):
            cls.registry.unregister(key)
        drop_schema(cls.store.schema, url=APPLICATION_URL)

    def search(self, provider, numbers: list[str], key: str = "picky"):
        """The stop reason, what each number was recorded as finding, and the connector."""

        with self.store.connection() as conn:
            conn.execute("DELETE FROM supply_connectors")
        connector = self.connectors.create(actor="ana@example.com", provider=key, currency="EUR", interactive_reserve_pct=50)["id"]
        with self.store.connection() as conn:
            ids = {self.parts.ensure_part(conn, "Acme", number, "ana@example.com").id: number for number in numbers}
        run = self.discoverer.Discoverer(self.connectors, store=self.store, provider_for=lambda _id: provider, clock=lambda: NOW)
        _searched, stopped = run.search_parts(connector, list(ids))
        with self.store.connection() as conn:
            rows = conn.execute("SELECT part_id, found FROM supply_discovery_runs WHERE connector_id = %s", (connector,)).fetchall()
            row = dict(conn.execute("SELECT last_error_code, cooldown_until FROM supply_connectors WHERE id = %s", (connector,)).fetchone())
            spent = conn.execute("SELECT COALESCE(SUM(calls), 0) AS n FROM supply_call_counts WHERE connector_id = %s", (connector,)).fetchone()["n"]
        return stopped, {ids[r["part_id"]]: r["found"] for r in rows}, {**row, "spent": spent}

    def test_one_refused_number_does_not_cost_the_others_their_answers(self) -> None:
        good = [f"GOOD{n}" for n in range(9)]
        provider = Batched(BAD)
        stopped, found, connector = self.search(provider, [*good[:6], BAD, *good[6:]])
        self.assertIsNone(stopped)
        self.assertEqual(found, {**dict.fromkeys(good, 1), BAD: 0}, "the refused number is done with, and not asked again at every scan")
        self.assertEqual((connector["last_error_code"], connector["cooldown_until"]), ("", None))
        self.assertLessEqual(provider.calls, 11)
        self.assertEqual(connector["spent"], provider.calls, "every call is counted")

    def test_several_refused_numbers(self) -> None:
        stopped, found, _ = self.search(Batched("A or B", BAD), ["A or B", "FINE1", "FINE2", BAD])
        self.assertIsNone(stopped)
        self.assertEqual(found, {"A or B": 0, "FINE1": 1, "FINE2": 1, BAD: 0})

    def test_a_distributor_that_refuses_everything_rests_and_no_part_is_written_off(self) -> None:
        provider = Batched(down=True)
        stopped, found, connector = self.search(provider, ["X1", "X2", "X3"])
        self.assertEqual((stopped, found, provider.calls), ("error", {}, 2), "the group and the sample")
        self.assertEqual(connector["last_error_code"], "provider_error")
        self.assertIsNotNone(connector["cooldown_until"])

    def test_a_token_check_does_not_speak_for_the_search(self) -> None:
        class TokenOnly(Batched):
            def check_connection(self) -> None:
                self.calls += 1

        provider = TokenOnly(down=True)
        stopped, found, _ = self.search(provider, ["X1", "X2", "X3"])
        self.assertEqual((stopped, found, provider.calls), ("error", {}, 2))

    def test_a_distributor_that_stops_answering_midway_writes_no_part_off(self) -> None:
        class Failing(Batched):
            def _answer(self, numbers):
                self.down = self.calls >= 3
                return super()._answer(numbers)

        stopped, found, _ = self.search(Failing(BAD), [BAD, *[f"GOOD{n}" for n in range(7)]])
        self.assertEqual((stopped, found), ("error", {}))

    def test_a_group_of_refused_numbers_is_split_with_a_limited_number_of_calls_and_finished_later(self) -> None:
        refused = [f"BAD{n}" for n in range(50)]
        provider = Batched(*refused)
        groups, left, runs = [], list(refused), 0
        while left:
            provider.calls, runs = 0, runs + 1
            _found, unasked = self.discoverer._lookup_many(provider, left)
            self.assertLessEqual(provider.calls, 27)
            self.assertLess(len(unasked), len(left), "every try gets further")
            groups.append(len(left))
            left = [number for number in left if number in unasked]
        self.assertLessEqual(runs, 8, groups)

    def test_parts_left_over_are_not_recorded(self) -> None:
        from unittest import mock

        with mock.patch.object(self.discoverer, "MAX_SPLIT_CALLS", 1):
            stopped, found, _ = self.search(Batched(BAD), ["GOOD1", "GOOD2", BAD, "GOOD3"])
        self.assertEqual((stopped, found), (None, {"GOOD1": 1, "GOOD2": 1}))

    def test_parts_with_several_numbers_are_finished_from_the_first_on(self) -> None:
        from unittest import mock

        from app.services.supply.parts import searched_numbers

        numbers = [f"MAIN{n}" for n in range(5)]
        asked = []
        provider = Batched(*numbers)
        with mock.patch.object(self.discoverer.parts, "searched_numbers", side_effect=lambda conn, part_id: [*searched_numbers(conn, part_id), f"OTHER{part_id}"]):
            self.search(provider, numbers)
            asked = provider.asked[0]
        self.assertEqual([number.startswith("MAIN") for number in asked], [True, False] * 5)

    def test_a_distributor_asked_one_number_at_a_time(self) -> None:
        provider = OneByOne(BAD)
        stopped, found, connector = self.search(provider, [BAD, "AFTER"], key="picky_one")
        self.assertEqual((stopped, found), (None, {BAD: 0, "AFTER": 1}))
        self.assertEqual(connector["spent"], provider.calls)
        self.assertEqual(self.search(OneByOne(down=True), ["Y1"], key="picky_one")[:2], ("error", {}))

    def test_a_number_the_service_always_fails_on_does_not_rest_it_for_good(self) -> None:
        class Breaks(Batched):
            def _answer(self, numbers):
                try:
                    return super()._answer(numbers)
                except RequestRefused:
                    raise Unavailable("HTTP 500") from None

        for key, provider in (("picky_one", Breaks(BAD)), ("picky", Breaks(BAD))):
            with self.subTest(key):
                stopped, found, connector = self.search(provider, [BAD, "AFTER"], key=key)
                self.assertEqual((stopped, found), (None, {BAD: 0, "AFTER": 1}))
                self.assertIsNone(connector["cooldown_until"])
                self.assertEqual(connector["spent"], provider.calls)
            with self.subTest(key, down=True):
                stopped, found, connector = self.search(Breaks(down=True), ["Z1", "Z2"], key=key)
                self.assertEqual((stopped, found, connector["last_error_code"]), ("error", {}, "unavailable"))

    def test_a_passing_failure_does_not_write_a_number_off(self) -> None:
        class Hiccup(Batched):
            def _answer(self, numbers):
                if not self.calls:
                    self.calls += 1
                    raise Unavailable("HTTP 503")
                return super()._answer(numbers)

        for key in ("picky_one", "picky"):
            with self.subTest(key):
                self.assertEqual(self.search(Hiccup(), ["ONCE"], key=key)[:2], (None, {"ONCE": 1}))

    def test_a_number_a_person_types_does_not_rest_the_distributor(self) -> None:
        from app.services.supply.fill import FillService

        self.search(Batched(), ["FINE"])
        fill = FillService(self.connectors, provider_for=lambda _id: Batched("A or B"), clock=lambda: NOW).search("A or B")
        self.assertEqual((fill["candidates"], [item["reason"] for item in fill["skipped"]]), ([], ["no match"]))
        with self.store.connection() as conn:
            self.assertIsNone(conn.execute("SELECT cooldown_until FROM supply_connectors").fetchone()["cooldown_until"])


if __name__ == "__main__":
    unittest.main()
