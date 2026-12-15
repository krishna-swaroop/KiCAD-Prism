from __future__ import annotations

import sys
import tempfile
import unittest
import uuid
from pathlib import Path
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.services.catalog.component_writer import merge_metadata_patch  # noqa: E402
from app.services.catalog.metadata_normalization import IDENTITY_KIND_MPN  # noqa: E402
from app.services.component_catalog_service_postgres import ComponentCatalogPostgresService  # noqa: E402
from support.postgres import CATALOG_URL, requires_scratch_postgres  # noqa: E402

ACTOR = "librarian@example.com"
MPN_COMPONENT = {"identity_kind": IDENTITY_KIND_MPN, "identity_source": ""}


def _revision(**overrides: object) -> dict[str, object]:
    base = {
        "name": "R1",
        "value": "10k",
        "description": "Resistor",
        "datasheet_url": "https://prism.example/r1.pdf",
        "manufacturer": "Prism",
        "mpn": "PG-R-1",
        "category": "Passives",
        "package_name": "0402",
        "extra_fields": "{}",
    }
    base.update(overrides)
    return base


class ComponentNamePatchTests(unittest.TestCase):
    def test_explicit_name_is_kept(self) -> None:
        merged = merge_metadata_patch(MPN_COMPONENT, _revision(), {"name": "Pull-up 10k", "mpn": "PG-R-2"})
        self.assertEqual(merged["name"], "Pull-up 10k")

    def test_derived_name_follows_a_new_mpn(self) -> None:
        merged = merge_metadata_patch(MPN_COMPONENT, _revision(name="PG-R-1"), {"mpn": "PG-R-2"})
        self.assertEqual(merged["name"], "PG-R-2")

    def test_custom_name_survives_an_mpn_change(self) -> None:
        merged = merge_metadata_patch(MPN_COMPONENT, _revision(), {"mpn": "PG-R-2"})
        self.assertEqual(merged["name"], "R1")

    def test_a_name_sent_with_the_old_mpn_is_kept(self) -> None:
        merged = merge_metadata_patch(MPN_COMPONENT, _revision(name="PG-R-1"), {"name": "PG-R-1", "mpn": "PG-R-2"})
        self.assertEqual(merged["name"], "PG-R-1")

    def test_blank_name_falls_back_to_the_mpn(self) -> None:
        merged = merge_metadata_patch(MPN_COMPONENT, _revision(), {"name": ""})
        self.assertEqual(merged["name"], "PG-R-1")


@requires_scratch_postgres("component name tests")
class ComponentNameEditTests(unittest.TestCase):
    def setUp(self) -> None:
        for target, value in (
            ("app.core.config.settings.CATALOG_KLC_ENABLED", False),
            ("app.core.config.settings.SESSION_SECRET", "component-name-test-secret"),
        ):
            patcher = patch(target, value)
            patcher.start()
            self.addCleanup(patcher.stop)
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.service = ComponentCatalogPostgresService(store_root=Path(tmp.name) / "components", database_url=CATALOG_URL)
        self.service.initialize()
        self.addCleanup(self.service.close)
        self.mpn = f"NAME-{uuid.uuid4().hex[:10]}"

    def test_name_can_be_edited_and_a_derived_name_follows_the_mpn(self) -> None:
        created = self.service.create_manual_component(
            value="10k", description="Resistor", datasheet="https://example.com/r.pdf",
            manufacturer="Prism Name", manufacturer_part_number=self.mpn, package_name="0603",
            actor=ACTOR, change_summary="Create component",
        )
        self.addCleanup(self.service.deactivate_component, str(created["id"]), actor=ACTOR, reason="cleanup")
        self.assertEqual(created["name"], self.mpn)

        renamed_mpn = f"{self.mpn}-B"
        moved = self.service.update_component_metadata(
            str(created["id"]), {"mpn": renamed_mpn}, actor=ACTOR, expected_revision_id=str(created["revision_id"]),
        )
        self.assertEqual(moved["name"], renamed_mpn)

        named = self.service.update_component_metadata(
            str(created["id"]), {"name": "Pull-up 10k"}, actor=ACTOR, expected_revision_id=str(moved["revision_id"]),
        )
        self.assertEqual(named["name"], "Pull-up 10k")
        self.assertEqual(named["mpn"], renamed_mpn)


if __name__ == "__main__":
    unittest.main()
