"""Design blocks in Library Manager (issue #1374): KiCad files, lifecycle, evidence, catalog links."""

from __future__ import annotations

import json
from pathlib import Path
from types import SimpleNamespace
import tempfile
import unittest
from unittest.mock import patch
import uuid

from app.core import errors
from app.services import project_catalog_usage_service as usage_service
from app.services.catalog.project_placements import CatalogProjectPlacements
from app.services.component_catalog_service_postgres import ComponentCatalogPostgresService
from app.services.design_blocks import kicad_format
from app.services.design_blocks.kicad_format import DesignBlockFormatError
from app.services.design_blocks.nicknames import library_item_for
from app.services.design_blocks.project_usage import record_block_groups
from support.design_block_fixtures import BOARD, SCHEMATIC, archive, schematic
from support.postgres import CATALOG_URL, requires_scratch_postgres

def _corrupt(payload: bytes) -> bytes:
    """``payload`` with one byte of its stored member changed: the archive opens, the member fails its CRC."""
    at = payload.index(SCHEMATIC) + 1
    return payload[:at] + bytes([payload[at] ^ 0xFF]) + payload[at + 1:]


class KicadFormatTests(unittest.TestCase):
    def test_reads_a_library_archive_with_board_and_schematic_only_blocks(self) -> None:
        library, blocks = kicad_format.read_archive(
            archive(
                {
                    "power.kicad_blocks/buck.kicad_block/buck.kicad_sch": SCHEMATIC,
                    "power.kicad_blocks/buck.kicad_block/buck.kicad_pcb": BOARD,
                    "power.kicad_blocks/buck.kicad_block/buck.json": b'{"description": "Buck", "keywords": "dc",'
                    b' "fields": {"Vout": "3V3"}}',
                    "power.kicad_blocks/ldo.kicad_block/ldo.kicad_sch": SCHEMATIC,
                    "power.kicad_blocks/README.md": b"ignored",
                }
            )
        )
        self.assertEqual(library, "power")
        self.assertEqual([block.name for block in blocks], ["buck", "ldo"])
        buck, ldo = blocks
        self.assertEqual((buck.schematic, buck.board), (SCHEMATIC, BOARD))
        self.assertEqual((buck.description, buck.keywords, buck.fields), ("Buck", "dc", {"Vout": "3V3"}))
        self.assertIsNone(ldo.board)
        self.assertEqual((ldo.description, ldo.fields), ("", {}))

    def test_reads_a_bare_block_without_a_library(self) -> None:
        library, blocks = kicad_format.read_archive(archive({"led.kicad_block/led.kicad_sch": SCHEMATIC}))
        self.assertEqual((library, [block.name for block in blocks]), ("", ["led"]))

    def test_refuses_archives_kicad_could_not_load(self) -> None:
        cases = {
            "not a zip": b"plain text",
            "no block": archive({"x/readme.txt": b""}),
            "no schematic": archive({"a.kicad_block/a.kicad_pcb": BOARD}),
            "schematic misnamed": archive({"a.kicad_block/b.kicad_sch": SCHEMATIC}),
            "not a schematic": archive({"a.kicad_block/a.kicad_sch": b"(kicad_pcb)"}),
            "not a board": archive({"a.kicad_block/a.kicad_sch": SCHEMATIC, "a.kicad_block/a.kicad_pcb": b"{}"}),
            "bad metadata": archive({"a.kicad_block/a.kicad_sch": SCHEMATIC, "a.kicad_block/a.json": b"[1]"}),
            "two libraries": archive(
                {"x.kicad_blocks/a.kicad_block/a.kicad_sch": SCHEMATIC, "y.kicad_blocks/b.kicad_block/b.kicad_sch": SCHEMATIC}
            ),
            "illegal name": archive({"a:b.kicad_block/a:b.kicad_sch": SCHEMATIC}),
            "truncated schematic": archive({"a.kicad_block/a.kicad_sch": SCHEMATIC[:-3]}),
            "two files in one": archive({"a.kicad_block/a.kicad_sch": SCHEMATIC, "w/a.kicad_block/a.kicad_sch": SCHEMATIC}),
            "names differ in case": archive({"a.kicad_block/a.kicad_sch": SCHEMATIC, "A.kicad_block/A.kicad_sch": SCHEMATIC}),
            "corrupt member": _corrupt(archive({"a.kicad_block/a.kicad_sch": SCHEMATIC})),
        }
        for label, payload in cases.items():
            with self.subTest(label), self.assertRaises(DesignBlockFormatError):
                kicad_format.read_archive(payload)

    def test_library_names_become_kicad_nicknames_and_directories(self) -> None:
        self.assertEqual(kicad_format.check_library_name("power_2-x"), "power_2-x")
        for bad in ("", "_x", "with space", "a/b", "x" * 65):
            with self.subTest(bad), self.assertRaises(DesignBlockFormatError):
                kicad_format.check_library_name(bad)

    def test_metadata_round_trips_through_the_file_kicad_reads(self) -> None:
        raw = kicad_format.metadata_json("Buck 3V3", "dc power", {"Vout": "3V3"})
        self.assertEqual(kicad_format.parse_metadata(raw), ("Buck 3V3", "dc power", {"Vout": "3V3"}))

    def test_only_agent_nicknames_map_back_to_a_block(self) -> None:
        self.assertEqual(library_item_for("Prism_power:buck 3V3"), ("power", "buck 3V3"))
        for lib_id in ("power:buck", "Prism_power", "Prism_power:", "Device:R"):
            with self.subTest(lib_id):
                self.assertIsNone(library_item_for(lib_id))


@requires_scratch_postgres("design block integration tests")
class DesignBlockServiceTests(unittest.TestCase):
    def setUp(self) -> None:
        self.tempdir = tempfile.TemporaryDirectory()
        self.addCleanup(self.tempdir.cleanup)
        self.catalog = ComponentCatalogPostgresService(
            store_root=Path(self.tempdir.name) / "components", database_url=CATALOG_URL
        )
        self.catalog.initialize()
        self.addCleanup(self.catalog.close)
        self.blocks = self.catalog.design_blocks
        # Blocks are never deleted, so every test works in a library of its own.
        self.library = "t" + uuid.uuid4().hex[:12]

    def _import(self, name: str = "buck", *, schematic_bytes: bytes = SCHEMATIC, board: bytes | None = BOARD) -> dict:
        files = {f"{name}.kicad_block/{name}.kicad_sch": schematic_bytes}
        if board is not None:
            files[f"{name}.kicad_block/{name}.kicad_pcb"] = board
        files[f"{name}.kicad_block/{name}.json"] = kicad_format.metadata_json("A block", "kw", {"Owner": "hw"})
        (block,) = self.blocks.import_archive(archive(files), library=self.library, actor="author@example.com")
        return block

    def _move(self, block: dict, stage: str, actor: str, **kwargs: str) -> dict:
        return self.blocks.set_release_status(str(block["id"]), stage, actor=actor, actor_role="admin", **kwargs)

    def _release(self, block: dict) -> dict:
        for stage in ("in_progress", "qa_review"):
            block = self._move(block, stage, "author@example.com")
        block = self._move(block, "done", "qa@example.com")
        return self._move(block, "released", "qa@example.com")

    def test_import_keeps_kicad_files_byte_for_byte(self) -> None:
        block = self._import()
        revision = block["current_revision"]
        self.assertEqual((block["library"], block["name"]), (self.library, "buck"))
        self.assertEqual(block["kicad_lib_id"], f"Prism_{self.library}:buck")
        self.assertEqual((revision["version"], revision["workflow_stage"], revision["has_board"]), (1, "open", True))
        self.assertEqual((revision["description"], revision["fields"]), ("A block", {"Owner": "hw"}))
        files = {kind: self.blocks.revision_file(block["id"], revision["id"], kind) for kind in ("schematic", "board")}
        self.assertEqual(files["schematic"], (SCHEMATIC, "buck.kicad_sch"))
        self.assertEqual(files["board"], (BOARD, "buck.kicad_pcb"))
        metadata, filename = self.blocks.revision_file(block["id"], revision["id"], "metadata")
        self.assertEqual((json.loads(metadata)["keywords"], filename), ("kw", "buck.json"))

    def test_a_schematic_only_block_has_no_board_file(self) -> None:
        block = self._import(board=None)
        self.assertFalse(block["current_revision"]["has_board"])
        with self.assertRaises(errors.NotFound):
            self.blocks.revision_file(block["id"], block["current_revision"]["id"], "board")

    def test_importing_an_existing_block_again_is_refused(self) -> None:
        self._import()
        with self.assertRaises(errors.Conflict):
            self._import()

    def test_an_edit_against_an_older_revision_is_refused(self) -> None:
        block = self._import()
        old_revision = block["current_revision"]["id"]
        self.blocks.update_metadata(block["id"], description="v2", expected_revision_id=old_revision)
        with self.assertRaises(errors.StaleVersion):
            self.blocks.update_metadata(block["id"], description="v3", expected_revision_id=old_revision)

    def test_review_and_release_record_evidence_for_the_exact_revision(self) -> None:
        block = self._import()
        for stage in ("in_progress", "qa_review"):
            block = self._move(block, stage, "author@example.com")
        with self.assertRaisesRegex(errors.BadRequest, "Two-person approval"):
            self._move(block, "done", "author@example.com")
        with self.assertRaisesRegex(errors.BadRequest, "review note"):
            self._move(block, "in_progress", "qa@example.com")
        with self.assertRaisesRegex(errors.BadRequest, "Cannot transition"):
            self._move(block, "released", "qa@example.com")
        block = self._move(block, "done", "qa@example.com")
        block = self._move(block, "released", "qa@example.com")

        revision = block["current_revision"]
        self.assertEqual((revision["workflow_stage"], block["released_revision_id"]), ("released", revision["id"]))
        evidence = self.blocks.review_evidence(block["id"])
        self.assertEqual([row["decision"] for row in evidence["decisions"]], ["approved", "released"])
        (record,) = evidence["releases"]
        self.assertEqual((record["release_label"], record["manifest_hash"]), ("r1", revision["manifest_hash"]))
        self.assertEqual(record["approval_decision_id"], evidence["decisions"][0]["id"])

    def test_an_edit_after_approval_needs_a_new_approval(self) -> None:
        block = self._import()
        for stage in ("in_progress", "qa_review"):
            block = self._move(block, stage, "author@example.com")
        block = self._move(block, "done", "qa@example.com")
        block = self.blocks.update_metadata(block["id"], keywords="changed", actor="author@example.com")
        self.assertEqual(block["current_revision"]["workflow_stage"], "in_progress")
        block = self._move(block, "qa_review", "author@example.com")
        block = self._move(block, "done", "qa@example.com")
        block = self._move(block, "released", "qa@example.com")
        self.assertEqual(block["current_revision"]["version"], 2)

    def test_reopening_a_release_drafts_a_new_revision_and_archiving_withdraws_the_release(self) -> None:
        block = self._release(self._import())
        released = block["released_revision_id"]
        block = self._move(block, "open", "author@example.com")
        self.assertEqual((block["current_revision"]["version"], block["current_revision"]["workflow_stage"]), (2, "open"))
        self.assertEqual(block["released_revision_id"], released)
        self.assertIn(self.library, [library["library"] for library in self.blocks.released_libraries()])

        block = self._move(block, "archived", "author@example.com")
        self.assertEqual(block["released_revision_id"], "")
        stages = {revision["version"]: revision["workflow_stage"] for revision in self.blocks.list_revisions(block["id"])}
        self.assertEqual(stages, {1: "archived", 2: "archived"})
        self.assertNotIn(self.library, [library["library"] for library in self.blocks.released_libraries()])

    def test_released_libraries_name_the_files_the_agent_installs(self) -> None:
        block = self._release(self._import())
        (library,) = [entry for entry in self.blocks.released_libraries() if entry["library"] == self.library]
        self.assertEqual(library["kicad_nickname"], f"Prism_{self.library}")
        (entry,) = library["blocks"]
        revision = block["current_revision"]
        self.assertEqual((entry["block_id"], entry["name"], entry["revision_id"]), (block["id"], "buck", revision["id"]))
        self.assertEqual(entry["files"]["schematic"], revision["schematic_sha256"])
        self.assertEqual(entry["files"]["board"], revision["board_sha256"])

    def test_audit_events_form_a_hash_chain(self) -> None:
        block = self._release(self._import())
        events = self.blocks.audit(block["id"])
        self.assertEqual([event["sequence"] for event in events], list(range(1, len(events) + 1)))
        self.assertEqual(events[0]["event_type"], "block.imported")
        for previous, event in zip(events, events[1:]):
            self.assertEqual(event["previous_hash"], previous["event_hash"])

    def test_sealed_revisions_and_evidence_can_not_be_changed(self) -> None:
        block = self._release(self._import())
        revision_id = block["current_revision"]["id"]
        statements = (
            ("UPDATE design_block_revisions SET description = 'forged' WHERE id = %s", revision_id),
            ("DELETE FROM design_block_audit_events WHERE block_id = %s", block["id"]),
            ("UPDATE design_block_release_records SET released_by = 'x' WHERE block_id = %s", block["id"]),
            ("DELETE FROM design_blocks WHERE id = %s", block["id"]),
            ("UPDATE design_blocks SET name = 'renamed' WHERE id = %s", block["id"]),
            (
                "INSERT INTO design_block_parts (revision_id, reference, symbol_uuid) VALUES (%s, 'R9', 'forged')",
                revision_id,
            ),
        )
        for statement, value in statements:
            with self.subTest(statement), self.assertRaisesRegex(Exception, "immutable"):
                with self.catalog._connect() as conn:
                    conn.execute(statement, (value,))

    def test_review_shows_how_each_part_links_to_the_catalog(self) -> None:
        component = self.catalog.create_manual_component(
            value="10k", description="Block part", datasheet="https://example.com/r.pdf",
            manufacturer="Prism Blocks", manufacturer_part_number=f"BLK-{uuid.uuid4().hex[:8]}",
            actor="author@example.com",
        )
        self.addCleanup(self.catalog.deactivate_component, str(component["id"]), actor="test", reason="cleanup")
        stamp = {"Prism_Component": str(component["id"]), "Prism_Revision": str(component["current_revision_id"])}
        block = self._import(
            schematic_bytes=schematic(("Device:R", "R1", stamp), ("Device:LED", "D1", {}), ("power:GND", "#PWR01", {}))
        )
        parts = {part["reference"]: part for part in block["current_revision"]["parts"]}
        self.assertEqual(set(parts), {"R1", "D1"})
        self.assertEqual((parts["R1"]["component_id"], parts["R1"]["basis"]), (str(component["id"]), "stamp"))
        self.assertEqual(parts["R1"]["status"], "unreleased")
        self.assertEqual((parts["D1"]["component_id"], parts["D1"]["status"]), ("", "not_in_catalog"))
        self.assertEqual(
            [row["id"] for row in self.blocks.blocks_using_component(str(component["id"]))], [block["id"]]
        )

    def test_symbols_that_share_a_reference_stay_apart(self) -> None:
        block = self._import(schematic_bytes=schematic(("Device:R", "R?", {}), ("Device:R", "R?", {})))
        parts = block["current_revision"]["parts"]
        self.assertEqual([part["reference"] for part in parts], ["R?", "R?"])
        self.assertEqual(len({part["symbol_uuid"] for part in parts}), 2)

    def test_a_block_name_that_differs_only_in_case_is_refused(self) -> None:
        self._import("buck")
        with self.assertRaises(errors.Conflict):
            self._import("Buck")

    def test_the_role_is_checked_against_the_stage_under_the_lock(self) -> None:
        block = self._move(self._import(), "in_progress", "author@example.com")
        with self.assertRaises(errors.Forbidden):
            self.blocks.set_release_status(block["id"], "archived", actor="qa@example.com", actor_role="qa")

    def test_project_groups_map_to_blocks_through_the_agent_nickname(self) -> None:
        block = self._import()
        project = "proj-" + uuid.uuid4().hex[:8]
        groups = [
            {"document": "schematic", "documentPath": "a.kicad_sch", "uuid": "g-sch", "libId": f"Prism_{self.library}:buck"},
            # A sheet file copied with its group: the same UUID in two files is two placements.
            {"document": "schematic", "documentPath": "b.kicad_sch", "uuid": "g-sch", "libId": f"Prism_{self.library}:buck"},
            {"document": "board", "documentPath": "a.kicad_pcb", "uuid": "g-pcb", "libId": f"Prism_{self.library}:buck"},
            {"document": "schematic", "documentPath": "a.kicad_sch", "uuid": "g-other", "libId": "Vendor:buck"},
        ]
        with self.catalog.connection() as conn:
            CatalogProjectPlacements.record_scan(conn, project, "c1", [], {})
            self.assertEqual(record_block_groups(conn, project, "c1", groups), 3)
            conn.commit()
        (use,) = self.blocks.project_usage(block["id"])
        self.assertEqual((use["project_id"], use["commit"], use["documents"], use["groups"]),
                         (project, "c1", ["board", "schematic"], 3))

        # A newer commit without the block replaces it in the answer.
        with self.catalog.connection() as conn:
            CatalogProjectPlacements.record_scan(conn, project, "c2", [], {})
            record_block_groups(conn, project, "c2", [])
            conn.commit()
        self.assertEqual(self.blocks.project_usage(block["id"]), [])

    def test_the_project_scan_records_the_bundle_groups_with_the_symbols(self) -> None:
        block = self._import()
        project = "proj-" + uuid.uuid4().hex[:8]
        groups = {"groups": [{"document": "board", "documentPath": "a.kicad_pcb", "uuid": "g1",
                              "libId": f"Prism_{self.library}:buck"}]}
        with (
            patch.object(usage_service, "_catalog", return_value=self.catalog),
            patch.object(usage_service.project_revision, "locate_id", return_value=SimpleNamespace(relative_path="")),
            patch.object(usage_service.project_revision, "resolve_commit", return_value="c9"),
            patch.object(usage_service, "read_commit_members", return_value=({"symbols": []}, groups)) as read,
        ):
            result = usage_service.scan(project)
        read.assert_called_once_with(project, "c9")
        self.assertEqual((result["commit"], result["design_blocks"]), ("c9", 1))
        self.assertEqual([use["project_id"] for use in self.blocks.project_usage(block["id"])], [project])


class ScanMembersTests(unittest.TestCase):
    """Which bundle members the usage scan reads, without a bundle store."""

    def test_groups_that_can_not_be_built_do_not_stop_the_part_usage(self) -> None:
        from app.services.design_bundle.errors import DesignDataFailed

        occurrences = SimpleNamespace(ready=lambda _member: True, json=lambda _member: {"symbols": []})

        def bundle_read(_consumer, _project, _commit, members):
            if members == [usage_service.DESIGN_BLOCK_GROUPS_MEMBER]:
                raise DesignDataFailed(members, "parser failed")
            return occurrences

        with patch("app.services.design_bundle.consumer.bundle_read", side_effect=bundle_read):
            self.assertEqual(usage_service.read_commit_members("p", "c"), ({"symbols": []}, {}))

    def test_a_failed_occurrences_member_fails_the_scan(self) -> None:
        from app.services.design_bundle.errors import DesignDataFailed

        with (
            patch("app.services.design_bundle.consumer.bundle_read", side_effect=DesignDataFailed(["x"], "failed")),
            self.assertRaises(DesignDataFailed),
        ):
            usage_service.read_commit_members("p", "c")


if __name__ == "__main__":
    unittest.main()
