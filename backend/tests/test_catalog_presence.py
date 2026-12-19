"""Catalog presence of a project part and missing-asset import onto an existing component (issue #157)."""

from __future__ import annotations

import hashlib
import sys
import tempfile
import unittest
import uuid
from pathlib import Path
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.services import project_catalog_usage_service  # noqa: E402
from app.services.catalog.catalog_presence import component_summaries  # noqa: E402
from app.services.catalog.placement_payloads import remote_library_nickname  # noqa: E402
from app.services.catalog.placement_stamp import PlacedSymbol  # noqa: E402
from app.services.component_catalog_service_postgres import ComponentCatalogPostgresService  # noqa: E402
from support.postgres import CATALOG_URL, requires_scratch_postgres  # noqa: E402

ACTOR = "librarian@example.com"
MANUFACTURER = "Prism Presence"


@requires_scratch_postgres("catalog presence tests")
class CatalogPresenceTests(unittest.TestCase):
    def setUp(self) -> None:
        for target, value in (
            ("app.core.config.settings.CATALOG_KLC_ENABLED", False),
            ("app.core.config.settings.CATALOG_KLC_RELEASE_GATE", "warn"),
            ("app.core.config.settings.SESSION_SECRET", "catalog-presence-test-secret"),
        ):
            patcher = patch(target, value)
            patcher.start()
            self.addCleanup(patcher.stop)
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.store_root = Path(tmp.name) / "components"
        self.service = ComponentCatalogPostgresService(store_root=self.store_root, database_url=CATALOG_URL)
        self.service.initialize()
        self.addCleanup(self.service.close)
        self.token = uuid.uuid4().hex[:10]
        self.mpn = f"PRESENCE-{self.token}"
        self.library = f"Presence_{self.token}"

    # -- fixtures -----------------------------------------------------------

    def _released_component(self) -> dict:
        created = self.service.create_manual_component(
            value="100nF", description="Capacitor", datasheet="https://example.com/c.pdf",
            manufacturer=MANUFACTURER, manufacturer_part_number=self.mpn, package_name="0603",
            actor=ACTOR, change_summary="Create component",
        )
        component_id = str(created["id"])
        self.addCleanup(self.service.deactivate_component, component_id, actor=ACTOR, reason="cleanup")
        self.service.import_symbol_library(
            component_id, upload_name="C.kicad_sym", payload=self._symbol(), target_library=self.library,
            selected_symbol="C", actor=ACTOR,
        )
        self.service.import_footprint(
            component_id, upload_name="C_0603.kicad_mod", payload=self._footprint("catalog"),
            target_library=self.library, selected_footprint="C_0603", actor=ACTOR,
        )
        self.service.set_release_status(component_id, "in_progress", actor=ACTOR)
        review = self.service.set_release_status(component_id, "qa_review", actor=ACTOR)
        approved = self.service.set_release_status(
            component_id, "done", actor="qa@example.com", actor_role="qa",
            expected_revision_id=review["revision_id"], expected_manifest_hash=review["manifest_hash"],
        )
        return self.service.set_release_status(
            component_id, "released", actor=ACTOR, actor_role="designer",
            expected_revision_id=approved["revision_id"], expected_manifest_hash=approved["manifest_hash"],
        )

    @staticmethod
    def _symbol() -> bytes:
        return (
            '(kicad_symbol_lib (version 20231120) (generator "test")\n'
            '  (symbol "C"\n'
            '    (property "Reference" "C" (at 0 0 0) (effects (font (size 1.27 1.27))))\n'
            '    (property "Value" "100nF" (at 0 0 0) (effects (font (size 1.27 1.27))))\n'
            "  )\n"
            ")\n"
        ).encode()

    def _footprint(self, origin: str) -> bytes:
        return f'(footprint "C_0603" (version 20240108) (generator "test") (descr "{origin} {self.token}"))\n'.encode()

    def _staged(self, session_id: str, asset_type: str, name: str, payload: bytes, target_name: str) -> dict:
        path = self.store_root / "imports" / session_id / name
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(payload)
        return {
            "asset_type": asset_type,
            "staged_path": str(path),
            "sha256": hashlib.sha256(payload).hexdigest(),
            "target_library": self.library,
            "target_name": target_name,
        }

    def _proposal(self, *, with_model: bool = True) -> dict:
        session = self.service.create_project_import_session(
            scope="component", project_id="presence-project", selection={"reference": "C1"}, actor=ACTOR,
        )
        session_id = str(session["id"])
        assets = [
            self._staged(session_id, "symbol", "C.kicad_sym", self._symbol(), "C"),
            self._staged(session_id, "footprint", "C_0603.kicad_mod", self._footprint("project"), "C_0603"),
        ]
        if with_model:
            assets.append(self._staged(session_id, "3dmodel", "C_0603.step", b"ISO-10303-21;\n" + self.token.encode(), "C_0603"))
        self.service.stage_project_import_proposals(session_id, [{
            "dedupe_key": f"mpn:{self.mpn}",
            "reference": "C1",
            "metadata": {
                "value": "100nF", "description": "Capacitor from the project", "datasheet": "https://example.com/c.pdf",
                "manufacturer": MANUFACTURER, "manufacturer_part_number": self.mpn, "footprint": "0603",
                "fields": {},
            },
            "assets": assets,
            "provenance": [{"source": "project", "projectId": "presence-project", "reference": "C1"}],
            "findings": [],
        }])
        return self.service.list_project_import_proposals(session_id)[0]

    def _asset_types(self, revision_id: str) -> list[str]:
        with self.service.connection() as conn:
            rows = conn.execute(
                "SELECT asset_type FROM revision_assets WHERE revision_id = %s ORDER BY asset_type", (revision_id,),
            ).fetchall()
            conn.rollback()
        return [str(row["asset_type"]) for row in rows]

    def _summary(self, component_id: str) -> dict:
        with self.service.connection() as conn:
            summary = component_summaries(conn, [component_id])[component_id]
            conn.rollback()
        return summary

    # -- tests --------------------------------------------------------------

    def test_a_released_component_reports_which_asset_types_it_has(self) -> None:
        released = self._released_component()

        summary = self._summary(str(released["id"]))

        self.assertEqual(summary["assets"], {"symbol": True, "footprint": True, "3dmodel": False})
        self.assertEqual(summary["assetsFrom"], "released")
        self.assertEqual(summary["releasedRevisionId"], released["released_revision_id"])
        self.assertIsNone(summary["draftVersion"])

    def test_a_proposal_for_a_catalog_part_names_it_and_the_types_it_would_add(self) -> None:
        released = self._released_component()

        match = self._proposal()["catalog_match"]

        self.assertEqual(match["componentId"], str(released["id"]))
        self.assertEqual(match["adds"], ["3dmodel"])

    def test_a_reviewer_supplied_part_number_finds_the_catalog_part(self) -> None:
        released = self._released_component()
        proposal = self._proposal()
        session_id = str(proposal["session_id"])
        with self.service.connection() as conn:
            conn.execute(
                "UPDATE project_component_import_proposals SET metadata_json = %s WHERE id = %s",
                ('{"manufacturer": "%s", "manufacturer_part_number": ""}' % MANUFACTURER, str(proposal["id"])),
            )
            conn.commit()
        self.assertIsNone(self.service.list_project_import_proposals(session_id)[0]["catalog_match"])

        self.service.save_project_import_drafts(
            session_id, {str(proposal["id"]): {"metadata_overrides": {"manufacturer_part_number": self.mpn}}},
        )

        match = self.service.list_project_import_proposals(session_id)[0]["catalog_match"]
        self.assertEqual(match["componentId"], str(released["id"]))

    def test_a_proposal_for_a_new_part_has_no_match(self) -> None:
        self.assertIsNone(self._proposal()["catalog_match"])

    def test_accepting_onto_a_catalog_part_adds_only_the_missing_types_on_a_draft(self) -> None:
        released = self._released_component()
        component_id = str(released["id"])
        released_id = str(released["released_revision_id"])
        proposal = self._proposal()

        accepted = self.service.accept_project_import_proposal(str(proposal["id"]), actor=ACTOR)

        self.assertEqual(str(accepted["component"]["id"]), component_id)
        summary = self._summary(component_id)
        self.assertEqual(summary["releasedRevisionId"], released_id)
        self.assertEqual(self._asset_types(released_id), ["footprint", "symbol"])
        draft_id = summary["draftRevisionId"]
        self.assertTrue(draft_id)
        # One footprint, the catalog's: the project's differing footprint is not added beside it.
        self.assertEqual(self._asset_types(draft_id), ["3dmodel", "footprint", "symbol"])
        component = self.service.get_component(component_id)
        self.assertEqual(component["description"], "Capacitor")

    def test_accepting_with_nothing_missing_writes_no_revision(self) -> None:
        released = self._released_component()
        component_id = str(released["id"])
        proposal = self._proposal(with_model=False)
        self.assertEqual(proposal["catalog_match"]["adds"], [])

        self.service.accept_project_import_proposal(str(proposal["id"]), actor=ACTOR)

        summary = self._summary(component_id)
        self.assertEqual(summary["draftRevisionId"], "")
        self.assertEqual(summary["releasedRevisionId"], released["released_revision_id"])

    def test_presence_resolves_each_reference_against_the_catalog_now(self) -> None:
        released = self._released_component()
        symbols = [
            PlacedSymbol(
                schematic="main.kicad_sch", symbol_uuid="u1", lib_id="Device:C", references=("C1", "C2"),
                properties={"Manufacturer": MANUFACTURER, "MPN": self.mpn, "Value": "100nF"},
            ),
            PlacedSymbol(
                schematic="main.kicad_sch", symbol_uuid="u2", lib_id="Device:R", references=("R1",),
                properties={"Manufacturer": MANUFACTURER, "MPN": f"UNKNOWN-{self.token}"},
            ),
        ]
        with (
            patch.object(project_catalog_usage_service.project_revision, "locate_id", return_value=object()),
            patch.object(project_catalog_usage_service.project_revision, "resolve_commit", return_value="abc123"),
            patch.object(project_catalog_usage_service, "read_commit_symbols", return_value=symbols),
            patch.object(project_catalog_usage_service, "_catalog", return_value=self.service),
        ):
            result = project_catalog_usage_service.presence("presence-project", ["C2", "R1", "C9"])

        self.assertEqual(result["commit"], "abc123")
        by_reference = {item["reference"]: item for item in result["items"]}
        self.assertEqual(sorted(by_reference), ["C2", "C9", "R1"])
        self.assertEqual(by_reference["C2"]["component"]["componentId"], str(released["id"]))
        self.assertEqual(by_reference["C2"]["component"]["assets"]["footprint"], True)
        self.assertIsNone(by_reference["R1"]["component"])
        self.assertIsNone(by_reference["C9"]["component"])

    def test_presence_finds_a_part_by_its_remote_symbol_name(self) -> None:
        released = self._released_component()
        nickname = remote_library_nickname(self.library)
        symbols = [
            PlacedSymbol(schematic="main.kicad_sch", symbol_uuid="u1", lib_id=f"{nickname}:C", references=("C1",)),
            # The same symbol name in another remote library is another part.
            PlacedSymbol(
                schematic="main.kicad_sch", symbol_uuid="u2", lib_id=f"{nickname}_other:C", references=("C2",),
            ),
        ]
        with (
            patch.object(project_catalog_usage_service.project_revision, "locate_id", return_value=object()),
            patch.object(project_catalog_usage_service.project_revision, "resolve_commit", return_value="abc123"),
            patch.object(project_catalog_usage_service, "read_commit_symbols", return_value=symbols),
            patch.object(project_catalog_usage_service, "_catalog", return_value=self.service),
        ):
            result = project_catalog_usage_service.presence("presence-project", ["C1", "C2"])

        by_reference = {item["reference"]: item for item in result["items"]}
        self.assertEqual(by_reference["C1"]["component"]["componentId"], str(released["id"]))
        self.assertEqual(by_reference["C1"]["basis"], "identity")
        self.assertIsNone(by_reference["C2"]["component"])


if __name__ == "__main__":
    unittest.main()
