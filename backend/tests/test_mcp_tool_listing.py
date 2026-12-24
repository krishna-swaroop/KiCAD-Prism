"""What ``tools/list`` says about each tool: short, and said once.

The per-caller byte budgets of ``tools/list`` are in ``test_mcp_token_budget``;
these checks are the rules that keep a description from growing back: no schema
``title``, no empty ``required``, a tool description of one or two short lines,
and no parameter description that only repeats the parameter's name.
"""

from __future__ import annotations

import re
import sys
import unittest
from pathlib import Path
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.core.config import settings  # noqa: E402
from app.services.mcp import registry  # noqa: E402
from app.services.mcp import tools as _tools  # noqa: E402,F401 - registers the tools

MAX_TOOL_DESCRIPTION = 250
MAX_PARAMETER_DESCRIPTION = 130
_FILLER = frozenset({"the", "a", "an", "of", "to", "for", "this", "that", "prism", "id", "name", "in", "is"})


def _words(text: str) -> set[str]:
    return set(re.findall(r"[a-z0-9]+", text.lower().replace("_", " "))) - _FILLER


def _property_schemas(schema: dict, path: str = ""):
    """``(path, name, schema)`` for every property of a JSON Schema, nested ones too."""

    for name, child in (schema.get("properties") or {}).items():
        yield f"{path}{name}", name, child
        yield from _property_schemas(child, f"{path}{name}.")
        if isinstance(child.get("items"), dict):
            yield from _property_schemas(child["items"], f"{path}{name}[].")


def _has_title(node) -> bool:
    if isinstance(node, dict):
        return "title" in node or any(
            _has_title(value) for key, value in node.items() if key != "properties"
        ) or any(_has_title(value) for value in (node.get("properties") or {}).values())
    if isinstance(node, list):
        return any(_has_title(item) for item in node)
    return False


class ToolListingTests(unittest.TestCase):
    """What ``tools/list`` says about a tool is short, and says it once."""

    def test_system_tools_are_listed_only_while_systems_are_on(self) -> None:
        for enabled in (False, True):
            with patch.object(settings, "PRISM_SYSTEMS_ENABLED", enabled):
                self.assertEqual("apply_system_ops" in {tool.name for tool in registry.tools()}, enabled)

    def definitions(self) -> list[dict]:
        with patch.object(settings, "PRISM_MCP_OPS_ENABLED", True), patch.object(settings, "PRISM_SYSTEMS_ENABLED", True):
            return registry.tool_definitions()

    def test_a_schema_carries_no_title_and_no_empty_required_list(self) -> None:
        for definition in self.definitions():
            with self.subTest(tool=definition["name"]):
                self.assertFalse(_has_title(definition["inputSchema"]))
                self.assertNotEqual(definition["inputSchema"].get("required"), [])
                self.assertNotIn("title", definition)

    def test_a_tool_description_is_one_or_two_short_lines(self) -> None:
        for definition in self.definitions():
            with self.subTest(tool=definition["name"]):
                self.assertLessEqual(len(definition["description"]), MAX_TOOL_DESCRIPTION)
                self.assertNotIn("\n", definition["description"])

    def test_a_parameter_description_says_more_than_its_name(self) -> None:
        for definition in self.definitions():
            for path, name, child in _property_schemas(definition["inputSchema"]):
                description = child.get("description")
                if not description:
                    continue
                with self.subTest(tool=definition["name"], parameter=path):
                    self.assertLessEqual(len(description), MAX_PARAMETER_DESCRIPTION)
                    self.assertFalse(
                        _words(description) <= _words(name),
                        f"{path}: {description!r} only repeats the name",
                    )


if __name__ == "__main__":
    unittest.main()
