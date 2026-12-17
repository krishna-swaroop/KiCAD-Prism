"""Design block routes over HTTP: roles, preconditions and file downloads (issue #1374)."""

from __future__ import annotations

from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch
import uuid

from fastapi import FastAPI
from fastapi.testclient import TestClient

from app.api import design_blocks as design_blocks_api
from app.core.errors import install_error_handlers
from app.core.security import AuthenticatedUser, get_current_user
from app.services.component_catalog_service_postgres import ComponentCatalogPostgresService
from support.postgres import CATALOG_URL, requires_scratch_postgres
from support.design_block_fixtures import BOARD, SCHEMATIC, archive


@requires_scratch_postgres("design block API tests")
class DesignBlockApiTests(unittest.TestCase):
    def setUp(self) -> None:
        tempdir = tempfile.TemporaryDirectory()
        self.addCleanup(tempdir.cleanup)
        catalog = ComponentCatalogPostgresService(store_root=Path(tempdir.name) / "components", database_url=CATALOG_URL)
        self.addCleanup(catalog.close)
        patcher = patch.object(design_blocks_api, "catalog_service", catalog)
        patcher.start()
        self.addCleanup(patcher.stop)
        # Only this router: app.main imports the MCP tools in an order the MCP tests do not expect.
        self.app = FastAPI()
        install_error_handlers(self.app)
        self.app.include_router(design_blocks_api.router)
        self.client = TestClient(self.app)
        self.library = "api" + uuid.uuid4().hex[:10]

    def as_role(self, role: str) -> TestClient:
        user = AuthenticatedUser(email=f"{role}@example.com", name=role, role=role)
        self.app.dependency_overrides[get_current_user] = lambda: user
        return self.client

    def _import(self, name: str = "buck") -> dict:
        response = self.as_role("designer").post(
            "/api/catalog/design-blocks/import",
            files={"file": ("blocks.zip", archive({
                f"{name}.kicad_block/{name}.kicad_sch": SCHEMATIC,
                f"{name}.kicad_block/{name}.kicad_pcb": BOARD,
            }), "application/zip")},
            data={"library": self.library},
        )
        self.assertEqual(response.status_code, 201, response.text)
        (block,) = response.json()["items"]
        return block

    def _transition(self, role: str, block: dict, stage: str, **body: str):
        """Decide on the revision the role sees now, as the page does."""
        client = self.as_role(role)
        current = client.get(f"/api/catalog/design-blocks/{block['id']}").json()["current_revision"]
        return client.post(
            f"/api/catalog/design-blocks/{block['id']}/release",
            json={"workflow_stage": stage, "expected_manifest_hash": current["manifest_hash"], **body},
        )

    def test_viewers_browse_and_download_but_do_not_change_blocks(self) -> None:
        block = self._import()
        viewer = self.as_role("viewer")
        listing = viewer.get("/api/catalog/design-blocks", params={"library": self.library}).json()
        self.assertEqual([item["name"] for item in listing["items"]], ["buck"])
        revision = block["current_revision"]["id"]
        download = viewer.get(f"/api/catalog/design-blocks/{block['id']}/revisions/{revision}/files/board")
        self.assertEqual((download.status_code, download.content), (200, BOARD))
        self.assertIn('filename="buck.kicad_pcb"', download.headers["content-disposition"])

        self.assertEqual(viewer.patch(f"/api/catalog/design-blocks/{block['id']}", json={"keywords": "x"},
                                      headers={"If-Match": block["etag"]}).status_code, 403)
        self.assertEqual(self._transition("viewer", block, "in_progress").status_code, 403)
        self.assertEqual(viewer.get("/api/catalog/design-blocks/released").status_code, 200)

    def test_metadata_edits_need_the_current_revision(self) -> None:
        block = self._import()
        url = f"/api/catalog/design-blocks/{block['id']}"
        designer = self.as_role("designer")
        self.assertEqual(designer.patch(url, json={"keywords": "a"}).status_code, 428)
        updated = designer.patch(url, json={"keywords": "a"}, headers={"If-Match": block["etag"]})
        self.assertEqual(updated.status_code, 200, updated.text)
        self.assertEqual(updated.json()["current_revision"]["keywords"], "a")
        stale = designer.patch(url, json={"keywords": "b"}, headers={"If-Match": block["etag"]})
        self.assertEqual(stale.status_code, 412)
        self.assertEqual(stale.headers["etag"], updated.json()["etag"])

    def test_only_qa_approves_and_the_release_reaches_the_agent_list(self) -> None:
        block = self._import()
        for stage in ("in_progress", "qa_review"):
            self.assertEqual(self._transition("designer", block, stage).status_code, 200)
        self.assertEqual(self._transition("designer", block, "done").status_code, 403)
        self.assertEqual(self._transition("qa", block, "done").status_code, 200)
        self.assertEqual(self._transition("qa", block, "released").status_code, 403)
        released = self._transition("designer", block, "released")
        self.assertEqual(released.status_code, 200, released.text)

        libraries = self.as_role("designer").get("/api/catalog/design-blocks/released").json()["items"]
        (library,) = [item for item in libraries if item["library"] == self.library]
        self.assertEqual([entry["name"] for entry in library["blocks"]], ["buck"])

    def test_a_decision_names_the_revision_it_was_made_on(self) -> None:
        block = self._import()
        url = f"/api/catalog/design-blocks/{block['id']}/release"
        designer = self.as_role("designer")
        self.assertEqual(designer.post(url, json={"workflow_stage": "in_progress"}).status_code, 422)
        stale = designer.post(url, json={"workflow_stage": "in_progress", "expected_manifest_hash": "0" * 64})
        self.assertEqual(stale.status_code, 409)

    def test_a_file_with_a_non_ascii_name_downloads(self) -> None:
        block = self._import("filtro_Ω")
        revision = block["current_revision"]["id"]
        download = self.as_role("viewer").get(
            f"/api/catalog/design-blocks/{block['id']}/revisions/{revision}/files/schematic"
        )
        self.assertEqual(download.status_code, 200)
        self.assertIn("filename*=UTF-8''filtro_%CE%A9.kicad_sch", download.headers["content-disposition"])

    def test_bad_archives_and_names_are_client_errors(self) -> None:
        designer = self.as_role("designer")
        not_zip = designer.post("/api/catalog/design-blocks/import",
                                files={"file": ("x.zip", b"nope", "application/zip")}, data={"library": self.library})
        self.assertEqual(not_zip.status_code, 400)
        bad_library = designer.post(
            "/api/catalog/design-blocks/import",
            files={"file": ("x.zip", archive({"a.kicad_block/a.kicad_sch": SCHEMATIC}), "application/zip")},
            data={"library": "no spaces"},
        )
        self.assertEqual(bad_library.status_code, 400)
        self.assertEqual(designer.get(f"/api/catalog/design-blocks/{uuid.uuid4()}").status_code, 404)


class DesignBlockPartContractTests(unittest.TestCase):
    def test_the_part_status_field_accepts_every_status_the_service_gives(self) -> None:
        from typing import get_args

        from app.api.design_blocks import DesignBlockPart
        from app.services.catalog.project_placements import STATUSES
        from app.services.design_blocks.service import NOT_IN_CATALOG

        self.assertEqual(set(get_args(DesignBlockPart.model_fields["status"].annotation)), {*STATUSES, NOT_IN_CATALOG})


if __name__ == "__main__":
    unittest.main()
