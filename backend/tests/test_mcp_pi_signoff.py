"""The power integrity agent tools over the Simulation Studio's real routes: facts, runs, sign-off, findings, what-ifs."""

from __future__ import annotations

import asyncio
import json
import unittest
from typing import Any
from unittest import mock

from app.services.mcp import registry, tools, tools_pi, tools_pi_signoff  # noqa: F401 - registers the tools
from support.asgi import request as _request
from support.postgres import requires_scratch_postgres
from test_sim_studio_api import PROJECT, _app
from test_sim_studio_signoff import dc_summary, finding, loop_summary, pi_summary
from test_sim_studio_signoff_api import SignoffBench


@requires_scratch_postgres("PI agent tool tests")
class PiToolsTest(SignoffBench):
    def call_tool(self, name: str, user: str = "designer", **arguments: Any) -> dict[str, Any]:
        """The structured answer (or the refusal's text) of a tool called as ``user``."""

        async def route(app: Any, method: str, path: str, query: str, authorization: str, body: Any, *, if_match: str | None = None) -> tuple[int, bytes]:
            headers = {"If-Match": if_match} if if_match else {}
            response = await asyncio.to_thread(
                lambda: _request(_app(), method.upper(), path.replace("/api/v1", "/api", 1), body=body, headers=headers, user=user))
            return response.status, response.text.encode("utf-8")

        tool = registry.tool_named(name)
        assert tool is not None
        arguments = {"project_id": PROJECT.id, **arguments}
        if tool.execute is not None:
            result = asyncio.run(tool.execute(None, arguments, "Bearer t", route))
        else:
            parts = tool.args(arguments)
            path = tool.route[1].format(**parts[0])
            status, raw = asyncio.run(route(None, tool.route[0], path, "", "Bearer t", parts[2] if len(parts) > 2 else None))
            body = json.loads(raw)
            result = {"structuredContent": body if isinstance(body, dict) else {"result": body}, "isError": status >= 300, "content": [{"type": "text", "text": raw.decode()}]}
            result = {"pi_readiness": tools_pi_signoff._present_readiness, "pi_signoff": tools_pi_signoff._present_signoff}[name](arguments, result)
        if result.get("isError"):
            return {"error": result["content"][0]["text"]}
        return result["structuredContent"]

    def setup(self) -> dict[str, Any]:
        return self.setups.read(PROJECT.id, self.setup_id)["document"]

    def test_readiness_names_a_fact_and_set_fact_enters_it(self) -> None:
        self.edit({"op": "remove", "path": "/loads/0/step"})
        report = self.call_tool("pi_readiness", user="viewer", setup_id=self.setup_id, question="droop")
        item = next(item for item in report["missing"] if item["key"] == "loads/u1/step")
        self.assertIn("amplitude_a[A]", item["values"])
        short = self.call_tool("pi_set_fact", setup_id=self.setup_id, key="loads/u1/step", values={"amplitude_a": 0.2}, source="datasheet")
        self.assertIn("rise_time_s", short["error"])
        wrong = self.call_tool("pi_set_fact", setup_id=self.setup_id, key="loads/u1/step", values={"amps": 1}, source="datasheet")
        self.assertIn("does not take amps", wrong["error"])
        done = self.call_tool("pi_set_fact", setup_id=self.setup_id, key="loads/u1/step", values={"amplitude_a": 0.2, "rise_time_s": 5e-9},
                              source="datasheet", note="Table 5")
        self.assertEqual(done["key"], "loads/u1/step", done)
        self.assertEqual(self.setup()["loads"][0]["step"], {"amplitude_a": 0.2, "rise_time_s": 5e-9})
        self.assertEqual(self.setup()["provenance"]["loads/u1/step"], {"source": "datasheet", "note": "Table 5"})

    def test_set_fact_changes_a_stated_fact_through_the_same_validation(self) -> None:
        done = self.call_tool("pi_set_fact", setup_id=self.setup_id, key="loads/u1/current_a", values={"current_a": 0.4}, source="assumed")
        self.assertEqual((self.setup()["loads"][0]["current_a"], done["source"]), (0.4, "assumed"))
        self.assertIn("error", self.call_tool("pi_set_fact", setup_id=self.setup_id, key="loads/u1/current_a", values={"current_a": -1}, source="user"))
        self.assertIn("states no", self.call_tool("pi_set_fact", setup_id=self.setup_id, key="loads/nope/current_a", values={"current_a": 1}, source="user")["error"])
        self.assertEqual(self.setup()["loads"][0]["current_a"], 0.4)

    def test_a_viewer_reads_and_writes_nothing(self) -> None:
        for name, arguments in (("pi_set_fact", {"key": "loads/u1/current_a", "values": {"current_a": 1}, "source": "user"}), ("pi_run", {})):
            with self.subTest(name):
                self.assertIn("error", self.call_tool(name, user="viewer", setup_id=self.setup_id, **arguments))
        self.assertEqual((self.queued, self.setup()["loads"][0]["current_a"]), ([], 0.2))
        for name in ("pi_set_fact", "pi_run", "pi_try_capacitors"):
            self.assertEqual(registry.tool_named(name).action, "design")  # type: ignore[union-attr]

    def test_run_one_or_everything_that_is_needed(self) -> None:
        self.stored("dc", dc_summary())
        one = self.call_tool("pi_run", setup_id=self.setup_id, analysis_id="z-3v3")
        self.assertEqual([item["analysis_id"] for item in one["started"]], ["z-3v3"])
        rest = self.call_tool("pi_run", setup_id=self.setup_id)
        self.assertEqual(rest["current"], ["dc"])
        self.assertIn("Already queued or running.", [item["reason"] for item in rest["skipped"]])
        self.assertIn("droop-3v3", [item["analysis_id"] for item in rest["started"]])

    def test_signoff_findings_and_evidence(self) -> None:
        self.stored("dc", dc_summary(-0.01, findings=[finding("rail-over-drop", "fail", -10, rail="3v3", load="u1"), finding("neck", "warn", 4, rail="12v")],
                                     budgets=[{"rail": "3v3", "load": "u1", "items": [{"kind": "via", "drop_v": 0.05}]}]))
        self.stored("z-3v3", pi_summary(findings=[{"kind": "anti_resonance", "severity": "warn", "load": "u1", "margin_db": 1.0, "objects": []}]))
        report = self.call_tool("pi_signoff", user="viewer", setup_id=self.setup_id, rail="3v3")
        self.assertEqual({row["row"] for row in report["checks"]}, {"rail:3v3", "load:u1", "load:j2"})
        self.assertEqual((report["state"], report["findings"]), ("fail", {"fail": 1, "warn": 2, "info": 0}))
        listed = lambda **filters: [item["kind"] for item in self.call_tool("pi_findings", user="viewer", setup_id=self.setup_id, **filters)["findings"]]  # noqa: E731
        self.assertEqual(listed(), ["rail-over-drop", "neck", "anti_resonance"])
        self.assertEqual((listed(rail="12v"), listed(check="impedance"), listed(severity="fail")), (["neck"], ["anti_resonance"], ["rail-over-drop"]))
        first = self.call_tool("pi_findings", setup_id=self.setup_id, severity="fail")["findings"][0]["id"]
        proof = self.call_tool("pi_finding", user="viewer", setup_id=self.setup_id, finding_id=first)
        self.assertEqual((proof["evidence"]["load"]["margin_v"], proof["evidence"]["budget"][0]["kind"]), (-0.01, "via"))
        self.assertEqual(tools_pi.readable({"met": False, "c_f": 1e-7, "idle": False, "v": 3.3}), {"met": "no", "c_f": "1e-07", "idle": False, "v": 3.3})
        self.assertIn("error", self.call_tool("pi_finding", setup_id=self.setup_id, finding_id="nope"))

    def test_a_converters_loop_reads_like_any_result(self) -> None:
        summary = loop_summary("u5", findings=[finding("idle-capacitor", "info", objects=["main:C4"])])
        summary["converters"][0]["capacitors"][0]["shares"] = [{"f_hz": 5e5, "percent": 60.0, "phase_deg": 0.0}, {"f_hz": 5e6, "percent": 104.0, "phase_deg": 0.0}]
        shaped = tools_pi._loop_result(summary)
        self.assertEqual((shaped["loops"][0]["inductance_h"], shaped["findings"]), (1e-9, 1))
        self.assertEqual((shaped["capacitors"][0]["component"], shaped["capacitors"][0]["highest_share_pct"]), ("main:C4", 104.0))
        self.assertEqual(tools_pi._VIEWS[tools_pi_signoff._KIND_OF["converter-layout"]], "converter-layout")
        evidence = tools_pi_signoff._evidence(summary, {"load": "u5", "objects": ["main:C4"]})
        self.assertEqual(evidence["loop"]["converter"], "u5")

    def test_trying_capacitors_returns_the_score_and_leaves_the_tree(self) -> None:
        parent = self.stored("caps-3v3", pi_summary("decoupling", 6.0))
        before = self.setup()

        async def finish(app: Any, path: str, *_args: Any) -> tuple[dict[str, Any], None]:
            run_id = path.rpartition("/")[2]
            document = self.runs.read(run_id)["setup_document"]
            self.assertEqual(next(item for item in document["analyses"] if item["id"] == "caps-3v3")["settings"]["changes"], [{"site": "C1"}])
            self.runs.update(run_id, status="succeeded", result={"summary": pi_summary("decoupling", 2.0)})
            return self.runs.read(run_id), None

        with mock.patch.object(tools_pi_signoff, "_finished", finish):
            out = self.call_tool("pi_try_capacitors", run_id=parent, changes=[{"site": "C1"}])
        self.assertEqual((out["score_before"]["worst_margin_db"], out["score"]["worst_margin_db"], out["changes"]), (6.0, 2.0, "C1 removed"))
        self.assertEqual(self.setup(), before)
        with mock.patch.object(tools_pi_signoff, "WAIT_SECONDS", 0.0):
            waiting = self.call_tool("pi_try_capacitors", run_id=parent, changes=[{"site": "C1"}])
        self.assertIn("pi_results", waiting["next"])
        other = self.stored("dc", dc_summary())
        self.assertIn("not a decoupling run", self.call_tool("pi_try_capacitors", run_id=other, changes=[{"site": "C1"}])["error"])


if __name__ == "__main__":
    unittest.main()
