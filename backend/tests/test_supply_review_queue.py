"""The Supply review queue's questions and Matched by Prism, read in a fixed number of queries however many parts there are.

Needs ``PRISM_DATABASE_URL``. Runs in a disposable supply schema.
"""

from __future__ import annotations

import os
import sys
import unittest
import uuid
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
sys.path.insert(0, str(Path(__file__).resolve().parent))

POSTGRES_URL = os.environ.get("PRISM_DATABASE_URL", "").strip()


@unittest.skipUnless(POSTGRES_URL, "PRISM_DATABASE_URL is required for supply tests")
class ReviewQueueTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        from app.services.supply.connectors import ConnectorService
        from app.services.supply.store import SupplyStore
        from app.services.trackers.secrets import CredentialKeyring

        cls.store = type("TestSupplyStore", (SupplyStore,), {"schema": f"supply_review_test_{uuid.uuid4().hex[:8]}"})()
        cls.store.initialize()
        ring = CredentialKeyring({"t": os.urandom(32)}, "t")
        cls.connectors = ConnectorService(cls.store, keyring_factory=lambda: ring, allow_dev=lambda: True)

    @classmethod
    def tearDownClass(cls) -> None:
        from support.postgres import APPLICATION_URL, drop_schema

        drop_schema(cls.store.schema, url=APPLICATION_URL)

    def setUp(self) -> None:
        with self.store.connection() as conn:
            for table in ("supply_audit_events", "supply_listings", "supply_part_numbers", "supply_parts", "supply_manufacturer_aliases",
                          "supply_manufacturers", "supply_connectors"):
                conn.execute(f"DELETE FROM {table}")
            conn.execute("INSERT INTO supply_manufacturers (id, name, name_key) VALUES ('m1', 'Acme', 'acme')")
            conn.execute("INSERT INTO supply_manufacturers (id, name, name_key, provisional) VALUES ('pm', 'Somebody', 'somebody', TRUE)")
        self.cid = self.connectors.create(actor="seed@example.com", provider="fake", currency="EUR", display_name="Sim", interactive_reserve_pct=0)["id"]

    def part(self, part_id: str, mpn: str, maker: str = "m1", *, ask: bool = False) -> None:
        with self.store.connection() as conn:
            conn.execute("INSERT INTO supply_parts (id, manufacturer_id, mpn, match_key, ask_maker) VALUES (%s, %s, %s, %s, %s)",
                         (part_id, maker, mpn, mpn.replace("-", ""), ask))

    def listing(self, part_id: str, mpn: str, maker: str, state: str = "near") -> None:
        with self.store.connection() as conn:
            conn.execute(
                "INSERT INTO supply_listings (id, connector_id, sku, part_id, raw_mpn, raw_manufacturer, match_state) VALUES (%s, %s, %s, %s, %s, %s, %s)",
                (uuid.uuid4().hex, self.cid, uuid.uuid4().hex[:10], part_id, mpn, maker, state))

    @staticmethod
    def queries_of(conn, call) -> int:
        """How many statements ``call(conn)`` runs."""

        execute, count = conn.execute, [0]

        def counted(*args, **kwargs):
            count[0] += 1
            return execute(*args, **kwargs)

        conn.execute = counted
        try:
            call(conn)
        finally:
            del conn.execute  # the pooled connection is used again: back to its own method
        return count[0]

    def test_questions_are_found_for_every_part_in_the_same_few_queries(self) -> None:
        from app.services.supply import settle

        # Asked which maker: a provisional maker whose listings name two others.
        self.part("pa", "ASK-1", "pm", ask=True)
        self.listing("pa", "ASK-1", "Acme")
        self.listing("pa", "ASK-1", "Other Co")
        # A family number: Acme lists only longer numbers that begin with the part's own.
        self.part("pb", "FAM-1")
        self.listing("pb", "FAM-1-TR", "Acme")
        self.listing("pb", "FAM-1-CT", "Acme")
        self.listing("pb", "ELSE-9", "Acme")
        # A part whose listings settle it asks nothing.
        self.part("pc", "OK-1")
        self.listing("pc", "OK-1", "Acme", "exact")
        with self.store.connection() as conn:
            found = {item["part_id"]: item for item in settle.needs_choice(conn)}
            self.assertEqual(set(found), {"pa", "pb"})
            self.assertEqual(found["pa"]["kind"], "maker")
            self.assertEqual(sorted(option["spelling"] for option in found["pa"]["options"]), ["Acme", "Other Co"])
            self.assertEqual(found["pb"]["kind"], "number")
            self.assertEqual(sorted(option["key"] for option in found["pb"]["options"]), ["FAM1CT", "FAM1TR"])
            self.assertEqual([item["part_id"] for item in settle.needs_choice(conn, {"pb"})], ["pb"])
            few = self.queries_of(conn, settle.needs_choice)
        for index in range(30):
            self.part(f"px{index}", f"ASK-X{index}", "pm", ask=True)
            self.listing(f"px{index}", f"ASK-X{index}", "Acme")
        with self.store.connection() as conn:
            self.assertEqual(len(settle.needs_choice(conn)), 32)
            many = self.queries_of(conn, settle.needs_choice)
        self.assertEqual(many, few, "thirty more parts to ask about run no more queries")

    def test_a_settled_part_leaves_matched_by_prism_when_accepted_and_comes_back_when_settled_again(self) -> None:
        from app.services.supply import review, settle
        from app.services.supply.audit import write_audit

        self.part("pa", "SET-1")
        self.part("pb", "SET-2")
        with self.store.connection() as conn:
            for part_id in ("pa", "pb"):
                write_audit(conn, settle.SYSTEM, "part.settle", part_id, {}, subject_kind="part")
            write_audit(conn, "qa@example.com", "part.settle", "pb", {}, subject_kind="part")
        with self.store.connection() as conn:
            self.assertEqual(sorted(part["part_id"] for part in review.matched_by_prism(conn)["parts"]), ["pa", "pb"])
            self.assertEqual(settle.accept_matched(conn, "qa@example.com", [], ["pa", "nope"]), 1)
        with self.store.connection() as conn:
            self.assertEqual([part["part_id"] for part in review.matched_by_prism(conn)["parts"]], ["pb"])
            conn.execute("UPDATE supply_audit_events SET at = at - interval '1 hour' WHERE action = 'part.settle_accept'")
            write_audit(conn, settle.SYSTEM, "part.settle", "pa", {}, subject_kind="part")
        with self.store.connection() as conn:
            self.assertIn("pa", {part["part_id"] for part in review.matched_by_prism(conn)["parts"]}, "settled again after the accept")


    def test_several_choices_are_answered_at_once_and_one_that_fails_keeps_the_others(self) -> None:
        from app.services.supply import settle

        self.part("pa", "FAM-1")
        self.listing("pa", "FAM-1-TR", "Acme")
        self.part("pb", "ASK-1", "pm", ask=True)
        self.listing("pb", "ASK-1", "Acme")
        self.listing("pb", "ASK-1", "Other Co")
        with self.store.connection() as conn:
            done, failed = settle.decide_many(conn, [
                {"part_id": "pa", "action": "numbers", "keys": ["FAM1TR"]},
                {"part_id": "gone", "action": "maker", "keys": ["acme"]},
                {"part_id": "pb", "action": "maker", "keys": ["nobody"]},
            ], "qa@example.com")
            self.assertEqual((done, [item["part_id"] for item in failed]), (1, ["gone", "pb"]))
            self.assertEqual([item["part_id"] for item in settle.needs_choice(conn)], ["pb"])

    def test_none_of_these_is_not_asked_again_until_something_new_is_listed(self) -> None:
        from app.services.supply import settle

        self.part("pa", "FAM-1")
        self.listing("pa", "FAM-1-TR", "Acme")
        self.part("pb", "ASK-1", "pm", ask=True)
        self.listing("pb", "ASK-1", "Acme")
        with self.store.connection() as conn:
            self.assertEqual(settle.decide_many(conn, [{"part_id": part, "action": "leave"} for part in ("pa", "pb")], "qa@example.com"), (2, []))
            self.assertEqual(settle.needs_choice(conn), [])
            states = {row["match_state"] for row in conn.execute("SELECT match_state FROM supply_listings").fetchall()}
            self.assertEqual(states, {"near"}, "kept on the part, not counted")
        self.listing("pa", "FAM-1-CT", "Acme")
        with self.store.connection() as conn:
            (asked,) = settle.needs_choice(conn)
            self.assertEqual([option["key"] for option in asked["options"]], ["FAM1CT"])

    def test_accept_all_keeps_what_the_list_does_not_show(self) -> None:
        from app.services.supply import review, settle
        from app.services.supply.audit import write_audit

        for index in range(3):
            self.part(f"pa{index}", f"SET-{index}")
            with self.store.connection() as conn:
                write_audit(conn, settle.SYSTEM, "part.settle", f"pa{index}", {}, subject_kind="part")
        with self.store.connection() as conn:
            shown = review.matched_by_prism(conn, limit=1)
            self.assertEqual((len(shown["parts"]), shown["total"]), (1, 3))
            self.assertEqual(review.accept_all_matched(conn, "qa@example.com"), 3)
            self.assertEqual(review.matched_by_prism(conn)["total"], 0)


if __name__ == "__main__":
    unittest.main()
