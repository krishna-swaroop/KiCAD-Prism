"""Part sets of a connector: what they may hold, and their way to the engine."""

from __future__ import annotations

import os
import tempfile
import unittest
import uuid
from pathlib import Path

from app.services.catalog import harness_parts
from app.systems import engine

POSTGRES_URL = os.environ.get("TEST_POSTGRES_URL", "").strip()


class ValidationTest(unittest.TestCase):
    def test_sets_are_trimmed_and_keep_only_what_is_given(self) -> None:
        given = [{"name": " Shielded ", "default": True, "housing": " HSG ", "contacts": ["PIN", "PIN"], "seals": [], "plug": None, "backshell": ""}]
        self.assertEqual(harness_parts.validate_sets(given), [{"name": "Shielded", "default": True, "housing": "HSG", "contacts": ["PIN"]}])

    def test_what_makes_no_sense_is_refused(self) -> None:
        good = {"name": "A", "housing": "HSG"}
        for bad in ([{"name": "A"}], [{"housing": "HSG"}], [good, {**good, "name": "a"}], [{**good, "default": True}, {"name": "B", "housing": "H", "default": True}],
                    [{**good, "contacts": [""]}], [{**good, "contacts": "PIN"}], [{**good, "extra": 1}], [{**good, "housing": "H" * 121}], {"A": good}):
            with self.subTest(bad=bad), self.assertRaises(ValueError):
                harness_parts.validate_sets(bad)


@unittest.skipUnless(POSTGRES_URL, "TEST_POSTGRES_URL is required for catalog part set tests")
class PartSetStoreTest(unittest.TestCase):
    def setUp(self) -> None:
        from app.services.component_catalog_service_postgres import ComponentCatalogPostgresService

        self.tempdir = tempfile.TemporaryDirectory()
        self.service = ComponentCatalogPostgresService(store_root=Path(self.tempdir.name) / "components", database_url=POSTGRES_URL)
        self.service.initialize()
        self.mpn = f"PS-{uuid.uuid4().hex[:8]}"
        created = self.service.create_manual_component(
            value="conn", description="connector", datasheet="https://example.com/c.pdf", manufacturer="Acme",
            manufacturer_part_number=self.mpn, actor="author@example.com")
        self.part = str(created["id"])

    def tearDown(self) -> None:
        self.service.deactivate_component(self.part, actor="test@local", reason="test cleanup")
        self.service.close()
        self.tempdir.cleanup()

    def test_sets_are_replaced_whole_and_reach_the_engine_with_the_default_first(self) -> None:
        relations = self.service.part_relations
        empty = relations.list_part_sets(self.part)
        self.assertEqual((empty["items"], empty["updatedAt"]), ([], None))
        sets = [{"name": "Plain", "housing": "HSG"}, {"name": "Shielded", "default": True, "housing": "HSG", "backshell": "SHELL"}]
        saved = relations.set_part_sets(self.part, sets, seen=None, actor="author@example.com")
        self.assertEqual((saved["items"], saved["updatedBy"]), (sets, "author@example.com"))
        # Someone who read them before that loses nothing of it.
        with self.assertRaises(harness_parts.Changed):
            relations.set_part_sets(self.part, [], seen=None, actor="other@example.com")
        # Saving the same again is no change.
        self.assertEqual(relations.set_part_sets(self.part, sets, seen=None, actor="other@example.com"), saved)
        facts = relations.system_parts([self.mpn], [], harness_mpns=[])
        part = engine.catalog_facts(facts)["parts"][self.mpn.lower()]
        self.assertEqual([s["name"] for s in part["partSets"]], ["Shielded", "Plain"])
        self.assertEqual(relations.set_part_sets(self.part, [], seen=saved["updatedAt"], actor="author@example.com")["items"], [])
        self.assertNotIn("partSets", relations.system_parts([self.mpn], [], harness_mpns=[])["parts"][self.mpn.lower()])


if __name__ == "__main__":
    unittest.main()
