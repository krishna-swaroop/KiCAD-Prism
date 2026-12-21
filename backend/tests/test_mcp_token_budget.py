"""What the MCP tools cost an agent, enforced per tool.

Every registered tool is called through the real ``/mcp`` endpoint on the golden
boards and the route fixtures of ``support.mcp_budget_cases``, and the result's
bytes (tokens = bytes / 4) are held to ``tests/mcp_token_budgets.json``. A tool's
budget is its worst case plus 5%; ``tools/list`` has one per caller (admin, admin
with ops, an OAuth viewer, a personal access token).

A result that grew fails here; one that shrank past half its budget fails too, so
the table stays a ceiling and not a guess. After a deliberate change, refresh the
table with ``MCP_BUDGET_WRITE=1`` and review the diff; ``MCP_BUDGET_REPORT=<file>``
writes every measurement (typical and worst) as JSON for a before/after table;
``MCP_BUDGET_DUMP=<dir>`` writes every raw result there, one file per case.
"""

from __future__ import annotations

import json
import os
import re
import sys
import unittest
from pathlib import Path
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.core.config import settings  # noqa: E402
from app.services.mcp import registry  # noqa: E402
from app.services.mcp import tools as _tools  # noqa: E402,F401 - registers the tools
from support import mcp_budget as budget  # noqa: E402
from support.mcp_budget_cases import all_cases  # noqa: E402
from test_mcp_efficiency import mcp_bearer  # noqa: E402
from test_mcp_server import (  # noqa: E402
    BASE,
    DATABASE_URL,
    HAS_TEST_CLIENT,
    TEST_SECRET,
    call,
    use_user,
)

#: Every scope a tool asks for, so no write is turned into a consent challenge.
ALL_SCOPES = "api:read comments:write design:write catalog:write supply:write ops:read ops:act"
LISTS = ("admin", "admin_ops", "oauth_viewer", "pat")


@unittest.skipUnless(DATABASE_URL, "PRISM_DATABASE_URL is required for the MCP token budget")
@unittest.skipUnless(HAS_TEST_CLIENT, "starlette.testclient needs httpx2 or httpx")
class McpTokenBudgetTests(unittest.TestCase):
    measured: dict[str, budget.Measure] = {}
    listed: dict[str, int] = {}
    errors: dict[str, str] = {}

    @classmethod
    def setUpClass(cls) -> None:
        from starlette.testclient import TestClient

        cls._patchers = [
            patch.object(settings, "AUTH_ENABLED_OVERRIDE", True),
            patch.object(settings, "PASSWORD_AUTH_ENABLED", True),
            patch.object(settings, "SESSION_SECRET", TEST_SECRET),
            patch.object(settings, "PUBLIC_BASE_URL", BASE),
            patch.object(settings, "PRISM_MCP_ENABLED", True),
            patch.object(settings, "PRISM_MCP_OPS_ENABLED", True),
            patch.object(settings, "PRISM_SUPPLY_ENABLED", True),
            patch.object(settings, "PRISM_SYSTEMS_ENABLED", True),
        ]
        for patcher in cls._patchers:
            patcher.start()
        import app.main as main

        cls.client = TestClient(main.app)
        cls.oas = budget.load_openapi()
        cls._measure_all()

    @classmethod
    def tearDownClass(cls) -> None:
        for patcher in cls._patchers:
            patcher.stop()
        report = os.environ.get("MCP_BUDGET_REPORT")
        if report:
            Path(report).write_text(json.dumps(cls.report(), indent=1, sort_keys=True), encoding="utf-8")
        if os.environ.get("MCP_BUDGET_WRITE"):
            budget.write_budgets(cls.table())

    # ------------------------------------------------------------ measuring

    @classmethod
    def rpc(cls, token: str, payload: dict) -> "tuple[int, dict, int]":
        response = cls.client.post("/mcp", json=payload, headers={"Authorization": f"Bearer {token}"})
        return response.status_code, response.json(), len(response.content)

    @classmethod
    def _measure_all(cls) -> None:
        token = mcp_bearer("admin", ALL_SCOPES)
        for case in all_cases():
            try:
                cls.measured[case.key] = cls._measure_case(token, case)
            except Exception as error:  # noqa: BLE001 - reported per case by the tests
                cls.errors[case.key] = f"{type(error).__name__}: {error}"
        viewer = mcp_bearer("viewer", "api:read")
        _, pat = use_user("viewer")
        for name, tool_token, ops in (
            ("admin", mcp_bearer("admin", ALL_SCOPES), False),
            ("admin_ops", mcp_bearer("admin", ALL_SCOPES), True),
            ("oauth_viewer", viewer, False),
            ("pat", pat, False),
        ):
            with patch.object(settings, "PRISM_MCP_OPS_ENABLED", ops):
                status, _, size = cls.rpc(tool_token, {"jsonrpc": "2.0", "id": 1, "method": "tools/list"})
            assert status == 200, name
            cls.listed[name] = size

    @classmethod
    def _measure_case(cls, token: str, case: budget.Case) -> budget.Measure:
        import contextlib

        with contextlib.ExitStack() as stack:
            if case.live is not None:
                stack.enter_context(case.live())
            else:
                stack.enter_context(budget.faked_routes(cls.oas, case))
            status, body, size = cls.rpc(token, call(case.tool, case.arguments))
        if case.handoff:
            if "error" not in body:
                raise AssertionError(f"expected a handoff for {case.tool}, got {body}")
            return budget.Measure(size, 0, 0, 0, False, json.dumps(body["error"]))
        if status != 200 or "error" in body:
            raise AssertionError(f"HTTP {status}: {str(body)[:300]}")
        result = body["result"]
        measured = budget.measure(result)
        dump = os.environ.get("MCP_BUDGET_DUMP")
        if dump:
            Path(dump).mkdir(parents=True, exist_ok=True)
            name = case.key.replace("/", ".")
            (Path(dump) / f"{name}.json").write_text(json.dumps({"arguments": case.arguments, "result": result}, indent=1, sort_keys=True)[:4_000_000], encoding="utf-8")
        if measured.is_error:
            raise AssertionError(f"the tool answered an error: {measured.text[:300]}")
        if re.search(r"is still (running|queued)|still running", measured.text):
            raise AssertionError(f"the fixture left the job unfinished: {measured.text[:200]}")
        return measured

    @classmethod
    def report(cls) -> dict:
        tools: dict[str, dict] = {}
        for key, measure in sorted(cls.measured.items()):
            tool, label = key.split("/")
            tools.setdefault(tool, {})[label] = {
                "bytes": measure.bytes,
                "tokens": measure.tokens,
                "text_bytes": measure.text_bytes,
                "structured_bytes": measure.structured_bytes,
                "image_bytes": measure.image_bytes,
            }
        return {"tools": tools, "tools_list": dict(cls.listed)}

    @classmethod
    def table(cls) -> dict:
        worst = {
            tool: max(
                (cls.measured[f"{tool}/{label}"].bytes for label in ("typical", "worst") if f"{tool}/{label}" in cls.measured),
                default=0,
            )
            for tool in {key.split("/")[0] for key in cls.measured}
        }
        return {
            "_about": "Per-tool result ceiling in bytes (tokens = bytes / 4): the worst case on the golden "
            "boards and route fixtures plus 5%. See tests/test_mcp_token_budget.py.",
            "tools": {name: {"bytes": budget.round_budget(size)} for name, size in sorted(worst.items())},
            "tools_list": {name: {"bytes": budget.round_budget(size)} for name, size in sorted(cls.listed.items())},
        }

    # ---------------------------------------------------------------- tests

    def test_every_registered_tool_is_called_by_the_harness(self) -> None:
        with patch.object(settings, "PRISM_MCP_OPS_ENABLED", True):
            registered = {tool.name for tool in registry.tools()}
        cased = {case.tool for case in all_cases()}
        self.assertEqual(sorted(registered - cased), [], "tools with no budget case")
        self.assertEqual(sorted(cased - registered), [], "cases for tools that do not exist")

    def test_every_case_is_a_successful_call(self) -> None:
        self.assertEqual("\n".join(f"{key}: {message[:240]}" for key, message in sorted(self.errors.items())), "")

    def test_the_budget_table_names_every_tool_and_every_listing(self) -> None:
        table = budget.read_budgets()
        self.assertEqual(sorted(table["tools"]), sorted({case.tool for case in all_cases()}))
        self.assertEqual(sorted(table["tools_list"]), sorted(LISTS))

    def test_no_tool_result_exceeds_its_budget(self) -> None:
        table = budget.read_budgets()["tools"]
        for key, measure in sorted(self.measured.items()):
            tool = key.split("/")[0]
            with self.subTest(case=key):
                self.assertLessEqual(
                    measure.bytes,
                    table[tool]["bytes"],
                    f"{key} is {measure.bytes} bytes ({measure.tokens} tokens); its budget is {table[tool]['bytes']}",
                )

    def test_no_budget_is_loose(self) -> None:
        table = budget.read_budgets()["tools"]
        for tool, entry in sorted(table.items()):
            worst = max(
                (measure.bytes for key, measure in self.measured.items() if key.split("/")[0] == tool),
                default=None,
            )
            if worst is None:
                continue
            with self.subTest(tool=tool):
                self.assertGreaterEqual(
                    worst,
                    entry["bytes"] * budget.STALE_RATIO,
                    f"{tool}'s worst case is {worst} bytes but its budget is {entry['bytes']}: lower it (MCP_BUDGET_WRITE=1)",
                )

    def test_tools_list_stays_within_its_budget_for_each_caller(self) -> None:
        table = budget.read_budgets()["tools_list"]
        for name, size in sorted(self.listed.items()):
            with self.subTest(listing=name):
                self.assertLessEqual(size, table[name]["bytes"], f"tools/list for {name} is {size} bytes ({budget.tokens(size)} tokens)")
                self.assertGreaterEqual(size, table[name]["bytes"] * budget.STALE_RATIO, f"tools/list for {name} budget is loose: lower it")


if __name__ == "__main__":
    unittest.main()
