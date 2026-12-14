from __future__ import annotations

import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

import tempfile  # noqa: E402
import uuid  # noqa: E402
from unittest.mock import patch  # noqa: E402

from app.services.catalog.metadata_normalization import metadata_search_document  # noqa: E402
from app.services.component_catalog_service_postgres import ComponentCatalogPostgresService  # noqa: E402
from support.postgres import CATALOG_URL, requires_scratch_postgres  # noqa: E402


class SearchDocumentTests(unittest.TestCase):
    def test_empty_custom_fields_stay_out_of_the_search_document(self) -> None:
        extras = {f"Discovered_Field_{index:03d}": "" for index in range(211)}
        extras["Tolerance"] = "1%"
        document = metadata_search_document({"name": "R1", "mpn": "PG-R-1", "extra_fields": extras})
        self.assertIn("Tolerance 1%", document)
        self.assertNotIn("Discovered_Field", document)
        self.assertLess(len(document.encode()), 2704)

    def test_whitespace_only_values_count_as_empty(self) -> None:
        document = metadata_search_document({"name": "R1", "extra_fields": {"Blank": "  ", "Shown": "yes"}})
        self.assertEqual(document, "R1 Shown yes")


@requires_scratch_postgres("search document tests")
class SearchDocumentIndexTests(unittest.TestCase):
    def setUp(self) -> None:
        for target, value in (
            ("app.core.config.settings.CATALOG_KLC_ENABLED", False),
            ("app.core.config.settings.SESSION_SECRET", "search-document-test-secret"),
        ):
            patcher = patch(target, value)
            patcher.start()
            self.addCleanup(patcher.stop)
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.service = ComponentCatalogPostgresService(store_root=Path(tmp.name) / "components", database_url=CATALOG_URL)
        self.service.initialize()
        self.addCleanup(self.service.close)
        known_fields = {str(field["id"]) for field in self.service.list_metadata_fields(include_archived=True)}
        self.addCleanup(self._archive_fields_added_since, known_fields)

    def test_an_edit_that_sends_every_empty_custom_field_saves(self) -> None:
        created = self.service.create_manual_component(
            value="5A", description="Fuse", datasheet="https://example.com/f.pdf",
            manufacturer="Prism Search", manufacturer_part_number=f"FUSE-{uuid.uuid4().hex[:10]}",
            actor="librarian@example.com", change_summary="Create component",
        )
        self.addCleanup(self.service.deactivate_component, str(created["id"]), actor="librarian@example.com", reason="cleanup")
        extras = {f"Discovered {uuid.uuid4().hex}": "" for _ in range(211)}
        extras["Rated Current"] = "5A"

        updated = self.service.update_component_metadata(
            str(created["id"]), {"extra_fields": extras}, actor="librarian@example.com",
            expected_revision_id=str(created["revision_id"]),
        )

        self.assertEqual(updated["extra_fields"]["Rated Current"], "5A")

    def _archive_fields_added_since(self, known_fields: set[str]) -> None:
        for field in self.service.list_metadata_fields():
            if str(field["id"]) not in known_fields:
                self.service.set_metadata_field_archived(str(field["id"]), True, actor="librarian@example.com")


if __name__ == "__main__":
    unittest.main()
