"""What each op of a system takes, as the API, MCP and the docs page give it.

``native/src/rs/prism-systems/tests/reference.rs`` checks the reference against the engine.
"""

from __future__ import annotations

import importlib.util
import unittest
from pathlib import Path

from app.services.mcp import tools_systems_files
from app.systems import ops_reference

ROOT = Path(__file__).resolve().parents[2]


class OpsReferenceTests(unittest.TestCase):
    def test_every_shape_is_taken_by_something_and_every_one_taken_is_there(self) -> None:
        whole = ops_reference.read()
        taken = {name for entry in (*whole["ops"], *whole["shapes"]) for field in entry["fields"] for name in field.get("shapes", ())}
        self.assertEqual(taken, {shape["name"] for shape in whole["shapes"]})

    def test_an_op_comes_with_the_shapes_it_takes_and_those_they_take(self) -> None:
        found = ops_reference.read(["set-patch", "set-patch"])
        self.assertEqual([op["op"] for op in found["ops"]], ["set-patch"])
        self.assertEqual([shape["name"] for shape in found["shapes"]], ["spot"])
        self.assertIn("wireEnd", [shape["name"] for shape in ops_reference.read(["add-harness"])["shapes"]])

    def test_an_unknown_op_is_told_the_ones_there_are(self) -> None:
        with self.assertRaises(ops_reference.UnknownOp) as refused:
            ops_reference.read(["conect"])
        self.assertIn("connect", str(refused.exception.detail))

    def test_mcp_gives_an_ops_fields_and_the_list_without_one(self) -> None:
        text = tools_systems_files._ops({"op": ["move-wires"]}, ops_reference.read(["move-wires"]))
        self.assertIn("  from*: A `wireEnd`.", text)
        self.assertIn("shape wireEnd:", text)
        listed = tools_systems_files._ops({}, ops_reference.read()).render()
        self.assertIn("ops 51\n", listed)

    def test_mcp_file_output_reports_files_left_out_of_zip(self) -> None:
        with_missing = tools_systems_files._file(
            {}, {"file": "all.zip", "url": "https://prism.example/all.zip", "bytes": 1234, "leftOut": ["formboard.pdf", "continuity.pdf"]},
        ).render()
        self.assertIn("left_out: formboard.pdf,continuity.pdf", with_missing)
        complete = tools_systems_files._file(
            {}, {"file": "all.zip", "url": "https://prism.example/all.zip", "bytes": 1234},
        ).render()
        self.assertNotIn("left_out", complete)

    def test_the_docs_page_is_current(self) -> None:
        spec = importlib.util.spec_from_file_location("export_system_ops_page", ROOT / "backend/scripts/export_system_ops_page.py")
        script = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(script)
        self.assertEqual(script.PAGE.read_text(encoding="utf-8"), script.page(ops_reference.read()),
                         "run `python backend/scripts/export_system_ops_page.py` from the repository root")


if __name__ == "__main__":
    unittest.main()
