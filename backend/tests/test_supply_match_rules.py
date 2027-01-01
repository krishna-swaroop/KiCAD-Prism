"""Which listings are a part's: makers that were taken over, endings that only say packaging or lead-free, and who may settle a maker.

The pairs are catalogue numbers distributors list. The database tests need ``PRISM_DATABASE_URL`` and use a disposable schema.
"""

from __future__ import annotations

import os
import sys
import unittest
import uuid
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.services.supply.makers import same_maker, sold_as  # noqa: E402
from app.services.supply.number_suffixes import same_part  # noqa: E402

POSTGRES_URL = os.environ.get("PRISM_DATABASE_URL", "").strip()


class MakerNameTests(unittest.TestCase):
    def test_who_sells_a_makers_parts_today(self) -> None:
        for maker, listed in (
            ("LINEAR TECHNOLOGY", "Analog Devices Inc."), ("FAIRCHILD SEMICONDUCTOR", "onsemi"), ("NATIONAL SEMICONDUCTOR", "Texas Instruments"),
            ("RAMTRON", "Infineon Technologies"), ("AVAGO TECHNOLOGIES", "Broadcom / Avago"), ("IDT", "Renesas Electronics"),
            ("NXP SEMICONDUCTORS", "Nexperia USA Inc."), ("TYCO ELECTRONICS", "Littelfuse"), ("HIROSE (HRS)", "Hirose Connector"),
        ):
            self.assertTrue(sold_as(listed, maker), (maker, listed))
            self.assertFalse(same_maker(listed, maker), "they stay two makers")
            self.assertFalse(sold_as(maker, listed), "one way only")
        for maker, listed in (("LINEAR SYSTEMS", "Analog Devices"), ("FAIRCHILD SEMICONDUCTOR", "Taiwan Semiconductor"), ("MAXLINEAR", "Analog Devices")):
            self.assertFalse(sold_as(listed, maker), (maker, listed))

    def test_names_that_only_look_alike(self) -> None:
        for one, two in (("LITE-ON SEMICONDUCTOR", "ON SEMICONDUCTOR"), ("JOHNSON", "JOHANSON")):
            self.assertFalse(same_maker(one, two), (one, two))
        for one, two in (("KYOCERA AVX", "AVX"), ("Welwyn Components / TT Electronics", "TT ELECTRONICS"), ("ONSEMI / FAIRCHILD", "ON SEMICONDUCTOR")):
            self.assertTrue(same_maker(one, two), (one, two))


class EndingTests(unittest.TestCase):
    def test_the_same_part_packed_otherwise_or_lead_free(self) -> None:
        for maker, base, listed in (
            ("ANALOG DEVICES", "AD587JN", "AD587JNZ"), ("ANALOG DEVICES", "AD8000YRD", "AD8000YRDZ-REEL7"), ("LINEAR TECHNOLOGY", "LTC1540IMS8", "LTC1540IMS8#TRPBF"),
            ("MAXIM", "MAX3051ESA", "MAX3051ESA+T"), ("MINI-CIRCUITS", "ERA-3", "ERA-3+"), ("MURATA", "LQH32CN4R7M33", "LQH32CN4R7M33L"),
            ("ON SEMICONDUCTOR", "2V7002K", "2V7002KT1G"), ("DIODES INCORPORATED", "BZT52C2V7", "BZT52C2V7-7-F"), ("INFINEON", "IKW15N120BH6", "IKW15N120BH6XKSA1"),
            ("VISHAY", "BZX84B3V0", "BZX84B3V0-E3-08"), ("VISHAY", "B330LA-M3", "B330LA-M3/61T"), ("BOURNS", "MF-RX065/72", "MF-RX065/72-0"),
            ("TEXAS INSTRUMENTS", "REF5030ID", "REF5030IDR"), ("TEXAS INSTRUMENTS", "REF5030ID", "REF5030IDT"), ("TEXAS INSTRUMENTS", "ADS8900BRGE", "ADS8900BRGET"),
            ("LINEAR TECHNOLOGY", "LT1372CS8", "LT1372CS8#TRMPBF"), ("INFINEON", "BSS139", "BSS139H6327XTSA1"), ("NEXPERIA", "74LVC1G17GW", "74LVC1G17GWH"), ("NXP SEMICONDUCTORS", "74LVC07AD", "74LVC07AD,118"),
        ):
            self.assertTrue(same_part(base, listed, maker), (maker, base, listed))

    def test_another_part(self) -> None:
        for maker, base, listed in (
            ("ANALOG DEVICES", "AD8028AR", "AD8028ARMZ"),  # another package
            ("ANALOG DEVICES", "ADP7104ARD", "ADP7104ARDZ-5.0-R7"),  # another voltage
            ("ANALOG DEVICES", "AD8000YRD", "AD8000YRD-EBZ"),  # a board
            ("MAXIM", "DS18S20", "DS18S20Z+"),
            ("VISHAY", "BZX84B3V0", "BZX84B3V0-HE3-08"),  # automotive
            ("NEXPERIA", "LSF0102DP", "LSF0102DP-Q100H"),
            ("ON SEMICONDUCTOR", "MM3Z4V3", "MM3Z4V3C"),  # a tolerance
            ("DIODES INCORPORATED", "BZT52C2V7", "BZT52C2V7T-7"),
            ("TEXAS INSTRUMENTS", "AD587JN", "AD587JNZ"),  # the ending is another maker's
            ("BOURNS", "14102", "141022"),  # more digits, not an ending
            ("NEXPERIA", "BAS16", "BAS16J"), ("NEXPERIA", "BAS16", "BAS16H"), ("NEXPERIA", "BC847B", "BC847BF"),  # the letter is the package
            ("INFINEON", "BSP135", "BSP135H6906XTSA1"),  # sorted by threshold
            ("ON SEMICONDUCTOR", "2N7002", "2N7002T"), ("NXP SEMICONDUCTORS", "BF998", "BF998R"), ("JST", "B2B-EH-A", "B2B-EH-A-R"),
            ("TEXAS INSTRUMENTS", "LM317", "LM317T"), ("TEXAS INSTRUMENTS", "LM317A", "LM317AT"), ("TEXAS INSTRUMENTS", "LM35D", "LM35DT"),
            ("NATIONAL SEMICONDUCTOR", "LM7805C", "LM7805CT"), ("MICROCHIP TECHNOLOGY", "MIC29302A", "MIC29302AT"),
            ("ESPRESSIF", "ESP32-WROVER-I", "ESP32-WROVER-IB"),
            ("MURATA", "LQH32CN4R7M33L", "LQH32CN4R7M33"),
        ):
            self.assertFalse(same_part(base, listed, maker), (maker, base, listed))


@unittest.skipUnless(POSTGRES_URL, "PRISM_DATABASE_URL is required for supply database tests")
class StoredListingTests(unittest.TestCase):
    """What the aliases task makes of listings found before."""

    @classmethod
    def setUpClass(cls) -> None:
        from app.services.supply.store import SupplyStore

        cls.store = type("TestSupplyStore", (SupplyStore,), {"schema": f"supply_rules_test_{uuid.uuid4().hex[:8]}"})()
        cls.store.initialize()

    @classmethod
    def tearDownClass(cls) -> None:
        from support.postgres import APPLICATION_URL, drop_schema

        drop_schema(cls.store.schema, url=APPLICATION_URL)

    def setUp(self) -> None:
        with self.store.connection() as conn:
            for table in ("supply_listings", "supply_parts", "supply_manufacturers", "supply_connectors", "supply_accounts"):
                conn.execute(f"DELETE FROM {table}")
            for n in (1, 2):
                conn.execute("INSERT INTO supply_accounts (id, provider, account_key, daily_budget, interactive_reserve_pct) VALUES (%s, 'fake', %s, 0, 10)", (f"a{n}", f"k{n}"))
                conn.execute("INSERT INTO supply_connectors (id, provider, storefront, display_name, account_id, created_by) VALUES (%s, 'fake', %s, %s, %s, 'x')",
                             (f"c{n}", str(n), f"Shop {n}", f"a{n}"))

    def sort(self, maker: str, mpn: str, listings: list[tuple[str, str]], *, provisional: bool = False):
        """Runs the task over one part's near listings; the part's maker after it, the numbers that count, and the question left."""

        from app.services.supply import maker_backfill, settle
        from app.services.supply.identity import alias_key, match_key

        with self.store.connection() as conn:
            conn.execute("INSERT INTO supply_manufacturers (id, name, name_key, provisional) VALUES ('m', %s, %s, %s)", (maker, alias_key(maker), provisional))
            conn.execute("INSERT INTO supply_parts (id, manufacturer_id, mpn, match_key) VALUES ('p', 'm', %s, %s)", (mpn, match_key(mpn)))
            for n, (number, listed) in enumerate(listings):
                reason = "same part number, different manufacturer" if match_key(number) == match_key(mpn) else "longer number"
                conn.execute(
                    "INSERT INTO supply_listings (id, connector_id, sku, part_id, raw_mpn, raw_manufacturer, match_state, match_reason) "
                    "VALUES (%s, %s, %s, 'p', %s, %s, 'near', %s)", (f"l{n}", f"c{n % 2 + 1}", f"s{n}", number, listed, reason))
            for _pass in range(2):
                settle.learn_aliases(conn)
                maker_backfill.resort(conn)
            name = conn.execute("SELECT m.name FROM supply_parts p JOIN supply_manufacturers m ON m.id = p.manufacturer_id WHERE p.id = 'p'").fetchone()["name"]
            counted = {row["raw_mpn"] for row in conn.execute("SELECT raw_mpn FROM supply_listings WHERE match_state = 'exact'").fetchall()}
            spellings = {row["alias_text"] for row in conn.execute("SELECT alias_text FROM supply_part_spellings").fetchall()}
            return name, counted, spellings, [item["kind"] for item in settle.needs_choice(conn)]

    def test_a_taken_over_makers_part_keeps_its_maker_and_teaches_no_spelling(self) -> None:
        found = self.sort("LINEAR TECHNOLOGY", "LT1013DS8", [("LT1013DS8#PBF", "Analog Devices Inc."), ("LT1013DS8#TRPBF", "ANALOG DEVICES")])
        self.assertEqual(found, ("LINEAR TECHNOLOGY", {"LT1013DS8#PBF", "LT1013DS8#TRPBF"}, set(), []))

    def test_a_provisional_part_of_one_settles_under_its_own_name(self) -> None:
        found = self.sort("FAIRCHILD SEMICONDUCTOR", "BZX84C4V7", [("BZX84C4V7", "Rectron"), ("BZX84C4V7", "onsemi")], provisional=True)
        self.assertEqual(found, ("FAIRCHILD SEMICONDUCTOR", {"BZX84C4V7"}, set(), []))

    def test_a_provisional_part_does_not_settle_on_a_listing_the_library_has_another_part_for(self) -> None:
        from app.services.supply import settle

        with self.store.connection() as conn:
            part, _owner = self.library(conn, ("Linear Technology", "LT3045EDD"), ("Analog Devices", "LT3045EDD"))
            conn.execute("UPDATE supply_manufacturers SET provisional = TRUE WHERE name = 'Linear Technology'")
        self.search(part, ("s", "LT3045EDD", "Analog Devices Inc."))
        self.resort()
        self.assertEqual(self.holders(), {"s": (part, "near")})
        with self.store.connection() as conn:
            self.assertEqual([item["part_id"] for item in settle.needs_choice(conn)], [part])

    def test_an_unrelated_maker_never_replaces_the_written_one(self) -> None:
        found = self.sort("ACME TRANSFORMERS", "12345", [("12345", "Wiha"), ("12345", "Wiha")], provisional=True)
        self.assertEqual(found, ("ACME TRANSFORMERS", set(), set(), ["maker"]), "a transformer and a screwdriver: a person says")

    def test_a_longer_number_that_is_another_part_stays_a_question(self) -> None:
        found = self.sort("ESPRESSIF", "ESP32-WROVER-I", [("ESP32-WROVER-IB", "Espressif Systems")])
        self.assertEqual((found[1], found[3]), (set(), ["number"]))

    def test_a_maker_most_distributors_list_is_asked_about_whatever_else_lists_the_number(self) -> None:
        found = self.sort("SIPEX", "SP3232EEN", [("SP3232EEN", "MaxLinear"), ("SP3232EEN", "MaxLinear"), ("SP3232EEN", "UMW")])
        self.assertEqual((found[1], found[3]), (set(), ["unlisted"]))

    def test_no_maker_written_settles_on_the_one_that_leads(self) -> None:
        found = self.sort("N/A", "TPS7A4501", [("TPS7A4501", "Texas Instruments"), ("TPS7A4501", "Texas Instruments")], provisional=True)
        self.assertEqual(found, ("Texas Instruments", {"TPS7A4501"}, set(), []))

    # --- a match Prism concludes gives way to what is said outright ------------------

    def library(self, conn, *held: tuple[str, str]) -> list[str]:
        """Parts of the library whose makers are settled, by maker and number."""

        from app.services.supply import parts

        for maker, _mpn in held:
            parts.ensure_manufacturer(conn, maker, "ana@example.com")
        ids = [parts.ensure_part(conn, maker, mpn, "ana@example.com").id for maker, mpn in held]
        self.assertEqual(len(set(ids)), len(held))
        conn.execute("UPDATE supply_manufacturers SET provisional = FALSE")
        return ids

    def search(self, part_id: str, *listed: tuple[str, str, str], connector: str = "c1") -> None:
        """A distributor answers a search for the part with these (sku, number, maker)."""

        from app.services.supply import parts
        from app.services.supply.discovery import DiscoveryService
        from app.services.supply.models import PartMatch

        with self.store.connection() as conn:
            part = parts.get_part(conn, part_id)
        matches = [PartMatch(provider="fake", sku=sku, mpn=mpn, manufacturer=maker) for sku, mpn, maker in listed]
        DiscoveryService(lambda _id: None, self.store).apply(part, matches, connector)  # type: ignore[arg-type, return-value]

    def resort(self) -> None:
        from app.services.supply import maker_backfill

        with self.store.connection() as conn:
            maker_backfill.resort(conn)

    def holders(self) -> dict[str, tuple[str, str]]:
        with self.store.connection() as conn:
            return {row["sku"]: (row["part_id"], row["match_state"]) for row in conn.execute("SELECT sku, part_id, match_state FROM supply_listings").fetchall()}

    def test_a_listing_stays_with_the_part_that_has_its_maker_and_number(self) -> None:
        for held, listing in (
            ((("Linear Technology", "LT3045EDD"), ("Analog Devices", "LT3045EDD")), ("s", "LT3045EDD", "Analog Devices Inc.")),
            ((("Analog Devices", "AD587JN"), ("Analog Devices", "AD587JNZ")), ("s", "AD587JNZ", "Analog Devices Inc.")),
            ((("Linear Technology", "LT3045EDD"), ("Linear Technology", "LT3045EDD#PBF")), ("s", "LT3045EDD#PBF", "Analog Devices Inc.")),
        ):
            for order in ((0, 1, 0), (1, 0), (0, 1, 1, 0)):
                with self.subTest(listing=listing, order=order):
                    self.setUp()
                    with self.store.connection() as conn:
                        ids = self.library(conn, *held)
                    for index in order:
                        self.search(ids[index], listing)
                        self.resort()
                    self.assertEqual(self.holders(), {"s": (ids[1], "exact")})

    def test_a_listing_waits_for_the_part_that_has_its_number_even_before_that_part_is_searched(self) -> None:
        from app.services.supply import parts

        for owner in (("Analog Devices", "LT3045EDD"), ("Linear Technology", "LT3045EDD#PBF")):
            with self.subTest(owner=owner):
                self.setUp()
                with self.store.connection() as conn:
                    first, _owner = self.library(conn, ("Linear Technology", "LT3045EDD"), owner)
                self.search(first, ("s", owner[1], "Analog Devices Inc."))
                self.resort()
                self.assertEqual(self.holders(), {"s": (first, "near")})
                with self.store.connection() as conn:
                    self.assertEqual(parts.ending_keys(conn, first), frozenset())

    def test_a_part_added_later_takes_the_listing_of_its_own_number(self) -> None:
        for maker in ("Linear Technology", "Analog Devices"):
            with self.subTest(maker=maker):
                self.setUp()
                listing = ("s", "LT3045EDD#PBF", "Analog Devices Inc.")
                with self.store.connection() as conn:
                    (bare,) = self.library(conn, (maker, "LT3045EDD"))
                self.search(bare, listing)
                self.assertEqual(self.holders(), {"s": (bare, "exact")})
                with self.store.connection() as conn:
                    (own,) = self.library(conn, (maker, "LT3045EDD#PBF"))
                for part in (own, bare, own, bare):
                    self.search(part, listing)
                    self.resort()
                self.assertEqual(self.holders(), {"s": (own, "exact")})

    def test_a_rejected_listing_stays_rejected_whichever_part_is_searched(self) -> None:
        from app.services.supply.discovery import reject_listing

        listing = ("s", "N1", "Analog Devices Inc./Maxim Integrated")
        with self.store.connection() as conn:
            maxim, analog = self.library(conn, ("Maxim Integrated", "N1"), ("Analog Devices", "N1"))
        self.search(maxim, listing)
        with self.store.connection() as conn:
            reject_listing(conn, conn.execute("SELECT id FROM supply_listings").fetchone()["id"], "qa@example.com")
        for part in (analog, maxim, analog):
            self.search(part, listing)
            self.resort()
        self.assertEqual(self.holders(), {"s": (maxim, "rejected")})

    def test_a_number_a_person_also_gave_the_part_is_theirs(self) -> None:
        from app.services.supply import parts

        with self.store.connection() as conn:
            (part,) = self.library(conn, ("Analog Devices", "AD587JN"))
            self.assertTrue(parts.add_number(conn, part, "AD587JNZ", "system", "suffix"))
            self.assertTrue(parts.add_number(conn, part, "AD587JNZ", "ana@example.com", "person"))
            self.assertFalse(parts.add_number(conn, part, "AD587JNZ", "system", "suffix"))
            self.assertEqual((parts.searched_numbers(conn, part), parts.ending_keys(conn, part)), (["AD587JNZ"], frozenset()))

    def test_a_spelling_taken_back_does_not_return_through_another_one(self) -> None:
        from app.services.supply import parts, settle

        with self.store.connection() as conn:
            (part,) = self.library(conn, ("Globex", "G1"))
            for spelling in ("Acme", "Acme Electronics"):
                conn.execute("INSERT INTO supply_manufacturer_aliases (alias_key, alias_text, manufacturer_id, status, confirmed_by, source) "
                             "VALUES (%s, %s, %s, 'confirmed', 'system', 'learned')", (spelling.lower(), spelling, parts.get_part(conn, part).manufacturer_id))
        self.search(part, ("s", "G1", "Acme"))
        self.assertEqual(self.holders(), {"s": (part, "exact")})
        with self.store.connection() as conn:
            conn.execute("DELETE FROM supply_part_spellings")
            settle.undo_alias(conn, "acme", "qa@example.com")
            conn.execute("UPDATE supply_listings SET match_state = 'near', match_reason = 'same part number, different manufacturer'")
        self.resort()
        self.assertEqual(self.holders(), {"s": (part, "near")})

    def test_a_joint_spelling_does_not_teach_the_successors_name(self) -> None:
        with self.store.connection() as conn:
            (part,) = self.library(conn, ("Maxim Integrated", "N1"))
            conn.execute("INSERT INTO supply_part_spellings (part_id, alias_key, alias_text, source) "
                         "VALUES (%s, 'joint', 'Analog Devices Inc./Maxim Integrated', 'learned')", (part,))
        self.search(part, ("s2", "N1", "Analog Devices"), connector="c2")
        self.assertEqual(self.holders()["s2"], (part, "exact"))
        with self.store.connection() as conn:
            self.assertNotIn("analog devices", {row["alias_key"] for row in conn.execute("SELECT alias_key FROM supply_part_spellings").fetchall()})

    def unwritten(self, conn, *numbers: str) -> list[str]:
        """Parts whose maker field says N/A."""

        conn.execute("INSERT INTO supply_manufacturers (id, name, name_key, provisional) VALUES ('na', 'N/A', 'n/a', TRUE)")
        for number in numbers:
            conn.execute("INSERT INTO supply_parts (id, manufacturer_id, mpn, match_key) VALUES (%s, 'na', %s, %s)", (number, number, number))
        return list(numbers)

    def test_one_unlisted_part_without_a_maker_does_not_stop_the_others(self) -> None:
        from app.services.supply import settle

        with self.store.connection() as conn:
            first, second = self.unwritten(conn, "N1", "N2")
            conn.execute("INSERT INTO supply_discovery_runs (part_id, connector_id, last_run_at, found) VALUES (%s, 'c1', now(), 0)", (first,))
            self.assertEqual(settle.settle_part(conn, first), "unchanged")
        self.search(second, ("s", "N2", "Acme"))
        self.assertEqual(self.holders(), {"s": (second, "exact")})

    def test_a_part_that_cannot_become_the_makers_second_one_is_asked_about(self) -> None:
        from app.services.supply import settle

        with self.store.connection() as conn:
            self.library(conn, ("Texas Instruments", "N1"))
            (part,) = self.unwritten(conn, "N1")
        self.search(part, ("s", "N1", "Texas Instruments Inc."))
        with self.store.connection() as conn:
            self.assertEqual([(item["part_id"], item["kind"]) for item in settle.needs_choice(conn)], [(part, "maker")])

    def test_a_settled_maker_does_not_learn_its_successors_name(self) -> None:
        with self.store.connection() as conn:
            (part,) = self.unwritten(conn, "N1")
        for connector, maker in (("c1", "Maxim"), ("c2", "Analog Devices Inc./Maxim Integrated")):
            self.search(part, (connector, "N1", maker), ("x" + connector, "N1", "Maxim"), connector=connector)
        from app.services.supply import settle

        with self.store.connection() as conn:
            conn.execute("UPDATE supply_listings SET match_state = 'near'")
            conn.execute("DELETE FROM supply_part_spellings")
            conn.execute("UPDATE supply_listings SET raw_manufacturer = 'Analog Devices' WHERE sku = 'xc2'")
            conn.execute("UPDATE supply_manufacturers SET provisional = TRUE, name = 'N/A', name_key = 'n/a'")
            self.assertEqual(settle.settle_part(conn, part), "settled")
            keys = {row["alias_key"] for row in conn.execute("SELECT alias_key FROM supply_part_spellings").fetchall()}
        self.assertNotIn("analog devices", keys)

    def test_a_joint_name_settles_a_part_without_teaching_the_successors_name(self) -> None:
        from app.services.supply import parts

        with self.store.connection() as conn:
            parts.ensure_manufacturer(conn, "Maxim Integrated", "ana@example.com")
            (part,) = self.unwritten(conn, "N1")
        self.search(part, ("s1", "N1", "Analog Devices Inc./Maxim Integrated"), ("s2", "N1", "Analog Devices Inc./Maxim Integrated"), ("s3", "N1", "Analog Devices"))
        with self.store.connection() as conn:
            self.assertEqual(parts.get_part(conn, part).manufacturer_name, "Maxim Integrated")
            self.assertNotIn("analog devices", {row["alias_key"] for row in conn.execute("SELECT alias_key FROM supply_part_spellings").fetchall()})

    def test_of_two_parts_a_listing_could_follow_from_the_first_keeps_it(self) -> None:
        with self.store.connection() as conn:
            first, second = self.library(conn, ("Linear Technology", "X1000"), ("Maxim Integrated", "X1000"))
        for part in (first, second, first):
            self.search(part, ("s", "X1000", "Analog Devices Inc."))
        self.search(second, ("s", "X1000", "Analog Devices Inc."))
        self.assertEqual(self.holders(), {"s": (first, "exact")})

    def test_an_order_number_that_repeats_the_part_number_does_not_name_the_maker(self) -> None:
        with self.store.connection() as conn:
            ti, lcsc = self.library(conn, ("Texas Instruments", "LM339AD"), ("Texas Instruments", "C7950"))
        self.search(ti, ("LM339AD", "LM339AD", "STMicroelectronics"), ("LM339AD-TI", "LM339AD", "Texas Instruments"))
        self.search(lcsc, ("C7950", "LM358DR", "Texas Instruments"), connector="c2")
        self.assertEqual(self.holders(), {"LM339AD": (ti, "near"), "LM339AD-TI": (ti, "exact"), "C7950": (lcsc, "exact")})

    def test_a_successor_and_an_ending_count_and_teach_nothing(self) -> None:
        with self.store.connection() as conn:
            (part,) = self.library(conn, ("Linear Technology", "LT3045EDD"))
        self.search(part, ("s1", "LT3045EDD", "Analog Devices Inc."), ("s2", "LT3045EDD#PBF", "Analog Devices Inc."))
        self.search(part, ("s3", "LT3045EDD#PBF", "Rectron"), connector="c2")
        self.assertEqual(self.holders(), {"s1": (part, "exact"), "s2": (part, "near"), "s3": (part, "near")})
        with self.store.connection() as conn:
            self.assertEqual(conn.execute("SELECT COUNT(*) AS n FROM supply_part_spellings").fetchone()["n"], 0)

    def test_an_ending_counts_only_from_the_maker_and_only_when_the_own_number_is_not_listed(self) -> None:
        from app.services.supply import parts

        with self.store.connection() as conn:
            (part,) = self.library(conn, ("Analog Devices", "AD587JN"))
        self.search(part, ("s", "AD587JNZ", "Rectron"))
        self.assertEqual(self.holders(), {"s": (part, "near")})
        with self.store.connection() as conn:
            self.assertEqual(parts.ending_keys(conn, part), frozenset())
        self.setUp()
        found = self.sort("ANALOG DEVICES", "AD587JN", [("AD587JN", "Analog Devices Inc."), ("AD587JNZ", "Analog Devices Inc.")])
        self.assertEqual(found[1], {"AD587JN"})

    def test_a_spelling_taken_back_for_the_maker_is_not_a_successor_again(self) -> None:
        from app.services.supply.identity import alias_key

        with self.store.connection() as conn:
            (part,) = self.library(conn, ("Linear Technology", "LT3045EDD"))
            conn.execute("INSERT INTO supply_alias_rejections (alias_key, manufacturer_id, rejected_by) SELECT %s, manufacturer_id, 'qa@example.com' FROM supply_parts",
                         (alias_key("Analog Devices"),))
        self.search(part, ("s", "LT3045EDD", "Analog Devices"))
        self.resort()
        self.assertEqual(self.holders(), {"s": (part, "near")})

    def test_undoing_an_ending_match_holds_at_every_distributor(self) -> None:
        from app.services.supply import parts, review, settle
        from app.services.supply.discovery import reject_listing

        with self.store.connection() as conn:
            kept, undone = self.library(conn, ("Analog Devices", "AD587JN"), ("Analog Devices", "AD620AR"))
        for part, number in ((kept, "AD587JNZ"), (undone, "AD620ARZ")):
            self.search(part, (f"1-{number}", number, "Analog Devices Inc."))
            self.search(part, (f"2-{number}", number, "ANALOG DEVICES"), connector="c2")
        with self.store.connection() as conn:
            found = {row["part_id"]: row for row in review.matched_by_prism(conn)["listings"]}
            self.assertEqual({part: (row["listed_mpn"], len(row["listing_ids"])) for part, row in found.items()}, {kept: ("AD587JNZ", 2), undone: ("AD620ARZ", 2)})
            self.assertEqual(settle.accept_matched(conn, "qa@example.com", [], [], found[kept]["listing_ids"]), 2)
            for listing in found[undone]["listing_ids"]:
                reject_listing(conn, listing, "qa@example.com")
            self.assertEqual(parts.ending_keys(conn, undone), frozenset())
        for part, number in ((kept, "AD587JNZ"), (undone, "AD620ARZ")):
            self.search(part, (f"1-{number}", number, "Analog Devices Inc."), (f"3-{number}", number, "Analog Devices Inc."))
        self.resort()
        held = self.holders()
        self.assertEqual([held[f"{n}-AD620ARZ"][1] for n in (1, 2, 3)], ["rejected", "rejected", "near"])
        self.assertEqual([held[f"{n}-AD587JNZ"][1] for n in (1, 2, 3)], ["exact"] * 3)
        with self.store.connection() as conn:
            self.assertEqual([row["listing_ids"] for row in review.matched_by_prism(conn)["listings"]],
                             [[conn.execute("SELECT id FROM supply_listings WHERE sku = '3-AD587JNZ'").fetchone()["id"]]], "only what nobody kept yet")

    def test_a_rejection_made_while_the_task_runs_stands(self) -> None:
        from unittest import mock

        from app.services.supply import claims
        from app.services.supply.discovery import reject_listing

        for held, listing, reason in (
            (("Linear Technology", "LT3045EDD"), ("LT3045EDD", "Analog Devices"), "same part number, different manufacturer"),
            (("Analog Devices", "AD587JN"), ("AD587JNZ", "Analog Devices"), "longer number"),
        ):
            with self.subTest(listing=listing):
                self.setUp()
                with self.store.connection() as conn:
                    (part,) = self.library(conn, held)
                    conn.execute("INSERT INTO supply_listings (id, connector_id, sku, part_id, raw_mpn, raw_manufacturer, match_state, match_reason) "
                                 "VALUES ('l', 'c1', 's', %s, %s, %s, 'near', %s)", (part, *listing, reason))

                def meanwhile(*_args) -> bool:
                    with self.store.connection() as other:
                        reject_listing(other, "l", "qa@example.com")
                    return True

                with mock.patch.object(claims, "may_count", side_effect=meanwhile):
                    self.resort()
                self.assertEqual(self.holders(), {"s": (part, "rejected")})
                with self.store.connection() as conn:
                    self.assertEqual(conn.execute("SELECT COUNT(*) AS n FROM supply_part_numbers").fetchone()["n"], 0)

    def test_second_sources_of_a_common_number_are_not_a_question(self) -> None:
        found = self.sort("VISHAY", "BAT42WS", [("BAT42WS", "Taiwan Semiconductor"), ("BAT42WS", "MSKSEMI"), ("BAT42WS", "Yangzhou Yangjie")])
        self.assertEqual((found[1], found[3]), (set(), []))


if __name__ == "__main__":
    unittest.main()
