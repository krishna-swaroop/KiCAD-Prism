"""The power integrity tools (p1 tooling design §7): routes, guards and shaping.

A stub ASGI app answers by method and path, so no database is needed.
"""

from __future__ import annotations

import asyncio
import json
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.services.mcp import invoke, registry  # noqa: E402
from app.services.mcp import tools as _tools  # noqa: E402,F401 - registers the tools

SETUP = "/api/v1/projects/p1/sim/a0/setups/sup_1"

RESULT = {
    "status": "succeeded",
    "summary": {
        "kind": "pi-ac", "band": {"f_min_hz": 3e4, "f_max_hz": 2e9}, "extraction": {"key": "k", "cached": True, "ports": 3},
        "loads": [{"id": "ic1", "part": "IC1", "rail": "1v1", "worst_margin_db": -6.9, "verdict": "fail"}],
        "parts": [
            {"part": "C1", "site": "C1", "if_removed": [{"load": "ic1", "worst_margin_db": -7.1}]},
            {"part": "C13", "site": "C13", "derates": True, "if_removed": [{"load": "ic1", "worst_margin_db": -9.0}]},
        ],
        "modes": [], "couplings": [],
        "findings": [
            {"kind": "over_target", "severity": "fail", "load": "ic1", "objects": ["ic1"]},
            {"kind": "anti_resonance", "severity": "warn", "load": "ic1", "objects": ["C1", "C13"]},
        ],
    },
    "fields": [{"id": "z-ic1", "values": {"re": [1.0] * 160}}],
}


def record(revision: int, analyses: list | None = None) -> dict:
    return {"setup_id": "sup_1", "revision": revision, "setup": {
        "rails": [{"id": "1v1", "net": "main:+1V1", "voltage_v": 1.1}], "sources": [], "loads": [], "converters": [],
        "components": {"main:C1": {"source": "override", "model": {"kind": "capacitor", "ac": {"kind": "rlc"}}},
                       "main:R1": {"source": "override", "model": {"kind": "resistor"}}},
        "analyses": analyses or [{"id": "dc", "kind": "dc-drop", "rails": []}],
    }}


class Routes:
    """Answers each (method, path) from a table and records what it was sent."""

    def __init__(self, answers: dict) -> None:
        self.answers = answers
        self.seen: list[dict] = []

    async def __call__(self, scope, receive, send) -> None:
        message = await receive()
        headers = dict(scope["headers"])
        self.seen.append({"method": scope["method"], "path": scope["path"], "if_match": headers.get(b"if-match", b"").decode(),
                          "body": json.loads(message["body"]) if message["body"] else None})
        status, body = self.answers[(scope["method"], scope["path"])]
        await send({"type": "http.response.start", "status": status, "headers": [(b"content-type", b"application/json")]})
        await send({"type": "http.response.body", "body": json.dumps(body).encode()})


def call(app: Routes, name: str, arguments: dict) -> dict:
    tool = registry.tool_named(name)
    return registry.present(tool, arguments, asyncio.run(invoke.call_tool(app, tool, arguments, authorization="Bearer t")))


class PiToolsTest(unittest.TestCase):
    def test_results_give_verdicts_and_costly_parts_not_curves(self) -> None:
        app = Routes({("GET", "/api/v1/projects/p1/sim/a0/runs/run_1/result"): (200, RESULT)})
        out = call(app, "pi_results", {"project_id": "p1", "run_id": "run_1"})["structuredContent"]
        self.assertNotIn("fields", out)
        self.assertEqual(out["findings"], 2)
        parts = out["loads"][0]["parts"]
        self.assertEqual([p["part"] for p in parts], ["C13", "C1"])
        self.assertAlmostEqual(parts[0]["removed_delta_db"], -2.1)

    def test_findings_filter_by_severity(self) -> None:
        app = Routes({("GET", "/api/v1/projects/p1/sim/a0/runs/run_1/result"): (200, RESULT)})
        out = call(app, "pi_findings", {"project_id": "p1", "run_id": "run_1", "severity": "warn"})["structuredContent"]
        self.assertEqual([f["kind"] for f in out["findings"]], ["anti_resonance"])

    def test_power_tree_lists_parts_with_ac_models(self) -> None:
        app = Routes({("GET", SETUP): (200, record(4))})
        out = call(app, "pi_power_tree", {"project_id": "p1", "setup_id": "sup_1"})["structuredContent"]
        self.assertEqual((out["revision"], list(out["parts"])), (4, ["main:C1"]))

    def test_update_patches_at_the_revision_read(self) -> None:
        app = Routes({("PATCH", SETUP): (200, record(5))})
        ops = [{"op": "replace", "path": "/components/main:C1/model/ac/capacitance_f", "value": 1e-6}]
        out = call(app, "pi_update_power_tree", {"project_id": "p1", "setup_id": "sup_1", "revision": 4, "operations": ops})
        self.assertEqual(out["structuredContent"], {"setup_id": "sup_1", "revision": 5})
        self.assertEqual((app.seen[0]["if_match"], app.seen[0]["body"]), ('"simsetup:sup_1:4"', ops))

    def test_run_refreshes_the_checks_then_queues_the_rails_asked_for(self) -> None:
        checks = [{"id": "z-1v1", "kind": "pi-ac", "rails": ["1v1"], "loads": []},
                  {"id": "z-3v3", "kind": "pi-ac", "rails": ["3v3"], "loads": []}]
        app = Routes({
            ("GET", SETUP): (200, record(4)),
            ("POST", f"{SETUP}/pi-ac"): (200, record(5, checks)),
            ("POST", f"{SETUP}/submit"): (202, {"run_id": "run_9", "status": "queued"}),
        })
        out = call(app, "pi_run", {"project_id": "p1", "setup_id": "sup_1", "rails": ["3v3"]})["structuredContent"]
        self.assertEqual(out["runs"], [{"rail": "3v3", "analysis_id": "z-3v3", "run_id": "run_9", "status": "queued"}])
        self.assertEqual([(s["method"], s["if_match"]) for s in app.seen],
                         [("GET", ""), ("POST", '"simsetup:sup_1:4"'), ("POST", '"simsetup:sup_1:5"')])
        self.assertEqual(app.seen[2]["body"], {"analysis_id": "z-3v3"})

    def test_a_refused_refresh_is_the_route_error(self) -> None:
        app = Routes({("GET", SETUP): (200, record(4)),
                      ("POST", f"{SETUP}/pi-ac"): (412, {"code": "precondition_failed", "detail": "stale"})})
        out = call(app, "pi_run", {"project_id": "p1", "setup_id": "sup_1"})
        self.assertTrue(out["isError"])
        self.assertEqual(out["structuredContent"]["error"]["status"], 412)


if __name__ == "__main__":
    unittest.main()
