"""Edits by name: elements by part and net, facts by key, and the guide to every fact."""

from __future__ import annotations

import copy
import json
import unittest
from typing import Any

from app.sim_studio import derivation, fact_edit, fact_guide, model_base, models, pi_models, power_tree, readiness, supply_currents, tree_edit, validation
from app.sim_studio.fact_edit import FactEntry, FactError
from app.sim_studio.json_patch import apply_patch
from app.sim_studio.models import SimSetup
from app.sim_studio.tree_edit import TreeChange, TreeEditError
from test_sim_studio_tree import board, inductor_board, small_board, small_setup

BLANK: dict[str, Any] = {**small_setup(), "rails": [], "terminals": [], "sources": [], "loads": [], "converters": [],
                         "analyses": [{"id": "dc", "kind": "dc-drop", "rails": []}]}


def errors(document: dict[str, Any], facts: Any) -> list[str]:
    setup = SimSetup.model_validate(derivation.derive(document, facts))
    return [item.code for item in validation.validate(setup, facts) if item.severity == "error"]


class ElementsTest(unittest.TestCase):
    def edit(self, document: dict[str, Any], *changes: dict[str, Any], facts: Any = None) -> tuple[dict[str, Any], list[str]]:
        return tree_edit.apply(document, [TreeChange.model_validate(item) for item in changes], facts or small_board())

    def refused(self, document: dict[str, Any], said: str, *changes: dict[str, Any], facts: Any = None) -> None:
        with self.assertRaisesRegex(TreeEditError, said):
            self.edit(document, *changes, facts=facts)

    def test_a_tree_is_built_from_parts_and_nets(self) -> None:
        document, touched = self.edit(
            BLANK, {"op": "add", "kind": "source", "part": "J1", "net": "+12V"},
            {"op": "add", "kind": "converter", "part": "U5", "input_net": "12v", "output_net": "+3V3", "type": "linear"},
            {"op": "add", "kind": "load", "part": "main:U1", "net": "3v3"})
        self.assertEqual(touched, ["rail:12v", "source:j1-12v", "rail:3v3", "converter:u5-3v3", "load:u1-3v3"])
        self.assertEqual([(rail["id"], rail["voltage_v"]) for rail in document["rails"]], [("12v", 12.0), ("3v3", 3.3)])
        self.assertEqual(document["analyses"][0]["rails"], ["12v", "3v3"])
        self.assertEqual(document["provenance"]["rails/3v3/voltage_v"], {"source": "project", "note": "Net name +3V3"})
        self.assertEqual(errors(document, small_board()), [])
        self.assertEqual(BLANK["rails"], [])

    def test_a_switching_output_stands_behind_its_inductor(self) -> None:
        facts = inductor_board("4.7uH", (("U5", "4", "Net-(U5-FB)"), ("R1", "1", "+3V3"), ("R1", "2", "Net-(U5-FB)"), ("R2", "1", "Net-(U5-FB)"), ("R2", "2", "GND")))
        document, _ = self.edit(BLANK, {"op": "add", "kind": "converter", "part": "U5", "input_net": "+12V", "output_net": "+3V3", "sense_at": "R1"}, facts=facts)
        pins = {item["id"]: (item["positive"], item["reference"]) for item in document["terminals"]}
        self.assertEqual(pins["u5-3v3-out"], (["main:L1.2"], ["main:U5.3"]))
        self.assertEqual(document["sources"][0]["sense_terminal"], "u5-3v3-sense")
        self.assertEqual(pins["u5-3v3-sense"], (["main:R1.1"], ["main:R2.2"]))
        self.assertEqual(document["converters"][0]["kind"], "switching")
        back, _ = self.edit(document, {"op": "change", "element": "converter:u5-3v3", "sense_at": "output"}, facts=facts)
        self.assertNotIn("sense_terminal", back["sources"][0])
        self.assertNotIn("u5-3v3-sense", {item["id"] for item in back["terminals"]})

    def test_a_load_and_a_converter_of_one_part_have_ids_of_their_own(self) -> None:
        """Results name what draws from a rail by its id, whichever it is."""

        document, _ = self.edit(
            BLANK, {"op": "add", "kind": "converter", "part": "U5", "input_net": "+12V", "output_net": "+3V3", "type": "linear"},
            {"op": "add", "kind": "load", "part": "U5", "net": "+3V3"})
        self.assertEqual((document["converters"][0]["id"], document["loads"][0]["id"]), ("u5-3v3", "u5-3v3-2"))
        document["loads"][0]["id"] = "u5-3v3"
        setup = SimSetup.model_validate(document)
        shared = [item.path for item in validation.validate(setup, small_board()) if item.code == "duplicate-id"]
        self.assertEqual(shared, ["/loads/0/id"])

    def test_the_same_tree_as_the_netlist_proposes(self) -> None:
        """On a real board: every inferred load and source, added by name, takes the same pads."""

        facts = board("rs-cynthion")
        inferred = power_tree.infer(facts).document()
        nets = {rail["id"]: rail["net"].partition(":")[2] for rail in inferred["rails"]}
        outputs = {item["output_source"] for item in inferred["converters"]}
        pads = {item["id"]: set(item["positive"]) for item in inferred["terminals"]}
        changes = [{"op": "add", "kind": "rail", "net": net} for net in nets.values()]
        wanted = []
        for kind in ("sources", "loads"):
            for item in inferred[kind]:
                # Diodes in parallel are one source; by name they are entered one part at a time.
                if item["id"] not in outputs and not item["component"].startswith("main:D"):
                    changes.append({"op": "add", "kind": kind[:-1], "part": item["component"], "net": nets[item["rail"]]})
                    wanted.append((item["component"], item["rail"], pads[item["terminal"]]))
        document, _ = self.edit({**BLANK, "probes": []}, *changes, facts=facts)
        made = {(item["component"], item["rail"]): next(set(t["positive"]) for t in document["terminals"] if t["id"] == item["terminal"])
                for kind in ("sources", "loads") for item in document[kind]}
        self.assertGreater(len(wanted), 10)
        for component, rail, positive in wanted:
            self.assertLessEqual(positive, made[(component, rail)], component)

    def test_what_cannot_be_made_says_why(self) -> None:
        setup = small_setup()
        self.refused(setup, "Change 1 .*U99 is not a part", {"op": "add", "kind": "load", "part": "U99", "net": "+3V3"})
        self.refused(setup, "U1 has no pad on [+]12V; it is on [+]3V3, GND|GND", {"op": "add", "kind": "load", "part": "U1", "net": "+12V"})
        self.refused(setup, "VDD is not a net", {"op": "add", "kind": "rail", "net": "VDD"})
        self.refused(setup, "already a rail", {"op": "add", "kind": "rail", "net": "+3V3"})
        self.refused(setup, "already a load", {"op": "add", "kind": "load", "part": "U1", "net": "+3V3"})
        self.refused(setup, "has no load 'u7'; it has j2, u1", {"op": "remove", "element": "load:u7"})
        self.refused(setup, "converter:u5, load:j2, load:u1 hang on it", {"op": "remove", "element": "rail:3v3"})
        self.refused(setup, "a converter's output", {"op": "remove", "element": "source:u5-out"})
        self.refused(setup, "a load takes no voltage_v", {"op": "change", "element": "load:u1", "voltage_v": 3})
        self.refused(BLANK, "say type linear, or switching", {"op": "add", "kind": "converter", "part": "U5", "input_net": "+12V", "output_net": "+3V3"})

    def test_removing_leaves_nothing_behind(self) -> None:
        document = derivation.derive(small_setup(), small_board())
        document["provenance"] = {"loads/u1/current_a": {"source": "user"}, "loads/u11/current_a": {"source": "user"}}
        out, touched = self.edit(document, {"op": "remove", "element": "load:u1"}, {"op": "remove", "element": "load:j2"},
                                 {"op": "remove", "element": "converter:u5"}, {"op": "remove", "element": "rail:3v3"})
        self.assertEqual(touched, ["load:u1", "load:j2", "converter:u5", "rail:3v3"])
        self.assertEqual(([item["id"] for item in out["rails"]], [item["id"] for item in out["sources"]], out["loads"], out["converters"]), (["12v"], ["j1"], [], []))
        self.assertEqual([item["id"] for item in out["terminals"]], ["j1-1"])
        self.assertEqual(list(out["provenance"]), ["loads/u11/current_a"])
        self.assertEqual(out["analyses"][0]["rails"], ["12v"])
        self.assertNotIn("3v3", json.dumps(out["analyses"]))

    def test_changing_moves_pads_and_drops_what_no_longer_fits(self) -> None:
        setup = small_setup()
        setup["converters"][0] |= {"kind": "switching", "efficiency": 0.9}
        out, _ = self.edit(setup, {"op": "change", "element": "converter:u5", "type": "linear", "source": "datasheet", "note": "p. 1"},
                           {"op": "change", "element": "rail:3v3", "voltage_v": 3.35, "in_dc_drop": False})
        self.assertNotIn("efficiency", out["converters"][0])
        self.assertEqual(out["provenance"]["converters/u5/kind"], {"source": "datasheet", "note": "p. 1"})
        self.assertEqual((out["rails"][1]["voltage_v"], out["analyses"][0]["rails"]), (3.35, ["12v"]))
        out, _ = self.edit(setup, {"op": "change", "element": "load:u1", "part": "J2"})
        self.assertEqual(next(item for item in out["terminals"] if item["id"] == "u1-1")["positive"], ["main:J2.1"])


class FactsTest(unittest.TestCase):
    def enter(self, document: dict[str, Any], *entries: dict[str, Any], facts: Any = None) -> tuple[dict[str, Any], list[str]]:
        facts = facts or small_board()
        report = readiness.read(document, facts, power_tree.infer(facts).document())
        out, keys = fact_edit.apply(document, [FactEntry.model_validate(item) for item in entries], report, facts)
        SimSetup.model_validate(out)
        return out, keys

    def refused(self, said: str, *entries: dict[str, Any], document: dict[str, Any] | None = None) -> None:
        with self.assertRaisesRegex(FactError, said):
            self.enter(document or small_setup(), *entries)

    def test_an_elements_fields_each_carry_their_source(self) -> None:
        out, keys = self.enter(
            small_setup(),
            {"key": "loads/u1", "value": {"current_a": 0.4, "step": {"amplitude_a": 0.2, "rise_time_s": 5e-9}}, "source": "datasheet", "note": "Table 5"},
            {"key": "rails/3v3", "value": {"tolerance_pct": 5, "limits": {"ripple_pct": 2}}}, {"key": "limits", "value": {"board_c": 105}, "source": "assumed"})
        self.assertEqual(keys, ["loads/u1/current_a", "loads/u1/step", "rails/3v3/tolerance_pct", "rails/3v3/limits/ripple_pct", "limits/board_c"])
        self.assertEqual(out["loads"][0]["step"], {"amplitude_a": 0.2, "rise_time_s": 5e-9})
        self.assertEqual(out["provenance"]["loads/u1/step"], {"source": "datasheet", "note": "Table 5"})
        self.assertEqual((out["rails"][1]["limits"], out["provenance"]["limits/board_c"]["source"]), ({"ripple_pct": 2}, "assumed"))
        gone, _ = self.enter(out, {"key": "loads/u1/step", "value": None})
        self.assertNotIn("step", gone["loads"][0])
        self.assertNotIn("loads/u1/step", gone["provenance"])

    def test_a_part_model_takes_flat_numbers_for_all_like_parts(self) -> None:
        facts = small_board()
        out, keys = self.enter(small_setup(), {"key": "components/main:C1/model", "value": {"esr_ohm": 0.005, "esl_h": 4e-10}, "source": "datasheet", "note": "p. 3"},
                               {"key": "components/main:C2/model", "value": {"capacitance_f": 1e-7, "esr_ohm": 0.02, "esl_h": 3e-10}, "source": "assumed"})
        self.assertEqual(keys, ["components/main:C1/model", "components/main:C2/model"])
        self.assertAlmostEqual(out["components"]["main:C1"]["model"]["ac"]["capacitance_f"], 1e-5)  # from its value
        self.assertEqual([out["components"][ref]["source"] for ref in ("main:C1", "main:C2")], ["override", "assumed"])
        bent, _ = self.enter(out, {"key": "components/main:C1/model/derating", "value": [{"v": 0, "c_ratio": 1}, {"v": 3.3, "c_ratio": 0.6}], "source": "datasheet"})
        self.assertEqual(bent["components"]["main:C1"]["model"]["derating"]["dc_bias"][1]["c_ratio"], 0.6)
        self.assertEqual(bent["components"]["main:C1"]["model"]["ac"], out["components"]["main:C1"]["model"]["ac"])
        # Its derating did not replace the model, so the model keeps its source; another model does not.
        self.assertIn("components/main:C1/model", fact_edit.forget_replaced_models(out, copy.deepcopy(bent))["provenance"])
        other = copy.deepcopy(out)
        other["components"]["main:C1"]["model"]["ac"]["esr_ohm"] = 0.1
        self.assertNotIn("components/main:C1/model", fact_edit.forget_replaced_models(out, other)["provenance"])
        both, _ = self.enter(small_setup(), {"key": "part_facts/C1,C2", "value": {"max_voltage_v": 25}}, facts=facts)
        self.assertEqual({ref: item["max_voltage_v"] for ref, item in both["part_facts"].items()}, {"main:C1": 25, "main:C2": 25})
        supply, _ = self.enter(small_setup(), {"key": "components/main:U5/model", "value": {"r0_ohm": 0.001, "l_out_h": 1e-8, "r_flat_ohm": 0.01, "l_skew_h": 1e-9}})
        self.assertEqual(supply["components"]["main:U5"]["model"]["ac"]["kind"], "vrm")

    def test_a_patch_turns_one_document_into_the_other(self) -> None:
        before = small_setup()
        after, _ = self.enter(before, {"key": "loads/u1/step", "value": {"amplitude_a": 0.2, "rise_time_s": 5e-9}}, {"key": "limits/board_c", "value": 90},
                              {"key": "part_facts/C1/max_voltage_v", "value": 10})
        for first, second in ((before, after), (after, before)):
            self.assertEqual(apply_patch(first, fact_edit.patch_between(first, second)), second)
        self.assertEqual(fact_edit.patch_between(after, after), [])

    def test_lists_take_entries_by_id(self) -> None:
        face = {"convection": {"kind": "natural", "orientation": "horizontal"}, "emissivity": 0.9}
        out, _ = self.enter(
            small_setup(), {"key": "thermal_environment", "value": {"medium": "air", "ambient_c": 40, "both": face}},
            {"key": "thermal_environment/mounts/plate", "value": {"region": {"components": ["main:J1"]}, "temperature_c": 30, "resistance_k_per_w": 2}},
            {"key": "thermal_environment/attachments/U5", "value": {"resistance_k_per_w": 3, "sink_c": 35}},
            {"key": "library/c1u", "value": {"part": "X", "capacitance_f": 1e-6, "esr_ohm": 0.01, "esl_h": 3e-10, "max_voltage_v": 10}},
            {"key": "part_facts/main:U1/thermal", "value": {"theta_jc_k_per_w": 5, "theta_jb_k_per_w": 9}})
        environment = out["thermal_environment"]
        self.assertEqual((environment["top"], environment["bottom"]), (face, face))
        self.assertEqual((environment["mounts"][0]["id"], environment["attachments"][0]["component"]), ("plate", "main:U5"))
        self.assertEqual(out["library"], [{"id": "c1u", "part": "X", "max_voltage_v": 10,
                                           "model": {"kind": "capacitor", "ac": {"kind": "rlc", "capacitance_f": 1e-6, "esr_ohm": 0.01, "esl_h": 3e-10}}}])
        self.assertEqual(out["part_facts"]["main:U1"]["thermal"]["kind"], "two-resistor")
        less, _ = self.enter(out, {"key": "thermal_environment/mounts/plate", "value": None}, {"key": "library/c1u", "value": None})
        self.assertEqual((less["thermal_environment"]["mounts"], less["library"]), ([], []))

    def test_proposals_are_taken_as_they_stand(self) -> None:
        facts, setup = inductor_board("4.7uH"), small_setup()
        setup["loads"], setup["converters"] = [], []
        setup["sources"] = setup["sources"][:1]
        del setup["terminals"][1:]
        report = readiness.read(setup, facts, power_tree.infer(facts).document())
        offered = [fact.key for fact in report.missing if not fact.fields]
        out, _ = self.enter(setup, *({"key": key, "accept": True} for key in offered), {"key": "limits/board_c", "value": 100}, facts=facts)
        self.assertEqual(([item["component"] for item in out["converters"]], out["limits"]), (["main:U5"], {"board_c": 100}))
        self.assertEqual(out["provenance"]["limits/board_c"], {"source": "user"})
        self.assertEqual(errors(out, facts), ["missing-efficiency"])

    def test_what_cannot_be_entered_says_why(self) -> None:
        self.refused("loads/u9/current_a: the setup has no loads 'u9'; it has j2, u1", {"key": "loads/u9/current_a", "value": 1})
        self.refused("U99 is not a part", {"key": "part_facts/main:U99", "value": {"max_junction_c": 100}})
        self.refused("also needs esl_h", {"key": "components/main:C1/model", "value": {"esr_ohm": 1}})
        self.refused("takes no esr", {"key": "components/main:C1/model", "value": {"esr": 1}})
        self.refused("nothing here", {"key": "loads/u1/current_a", "accept": True})
        self.refused("it needs amplitude_a, rise_time_s", {"key": "loads/u1/step", "accept": True})
        self.refused("give its fields", {"key": "loads/u1", "value": 3})
        self.refused("C1,U99/max_voltage_v: U99 is not a part", {"key": "part_facts/C1,U99/max_voltage_v", "value": 3})


class GuideTest(unittest.TestCase):
    TOPICS = {item.topic: item for item in fact_guide.GUIDE}

    def test_every_fact_of_the_contract_is_in_the_guide(self) -> None:
        structure = {"rails": {"id", "net", "limits", "inferred"}, "loads": {"id", "rail", "terminal", "distribution", "component"},
                     "converters": {"id", "component", "input_rail", "input_terminal", "output_source", "kind"}, "library": {"id"}}
        contract: dict[str, set[str]] = {
            "rails": {*models.Rail.model_fields, *(f"limits/{name}" for name in models.RailLimits.model_fields)},
            "loads": set(models.Load.model_fields), "converters": set(models.Converter.model_fields), "parts": set(pi_models.PartFacts.model_fields),
            "library": set(models.LibraryPart.model_fields), "limits": set(models.BoardLimits.model_fields),
            "cooling": set(pi_models.ThermalEnvironment.model_fields), "phases": set(pi_models.ThermalOverTime.model_fields),
            "models": {*models.RlcAcModel.model_fields, *models.SeriesAcModel.model_fields, *models.CapacitorDerating.model_fields, *models.RegulatorPhase.model_fields} - {"kind", "percent"},
            "sources": set(models.FactSource.__args__),  # type: ignore[attr-defined]
        }
        analyses = {"probes": pi_models.PiAcAnalysis, "reference": pi_models.PiAcAnalysis, "heat_sources": pi_models.ThermalAnalysis}
        settings = (pi_models.PiAcSettings, pi_models.DecouplingSettings, pi_models.PdnTransientSettings, pi_models.ThermalSettings)
        known = {f"settings/{name}" for item in settings for name in item.model_fields} | {name for name, item in analyses.items() if name in item.model_fields}
        self.assertLessEqual({field.name for field in self.TOPICS["analyses"].fields}, known)
        for topic, fields in contract.items():
            with self.subTest(topic):
                self.assertEqual({field.name for field in self.TOPICS[topic].fields}, fields - structure.get(topic, set()))
        self.assertEqual({*contract, "analyses"}, set(self.TOPICS))
        self.assertTrue(issubclass(fact_guide.GuideTopic, model_base.Strict))

    def test_every_example_can_be_entered(self) -> None:
        names = {"u7-3v3": "u1", "u3-3v3": "u5", "U7": "U1", "C12": "C1", "u9-1v8": "j2"}
        setup = small_setup()
        setup["converters"][0] |= {"kind": "switching", "efficiency": 0.8}
        facts = small_board()
        for topic in (self.TOPICS[name] for name in ("rails", "loads", "converters", "parts", "models", "library", "limits", "cooling", "phases", "analyses", "sources")):
            text = topic.example
            for theirs, ours in names.items():
                text = text.replace(theirs, ours)
            with self.subTest(topic.topic):
                report = readiness.read(setup, facts, power_tree.infer(facts).document())
                setup, _ = fact_edit.apply(setup, [FactEntry.model_validate(json.loads(text))], report, facts)
                setup = derivation.derive(setup, facts)
                self.assertEqual(errors(setup, facts), [])


class SupplyCurrentsTest(unittest.TestCase):
    """12 V to 5 V (switching) to 3.3 V (linear), 1 A at the end."""

    def overloads(self, **ratings: float) -> list[tuple[str, float]]:
        supply = lambda name, rail: {"id": name, "rail": rail, "terminal": "t"}  # noqa: E731
        buck: dict[str, Any] = {"id": "buck", "component": "main:U1", "input_rail": "12v", "input_terminal": "t", "output_source": "five", "kind": "switching"}
        ldo: dict[str, Any] = {"id": "ldo", "component": "main:U2", "input_rail": "5v", "input_terminal": "t", "output_source": "three", "kind": "linear", "quiescent_current_a": 0.01}
        for converter in (buck, ldo):
            if converter["id"] in ratings:
                converter["max_output_current_a"] = ratings[converter["id"]]
        if "efficiency" in ratings:
            buck["efficiency"] = [{"input_v": 12, "points": [{"output_a": 0.1, "efficiency": 0.5}, {"output_a": 2, "efficiency": ratings["efficiency"]}]}]
        document = {
            **BLANK, "rails": [{"id": name, "net": f"main:{name}", "voltage_v": volts} for name, volts in (("12v", 12.0), ("5v", 5.0), ("3v3", 3.3))],
            "terminals": [{"id": "t", "positive": ["main:J1.1"], "reference": ["main:J1.2"]}],
            "sources": [{**supply("in", "12v"), "component": "main:J1"}, supply("five", "5v"), supply("three", "3v3")],
            "converters": [buck, ldo], "loads": [{"id": "u3", "rail": "3v3", "terminal": "t", "current_a": 1.0, "distribution": "uniform"}],
            "part_facts": {"main:J1": {"max_current_a": ratings["j1"]}} if "j1" in ratings else {},
        }
        return [(item.node, round(item.current_a, 4)) for item in supply_currents.overloads(SimSetup.model_validate(document))]

    def test_a_supply_gives_what_everything_below_it_draws(self) -> None:
        self.assertEqual(self.overloads(ldo=1.0, buck=1.02, j1=1.0), [])
        self.assertEqual(self.overloads(ldo=0.9, buck=1.0), [("converter:buck", 1.01), ("converter:ldo", 1.0)])

    def test_an_unknown_efficiency_counts_as_no_loss(self) -> None:
        self.assertEqual(self.overloads(j1=0.4), [("source:in", 0.4208)])
        self.assertEqual(self.overloads(j1=0.45), [])
        self.assertEqual(self.overloads(j1=0.45, efficiency=0.9), [("source:in", 0.4676)])


if __name__ == "__main__":
    unittest.main()
