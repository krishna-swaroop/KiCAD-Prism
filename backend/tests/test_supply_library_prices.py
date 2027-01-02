"""Prices of library parts nothing follows: which listings are read, where, and how file rows are matched without calls.

Needs ``PRISM_DATABASE_URL``. Uses a disposable schema.
"""

from __future__ import annotations

import os
import sys
import unittest
import uuid
from datetime import datetime, timedelta, timezone
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

POSTGRES_URL = os.environ.get("PRISM_DATABASE_URL", "").strip()
NOW = datetime(2026, 3, 1, 12, 0, tzinfo=timezone.utc)
ACTOR = "ana@example.com"


@unittest.skipUnless(POSTGRES_URL, "PRISM_DATABASE_URL is required for supply database tests")
class LibraryPriceTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        from app.services.supply import discoverer, jobs, library_match, parts, poller, settings
        from app.services.supply.connectors import ConnectorService
        from app.services.supply.providers import registry
        from app.services.supply.providers.base import ProviderSpec
        from app.services.supply.providers.fake import FakeProvider
        from app.services.supply.store import SupplyStore
        from app.services.trackers.secrets import CredentialKeyring

        cls.discoverer, cls.jobs, cls.library_match, cls.parts = discoverer, jobs, library_match, parts
        cls.poller, cls.settings, cls.registry = poller, settings, registry
        cls.store = type("TestSupplyStore", (SupplyStore,), {"schema": f"supply_prices_test_{uuid.uuid4().hex[:8]}"})()
        cls.store.initialize()
        ring = CredentialKeyring({"t": os.urandom(32)}, "t")
        cls.connectors = ConnectorService(cls.store, keyring_factory=lambda: ring, allow_dev=lambda: True)
        cls.specs = {"batching": {"max_batch": 2}, "one_by_one": {"max_batch": 1}, "strict": {"max_batch": 2, "limits_storage": True}}
        for key, more in cls.specs.items():
            registry.register(ProviderSpec(
                key=key, label=key, capabilities=frozenset({"search", "offers"}), stock_pooling="separate", credential_fields=(),
                factory=lambda config: FakeProvider(config), default_daily_budget=1000, **more,
            ), replace=True)
        with cls.store.connection() as conn:
            conn.execute("CREATE TABLE component_parts (component_id TEXT, part_id TEXT, approval TEXT, role TEXT DEFAULT 'main')")
            conn.execute("CREATE TABLE components (id TEXT, is_active INTEGER DEFAULT 1)")

    @classmethod
    def tearDownClass(cls) -> None:
        from support.postgres import APPLICATION_URL, drop_schema

        for key in cls.specs:
            cls.registry.unregister(key)
        drop_schema(cls.store.schema, url=APPLICATION_URL)

    def setUp(self) -> None:
        with self.store.connection() as conn:
            for table in ("component_parts", "components", "supply_listings", "supply_watches", "supply_parts", "supply_manufacturers", "supply_connectors"):
                conn.execute(f"DELETE FROM {table}")

    def connector(self, provider: str) -> str:
        return self.connectors.create(actor=ACTOR, provider=provider, currency="EUR", interactive_reserve_pct=0)["id"]

    def part(self, mpn: str, *, maker: str = "Acme", approval: str = "approved") -> str:
        with self.store.connection() as conn:
            self.parts.ensure_manufacturer(conn, maker, ACTOR)
            part_id = self.parts.ensure_part(conn, maker, mpn, ACTOR).id
            conn.execute("INSERT INTO component_parts (component_id, part_id, approval) VALUES (%s, %s, %s)", (part_id, part_id, approval))
            conn.execute("INSERT INTO components (id) VALUES (%s)", (part_id,))
        return part_id

    def listing(self, part_id: str, connector_id: str, sku: str, state: str = "exact") -> None:
        with self.store.connection() as conn:
            conn.execute(
                "INSERT INTO supply_listings (id, connector_id, sku, part_id, raw_mpn, raw_manufacturer, match_state) "
                "VALUES (%s, %s, %s, %s, 'x', 'Acme', %s)", (uuid.uuid4().hex, connector_id, sku, part_id, state))

    def due(self, connector_id: str, now: datetime = NOW) -> list[str]:
        with self.store.connection() as conn:
            return [row.sku for row in self.poller.spare_listings(conn, connector_id, now, 50, "library")]

    def row(self, connector_id: str) -> dict:
        with self.store.connection() as conn:
            return dict(conn.execute("SELECT * FROM supply_connectors WHERE id = %s", (connector_id,)).fetchone())

    def rows_from_file(self, connector_id: str, *names: tuple[str, str, str]) -> None:
        with self.store.connection() as conn:
            conn.execute(
                "INSERT INTO supply_csv_imports (connector_id, filename, imported_by, imported_at, row_count) VALUES (%s, 'f', 'a', %s, %s) "
                "ON CONFLICT (connector_id) DO UPDATE SET imported_at = EXCLUDED.imported_at", (connector_id, NOW, len(names)))
            for sku, mpn, maker in names:
                conn.execute(
                    "INSERT INTO supply_csv_offers (connector_id, sku, mpn, match_key, manufacturer, stock, currency, moq, order_multiple, "
                    "price_breaks, fetched_at) VALUES (%s, %s, %s, %s, %s, 500, 'USD', 1, 1, '[[1, \"0.10\"]]'::jsonb, %s)",
                    (connector_id, sku, mpn, mpn, maker, NOW))

    def test_only_counted_listings_of_approved_library_parts_nothing_follows_are_read(self) -> None:
        cid = self.connector("batching")
        self.listing(self.part("FREE"), cid, "S-FREE")
        self.listing(self.part("NEAR"), cid, "S-NEAR", "near")
        self.listing(self.part("PENDING", approval="pending"), cid, "S-PENDING")
        self.listing(self.part("WATCHED"), cid, "S-WATCHED")
        with self.store.connection() as conn:
            conn.execute("INSERT INTO supply_part_tiers (part_id, tier, rate, reasons) SELECT id, 1, 'daily', '[]'::jsonb FROM supply_parts WHERE mpn = 'WATCHED'")
        self.assertEqual(self.due(cid), ["S-FREE"])

    def test_a_distributor_read_a_part_at_a_time_is_left_to_followed_parts(self) -> None:
        cid = self.connector("one_by_one")
        self.listing(self.part("FREE"), cid, "S-FREE")
        self.assertEqual(self.due(cid), [])

    def test_where_storage_is_limited_only_with_leave_to_keep_the_prices(self) -> None:
        cid = self.connector("strict")
        self.listing(self.part("FREE"), cid, "S-FREE")
        self.assertEqual(self.due(cid), [])
        self.connectors.update(cid, actor=ACTOR, keep_unused=True)
        self.assertEqual(self.due(cid), ["S-FREE"])

    def test_a_price_read_is_not_due_again_for_weeks(self) -> None:
        cid = self.connector("batching")
        part_id = self.part("FREE")
        self.listing(part_id, cid, "S-FREE")
        from app.services.supply.models import Offer

        offer = Offer(provider="batching", sku="S-FREE", mpn="FREE", manufacturer="Acme", stock=40, fetched_at=NOW)
        with self.store.connection() as conn:
            listing = conn.execute("SELECT id FROM supply_listings").fetchone()["id"]
        self.poller.Poller(self.connectors, store=self.store, clock=lambda: NOW).record_search_offers(cid, [(listing, offer)])
        self.assertEqual(self.due(cid, NOW + timedelta(days=14)), [])
        self.assertEqual(self.due(cid, NOW + timedelta(days=46)), ["S-FREE"])

    def test_the_untracked_parts_with_a_price_are_counted_once_and_per_connector(self) -> None:
        one, two = self.connector("batching"), self.connector("one_by_one")
        part_id = self.part("FREE")
        self.part("BARE")
        for cid in (one, two):
            self.listing(part_id, cid, f"S-{cid[:4]}")
        with self.store.connection() as conn:
            conn.execute("INSERT INTO supply_offers (listing_id, fetched_at, stock, currency, price_breaks) SELECT id, %s, 5, 'EUR', '[[1, \"2\"]]'::jsonb FROM supply_listings", (NOW,))
            found = self.library_match.coverage(conn)
        self.assertEqual(found, {
            "components": 2, "with_stock_data": 1, "in_stock": 1, "priced": 1, "untracked_parts": 2, "untracked_priced": 1, "connectors": {one: 1, two: 1},
        })

    def test_components_are_counted_by_what_is_known_followed_or_not(self) -> None:
        cid = self.connector("batching")
        for mpn, state in (("PRICED", "exact"), ("OUT", "exact"), ("GUESS", "near"), ("RETIRED", "exact")):
            self.listing(self.part(mpn), cid, f"S-{mpn}", state)
        with self.store.connection() as conn:
            conn.execute("INSERT INTO supply_part_tiers (part_id, tier, rate, reasons) SELECT id, 1, 'daily', '[]'::jsonb FROM supply_parts WHERE mpn = 'PRICED'")
            conn.execute("UPDATE components SET is_active = 0 WHERE id = (SELECT id FROM supply_parts WHERE mpn = 'RETIRED')")
            conn.execute(
                "INSERT INTO supply_offers (listing_id, fetched_at, stock, currency, price_breaks) SELECT id, %s, CASE sku WHEN 'S-OUT' THEN 0 ELSE 5 END, 'EUR', "
                "CASE sku WHEN 'S-OUT' THEN '[]' ELSE '[[1, \"2\"]]' END::jsonb FROM supply_listings", (NOW,))
            found = self.library_match.coverage(conn)
        self.assertEqual([found[key] for key in ("components", "with_stock_data", "in_stock", "priced")], [3, 2, 1, 1])

    def test_the_switch_turns_the_reads_off(self) -> None:
        cid = self.connector("batching")
        self.listing(self.part("FREE"), cid, "S-FREE")
        with self.store.connection() as conn:
            row = self.row(cid)
            self.assertTrue(self.jobs._spare_work_due(conn, row, NOW, ["library_prices"]))
            self.assertFalse(self.jobs._spare_work_due(conn, row, NOW, ["waiting", "tier2_early"]))
        self.assertIn("library_prices", self.settings.Schedule().kinds())

    def test_file_rows_are_matched_and_priced_without_a_budget(self) -> None:
        from app.services.supply.providers.csv_provider import CsvProvider
        from app.services.supply.providers.base import ProviderConfig

        cid = self.connector("csv")
        known, absent = self.part("KNOWN"), self.part("ABSENT")
        self.rows_from_file(cid, ("C1", "KNOWN", "Acme"), ("C2", "STRANGER", "Acme"))

        def pending() -> list[str]:
            with self.store.connection() as conn:
                return self.library_match.pending(conn, cid, "csv", NOW, 50)

        self.assertEqual(pending(), [known], "not the part no row names")
        with self.store.connection() as conn:
            self.assertEqual(self.jobs.connectors_with_work(conn, NOW), [cid])
        provider = CsvProvider(ProviderConfig(connector_id=cid, currency="USD"), store=self.store)
        made = {"store": self.store, "provider_for": lambda _id: provider, "clock": lambda: NOW}
        calls, listings = self.jobs._spend_spare(
            self.connectors, cid, poller=self.poller.Poller(self.connectors, **made), discoverer=self.discoverer.Discoverer(self.connectors, **made))
        self.assertEqual(listings, 1)
        with self.store.connection() as conn:
            (offer,) = conn.execute("SELECT l.part_id, o.stock, o.price_breaks FROM supply_offers o JOIN supply_listings l ON l.id = o.listing_id").fetchall()
            self.assertEqual((offer["part_id"], offer["stock"], offer["price_breaks"]), (known, 500, [[1, "0.10"]]))
            # An import clears the searches: what it still names and Prism has listed is not matched again.
            conn.execute("DELETE FROM supply_discovery_runs")
        self.assertEqual(pending(), [])
        self.assertNotEqual(known, absent)

    def test_a_row_listed_for_another_makers_part_is_still_tried_for_this_one(self) -> None:
        cid = self.connector("csv")
        first, second = self.part("SAME"), self.part("SAME", maker="Globex")
        self.rows_from_file(cid, ("C1", "SAME", "Globex"))
        self.listing(first, cid, "C1", "near")
        with self.store.connection() as conn:
            self.assertEqual(self.library_match.pending(conn, cid, "csv", NOW, 50), [second])


class SearchIsAReadTests(unittest.TestCase):
    def test_which_distributors_search_answers_carry_the_offer(self) -> None:
        from app.services.supply.providers import registry

        carrying = {spec.key for spec in registry.list_specs(include_dev=True) if spec.search_reads_offers}
        self.assertLessEqual({"digikey", "mouser", "farnell", "ti", "samtec"}, carrying)


if __name__ == "__main__":
    unittest.main()
