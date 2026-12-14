from __future__ import annotations

import sys
import tempfile
import unittest
import uuid
from pathlib import Path
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.services.component_catalog_service_postgres import ComponentCatalogPostgresService  # noqa: E402
from support.postgres import CATALOG_URL, requires_scratch_postgres  # noqa: E402

ACTOR = "librarian@example.com"


@requires_scratch_postgres("deleted component recreate tests")
class RecreateDeletedComponentTests(unittest.TestCase):
    def setUp(self) -> None:
        for target, value in (
            ("app.core.config.settings.CATALOG_KLC_ENABLED", False),
            ("app.core.config.settings.CATALOG_KLC_RELEASE_GATE", "warn"),
            ("app.core.config.settings.SESSION_SECRET", "recreate-deleted-test-secret"),
        ):
            patcher = patch(target, value)
            patcher.start()
            self.addCleanup(patcher.stop)
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.service = ComponentCatalogPostgresService(store_root=Path(tmp.name) / "components", database_url=CATALOG_URL)
        self.service.initialize()
        self.addCleanup(self.service.close)
        self.token = uuid.uuid4().hex[:10]
        self.mpn = f"RECREATE-{self.token}"

    def _create(self, *, value: str, description: str) -> dict:
        created = self.service.create_manual_component(
            value=value, description=description, datasheet="https://example.com/c.pdf",
            manufacturer="Prism Recreate", manufacturer_part_number=self.mpn, package_name="0603",
            actor=ACTOR, change_summary="Create component",
        )
        self.addCleanup(self.service.deactivate_component, str(created["id"]), actor=ACTOR, reason="cleanup")
        return created

    def _release(self, component_id: str) -> dict:
        library = f"Recreate_{self.token}"
        self.service.import_symbol_library(
            component_id, upload_name="C.kicad_sym",
            payload=(
                '(kicad_symbol_lib (version 20231120) (generator "test")\n'
                '  (symbol "C"\n'
                '    (property "Reference" "C" (at 0 0 0) (effects (font (size 1.27 1.27))))\n'
                '    (property "Value" "100nF" (at 0 0 0) (effects (font (size 1.27 1.27))))\n'
                "  )\n"
                ")\n"
            ).encode(),
            target_library=library, selected_symbol="C", actor=ACTOR,
        )
        self.service.import_footprint(
            component_id, upload_name="C_0603.kicad_mod",
            payload=f'(footprint "C_0603" (version 20240108) (generator "test") (descr "{self.token}"))\n'.encode(),
            target_library=library, selected_footprint="C_0603", actor=ACTOR,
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

    def _audit(self, component_id: str) -> list[dict]:
        return sorted(self.service.list_component_audit_events(component_id), key=lambda event: event["sequence"])

    def test_creating_a_deleted_identity_restores_it_as_an_open_draft(self) -> None:
        first = self._create(value="100nF", description="Old capacitor")
        self.assertTrue(self.service.delete_component(str(first["id"]), actor=ACTOR))

        again = self._create(value="220nF", description="New capacitor")

        self.assertEqual(again["id"], first["id"])
        self.assertEqual(again["value"], "220nF")
        self.assertEqual(again["description"], "New capacitor")
        self.assertEqual(again["workflow_stage"], "open")
        events = [event["event_type"] for event in self._audit(str(first["id"]))]
        self.assertEqual(events[-2:], ["component.retired", "component.restored"])
        self.assertTrue(self.service.verify_component_audit_chain(str(first["id"]))["valid"])

    def test_a_restored_component_does_not_serve_its_old_release(self) -> None:
        first = self._create(value="100nF", description="Old capacitor")
        released = self._release(str(first["id"]))
        self.assertTrue(released["released_revision_id"])
        self.assertTrue(self.service.delete_component(str(first["id"]), actor=ACTOR))

        again = self._create(value="220nF", description="New capacitor")

        self.assertEqual(again["id"], first["id"])
        self.assertFalse(again.get("released_revision_id"))
        self.assertEqual(again["workflow_stage"], "open")
        restored = self._audit(str(first["id"]))[-1]
        self.assertEqual(restored["details"]["previous_released_revision_id"], released["released_revision_id"])

    def test_an_active_identity_still_refuses_a_second_component(self) -> None:
        self._create(value="100nF", description="Capacitor")
        with self.assertRaisesRegex(ValueError, "already exists"):
            self._create(value="100nF", description="Capacitor")


if __name__ == "__main__":
    unittest.main()
