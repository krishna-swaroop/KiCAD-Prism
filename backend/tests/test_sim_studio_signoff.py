"""Sign-off: every state, staleness by what an analysis reads, ranking, comparison and Run all's plan."""

from __future__ import annotations

import copy
import datetime
import unittest
from typing import Any

from app.sim_studio import concerns, derivation, power_tree, readiness, run_all, signoff, signoff_compare
from app.sim_studio.signoff_checks import NO_LIMIT
from app.sim_studio.signoff_models import Check, Side, SignoffReport
from test_sim_studio_tree import ENVIRONMENT, buck_board, small_board, small_setup

NOW = signoff.BoardVersion("c1", "copper-1")


def full_setup() -> dict[str, Any]:
    """The small board with every fact its checks need."""

    document = {**small_setup(), "thermal_environment": copy.deepcopy(ENVIRONMENT),
                "limits": {"current_density_a_per_mm2": 30.0, "via_current_a": 1.0, "board_c": 85.0}}
    for rail in document["rails"]:
        rail |= {"tolerance_pct": 5, "limits": {"ripple_pct": 3}}
    document["loads"][0]["step"] = document["loads"][1]["step"] = {"amplitude_a": 0.1, "rise_time_s": 1e-8}
    document["loads"][1]["current_a"] = 0.01
    document["converters"][0]["input_step"] = {"amplitude_a": 0.1, "rise_time_s": 1e-5}
    model = {"kind": "capacitor", "ac": {"kind": "rlc", "capacitance_f": 1e-7, "esr_ohm": 0.01, "esl_h": 3e-10, "dielectric": "x7r"}}
    document["components"] = {ref: {"source": "override", "model": copy.deepcopy(model)} for ref in ("main:C1", "main:C2", "main:C3")}
    document["components"] |= {ref: {"source": "override", "model": {"kind": "regulator", "ac": {"kind": "vrm", "phases": [
        {"percent": 100, "r0_ohm": 0.01, "l_out_h": 1e-7, "r_flat_ohm": 0.01, "l_skew_h": 1e-9}]}}} for ref in ("main:J1", "main:U5")}
    document["part_facts"] = {
        **{ref: {"max_voltage_v": 6.3, "max_ripple_current_a": 1.0} for ref in ("main:C1", "main:C2", "main:C3")},
        "main:U1": {"dissipation_w": 0.4, "max_case_c": 85.0}, "main:J2": {"dissipation_w": 0, "max_current_a": 1.0},
        "main:U5": {"dissipation_w": 1.7, "max_case_c": 85.0}, "main:J1": {"max_current_a": 1.0},
    }
    document["converters"][0]["max_output_current_a"] = 1.0
    return derivation.derive(document, small_board())


def dc_summary(margin: float = 0.05, **checks: Any) -> dict[str, Any]:
    def load(ident: str, value: float) -> dict[str, Any]:
        return {"load": ident, "limit_drop_v": 0.1, "margin_v": value, "verdict": "pass" if value >= 0 else "fail"}

    return {"kind": "dc-drop", "converters": [], "checks": {
        "loads": [load("u5", 0.08), load("u1", margin), load("j2", 0.09)], "hot_spots": [], "vias": [], "findings": [], **checks}}


def pi_summary(kind: str = "pi-ac", margin: float = 6.0, **more: Any) -> dict[str, Any]:
    verdict = "pass" if margin >= 0 else "fail"
    loads = [{"id": ident, "part": part, "rail": "3v3", "worst_margin_db": margin + position, "verdict": verdict}
             for position, (ident, part) in enumerate((("u1", "U1"), ("j2", "J2")))]
    score = {"score": {"met": margin >= 0, "worst_margin_db": margin, "worst_load": "u1"}} if kind == "decoupling" else {}
    return {"kind": kind, "band": {"f_min_hz": 1e4, "f_max_hz": 1e9}, "loads": loads, "findings": [], **score, **more}


def droop_summary(margin: float = 0.02, **more: Any) -> dict[str, Any]:
    loads = [{"id": ident, "part": part, "rail": "3v3", "step": {"droop_v": 0.05, "overshoot_v": 0.01, "margin_v": margin},
              "verdict": "pass" if margin >= 0 else "fail"} for ident, part in (("u1", "U1"), ("j2", "J2"))]
    return {"kind": "pdn-transient", "loads": loads, "capacitors": [], "fit": {"passive": True}, "findings": [], **more}


def thermal_summary(margin: float = 20.0, balance: float = 1e-9) -> dict[str, Any]:
    parts = [{"component": ref, "margin_k": margin, "verdict": "pass" if margin >= 0 else "fail"} for ref in ("main:U1", "main:U5")]
    return {"kind": "thermal", "max_temperature_c": 60.0, "ambient_c": 25.0, "components": parts, "findings": [],
            "energy_balance": {"relative_error": balance}, "coupling": {"converged": True}}


def loop_summary(*converters: str, findings: list[dict[str, Any]] | None = None) -> dict[str, Any]:
    def capacitor(ref: str) -> dict[str, Any]:
        return {"component": ref, "distance_m": 1e-3, "inductance_h": 1e-9, "resistance_ohm": 1e-3, "modelled": True, "shares": []}

    return {"kind": "loop-inductance", "findings": findings or [],
            "loops": [{"loop": ident, "dc_resistance_ohm": 1e-3, "low_frequency_inductance_h": 2e-9, "high_frequency_inductance_h": 1e-9} for ident in converters],
            "converters": [{"loop": ident, "converter": ident, "topology": "buck", "hot_net": "main:+12V", "switch_net": "main:SW", "return_net": "main:GND",
                            "parts": [], "capacitors": [capacitor("main:C4")], "shares_with_parts": True, "impedance": [], "cell_m": 1e-4, "branches": 10}
                           for ident in converters]}


def finding(kind: str, severity: str, margin: float | None = None, **more: Any) -> dict[str, Any]:
    return {"check": "dc", "kind": kind, "severity": severity, "text": f"{kind}.", "objects": [], "fixes": [],
            **({"margin_pct": margin} if margin is not None else {}), **more}


SUMMARIES = {"dc": dc_summary(), "z-3v3": pi_summary(), "caps-3v3": pi_summary("decoupling"), "droop-3v3": droop_summary(), "thermal": thermal_summary()}


def on_the_input(summary: dict[str, Any]) -> dict[str, Any]:
    """A rail summary as the 12 V rail has it, where only the regulator draws."""

    return {**summary, "loads": [{**summary["loads"][0], "id": "u5", "part": "U5", "rail": "12v"}]}


SUMMARIES |= {name.replace("3v3", "12v"): on_the_input(item) for name, item in SUMMARIES.items() if name.endswith("3v3")}


class Bench(unittest.TestCase):
    """A setup, its board and its runs; ``run`` puts one in front of the others."""

    def setUp(self) -> None:
        self.board = small_board()
        self.document = full_setup()
        self.runs: list[dict[str, Any]] = []
        self.now = NOW

    def run_of(self, analysis: str, summary: dict[str, Any] | None = None, status: str = "succeeded", **more: Any) -> dict[str, Any]:
        row = {"run_id": f"run_{len(self.runs)}", "analysis_id": analysis, "status": status, "setup_revision": 1,
               "setup_document": copy.deepcopy(self.document), "source_commit": "c1", "solved_commit": "c1", "geometry": "copper-1",
               "result": {"summary": copy.deepcopy(summary)} if summary else None, "message": more.pop("message", ""),
               "updated_at": datetime.datetime(2026, 12, 23, 12, 0), **more}
        self.runs.insert(0, row)
        return row

    def run_everything(self) -> None:
        for name, summary in SUMMARIES.items():
            self.run_of(name, summary)

    def readiness(self) -> readiness.SetupReadiness:
        return readiness.read(self.document, self.board, power_tree.infer(self.board).document(), setup_id="sup", revision=2, etag='"e"')

    def report(self) -> SignoffReport:
        return signoff.read(self.document, self.board, self.readiness(), self.runs, self.now)

    def check(self, node: str, question: str, report: SignoffReport | None = None) -> Check:
        row = next(row for row in (report or self.report()).rows if row.node == node)
        return next(check for check in row.checks if check.question == question)


class StatesTest(Bench):
    def test_a_board_whose_every_check_passes_passes(self) -> None:
        self.run_everything()
        report = self.report()
        self.assertEqual({row.node: {check.question: check.state for check in row.checks if check.state not in ("pass", "off")} for row in report.rows},
                         {row.node: {} for row in report.rows})
        self.assertEqual(report.state, "pass")

    def test_nothing_ran(self) -> None:
        report = self.report()
        self.assertEqual(self.check("rail:3v3", "dc-drop", report).state, "not_run")
        self.assertNotIn("pass", report.counts)
        self.assertNotEqual(report.state, "pass")

    def test_every_check_passes(self) -> None:
        self.run_everything()
        report = self.report()
        for question in ("dc-drop", "impedance", "decoupling", "droop"):
            with self.subTest(question):
                self.assertEqual((self.check("rail:3v3", question, report).state, self.check("load:u1", question, report).state), ("pass", "pass"))
        self.assertEqual([self.check(node, "thermal", report).state for node in ("board", "load:u1", "converter:u5")], ["pass"] * 3)
        self.assertEqual(self.check("load:j2", "thermal", report).state, "off")  # gives off no heat
        worst = self.check("rail:3v3", "dc-drop", report)
        self.assertEqual((worst.margin.of, worst.margin.value, worst.margin.pct, worst.run_id), ("U1 on +3V3", 0.05, 50.0, "run_0"))  # type: ignore[union-attr]

    def test_a_part_that_only_gets_too_hot_on_the_way_fails(self) -> None:
        peak = {"component": "main:U1", "margin_k": -3.0, "verdict": "fail"}
        self.run_of("thermal", {**thermal_summary(), "over_time": {"board": {"max_temperature_c": 1000.0}, "components": [peak]}})
        report = self.report()
        found = [self.check(node, "thermal", report) for node in ("board", "load:u1", "converter:u5")]
        self.assertEqual([item.state for item in found], ["fail", "fail", "pass"])
        self.assertEqual(found[1].margin.value, -3.0)  # type: ignore[union-attr]

    def test_a_failure_names_its_finding_and_decides_the_report(self) -> None:
        self.run_everything()
        problem = finding("rail-over-drop", "fail", -20, rail="3v3", load="u1")
        self.run_of("dc", dc_summary(-0.02, findings=[finding("note", "info", rail="3v3"), problem]))
        report = self.report()
        found = self.check("rail:3v3", "dc-drop", report)
        self.assertEqual((found.state, found.margin.value, report.state), ("fail", -0.02, "fail"))  # type: ignore[union-attr]
        self.assertEqual(next(item for item in report.findings if item.id == found.finding).kind, "rail-over-drop")
        self.assertEqual(self.check("load:j2", "dc-drop", report).state, "pass")

    def test_a_missing_limit_is_never_a_pass(self) -> None:
        self.run_everything()
        for path in ("tolerance_pct", "limits"):
            self.document["rails"][1].pop(path)
        for run in self.runs:  # the runs read the same setup, so they are not out of date
            run["setup_document"] = copy.deepcopy(self.document)
        report = self.report()
        for question in ("dc-drop", "impedance", "decoupling", "droop"):
            with self.subTest(question):
                found = self.check("rail:3v3", question, report)
                self.assertEqual(found.state, "not_judged")
                self.assertTrue(found.missing and found.reason)
        self.assertTrue({name for name in self.check("rail:3v3", "dc-drop", report).missing} <= {fact.key for fact in self.readiness().missing})
        self.assertNotEqual(report.state, "pass")

    def test_a_dc_result_from_before_the_checks_judges_nothing_and_runs_again(self) -> None:
        self.run_everything()
        old = dc_summary()
        del old["checks"]
        self.run_of("dc", old)
        found = self.check("rail:3v3", "dc-drop")
        self.assertEqual((found.state, found.verdict, "Run it again" in found.reason), ("not_judged", None, True))  # type: ignore[operator]
        self.assertIn("dc", [item.analysis["id"] for item in signoff.answers(self.document, self.runs, NOW, self.board) if item.needs_run])

    def test_a_load_without_a_result_or_verdict_is_not_judged(self) -> None:
        for name, loads in (("absent", dc_summary()["checks"]["loads"][:2]), ("bare", [*dc_summary()["checks"]["loads"][:2], {"load": "j2", "verdict": "unjudged"}])):
            with self.subTest(name):
                self.runs = []
                self.run_of("dc", dc_summary(loads=loads))
                self.assertEqual(self.check("rail:3v3", "dc-drop").state, "not_judged")

    def test_doubts_about_a_result_keep_it_from_passing_but_not_from_failing(self) -> None:
        cases: list[tuple[str, dict[str, Any], str, str]] = [
            ("droop-3v3", droop_summary(fit={"passive": False}), "rail:3v3", "droop"),
            ("thermal", thermal_summary(balance=0.1), "load:u1", "thermal"),
            ("dc", {**dc_summary(), "converters": [{"converter": "u5", "converged": False}]}, "rail:3v3", "dc-drop"),
            ("z-3v3", pi_summary(band={"f_min_hz": 1e4, "f_max_hz": 1e6}, loads=[
                {"id": ident, "rail": "3v3", "worst_margin_db": 3, "verdict": "pass", "tree_target": {"f_max_hz": 1e8}} for ident in ("u1", "j2")]),
             "rail:3v3", "impedance"),
        ]
        for analysis, summary, node, question in cases:
            with self.subTest(analysis):
                self.runs = []
                self.run_of(analysis, summary)
                self.assertEqual(self.check(node, question).state, "not_judged")
        self.run_of("droop-3v3", droop_summary(-0.01, fit={"passive": False}))
        self.assertEqual(self.check("rail:3v3", "droop").state, "fail")

    def test_a_target_missed_only_where_an_unmodelled_regulator_decides_is_not_judged(self) -> None:
        self.run_everything()
        summary = pi_summary(findings=[{"check": "impedance", "kind": "unmodelled_regulator", "severity": "warn", "objects": ["U5"]}])
        summary["loads"][0] |= {"verdict": "unjudged", "tree_target": {"z_ohm": 1.0, "f_max_hz": 1e8}}
        self.run_of("z-3v3", summary)
        check = self.check("rail:3v3", "impedance")
        self.assertEqual((check.state, check.reason),
                         ("not_judged", "The regulator U5 has no output impedance, so the low frequencies it decides are not judged."))

    def test_a_finding_that_names_only_a_net_belongs_to_its_rail(self) -> None:
        summary = dc_summary(findings=[finding("neck", "warn", 5.0, objects=["main:+12V"])])
        for load, rail in zip(summary["checks"]["loads"], ("12v", "3v3", "3v3")):
            load["rail"] = rail
        self.run_of("dc", summary | {"loads": [{"load": "u1", "rail": "3v3"}]})
        found = next(item for item in self.report().findings if item.kind == "neck")
        self.assertEqual(found.rail, "12v")

    def test_findings_of_a_question_that_does_not_apply_are_left_out(self) -> None:
        missed = finding("over_target", "fail", -5.0, load="u5", rail="12v")
        self.run_of("z-12v", on_the_input(pi_summary(findings=[missed])))
        self.assertIn("over_target", {item.kind for item in self.report().findings})
        del self.board.pad_nets["J1.2"]  # its source has no pad on ground, and U5's current changes slowly
        self.assertNotIn("over_target", {item.kind for item in self.report().findings})

    def test_a_board_that_is_too_hot_does_not_fail_the_part_that_heats_it(self) -> None:
        hot = finding("board-too-hot", "fail", -20.0, check="thermal", objects=["main:U5"])
        self.run_of("thermal", {**thermal_summary(), "max_temperature_c": 110.0, "findings": [hot]})
        self.assertEqual([self.check(node, "thermal").state for node in ("board", "converter:u5")], ["fail", "pass"])

    def test_a_failing_finding_outweighs_a_met_target(self) -> None:
        rated = {**finding("over-rated-voltage", "fail"), "check": "decoupling", "objects": ["main:C1"]}
        self.run_of("caps-3v3", pi_summary("decoupling", findings=[rated]))
        self.assertEqual(self.check("rail:3v3", "decoupling").state, "fail")

    def test_a_proposal_says_nothing_about_the_board(self) -> None:
        caps = next(item for item in self.document["analyses"] if item["id"] == "caps-3v3")
        caps["settings"] = {"changes": [{"site": "C1"}]}
        self.run_of("caps-3v3", pi_summary("decoupling"))
        self.assertEqual(self.check("rail:3v3", "decoupling").state, "not_judged")

    def test_running_and_failed_runs(self) -> None:
        self.run_everything()
        self.run_of("dc", status="failed", message="The mesh is too large.")
        found = self.check("rail:3v3", "dc-drop")
        self.assertEqual((found.state, found.reason), ("failed", "The mesh is too large."))
        self.run_of("dc", status="queued")
        found = self.check("rail:3v3", "dc-drop")
        self.assertEqual((found.state, found.verdict), ("running", "pass"))  # the last result is still shown

    def test_a_failure_whose_cause_was_edited_since_is_not_reported(self) -> None:
        self.run_of("dc", status="failed", message="No.")
        self.document["loads"][0]["current_a"] = 0.1
        self.assertEqual(self.check("rail:3v3", "dc-drop").state, "not_run")

    def test_a_rating_below_the_rail_fails_without_a_run(self) -> None:
        self.run_everything()
        self.document["part_facts"]["main:C1"]["max_voltage_v"] = 3.4  # 3.3 V + 5 % is more
        report = self.report()
        self.assertEqual((report.state, report.findings[0].kind, report.findings[0].run_id), ("fail", "over-rated-voltage", None))


    def test_a_converter_over_its_rating_fails_its_rail_and_its_temperature(self) -> None:
        self.run_everything()
        over = finding("converter-over-rated", "fail", -100.0, rail="3v3", objects=["main:U5"])
        self.run_of("dc", dc_summary(findings=[over]))
        self.run_of("thermal", {**thermal_summary(), "findings": [over]})
        self.assertEqual(self.check("rail:3v3", "dc-drop").state, "fail")
        self.assertEqual(self.check("rail:12v", "dc-drop").state, "pass")
        self.assertEqual(self.check("converter:u5", "thermal").state, "fail")
        self.document["converters"][0]["max_output_current_a"] = 3.0
        self.assertEqual(self.check("rail:3v3", "dc-drop").state, "stale")
        del self.document["converters"][0]["max_output_current_a"]
        missing = next(fact for fact in self.readiness().missing if fact.key == "converters/u5/max_output_current_a")
        self.assertEqual((missing.node, [need.question for need in missing.needed_for]), ("converter:u5", ["sign-off"]))


class ConverterLayoutTest(Bench):
    """A loop is solved, and judged only against a limit the tree gives."""

    def setUp(self) -> None:
        super().setUp()
        self.board = buck_board()
        document = full_setup()
        document["converters"][0] |= {"kind": "switching", "efficiency": 0.9, "switching_hz": 5e5}
        document["components"]["main:C4"] = copy.deepcopy(document["components"]["main:C1"])
        document["part_facts"]["main:C4"] = {"max_voltage_v": 25.0, "max_ripple_current_a": 1.0}
        self.document = derivation.derive(document, self.board)

    def run_everything(self) -> None:
        super().run_everything()
        self.run_of("z-12v", pi_summary(loads=[]))

    def loop(self) -> Check:
        return self.check("converter:u5", "converter-layout")

    def test_a_solved_loop_is_not_judged_and_does_not_hold_back_the_board(self) -> None:
        self.run_everything()
        self.assertEqual((self.loop().state, self.report().counts.get("not_run")), ("not_run", 1))
        before = {**self.report().counts}
        self.run_of("loops", loop_summary("u5"))
        report = self.report()
        self.assertEqual((self.loop().state, self.loop().verdict, self.loop().reason), ("not_judged", "not_judged", NO_LIMIT))
        self.assertEqual({state: count for state, count in before.items() if state != "not_run"}, report.counts)
        self.assertTrue(any("loop" in line for line in report.not_covered))

    def test_a_loop_with_a_limit_is_judged_by_its_worst_phase(self) -> None:
        def judged(*verdicts: str) -> Check:
            self.runs = []
            summary = loop_summary("u5", "u5-2")
            summary["loops"][1]["high_frequency_inductance_h"] = 1.8e-9
            for item, verdict in zip(summary["converters"], verdicts):
                item |= {"converter": "u5", "limit_h": 1.5e-9 if "fail" in verdicts else 2e-9, "verdict": verdict}
            self.run_of("loops", summary)
            return self.loop()

        self.assertEqual((passed := judged("pass", "pass")).state, "pass")
        self.assertEqual((passed.margin.of, passed.margin.unit, round(passed.margin.pct or 0)), ("u5-2", "H", 10))
        self.assertEqual((failed := judged("pass", "fail")).state, "fail")
        self.assertEqual((failed.margin.of, round(failed.margin.pct or 0)), ("u5-2", -20))

    def test_a_missing_limit_is_not_asked_for(self) -> None:
        self.run_of("loops", loop_summary("u5"))
        self.assertEqual(self.loop().missing, [])
        self.assertFalse([fact.key for fact in self.report().missing if "loop_inductance" in fact.key])

    def test_a_loop_that_was_not_solved_counts(self) -> None:
        self.run_everything()
        counts = {**self.report().counts}
        lost = {**finding("loop-not-found", "warn"), "check": "loop", "loop": "u5", "objects": ["main:U5"]}
        self.run_of("loops", loop_summary(findings=[lost]))
        report = self.report()
        found = self.check("converter:u5", "converter-layout", report)
        self.assertEqual((found.state, report.counts["not_judged"]), ("not_judged", counts.get("not_judged", 0) + 1))
        self.assertNotEqual(found.reason, NO_LIMIT)
        self.assertEqual(next(item.kind for item in report.findings if item.id == found.finding), "loop-not-found")

    def test_a_missing_frequency_is_a_gap(self) -> None:
        del self.document["converters"][0]["switching_hz"]
        self.run_everything()
        self.run_of("loops", loop_summary("u5"))
        self.assertEqual((self.loop().missing, self.report().counts.get("not_judged", 0) > 0), (["converters/u5/switching_hz"], True))

    def test_findings_belong_to_their_converter(self) -> None:
        # Two loops can share a capacitor; the finding names its loop, here the second phase of U5.
        idle = {**finding("idle-capacitor", "info"), "check": "loop", "loop": "u5-2", "objects": ["main:C4"]}
        summary = loop_summary("u6", "u5-2", findings=[idle])
        summary["converters"][1]["converter"] = "u5"
        self.run_of("loops", summary)
        (item,) = self.report().findings
        self.assertEqual((item.question, item.load, item.rail), ("converter-layout", "u5", "12v"))

    def test_only_what_the_loop_reads_puts_it_out_of_date(self) -> None:
        def state(change: Any) -> str:
            self.runs, kept = [], copy.deepcopy(self.document)
            self.run_of("loops", loop_summary("u5"))
            change(self.document)
            found = self.loop().state
            self.document = kept
            return found

        self.assertEqual(state(lambda d: d["converters"][0].update(switching_hz=1e6)), "stale")
        self.assertEqual(state(lambda d: d["converters"][0].update(max_loop_inductance_h=1e-9)), "stale")
        self.assertEqual(state(lambda d: d["components"]["main:C4"]["model"]["ac"].update(esl_h=5e-10)), "stale")
        self.assertEqual(state(lambda d: d["converters"][0].update(efficiency=0.8)), "not_judged")
        self.assertEqual(state(lambda d: d["loads"][0].update(current_a=0.3)), "not_judged")

    def test_run_all_runs_the_loops_that_can_close(self) -> None:
        found = run_all.plan(signoff.answers(self.document, [], NOW, self.board), self.readiness(), None)
        self.assertEqual(found.start[-1].analysis["id"], "loops")
        without = run_all.plan(signoff.answers(self.document, [], NOW, self.board), self.readiness(), {"dc-drop"})
        self.assertIn(("loops", "No installed engine runs this analysis."), [(item.analysis_id, item.reason) for item in without.skip])


class StalenessTest(Bench):
    def states(self) -> dict[str, str]:
        return {item.analysis_id: item.state for item in self.report().analyses}

    def stale_after(self, change: Any) -> set[str]:
        self.runs = []
        self.document = full_setup()
        self.run_everything()
        change(self.document)
        return {name for name, state in self.states().items() if state == "stale"}

    def test_only_what_reads_the_edited_fact_is_out_of_date(self) -> None:
        def limits(document: dict[str, Any]) -> dict[str, Any]:
            return document["limits"]

        cases: dict[str, tuple[Any, set[str]]] = {
            "name": (lambda d: d.update(name="Renamed"), set()),
            "provenance": (lambda d: d.update(provenance={"loads/u1/current_a": {"source": "user"}}), set()),
            "voltage rating": (lambda d: d["part_facts"]["main:C1"].update(max_voltage_v=10), set()),
            "load current": (lambda d: d["loads"][0].update(current_a=0.3), {"dc", "droop-12v", "droop-3v3", "thermal"}),
            "load step": (lambda d: d["loads"][0]["step"].update(amplitude_a=0.2), {"z-3v3", "caps-3v3", "droop-3v3"}),
            "converter step": (lambda d: d["converters"][0]["input_step"].update(amplitude_a=0.2), {"z-12v", "caps-12v", "droop-12v"}),
            "capacitor model": (lambda d: d["components"]["main:C1"]["model"]["ac"].update(esr_ohm=0.02), {"z-3v3", "caps-3v3", "droop-3v3"}),
            "ripple rating": (lambda d: d["part_facts"]["main:C1"].update(max_ripple_current_a=2), {"droop-3v3"}),
            "case limit": (lambda d: d["part_facts"]["main:U1"].update(max_case_c=70), {"thermal"}),
            "ambient": (lambda d: d["thermal_environment"].update(ambient_c=40), {"thermal"}),
            "via limit": (lambda d: limits(d).update(via_current_a=2), {"dc", "thermal"}),
            "board limit": (lambda d: limits(d).update(board_c=70), {"thermal"}),
            "ripple limit": (lambda d: d["rails"][1]["limits"].update(ripple_pct=2), {"z-3v3", "caps-3v3", "droop-3v3"}),
        }
        for name, (change, expected) in cases.items():
            with self.subTest(name):
                self.assertEqual(self.stale_after(change), expected)

    def test_an_out_of_date_result_says_what_changed_and_what_it_said(self) -> None:
        self.run_everything()
        self.document["loads"][0]["current_a"] = 0.3
        found = self.check("rail:3v3", "dc-drop")
        self.assertEqual((found.state, found.verdict, found.reason), ("stale", "pass", "Changed since the run: U1 current on +3V3."))

    def test_undoing_the_edit_makes_the_result_current_again(self) -> None:
        self.run_everything()
        self.document["loads"][0]["current_a"] = 0.3
        self.document["loads"][0]["current_a"] = 0.2
        self.assertNotIn("stale", self.states().values())

    def test_the_board(self) -> None:
        self.run_everything()
        for name, now, expected in (("same commit", signoff.BoardVersion("c1", None), "done"), ("same copper", signoff.BoardVersion("c2", "copper-1"), "done"),
                                    ("other copper", signoff.BoardVersion("c2", "copper-2"), "stale"), ("unknown", signoff.BoardVersion("c2", None), "stale")):
            with self.subTest(name):
                self.now = now
                self.assertEqual(set(self.states().values()), {expected})

    def test_an_unknown_board_keeps_every_component(self) -> None:
        facts = concerns.facts_of(self.document, "z-3v3", None)
        self.assertIn("components/main:C1/model", facts or {})


class ReportTest(Bench):
    def test_findings_are_ranked_by_severity_then_margin(self) -> None:
        found = [finding("c", "warn", 5), finding("d", "info", -50), finding("b", "fail"), finding("a", "fail", -3), finding("e", "warn", -1)]
        self.run_of("dc", dc_summary(findings=found))
        self.run_of("z-3v3", pi_summary(findings=[{"check": "impedance", "kind": "over_target", "severity": "fail", "load": "u1", "margin_db": -6.0206,
                                                   "value_ohm": 0.2, "limit_ohm": 0.1, "at_hz": 2e6, "objects": ["u1"], "fixes": []}]))
        report = self.report()
        self.assertEqual([item.kind for item in report.findings], ["over_target", "a", "b", "e", "c", "d"])
        first = report.findings[0]
        self.assertEqual((first.rail, round(first.margin_pct or 0), first.text), ("3v3", -100, "U1 is over its target at 2 MHz: 200 mΩ against a target of 100 mΩ."))

    def test_assumptions_name_the_questions_that_rest_on_them(self) -> None:
        self.document["provenance"] = {"loads/u1/current_a": {"source": "assumed", "note": "typical"}, "loads/j2/current_a": {"source": "user"}}
        (item,) = self.report().assumptions
        self.assertEqual((item.key, item.value, item.note, item.questions), ("loads/u1/current_a", 0.2, "typical", ["dc-drop", "droop", "thermal"]))


class CompareTest(Bench):
    def compare(self, change: Any, summary: dict[str, Any]) -> Any:
        self.run_everything()
        self.run_of("dc", dc_summary(0.05, findings=[finding("old", "warn", 3, rail="3v3", objects=["main:hole-7"]), finding("same", "warn", 3, rail="3v3", load="u1")]))
        base = self.report()
        self.runs = []
        change(self.document)
        self.run_of("dc", summary)
        side = Side(setup_id="sup", name="small", state="pass")
        return signoff_compare.compare(base, self.report(), side, side)

    def test_margins_and_findings(self) -> None:
        out = self.compare(lambda d: None, dc_summary(-0.01, findings=[finding("same", "warn", 2, rail="3v3", load="u1"), finding("new", "fail", -1, rail="3v3")]))
        rows = {(row.match, row.question): row for row in out.rows}
        rail = rows[("rail:main:+3V3", "dc-drop")]
        self.assertEqual((round(rail.delta, 6), rail.unit, rail.change), (-0.06, "V", "worse"))
        self.assertEqual(rows[("load:main:U1@main:+3V3", "dc-drop")].change, "worse")
        self.assertEqual(([item.kind for item in out.new], [item.kind for item in out.resolved], out.kept), (["new"], ["old"], 1))
        self.assertEqual(rows[("rail:main:+3V3", "impedance")].change, "unknown")  # the head never ran it

    def test_other_ids_still_match_and_a_row_on_one_side_says_so(self) -> None:
        def rename(document: dict[str, Any]) -> None:
            document["rails"][1]["id"] = "vdd"
            for item in (*document["sources"], *document["loads"]):
                item["rail"] = "vdd" if item["rail"] == "3v3" else item["rail"]
            document["analyses"] = [{"id": "dc", "kind": "dc-drop", "rails": ["12v", "vdd"]}]
            document["loads"] = [load | {"id": "mcu"} for load in document["loads"] if load["id"] == "u1"]

        after = dc_summary(findings=[finding("same", "warn", 2, rail="vdd", load="mcu")])
        after["checks"]["loads"][1]["load"] = "mcu"
        out = self.compare(rename, after)
        rows = {(row.match, row.question): row.change for row in out.rows}
        self.assertEqual(rows[("rail:main:+3V3", "dc-drop")], "same")
        self.assertEqual(rows[("load:main:J2@main:+3V3", "dc-drop")], "only_base")
        self.assertEqual((out.kept, out.new), (1, []))

    def test_a_question_the_head_never_answered_resolves_nothing(self) -> None:
        self.run_of("z-3v3", pi_summary(findings=[{"kind": "over_target", "severity": "fail", "load": "u1", "objects": []}]))
        base = self.report()
        self.runs = []
        side = Side(setup_id="sup", name="small", state="pass")
        out = signoff_compare.compare(base, self.report(), side, side)
        self.assertEqual((out.resolved, [item.kind for item in out.unmatched]), ([], ["over_target"]))


class PlanTest(Bench):
    def plan(self, runnable: set[str] | None = None) -> run_all.Plan:
        return run_all.plan(signoff.answers(self.document, self.runs, NOW, self.board), self.readiness(), runnable)

    def test_impedance_goes_before_what_builds_on_it(self) -> None:
        self.assertEqual([item.analysis["id"] for item in self.plan().start],
                         ["dc", "z-12v", "z-3v3", "caps-12v", "caps-3v3", "droop-12v", "droop-3v3", "thermal"])

    def test_what_is_current_or_going_is_left_alone(self) -> None:
        self.run_everything()
        self.run_of("thermal", status="running")
        self.document["loads"][0]["step"]["amplitude_a"] = 0.2
        out = self.plan()
        self.assertEqual([item.analysis["id"] for item in out.start], ["z-3v3", "caps-3v3", "droop-3v3"])
        self.assertEqual(out.current, ["dc", "z-12v", "caps-12v", "droop-12v"])
        self.assertIn(("thermal", "Already queued or running."), [(item.analysis_id, item.reason) for item in out.skip])

    def test_what_lacks_a_fact_is_skipped_with_it(self) -> None:
        del self.document["loads"][0]["step"], self.document["loads"][1]["step"]
        out = self.plan()
        skipped = {item.analysis_id: item for item in out.skip}
        self.assertTrue(skipped["droop-3v3"].missing)
        self.assertIn("step", skipped["droop-3v3"].reason)
        self.assertIn("dc", [item.analysis["id"] for item in out.start])

    def test_a_question_that_is_off_for_the_rail_is_skipped(self) -> None:
        ready = self.readiness()
        droop = next(item for item in ready.questions if item.question == "droop")
        subject = next(item for item in droop.subjects if item.id == "3v3")
        subject.status, subject.reason = "off", "The source has no ground pad."
        out = run_all.plan(signoff.answers(self.document, self.runs, NOW, self.board), ready, None)
        self.assertIn(("droop-3v3", "The source has no ground pad."), [(item.analysis_id, item.reason) for item in out.skip])
        self.assertIn("droop-12v", [item.analysis["id"] for item in out.start])

    def test_a_kind_no_engine_runs_is_skipped(self) -> None:
        out = self.plan({"dc-drop", "pi-ac"})
        self.assertIn(("thermal", "No installed engine runs this analysis."), [(item.analysis_id, item.reason) for item in out.skip])


if __name__ == "__main__":
    unittest.main()
