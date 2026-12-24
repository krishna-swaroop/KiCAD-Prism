"""Rails joined by a shunt, a 0 ohm resistor, a fuse or a bead: one supply, with the part's own resistance in it."""

from __future__ import annotations

import copy
import unittest
from typing import Any

from app.sim_studio import concerns, derivation, drafting, fact_edit, power_tree, readiness, stated_facts, validation
from app.sim_studio.board_facts import BoardFacts, from_semantic_index
from app.sim_studio.models import SimSetup

KINDS = {"U5.1": ("VIN", "power_in"), "U5.2": ("SW", "power_out"), "U5.3": ("GND", "power_in"), "U1.1": ("VDD", "power_in"), "U2.1": ("VDD", "power_in")}


def board(ref: str = "R42", value: str = "0R01", second: str | None = None) -> BoardFacts:
    """12 V in on J1; U5 makes +5V through L1 for U1, and ``ref`` passes it on to +5V_SYS for U2."""

    pads = [("J1", "1", "+12V"), ("J1", "2", "GND"), ("U5", "1", "+12V"), ("U5", "2", "SW"), ("U5", "3", "GND"), ("L1", "1", "SW"), ("L1", "2", "+5V"),
            ("U1", "1", "+5V"), ("U1", "2", "GND"), ("C1", "1", "+5V"), ("C1", "2", "GND"), ("U2", "1", "+5V_SYS"), ("U2", "2", "GND"),
            ("C2", "1", "+5V_SYS"), ("C2", "2", "GND")]
    for part in filter(None, (ref, second)):
        pads += [(part, "1", "+5V"), (part, "2", "+5V_SYS")]
    values = {ref: value, second: value, "C1": "10uF", "C2": "100nF", "L1": "2.2uH"}
    return from_semantic_index({
        "components": [{"reference": part, "pcbRefs": [{}], "value": values.get(part, "")} for part in dict.fromkeys(item[0] for item in pads)],
        "nets": [{"name": name} for name in ("+12V", "SW", "+5V", "+5V_SYS", "GND")],
        "terminals": [{"reference": part, "pin": pad, "netName": net, "pcbPadUuid": f"{part}-{pad}",
                       **dict(zip(("pinName", "pinType"), KINDS.get(f"{part}.{pad}", ())))} for part, pad, net in pads],
    })


def drafted(facts: BoardFacts) -> dict[str, Any]:
    return derivation.derive(drafting.draft("dc-drop", "links", facts, "inferred"), facts)


def read(document: dict[str, Any], facts: BoardFacts) -> readiness.SetupReadiness:
    return readiness.read(document, facts, power_tree.infer(facts).document())


def entered(document: dict[str, Any], facts: BoardFacts, **entry: Any) -> dict[str, Any]:
    changed, _ = fact_edit.apply(document, [fact_edit.FactEntry(**entry)], read(document, facts), facts)
    return derivation.derive(changed, facts)


def missing(document: dict[str, Any], facts: BoardFacts, key: str) -> dict[str, str]:
    """What the fact is needed for, by question."""

    fact = next((fact for fact in read(document, facts).missing if fact.key == key), None)
    return {need.question: need.need for need in fact.needed_for} if fact else {}


class ValueTest(unittest.TestCase):
    def test_the_forms_a_low_resistance_is_written_in(self) -> None:
        for text, ohm in (("0", 0.0), ("0R", 0.0), ("R_0R_22.4A_0603", 0.0), ("0.01", 0.01), ("0R01", 0.01), ("R010", 0.01), ("R_0R001_0805", 0.001),
                          ("10m_1W_2512", 0.01), ("5mΩ", 0.005), ("2.5mR", 0.0025), ("0,02R", 0.02), ("4R7", 4.7), ("10 mohm", 0.01)):
            with self.subTest(text):
                self.assertEqual(stated_facts.resistance_ohm(text), ohm)
        for text in ("10k", "10M", "", "R", "Polyfuse", "2A", "100nF"):
            with self.subTest(text):
                self.assertIsNone(stated_facts.resistance_ohm(text))


class DerivationTest(unittest.TestCase):
    def test_a_shunt_takes_its_model_from_its_value(self) -> None:
        document = drafted(board())
        self.assertEqual(document["components"]["main:R42"], {"source": "assumed", "model": {
            "kind": "shunt", "ac": {"kind": "series", "resistance_ohm": 0.01, "inductance_h": 5e-10}}})
        self.assertIn("0R01", document["provenance"]["components/main:R42/model"]["note"])
        # Its heat follows from its resistance.
        self.assertNotIn("dissipation_w", document.get("part_facts", {}).get("main:R42", {}))

    def test_rails_a_part_joins_share_one_check(self) -> None:
        document = drafted(board())
        checks = {item["id"]: item for item in document["analyses"]}
        self.assertEqual(list(checks), ["dc", "z-12v", "caps-12v", "droop-12v", "z-5v", "caps-5v", "droop-5v", "loops"])
        check = checks["z-5v"]
        self.assertEqual((check["rails"], check["vrm"]), (["5v", "5v_sys"], "U5"))
        self.assertEqual([(load["part"], load["rail"]) for load in check["loads"]], [("U1", "5v"), ("U2", "5v_sys")])
        errors = [item.code for item in validation.validate(SimSetup.model_validate(document), board()) if item.severity == "error"]
        self.assertEqual(errors, ["missing-efficiency"])
        self.assertEqual(derivation.derive(copy.deepcopy(document), board()), document)

    def test_the_value_on_the_board_is_followed_until_someone_enters_another(self) -> None:
        document = drafted(board())
        again = derivation.derive(document, board(value="0R02"))
        self.assertEqual(again["components"]["main:R42"]["model"]["ac"]["resistance_ohm"], 0.02)
        mine = entered(document, board(), key="components/R42/model", value={"resistance_ohm": 0.012}, source="measurement")
        self.assertEqual(mine["components"]["main:R42"], {"source": "override", "model": {
            "kind": "shunt", "ac": {"kind": "series", "resistance_ohm": 0.012, "inductance_h": 5e-10}}})
        self.assertEqual(derivation.derive(mine, board(value="0R02")), mine)

    def test_a_net_tie_is_copper_and_parts_side_by_side_each_have_a_model(self) -> None:
        document = drafted(board("NT1", ""))
        self.assertEqual(document["components"]["main:NT1"]["model"], {"kind": "jumper", "ac": {"kind": "series", "resistance_ohm": 0.0, "inductance_h": 0.0}})
        document = drafted(board(second="R43"))
        self.assertLessEqual({"main:R42", "main:R43"}, set(document["components"]))


class ReadinessTest(unittest.TestCase):
    def test_a_shunt_leaves_nothing_to_ask_of_it(self) -> None:
        self.assertEqual([fact.key for fact in read(drafted(board()), board()).missing if "R42" in fact.key and "max_" not in fact.key], [])

    def test_a_fuse_is_asked_about_and_gives_no_heat_until_then(self) -> None:
        facts = board("F1", "2A")
        document = drafted(facts)
        self.assertEqual(missing(document, facts, "components/main:F1/model"), {
            "dc-drop": "accuracy", "impedance": "answer", "decoupling": "answer", "droop": "answer", "thermal": "accuracy", "sign-off": "answer"})
        self.assertEqual(document["part_facts"]["main:F1"]["dissipation_w"], 0.0)
        document = entered(document, facts, key="components/F1/model", value={"resistance_ohm": 0.03}, source="datasheet")
        self.assertEqual(missing(document, facts, "components/main:F1/model"), {})
        self.assertNotIn("dissipation_w", document.get("part_facts", {}).get("main:F1", {}))

    def test_a_bead_needs_its_inductance_too(self) -> None:
        facts = board("FB1", "600R@100MHz")
        for value, said in (({"resistance_ohm": 0.03, "esr_ohm": 1}, "takes no esr_ohm"), ({"resistance_ohm": 0.03}, "also needs inductance_h")):
            with self.subTest(said), self.assertRaisesRegex(fact_edit.FactError, said):
                entered(drafted(facts), facts, key="components/FB1/model", value=value)
        document = entered(drafted(facts), facts, key="components/FB1/model", value={"resistance_ohm": 0.03, "inductance_h": 1e-6})
        self.assertEqual(document["components"]["main:FB1"]["model"]["kind"], "ferrite-bead")

    def test_the_rail_behind_is_asked_for_the_capacitors_and_the_regulator_of_both(self) -> None:
        asked = read(drafted(board()), board())
        droop = next(item for item in asked.questions if item.question == "droop")
        behind = next(item for item in droop.subjects if item.id == "5v_sys")
        self.assertLessEqual({"components/main:C1/model", "components/main:C2/model", "converters/u5-5v/switching_hz"}, set(behind.missing))
        self.assertIsNone(behind.reason)

    def test_a_rail_whose_only_load_is_behind_the_part_says_where_it_is_judged(self) -> None:
        document = drafted(board())
        document["loads"] = [load for load in document["loads"] if load["component"] != "main:U1"]
        document = derivation.derive(document, board())
        droop = next(item for item in read(document, board()).questions if item.question == "droop")
        first = next(item for item in droop.subjects if item.id == "5v")
        self.assertEqual((first.status, first.reason), ("off", "Its current goes on through R42, and is judged at the loads there."))


class ConcernTest(unittest.TestCase):
    def test_the_resistance_concerns_drop_heat_and_impedance(self) -> None:
        facts, before = board(), drafted(board())
        before["thermal_environment"] = {"medium": "air", "ambient_c": 25.0, **{face: {"convection": {"kind": "none"}, "emissivity": 0.9} for face in ("top", "bottom")}}
        before = derivation.derive(before, facts)
        after = copy.deepcopy(before)
        after["components"]["main:R42"]["model"]["ac"]["resistance_ohm"] = 0.02
        for analysis in ("dc", "thermal", "z-5v", "droop-5v"):
            with self.subTest(analysis):
                changed = concerns.changed(concerns.facts_of(before, analysis, facts), concerns.facts_of(after, analysis, facts))
                self.assertTrue(changed and all(key.startswith("components/main:R42/model") for key in changed), changed)
        self.assertEqual(concerns.changed(concerns.facts_of(before, "z-12v", facts), concerns.facts_of(after, "z-12v", facts)), [])


if __name__ == "__main__":
    unittest.main()
