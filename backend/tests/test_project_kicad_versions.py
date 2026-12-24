"""The KiCad versions the Overview shows, from the design bundle's project member (issue #1426)."""

from __future__ import annotations

import unittest
from unittest import mock

from fastapi import FastAPI
from fastapi.testclient import TestClient

from app.api import project_properties as api
from app.core.security import AuthenticatedUser, require_viewer
from app.services import project_metadata_service
from app.services.design_bundle import consumer
from app.services.design_bundle.errors import DesignDataPending, install_handlers
from app.services.project_properties_service import card_from_project_member, saved_with_from_project_member

MEMBER = "projections/project.json"


def _document(kind: str, version: str | None, *, file_format: int = 20250114, generator: str | None = None) -> dict:
    document = {
        "path": f"{kind}-{version}-{file_format}",
        "kind": kind,
        "formatVersion": file_format,
        "generator": generator or ("pcbnew" if kind == "board" else "eeschema"),
        "properties": {},
    }
    if version is not None:
        document["generatorVersion"] = version
    return document


def _as_committed(_path: str) -> None:
    return None


class SavedWithTests(unittest.TestCase):
    def test_every_sheet_counts_and_versions_sort_numerically(self) -> None:
        saved = saved_with_from_project_member({"documents": [
            _document("schematic", "10.0"),
            _document("board", "9.0"),
            _document("root-schematic", "9.0"),
            _document("schematic", "10.0"),
        ]}, _as_committed)
        self.assertEqual(saved["schematic"], {"versions": ["9.0", "10.0"], "formats": []})
        self.assertEqual(saved["pcb"], {"versions": ["9.0"], "formats": []})

    def test_a_file_without_a_kicad_version_gives_its_format(self) -> None:
        saved = saved_with_from_project_member({"documents": [
            _document("board", None, file_format=20221018),
            _document("root-schematic", "0.3", file_format=20230121, generator="another-tool"),
        ]}, _as_committed)
        self.assertEqual(saved["pcb"], {"versions": [], "formats": [20221018]})
        self.assertEqual(saved["schematic"], {"versions": [], "formats": [20230121]})

    def test_an_upgraded_file_gives_its_committed_format_not_prisms_kicad(self) -> None:
        old_sheet = _document("schematic", "10.0")
        saved = saved_with_from_project_member(
            {"documents": [_document("root-schematic", "10.0", file_format=20260306), old_sheet]},
            {old_sheet["path"]: 20230121}.get,
        )
        self.assertEqual(saved["schematic"], {"versions": ["10.0"], "formats": [20230121]})

    def test_a_missing_document_is_none(self) -> None:
        self.assertEqual(saved_with_from_project_member({}, _as_committed), {"pcb": None, "schematic": None})


class CardTests(unittest.TestCase):
    """The properties panel's format rows, from the same member."""

    def test_an_upgraded_file_shows_its_committed_format_and_no_generator(self) -> None:
        board = _document("board", "9.0", file_format=20241229)
        sheet = _document("root-schematic", "10.0", file_format=20260306)
        read = mock.Mock()
        read.json.return_value = {"documents": [board, sheet]}
        read.upgraded_from.side_effect = {sheet["path"]: 20230121}.get
        read.response_headers.return_value = {}
        with (
            mock.patch.object(consumer, "bundle_read", return_value=read),
            mock.patch.object(project_metadata_service.workspace, "get_project_metadata", return_value=None),
        ):
            card, _ = project_metadata_service.card_from_bundle("p1")

        def header(document: dict) -> tuple:
            return document["version"], document["generator"], document["generator_version"]

        self.assertEqual(header(card["schematic"]), (20230121, None, None))
        self.assertEqual(header(card["pcb"]), (20241229, "pcbnew", "9.0"))

    def test_a_file_read_as_committed_keeps_its_header(self) -> None:
        card = card_from_project_member({"documents": [_document("root-schematic", "10.0")]}, _as_committed)
        self.assertEqual(card["schematic"]["generator_version"], "10.0")
        self.assertIsNone(card["pcb"])


class KicadVersionsRouteTests(unittest.TestCase):
    def setUp(self) -> None:
        app = FastAPI()
        install_handlers(app)
        app.include_router(api.router, prefix="/api/projects")
        app.dependency_overrides[require_viewer] = lambda: AuthenticatedUser(
            email="v@example.com", name="Viewer", role="viewer"
        )
        self.client = TestClient(app)
        self.lookup = self.enterContext(mock.patch.object(
            api, "get_project_for_role_or_404", return_value=mock.Mock(id="p1")
        ))

    def test_reads_the_requested_commit(self) -> None:
        board = {**_document("board", "9.0"), "path": "hw/new.kicad_pcb"}
        sheet = {**_document("root-schematic", "10.0"), "path": "hw/old.kicad_sch"}
        source = {"path": "hw/old.kicad_sch", "upgraded_from_version": 20230121}
        members = {
            "sources/hw/new.kicad_pcb": {"source": {"path": "hw/new.kicad_pcb"}},
            "sources/hw/old.kicad_sch": {"source": source},
        }
        opened = mock.Mock(working_tree_dirty=False)
        opened.archive.member.side_effect = members.get
        opened.read_json.return_value = {"documents": [board, sheet]}
        read = consumer.BundleRead(opened, {MEMBER: mock.Mock(state="ready")})
        with mock.patch.object(consumer, "bundle_read", return_value=read) as bundle_read:
            response = self.client.get("/api/projects/p1/kicad-versions?commit=c0ffee")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json(), {
            "pcb": {"versions": ["9.0"], "formats": []},
            "schematic": {"versions": [], "formats": [20230121]},
        })
        self.assertEqual(bundle_read.call_args.args[1:], ("p1", "c0ffee", [MEMBER]))
        self.lookup.assert_called_once_with("p1", "viewer")

    def test_a_building_bundle_answers_pending(self) -> None:
        with mock.patch.object(consumer, "bundle_read", side_effect=DesignDataPending([MEMBER])):
            response = self.client.get("/api/projects/p1/kicad-versions")
        self.assertEqual(response.status_code, 202)
        self.assertEqual(response.json()["status"], "pending")


if __name__ == "__main__":
    unittest.main()
