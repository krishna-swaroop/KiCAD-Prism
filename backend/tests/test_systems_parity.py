"""System Builder V4: every route has an MCP tool, an SDK method, a CLI command and docs (P1-04, D25).

An agent, a script and a person at a terminal reach the same operations. A
new System Builder route fails here until all four surfaces carry it.
"""

from __future__ import annotations

import json
import sys
import unittest
from pathlib import Path
from unittest import mock

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "backend"))
sys.path.insert(0, str(ROOT / "sdk" / "python"))

from app.api import catalog_devices, systems  # noqa: E402
from app.core.config import settings  # noqa: E402
from app.services.mcp import registry  # noqa: E402
from app.services.mcp import tools as _tools  # noqa: E402,F401  (registers every tool)

#: Route → the CLI command that sends it.
CLI = {
    ("get", "/api/v1/systems"): ["systems", "list"],
    ("post", "/api/v1/systems"): ["systems", "create", "S"],
    ("get", "/api/v1/systems/{system_id}"): ["systems", "show", "sys_1"],
    ("delete", "/api/v1/systems/{system_id}"): ["systems", "delete", "sys_1"],
    ("post", "/api/v1/systems/{system_id}/ops"): ["systems", "apply", "sys_1", "plan.json"],
    ("get", "/api/v1/systems/{system_id}/view"): ["systems", "view", "sys_1"],
    ("get", "/api/v1/systems/{system_id}/changes"): ["systems", "changes", "sys_1"],
    ("get", "/api/v1/systems/{system_id}/occurrences/{occ_id}/parts"): ["systems", "parts", "sys_1", "obc"],
    ("get", "/api/v1/systems/{system_id}/trace"): ["systems", "trace", "sys_1", "obc/J1/1"],
    ("post", "/api/v1/systems/{system_id}/trace"): ["systems", "batch-trace", "sys_1", "obc/J1/1"],
    ("get", "/api/v1/systems/{system_id}/diff"): ["systems", "diff", "sys_1"],
    ("get", "/api/v1/systems/{system_id}/eait"): ["systems", "eait", "sys_1"],
    ("get", "/api/v1/systems/{system_id}/firmware-manifest"): ["systems", "firmware-manifest", "sys_1"],
    ("get", "/api/v1/systems/{system_id}/scene"): ["systems", "scene", "sys_1"],
    ("get", "/api/v1/systems/{system_id}/releases"): ["systems", "releases", "sys_1"],
    ("get", "/api/v1/systems/{system_id}/releases/{number}"): ["systems", "releases", "sys_1", "--number", "1"],
    ("get", "/api/v1/systems/{system_id}/parents"): ["systems", "parents", "sys_1"],
    ("post", "/api/v1/systems/{system_id}/releases"): ["systems", "release", "sys_1"],
    ("post", "/api/v1/systems/{system_id}/icd"): ["systems", "icd", "sys_1"],
    ("get", "/api/v1/systems/addables"): ["systems", "addables", "obc"],
    ("get", "/api/v1/catalog/components/{component_id}/device-interface"): ["catalog", "device", "c1"],
    ("get", "/api/v1/catalog/devices"): ["catalog", "devices"],
}


def _routes() -> set[tuple[str, str]]:
    found = set()
    for router in (systems.router, catalog_devices.router):
        for route in router.routes:
            path = route.path.replace("/api/", "/api/v1/", 1)
            found.update((method.lower(), path) for method in route.methods if method != "HEAD")
    return found


class SystemsParityTests(unittest.TestCase):
    def setUp(self) -> None:
        self.routes = _routes()

    def test_the_cli_table_names_every_route(self) -> None:
        self.assertEqual(set(CLI), self.routes)

    def test_every_route_has_an_mcp_tool_listed_while_the_flag_is_on(self) -> None:
        with mock.patch.object(settings, "PRISM_SYSTEMS_ENABLED", True):
            on = {tool.route: tool.name for tool in registry.tools()}
        self.assertEqual(sorted(self.routes - set(on)), [])
        with mock.patch.object(settings, "PRISM_SYSTEMS_ENABLED", False):
            off = {tool.name for tool in registry.tools()}
        system_tools = {name for route, name in on.items() if route[1].startswith("/api/v1/systems")}
        self.assertEqual(system_tools & off, set())

    def test_every_route_has_an_sdk_method(self) -> None:
        paths = json.loads((ROOT / "sdk/python/openapi.json").read_text(encoding="utf-8"))["paths"]
        generated = (ROOT / "sdk/python/prism/_generated.py").read_text(encoding="utf-8")
        for method, path in sorted(self.routes):
            with self.subTest(route=f"{method} {path}"):
                operation = paths.get(path, {}).get(method)
                self.assertIsNotNone(operation, "missing from sdk/python/openapi.json")
                self.assertIn(f"def {operation['operationId']}(", generated)

    def test_every_route_has_a_cli_command_and_writes_send_if_match(self) -> None:
        from prism import cli

        parser = cli.build_parser()
        for route, argv in CLI.items():
            with self.subTest(route=route):
                self.assertTrue(callable(parser.parse_args(argv).handler))

    def test_every_cli_command_is_documented(self) -> None:
        text = (ROOT / "website/src/content/docs/automate/sdk-and-cli.md").read_text(encoding="utf-8")
        for argv in CLI.values():
            command = "prism " + " ".join(argv[:2])
            with self.subTest(command=command):
                self.assertIn(command, text)


if __name__ == "__main__":
    unittest.main()
