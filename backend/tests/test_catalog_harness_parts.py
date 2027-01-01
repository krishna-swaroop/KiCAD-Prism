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
        head = self._head()
        self.service.part_relations.write_pinout(self.part, pinout, actor="author@example.com", change_summary="Change pinout",
                                                 expected_revision_id=head["revision_id"], expected_manifest_hash=head["manifest_hash"])
        return self._head()

    def _move(self, *stages: str) -> dict:
        for stage in stages:
            self.service.set_release_status(self.part, stage, actor="reviewer@example.com", review_note="note")
        return self._head()

    def test_a_pinout_is_in_the_revision_and_reaches_the_engine(self) -> None:
        relations = self.service.part_relations
        self.assertEqual(relations.pinout(self.part), {"lengthMm": None, "wires": []})
        wanted = {"lengthMm": 300, "wires": [{"pin": "1", "color": "red", "awg": 28}, {"pin": "2", "mm2": 0.5}]}
        head = self._write(wanted)
        self.assertEqual((head["harness_type"], head["interface"], relations.pinout(self.part)), ("pre-wired-connector", {"pinout": wanted}, wanted))
        part = engine.catalog_facts(relations.system_parts([self.mpn], [], harness_mpns=[]))["parts"][self.mpn.lower()]
        self.assertEqual((part["pinout"], part["harness"]["role"]), (wanted, "pre-wired-connector"))
        last = self._write({"wires": []})
        self.assertEqual((last["interface"], last["harness_type"]), ({}, "pre-wired-connector"))
        self.assertNotIn("pinout", relations.system_parts([self.mpn], [], harness_mpns=[])["parts"][self.mpn.lower()])

    def test_a_draft_keeps_its_revision_while_its_pinout_changes(self) -> None:
        first = self._head()
        seen = [self._write({"wires": [{"pin": str(n)}]}) for n in (1, 2)]
        self._move("in_progress")
        seen.append(self._write({"wires": [{"pin": "1", "to": "2"}]}))
        self.assertEqual({h["revision_id"] for h in seen}, {first["revision_id"]})
        self.assertEqual(len({first["manifest_hash"], *(h["manifest_hash"] for h in seen)}), 4)
        self.assertEqual((seen[-1]["harness_type"], seen[-1]["workflow_stage"]), ("ready-made-cable", "in_progress"))
        self.assertEqual(len(self.service.list_component_revisions(self.part)), 1)
        # Its id says nothing then, so the hash says whether it is the one that was read.
        with self.assertRaisesRegex(Exception, "conflict"):
            self.service.part_relations.write_pinout(self.part, None, actor="other@example.com", change_summary="x",
                                                     expected_revision_id=first["revision_id"], expected_manifest_hash=first["manifest_hash"])
        amended = [e for e in self.service.list_component_audit_events(self.part) if e["event_type"] == "revision.amended"]
        self.assertEqual(len(amended), 3)
        self.assertTrue(self.service.verify_component_audit_chain(self.part)["valid"])
        # The same again is no change.
        self.assertEqual(self._write({"wires": [{"pin": "1", "to": "2"}]})["manifest_hash"], seen[-1]["manifest_hash"])

    def test_someone_else_s_change_is_a_revision_of_their_own(self) -> None:
        """Whoever wrote a revision may not approve it, so a draft is changed in place by its author alone."""
        self._write({"wires": [{"pin": "1"}]})
        first, heads = self._head(), []
        for pin in ("2", "3"):
            head = self._head()
            self.service.part_relations.write_pinout(self.part, {"wires": [{"pin": pin}]}, actor="Bob@example.com", change_summary="x",
                                                     expected_revision_id=head["revision_id"], expected_manifest_hash=head["manifest_hash"])
            heads.append(self._head())
        self.assertEqual([h["revision"] for h in heads], [first["revision"] + 1] * 2)
        for stage in ("in_progress", "qa_review"):
            self.service.set_release_status(self.part, stage, actor="bob@example.com")
        with self.assertRaisesRegex(ValueError, "Two-person approval"):
            self.service.set_release_status(self.part, "done", actor="bob@example.com")

    def test_what_was_reviewed_or_released_keeps_its_pinout(self) -> None:
        one, two, three = ({"lengthMm": 300, "wires": [{"pin": "1", "color": c, "awg": 28}]} for c in ("red", "blue", "green"))
        self._write(one)
        reviewed = self._move("in_progress", "qa_review")
        # In review, and sent back with a note: each gets one new revision, which then takes further changes.
        draft = self._write(two)
        self.assertEqual(draft["revision"], reviewed["revision"] + 1)
        returned = self._move("in_progress")
        after = self._write(three)
        self.assertEqual(after["revision"], returned["revision"] + 1)
        self.assertEqual(self._write(one)["revision_id"], after["revision_id"])
        self.assertEqual(self.service.get_component_revision(self.part, returned["revision_id"])["interface"], {"pinout": two})
        self._write({"wires": [{"pin": "1", "to": "2", "color": "red", "stripe": "white", "awg": 28}]})
        changes = self.service.compare_component_revisions(self.part, returned["revision_id"], after["revision_id"])["metadataChanges"]
        said = {c["field"]: (c["before"], c["after"]) for c in changes if c["field"].startswith("pinout")}
        self.assertEqual(said, {"pinout": ("300 mm", ""), "pinout:1": ("blue, 28 AWG", ""), "pinout:1 – 2": ("", "red/white, 28 AWG")})

    def test_every_writer_locks_the_identity_before_the_component(self) -> None:
        """Two that do it the other way round wait for each other."""
        from unittest.mock import patch

        from app.services.catalog.locking import PostgresCatalogLocks

        self._write({"wires": [{"pin": "1"}]})
        head = self._move("in_progress", "qa_review")
        order: list[str] = []
        identity, component = PostgresCatalogLocks.lock_component_identity, PostgresCatalogLocks.lock_component_for_mutation
        batch = self.service.stage_metadata_batch(
            [{"component_id": self.part, "expected_revision_id": head["revision_id"], "patch": {"description": "bulk"}}],
            source="grid", actor="author@example.com", change_summary="Bulk")
        with patch.object(PostgresCatalogLocks, "lock_component_identity", lambda *a: (order.append("identity"), identity(*a))), \
                patch.object(PostgresCatalogLocks, "lock_component_for_mutation", lambda *a: (order.append("component"), component(*a))):
            self.service.apply_metadata_batch(batch["id"], actor="author@example.com")
            self.assertEqual(self._head()["description"], "bulk")
            self.assertEqual(order[:2], ["identity", "component"])
            order.clear()
            self._write({"wires": [{"pin": "2"}]})
            self.assertEqual(order[:2], ["identity", "component"])

    def test_a_pinout_and_another_edit_at_once_end_in_a_conflict_and_no_deadlock(self) -> None:
        from concurrent.futures import ThreadPoolExecutor

        from app.services.catalog.conflicts import CatalogConflict

        def outcome(write) -> str:
            try:
                write()
            except CatalogConflict:
                return "conflict"
            return "saved"

        self._write({"wires": [{"pin": "1"}]})
        self._move("in_progress", "qa_review")  # where both make a revision
        with ThreadPoolExecutor(2) as pool:
            for n in range(12):
                head = self._head()
                pinout = lambda head=head, n=n: self.service.part_relations.write_pinout(  # noqa: E731
                    self.part, {"wires": [{"pin": str(n + 2)}]}, actor="a@example.com", change_summary="x",
                    expected_revision_id=head["revision_id"], expected_manifest_hash=head["manifest_hash"])
                fields = lambda head=head, n=n: self.service.update_component_metadata(  # noqa: E731
                    self.part, {"description": f"n{n}"}, actor="b@example.com", expected_revision_id=head["revision_id"])
                self.assertEqual(sorted(pool.map(outcome, (pinout, fields))), ["conflict", "saved"])

    def test_the_database_lets_nothing_else_of_a_draft_change(self) -> None:
        reviewed = None
        for columns, stage in (("mpn = 'X'", None), ("interface_json = '{}', value = 'X'", None), ("interface_json = '{\"pinout\":1}'", "qa_review")):
            if stage:
                reviewed = self._move("in_progress", stage)
            with self.subTest(columns=columns, stage=stage), self.service.connection() as conn, self.assertRaisesRegex(Exception, "immutable"):
                conn.execute("SET LOCAL prism.catalog_amend = 'on'")
                conn.execute(f"UPDATE component_revisions SET {columns} WHERE id = %s", (self._head()["revision_id"],))
        self.assertIsNotNone(reviewed)

    def test_other_edits_keep_the_pinout_and_its_role(self) -> None:
        pinout = {"wires": [{"pin": "1"}]}
        head = self._write(pinout)
        edit = lambda extra: self.service.update_component_metadata(  # noqa: E731
            self.part, {"description": str(extra), "extra_fields": extra}, actor="author@example.com", expected_revision_id=self._head()["revision_id"])
        kept = edit({"harness_strip_mm": "2"})
        self.assertEqual((kept["interface"], kept["harness_type"], kept["extra_fields"]["harness_strip_mm"]), (head["interface"], "pre-wired-connector", "2"))
        with self.assertRaisesRegex(ValueError, "Delete the pinout"):
            edit({"harness_role": "contact"})
        # Clearing the role changes nothing, and a bulk edit says so before it is applied.
        self.assertEqual(edit({"harness_strip_mm": "2", "harness_role": ""})["harness_type"], "pre-wired-connector")
        head = self._head()
        batch = self.service.stage_metadata_batch(
            [{"component_id": self.part, "expected_revision_id": head["revision_id"], "patch": {"harness_role": "contact"}}],
            source="grid", actor="author@example.com", change_summary="Roles")
        self.assertIn("Delete the pinout", batch["items"][0]["error_message"])
        # Made again after it was deleted, it is a new part.
        self.service.deactivate_component(self.part, actor="test@local", reason="again")
        again = self.service.create_manual_component(
            value="conn", description="connector", datasheet="https://example.com/c.pdf", manufacturer="Acme", manufacturer_part_number=self.mpn, actor="author@example.com")
        self.assertEqual((again["id"], again["interface"], again["harness_type"]), (self.part, {}, None))


if __name__ == "__main__":
    unittest.main()
