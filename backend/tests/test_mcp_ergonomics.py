"""Tests for MCP small-model ergonomics: BOM filtering/cursors, pin summaries, pinless search, aliases, and supply visibility."""

from __future__ import annotations

import asyncio
import sys
import unittest
from pathlib import Path
from unittest import mock

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from fastapi import FastAPI  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402

from app.api import mcp as mcp_api  # noqa: E402
from app.api import project_bom as bom_api  # noqa: E402
from app.core.config import settings  # noqa: E402
from app.core.security import AuthenticatedUser  # noqa: E402
from app.services.design_query import index as design_index  # noqa: E402
from app.services.design_query import neighborhood_text, net_text  # noqa: E402
from app.services.mcp import governance, invoke, registry  # noqa: E402
from app.services.mcp import text_design  # noqa: E402
from app.services.mcp import tools as _tools  # noqa: E402,F401 - registers the tools
from support.mcp_budget_cases import COMMIT, PROJECT, golden_board  # noqa: E402
from support.mcp_text import parse, result_text  # noqa: E402


class BomQueryAndCursorTests(unittest.TestCase):
    """``get_bom`` filters with ``query`` and mints real cursors when byte-cut."""

    def _client(self) -> TestClient:
        app = FastAPI()
        app.include_router(bom_api.router, prefix="/api/projects")
        return TestClient(app)

    def test_bom_query_filters_lines_and_reports_matched_vs_total(self) -> None:
        with golden_board("rs-usb-pd", preset=None):
            client = self._client()
            full = client.get(f"/api/projects/{PROJECT}/bom?commit={COMMIT}").json()
            filtered = client.get(f"/api/projects/{PROJECT}/bom?commit={COMMIT}&query=2n7002").json()
        self.assertEqual(filtered["totalLines"], len(full["lines"]))
        self.assertEqual(filtered["matchedLines"], 1)
        self.assertEqual(len(filtered["lines"]), 1)
        self.assertIn("Q2", filtered["lines"][0]["references"])

        rendered = result_text(
            registry.present(
                registry.tool_named("get_bom"),
                {"project_id": PROJECT, "revision": COMMIT, "query": "2n7002"},
                {"structuredContent": filtered},
            )
        )
        parsed = parse(rendered)
        self.assertEqual(parsed.scalars["query"], "2n7002")
        self.assertEqual(parsed.scalars["total_bom_lines"], str(len(full["lines"])))
        self.assertEqual(parsed.tables["bom"].shown, 1)
        self.assertEqual(parsed.tables["bom"].total, 1)

    def test_bom_query_cursor_rejects_different_query(self) -> None:
        with golden_board("rs-cynthion", preset=None):
            client = self._client()
            page1 = client.get(f"/api/projects/{PROJECT}/bom?commit={COMMIT}&query=0.1uF&limit=1")
            self.assertEqual(page1.status_code, 200)
            cursor = page1.json().get("nextCursor")
            if cursor:
                wrong = client.get(f"/api/projects/{PROJECT}/bom?commit={COMMIT}&query=10k&limit=1&cursor={cursor}")
                self.assertEqual(wrong.status_code, 400)
                self.assertEqual(wrong.json()["code"], "invalid-cursor")

    def test_byte_cut_bom_mints_real_cursor_and_walks_every_line_without_skips_or_dups(self) -> None:
        with golden_board("rs-cynthion", preset=None):
            client = self._client()
            full = client.get(f"/api/projects/{PROJECT}/bom?commit={COMMIT}").json()
            expected_keys = [line["key"] for line in full["lines"]]
            self.assertGreater(len(expected_keys), 30)

            seen_keys: list[str] = []
            cursor: str | None = None
            pages = 0
            while pages < 30:
                pages += 1
                qs = f"commit={COMMIT}&limit=50" + (f"&cursor={cursor}" if cursor else "")
                payload = client.get(f"/api/projects/{PROJECT}/bom?{qs}").json()
                args = {"project_id": PROJECT, "revision": COMMIT, "limit": 50}
                if cursor:
                    args["cursor"] = cursor
                out = text_design._bom(args, payload)
                rendered = out.render(budget=2200)  # force byte-budget cuts mid-page
                parsed = parse(rendered)
                shown = parsed.tables["bom"].shown
                self.assertGreater(shown, 0)
                seen_keys.extend(line["key"] for line in payload["lines"][:shown])
                if not parsed.more:
                    break
                self.assertTrue(parsed.more.startswith("get_bom(cursor="), parsed.more)
                self.assertNotIn("limit=", parsed.more)
                cursor = parsed.more.split("cursor=", 1)[1].split(")", 1)[0]

            self.assertEqual(seen_keys, expected_keys)

    def test_byte_cut_assembly_bom_preserves_assembly_in_more_hint(self) -> None:
        with golden_board("rs-cynthion", preset=None):
            client = self._client()
            payload = client.get(f"/api/projects/{PROJECT}/bom?commit={COMMIT}&assembly=assembly&limit=50").json()
            out = text_design._bom({"project_id": PROJECT, "revision": COMMIT, "assembly": "assembly", "limit": 50}, payload)
            parsed = parse(out.render(budget=2200))
            self.assertIsNotNone(parsed.more)
            self.assertIn('assembly="assembly"', parsed.more or "")
            self.assertIn("get_bom(query=...", parsed.more or "")

    def test_bom_query_ranks_exact_reference_match_first(self) -> None:
        with golden_board("rs-cynthion", preset=None):
            client = self._client()
            filtered = client.get(f"/api/projects/{PROJECT}/bom?commit={COMMIT}&query=C7").json()
        self.assertGreaterEqual(len(filtered["lines"]), 1)
        self.assertIn("C7", filtered["lines"][0]["references"])

    def test_list_comments_prints_project_scalar(self) -> None:
        rendered = result_text(
            registry.present(
                registry.tool_named("list_comments"),
                {"project_id": "prj_demo_123"},
                {"structuredContent": {"comments": []}},
            )
        )
        parsed = parse(rendered)
        self.assertEqual(parsed.scalars["project"], "prj_demo_123")


class ComponentPinSummaryAndFilterTests(unittest.TestCase):
    """``get_component`` reports full pin counts, supports ``pin_filter``, and emits ``more:`` when cut."""

    def _big_component(self) -> dict:
        pins = []
        for idx in range(1, 201):
            net = f"unconnected-(U18-IO_{idx}-Pad{idx})" if idx <= 56 else f"SIG_{idx}"
            pins.append({"pin": str(idx), "pinName": f"IO_{idx}", "net": net})
        return {
            "revision": {"commit": COMMIT},
            "component": {
                "reference": "U18",
                "value": "XC7A50T",
                "footprint": "BGA-325",
                "libraryRef": "FPGA:XC7A50T",
                "sheet": "/FPGA/",
                "pins": pins,
            },
        }

    def test_pin_counts_and_more_on_large_component(self) -> None:
        structured = self._big_component()
        out = text_design._component({"project_id": PROJECT, "reference": "U18", "revision": COMMIT}, structured)
        rendered = out.render(budget=2500)
        parsed = parse(rendered)
        self.assertEqual(parsed.scalars["pin_counts"], "200 total, 144 connected, 56 floating")
        self.assertLess(parsed.tables["pins"].shown, 200)
        self.assertEqual(parsed.tables["pins"].total, 200)
        self.assertEqual(parsed.more, "get_component(reference=U18, pin_filter=...) / get_neighborhood(reference=U18)")

    def test_pin_filter_narrows_printed_pins_while_preserving_total_counts(self) -> None:
        structured = self._big_component()
        out = text_design._component(
            {"project_id": PROJECT, "reference": "U18", "pin_filter": "unconnected-", "revision": COMMIT},
            structured,
        )
        rendered = out.render(budget=8000)
        parsed = parse(rendered)
        self.assertEqual(parsed.scalars["pin_counts"], "200 total, 144 connected, 56 floating")
        self.assertEqual(parsed.scalars["pin_filter"], "unconnected-")
        self.assertEqual(parsed.tables["pins"].total, 56)
        self.assertEqual(parsed.tables["pins"].shown, 56)

    def test_pin_filter_does_not_match_component_reference_prefix(self) -> None:
        structured = {
            "revision": {"commit": COMMIT},
            "component": {
                "reference": "U18",
                "value": "XC7A50T",
                "footprint": "BGA-325",
                "libraryRef": "FPGA:XC7A50T",
                "sheet": "/FPGA/",
                "pins": [
                    {"pin": "1", "pinName": "VCC", "net": "+3V3"},
                    {"pin": "2", "pinName": "GND", "net": "GND"},
                    {"pin": "3", "pinName": "CLK", "net": "SYS_CLK"},
                    {"pin": "18", "pinName": "RST", "net": "NRST"},
                ],
            },
        }
        # Filtering by "18" or "8" must NOT match pins 1, 2, 3 via the "U18." prefix.
        for filt, expected_pins in (("18", ["U18.18"]), ("8", ["U18.18"]), ("U18.18", ["U18.18"]), ("u", [])):
            out = text_design._component(
                {"project_id": PROJECT, "reference": "U18", "pin_filter": filt, "revision": COMMIT},
                structured,
            )
            parsed = parse(out.render(budget=8000))
            got = parsed.tables["pins"].column("pin") if parsed.tables["pins"].shown else []
            self.assertEqual(got, expected_pins, f"pin_filter={filt!r}")


class PinlessOccurrenceSearchTests(unittest.TestCase):
    """``find_in_design`` finds occurrence-only parts without duplicating indexed components."""

    def test_find_in_design_includes_pinless_occurrences_without_duplicates(self) -> None:
        raw_index = {
            "components": [
                {"componentUid": "cmp:1", "reference": "SHLD1001_1", "value": "2118728-2", "footprint": "Shield"},
            ],
            "nets": [],
            "terminals": [],
            "assembly": {
                "default": {
                    "occurrences": {
                        "occ:1": {"reference": "SHLD1001_1", "sheetInstancePath": "/CH1/"},
                        "occ:2": {"reference": "SHLD1002_1", "sheetInstancePath": "/CH2/", "excludeFromBom": True},
                        "occ:3": {"reference": "SHLD1003_1", "sheetInstancePath": "/CH3/", "excludeFromBoard": True},
                    }
                }
            },
        }
        hits = design_index.find(design_index.indexed(raw_index), "SHLD", {"component"})
        self.assertEqual([hit["reference"] for hit in hits], ["SHLD1001_1", "SHLD1002_1", "SHLD1003_1"])


class ArgumentAliasAndHintsTests(unittest.TestCase):
    """Pre-validation alias coercion handles lazy-MCP parameter names safely."""

    def test_aliases_map_to_canonical_keys(self) -> None:
        self.assertEqual(
            invoke.normalize_arguments(registry.tool_named("get_component"), {"project": "p1", "ref": "U1"}),
            {"project_id": "p1", "reference": "U1"},
        )
        self.assertEqual(
            invoke.normalize_arguments(registry.tool_named("get_components"), {"project": "p1", "refs": ["R1", "R2"]}),
            {"project_id": "p1", "references": ["R1", "R2"]},
        )
        self.assertEqual(
            invoke.normalize_arguments(registry.tool_named("get_net"), {"project": "p1", "net_name": "GND"}),
            {"project_id": "p1", "net": "GND"},
        )
        self.assertEqual(
            invoke.normalize_arguments(registry.tool_named("get_net"), {"project": "p1", "name": "+3V3"}),
            {"project_id": "p1", "net": "+3V3"},
        )
        self.assertEqual(
            invoke.normalize_arguments(registry.tool_named("get_catalog_component"), {"id": "cmp-1"}),
            {"component_id": "cmp-1"},
        )
        self.assertEqual(
            invoke.normalize_arguments(registry.tool_named("find_in_design"), {"project": "p1", "q": "U1"}),
            {"project_id": "p1", "query": "U1"},
        )

    def test_valid_id_property_on_get_component_is_never_rewritten(self) -> None:
        normalized = invoke.normalize_arguments(
            registry.tool_named("get_component"),
            {"project_id": "p1", "reference": "U1", "id": "cmp:abc"},
        )
        self.assertEqual(normalized, {"project_id": "p1", "reference": "U1", "id": "cmp:abc"})

    def test_name_alias_is_not_coerced_on_write_tool_add_comment(self) -> None:
        tool = registry.tool_named("add_comment")
        normalized = invoke.normalize_arguments(
            tool,
            {"project_id": "p1", "content": "hi", "name": "GND"},
        )
        self.assertIn("name", normalized)
        self.assertNotIn("net", normalized)
        self.assertTrue(invoke._argument_errors(tool, normalized))

    def test_conflicting_alias_is_kept_so_validation_rejects_it(self) -> None:
        normalized = invoke.normalize_arguments(
            registry.tool_named("get_component"),
            {"project_id": "p1", "reference": "U1", "ref": "U2"},
        )
        self.assertIn("ref", normalized)
        self.assertTrue(invoke._argument_errors(registry.tool_named("get_component"), normalized))

    def test_governance_project_scope_still_applies_with_project_alias(self) -> None:
        tool = registry.tool_named("get_project")
        policy_state = governance.McpGovernance(project_scope="listed", project_ids=["allowed-proj"])
        user = AuthenticatedUser(email="v@example.test", name="Viewer", role="viewer", auth_type="pat", scopes=["api:read"])
        request = mock.Mock(app=object())
        with (
            mock.patch.object(governance, "current", return_value=policy_state),
            mock.patch.object(mcp_api.audit, "record_quietly"),
        ):
            result = asyncio.run(
                mcp_api._execute_tool(
                    request,
                    method="tools/call",
                    tool=tool,
                    arguments={"project": "forbidden-proj"},
                    authorization="Bearer test",
                    user=user,
                )
            )
        self.assertTrue(result["isError"])
        self.assertIn("not_found", result["content"][0]["text"])

    def test_more_hints_and_instructions_use_exact_parameter_names(self) -> None:
        self.assertIn("reference=", neighborhood_text._MORE)
        self.assertIn("net=", neighborhood_text._MORE)
        self.assertIn("reference=", net_text._MORE)
        self.assertIn("compact text", mcp_api.INSTRUCTIONS)
        self.assertIn("more:", mcp_api.INSTRUCTIONS)


class SupplyToolVisibilityTests(unittest.TestCase):
    """Supply read tools require ``supply_read`` in ``tools/list``."""

    def test_supply_reads_hidden_from_viewer_and_shown_to_designer(self) -> None:
        viewer = AuthenticatedUser(email="v@example.test", name="Viewer", role="viewer", auth_type="pat", scopes=["api:read"])
        designer = AuthenticatedUser(email="d@example.test", name="Designer", role="designer", auth_type="pat", scopes=["api:read"])
        state = governance.McpGovernance()
        supply_reads = {"get_project_supply", "get_component_supply", "find_part_alternatives"}

        with mock.patch.object(settings, "PRISM_SUPPLY_ENABLED", True):
            viewer_names = {tool["name"] for tool in governance.visible_definitions(state, viewer)}
            designer_names = {tool["name"] for tool in governance.visible_definitions(state, designer)}
            self.assertTrue(supply_reads.isdisjoint(viewer_names))
            self.assertTrue(supply_reads.issubset(designer_names))

        with mock.patch.object(settings, "PRISM_SUPPLY_ENABLED", False):
            designer_off = {tool["name"] for tool in governance.visible_definitions(state, designer)}
            self.assertTrue(supply_reads.isdisjoint(designer_off))


if __name__ == "__main__":
    unittest.main()
