"""The power integrity agent tools over the Simulation Studio's real routes: facts, runs, sign-off, findings, what-ifs."""

from __future__ import annotations

import asyncio
import json
import unittest
from typing import Any
from unittest import mock
from urllib.parse import urlencode

from app.services.mcp import registry, tools, tools_pi, tools_pi_signoff  # noqa: F401 - registers the tools
from app.services.mcp.tools_pi_setup import edit_line
from support.asgi import request as _request
from support.postgres import requires_scratch_postgres
from test_sim_studio_api import PROJECT, _app
from test_sim_studio_signoff import dc_summary, finding, loop_summary, pi_summary
from test_sim_studio_signoff_api import SignoffBench


@requires_scratch_postgres("PI agent tool tests")
class PiToolsTest(SignoffBench):
    def call_tool(self, name: str, /, user: str = "designer", **arguments: Any) -> dict[str, Any]:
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
            query = urlencode({key: value for key, value in parts[1].items() if value is not None})
            status, raw = asyncio.run(route(None, tool.route[0], path, query, "Bearer t", parts[2] if len(parts) > 2 else None))
            body = json.loads(raw)
            result = {"structuredContent": body if isinstance(body, dict) else {"result": body}, "isError": status >= 300, "content": [{"type": "text", "text": raw.decode()}]}
        if result.get("isError"):
            return {"error": result["content"][0]["text"]}
        self.text = registry.present(tool, arguments, result)["content"][0]["text"]
        return result["structuredContent"]

    def setup(self) -> dict[str, Any]:
        return self.setups.read(PROJECT.id, self.setup_id)["document"]

    def test_a_tree_is_made_from_the_netlist_and_filled_in(self) -> None:
        made = self.call_tool("pi_create_setup", name="Full load")
        self.setup_id = made["setup_id"]
        self.assertEqual((made["tree"]["rails"], made["revision"]), (len(self.setup()["rails"]), self.setups.read(PROJECT.id, self.setup_id)["revision"]))
        self.assertRegex(self.text, r"\ntree: \d+ rails .*\nquestions: .*blocked:")
        self.call_tool("pi_readiness", user="viewer", setup_id=self.setup_id, need="answer")
        self.assertRegex(self.text, r"\nanswer\|loads/3v3-load\|pi_edit_power_tree\|")
        self.call_tool("pi_edit_power_tree", setup_id=self.setup_id, changes=["add load U1 +3V3"])
        self.call_tool("pi_readiness", user="viewer", setup_id=self.setup_id, question="droop")
        self.assertIn("answer|loads/ID/step|{amplitude_a,rise_time_s}|u1-3v3", self.text)
        done = self.call_tool("pi_set_facts", setup_id=self.setup_id, source="assumed", facts={
            "loads/u1-3v3": {"current_a": 0.4, "step": {"amplitude_a": 0.2, "rise_time_s": 5e-9}, "source": "datasheet", "note": "Table 5"},
            "limits/board_c": 105, "thermal_environment": {"medium": "air", "ambient_c": {"value": 35, "source": "user"}, "both": {
                "convection": {"kind": "natural", "orientation": "horizontal"}, "emissivity": {"value": 0.9, "source": "project", "note": "solder mask"}}}})
        self.assertEqual(done["changed"], ["loads/u1-3v3/current_a", "loads/u1-3v3/step", "limits/board_c", "thermal_environment",
                                           "thermal_environment/ambient_c", "thermal_environment/top/emissivity", "thermal_environment/bottom/emissivity"])
        load = next(item for item in self.setup()["loads"] if item["id"] == "u1-3v3")
        self.assertEqual((load["current_a"], load["step"]), (0.4, {"amplitude_a": 0.2, "rise_time_s": 5e-9}))
        self.assertEqual(self.setup()["provenance"]["loads/u1-3v3/step"], {"source": "datasheet", "note": "Table 5"})
        self.call_tool("pi_readiness", user="viewer", setup_id=self.setup_id, under="loads/u1")
        self.assertNotIn("/step", self.text)
        self.assertRegex(self.text, r"\nassumed: \d")
        self.call_tool("pi_power_tree", user="viewer", setup_id=self.setup_id, under="thermal")
        self.assertRegex(self.text, r"\|assumed ambient_c:user top/emissivity:project bottom/emissivity:project")

    def test_a_tree_is_made_by_hand(self) -> None:
        made = self.call_tool("pi_create_setup", name="By hand", start_from="nothing")
        self.assertEqual(set(made["tree"].values()), {0})
        self.call_tool("pi_power_candidates", user="viewer", kind="loads", match="u1")
        self.assertRegex(self.text, r"\+3V3\|U1")
        self.assertNotIn("rails", self.text)
        done = self.call_tool("pi_edit_power_tree", setup_id=made["setup_id"], source="project", changes=[
            "add source J1 +12V", "add converter U5 +12V +3V3 linear", "add load U1 +3V3"])
        self.assertEqual(done["changed"], ["rail:12v", "source:j1-12v", "rail:3v3", "converter:u5-3v3", "load:u1-3v3"])
        self.assertRegex(self.text, r"added: rail:12v .*load:u1-3v3")
        refused = self.call_tool("pi_edit_power_tree", setup_id=made["setup_id"], changes=["remove loads/u1-3v3", "add load U99 +3V3"])
        self.assertIn("U99 is not a part", refused["error"])
        self.assertEqual(len(self.setups.read(PROJECT.id, made["setup_id"])["document"]["loads"]), 1)

    def test_facts_pass_the_same_validation(self) -> None:
        enter = lambda source, **facts: self.call_tool("pi_set_facts", setup_id=self.setup_id, source=source, facts=facts)  # noqa: E731
        self.assertIn("current_a", enter("user", **{"loads/u1/current_a": -1})["error"])
        self.assertIn("no load", enter("user", **{"loads/nope/current_a": 1})["error"])
        self.assertIn("readiness proposes nothing", enter("user", **{"loads/u1/current_a": "accept"})["error"])
        self.assertEqual(self.setup()["loads"][0]["current_a"], 0.2)
        enter("assumed", **{"loads/u1,j2/current_a": 0.4, "part_facts/C1,C2": {"max_voltage_v": 25}})
        self.assertIn("set: 4", self.text)
        self.assertEqual([load["current_a"] for load in self.setup()["loads"]], [0.4, 0.4])
        self.assertIn("source", registry.tool_named("pi_set_facts").input_schema["required"])  # type: ignore[union-attr]

    def test_the_tree_reads_in_the_keys_facts_are_entered_by(self) -> None:
        self.call_tool("pi_set_facts", setup_id=self.setup_id, source="datasheet", facts={
            "components/C1,C2/model": {"capacitance_f": 1e-7, "esr_ohm": 0.02, "esl_h": 3e-10}, "loads/u1,j2/current_a": 0.4})
        self.call_tool("pi_power_tree", user="viewer", setup_id=self.setup_id)
        self.assertIn("\n12v|+12V|12\n", self.text)
        self.assertIn("\ncomponents/C1,C2/model|{capacitance_f:1e-07,dielectric:\"x7r\",esl_h:3e-10,esr_ohm:0.02}|datasheet\n", self.text)
        self.assertRegex(self.text, r"\nloads/(u1,j2|j2,u1)\|\{current_a:0.4\}\|datasheet\n")
        self.assertNotIn("main:", self.text)
        self.call_tool("pi_power_tree", user="viewer", setup_id=self.setup_id, under="loads/")
        self.assertNotIn("components/", self.text)
        self.assertNotIn("rails", self.text)

    def test_a_what_if_takes_the_same_facts_and_leaves_the_tree(self) -> None:
        parent, before = self.stored("z-3v3", pi_summary()), self.setup()
        out = self.call_tool("pi_what_if", run_id=parent, facts={"loads/u1/step": {"amplitude_a": 0.9, "rise_time_s": 2e-9}})
        document = self.runs.read(out["run_id"])["setup_document"]
        self.assertEqual(next(load for load in document["loads"] if load["id"] == "u1")["step"]["amplitude_a"], 0.9)
        self.assertEqual((out["parent_run_id"], self.setup()), (parent, before))
        self.assertIn("no load", self.call_tool("pi_what_if", run_id=parent, facts={"loads/u9/current_a": 1})["error"])

    def test_what_does_not_fit_is_refused_by_name_and_the_rest_is_entered(self) -> None:
        self.call_tool("pi_set_facts", setup_id=self.setup_id, source="user", facts={
            "loads/u1/current_a": 0.6, "loads/j2/step": {"amplitude_a": -1, "rise_time_s": 1e-9}, "loads/u9/current_a": 1})
        self.assertRegex(self.text, r"\nset: 1\nrefused 2\nloads/j2/step: .*loads/j2/step/amplitude_a: Input should be greater than 0")
        self.assertIn("\nloads/u9/current_a: ", self.text)
        self.assertEqual(self.setup()["loads"][0]["current_a"], 0.6)

    def test_a_load_that_draws_nothing_needs_no_step(self) -> None:
        self.call_tool("pi_set_facts", setup_id=self.setup_id, source="user", facts={"loads/j2/step": None, "loads/j2/current_a": 0})
        self.call_tool("pi_readiness", setup_id=self.setup_id, under="loads/")
        self.assertIn("missing: 0", self.text)
        impedance = next(item for item in self.setup()["analyses"] if item["id"] == "z-3v3")
        self.assertEqual([load["id"] for load in impedance["loads"]], ["u1"])

    def test_a_current_that_does_not_change_is_an_answer(self) -> None:
        steady = {"amplitude_a": 0}
        self.call_tool("pi_set_facts", setup_id=self.setup_id, source="user", facts={"loads/j2/step": steady})
        self.assertNotIn("step", self.setup()["loads"][1])
        report = self.call_tool("pi_readiness", setup_id=self.setup_id)
        self.assertNotIn("loads/j2/step", [item["key"] for item in report["missing"]])
        self.assertEqual({item["question"]: item["status"] for item in report["questions"]}["droop"], "ready")
        self.call_tool("pi_set_facts", setup_id=self.setup_id, source="user", facts={"loads/u1/step": steady})
        self.call_tool("pi_readiness", setup_id=self.setup_id)
        self.assertIn("3v3|decoupling droop|Nothing on this rail steps its current", self.text)

    def test_an_edit_answers_with_what_is_new_and_what_is_overloaded(self) -> None:
        converter = self.setup()["converters"][0]["id"]
        self.call_tool("pi_set_facts", setup_id=self.setup_id, source="user", facts={f"converters/{converter}/max_output_current_a": 0.5, "loads/u1/current_a": 0.7})
        self.assertRegex(self.text, r"\noverload: U5 has to give [\d.]+ A to 3v3; it is rated 0.5 A\.\n")
        self.call_tool("pi_edit_power_tree", setup_id=self.setup_id, changes=["remove j2", "remove loads/u1", "add load U1 +3V3"])
        self.assertIn("\nadded: load:u1-3v3\n", self.text)
        self.assertNotIn("overload", self.text)
        self.assertRegex(self.text, r"\nmissing: (answer|verdict):\d")

    def test_an_edit_is_a_line(self) -> None:
        self.assertEqual(edit_line('add converter U5 "/Power In/VBUS" +3V3 switching sense=R1'), {
            "op": "add", "kind": "converter", "part": "U5", "input_net": "/Power In/VBUS", "output_net": "+3V3", "type": "switching", "sense_at": "R1"})
        self.assertEqual(edit_line("add rail Net-(U5-FB) 0.85V dc=no"), {"op": "add", "kind": "rail", "net": "Net-(U5-FB)", "voltage_v": 0.85, "in_dc_drop": False})
        self.assertEqual(edit_line("change converter:u5 type=linear in=+5V"), {"op": "change", "element": "converter:u5", "type": "linear", "input_net": "+5V"})
        for line, said in (("add load U7", "write add load PART NET"), ("add load U7 /My Sheet/VDD", "quote a name with spaces"), ("move load:u7", "is none of"),
                           ("add rail VDD x", "not a voltage"), ('add load "U7', "No closing quotation"), ("", "is none of")):
            with self.subTest(line), self.assertRaisesRegex(ValueError, said):
                edit_line(line)

    def test_the_guide_explains_every_topic_it_lists(self) -> None:
        topics = [item["topic"] for item in self.call_tool("pi_fact_guide", user="viewer")["result"]]
        self.assertEqual(topics, registry.tool_named("pi_fact_guide").input_schema["properties"]["topics"]["items"]["enum"])  # type: ignore[union-attr]
        self.assertIn("cooling|", self.text)
        for topic in topics:
            self.call_tool("pi_fact_guide", user="viewer", topics=[topic])
            self.assertRegex(self.text, r'\nfacts: \{".*\}\n')

    def test_a_viewer_reads_and_writes_nothing(self) -> None:
        for name, arguments in (("pi_set_facts", {"facts": {"loads/u1/current_a": 1}, "source": "user"}),
                                ("pi_edit_power_tree", {"changes": ["remove load:u1"]}), ("pi_run", {})):
            with self.subTest(name):
                self.assertIn("error", self.call_tool(name, user="viewer", setup_id=self.setup_id, **arguments))
        self.assertEqual((self.queued, self.setup()["loads"][0]["current_a"]), ([], 0.2))
        for name in ("pi_create_setup", "pi_edit_power_tree", "pi_set_facts", "pi_run", "pi_try_capacitors"):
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
        self.assertEqual(report["state"], "fail")
        self.assertRegex(self.text, r"\nload:u1\|fail -0\.01 V")
        self.assertNotIn("rail:12v", self.text)
        self.assertRegex(self.text, r"\ndc\|done\|")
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
