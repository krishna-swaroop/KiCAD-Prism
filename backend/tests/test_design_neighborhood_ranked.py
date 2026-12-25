"""The neighbourhood's priority fill: hubs, rails and their passives, unconnected power pins,
net-name escapes, pinless parts, multi-unit sheets, and the compact ``get_net``.

The fixtures and the base-route class live in ``test_design_neighborhood``.
"""

from __future__ import annotations

import asyncio
import json
import tempfile
import unittest
from pathlib import Path
from unittest import mock

import test_design_neighborhood as base
from app.services.design_query import index as design_index
from app.services.design_query import neighborhood as nbr
from app.services.design_query import neighborhood_text, net_text


def _index(wiring: dict[str, list[tuple[str, str, str]]], values: dict[str, str] | None = None) -> dict:
    """A semantic index from ``{ref: [(pin, net, pinType)]}``; ``values`` gives part values."""

    values = values or {}
    components = [
        {"componentUid": f"cmp:{ref.lower()}", "reference": ref, "value": values.get(ref, ""), "footprint": ""}
        for ref in wiring
    ]
    terminals = [
        {"terminalUid": f"term:{ref}:{pin}", "componentUid": f"cmp:{ref.lower()}", "reference": ref, "pin": pin,
         "pinName": f"P{pin}", "pinType": pin_type, "netUid": f"net:{net}", "netName": net}
        for ref, pins in wiring.items()
        for pin, net, pin_type in pins
    ]
    names = sorted({net for pins in wiring.values() for _pin, net, _type in pins})
    nets = [{"netUid": f"net:{name}", "name": name, "netClass": "Default"} for name in names]
    return {"schema": "prism.semantic_index.a3", "components": components, "nets": nets, "terminals": terminals}


def _regulator_next_to_a_hub(hub_nets: int = 60) -> dict:
    """``UREG`` (FB divider, enable pull-up, decoupling) next to ``UHUB``, a part with ``hub_nets`` nets of its own.

    The hub shares ``PG`` with the regulator and ``SENSE`` with divider resistor ``R2``; every other
    hub net goes to a connector ``J<n>`` that nothing else touches.
    """

    wiring: dict[str, list[tuple[str, str, str]]] = {
        "UREG": [("1", "VIN", "POWER_IN"), ("2", "GND", "POWER_IN"), ("3", "FB", "INPUT"), ("4", "EN", "INPUT"),
                 ("5", "PG", "OPEN_COLLECTOR"), ("7", "VOUT", "POWER_OUT")],
        "R1": [("1", "FB", "PASSIVE"), ("2", "VOUT", "PASSIVE")],
        "R2": [("1", "FB", "PASSIVE"), ("2", "SENSE", "PASSIVE")],
        "R3": [("1", "EN", "PASSIVE"), ("2", "VIN", "PASSIVE")],
        "R6": [("1", "EN", "PASSIVE"), ("2", "EN_SRC", "PASSIVE")],
        "JEN": [("1", "EN_SRC", "PASSIVE")],
        "C1": [("1", "VIN", "PASSIVE"), ("2", "GND", "PASSIVE")],
        "C2": [("1", "VOUT", "PASSIVE"), ("2", "GND", "PASSIVE")],
        "UHUB": [("P1", "PG", "INPUT"), ("P2", "SENSE", "INPUT"), ("G", "GND", "POWER_IN")],
    }
    for number in range(1, hub_nets + 1):
        wiring["UHUB"].append((str(number), f"HUB{number}", "BIDIRECTIONAL"))
        wiring[f"J{number}"] = [("1", f"HUB{number}", "PASSIVE")]
    for number in range(1, 11):
        wiring["UHUB"].append((f"NC{number}", f"NC_HUB{number}", "NO_CONNECT"))
    return _index(wiring, {"R1": "100k", "R2": "33k", "R3": "10k", "C1": "10uF", "C2": "22uF", "UREG": "LDO"})


class HubDilutionTests(unittest.TestCase):
    """A neighbour with many pins must not flood the answer with its unrelated nets."""

    def setUp(self) -> None:
        self.index = _regulator_next_to_a_hub()

    def test_the_regulators_own_circuit_comes_first_and_the_hubs_other_nets_are_left_out(self) -> None:
        result = nbr.neighborhood(self.index, "UREG", depth=1, ranked=True)
        names = [net["name"] for net in result["nets"]]
        self.assertEqual(names[:3], ["FB", "EN", "PG"])  # its own nets, in the order of its pins
        self.assertEqual({net["distance"] for net in result["nets"][:3]}, {0})
        self.assertFalse([name for name in names if name.startswith("HUB")])
        # What ties the hub into this circuit stays: the net it shares with divider resistor R2.
        self.assertIn("SENSE", names)
        # A small neighbour's far side is the circuit: R6's other net, with where it leads.
        self.assertIn("EN_SRC", names)
        # Totals still count every net of the neighbourhood, and the answer says it was cut.
        self.assertEqual(result["totals"]["nets"], 3 + 2 + 60)  # FB, EN, PG + SENSE, EN_SRC + 60 hub nets
        self.assertTrue(result["truncated"])
        # The hub's own unconnected pins are a fair share, not ten more rows of someone else's pins.
        listed = [pin for pin in result["floatingPins"] if pin["reference"] == "UHUB"]
        self.assertLessEqual(len(listed), nbr.NEIGHBOUR_NETS)
        self.assertEqual(result["totals"]["floatingPins"], 10)

    def test_the_text_shows_the_regulators_circuit_and_says_it_was_cut(self) -> None:
        text = neighborhood_text.render(nbr.neighborhood(self.index, "UREG", depth=1, ranked=True))
        lines = text.splitlines()
        self.assertIn("FB|0|UREG.3,R1.1,R2.1", lines)
        self.assertIn("EN|0|UREG.4,R3.1,R6.1", lines)
        self.assertIn("PG|0|UREG.5,UHUB.P1", lines)
        self.assertNotIn("HUB1", text)
        self.assertEqual(text.splitlines()[-1], neighborhood_text._MORE)  # 60 hub nets were cut
        self.assertIn("nets 5/65", lines)
        # The decoupling and the divider values need no further call.
        self.assertIn("VOUT|UREG.7|C2 22uF", lines)
        self.assertIn("R1|100k|1|VOUT", lines)  # the divider's far pin is on VOUT
        self.assertIn("R3|10k|1|VIN", lines)  # the enable pull-up is on VIN
        self.assertIn("R2|33k|1", lines)  # a part on no rail has no rails cell

    def test_a_hub_is_ranked_by_what_it_adds_not_by_its_size(self) -> None:
        """A hub's tie-in nets are capped at the same fair share as any neighbour's."""

        wiring = {"UREG": [("1", "A", "INPUT")], "UHUB": [("1", "A", "INPUT")]}
        for number in range(1, 21):
            net = f"TIE{number}"
            wiring["UHUB"].append((str(number + 1), net, "INPUT"))
            wiring[f"R{number}"] = [("1", "A", "PASSIVE"), ("2", net, "PASSIVE")]
        result = nbr.neighborhood(_index(wiring), "UREG", depth=1, ranked=True)
        ties = [net["name"] for net in result["nets"] if net["name"].startswith("TIE")]
        # Each TIE net reaches the hub and one resistor (both inside): a tie-in. The resistor's own
        # place is its far side (1 net, always listed), so every tie-in is listed once through R<n>.
        self.assertEqual(len(ties), 20)
        self.assertEqual(result["totals"]["nets"], 21)

    def test_the_capped_route_answer_is_not_changed_by_the_hub_rule(self) -> None:
        result = nbr.neighborhood(self.index, "UREG", depth=1)
        self.assertTrue(any(net["name"].startswith("HUB") for net in result["nets"]))
        self.assertEqual(len(result["nets"]), nbr.MAX_NETS)


class RailTests(unittest.TestCase):
    """The start part's rails are always listed, with the passives on each rail's rail/ground pair."""

    def _index(self) -> dict:
        index = base._small_index()
        extra = {
            "C9": [("1", "VIN", "PASSIVE"), ("2", "GND", "PASSIVE")],  # on the pair, other sheet
            "C10": [("1", "VIN", "PASSIVE"), ("2", "GND", "PASSIVE")],  # on the pair, the start part's sheet
            "R9": [("1", "VIN", "PASSIVE"), ("2", "SIG_A", "PASSIVE")],  # one pin on the rail, the other on a signal
            "C11": [("1", "VIN", "PASSIVE"), ("2", "GND", "PASSIVE"), ("3", "SIG_A", "PASSIVE")],  # three pins
        }
        for ref, pins in extra.items():
            index["components"].append({"componentUid": f"cmp:{ref.lower()}", "reference": ref, "value": f"v-{ref}", "footprint": ""})
            for pin, net, pin_type in pins:
                index["terminals"].append({"componentUid": f"cmp:{ref.lower()}", "reference": ref, "pin": pin,
                                           "pinType": pin_type, "netUid": f"net:{net}", "netName": net})
        sheets = {"U1": "/Main/", "C10": "/Main/", "C9": "/Other/"}
        for component in index["components"]:
            if component["reference"] in sheets:
                component["schematicRefs"] = [{"sheetInstancePath": sheets[component["reference"]]}]
        return index

    def test_each_rail_lists_the_two_pin_parts_on_its_rail_and_ground_pair(self) -> None:
        rails = {row["net"]: row for row in nbr.neighborhood(self._index(), "U1")["powerConnections"]}
        vin = rails["VIN"]
        self.assertEqual(vin["passiveCount"], 3)
        # Same sheet first, then reference order; not R9 (its other pin is a signal), not C11 (three pins).
        self.assertEqual([p["reference"] for p in vin["passives"]], ["C10", "C1", "C9"])
        self.assertEqual(vin["passives"][0], {"reference": "C10", "id": None, "value": "v-C10"})
        # Ground would repeat every one of them: a part is listed once, under the rail of the pair with fewer pins.
        self.assertEqual((rails["GND"]["passiveCount"], rails["GND"]["passives"]), (0, []))

    def test_a_cap_must_sit_on_a_pair_of_the_start_parts_own_rails(self) -> None:
        index = self._index()
        result = nbr.neighborhood(index, "U1")
        listed = {p["reference"] for row in result["powerConnections"] for p in row["passives"]}
        self.assertNotIn("C2", listed)  # LOCAL is a signal of U1, not one of its rails
        # A part with a single rail has no pair: no passives.
        single = nbr.neighborhood(index, "R9")
        self.assertEqual([(row["net"], row["passives"]) for row in single["powerConnections"]], [("VIN", [])])

    def test_the_rail_row_names_the_rail_the_pins_and_the_passives(self) -> None:
        text = neighborhood_text.render(nbr.neighborhood(self._index(), "U1"))
        self.assertIn("power 2/2", text)
        self.assertIn("VIN|U1.1|C10 v-C10,C1 val-C1,C9 v-C9", text.splitlines())
        self.assertIn("GND|U1.2", text.splitlines())  # no passives: no cell

    def test_only_a_cut_list_ends_with_plus_n(self) -> None:
        index = self._index()
        for number in range(20, 40):
            ref = f"C{number}"
            index["components"].append({"componentUid": f"cmp:{ref.lower()}", "reference": ref, "value": "1u", "footprint": ""})
            for pin, net in (("1", "VIN"), ("2", "GND")):
                index["terminals"].append({"componentUid": f"cmp:{ref.lower()}", "reference": ref, "pin": pin,
                                           "pinType": "PASSIVE", "netUid": f"net:{net}", "netName": net})
        text = neighborhood_text.render(nbr.neighborhood(index, "U1"))
        row = next(line for line in text.splitlines() if line.startswith("VIN|"))
        self.assertTrue(row.endswith(" +11"), row)  # 23 passives, 12 shown
        self.assertIn("more:", text)

    def test_a_walked_answer_has_no_power_section_the_rails_are_rows(self) -> None:
        result = nbr.neighborhood(self._index(), "U1", 1, False)
        self.assertEqual(result["powerConnections"], [])
        self.assertNotIn("\npower ", neighborhood_text.render(result))

    def test_an_unconnected_power_pin_is_floating_not_a_power_connection(self) -> None:
        """KiCad types it ``power_in+no_connect``: a rail that nothing else is on is not a rail."""

        index = base._small_index()
        index["terminals"] += [
            {"componentUid": "cmp:u1", "reference": "U1", "pin": "6", "pinType": "POWER_IN", "netUid": "net:NC_U1_6",
             "netName": "NC_U1_6"},
            {"componentUid": "cmp:q1", "reference": "Q1", "pin": "3", "pinType": "POWER_IN", "netUid": "net:NC_Q1_3",
             "netName": "NC_Q1_3"},
        ]
        index["nets"] += [{"netUid": "net:NC_U1_6", "name": "NC_U1_6", "netClass": "Default"},
                          {"netUid": "net:NC_Q1_3", "name": "NC_Q1_3", "netClass": "Default"}]
        for ranked in (False, True):
            result = nbr.neighborhood(index, "U1", 1, True, ranked)
            self.assertEqual({row["net"] for row in result["powerConnections"]}, {"GND", "VIN"})
            self.assertEqual(result["totals"]["powerNets"], 2)
            floating = {(row["reference"], row["pin"]) for row in result["floatingPins"]}
            self.assertEqual(floating, {("U1", "5"), ("U1", "6"), ("Q1", "3")})  # the neighbour's too
            self.assertEqual(result["totals"]["floatingPins"], 3)
            self.assertEqual([row["reference"] for row in result["floatingPins"]][:2], ["U1", "U1"])  # the part's own first
        text = neighborhood_text.render(nbr.neighborhood(index, "U1", 1, True, True))
        self.assertIn("floating 3/3\npins\nU1.5,U1.6,Q1.3", text)
        self.assertIn("power 2/2", text)
        self.assertNotIn("NC_U1_6", text)


class NetNameTests(unittest.TestCase):
    """KiCad's ``{slash}`` escape: printed as ``/``, found spelled either way."""

    def _index(self) -> dict:
        index = _index(
            {"U1": [("1", "Net-(U1-A{slash}B)", "INPUT"), ("2", "GND", "POWER_IN")],
             "R1": [("1", "Net-(U1-A{slash}B)", "PASSIVE"), ("2", "GND", "PASSIVE")]},
            {"R1": "4.7k"},
        )
        index["nets"][1]["aliases"] = ["OLD{slash}NAME"]
        return index

    def test_the_escape_tokens_are_kicads_and_an_overbar_is_not_one(self) -> None:
        unescape = design_index.unescape_net_name
        self.assertEqual(unescape("Net-(U6-PA28{slash}~{RST})"), "Net-(U6-PA28/~{RST})")
        self.assertEqual(unescape("a{slash}b{slash}c"), "a/b/c")
        self.assertEqual(unescape("x{comma}y{colon}z{space}{dollar}{brace}"), "x,y:z ${")
        for unchanged in ("~{RST}", "{unknown}", "{slash", "plain", "/Sheet/SIG", ""):
            self.assertEqual(unescape(unchanged), unchanged)

    def test_a_net_is_found_by_either_spelling_and_by_an_alias_of_either(self) -> None:
        index = design_index.indexed(self._index())
        escaped = design_index.net(index, "Net-(U1-A{slash}B)")
        for spelling in ("Net-(U1-A/B)", "OLD/NAME", "OLD{slash}NAME", "net-(u1-a/b)"):
            self.assertEqual(design_index.net(index, spelling)["netUid"], escaped["netUid"], spelling)
        self.assertEqual(escaped["name"], "Net-(U1-A{slash}B)")  # REST keeps the index's spelling
        self.assertIsNone(design_index.net(index, "Net-(U1-A/C)"))
        # ``find_in_design``: a search for the netlist spelling finds the net.
        hit = design_index.find(index, "A/B", {"net"})
        self.assertEqual([row["name"] for row in hit], ["Net-(U1-A{slash}B)"])

    def test_both_presenters_print_the_slash(self) -> None:
        index = design_index.indexed(self._index())
        hood = neighborhood_text.render(nbr.neighborhood(index, "U1", 1, True, True))
        self.assertIn("Net-(U1-A/B)|0|U1.1,R1.1", hood.splitlines())
        self.assertNotIn("{slash}", hood)
        net = net_text.render({"revision": {}, "net": design_index.net(index, "Net-(U1-A/B)")})
        self.assertIn("net: Net-(U1-A/B)", net.splitlines())
        self.assertIn("alias: OLD/NAME", net.splitlines())
        self.assertNotIn("{slash}", net)


class CollidingNetNameTests(unittest.TestCase):
    """``a{slash}b`` (a label with a slash) beside a real ``a/b``: both would print ``a/b``."""

    ESCAPED, REAL = "Net-(U1-A{slash}B)", "Net-(U1-A/B)"

    def _index(self) -> dict:
        index = _index(
            {"U1": [("1", self.ESCAPED, "INPUT"), ("2", self.REAL, "INPUT"), ("3", "SOLO{slash}NET", "INPUT"), ("4", "GND", "POWER_IN")],
             "R1": [("1", self.ESCAPED, "PASSIVE"), ("2", "GND", "PASSIVE")],
             "R2": [("1", self.REAL, "PASSIVE"), ("2", "GND", "PASSIVE")],
             "R3": [("1", "SOLO{slash}NET", "PASSIVE"), ("2", "GND", "PASSIVE")]},
            {"R1": "1k", "R2": "2k", "R3": "3k"},
        )
        for terminal in index["terminals"]:
            if terminal["netName"] == self.ESCAPED:
                terminal["netName"] = self.REAL  # the PCB spells the escaped net with a slash too
        return index

    def test_the_colliding_printed_names_are_found(self) -> None:
        index = self._index()
        self.assertEqual(design_index.colliding_net_names(index), frozenset({self.REAL}))
        self.assertEqual(design_index.printed_net_name(self.ESCAPED, frozenset({self.REAL})), self.ESCAPED)
        self.assertEqual(design_index.printed_net_name(self.REAL, frozenset({self.REAL})), self.REAL)
        self.assertEqual(design_index.printed_net_name("SOLO{slash}NET"), "SOLO/NET")
        self.assertEqual(design_index.colliding_net_names(_index({"U1": [("1", "A{slash}B", "INPUT")]})), frozenset())

    def test_get_neighborhood_prints_the_spelling_a_net_lookup_accepts(self) -> None:
        index = design_index.indexed(self._index())
        hood = nbr.neighborhood(index, "U1", 1, True, True)
        text = neighborhood_text.render(hood, collisions=design_index.colliding_net_names(index))
        lines = text.splitlines()
        self.assertIn(f"{self.ESCAPED}|0|U1.1,R1.1", lines)
        self.assertIn(f"{self.REAL}|0|U1.2,R2.1", lines)
        self.assertIn("SOLO/NET|0|U1.3,R3.1", lines)  # no clash: the netlist spelling
        # Without the collisions (a cache miss) the old rule holds: every name prints with a slash.
        self.assertNotIn("{slash}", neighborhood_text.render(hood))

    def test_every_printed_name_round_trips_to_its_own_net(self) -> None:
        index = design_index.indexed(self._index())
        collisions = design_index.colliding_net_names(index)
        escaped, real = design_index.net(index, self.ESCAPED), design_index.net(index, self.REAL)
        self.assertNotEqual(escaped["netUid"], real["netUid"])
        self.assertEqual([pin["reference"] for pin in escaped["pins"]], ["R1", "U1"])
        self.assertEqual([pin["reference"] for pin in real["pins"]], ["R2", "U1"])  # not the escaped net's pins
        self.assertEqual(design_index.net(index, "SOLO/NET")["name"], "SOLO{slash}NET")  # no clash: either spelling
        for net in (escaped, real):
            text = net_text.render({"revision": {}, "net": net}, collisions=collisions)
            printed = text.splitlines()[0].removeprefix("net: ")
            self.assertEqual(design_index.net(index, printed)["netUid"], net["netUid"])
        self.assertEqual(net_text.render({"revision": {}, "net": escaped}, collisions=collisions).splitlines()[0], f"net: {self.ESCAPED}")

    def test_a_presenter_finds_the_collisions_of_the_cached_revision(self) -> None:
        design_index.clear_cache()
        self.addCleanup(design_index.clear_cache)
        document = design_index.indexed(self._index())
        design_index._store(("design-key-1", "", ""), document)
        self.assertEqual(design_index.colliding_net_names_of("design-key-1"), frozenset({self.REAL}))
        self.assertEqual(design_index.colliding_net_names_of("another-key"), frozenset())
        self.assertEqual(design_index.colliding_net_names_of(None), frozenset())
        from app.services.mcp import tools

        self.assertEqual(tools._collisions({"revision": {"designKey": "design-key-1"}}), frozenset({self.REAL}))
        self.assertEqual(tools._collisions({"revision": {}}), frozenset())


class PartRailsTests(unittest.TestCase):
    """A neighbour's ``rails`` cell: the power nets its pins tie to."""

    def _index(self) -> dict:
        return _index(
            {"U1": [("1", "VIN", "POWER_IN"), ("2", "GND", "POWER_IN"), ("3", "EN", "INPUT"), ("4", "SDA", "BIDIRECTIONAL")],
             "R1": [("1", "EN", "PASSIVE"), ("2", "VIN", "PASSIVE")],  # enable pull-up
             "R2": [("1", "SDA", "PASSIVE"), ("2", "+3V3", "PASSIVE")],  # pull-up on a rail U1 does not use
             "R3": [("1", "SDA", "PASSIVE"), ("2", "SCL", "PASSIVE")],  # on no rail
             "U2": [("1", "SDA", "BIDIRECTIONAL"), ("2", "+3V3", "POWER_IN"), ("3", "GND", "POWER_IN"), ("4", "NC", "NO_CONNECT")],
             "C1": [("1", "SDA", "PASSIVE"), ("2", "GND", "PASSIVE")],
             "J1": [("1", "+3V3", "POWER_OUT"), ("2", "GND", "POWER_OUT"), ("3", "VIN", "POWER_OUT")]},
            {"R1": "10k", "R2": "4.7k", "R3": "100", "C1": "10pF"},
        )

    def test_the_data_lists_a_neighbours_rails_and_not_the_start_parts(self) -> None:
        for walked in (True, False):
            hood = nbr.neighborhood(self._index(), "U1", 1, walked, True)
            rails = {part["reference"]: part["rails"] for part in hood["parts"]}
            self.assertEqual(rails["R1"], ["VIN"])
            self.assertEqual(rails["R2"], ["+3V3"])
            self.assertEqual(rails["R3"], [])
            self.assertEqual(rails["U2"], ["+3V3", "GND"])
            self.assertEqual(rails["C1"], ["GND"])
            self.assertEqual(hood["start"]["rails"], [])

    def test_the_text_has_a_rails_column_only_when_a_part_is_on_a_rail(self) -> None:
        lines = neighborhood_text.render(nbr.neighborhood(self._index(), "U1", 1, True, True)).splitlines()
        self.assertIn("ref|value|d|rails", lines)
        self.assertIn("R1|10k|1|VIN", lines)
        self.assertIn("R2|4.7k|1|+3V3", lines)
        self.assertIn("R3|100|1", lines)  # no rail: the cell is not printed
        self.assertIn("U2||1|+3V3,GND", lines)
        index = _index({"U1": [("1", "A", "INPUT")], "R1": [("1", "A", "PASSIVE"), ("2", "B", "PASSIVE")], "R2": [("1", "B", "PASSIVE")]})
        plain = neighborhood_text.render(nbr.neighborhood(index, "U1", 1, True, True))
        self.assertIn("ref|value|d", plain.splitlines())  # nothing on a rail: no column
        self.assertNotIn("rails", plain)

    def test_a_long_list_of_rails_is_cut_with_a_count(self) -> None:
        wiring = {"U1": [("1", "A", "INPUT")], "U2": [("0", "A", "INPUT")]}
        for number in range(1, 9):
            wiring["U2"].append((str(number), f"V{number}", "POWER_IN"))
            wiring[f"J{number}"] = [("1", f"V{number}", "POWER_OUT")]
        text = neighborhood_text.render(nbr.neighborhood(_index(wiring), "U1", 1, True, True))
        self.assertIn("U2||1|V1,V2,V3,V4 +4", text.splitlines())
        self.assertEqual(text.splitlines()[-1], neighborhood_text._MORE)


def _occurrence_index() -> dict:
    """A board with one part the index lists only as an assembly occurrence: a shield (no pin, off the board)."""

    index = base._small_index()
    index["sheetInstances"] = [
        {"sheetInstancePath": "/root", "sheetPath": "/", "page": "top.kicad_sch"},
        {"sheetInstancePath": "/root/sheet1", "sheetPath": "/Shields/", "page": "shields.kicad_sch"},
    ]
    index["assembly"] = {
        "default": {
            "occurrences": {"/root/sheet1/sym1": {"reference": "SHLD1", "excludeFromBom": True, "excludeFromBoard": True}},
            "components": {"SHLD1": {"excludeFromBom": True, "excludeFromBoard": True}},
        }
    }
    return index


class PinlessPartTests(unittest.TestCase):
    def test_a_part_the_assembly_names_but_the_index_has_no_component_for_gets_a_minimal_answer(self) -> None:
        index = _occurrence_index()
        result = nbr.neighborhood(index, "SHLD1", depth=1)
        self.assertEqual((result["parts"], result["nets"], result["powerConnections"], result["floatingPins"]), ([], [], [], []))
        self.assertEqual(result["start"]["reference"], "SHLD1")
        self.assertEqual(result["start"]["sheet"], "/Shields/")
        self.assertEqual(result["totals"], {"parts": 0, "nets": 0, "boundaryNets": 0, "floatingPins": 0, "powerNets": 0})
        self.assertEqual(neighborhood_text.render(result), "start: SHLD1\nsheet: /Shields/")
        # get_component answers too, with no pin and the assembly flags.
        component = design_index.component(design_index.indexed(index), "shld1")
        self.assertEqual(component["reference"], "SHLD1")
        self.assertEqual((component["pins"], component["value"], component["sheet"]), ([], "", "/Shields/"))
        self.assertEqual(component["assembly"], {"excludeFromBom": True, "excludeFromBoard": True})
        self.assertFalse(component["inBom"])

    def test_an_unknown_reference_is_still_not_found(self) -> None:
        with self.assertRaises(nbr.ReferenceNotFound):
            nbr.neighborhood(_occurrence_index(), "SHLD2")
        self.assertIsNone(design_index.component(design_index.indexed(_occurrence_index()), "SHLD2"))

    def test_a_component_without_terminals_is_a_minimal_answer_too(self) -> None:
        index = base._small_index()
        index["components"].append({"componentUid": "cmp:h1", "reference": "H1", "value": "M3", "footprint": "MountingHole:M3"})
        text = neighborhood_text.render(nbr.neighborhood(index, "H1"))
        self.assertEqual(text, "start: H1 M3\nfootprint: MountingHole:M3")

    def test_search_lists_an_occurrence_only_part(self) -> None:
        hits = design_index.find(design_index.indexed(_occurrence_index()), "SHLD", {"component"})
        self.assertEqual([hit["reference"] for hit in hits], ["SHLD1"])
        self.assertEqual(hits[0]["matched"], "reference")


class SheetTests(unittest.TestCase):
    def _index(self) -> dict:
        """``U1`` drawn on /S1/ (its index sheet), /S2/ and, ambiguously, a repeated sheet."""

        index = _index({"U1": [("1", "A", "INPUT"), ("2", "B", "INPUT"), ("3", "C", "INPUT")],
                        "R1": [("1", "A", "PASSIVE"), ("2", "B", "PASSIVE")]})
        index["components"][0]["schematicRefs"] = [{"sheetInstancePath": "/S1/"}]
        refs = {
            "A": [{"sheetPath": "/S1/", "pinUuids": ["pin-1"]}],
            "B": [{"sheetPath": "/S2/", "pinUuids": ["pin-2"]}],
            # The pin's UUID belongs to the file, so on a net spanning repeated instances it sits under both.
            "C": [{"sheetPath": "/R1/", "pinUuids": ["pin-3"]}, {"sheetPath": "/R2/", "pinUuids": ["pin-3"]}],
        }
        for net in index["nets"]:
            net["schematicRefs"] = refs[net["name"]]
        for terminal in index["terminals"]:
            terminal["schematicPinUuid"] = f"pin-{terminal['pin']}"
        return index

    def test_a_multi_unit_part_lists_every_sheet_its_pins_resolve_to(self) -> None:
        result = nbr.neighborhood(self._index(), "U1")
        self.assertEqual(result["start"]["sheets"], ["/S1/", "/S2/"])  # the index's sheet first; pin 3 is ambiguous
        self.assertEqual(result["start"]["sheet"], "/S1/")
        self.assertIn("sheet: /S1/,/S2/", neighborhood_text.render(result).splitlines())

    def test_many_sheets_are_cut_with_plus_n(self) -> None:
        index = self._index()
        index["components"][0]["schematicRefs"] = [{"sheetInstancePath": "/Z0/"}]
        net = index["nets"][0]
        net["schematicRefs"] = [{"sheetPath": f"/Z{n}/", "pinUuids": [f"u{n}"]} for n in range(1, 7)]
        index["terminals"] = [
            {"componentUid": "cmp:u1", "reference": "U1", "pin": str(n), "pinType": "INPUT", "netUid": "net:A",
             "netName": "A", "schematicPinUuid": f"u{n}"}
            for n in range(1, 7)
        ] + [{"componentUid": "cmp:r1", "reference": "R1", "pin": "1", "pinType": "PASSIVE", "netUid": "net:A", "netName": "A"}]
        line = next(line for line in neighborhood_text.render(nbr.neighborhood(index, "U1")).splitlines() if line.startswith("sheet:"))
        self.assertEqual(line, "sheet: /Z0/,/Z1/,/Z2/,/Z3/ +3")


class NetTextTests(unittest.TestCase):
    def test_a_row_is_a_part_with_its_pins_on_the_net_and_its_value(self) -> None:
        index = design_index.indexed(
            _index(
                {"U5": [("12", "V3P3", "POWER_IN"), ("30", "V3P3", "POWER_IN"), ("4", "GND", "POWER_IN")],
                 "C12": [("1", "V3P3", "PASSIVE"), ("2", "GND", "PASSIVE")],
                 "R3": [("1", "V3P3", "PASSIVE"), ("2", "SIG", "PASSIVE")]},
                {"U5": "STM32F405", "C12": "100nF", "R3": "10k"},
            )
        )
        text = net_text.render({"revision": {}, "net": design_index.net(index, "V3P3")}, base.COMMIT, "https://prism.test/x")
        self.assertEqual(
            text.splitlines(),
            ["net: V3P3", f"rev: {base.COMMIT}", "pins: 4", "parts 3/3", "pins|value|type", "C12.1|100nF", "R3.1|10k",
             "U5.12,U5.30|STM32F405|power_in", "link: https://prism.test/x"],
        )
        self.assertEqual(design_index.net(index, "V3P3")["pins"][0]["value"], "100nF")  # the REST pin carries it too

    def test_a_huge_net_lists_the_first_parts_and_says_shown_of_total(self) -> None:
        wiring = {"U1": [(str(n), "GND", "POWER_IN") for n in range(1, 41)]}
        for number in range(1, 1201):
            wiring[f"C{number}"] = [("1", "GND", "PASSIVE"), ("2", f"N{number}", "PASSIVE")]
        index = design_index.indexed(_index(wiring, {f"C{n}": "100nF" for n in range(1, 1201)}))
        net = design_index.net(index, "GND")
        full = len(json.dumps(net))
        self.assertGreater(full, 20_000)  # the JSON that used to be a stub
        text = net_text.render({"revision": {}, "net": net}, None, "https://prism.test/x")
        self.assertLessEqual(len(text.encode("utf-8")) + 80, net_text.BUDGET)
        self.assertGreater(len(text.encode("utf-8")) + 80, net_text.BUDGET - 200)
        lines = text.splitlines()
        self.assertIn("pins: 1240", lines)
        shown, total = (int(n) for n in lines[next(i for i, line in enumerate(lines) if line.startswith("parts "))].split()[1].split("/"))
        self.assertEqual(total, 1201)
        self.assertEqual(shown, sum(1 for line in lines if line.startswith("C") and "|" in line))
        self.assertEqual(lines[-2], net_text._MORE)
        self.assertEqual(lines[-1], "link: https://prism.test/x")  # the link survives the cut

    def test_class_and_aliases_are_printed_only_when_they_say_something(self) -> None:
        net = {"name": "X", "netClass": "Default", "aliases": [], "pins": [{"reference": "R1", "pin": "1", "value": ""}]}
        self.assertEqual(net_text.render({"net": net}).splitlines(), ["net: X", "pins: 1", "parts 1/1", "pins|value", "R1.1"])
        net.update(netClass="Power", aliases=["Y"])
        self.assertEqual(net_text.render({"net": net}).splitlines()[1:3], ["class: Power", "alias: Y"])


class FloatingFirstTests(unittest.TestCase):
    def test_the_start_parts_unconnected_pins_are_not_crowded_out_by_its_net_rows(self) -> None:
        components = [{"componentUid": "cmp:u1", "reference": "U1", "value": "FPGA", "footprint": ""}]
        terminals, nets = [], []
        for number in range(1, 301):  # far more net rows than the budget holds
            uid = f"net:SIGNAL_WITH_A_LONG_NAME_{number}"
            components.append({"componentUid": f"cmp:r{number}", "reference": f"R{number}", "value": "10k", "footprint": ""})
            nets.append({"netUid": uid, "name": f"SIGNAL_WITH_A_LONG_NAME_{number}", "netClass": ""})
            for part, pin in (("U1", str(number)), (f"R{number}", "1")):
                terminals.append({"componentUid": f"cmp:{part.lower()}", "reference": part, "pin": pin,
                                  "pinType": "PASSIVE", "netUid": uid, "netName": nets[-1]["name"]})
        for pin in ("A1", "A2", "A3"):  # unconnected: a net of one pin
            uid = f"net:unconnected-{pin}"
            nets.append({"netUid": uid, "name": f"unconnected-(U1-Pad{pin})", "netClass": ""})
            terminals.append({"componentUid": "cmp:u1", "reference": "U1", "pin": pin, "pinType": "PASSIVE",
                              "netUid": uid, "netName": nets[-1]["name"]})
        index = {"components": components, "nets": nets, "terminals": terminals}
        text = neighborhood_text.render(nbr.neighborhood(index, "U1", 1, True, True))
        self.assertLessEqual(len(text.encode()) + neighborhood_text._PREFIX_BYTES, neighborhood_text.BUDGET)
        self.assertIn("floating 3/3", text)
        self.assertIn("U1.A1,U1.A2,U1.A3", text.splitlines())
        self.assertRegex(text, r"nets \d+/300")  # the net rows are what was cut
        self.assertEqual(text.splitlines()[-1], neighborhood_text._MORE)


class NetToolTests(base._RouteBase):
    """``get_net`` through the route and the tool presenter."""

    def setUp(self) -> None:
        directory = tempfile.TemporaryDirectory()
        self.addCleanup(directory.cleanup)
        self.path = Path(directory.name) / "semantic-index.json"
        index = _index(
            {"U1": [("1", "Net-(U1-A{slash}B)", "INPUT"), ("2", "GND", "POWER_IN")],
             "R1": [("1", "Net-(U1-A{slash}B)", "PASSIVE"), ("2", "GND", "PASSIVE")]},
            {"U1": "MCU", "R1": "4.7k"},
        )
        self.path.write_text(json.dumps(index), encoding="utf-8")
        super().setUp()
        from starlette.testclient import TestClient

        from app.core.config import settings

        self.enterContext(mock.patch.object(settings, "PUBLIC_BASE_URL", "https://prism.test"))
        self.app = base._http_app(self.path)
        self.client = TestClient(self.app)

    def _call(self, arguments: dict) -> dict:
        from app.services.mcp import invoke, registry
        from app.services.mcp import tools as _tools  # noqa: F401 - registers the tools

        tool = registry.tool_named("get_net")
        raw = asyncio.run(invoke.call_tool(self.app, tool, arguments, authorization="Bearer unused"))
        return registry.present(tool, arguments, dict(raw))

    def test_the_rest_route_finds_the_net_by_either_spelling_and_returns_values(self) -> None:
        for name in ("Net-(U1-A/B)", "Net-(U1-A{slash}B)"):
            body = self.client.get(f"/api/v1/projects/p1/design/nets/{name}").json()
            self.assertEqual(body["net"]["name"], "Net-(U1-A{slash}B)", name)
            self.assertEqual([(p["reference"], p["value"]) for p in body["net"]["pins"]], [("R1", "4.7k"), ("U1", "MCU")])

    def test_the_tool_answers_one_compact_text_block_with_one_link(self) -> None:
        for spelling in ("Net-(U1-A/B)", "Net-(U1-A{slash}B)"):
            result = self._call({"project_id": "p1", "net": spelling})
            self.assertNotIn("structuredContent", result, spelling)
            (block,) = result["content"]
            lines = block["text"].splitlines()
            self.assertEqual(lines[1:3], ["net: Net-(U1-A/B)", f"rev: {base.COMMIT}"])
            self.assertIn("R1.1|4.7k", lines)
            self.assertIn("U1.1|MCU|input", lines)
            self.assertEqual(sum(1 for line in lines if line.startswith("link: ")), 1)
            self.assertNotIn("uri", block["text"])

    def test_a_pinned_revision_is_not_repeated_and_an_unknown_net_is_a_one_line_error(self) -> None:
        pinned = self._call({"project_id": "p1", "net": "GND", "revision": base.COMMIT})
        self.assertNotIn("rev:", pinned["content"][0]["text"])
        missing = self._call({"project_id": "p1", "net": "NOPE"})
        self.assertTrue(missing["isError"])
        from app.api.mcp import compact_error_result

        self.assertEqual(compact_error_result(missing)["content"][0]["text"].splitlines()[1], "error: net-not-found Net not found")


if __name__ == "__main__":
    unittest.main()
