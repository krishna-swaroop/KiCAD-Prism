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
from app.services.catalog.locking import PostgresCatalogLocks

POSTGRES_URL = os.environ.get("TEST_POSTGRES_URL", "").strip()
AUTHOR = "author@example.com"


class TypeAndSizeTest(unittest.TestCase):
    def test_the_type_is_a_role_there_is(self) -> None:
        self.assertEqual([harness_type({"harness_role": role}) for role in (" contact ", "ready-made-cable", "other", "gasket", "")],
                         ["contact", "ready-made-cable", "other", None, None])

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

    def test_migration_35_sql_is_literal_and_matches_query_expressions(self) -> None:
        import ast
        import inspect
        import textwrap
        from app.services import catalog_schema_migrations as mig

        tree = ast.parse(textwrap.dedent(inspect.getsource(mig._harness_and_device_search_indexes)))
        imports = [n for n in ast.walk(tree) if isinstance(n, (ast.Import, ast.ImportFrom))]
        self.assertEqual(imports, [])

        # Also check _SQL_WS covers every Unicode whitespace character Python's str.strip() trims.
        py_ws = "".join(chr(c) for c in range(0x110000) if chr(c).isspace())
        expected_sql_ws = "E'" + "".join(f"\\u{ord(c):04x}" for c in py_ws) + "'"
        self.assertEqual(harness_catalog._SQL_WS, expected_sql_ws)

        statements: list[str] = []

        class _FakeResult:
            def fetchone(self) -> dict[str, str]:
                return {"relation": "present"}

        class _FakeConn:
            def execute(self, sql: str, params: tuple = ()) -> _FakeResult:
                statements.append(sql)
                return _FakeResult()

        mig._harness_and_device_search_indexes(_FakeConn())
        joined = "\n".join(statements)
        self.assertIn("CREATE OR REPLACE FUNCTION prism_extra_field", joined)
        self.assertIn(harness_catalog.role_expr("extra_fields"), joined)
        self.assertIn(harness_catalog.has_role("extra_fields"), joined)
        self.assertIn(harness_catalog.family_index_expr("extra_fields"), joined)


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

    def test_whoever_changed_it_since_its_last_release_cannot_approve_it(self) -> None:
        part = self._part("PIN", role="contact")

        def edit(actor: str) -> dict:
            head = self.service.get_component(part)
            return self.service.update_component_metadata(part, {"description": f"by {actor}"}, actor=actor, expected_revision_id=head["revision_id"])

        def review() -> None:
            for stage in ("in_progress", "qa_review"):
                self.service.set_release_status(part, stage, actor=AUTHOR)

        self.assertEqual(edit("bob@example.com")["changed_by"], sorted([AUTHOR, "bob@example.com"]))
        review()
        # The first of them, whose change is not the latest.
        with self.assertRaisesRegex(ValueError, "Two-person approval"):
            self.service.set_release_status(part, "done", actor=AUTHOR.upper())
        self.service.set_release_status(part, "done", actor="carol@example.com")
        self.service.set_release_status(part, "released", actor=AUTHOR)
        # Withdrawn and opened again it is the same revision, which its author still cannot approve.
        for stage in ("archived", "open"):
            self.service.set_release_status(part, stage, actor="carol@example.com")
        review()
        with self.assertRaisesRegex(ValueError, "Two-person approval"):
            self.service.set_release_status(part, "done", actor="bob@example.com")
        self.service.set_release_status(part, "done", actor="carol@example.com")
        self.service.set_release_status(part, "released", actor=AUTHOR)
        # Who made what is released already, or only opened it again, has not changed it since.
        reopened = self.service.set_release_status(part, "open", actor="dan@example.com")
        self.assertEqual(reopened["changed_by"], ["bob@example.com"])
        self.assertEqual(edit("carol@example.com")["changed_by"], ["carol@example.com"])
        review()
        with self.assertRaisesRegex(ValueError, "Two-person approval"):
            self.service.set_release_status(part, "done", actor="carol@example.com")
        self.assertEqual(self.service.set_release_status(part, "done", actor=AUTHOR)["workflow_stage"], "done")

    def test_a_copy_of_a_copy_is_still_its_author_s(self) -> None:
        part = self._part("PIN", role="contact")
        for opener in ("carol@example.com", "dan@example.com"):
            self._release(part)
            self.service.set_release_status(part, "open", actor=opener)
        for stage in ("in_progress", "qa_review"):
            self.service.set_release_status(part, stage, actor=AUTHOR)
        self.assertEqual(self.service.get_component(part)["changed_by"], [AUTHOR])
        with self.assertRaisesRegex(ValueError, "Two-person approval"):
            self.service.set_release_status(part, "done", actor=AUTHOR)
        self.assertEqual(self.service.set_release_status(part, "done", actor="dan@example.com")["workflow_stage"], "done")

    def test_creating_from_a_part_waits_for_its_number_before_it_holds_the_part(self) -> None:
        """Renaming the part to that number holds the number first, so the other way round they wait for each other."""
        import threading
        import time

        source = self._part("PIN", role="contact")
        released = self._release(source)
        number, done = f"{self.tag}-NEW", []
        create = threading.Thread(target=lambda: done.append(self.service.create_manual_component(
            value="NEW", description="new", manufacturer="Acme", manufacturer_part_number=number, extra_fields={"harness_role": "contact"},
            source={"component_id": source, "expected_revision_id": released["revision_id"]}, actor=AUTHOR)))
        with self.service.connection() as conn:
            PostgresCatalogLocks().lock_component_identity(conn, "acme", number)
            create.start()
            for _ in range(100):
                waiting = conn.execute("SELECT 1 FROM pg_locks WHERE locktype = 'advisory' AND NOT granted AND database = "
                                       "(SELECT oid FROM pg_database WHERE datname = current_database())").fetchone()
                if waiting:
                    break
                time.sleep(0.05)
            self.assertTrue(waiting)
            conn.execute("SELECT id FROM components WHERE id = %s FOR UPDATE NOWAIT", (source,))
            conn.rollback()
        create.join(20)
        self.made.append(str(done[0]["id"]))
        self.assertEqual(done[0]["mpn"], number)

    def test_parts_are_found_by_type_size_and_family(self) -> None:
        family = f"Fam-{self.tag}"
        self._part("PIN", role="contact", contact_family=family, gauge_min_awg="32", gauge_max_awg="28")
        self._part("PIN-BIG", role="contact", contact_family=family, area_min_mm2="0.5", area_max_mm2="1.5")
        self._part("HSG", role="housing", contact_family=family.upper(), cavities="4")
        pigtail = self._part("TAIL")
        self._part("RESISTOR")
        self.assertEqual(self._names(), {"PIN", "PIN-BIG", "HSG"})
        before = self.service.get_component(pigtail)
        self.relations.write_pinout(pigtail, {"lengthMm": 300, "wires": [{"pin": "1", "awg": 28}, {"pin": "2", "awg": 28}]}, actor=AUTHOR,
                                    change_summary="Pinout", expected_revision_id=before["revision_id"], expected_manifest_hash=before["manifest_hash"])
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

    def test_a_released_pinout_changes_only_with_a_review(self) -> None:
        part = self._part("TAIL", role="pre-wired-connector")
        write = lambda pinout: self.relations.write_pinout(  # noqa: E731
            part, pinout, actor=AUTHOR, change_summary="Pinout", expected_revision_id=(head := self.service.get_component(part))["revision_id"],
            expected_manifest_hash=head["manifest_hash"])
        write({"wires": [{"pin": "1", "color": "red"}]})
        released = self._release(part)
        write({"wires": [{"pin": "1", "color": "blue"}]})
        draft = self.service.get_component(part)
        self.assertEqual((draft["workflow_stage"], draft["revision"]), ("open", released["revision"] + 1))
        self.assertEqual(self.service.get_component(part, released_only=True)["interface"]["pinout"]["wires"][0]["color"], "red")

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

    def test_search_and_read_skip_unrelated_pinouts_and_match_punctuated_families(self) -> None:
        from unittest.mock import patch

        family = f"Molex Micro-Fit 3.0 {self.tag}"
        contact = self._part("CT", role="contact", contact_family=family)
        housing = self._part("HS", role="housing", contact_family=family)
        pigtail = self._part("PW", role="pre-wired-connector", contact_family=f"Other {self.tag}")
        head = self.service.get_component(pigtail)
        self.relations.write_pinout(
            pigtail, {"lengthMm": 200, "wires": [{"pin": str(i), "awg": 24} for i in range(1, 21)]},
            actor=AUTHOR, change_summary="Pinout", expected_revision_id=head["revision_id"],
            expected_manifest_hash=head["manifest_hash"],
        )
        with patch.object(harness_catalog, "pinout_of", wraps=harness_catalog.pinout_of) as pinout_spy:
            found = self.relations.search_harness_parts(query=self.tag, kind="contact", family=family)
            self.assertEqual([i["componentId"] for i in found["items"]], [contact])
            # Only the 1 returned contact row reached _row_to_item; the pre-wired connector was never loaded.
            self.assertEqual(pinout_spy.call_count, 1)
            pinout_spy.reset_mock()
            detail = self.relations.harness_part(housing)
            self.assertEqual([i["componentId"] for i in detail["goesWith"]], [contact])
            # Only the housing and its matching contact were loaded (not the unrelated pre-wired connector).
            self.assertEqual(pinout_spy.call_count, 2)
        # Literal substring matching: '%' and '_' in query do not act as SQL wildcards.
        self.assertEqual(self.relations.search_harness_parts(query=f"{self.tag}%")["items"], [])
        self.assertEqual(self.relations.search_harness_parts(query=f"{self.tag}_")["items"], [])

    def test_contact_family_trims_unicode_whitespace_like_python_strip(self) -> None:
        base = f"MF {self.tag}"
        housing = self._part("WSH", role="housing", contact_family=base)
        contacts = [
            self._part("WS1", role="contact", contact_family=f"{base}\u00a0"),
            self._part("WS2", role="contact", contact_family=f"\t{base}\n"),
            self._part("WS3", role="contact", contact_family=f"{base}\u2003"),
        ]
        goes = {i["componentId"] for i in self.relations.harness_part(housing)["goesWith"]}
        self.assertEqual(goes, set(contacts))
        page = self.relations.search_harness_parts(query=self.tag, family=base)
        self.assertEqual({i["componentId"] for i in page["items"]}, {housing, *contacts})
        self.assertEqual(sum(f.casefold() == base.casefold() for f in page["families"]), 1)

    def test_text_search_uses_full_unicode_casefold(self) -> None:
        c_mu = self.service.create_manual_component(
            value="MU", description=f"5 \u00b5m plating {self.tag}", datasheet="", manufacturer="Acme",
            manufacturer_part_number=f"{self.tag}-MU", extra_fields={"harness_role": "contact"}, actor=AUTHOR,
        )
        c_ss = self.service.create_manual_component(
            value="SS", description=f"Gro\u00dfe Buchse {self.tag}", datasheet="", manufacturer="Acme",
            manufacturer_part_number=f"{self.tag}-SS", extra_fields={"harness_role": "housing"}, actor=AUTHOR,
        )
        self.made.extend([str(c_mu["id"]), str(c_ss["id"])])
        self.assertIn(str(c_mu["id"]), {i["componentId"] for i in self.relations.search_harness_parts(query="\u03bcm")["items"]})
        self.assertIn(str(c_ss["id"]), {i["componentId"] for i in self.relations.search_harness_parts(query="grosse")["items"]})

    def test_malformed_extra_fields_do_not_break_queries_and_long_family_saves(self) -> None:
        # A long incompressible contact family (> 2,704 bytes) saves and searches cleanly.
        import hashlib
        long_family = f"{self.tag}-" + "".join(hashlib.sha256(str(i).encode()).hexdigest() for i in range(70))
        self.assertGreater(len(long_family), 2_200)
        created_revs: list[str] = []
        try:
            long_housing = self._part("LFH", role="housing", contact_family=long_family)
            long_contact = self._part("LFC", role="contact", contact_family=long_family)
            created_revs.extend([
                self.service.get_component(long_housing)["revision_id"],
                self.service.get_component(long_contact)["revision_id"],
            ])
            self.assertEqual(
                {i["componentId"] for i in self.relations.search_harness_parts(family=long_family)["items"]},
                {long_housing, long_contact},
            )
            self.assertEqual([i["componentId"] for i in self.relations.harness_part(long_housing)["goesWith"]], [long_contact])

            # Corrupt extra_fields rows (truncated JSON, \u0000, lone surrogate, NaN) never break queries or index reads.
            bad_payloads = (
                '{"harness_role": "contact"',
                '{"harness_role": "contact", "x": "\\u0000"}',
                '{"harness_role": "contact", "x": "\\ud800"}',
                '{"harness_role": "contact", "x": NaN}',
            )
            for idx, raw in enumerate(bad_payloads):
                cid = self._part(f"BAD{idx}")
                rev_id = self.service.get_component(cid)["revision_id"]
                created_revs.append(rev_id)
                with self.service.connection() as conn:
                    conn.execute("SET LOCAL prism.catalog_migration = 'on'")
                    conn.execute("UPDATE component_revisions SET extra_fields = %s WHERE id = %s", (raw, rev_id))
                    conn.commit()
            # Every query using has_role / family_expr must still succeed cleanly.
            self.relations.search_harness_parts(query=self.tag)
            self.service.list_components(query=self.tag, hide_harness_parts=True)
            self.service.release_queue_summary()
        finally:
            # Keep the shared test DB clean so legacy baseline-upgrade tests can re-run step 0.
            if created_revs:
                with self.service.connection() as conn:
                    conn.execute("SET LOCAL prism.catalog_migration = 'on'")
                    conn.execute(
                        "UPDATE component_revisions SET extra_fields = '{}', search_document = '' WHERE id = ANY(%s)",
                        (created_revs,),
                    )
                    conn.commit()


if __name__ == "__main__":
    unittest.main()
