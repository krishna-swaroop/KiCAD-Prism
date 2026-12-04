"""Connector datums per footprint (System Builder V4, D61) on the catalog database."""

from __future__ import annotations

import os
import tempfile
import unittest
import uuid
from pathlib import Path

from app.services.catalog import footprint_datums

POSTGRES_URL = os.environ.get("TEST_POSTGRES_URL", "").strip()


class ValidationTest(unittest.TestCase):
    def test_a_datum_needs_all_three_texts_in_the_part_datum_grammar(self) -> None:
        good = {"origin": "1 2 0", "normal": "+Z", "key": "+X"}
        self.assertEqual(footprint_datums.validate_changes({" Conn:M83 ": good, "M83_B": None}),
                         {"Conn:M83": good, "M83_B": None})
        for bad in ({"origin": "1 2 0", "normal": "+Z"},            # no key
                    {**good, "key": "+Z"},                          # key along the normal
                    {**good, "normal": "sideways"},                 # unreadable
                    {**good, "extra": "1"}):                        # unknown field
            with self.subTest(bad=bad), self.assertRaises(ValueError):
                footprint_datums.validate_changes({"Conn:M83": bad})
        with self.assertRaises(ValueError):
            footprint_datums.validate_changes({"  ": good})


@unittest.skipUnless(POSTGRES_URL, "TEST_POSTGRES_URL is required for catalog footprint datum tests")
class FootprintDatumStoreTest(unittest.TestCase):
    def setUp(self) -> None:
        from app.services.component_catalog_service_postgres import ComponentCatalogPostgresService

        self.tempdir = tempfile.TemporaryDirectory()
        self.service = ComponentCatalogPostgresService(
            store_root=Path(self.tempdir.name) / "components", database_url=POSTGRES_URL,
        )
        self.service.initialize()
        mpn = f"FD-{uuid.uuid4().hex[:8]}"
        created = self.service.create_manual_component(
            value="conn", description="connector", datasheet="https://example.com/c.pdf", manufacturer="Samtec",
            manufacturer_part_number=mpn, actor="author@example.com",
        )
        self.part, self.mpn = str(created["id"]), mpn

    def tearDown(self) -> None:
        self.service.deactivate_component(self.part, actor="test@local", reason="D61 test cleanup")
        self.service.close()
        self.tempdir.cleanup()

    def test_datums_are_set_patched_removed_and_reach_the_engine(self) -> None:
        relations = self.service.part_relations
        a = {"origin": "1 2 0", "normal": "+Z", "key": "+X"}
        b = {"origin": "-3 0 0", "normal": "-Y", "key": "+X"}
        listed = relations.set_footprint_datums(self.part, {"Conn:M83_A": a, "M83_B": b}, actor="author@example.com")
        self.assertEqual([(d["footprint"], d["origin"]) for d in listed], [("Conn:M83_A", "1 2 0"), ("M83_B", "-3 0 0")])
        relations.set_footprint_datums(self.part, {"M83_B": None}, actor="author@example.com")
        self.assertEqual([d["footprint"] for d in relations.list_footprint_datums(self.part)], ["Conn:M83_A"])
        part = relations.system_parts([self.mpn], [])["parts"][self.mpn.lower()]
        self.assertEqual(set(part["footprintDatums"]), {"Conn:M83_A"})

    def test_a_missing_part_is_refused(self) -> None:
        with self.assertRaises(LookupError):
            self.service.part_relations.set_footprint_datums("missing", {"X": None})
