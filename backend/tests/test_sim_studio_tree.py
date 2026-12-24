"""The power tree as the one input: derived analyses, stated facts, checks and readiness."""

from __future__ import annotations

import copy
import dataclasses
import json
import unittest
from pathlib import Path
from typing import Any

from app.sim_studio import derivation, drafting, model_files, power_tree, readiness, stated_facts, validation
from app.sim_studio.board_facts import BoardFacts, from_semantic_index
from app.sim_studio.json_patch import apply_patch
from app.sim_studio.models import SimSetup

GOLDENS = Path(__file__).resolve().parents[2] / "native" / "parity" / "goldens"


def board(name: str) -> BoardFacts:
    return from_semantic_index(json.loads((GOLDENS / name / "semantic-index.json").read_text(encoding="utf-8")))


def small_board() -> BoardFacts:
    """12 V in on J1, U5 makes 3V3 for U1 and connector J2; C1 and C2 on 3V3, C3 not fitted."""

    parts: dict[str, dict[str, Any]] = {
        "J1": {}, "J2": {}, "U1": {"fields": {"Dissipation (W)": "0.4"}}, "U5": {"fields": {"Description": "LDO regulator"}},
        "C1": {"value": "10uF_25V_0805"}, "C2": {"value": "100nF"}, "C3": {"value": "100nF", "fields": {"kicad_dnp": "true"}},
    }
    pads = (
        ("J1", "1", "+12V"), ("J1", "2", "GND"), ("U5", "1", "+12V"), ("U5", "2", "+3V3"), ("U5", "3", "GND"),
        ("U1", "1", "+3V3"), ("U1", "2", "GND"), ("J2", "1", "+3V3"), ("J2", "2", "GND"),
        *((ref, pad, net) for ref in ("C1", "C2", "C3") for pad, net in (("1", "+3V3"), ("2", "GND"))),
    )
    return from_semantic_index({
        "components": [{"reference": ref, "pcbRefs": [{}], **part} for ref, part in parts.items()],
        "nets": [{"name": name} for name in ("+12V", "+3V3", "GND")],
        "terminals": [{"reference": ref, "pin": pad, "netName": net, "pcbPadUuid": f"{ref}-{pad}"} for ref, pad, net in pads],
    })


def inductor_board(value: str, feedback: tuple[tuple[str, str, str], ...] = ()) -> BoardFacts:
    """12 V in on J1, U5 switching it down to 3V3 for U1 through L1. ``feedback`` are the pads its FB pin reaches."""

    kinds = {"U5.1": ("VIN", "power_in"), "U5.2": ("SW", "power_out"), "U5.3": ("GND", "power_in"), "U5.4": ("FB", "input"), "U1.1": ("VDD", "power_in")}
    nets = ("+12V", "+3V3", "Net-(U5-SW)", "GND", *(("Net-(U5-FB)",) if feedback else ()))
    pads = (("J1", "1", "+12V"), ("J1", "2", "GND"), ("U5", "1", "+12V"), ("U5", "2", "Net-(U5-SW)"), ("U5", "3", "GND"),
            ("L1", "1", "Net-(U5-SW)"), ("L1", "2", "+3V3"), ("U1", "1", "+3V3"), ("U1", "2", "GND"), *feedback)
    return from_semantic_index({
        "components": [{"reference": ref, "pcbRefs": [{}], "value": value if ref == "L1" else ""} for ref in dict.fromkeys(ref for ref, _, _ in pads)],
        "nets": [{"name": name} for name in nets],
        "terminals": [{"reference": ref, "pin": pad, "netName": net, "pcbPadUuid": f"{ref}-{pad}",
                       **dict(zip(("pinName", "pinType"), kinds.get(f"{ref}.{pad}", ())))} for ref, pad, net in pads],
    })


def small_setup() -> dict[str, Any]:
    def terminal(ref: str, positive: str, reference: str) -> dict[str, Any]:
        return {"id": f"{ref.lower()}-{positive}", "positive": [f"main:{ref}.{positive}"], "reference": [f"main:{ref}.{reference}"]}

    return {
        "schema": "prism.sim.setup", "version": "a0", "name": "small", "bundle": {"board_id": "main"}, "materials": {"slices": {}},
        "components": {}, "probes": [],
        "rails": [{"id": "12v", "net": "main:+12V", "voltage_v": 12}, {"id": "3v3", "net": "main:+3V3", "voltage_v": 3.3}],
        "terminals": [terminal("J1", "1", "2"), terminal("U5", "1", "3"), terminal("U5", "2", "3"), terminal("U1", "1", "2"),
                      terminal("J2", "1", "2")],
        "sources": [{"id": "j1", "rail": "12v", "terminal": "j1-1", "component": "main:J1"},
                    {"id": "u5-out", "rail": "3v3", "terminal": "u5-2", "component": "main:U5"}],
        "loads": [{"id": "u1", "rail": "3v3", "terminal": "u1-1", "current_a": 0.2, "distribution": "uniform", "component": "main:U1"},
                  {"id": "j2", "rail": "3v3", "terminal": "j2-1", "current_a": 0.0, "distribution": "uniform", "component": "main:J2"}],
        "converters": [{"id": "u5", "component": "main:U5", "input_rail": "12v", "input_terminal": "u5-1", "output_source": "u5-out",
                        "kind": "linear"}],
        "analyses": [{"id": "dc", "kind": "dc-drop", "rails": ["12v", "3v3"]}],
    }


def buck_board() -> BoardFacts:
    """The small board with U5 switching: C4 on its input."""

    facts, pads = small_board(), {"C4.1": "+12V", "C4.2": "GND"}
    return dataclasses.replace(
        facts, components=facts.components | {"C4"}, pad_nets=facts.pad_nets | pads, parts=facts.parts | {"C4": {**facts.parts["C2"], "value": "10uF"}},
        net_pads=facts.net_pads | {net: tuple(sorted((*facts.net_pads[net], pad))) for pad, net in pads.items()},
    )


def buck_setup() -> dict[str, Any]:
    document = small_setup()
    document["converters"][0] |= {"kind": "switching", "efficiency": 0.9, "switching_hz": 5e5}
    return document


ENVIRONMENT = {
    "medium": "air", "ambient_c": 25.0,
    "top": {"convection": {"kind": "natural", "orientation": "horizontal"}, "emissivity": 0.9},
    "bottom": {"convection": {"kind": "none"}, "emissivity": 0.9},
}


class DerivationTest(unittest.TestCase):
    def test_the_tree_gives_every_analysis(self) -> None:
        document = derivation.derive({**small_setup(), "thermal_environment": ENVIRONMENT}, small_board())
        by_id = {item["id"]: item for item in document["analyses"]}
        # Only U5's input draws from 12 V, and a converter's input is a load like any other.
        self.assertEqual(list(by_id), ["dc", "z-12v", "caps-12v", "droop-12v", "z-3v3", "caps-3v3", "droop-3v3", "thermal"])
        self.assertEqual([load["part"] for load in by_id["z-12v"]["loads"]], ["U5"])
        self.assertEqual(by_id["z-3v3"]["vrm"], "U5")
        self.assertEqual([load["part"] for load in by_id["z-3v3"]["loads"]], ["U1", "J2"])
        self.assertEqual((by_id["caps-3v3"]["impedance"], by_id["droop-3v3"]["impedance"]), ("z-3v3", "z-3v3"))
        self.assertEqual(by_id["thermal"]["dc"], "dc")
        self.assertEqual([item for item in validation.validate(SimSetup.model_validate(document), small_board()) if item.severity == "error"], [])

    def test_deriving_again_changes_nothing_and_keeps_the_users_settings(self) -> None:
        document = derivation.derive({**small_setup(), "thermal_environment": ENVIRONMENT}, small_board())
        document["targets"] = [{"id": "t", "port": "u1", "kind": "flat", "z_ohm": 0.1}]
        settings = {"z-3v3": {"points": 50}, "caps-3v3": {"guard_db": 3.0}, "droop-3v3": {"max_order": 20}, "thermal": {"mesh": {}}}
        for item in document["analyses"]:
            if item["id"] in settings:
                item["settings"] = settings[item["id"]]
            if item["id"] == "z-3v3":
                item["loads"][0]["target"] = "t"
        again = derivation.derive(copy.deepcopy(document), small_board())
        self.assertEqual(again, document)

    def test_what_lost_its_facts_goes_and_what_is_the_users_stays(self) -> None:
        document = derivation.derive({**small_setup(), "thermal_environment": ENVIRONMENT}, small_board())
        document["analyses"].append({"id": "mine", "kind": "pdn-transient", "impedance": "z-3v3"})
        document["loads"] = []
        del document["thermal_environment"]
        self.assertEqual([item["id"] for item in derivation.derive(document, small_board())["analyses"]], ["dc", "mine", "z-12v", "caps-12v", "droop-12v"])

    def test_a_removed_rail_takes_its_analyses(self) -> None:
        document = derivation.derive(small_setup(), small_board())
        document["rails"][1]["id"] = "vdd"
        for item in (*document["sources"], *document["loads"]):
            item["rail"] = "vdd" if item["rail"] == "3v3" else item["rail"]
        self.assertEqual([item["id"] for item in derivation.derive(document, small_board())["analyses"]],
                         ["dc", "z-12v", "caps-12v", "droop-12v", "z-vdd", "caps-vdd", "droop-vdd"])

    def test_switching_converters_give_one_loop_analysis(self) -> None:
        document = derivation.derive(buck_setup(), buck_board())
        loops = document["analyses"][-1]
        self.assertEqual(loops, {"id": "loops", "kind": "loop-inductance", "converters": ["u5"]})
        self.assertEqual([item for item in validation.validate(SimSetup.model_validate(document), buck_board()) if item.severity == "error"], [])
        loops["frequencies"] = {"kind": "list", "values_hz": [1e6]}
        self.assertEqual(derivation.derive(copy.deepcopy(document), buck_board()), document)
        document["converters"][0]["kind"] = "linear"
        self.assertNotIn("loops", [item["id"] for item in derivation.derive(document, buck_board())["analyses"]])

    def test_a_converter_without_one_return_net_is_left_out(self) -> None:
        for reference in ([], ["main:U5.3", "main:U5.2"]):
            with self.subTest(reference):
                document = buck_setup()
                document["terminals"][1]["reference"] = reference
                self.assertNotIn("loops", [item["id"] for item in derivation.derive(document, buck_board())["analyses"]])

    def test_an_id_the_user_gave_another_kind_is_theirs(self) -> None:
        document = small_setup()
        document["analyses"].append({"id": "z-3v3", "kind": "dc-drop", "rails": ["3v3"]})
        self.assertEqual([item["id"] for item in derivation.derive(document, small_board())["analyses"]], ["dc", "z-3v3", "z-12v", "caps-12v", "droop-12v"])


class StatedFactsTest(unittest.TestCase):
    def test_values(self) -> None:
        for text, farads in (("100nF", 1e-7), ("4u7", 4.7e-6), ("0.1uF_50V_0603", 1e-7), ("10uF/16V", 1e-5), ("22p", 2.2e-11), ("1mF", 1e-3)):
            with self.subTest(text):
                self.assertAlmostEqual(stated_facts.capacitance_f(text) or 0, farads, delta=farads * 1e-9)
        for text in ("4M7", "10k", "", "DNP", "1m"):
            with self.subTest(text):
                self.assertIsNone(stated_facts.capacitance_f(text))

    def test_typical_values_are_offered_for_ceramic_cases_only(self) -> None:
        self.assertEqual(stated_facts.typical_ceramic(1e-7, "Capacitor_SMD:C_0402_1005Metric"), {"esr_ohm": 0.024, "esl_h": 0.3e-9})
        self.assertEqual(stated_facts.typical_ceramic(1e-5, "C0805"), {"esr_ohm": 0.0034, "esl_h": 0.55e-9})
        for farads, case in ((1e-6, "CP_Elec_6.3x7.7"), (1e-6, "C_2220_5650Metric"), (None, "C_0402_1005Metric"), (220e-6, "C_1210_3225Metric")):
            self.assertIsNone(stated_facts.typical_ceramic(farads, case))

        for text, henries in (("2.2uH", 2.2e-6), ("4u7", 4.7e-6), ("470nH_5A", 4.7e-7), ("10 µH", 1e-5), ("1u", 1e-6)):
            with self.subTest(text):
                self.assertAlmostEqual(stated_facts.inductance_h(text) or 0, henries, delta=henries * 1e-9)
        for text in ("2R2", "600R@100MHz", "SRP1265A", "", "10"):
            with self.subTest(text):
                self.assertIsNone(stated_facts.inductance_h(text))

    def test_ratings_come_from_text_that_states_them(self) -> None:
        def facts(items: list[stated_facts.Stated]) -> dict[str, Any]:
            return {item.name: item.value for item in items}

        self.assertEqual(facts(stated_facts.capacitor("10uF_50V_1210", {})), {"max_voltage_v": 50})
        self.assertEqual(facts(stated_facts.capacitor("10uF_50V_1210", {"Voltage Rating": "35 V"})), {"max_voltage_v": 35})
        self.assertEqual(facts(stated_facts.capacitor("100nF", {"Voltage": "50V", "Voltage Rating": "2.7V ~ 5.5V"})), {})
        self.assertEqual(facts(stated_facts.carrier({"Current Rating (A)": "500mA"})), {"max_current_a": 0.5})
        self.assertEqual(facts(stated_facts.heat({"RQjC (C/W)": "2", "RQjB (C/W)": ""})), {})
        both = facts(stated_facts.heat({"RQjC (C/W)": "2", "RQjB (C/W)": "8"}))
        self.assertEqual(both["thermal"], {"kind": "two-resistor", "theta_jc_k_per_w": 2, "theta_jb_k_per_w": 8})
        (heat,) = stated_facts.heat({"Power Dissipation (W)": "1.2", "Max Power": "5W"})
        self.assertEqual((heat.name, heat.value, heat.source), ("dissipation_w", 1.2, "assumed"))

    def test_the_output_inductor_is_read_from_its_value(self) -> None:
        tree = power_tree.infer(inductor_board("2.2uH")).document()
        (converter,) = tree["converters"]
        self.assertEqual((converter["kind"], converter["output_inductance_h"]), ("switching", 2.2e-6))
        self.assertEqual(tree["provenance"][f"converters/{converter['id']}/output_inductance_h"], {"source": "project", "note": "L1: 2.2uH"})
        (silent,) = power_tree.infer(inductor_board("SRP1265A")).document()["converters"]
        self.assertNotIn("output_inductance_h", silent)

    def test_a_converter_senses_at_its_feedback_divider_or_its_own_pad(self) -> None:
        fb, divider = "Net-(U5-FB)", (("R1", "1", "+3V3"), ("R1", "2", "Net-(U5-FB)"), ("R2", "1", "Net-(U5-FB)"), ("R2", "2", "GND"))
        for feedback, pins, note in (
            ((("U5", "4", fb), *divider), (["main:R1.1"], ["main:R2.2"]), "U5's FB pin through R1, R2"),
            ((("U5", "4", "+3V3"),), (["main:U5.4"], ["main:U5.3"]), "U5's FB pin"),
            ((("U5", "4", fb), *divider[2:]), None, None),
            ((), None, None),
        ):
            tree = power_tree.infer(inductor_board("2.2uH", feedback)).document()
            (source,) = (item for item in tree["sources"] if item["rail"] == "3v3")
            terminal = next((item for item in tree["terminals"] if item["id"] == source.get("sense_terminal")), None)
            with self.subTest(note):
                self.assertEqual(terminal and (terminal["positive"], terminal["reference"]), pins)
                self.assertEqual(tree["provenance"].get(f"sources/{source['id']}/sense_terminal", {}).get("note"), note)

    def test_the_proposed_tree_says_where_everything_came_from(self) -> None:
        for name in ("rs-usb-pd", "rs-cynthion"):
            tree = power_tree.infer(board(name)).document()
            with self.subTest(name):
                for ref, facts in tree["part_facts"].items():
                    for field in facts:
                        self.assertIn(f"part_facts/{ref}/{field}", tree["provenance"])
                for rail in tree["rails"]:
                    self.assertEqual(tree["provenance"][f"rails/{rail['id']}/voltage_v"]["source"], "project")
                self.assertLessEqual({item["source"] for item in tree["provenance"].values()}, {"project", "assumed"})
                # A placeholder current is not a value, so nothing says where it came from.
                self.assertFalse([key for key in tree["provenance"] if key.endswith(("/current_a", "/step"))])
        self.assertEqual(tree["part_facts"]["main:J5"], {"dissipation_w": 0.0})


class TreeChecksTest(unittest.TestCase):
    def errors(self, change: dict[str, Any]) -> set[str]:
        document = {**small_setup(), **change}
        return {item.code for item in validation.validate(SimSetup.model_validate(document), small_board()) if item.severity == "error"}

    def test_the_environment_needs_a_way_out_for_heat(self) -> None:
        still = {"convection": {"kind": "none"}, "emissivity": 0}
        sealed = {"medium": "vacuum", "ambient_c": 20, "top": still, "bottom": still}
        self.assertEqual(self.errors({"thermal_environment": sealed}), {"no-heat-path"})
        mount = {"id": "m", "region": {"pads": ["main:J1.2"]}, "temperature_c": 20, "resistance_k_per_w": 1}
        self.assertEqual(self.errors({"thermal_environment": {**sealed, "mounts": [mount]}}), set())
        self.assertEqual(self.errors({"thermal_environment": {**sealed, "mounts": [{**mount, "region": {}}]}}), {"empty-region"})
        self.assertEqual(self.errors({"thermal_environment": {**sealed, "mounts": [{**mount, "region": {"pads": ["main:J1.9"]}}]}}), {"unknown-pin"})
        upright = {"convection": {"kind": "natural", "orientation": "vertical"}}
        self.assertEqual(self.errors({"thermal_environment": {**ENVIRONMENT, "top": upright}}), {"vertical-without-up"})
        self.assertEqual(self.errors({"thermal_environment": {**ENVIRONMENT, "medium": "vacuum"}}), {"convection-in-vacuum"})

    def test_phases_name_what_the_setup_has(self) -> None:
        screws = {"id": "screws", "region": {"holes": [{"component": "main:J1", "contact_diameter_m": 6e-3}]},
                  "temperature_c": 40, "resistance_k_per_w": 1}
        environment = {**ENVIRONMENT, "mounts": [screws]}

        def errors(*phases: dict[str, Any]) -> set[str]:
            over_time = {"phases": [{"id": f"p{index}", "duration_s": 1, **phase} for index, phase in enumerate(phases)]}
            return self.errors({"thermal_environment": environment, "analyses": [{"id": "a", "kind": "thermal", "over_time": over_time}]})

        load = small_setup()["loads"][0]["id"]
        self.assertEqual(errors({"loads": [{"load": load, "current_a": 3}], "held": [{"mount": "screws", "temperature_c": 60}]}), set())
        for phase, code in (
            ({"loads": [{"load": "nope", "current_a": 3}]}, "unknown-load"),
            ({"part_power": [{"component": "main:U99", "power_w": 1}]}, "unknown-component"),
            ({"held": [{"mount": "nope", "temperature_c": 60}]}, "unknown-mount"),
            ({"held": [{"component": "main:J1", "temperature_c": 60}]}, "unknown-heatsink"),
            ({"held": [{"temperature_c": 60}]}, "held-by-one"),
        ):
            with self.subTest(code):
                self.assertEqual(errors(phase), {code})
        self.assertEqual(errors({"id": "x"}, {"id": "x"}), {"duplicate-id"})

    def test_names_resolve(self) -> None:
        dc = small_setup()["analyses"][0]
        for analysis, code in (
            ({"id": "a", "kind": "decoupling", "impedance": "dc"}, "unknown-impedance"),
            ({"id": "a", "kind": "thermal"}, "no-thermal-environment"),
        ):
            with self.subTest(code):
                self.assertEqual(self.errors({"analyses": [dc, analysis]}), {code})
        self.assertEqual(self.errors({"part_facts": {"main:U99": {"dissipation_w": 1}}}), {"unknown-component"})

    def test_a_run_is_stopped_only_by_what_concerns_it(self) -> None:
        document = derivation.derive({**small_setup(), "thermal_environment": {
            **ENVIRONMENT, "top": {"convection": {"kind": "natural", "orientation": "vertical"}}}}, small_board())
        document["converters"][0]["kind"] = "switching"
        setup = SimSetup.model_validate(document)
        errors = [item for item in validation.validate(setup, small_board()) if item.severity == "error"]

        def codes(analysis: str) -> set[str]:
            return {item.code for item in validation.concerning(setup, analysis, errors)}

        self.assertEqual(codes("dc"), {"missing-efficiency"})
        self.assertEqual(codes("z-3v3"), set())
        self.assertEqual(codes("droop-3v3"), set())
        self.assertEqual(codes("thermal"), {"missing-efficiency", "vertical-without-up"})

    def test_a_library_model_file_is_pinned_and_staged_too(self) -> None:
        model = {"kind": "capacitor", "ac": {"kind": "touchstone", "file": "c.s2p"}}
        document = {"library": [{"id": "c", "part": "C-1", "model": model}]}
        self.assertEqual(model_files.unpinned(document), [("/library/0", "c.s2p")])
        model["file_sha256"] = {"c.s2p": "a" * 64}
        self.assertEqual(model_files.pins(document), {"c.s2p": "a" * 64})


#: What a datasheet or a person would answer, by field name.
ANSWERS: dict[str, Any] = {
    "x_mm": 3, "y_mm": 3, "height_mm": 1,
    "voltage_v": 5.0, "positive": None, "reference": None, "component": None, "current_a": 0.1, "amplitude_a": 0.05, "rise_time_s": 1e-6,
    "efficiency": 0.9, "switching_hz": 1e6, "tolerance_pct": 5.0, "ripple_pct": 2.0, "dissipation_w": 0.0, "max_junction_c": 105.0,
    "max_voltage_v": 25.0, "max_current_a": 3.0, "max_output_current_a": 3.0, "output_inductance_h": 2.2e-6, "control_bandwidth_hz": 5e4, "max_ripple_current_a": 1.0, "theta_jc_k_per_w": 5.0, "theta_jb_k_per_w": 10.0,
    "esr_ohm": 0.01, "esl_h": 5e-10, "capacitance_f": 1e-6, "r0_ohm": 0.001, "l_out_h": 1e-8, "r_flat_ohm": 0.01, "l_skew_h": 1e-9,
    "dc_bias": [{"v": 0, "c_ratio": 1}, {"v": 5, "c_ratio": 0.6}], "current_density_a_per_mm2": 50.0, "via_current_a": 1.0, "board_c": 85.0,
    "part": "GRM", "medium": "air", "ambient_c": 25.0, "kind": "none", "emissivity": 0.9,
}


def answer(fact: readiness.MissingFact, facts: BoardFacts, document: dict[str, Any]) -> list[dict[str, Any]]:
    """The fact's patch with every ``null`` replaced, using nothing but the report, the setup and ``ANSWERS``."""

    answers = dict(ANSWERS)
    model = any(operation.path.startswith("/components/") for operation in fact.patch)
    answers["source"] = "override" if model else "datasheet"
    if any(field.name == "positive" for field in fact.fields):
        net = next(field.meaning for field in fact.fields if field.name == "positive").split(" on ")[1].split(",")[0]
        on_net = list(facts.net_pads[net])
        if any(operation.path.startswith("/loads/") for operation in fact.patch):
            # another part than the source's: on the same pins its current would never cross the board
            sources = {item["terminal"] for item in document["sources"]}
            fed = {pin.split(":", 1)[1] for item in document["terminals"] if item["id"] in sources for pin in item["positive"]}
            on_net = [pad for pad in reversed(on_net[1:]) if pad not in fed]
        ref = on_net[0].partition(".")[0]
        pads = [pad for pad in facts.pad_nets if pad.startswith(ref + ".")]
        answers |= {"component": f"main:{ref}", "positive": [f"main:{pad}" for pad in pads if facts.pad_nets[pad] == net],
                    "reference": [f"main:{pad}" for pad in pads if facts.pad_nets[pad] == "GND"]}

    def fill(value: Any, name: str) -> Any:
        if value is None:
            return answers[name]
        if isinstance(value, dict):
            return {key: fill(item, key) for key, item in value.items()}
        return [fill(item, name) for item in value] if isinstance(value, list) else value

    named = {field.name for field in fact.fields}
    out = [operation.model_dump() for operation in fact.patch]
    for operation in out:
        holes = _holes(operation["value"], operation["path"].rpartition("/")[2])
        assert holes <= named, (fact.key, holes - named)
        operation["value"] = fill(operation["value"], operation["path"].rpartition("/")[2])
    return out


def _holes(value: Any, name: str) -> set[str]:
    if value is None:
        return {name}
    items = value.items() if isinstance(value, dict) else ((name, item) for item in value) if isinstance(value, list) else ()
    return {hole for key, item in items for hole in _holes(item, key)}


class ReadinessTest(unittest.TestCase):
    def read(self, document: dict[str, Any], facts: BoardFacts) -> readiness.SetupReadiness:
        return readiness.read(document, facts, power_tree.infer(facts).document())

    def status(self, report: readiness.SetupReadiness) -> dict[str, str]:
        return {item.question: item.status for item in report.questions}

    def test_an_agent_can_fill_the_whole_tree_from_the_report_alone(self) -> None:
        for name in ("rs-usb-pd", "rs-cynthion"):
            with self.subTest(name):
                facts = board(name)
                document = drafting.draft("dc-drop", "Agent", facts)
                for _round in range(8):
                    report = self.read(document, facts)
                    if not report.missing:
                        break
                    document = apply_patch(document, [item.model_dump() for item in report.prepare])
                    for fact in report.missing:
                        document = apply_patch(document, answer(fact, facts, document))
                    document = derivation.derive(SimSetup.model_validate(document).document(), facts)
                self.assertEqual([fact.key for fact in report.missing], [])
                self.assertEqual({key: value for key, value in self.status(report).items() if value != "ready"},
                                 {"converter-layout": "off"})  # every regulator the netlist shows is linear
                errors = [item for item in validation.preflight(SimSetup.model_validate(document), facts) if item.severity == "error"]
                self.assertEqual(errors, [])

    def test_every_fact_belongs_to_an_element_the_canvas_draws(self) -> None:
        """A converter's output source is not drawn: its facts, and its inductor's rating, belong to the converter."""

        facts = board("rs-cynthion")
        inferred = power_tree.infer(facts).document()
        tree = {**drafting.draft("dc-drop", "Nodes", facts), **{name: inferred[name] for name in ("rails", "terminals", "sources", "loads", "converters")}}
        buck = small_setup()
        next(item for item in buck["terminals"] if item["id"] == "u5-2")["positive"] = ["main:L1.2"]
        rating = next(fact for fact in self.read(buck, small_board()).missing if fact.key == "part_facts/main:L1/max_current_a")
        self.assertEqual(rating.node, "converter:u5")
        for document, on in ((buck, small_board()), (tree, facts)):
            outputs = {item["output_source"] for item in document["converters"]}
            drawn = {"board"} | {f"{name[:-1]}:{item['id']}" for name in ("rails", "loads", "converters", "sources")
                                 for item in document[name] if item["id"] not in outputs}
            self.assertEqual({fact.node for fact in self.read(document, on).missing} - drawn, set())

    def test_a_face_that_cannot_radiate_or_not_stops_the_thermal_run(self) -> None:
        bare = {"convection": {"kind": "natural", "orientation": "horizontal"}}
        document = {**small_setup(), "thermal_environment": {**ENVIRONMENT, "top": bare, "edges": bare}}

        def needs() -> dict[str, str]:
            missing = self.read(document, small_board()).missing
            return {fact.key.split("/")[1]: fact.needed_for[0].need for fact in missing if fact.title == "Surface emissivity"}

        self.assertEqual(needs(), {"top": "answer", "edges": "answer"})
        document["materials"] = {**document["materials"], "slices": {"main:F.Cu": {"thermal": {"emissivity": 0.9, "source": "datasheet"}}}}
        self.assertEqual(needs(), {"top": "accuracy", "edges": "answer"})

    def test_a_rail_only_its_open_source_holds_is_not_judged_by_its_capacitors(self) -> None:
        facts = small_board()
        # The 12 V comes through a diode, which has no pad on ground.
        del facts.pad_nets["J1.2"]
        document = small_setup()

        def off(rise_time_s: float) -> set[str]:
            document["converters"][0]["input_step"] = {"amplitude_a": 0.1, "rise_time_s": rise_time_s}
            report = self.read(document, facts)
            return {item.question for item in report.questions for subject in item.subjects if subject.id == "12v" and subject.status == "off"}

        self.assertEqual(off(1e-5), {"impedance", "decoupling", "droop"})
        self.assertEqual(off(1e-7), {"droop"})

    def test_each_question_says_what_it_lacks(self) -> None:
        report = self.read(small_setup(), small_board())
        facts = {item.key: item for item in report.missing}
        needs = {key: {item.question: item.need for item in fact.needed_for} for key, fact in facts.items()}
        self.assertEqual(needs["loads/j2/current_a"], {"dc-drop": "answer", "sign-off": "answer", "thermal": "answer"})
        self.assertEqual(needs["loads/u1/step"], {"impedance": "verdict", "decoupling": "answer", "droop": "answer", "sign-off": "answer"})
        self.assertEqual(needs["rails/3v3/limits/ripple_pct"]["impedance"], "verdict")
        self.assertEqual(needs["part_facts/main:J2/dissipation_w"], {"thermal": "answer", "sign-off": "answer"})
        self.assertEqual(facts["part_facts/main:J2/dissipation_w"].patch[0].value, 0.0)
        self.assertEqual((facts["components/main:U5/model"].node, facts["loads/u1/step"].node), ("converter:u5", "load:u1"))
        # C3 is not fitted, so nothing asks about it; C1's capacitance is in its value.
        asked = {ref for fact in report.missing for ref in fact.refs}
        self.assertIn("main:C2", asked)
        self.assertNotIn("main:C3", asked)
        self.assertEqual(facts["components/main:C1/model"].patch[0].value["model"]["ac"]["capacitance_f"], 1e-5)
        self.assertEqual(self.status(report).pop("converter-layout"), "off")
        self.assertLessEqual(set(self.status(report).values()), {"blocked", "partial", "off"})

    def test_a_step_down_converter_is_asked_for_its_loop_and_others_for_a_model(self) -> None:
        def needs(change: dict[str, Any]) -> dict[str, str]:
            document = buck_setup()
            document["converters"][0] |= change
            return {fact.key: item.need for fact in self.read(document, buck_board()).missing for item in fact.needed_for
                    if item.question == "impedance" and fact.node == "converter:u5"}

        self.assertEqual(needs({}), {"converters/u5/output_inductance_h": "answer", "converters/u5/control_bandwidth_hz": "accuracy", "converters/u5/input_step": "verdict"})
        self.assertIn("converters/u5/switching_hz", needs({"switching_hz": None}))
        self.assertNotIn("converters/u5/output_inductance_h", needs({"output_inductance_h": 2.2e-6}))
        self.assertEqual(needs({"kind": "linear"}), {"components/main:U5/model": "answer", "converters/u5/input_step": "verdict"})

    def test_what_a_converters_loop_lacks(self) -> None:
        document = buck_setup()
        del document["converters"][0]["switching_hz"]
        document["terminals"][1]["reference"] = []
        report = self.read(document, buck_board())
        needs = {fact.key: next((item.need for item in fact.needed_for if item.question == "converter-layout"), None) for fact in report.missing}
        self.assertEqual({key: need for key, need in needs.items() if need}, {
            "terminals/u5-1/reference": "answer", "converters/u5/switching_hz": "verdict", "components/main:C4/model": "accuracy"})
        # The netlist knows U5's ground pad, so the fact is an offer to accept.
        pins = next(fact for fact in report.missing if fact.key == "terminals/u5-1/reference")
        self.assertEqual((pins.node, pins.fields, pins.patch[0].value), ("converter:u5", [], ["main:U5.3"]))
        done = apply_patch(document, [item.model_dump() for item in (*report.prepare, *pins.patch)])
        self.assertEqual(done["terminals"][1]["reference"], ["main:U5.3"])
        again = self.read(done, buck_board())
        self.assertEqual({item.question: item.status for item in again.questions}["converter-layout"], "partial")

    def test_a_rail_that_only_feeds_converters_asks_for_their_input_steps(self) -> None:
        document = small_setup()

        def asked() -> readiness.MissingFact | None:
            missing = self.read(document, small_board()).missing
            return next((item for item in missing if item.key == "converters/u5/input_step"), None)

        fact = asked()
        assert fact is not None
        self.assertEqual({item.question: item.need for item in fact.needed_for},
                         {"impedance": "verdict", "decoupling": "answer", "droop": "answer", "sign-off": "answer"})
        self.assertEqual((fact.node, fact.path), ("converter:u5", "/converters/0/input_step"))
        self.assertNotIn("below", fact.fields[0].meaning)
        document["loads"][0]["step"] = {"amplitude_a": 0.25, "rise_time_s": 1e-8}
        for facts, here in (({}, "0.25"), ({"kind": "switching", "efficiency": 0.5}, "0.14"), ({"kind": "switching", "efficiency": None}, None),
                            ({"efficiency": [{"input_v": 5, "points": [{"output_a": 0.1, "efficiency": 0.3}, {"output_a": 1, "efficiency": 0.5}]}]}, "0.14")):
            document["converters"][0] |= facts
            fact = asked()
            assert fact is not None
            if here:  # a linear regulator passes the step of its loads on
                self.assertIn(f"step 0.25 A together, which is {here} A here", fact.fields[0].meaning)
            else:
                self.assertNotIn("below", fact.fields[0].meaning)
        document["converters"][0]["input_step"] = {"amplitude_a": 0.14, "rise_time_s": 1e-5}
        self.assertIsNone(asked())

    def test_zero_current_is_an_answer_once_someone_gave_it(self) -> None:
        document = small_setup()
        document["provenance"] = {"loads/j2/current_a": {"source": "user"}, "loads/u1/current_a": {"source": "assumed"}}
        report = self.read(document, small_board())
        self.assertNotIn("loads/j2/current_a", [item.key for item in report.missing])
        self.assertEqual(report.unconfirmed, ["loads/u1/current_a"])

    def test_a_regulator_behind_its_inductor_returns_through_its_own_ground_pads(self) -> None:
        facts, moved = small_board(), {"U5.2": "SW", "L1.1": "SW", "L1.2": "+3V3"}
        nets = {**facts.pad_nets, **moved}
        facts = dataclasses.replace(facts, components=facts.components | {"L1"}, pad_nets=nets,
                                    net_pads={net: tuple(sorted(pad for pad, on in nets.items() if on == net)) for net in {*nets.values()}})
        document = small_setup()
        terminal = next(item for item in document["terminals"] if item["id"] == "u5-2")
        terminal |= {"positive": ["main:L1.2"], "reference": []}
        check = next(item for item in derivation.derive(document, facts)["analyses"] if item["id"] == "z-3v3")
        self.assertEqual((check["vrm"], check["vrm_terminal"]), ("U5", "u5-2"))

    def test_a_load_on_its_sources_pins_is_refused(self) -> None:
        def codes(document: dict[str, Any]) -> list[str]:
            return [item.code for item in validation.validate(SimSetup.model_validate(document), small_board())]

        document = small_setup()
        self.assertNotIn("load-on-source-pins", codes(document))
        load = document["loads"][0]
        load["terminal"] = next(item["terminal"] for item in document["sources"] if item["rail"] == load["rail"])
        self.assertIn("load-on-source-pins", codes(document))

    def test_a_broken_reference_blocks_the_question_it_touches(self) -> None:
        document = {**small_setup(), "part_facts": {"main:U99": {"dissipation_w": 1}}, "thermal_environment": ENVIRONMENT}
        report = self.read(document, small_board())
        problems = {item.question: [issue.code for issue in item.problems] for item in report.questions}
        self.assertEqual((problems["thermal"], problems["dc-drop"], problems["sign-off"]), (["unknown-component"], [], ["unknown-component"]))


if __name__ == "__main__":
    unittest.main()
