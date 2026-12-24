"""What the netlist alone says about a board's power tree, on small boards with the habits real ones have."""

import unittest
from typing import Any

from app.sim_studio import power_tree
from app.sim_studio.board_facts import BoardFacts, from_semantic_index

#: Pads by part: number, net, pin name and pin type.
Parts = dict[str, tuple[str, list[tuple[str, ...]]]]

SUPPLY: Parts = {"J1": ("", [("1", "+12V"), ("2", "GND")])}
LOAD: Parts = {"U1": ("", [("1", "+3V3", "VDD", "power_in"), ("2", "GND", "GND", "power_in")])}


def made(parts: Parts, unfitted: tuple[str, ...] = ()) -> BoardFacts:
    pads = [(ref, *pad) for ref, (_, pins) in parts.items() for pad in pins]
    return from_semantic_index({
        "components": [{"reference": ref, "pcbRefs": [{}], "value": value, "fields": {"kicad_dnp": str(ref in unfitted)}} for ref, (value, _) in parts.items()],
        "nets": [{"name": net} for net in dict.fromkeys(pad[2] for pad in pads)],
        "terminals": [{"reference": pad[0], "pin": pad[1], "netName": pad[2], "pcbPadUuid": f"{pad[0]}-{pad[1]}",
                       **dict(zip(("pinName", "pinType"), pad[3:]))} for pad in pads],
    })


def two(value: str, one: str, other: str) -> tuple[str, list[tuple[str, ...]]]:
    return value, [("1", one), ("2", other)]


def buck(name: str = "FB", net: str = "FB_NODE", output: str = "+3V3") -> Parts:
    """U5 makes ``output`` from 12 V through L1, and reads it on pin ``name``."""

    return {**SUPPLY, **LOAD, "L1": two("2.2uH", "LX_NODE", output), "U5": ("Buck", [
        ("1", "+12V", "VIN", "power_in"), ("2", "LX_NODE", "SW", "power_out"), ("3", "GND", "GND", "power_in"), ("4", net, name, "input")])}


def tree(parts: Parts, unfitted: tuple[str, ...] = ()) -> dict[str, Any]:
    return power_tree.infer(made(parts, unfitted)).document()


def sensed(document: dict[str, Any], rail: str = "3v3") -> tuple[list[str], list[str]] | None:
    (source,) = (item for item in document["sources"] if item["rail"] == rail)
    return next(((item["positive"], item["reference"]) for item in document["terminals"] if item["id"] == source.get("sense_terminal")), None)


def fed(document: dict[str, Any]) -> list[tuple[str, str, str, str]]:
    rails = {item["id"]: item["rail"] for item in document["sources"]}
    return [(item["component"], item["input_rail"], rails[item["output_source"]], item["kind"]) for item in document["converters"]]


class SensePointTest(unittest.TestCase):
    def test_the_ways_a_divider_is_drawn(self) -> None:
        bottom = {"R2": two("10k", "FB_NODE", "GND")}
        for name, parts, expected in (
            ("on the rail", {"R1": two("33k", "+3V3", "FB_NODE")}, (["main:R1.1"], ["main:R2.2"])),
            ("a resistor to measure the loop across", {"R1": two("33k", "TOP", "FB_NODE"), "R3": two("49.9", "+3V3", "TOP"), "TP1": ("", [("1", "TOP")])},
             (["main:R3.1"], ["main:R2.2"])),
            ("a resistor before the pin", {"R3": two("1k", "FB_NODE", "MID"), "R1": two("33k", "+3V3", "MID")}, (["main:R1.1"], ["main:R2.2"])),
            ("another part's net on the way", {"R1": two("33k", "TOP", "FB_NODE"), "R3": two("1k", "+3V3", "TOP"),
                                               "U9": ("", [("1", "TOP", "IO", "bidirectional")])}, None),
        ):
            with self.subTest(name):
                self.assertEqual(sensed(tree({**buck(), **bottom, **parts})), expected)

    def test_a_resistor_that_is_not_fitted_is_no_divider(self) -> None:
        parts = {**buck(), "R1": two("33k", "+3V3", "FB_NODE"), "R2": two("10k", "FB_NODE", "GND")}
        self.assertIsNone(sensed(tree(parts, unfitted=("R1",))))

    def test_the_names_a_feedback_pin_has(self) -> None:
        for name in ("FB", "FB1", "FB_C", "FB__L", "BUCK2_FB", "VFB", "VOSNS", "VOSNS1", "VOS", "SENSE+", "VSENSE", "ADJ", "V_{FB}"):
            with self.subTest(name):
                self.assertEqual(sensed(tree(buck(name, "+3V3"))), (["main:U5.4"], ["main:U5.3"]))
        for name in ("VBUS_SENSE", "ISENSE", "PG", "MODE"):
            with self.subTest(name):
                self.assertIsNone(sensed(tree(buck(name, "+3V3"))))

    def test_each_channel_reads_its_own_rail(self) -> None:
        parts = buck("FB1", "+3V3")
        parts["U5"][1].extend([("5", "LX2_NODE", "SW2", "power_out"), ("6", "+1V8", "FB2", "input")])
        parts |= {"L2": two("1uH", "LX2_NODE", "+1V8"), "U2": ("", [("1", "+1V8", "VDD", "power_in")])}
        document = tree(parts)
        self.assertEqual([sensed(document, rail)[0] for rail in ("3v3", "1v8")], [["main:U5.4"], ["main:U5.6"]])

    def test_a_power_stage_is_read_by_its_controller(self) -> None:
        parts = buck("PWM_IN", "PWM_NODE")
        controller = {"U6": ("", [("1", "PWM_NODE", "PWM1", "output"), ("2", "+3V3", "FB_A", "input"), ("3", "GND", "GND", "power_in")])}
        self.assertEqual(sensed(tree({**parts, **controller})), (["main:U6.2"], ["main:U6.3"]))
        # Two parts that read the rail do not say which one drives the stage.
        second = {"U7": ("", [("1", "+3V3", "FB", "input"), ("2", "GND", "GND", "power_in")])}
        self.assertIsNone(sensed(tree({**parts, **controller, **second})))


class RailTest(unittest.TestCase):
    def test_a_rail_behind_a_link_takes_its_current_from_the_rail_before_it(self) -> None:
        for ref, value in (("R9", "0R"), ("R9", "R_0R_22.4A_0603"), ("R9", "0.01"), ("R9", "R_0R001_0805"), ("R9", "5mR"), ("F1", "Polyfuse"), ("NT1", "")):
            with self.subTest(f"{ref} {value}"):
                document = tree({**SUPPLY, ref: two(value, "+12V", "VMOT_12V"), "U3": ("", [("1", "VMOT_12V", "VM", "power_in")])})
                self.assertEqual(fed(document), [(f"main:{ref}", "12v", "vmot_12v", "linear")])
                self.assertEqual([(item["component"], item["rail"]) for item in document["loads"]], [("main:U3", "vmot_12v")])
                self.assertEqual(document["part_facts"][f"main:{ref}"]["dissipation_w"], 0.0)
        for value in ("10k", "0.5", "100R", "470R@100MHz"):
            with self.subTest(value):
                self.assertEqual(fed(tree({**SUPPLY, "R9": two(value, "+12V", "VMOT_12V"), "U3": ("", [("1", "VMOT_12V", "VM", "power_in")])})), [])

    def test_a_ferrite_makes_one_load_unless_it_feeds_a_converter(self) -> None:
        parts = {**buck("FB", "+3V3"), "FB1": two("470R@100MHz", "+3V3", "PLL_3V3"), "U3": ("", [("1", "PLL_3V3", "VDDPLL", "power_in")])}
        document = tree(parts)
        self.assertIn(("main:FB1", "3v3"), [(item["component"], item["rail"]) for item in document["loads"]])
        self.assertNotIn("pll_3v3", [rail["id"] for rail in document["rails"]])
        parts["U3"] = ("", [("1", "PLL_3V3", "VIN", "power_in"), ("2", "+1V8", "VOUT", "power_out"), ("3", "GND", "GND", "power_in")])
        document = tree({**parts, "U4": ("", [("1", "+1V8", "VDD", "power_in")])})
        self.assertLessEqual({("main:FB1", "3v3", "pll_3v3", "linear"), ("main:U3", "pll_3v3", "1v8", "linear")}, set(fed(document)))
        self.assertLessEqual({item["input_rail"] for item in document["converters"]}, {rail["id"] for rail in document["rails"]})

    def test_a_link_is_not_followed_when_unfitted(self) -> None:
        parts = {**SUPPLY, "R9": two("0R", "+12V", "VMOT_12V"), "U3": ("", [("1", "VMOT_12V", "VM", "power_in")])}
        self.assertEqual(fed(tree(parts, unfitted=("R9",))), [])

    def test_names_that_only_mention_a_voltage(self) -> None:
        names = ("/12V Switches/STATE", "12V_~{FLT}", "5V_IMON", "/DCDC/5V_BOOT", "1V15_SW", "3V3_PHASE", "5V_OVP", "Net-(J7-VDD_3V3-Pad3)")
        kept = ("ETH_SW_A_3V3", "+5V_INT_M", "/DCDC/5V_{AON}_OUT", "/My Sheet/VDD 3V3")
        parts = {f"U{index}": ("", [("1", name, "VDD", "power_in"), ("2", "GND", "GND", "power_in")]) for index, name in enumerate((*names, *kept), 10)}
        parts["J2"] = ("", [(str(index), name) for index, name in enumerate((*names, *kept))])
        self.assertEqual({rail["net"].split(":", 1)[1] for rail in tree(parts)["rails"]}, set(kept))


class ConverterTest(unittest.TestCase):
    def test_a_module_with_its_inductor_inside_switches(self) -> None:
        pins = [("1", "+12V", "VIN", "power_in"), ("2", "+3V3", "VOUT", "power_out"), ("3", "GND", "GND", "power_in")]
        self.assertEqual(fed(tree({**SUPPLY, **LOAD, "U5": ("", pins)})), [("main:U5", "12v", "3v3", "linear")])
        document = tree({**SUPPLY, **LOAD, "U5": ("", [*pins, ("4", "BOOT_NODE", "CBOOT", "passive")])})
        self.assertEqual(fed(document), [("main:U5", "12v", "3v3", "switching")])
        self.assertIn("CBOOT", document["provenance"][f"converters/{document['converters'][0]['id']}/kind"]["note"])

    def test_a_ferrite_on_the_output_does_not_make_a_switch_a_regulator(self) -> None:
        pins = [("1", "+12V", "IN", "power_in"), ("2", "OUT_NODE", "OUT", "power_out"), ("3", "GND", "GND", "power_in")]
        parts = {**SUPPLY, "U5": ("eFuse", pins), "FB1": two("33R@100MHz", "OUT_NODE", "VMOT_12V"), "U3": ("", [("1", "VMOT_12V", "VM", "power_in")])}
        document = tree(parts)
        self.assertEqual(fed(document), [("main:U5", "12v", "vmot_12v", "linear")])
        self.assertEqual([item["component"] for item in document["loads"]], ["main:U3"])

    def test_a_memory_whose_symbol_contradicts_itself_supplies_nothing(self) -> None:
        memory = {"U8": ("", [("1", "+3V3", "VDD", "power_out"), ("2", "+3V3", "VDD", "power_in"), ("3", "+12V", "VPP", "power_out"), ("4", "GND", "VSS", "power_in")])}
        self.assertEqual([item[0] for item in fed(tree({**buck("FB", "+3V3"), **memory}))], ["main:U5"])

    def test_a_chip_that_makes_its_own_supply_loads_it_at_its_other_pins(self) -> None:
        chip = {"U8": ("", [("1", "+12V", "VCC", "power_in"), ("2", "+1V8", "1V8_OUT", "power_out"), ("3", "+1V8", "VCC18", "power_in"), ("4", "GND", "GND", "power_in")])}
        document = tree({**SUPPLY, **chip})
        pads = {item["id"]: item["positive"] for item in document["terminals"]}
        self.assertEqual([pads[item["terminal"]] for item in (*document["sources"], *document["loads"]) if item["rail"] == "1v8"], [["main:U8.2"], ["main:U8.3"]])

    def test_a_part_that_is_not_fitted_neither_feeds_nor_draws(self) -> None:
        document = tree(buck("FB", "+3V3"), unfitted=("U5",))
        self.assertEqual(document["converters"], [])
        self.assertEqual(tree(buck("FB", "+3V3"), unfitted=("U1",))["loads"], [])


if __name__ == "__main__":
    unittest.main()
