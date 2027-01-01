"""A bundle's board reaches KiCad inside its project (#1452)."""

from __future__ import annotations

import json
import tempfile
import unittest
from pathlib import Path

from app.release_studio.bundle_design import BundleDesign
from app.services.design_bundle import board_project

PROJECT = json.dumps({"text_variables": {"REVISION_PCB": "A7"}})


class _Opened:
    def __init__(self, base: Path, manifest: dict) -> None:
        self.base = base
        self.archive = type("Archive", (), {"manifest": manifest})()
        self.asked: list[str] = []

    def extract(self, paths) -> Path:  # noqa: ANN001
        self.asked += paths
        return self.base


class BoardProjectTests(unittest.TestCase):
    def setUp(self) -> None:
        temporary = tempfile.TemporaryDirectory()
        self.addCleanup(temporary.cleanup)
        self.base = Path(temporary.name) / "bundle"
        self.root = Path(temporary.name) / "staged"

    def _write(self, files: dict[str, str]) -> None:
        for name, text in files.items():
            path = self.base / name
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_text(text, encoding="utf-8")

    def _stage(self, project_file: str, provenance: str = "refilled") -> Path:
        manifest = {
            "stages": {"board": {"fill_provenance": provenance}},
            "config": {"board": "hw/demo.kicad_pcb", "project_file": project_file},
            "members": [{"path": "sources/hw/demo.kicad_pcb"}],
        }
        self.opened = _Opened(self.base, manifest)
        return board_project.stage(self.opened.extract, manifest, "hw/demo.kicad_pcb", self.root) / "hw/demo.kicad_pcb"

    def test_the_refilled_board_replaces_the_saved_one_beside_its_project(self) -> None:
        self._write({
            "sources/hw/demo.kicad_pcb": "saved",
            "sources/hw/demo.kicad_pro": PROJECT,
            "sources/hw/models/part.step": "step",
            "refilled/demo.kicad_pcb": "refilled",
        })
        board = self._stage("hw/demo.kicad_pro")
        self.assertEqual(board.read_text(encoding="utf-8"), "refilled")
        self.assertEqual(board.with_suffix(".kicad_pro").read_text(encoding="utf-8"), PROJECT)
        self.assertTrue((board.parent / "models/part.step").is_file())
        self.assertEqual((self.base / "sources/hw/demo.kicad_pcb").read_text(encoding="utf-8"), "saved")

    def test_a_project_named_differently_from_the_board_is_still_found(self) -> None:
        self._write({
            "sources/hw/demo.kicad_pcb": "saved",
            "sources/main.kicad_pro": PROJECT,
            "sources/main.kicad_dru": "(version 1)",
            "refilled/demo.kicad_pcb": "refilled",
        })
        board = self._stage("main.kicad_pro")
        self.assertEqual(board.with_suffix(".kicad_pro").read_text(encoding="utf-8"), PROJECT)
        self.assertEqual(board.with_suffix(".kicad_dru").read_text(encoding="utf-8"), "(version 1)")

    def test_a_saved_board_needs_no_refilled_member(self) -> None:
        self._write({"sources/hw/demo.kicad_pcb": "saved", "sources/hw/demo.kicad_pro": PROJECT})
        board = self._stage("hw/demo.kicad_pro", provenance="saved")
        self.assertEqual(board.read_text(encoding="utf-8"), "saved")
        self.assertEqual(self.opened.asked, ["sources/"])

    def test_kicad_rewriting_the_project_leaves_the_bundle_alone(self) -> None:
        self._write({
            "sources/hw/demo.kicad_pcb": "saved",
            "sources/hw/demo.kicad_pro": PROJECT,
            "refilled/demo.kicad_pcb": "refilled",
        })
        board = self._stage("hw/demo.kicad_pro")
        for path in (board, board.with_suffix(".kicad_pro")):
            path.write_text("rewritten", encoding="utf-8")
        self.assertEqual((self.base / "sources/hw/demo.kicad_pro").read_text(encoding="utf-8"), PROJECT)
        self.assertEqual((self.base / "refilled/demo.kicad_pcb").read_text(encoding="utf-8"), "refilled")

    def test_a_compared_board_gets_only_its_project_and_rules(self) -> None:
        self._write({
            "sources/hw/demo.kicad_pcb": "saved",
            "sources/hw/demo.kicad_sch": "sheet",
            "sources/main.kicad_pro": PROJECT,
        })
        board = board_project.stage_saved_board(
            self.base / "sources", "hw/demo.kicad_pcb", "main.kicad_pro", self.root
        )
        self.assertEqual({path.name for path in board.parent.iterdir()}, {"demo.kicad_pcb", "demo.kicad_pro"})
        self.assertEqual(board.with_suffix(".kicad_pro").read_text(encoding="utf-8"), PROJECT)

    def test_a_board_keeps_its_own_project(self) -> None:
        self._write({
            "sources/hw/demo.kicad_pcb": "saved",
            "sources/hw/demo.kicad_pro": PROJECT,
            "sources/main.kicad_pro": "{}",
            "sources/main.kicad_dru": "(version 1)",
        })
        board = self._stage("main.kicad_pro", provenance="saved")
        self.assertEqual(board.with_suffix(".kicad_pro").read_text(encoding="utf-8"), PROJECT)
        self.assertFalse(board.with_suffix(".kicad_dru").exists())

    def test_release_studio_opens_the_board_inside_its_project(self) -> None:
        self._write({
            "sources/hw/demo.kicad_pcb": "saved",
            "sources/hw/demo.kicad_pro": PROJECT,
            "refilled/demo.kicad_pcb": "refilled",
        })
        self._stage("hw/demo.kicad_pro")
        design = BundleDesign(project_id="p", commit="c", opened=self.opened)
        board = design.stage_board("boards/a/hw/demo.kicad_pcb", "boards/a", self.root)
        self.assertEqual(board, self.root / "hw/demo.kicad_pcb")
        self.assertEqual(board.read_text(encoding="utf-8"), "refilled")
        self.assertTrue(board.with_suffix(".kicad_pro").is_file())


if __name__ == "__main__":
    unittest.main()
