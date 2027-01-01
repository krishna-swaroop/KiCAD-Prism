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

    def test_a_pinout_is_a_connector_s_or_a_cable_s(self) -> None:
        given = {"lengthMm": 300, "wires": [{"pin": " 1 ", "color": "red", "awg": 28, "to": None}, {"pin": "2", "mm2": 0.5}]}
        self.assertEqual(harness_parts.validate_pinout(given), {"lengthMm": 300, "wires": [{"pin": "1", "color": "red", "awg": 28}, {"pin": "2", "mm2": 0.5}]})
        self.assertIsNone(harness_parts.validate_pinout({"lengthMm": 300, "wires": []}))
        # One pin may go on to two.
        self.assertEqual(len(harness_parts.validate_pinout({"wires": [{"pin": "1", "to": "1"}, {"pin": "1", "to": "2"}]})["wires"]), 2)
        for bad in ([{"pin": ""}], [{"pin": "1"}, {"pin": "1"}], [{"pin": "1", "to": "1"}, {"pin": "2"}], [{"pin": "1", "awg": 28, "mm2": 0.1}],
                    [{"pin": "1", "awg": 2.5}], [{"pin": "1", "mm2": 0}], [{"pin": "1", "gauge": 28}], {"pin": "1"}):
            with self.subTest(bad=bad), self.assertRaises(ValueError):
                harness_parts.validate_pinout({"wires": bad})
        for length in (0, float("nan"), "300", True):
            with self.subTest(length=length), self.assertRaises(ValueError):
                harness_parts.validate_pinout({"lengthMm": length, "wires": [{"pin": "1"}]})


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

    def _head(self) -> dict:
        return self.service.get_component(self.part)

    def _write(self, pinout: dict | None) -> dict:
        self.service.part_relations.write_pinout(self.part, pinout, actor="author@example.com", change_summary="Change pinout",
                                                 expected_revision_id=self._head()["revision_id"])
        return self._head()

    def test_a_pinout_is_a_revision_and_reaches_the_engine(self) -> None:
        relations = self.service.part_relations
        first = self._head()
        self.assertEqual(relations.pinout(self.part), {"lengthMm": None, "wires": []})
        wanted = {"lengthMm": 300, "wires": [{"pin": "1", "color": "red", "awg": 28}, {"pin": "2", "mm2": 0.5}]}
        second = self._write(wanted)
        self.assertEqual((second["revision"], second["harness_type"], second["interface"]), (first["revision"] + 1, "pre-wired-connector", {"pinout": wanted}))
        self.assertNotEqual(second["manifest_hash"], first["manifest_hash"])
        self.assertEqual(relations.pinout(self.part), wanted)
        # The same again is no change, and writing from a revision that is not the head is refused.
        self.assertEqual(self._write(wanted)["revision_id"], second["revision_id"])
        with self.assertRaisesRegex(Exception, "revision|changed"):
            relations.write_pinout(self.part, None, actor="other@example.com", change_summary="x", expected_revision_id=first["revision_id"])
        part = engine.catalog_facts(relations.system_parts([self.mpn], [], harness_mpns=[]))["parts"][self.mpn.lower()]
        self.assertEqual((part["pinout"], part["harness"]["role"]), (wanted, "pre-wired-connector"))
        # A cable's wires make it a cable, and an earlier revision keeps its own.
        third = self._write({"wires": [{"pin": "1", "to": "2", "color": "red", "stripe": "white", "awg": 28}]})
        self.assertEqual(third["harness_type"], "ready-made-cable")
        self.assertEqual(self.service.get_component_revision(self.part, second["revision_id"])["interface"], {"pinout": wanted})
        changes = self.service.compare_component_revisions(self.part, second["revision_id"], third["revision_id"])["metadataChanges"]
        said = {c["field"]: (c["before"], c["after"]) for c in changes if c["field"].startswith("pinout")}
        self.assertEqual(said, {"pinout": ("300 mm", ""), "pinout:1": ("red, 28 AWG", ""), "pinout:1 – 2": ("", "red/white, 28 AWG"), "pinout:2": ("0.5 mm²", "")})
        last = self._write({"wires": []})
        self.assertEqual((last["interface"], last["harness_type"]), ({}, "ready-made-cable"))
        self.assertNotIn("pinout", relations.system_parts([self.mpn], [], harness_mpns=[])["parts"][self.mpn.lower()])

    def test_other_edits_keep_the_pinout_and_its_role(self) -> None:
        pinout = {"wires": [{"pin": "1"}]}
        head = self._write(pinout)
        edit = lambda extra: self.service.update_component_metadata(  # noqa: E731
            self.part, {"description": str(extra), "extra_fields": extra}, actor="author@example.com", expected_revision_id=self._head()["revision_id"])
        kept = edit({"rohs": "yes"})
        self.assertEqual((kept["interface"], kept["harness_type"], kept["extra_fields"]["rohs"]), (head["interface"], "pre-wired-connector", "yes"))
        with self.assertRaisesRegex(ValueError, "Delete the pinout"):
            edit({"harness_role": "contact"})
        # Made again after it was deleted, it is a new part.
        self.service.deactivate_component(self.part, actor="test@local", reason="again")
        again = self.service.create_manual_component(
            value="conn", description="connector", datasheet="https://example.com/c.pdf", manufacturer="Acme", manufacturer_part_number=self.mpn, actor="author@example.com")
        self.assertEqual((again["id"], again["interface"], again["harness_type"]), (self.part, {}, None))


if __name__ == "__main__":
    unittest.main()
