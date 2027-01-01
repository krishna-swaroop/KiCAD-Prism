"""A maker's own store (TI, Samtec) is asked only for its makers' parts.

Needs ``PRISM_DATABASE_URL`` for the database tests. Uses a disposable schema.
"""

from __future__ import annotations

import os
import sys
import unittest
import uuid
from datetime import datetime, timezone
from pathlib import Path
from unittest import mock

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.services.supply.makers import sold_here  # noqa: E402
from app.services.supply.providers import registry  # noqa: E402
from app.services.supply.providers.base import ProviderSpec  # noqa: E402

POSTGRES_URL = os.environ.get("PRISM_DATABASE_URL", "").strip()
NOW = datetime(2026, 3, 1, 12, 0, tzinfo=timezone.utc)
ACTOR = "ana@example.com"


class SoldHereTests(unittest.TestCase):
    def test_the_stores_and_their_makers(self) -> None:
        ti, samtec, mouser = (registry.get_spec(key).makers for key in ("ti", "samtec", "mouser"))
        for name in ("TEXAS INSTRUMENTS", "TI", "Texas Instruments Inc.", "NATIONAL SEMICONDUCTOR", "BURR-BROWN", "UNITRODE"):
            self.assertTrue(sold_here(ti, name), name)
        for name in ("NATIONAL-INSTRUMENTS", "INTERNATIONAL RECTIFIER", "VISHAY SEMICONDUCTORS", "SAMTEC", ""):
            self.assertFalse(sold_here(ti, name), name)
        self.assertTrue(sold_here(samtec, "SAMTEC INC"))
        self.assertFalse(sold_here(samtec, "SAMSUNG"))
        self.assertTrue(sold_here(mouser, "anyone"))


@unittest.skipUnless(POSTGRES_URL, "PRISM_DATABASE_URL is required for supply database tests")
class MakerStoreTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        from app.services.supply import admission, library_match, oneoff, parts, watches
        from app.services.supply.connectors import ConnectorService
        from app.services.supply.providers.fake import FakeProvider
        from app.services.supply.store import SupplyStore
        from app.services.trackers.secrets import CredentialKeyring

        cls.admission, cls.library_match, cls.oneoff, cls.parts, cls.watches = admission, library_match, oneoff, parts, watches
        cls.store = type("TestSupplyStore", (SupplyStore,), {"schema": f"supply_maker_test_{uuid.uuid4().hex[:8]}"})()
        cls.store.initialize()
        ring = CredentialKeyring({"t": os.urandom(32)}, "t")
        cls.connectors = ConnectorService(cls.store, keyring_factory=lambda: ring, allow_dev=lambda: True)
        for key, makers in (("acme_store", ("Acme",)), ("anyone", ())):
            registry.register(ProviderSpec(
                key=key, label=key, capabilities=frozenset({"search", "offers"}), max_batch=1, makers=makers, stock_pooling="separate",
                credential_fields=(), factory=lambda config: FakeProvider(config), default_daily_budget=1000,
            ), replace=True)

    @classmethod
    def tearDownClass(cls) -> None:
        from support.postgres import APPLICATION_URL, drop_schema

        for key in ("acme_store", "anyone"):
            registry.unregister(key)
        drop_schema(cls.store.schema, url=APPLICATION_URL)

    def setUp(self) -> None:
        with self.store.connection() as conn:
            for table in ("supply_read_requests", "supply_watches", "supply_parts", "supply_manufacturers", "supply_connectors"):
                conn.execute(f"DELETE FROM {table}")
        self.shop, self.anyone = (
            self.connectors.create(actor=ACTOR, provider=key, currency="EUR", interactive_reserve_pct=0)["id"] for key in ("acme_store", "anyone")
        )

    def rows(self, sql: str, *params):
        with self.store.connection() as conn:
            return [tuple(dict(row).values()) for row in conn.execute(sql, params).fetchall()]

    def test_a_followed_part_takes_no_budget_at_another_makers_store(self) -> None:
        with self.store.connection() as conn:
            for maker, mpn in (("ACME", "A1"), ("Globex", "G1")):
                self.watches.add_watch(conn, maker, mpn, ACTOR, tier=1)
            self.admission.sync(conn, NOW)
        pairs = self.rows("SELECT p.mpn, a.connector_id FROM supply_admissions a JOIN supply_parts p ON p.id = a.part_id")
        self.assertEqual(set(pairs), {("A1", self.shop), ("A1", self.anyone), ("G1", self.anyone)})

    def test_the_library_pass_asks_the_store_for_all_of_its_own_parts(self) -> None:
        with self.store.connection() as conn:
            ids = {mpn: self.parts.ensure_part(conn, maker, mpn, ACTOR).id for maker, mpn in (("Acme", "A1"), ("Acme", "A2"), ("Globex", "G1"))}
            conn.execute("CREATE TABLE IF NOT EXISTS component_parts (component_id TEXT, part_id TEXT, approval TEXT)")
            for part_id in ids.values():
                conn.execute("INSERT INTO component_parts VALUES (%s, %s, 'approved')", (part_id, part_id))
            with mock.patch.object(self.library_match.component_parts, "library_present", return_value=True):
                pending = self.library_match.pending(conn, self.shop, "acme_store", NOW, 10)
                progress = self.library_match.progress(conn, self.shop, "acme_store", NOW, 10)
            conn.rollback()
        self.assertEqual(set(pending), {ids["A1"], ids["A2"]}, "without waiting for the distributors that go first")
        self.assertEqual((progress.total, progress.waiting), (2, 2))

    def test_a_check_asks_the_store_only_for_its_own_and_still_finishes(self) -> None:
        with self.store.connection() as conn:
            self.oneoff.request(conn, "bom", [("Acme", "A1"), ("Globex", "G1")], ACTOR)
        pairs = self.rows("SELECT p.mpn, w.connector_id FROM supply_read_request_work w JOIN supply_parts p ON p.id = w.part_id")
        self.assertEqual(set(pairs), {("A1", self.shop), ("A1", self.anyone), ("G1", self.anyone)})
        self.connectors.delete(self.anyone, actor=ACTOR)
        with self.store.connection() as conn:
            made = self.oneoff.request(conn, "bom", [("Globex", "G2")], ACTOR)
            self.assertEqual(self.oneoff.progress(conn, made["id"])["state"], "done", "no store sells it: nothing to wait for")

    def test_filling_from_a_distributor_skips_the_store_for_another_maker(self) -> None:
        from app.services.supply.fill import FillService

        fill = FillService(self.connectors, clock=lambda: NOW)
        self.assertIn({"connector": "acme_store", "reason": "sells another maker's parts"}, fill.search("G1", "Globex")["skipped"])
        for maker in ("Acme", ""):
            self.assertNotIn("sells another maker's parts", [item["reason"] for item in fill.search("A1", maker)["skipped"]])


if __name__ == "__main__":
    unittest.main()
