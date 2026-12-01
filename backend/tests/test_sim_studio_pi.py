"""Simulation Studio: the pi-ac analysis's contract projection and checks."""

from __future__ import annotations

import copy
import json
import unittest
from pathlib import Path

from pydantic import ValidationError

from app.sim_studio import pi_drafting, pi_validation, validation
from app.sim_studio.board_facts import BoardFacts, from_semantic_index
from app.sim_studio.models import SimSetup

VECTORS = Path(__file__).parent / "fixtures" / "sim_studio_contract"


def vector(name: str) -> dict:
    return json.loads((VECTORS / name).read_text(encoding="utf-8"))


def facts() -> BoardFacts:
    pads = (
        ("U5", "1", "+12V"), ("U5", "2", "+3V3"), ("U5", "3", "GND"),
        ("U1", "12", "+3V3"), ("U1", "30", "+3V3"), ("U1", "13", "GND"),
        ("C4", "1", "+3V3"), ("C4", "2", "GND"), ("C5", "1", "GND"), ("C5", "2", "+3V3"),
        ("C6", "1", "+3V3"), ("C6", "2", "GND"), ("C9", "1", "+12V"), ("C9", "2", "GND"),
        ("R1", "1", "+3V3"), ("R1", "2", "SDA"), ("TP3", "1", "+3V3"),
    )
    refs = sorted({ref for ref, _, _ in pads})
    return from_semantic_index({
        "components": [{"reference": ref, "pcbRefs": [{}]} for ref in refs],
        "nets": [{"name": name} for name in ("+3V3", "+12V", "GND", "SDA")],
        "terminals": [{"reference": r, "pin": p, "netName": n, "pcbPadUuid": f"{r}-{p}"} for r, p, n in pads],
    })


def buck_facts() -> BoardFacts:
    """facts() with U5 switching into L1: U5's output pad on SW, L1 from SW to +3V3."""

    pads = (
        ("U5", "1", "+12V"), ("U5", "2", "SW"), ("U5", "3", "GND"), ("L1", "1", "SW"), ("L1", "2", "+3V3"),
        ("U1", "12", "+3V3"), ("U1", "30", "+3V3"), ("U1", "13", "GND"),
        ("C4", "1", "+3V3"), ("C4", "2", "GND"), ("C5", "1", "GND"), ("C5", "2", "+3V3"),
        ("C6", "1", "+3V3"), ("C6", "2", "GND"), ("C9", "1", "+12V"), ("C9", "2", "GND"),
        ("R1", "1", "+3V3"), ("R1", "2", "SDA"), ("TP3", "1", "+3V3"),
    )
    refs = sorted({ref for ref, _, _ in pads})
    return from_semantic_index({
        "components": [{"reference": ref, "pcbRefs": [{}]} for ref in refs],
        "nets": [{"name": name} for name in ("+3V3", "+12V", "GND", "SDA", "SW")],
        "terminals": [{"reference": r, "pin": p, "netName": n, "pcbPadUuid": f"{r}-{p}"} for r, p, n in pads],
    })


def setup() -> dict:
    document = vector("SimSetup.valid.pi-ac.json")
    document["materials"] = {"slices": {}}
    return document


def codes(items, severity: str = "error") -> set[str]:
    return {item.code for item in items if item.severity == severity}


class PiAcContractTest(unittest.TestCase):
    def test_vectors(self) -> None:
        document = vector("SimSetup.valid.pi-ac.json")
        self.assertEqual(SimSetup.model_validate(document).document(), document)
        for name in ("SimSetup.invalid.pi-ac-no-loads.json", "SimSetup.invalid.touchstone-mount.json",
                     "SimSetup.invalid.mask-one-point.json"):
            with self.subTest(name), self.assertRaises(ValidationError):
                SimSetup.model_validate(vector(name))


class PiAcChecksTest(unittest.TestCase):
    def test_sites_are_two_pin_parts_between_rail_and_reference(self) -> None:
        self.assertEqual(pi_validation.sites(facts(), "+3V3", "GND"), ["C4", "C5", "C6"])

    def test_a_complete_setup_passes_and_lists_what_it_assumes(self) -> None:
        parsed = SimSetup.model_validate(setup())
        self.assertEqual(codes(validation.validate(parsed, facts())), set())
        items = validation.preflight(parsed, facts())
        self.assertEqual(codes(items), set())
        bare = [item for item in items if item.code == "sites-without-model"]
        self.assertEqual(len(bare), 1)
        self.assertEqual(bare[0].refs, ["main:C6"])
        self.assertNotIn("connectivity-not-checked", codes(items, "warning"))

    def test_loads_regulator_and_targets_must_resolve(self) -> None:
        document = setup()
        analysis = document["analyses"][0]
        analysis["loads"] = [
            {"id": "a", "part": "U9", "rail": "3v3"},
            {"id": "b", "part": "C9", "rail": "3v3", "target": "nope"},
            {"id": "c", "part": "U1", "rail": "12v"},
        ]
        analysis["vrm"] = "R1"
        analysis["probes"] = ["C9"]
        analysis["settings"]["f_min_hz"] = 3e9
        document["targets"][0]["band"] = {"f_min_hz": 1e8, "f_max_hz": 1e4}
        found = {(item.code, item.path) for item in validation.validate(SimSetup.model_validate(document), facts())
                 if item.severity == "error"}
        self.assertEqual(found, {
            ("unknown-component", "/analyses/0/loads/0/part"),
            ("part-not-on-rail", "/analyses/0/loads/1/part"),
            ("unknown-target", "/analyses/0/loads/1/target"),
            ("load-rail-not-solved", "/analyses/0/loads/2/rail"),
            ("part-not-on-rail", "/analyses/0/loads/2/part"),
            ("part-not-on-rail", "/analyses/0/probes/0"),
            ("band-order", "/analyses/0/settings"),
            ("band-order", "/targets/0/band"),
        })

    def test_a_load_without_target_and_an_unmodelled_regulator_are_warnings(self) -> None:
        document = setup()
        del document["analyses"][0]["loads"][0]["target"]
        del document["components"]["main:U5"]
        items = validation.preflight(SimSetup.model_validate(copy.deepcopy(document)), facts())
        self.assertEqual(codes(items), set())
        self.assertTrue({"load-without-target", "vrm-without-model"} <= codes(items, "warning"))



class PiAcSitesTest(unittest.TestCase):
    def test_sites_carry_their_board_value_and_model(self) -> None:
        listed = pi_validation.site_list(SimSetup.model_validate(setup()), facts())
        self.assertEqual([(item["analysis_id"], [s["part"] for s in item["sites"]]) for item in listed],
                         [("z", ["C4", "C5", "C6"])])
        c4 = listed[0]["sites"][0]
        self.assertEqual((c4["source"], c4["model"]["ac"]["kind"]), ("component-db", "rlc"))
        self.assertIsNone(listed[0]["sites"][2]["model"])
        regulator = listed[0]["regulator"]
        self.assertEqual((regulator["part"], regulator["model"]["ac"]["kind"], regulator["kind"]), ("U5", "vrm", "source"))

    def test_a_converters_output_is_its_regulator(self) -> None:
        document = setup()
        source = next(s for s in document["sources"] if s["rail"] == "3v3")
        document["converters"] = [{"id": "u5", "component": "main:U5", "input_rail": "12v", "input_terminal": "vrm-in",
                                   "output_source": source["id"], "efficiency": 0.9}]
        listed = pi_validation.site_list(SimSetup.model_validate(document), facts())
        self.assertEqual(listed[0]["regulator"]["kind"], "converter")


class PiAcDraftingTest(unittest.TestCase):
    def tree(self) -> dict:
        document = setup()
        document["analyses"] = [{"id": "dc", "kind": "dc-drop", "rails": ["3v3"]}]
        document["converters"] = [{"id": "u5", "component": "main:U5", "input_rail": "12v", "input_terminal": "vrm-in",
                                   "output_source": "vrm", "efficiency": 0.9}]
        return document

    def test_one_analysis_per_rail_with_loads(self) -> None:
        document = pi_drafting.refresh(self.tree())
        self.assertEqual(document["analyses"][0], {"id": "dc", "kind": "dc-drop", "rails": ["3v3"]})
        self.assertEqual(document["analyses"][1:], [
            {"id": "z-3v3", "kind": "pi-ac", "rails": ["3v3"], "loads": [{"id": "mcu", "part": "U1", "rail": "3v3"}],
             "vrm": "U5"},
            {"id": "z-12v", "kind": "pi-ac", "rails": ["12v"], "loads": [{"id": "u5", "part": "U5", "rail": "12v"}]},
        ])
        SimSetup.model_validate(document)

    def test_a_refresh_keeps_what_the_user_set(self) -> None:
        document = pi_drafting.refresh(self.tree())
        document["analyses"][1]["loads"][0]["target"] = "mcu-z"
        document["analyses"][1]["settings"] = {"points": 80}
        document["analyses"][1]["probes"] = ["TP3"]
        document["loads"].append({"id": "gone", "rail": "3v3", "terminal": "tp3", "current_a": 0.1,
                                  "distribution": "uniform"})
        again = pi_drafting.refresh(document)
        z = again["analyses"][1]
        self.assertEqual(z["loads"], [{"id": "mcu", "part": "U1", "rail": "3v3", "target": "mcu-z"}])
        self.assertEqual((z["settings"], z["probes"]), ({"points": 80}, ["TP3"]))

    def test_parts_without_pads_on_the_rail_and_reference_are_not_loads(self) -> None:
        document = self.tree()
        document["loads"].append({"id": "pull-up", "rail": "3v3", "terminal": "tp3", "current_a": 0.001,
                                  "distribution": "uniform", "component": "main:R1"})
        z = pi_drafting.refresh(document, facts())["analyses"][1]
        self.assertEqual([load["part"] for load in z["loads"]], ["U1"])

    def test_a_regulator_behind_its_inductor_stands_at_its_source_terminal(self) -> None:
        # U5 switches into L1, which reaches +3V3: the source's pin is L1's
        document = self.tree()
        document["terminals"][0]["positive"] = ["main:L1.2"]
        z = pi_drafting.refresh(document, buck_facts())["analyses"][1]
        self.assertEqual((z["vrm"], z["vrm_terminal"]), ("U5", "vrm-out"))
        parsed = SimSetup.model_validate(pi_drafting.refresh(document, buck_facts()))
        self.assertEqual(codes(validation.validate(parsed, buck_facts())), set())
        # a regulator whose own pin is the source keeps its own pads
        self.assertNotIn("vrm_terminal", pi_drafting.refresh(self.tree(), facts())["analyses"][1])
        # one with a sense pin on the rail but its output behind L1 stands at the terminal too
        sensing = pi_drafting.refresh(document, facts())["analyses"][1]
        self.assertEqual(sensing["vrm_terminal"], "vrm-out")

    def test_a_regulator_terminal_must_exist_and_reach_the_rail(self) -> None:
        document = pi_drafting.refresh(self.tree())
        document["analyses"][1]["vrm_terminal"] = "nowhere"
        self.assertIn("unknown-terminal", codes(validation.validate(SimSetup.model_validate(document), buck_facts())))
        document["analyses"][1]["vrm_terminal"] = "vrm-in"
        self.assertIn("terminal-not-on-rail",
                      codes(validation.validate(SimSetup.model_validate(document), buck_facts())))

    def test_rails_that_lose_their_loads_lose_their_analysis(self) -> None:
        document = pi_drafting.refresh(self.tree())
        document["converters"] = []
        self.assertEqual([a["id"] for a in pi_drafting.refresh(document)["analyses"]], ["dc", "z-3v3"])
        document["loads"], document["analyses"] = [], [a for a in document["analyses"] if a["kind"] == "pi-ac"]
        with self.assertRaises(ValueError):
            pi_drafting.refresh(document)


if __name__ == "__main__":
    unittest.main()
