"""Harness parts as the Library Manager lists them, and what they may be released without."""

from __future__ import annotations

import math
import os
import tempfile
import unittest
import uuid
from pathlib import Path

from app.services.catalog import harness_catalog
from app.services.catalog.harness_fields import harness_type

POSTGRES_URL = os.environ.get("TEST_POSTGRES_URL", "").strip()
AUTHOR = "author@example.com"


class TypeAndSizeTest(unittest.TestCase):
    def test_a_pinout_says_the_type_over_the_role(self) -> None:
        loose, cable = {"wires": [{"pin": "1"}]}, {"wires": [{"pin": "1", "to": "1"}]}
        for role, pinout, wanted in (("contact", None, "contact"), ("housing", loose, "pre-wired-connector"), ("", loose, "pre-wired-connector"),
                                     ("cable", cable, "ready-made-cable"), ("ready-made-cable", None, "ready-made-cable"), ("other", None, "other"),
                                     ("gasket", None, None), ("", None, None)):
            with self.subTest(role=role, pinout=pinout):
                self.assertEqual(harness_type({"harness_role": role}, pinout), wanted)

    def test_sizes_are_read_in_both_units(self) -> None:
        self.assertEqual([harness_catalog.read_size(t) for t in ("28 AWG", "28", "2/0 awg")], [28, 28, -1])
        self.assertAlmostEqual(harness_catalog.read_size("0.5 mm²"), 20.15, places=2)
        self.assertEqual(harness_catalog.read_size("0.5mm2"), harness_catalog.read_size("0.5 mm²"))
        for bad in ("red", "0 mm²", "-1 mm2", "1/2 AWG", "AWG", "28 kg", ".", "a\nb", "28\nAWG x"):
            with self.subTest(bad=bad), self.assertRaises(ValueError):
                harness_catalog.read_size(bad)

    def test_a_range_is_what_the_engine_takes_it_for(self) -> None:
        span = harness_catalog._range
        self.assertEqual(span({"gaugeMinAwg": "32", "gaugeMaxAwg": "28"}, None), (28, 32))
        self.assertEqual(span({"gaugeMaxAwg": "2/0"}, None), (-1, -1))
        self.assertIsNone(span({"cavities": 4}, None))
        thick, thin = span({"areaMaxMm2": 0.5}, None)
        self.assertAlmostEqual(thick, 20.15, places=2)
        self.assertEqual(thin, math.inf)
        # An area beside gauges widens them, and does not open the other end.
        self.assertEqual(span({"gaugeMinAwg": "24", "gaugeMaxAwg": "20", "areaMaxMm2": 0.75}, None)[1], 24)
        # Wires it comes with are its size, whatever its fields say.
        self.assertEqual(span({"gaugeMaxAwg": "20"}, {"wires": [{"pin": "1", "awg": 28}, {"pin": "2"}]}), (28, 28))


@unittest.skipUnless(POSTGRES_URL, "TEST_POSTGRES_URL is required for harness part tests")
class HarnessCatalogStoreTest(unittest.TestCase):
    def setUp(self) -> None:
        from app.services.component_catalog_service_postgres import ComponentCatalogPostgresService

        self.tempdir = tempfile.TemporaryDirectory()
        self.service = ComponentCatalogPostgresService(store_root=Path(self.tempdir.name) / "components", database_url=POSTGRES_URL)
        self.service.initialize()
        self.relations = self.service.part_relations
        self.tag = f"HC{uuid.uuid4().hex[:8]}"
        self.made: list[str] = []

    def tearDown(self) -> None:
        for component_id in self.made:
            self.service.deactivate_component(component_id, actor="test@local", reason="test cleanup")
        self.service.close()
        self.tempdir.cleanup()

    def _part(self, name: str, **fields: str) -> str:
        created = self.service.create_manual_component(
            value=name, description=f"{name} of {self.tag}", datasheet="" if "role" in fields else "https://example.com/d.pdf", manufacturer="Acme",
            manufacturer_part_number=f"{self.tag}-{name}", extra_fields={f"harness_{k}": v for k, v in fields.items()}, actor=AUTHOR)
        self.made.append(str(created["id"]))
        return str(created["id"])

    def _names(self, **filters: str) -> set[str]:
        return {i["mpn"].removeprefix(f"{self.tag}-") for i in self.relations.search_harness_parts(query=self.tag, **filters)["items"]}

    def _release(self, component_id: str) -> dict:
        for stage in ("in_progress", "qa_review"):
            self.service.set_release_status(component_id, stage, actor=AUTHOR)
        self.service.set_release_status(component_id, "done", actor="reviewer@example.com")
        return self.service.set_release_status(component_id, "released", actor="reviewer@example.com")

    def test_parts_are_found_by_type_size_and_family(self) -> None:
        family = f"Fam-{self.tag}"
        self._part("PIN", role="contact", contact_family=family, gauge_min_awg="32", gauge_max_awg="28")
        self._part("PIN-BIG", role="contact", contact_family=family, area_min_mm2="0.5", area_max_mm2="1.5")
        self._part("HSG", role="housing", contact_family=family.upper(), cavities="4")
        pigtail = self._part("TAIL")
        self._part("RESISTOR")
        self.assertEqual(self._names(), {"PIN", "PIN-BIG", "HSG"})
        # Its pinout makes it one, without a new revision.
        before = self.service.get_component(pigtail)
        self.relations.set_pinout(pigtail, {"lengthMm": 300, "wires": [{"pin": "1", "awg": 28}, {"pin": "2", "awg": 28}]}, seen=None, actor=AUTHOR)
        after = self.service.get_component(pigtail)
        self.assertEqual((before["harness_type"], after["harness_type"], after["revision_id"], after["manifest_hash"]),
                         (None, "pre-wired-connector", before["revision_id"], before["manifest_hash"]))
        self.assertEqual(self._names(kind="contact"), {"PIN", "PIN-BIG"})
        self.assertEqual(self._names(size="30 AWG"), {"PIN"})
        self.assertEqual(self._names(size="28 AWG"), {"PIN", "TAIL"})
        self.assertEqual(self._names(size="1 mm²"), {"PIN-BIG"})
        self.assertEqual(self._names(family=family.lower()), {"PIN", "PIN-BIG", "HSG"})
        self.assertEqual(self._names(stage="released"), set())
        page = self.relations.search_harness_parts(query=f"{self.tag}-TAIL")
        item = page["items"][0]
        self.assertEqual((item["type"], item["wires"], item["lengthMm"], item["wireSizes"]), ("pre-wired-connector", 2, 300, [{"awg": 28, "mm2": None}]))
        self.assertNotIn("pinout", item)
        self.assertEqual(sum(f.casefold() == family.casefold() for f in page["families"]), 1)
        two = self.relations.search_harness_parts(query=self.tag, page=2, page_size=3)
        self.assertEqual((two["total"], two["pages"], len(two["items"])), (4, 2, 1))
        for bad in ({"kind": "gasket"}, {"size": "red"}, {"stage": "lost"}):
            with self.subTest(bad=bad), self.assertRaises(ValueError):
                self.relations.search_harness_parts(**bad)

    def test_what_goes_with_a_part_is_of_its_family(self) -> None:
        for family in (self.tag, f"{self.tag} 2.5"):
            pin, housing = self._part(f"PIN{len(family)}", role="contact", contact_family=family), self._part(f"HSG{len(family)}", role="housing", contact_family=family.lower())
            seal = self._part(f"SEAL{len(family)}", role="seal", contact_family=family)
            goes = lambda part: [i["componentId"] for i in self.relations.harness_part(part)["goesWith"]]  # noqa: E731
            self.assertEqual((goes(housing), goes(pin), goes(seal)), ([pin, seal], [housing], [housing]))
        self.assertEqual(self.relations.harness_part(self._part("TAPE", role="tape"))["goesWith"], [])
        with self.assertRaises(LookupError):
            self.relations.harness_part(self._part("RESISTOR"))

    def test_a_harness_part_is_released_without_symbol_and_footprint(self) -> None:
        pin, resistor = self._part("PIN", role="contact"), self._part("RESISTOR")
        self.assertEqual(self.service.get_component(pin)["missing_assets"], [])
        self.assertEqual(self.service.get_component(resistor)["missing_assets"], ["symbol", "footprint"])
        released = self._release(pin)
        self.assertEqual((released["workflow_stage"], released["place_enabled"]), ("released", False))
        with self.assertRaisesRegex(ValueError, "complete default representation"):
            self._release(resistor)
        # KiCad is not offered what it cannot place, and the component list leaves it out when asked.
        self.assertEqual(self.service.list_remote_component_heads(query=self.tag)["items"], [])
        listed = lambda **asked: {i["id"] for i in self.service.list_components(query=self.tag, **asked)["items"]}  # noqa: E731
        self.assertEqual((listed(), listed(hide_harness_parts=True)), ({pin, resistor}, {resistor}))
        light = {i["id"]: i["harness_type"] for i in self.service.list_components(query=self.tag, lightweight=True)["items"]}
        self.assertEqual(light, {pin: "contact", resistor: None})

    def test_a_pinout_alone_releases_nothing(self) -> None:
        """It is in no revision, so nobody reviewed it and it can go again after the release."""
        part = self._part("TAIL")
        self.relations.set_pinout(part, {"wires": [{"pin": "1"}]}, seen=None, actor=AUTHOR)
        self.assertEqual(self.service.get_component(part)["missing_assets"], ["symbol", "footprint"])
        with self.assertRaisesRegex(ValueError, "harness type is saved"):
            self._release(part)
        with self.service.connection() as conn, self.assertRaisesRegex(Exception, "complete default representation"):
            conn.execute("UPDATE component_revisions SET release_status = 'released' WHERE component_id = %s", (part,))

    def test_the_release_queue_counts_no_harness_part_as_blocked(self) -> None:
        before = self.service.release_queue_summary()
        for component_id in (self._part("PIN", role="contact"), self._part("RESISTOR")):
            for stage in ("in_progress", "qa_review"):
                self.service.set_release_status(component_id, stage, actor=AUTHOR)
        after = self.service.release_queue_summary()
        self.assertEqual((after["qa_review"] - before["qa_review"], after["blocked"] - before["blocked"]), (2, 1))

    def test_a_role_with_spaces_is_the_role(self) -> None:
        part = self._part("PAD", role=" contact ")
        self.assertEqual(self.service.get_component(part)["extra_fields"]["harness_role"], "contact")
        self.assertEqual(self._names(kind="contact"), {"PAD"})
        self.assertEqual(self._release(part)["workflow_stage"], "released")

    def test_bulk_edit_asks_a_harness_part_for_no_datasheet(self) -> None:
        pin, resistor = self._part("PIN", role="contact"), self._part("RESISTOR")
        rows = [{"component_id": i, "expected_revision_id": self.service.get_component(i)["revision_id"], "patch": patch}
                for i, patch in ((pin, {"harness_strip_mm": "2"}), (resistor, {"datasheet_url": ""}))]
        batch = self.service.stage_metadata_batch(rows, source="grid", actor=AUTHOR, change_summary="Strip lengths")
        errors = {i["component_id"]: i["error_message"] for i in batch["items"]}
        self.assertEqual((errors[pin], "Required" in errors[resistor]), ("", True))

    def test_categories_count_what_the_component_list_shows(self) -> None:
        created = self.service.create_manual_component(
            value="PIN", description="contact", datasheet="", manufacturer="Acme", manufacturer_part_number=f"{self.tag}-PIN", category=self.tag,
            extra_fields={"harness_role": "contact"}, actor=AUTHOR)
        self.made.append(str(created["id"]))
        self._release(self.made[-1])
        with self.service.connection() as conn:
            counted = [{c["name"] for c in self.service._component_queries.list_categories(conn, hide_harness_parts=hide)} for hide in (False, True)]
        self.assertEqual([self.tag in names for names in counted], [True, False])


if __name__ == "__main__":
    unittest.main()
