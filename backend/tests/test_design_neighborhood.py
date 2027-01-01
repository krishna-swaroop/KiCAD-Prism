"""The circuit-neighbourhood query: traversal rules, ranking and the byte-budget fill, the route and real bundles.

The service tests run on a small hand-built semantic index so each rule has one
visible cause. The last class reads the committed ``rs-usb-pd`` golden (a real
board's semantic index) through the route.
"""

from __future__ import annotations

import asyncio
import json
import tempfile
import unittest
from pathlib import Path
from types import SimpleNamespace
from unittest import mock

from fastapi import Response

from app.api import project_design_query as api
from app.core.errors import NotFound
from app.services import semantic_index_bundle
from app.services.design_query import index as design_index
from app.services.design_query import neighborhood as nbr
from app.services.design_query import neighborhood_text

REPO = Path(__file__).resolve().parents[2]
REAL_BUNDLE = REPO / "native" / "parity" / "goldens" / "rs-usb-pd" / "semantic-index.json"
COMMIT = "1234567890abcdef1234567890abcdef12345678"
REVISION_KEY = "e" * 64
GENERATOR = "f" * 64


def _small_index() -> dict:
    """A regulator ``U1`` feeding a divider, with rails and a chain reaching two hops out.

    ``U1`` pins: 1 VIN (power_in), 2 GND (power_in), 3 SIG_A, 4 LOCAL, 5 unconnected.
    ``SIG_A`` -> R1, Q1; ``SIG_B`` -> R1, R2; ``SIG_C`` -> R2, U2; ``SIG_D`` -> Q1, R3;
    ``LOCAL`` -> C2; the ``VIN``/``GND`` rails reach C1, C2, R3, U2.
    """

    wiring = {
        "U1": [("1", "VIN", "POWER_IN"), ("2", "GND", "POWER_IN"), ("3", "SIG_A", "OUTPUT"),
               ("4", "LOCAL", "INPUT"), ("5", "NC_U1_5", "NO_CONNECT")],
        "R1": [("1", "SIG_A", "PASSIVE"), ("2", "SIG_B", "PASSIVE")],
        "Q1": [("1", "SIG_A", "PASSIVE"), ("2", "SIG_D", "PASSIVE")],
        "R2": [("1", "SIG_B", "PASSIVE"), ("2", "SIG_C", "PASSIVE")],
        "R3": [("1", "SIG_D", "PASSIVE"), ("2", "GND", "PASSIVE")],
        "C1": [("1", "VIN", "PASSIVE"), ("2", "GND", "PASSIVE")],
        "C2": [("1", "LOCAL", "PASSIVE"), ("2", "GND", "PASSIVE")],
        "U2": [("1", "SIG_C", "INPUT"), ("2", "GND", "POWER_IN"), ("3", "VIN", "POWER_IN")],
    }
    components = [
        {"componentUid": f"cmp:{ref.lower()}", "reference": ref, "value": f"val-{ref}", "footprint": f"fp-{ref}"}
        for ref in wiring
    ]
    terminals = []
    for ref, pins in wiring.items():
        for pin, net, pin_type in pins:
            terminals.append(
                {
                    "terminalUid": f"term:{ref}:{pin}",
                    "componentUid": f"cmp:{ref.lower()}",
                    "reference": ref,
                    "pin": pin,
                    "pinName": f"P{pin}",
                    "pinType": pin_type,
                    "netUid": f"net:{net}",
                    "netName": net,
                }
            )
    names = sorted({net for pins in wiring.values() for _p, net, _t in pins})
    nets = [{"netUid": f"net:{name}", "name": name, "netClass": "Default"} for name in names]
    return {"schema": "prism.semantic_index.a3", "components": components, "nets": nets, "terminals": terminals}


def _net(result: dict, name: str) -> dict:
    return next(net for net in result["nets"] if net["name"] == name)


class NeighborhoodTests(unittest.TestCase):
    def setUp(self) -> None:
        self.index = _small_index()

    def test_depth_one_lists_start_neighbours_nets_and_power_connections(self) -> None:
        result = nbr.neighborhood(self.index, "U1", depth=1)
        self.assertEqual(result["start"]["reference"], "U1")
        self.assertEqual(result["start"]["distance"], 0)
        self.assertEqual(result["start"]["value"], "val-U1")
        self.assertEqual([part["reference"] for part in result["parts"]], ["C2", "Q1", "R1"])
        self.assertTrue(all(part["distance"] == 1 for part in result["parts"]))
        self.assertEqual({net["name"] for net in result["nets"] if net["distance"] == 0}, {"SIG_A", "LOCAL"})
        # U1.5's net has one terminal: a floating pin, not a net of the circuit.
        self.assertEqual(result["floatingPins"], [{"reference": "U1", "id": None, "pin": "5", "net": "NC_U1_5"}])
        self.assertNotIn("NC_U1_5", {net["name"] for net in result["nets"]})
        sig_a = _net(result, "SIG_A")
        self.assertEqual([(p["reference"], p["pin"], p["pinType"]) for p in sig_a["pins"]],
                         [("U1", "3", "OUTPUT"), ("Q1", "1", "PASSIVE"), ("R1", "1", "PASSIVE")])  # the start part first
        self.assertEqual(sig_a["pinCount"], 3)
        self.assertFalse(result["truncated"])
        self.assertEqual(
            result["totals"],
            {"parts": 3, "nets": len(result["nets"]), "boundaryNets": 2, "floatingPins": 1, "powerNets": 2},
        )

    def test_power_nets_are_listed_as_connections_and_not_walked(self) -> None:
        result = nbr.neighborhood(self.index, "U1", depth=2)
        rails = {row["net"]: row for row in result["powerConnections"]}
        self.assertEqual(set(rails), {"GND", "VIN"})
        self.assertEqual(rails["VIN"]["pinTypes"], ["POWER_IN"])
        self.assertEqual([p["pin"] for p in rails["GND"]["pins"]], ["2"])
        # C1 sits only on the rails, so it is never reached; R3 is reached through SIG_D only.
        reached = {part["reference"] for part in result["parts"]}
        self.assertNotIn("C1", reached)
        self.assertEqual(reached, {"C2", "Q1", "R1", "R2", "R3"})
        self.assertNotIn("GND", {net["name"] for net in result["nets"]})
        self.assertNotIn("VIN", {net["name"] for net in result["nets"]})

    def test_a_net_is_power_by_pin_type_not_by_name(self) -> None:
        """A rail named like a signal is power when a power pin is on it; a net named GND is not when none is."""

        for terminal in self.index["terminals"]:
            if terminal["netName"] == "SIG_C" and terminal["reference"] == "U2":
                terminal["pinType"] = "POWER_OUT"
            if terminal["netName"] == "GND":
                terminal["pinType"] = "PASSIVE"
        result = nbr.neighborhood(self.index, "R2", depth=1)
        self.assertEqual([row["net"] for row in result["powerConnections"]], ["SIG_C"])
        self.assertEqual(result["powerConnections"][0]["pinTypes"], ["POWER_OUT"])
        # GND carries no power pin now, so it is walked like a signal net from R3.
        gnd = nbr.neighborhood(self.index, "R3", depth=1)
        self.assertIn("GND", {net["name"] for net in gnd["nets"]})
        self.assertFalse(_net(gnd, "GND")["power"])

    def test_exclude_power_nets_false_walks_the_rails(self) -> None:
        result = nbr.neighborhood(self.index, "U1", depth=1, exclude_power_nets=False)
        self.assertEqual(result["powerConnections"], [])
        self.assertEqual(result["totals"]["powerNets"], 0)
        self.assertEqual({part["reference"] for part in result["parts"]}, {"C1", "C2", "Q1", "R1", "R3", "U2"})
        self.assertTrue(_net(result, "VIN")["power"])
        self.assertFalse(_net(result, "SIG_A")["power"])
        self.assertFalse(result["excludePowerNets"])

    def test_depth_one_boundary_is_the_neighbours_other_nets(self) -> None:
        result = nbr.neighborhood(self.index, "U1", depth=1)
        self.assertFalse(_net(result, "SIG_A")["boundary"])  # R1, Q1, U1 are all inside
        self.assertFalse(_net(result, "LOCAL")["boundary"])
        sig_b = _net(result, "SIG_B")  # R1's other net reaches R2, which is outside
        self.assertTrue(sig_b["boundary"])
        self.assertEqual(sig_b["distance"], 1)
        self.assertEqual([(p["reference"], p["pin"]) for p in sig_b["pins"]], [("R1", "2")])
        ports = {port["net"]: port for port in result["boundaryPorts"]}
        self.assertEqual(set(ports), {"SIG_B", "SIG_D"})
        self.assertEqual(ports["SIG_B"]["outsideParts"], ["R2"])
        self.assertEqual(ports["SIG_B"]["outsidePinCount"], 1)
        self.assertEqual(ports["SIG_D"]["outsideParts"], ["R3"])

    def test_depth_two_pulls_the_next_ring_in_and_moves_the_boundary_out(self) -> None:
        one = nbr.neighborhood(self.index, "U1", depth=1)
        two = nbr.neighborhood(self.index, "U1", depth=2)
        self.assertEqual({part["reference"]: part["distance"] for part in two["parts"]},
                         {"C2": 1, "Q1": 1, "R1": 1, "R2": 2, "R3": 2})
        self.assertGreater(two["totals"]["parts"], one["totals"]["parts"])
        self.assertFalse(_net(two, "SIG_B")["boundary"])
        self.assertFalse(_net(two, "SIG_D")["boundary"])
        self.assertEqual(_net(two, "SIG_B")["pinCount"], 2)
        # R2 is at the depth limit: it is not expanded, but its other net is listed and
        # reaches U2, which is outside.
        sig_c = _net(two, "SIG_C")
        self.assertTrue(sig_c["boundary"])
        self.assertEqual(sig_c["distance"], 2)
        self.assertEqual([(port["net"], port["outsideParts"]) for port in two["boundaryPorts"]], [("SIG_C", ["U2"])])
        self.assertNotIn("U2", {part["reference"] for part in two["parts"]})

    def test_reference_lookup_is_case_insensitive_and_canonical(self) -> None:
        self.assertEqual(nbr.neighborhood(self.index, "u1")["start"]["reference"], "U1")

    def test_unknown_reference_raises(self) -> None:
        with self.assertRaises(nbr.ReferenceNotFound):
            nbr.neighborhood(self.index, "U99")

    def test_depth_is_clamped_to_the_supported_range(self) -> None:
        self.assertEqual(nbr.neighborhood(self.index, "U1", depth=9)["depth"], 2)
        self.assertEqual(nbr.neighborhood(self.index, "U1", depth=0)["depth"], 1)

    def test_a_part_with_no_pins_has_an_empty_neighbourhood(self) -> None:
        self.index["components"].append({"componentUid": "cmp:h1", "reference": "H1", "value": "", "footprint": ""})
        result = nbr.neighborhood(self.index, "H1", depth=2)
        self.assertEqual((result["parts"], result["nets"], result["powerConnections"]), ([], [], []))
        self.assertFalse(result["truncated"])

    def test_parts_and_nets_are_capped_with_the_truncated_flag(self) -> None:
        # A hub fanning out to many two-pin parts, each on its own net.
        hub = [{"componentUid": "cmp:hub", "reference": "UHUB", "value": "", "footprint": ""}]
        nets, terminals = [], []
        for number in range(1, 131):
            ref, net = f"R{number}", f"N{number}"
            hub.append({"componentUid": f"cmp:{ref}", "reference": ref, "value": "", "footprint": ""})
            nets.append({"netUid": f"net:{net}", "name": net, "netClass": "Default"})
            for part, pin in (("UHUB", str(number)), (ref, "1")):
                uid = "cmp:hub" if part == "UHUB" else f"cmp:{part}"
                terminals.append({"componentUid": uid, "reference": part, "pin": pin, "pinType": "PASSIVE",
                                  "netUid": f"net:{net}", "netName": net})
        index = {"components": hub, "nets": nets, "terminals": terminals}
        result = nbr.neighborhood(index, "UHUB", depth=1)
        self.assertTrue(result["truncated"])
        self.assertEqual(len(result["parts"]), nbr.MAX_PARTS)
        self.assertEqual(len(result["nets"]), nbr.MAX_NETS)
        self.assertEqual(result["totals"]["parts"], 130)
        self.assertEqual(result["totals"]["nets"], 130)
        # Nearest first, then natural order: R2 precedes R10, R100 comes last of the kept.
        self.assertEqual([part["reference"] for part in result["parts"][:3]], ["R1", "R2", "R3"])
        self.assertEqual(result["parts"][-1]["reference"], f"R{nbr.MAX_PARTS}")

    def test_pins_per_net_and_outside_parts_are_capped(self) -> None:
        components = [{"componentUid": "cmp:u", "reference": "U", "value": "", "footprint": ""}]
        terminals = [{"componentUid": "cmp:u", "reference": "U", "pin": "1", "pinType": "OUTPUT",
                      "netUid": "net:BUS", "netName": "BUS"}]
        for number in range(1, 41):
            components.append({"componentUid": f"cmp:r{number}", "reference": f"R{number}", "value": "", "footprint": ""})
            terminals.append({"componentUid": f"cmp:r{number}", "reference": f"R{number}", "pin": "1",
                              "pinType": "PASSIVE", "netUid": "net:BUS", "netName": "BUS"})
        index = {"components": components, "nets": [{"netUid": "net:BUS", "name": "BUS", "netClass": ""}], "terminals": terminals}
        result = nbr.neighborhood(index, "U", depth=1)
        bus = _net(result, "BUS")
        self.assertEqual(bus["pinCount"], 41)
        self.assertEqual(len(bus["pins"]), nbr.MAX_PINS_PER_NET)
        self.assertTrue(result["truncated"])
        self.assertFalse(bus["boundary"])

        # Same net seen from a neighbour at depth 1 of a *different* start: outside parts are named, capped.
        index["components"].append({"componentUid": "cmp:s", "reference": "S", "value": "", "footprint": ""})
        index["nets"].append({"netUid": "net:LINK", "name": "LINK", "netClass": ""})
        index["terminals"].extend(
            [{"componentUid": "cmp:s", "reference": "S", "pin": "1", "pinType": "PASSIVE", "netUid": "net:LINK", "netName": "LINK"},
             {"componentUid": "cmp:r1", "reference": "R1", "pin": "2", "pinType": "PASSIVE", "netUid": "net:LINK", "netName": "LINK"}]
        )
        from_s = nbr.neighborhood(index, "S", depth=1)
        port = next(row for row in from_s["boundaryPorts"] if row["net"] == "BUS")
        self.assertEqual(port["outsidePartCount"], 40)
        self.assertEqual(port["distance"], 1)
        self.assertEqual(len(port["outsideParts"]), nbr.MAX_OUTSIDE_PARTS)
        self.assertTrue(from_s["truncated"])

    def test_a_part_with_many_own_nets_still_shows_its_neighbours_boundary(self) -> None:
        """130 own nets must not crowd out the neighbours' nets or the boundary ports."""

        index = _fan_out(130)
        for depth, distances in ((1, {0, 1}), (2, {0, 1, 2})):
            result = nbr.neighborhood(index, "UBIG", depth=depth)
            self.assertTrue(result["truncated"])
            self.assertLessEqual(len(result["nets"]), nbr.MAX_NETS)
            self.assertEqual({net["distance"] for net in result["nets"]}, distances)
            self.assertTrue(any(net["boundary"] for net in result["nets"]))
            self.assertTrue(result["boundaryPorts"])
            self.assertLessEqual(len(result["boundaryPorts"]), nbr.MAX_PORTS)
            self.assertEqual(result["totals"]["boundaryNets"], 130)
            self.assertEqual(result["totals"]["nets"], 130 * (depth + 1))
        one = nbr.neighborhood(index, "UBIG", depth=1)
        self.assertEqual(one["boundaryPorts"][0]["outsideParts"], ["X1"])
        self.assertEqual(one["boundaryPorts"][0]["distance"], 1)
        # Boundary nets are not cut by their rank among all nets: ports come from every net.
        self.assertEqual([port["net"] for port in one["boundaryPorts"]][:3], ["OUT1", "OUT2", "OUT3"])

    def test_the_net_budget_has_a_floor_for_the_start_parts_own_nets(self) -> None:
        index = _fan_out(130)
        for depth, split in ((1, {0: 12, 1: 12}), (2, {0: 12, 1: 6, 2: 6})):
            nets = nbr.neighborhood(index, "UBIG", depth=depth)["nets"]
            counts = {distance: sum(1 for net in nets if net["distance"] == distance) for distance in split}
            self.assertEqual(counts, split)
            self.assertEqual(len(nets), nbr.MAX_NETS)
        # Under the cap nothing is cut.
        small = nbr.neighborhood(_fan_out(5), "UBIG", depth=1)
        self.assertEqual(len(small["nets"]), 10)
        self.assertFalse(small["truncated"] and len(small["nets"]) < 10)

    def test_a_listed_boundary_net_has_its_port_row(self) -> None:
        index = _fan_out(130)
        for depth in (1, 2):
            result = nbr.neighborhood(index, "UBIG", depth=depth)
            port_nets = {port["net"] for port in result["boundaryPorts"]}
            listed = [net["name"] for net in result["nets"] if net["boundary"]]
            self.assertTrue(listed)
            self.assertTrue(set(listed) <= port_nets, f"depth {depth}")
            self.assertEqual(len(result["boundaryPorts"]), nbr.MAX_PORTS)
        # Listed boundary nets come first even when other boundary nets are nearer or sort earlier.
        index = _fan_out(30)
        listed_first = nbr.neighborhood(index, "UBIG", depth=1)
        names = [port["net"] for port in listed_first["boundaryPorts"]]
        shown = {net["name"] for net in listed_first["nets"] if net["boundary"]}
        self.assertEqual(set(names[: len(shown)]), shown)

    def test_the_start_parts_pins_are_never_cut_from_a_crowded_net(self) -> None:
        components = [{"componentUid": "cmp:u1", "reference": "U1", "value": "", "footprint": ""}]
        terminals = [{"componentUid": "cmp:u1", "reference": "U1", "pin": "7", "pinType": "OUTPUT",
                      "netUid": "net:BUS", "netName": "BUS"}]
        for number in range(1, 9):  # C1..C8 sort before U1
            components.append({"componentUid": f"cmp:c{number}", "reference": f"C{number}", "value": "", "footprint": ""})
            terminals.append({"componentUid": f"cmp:c{number}", "reference": f"C{number}", "pin": "1",
                              "pinType": "PASSIVE", "netUid": "net:BUS", "netName": "BUS"})
        index = {"components": components, "nets": [{"netUid": "net:BUS", "name": "BUS", "netClass": ""}], "terminals": terminals}
        bus = _net(nbr.neighborhood(index, "U1", depth=1), "BUS")
        self.assertEqual(bus["pinCount"], 9)
        self.assertEqual(len(bus["pins"]), nbr.MAX_PINS_PER_NET)
        self.assertEqual(bus["pins"][0]["reference"], "U1")
        self.assertEqual([pin["reference"] for pin in bus["pins"][1:]], ["C1", "C2", "C3", "C4"])

    def test_single_pin_nets_are_floating_pins_and_do_not_use_the_net_cap(self) -> None:
        index = _fan_out(3)
        for number in range(1, 61):
            net = f"NC{number}"
            index["nets"].append({"netUid": f"net:{net}", "name": net, "netClass": "Default"})
            index["terminals"].append({"componentUid": "cmp:ubig", "reference": "UBIG", "pin": f"N{number}",
                                       "pinType": "NO_CONNECT", "netUid": f"net:{net}", "netName": net})
        result = nbr.neighborhood(index, "UBIG", depth=1)
        self.assertEqual(result["totals"]["floatingPins"], 60)
        self.assertEqual(len(result["floatingPins"]), nbr.MAX_FLOATING)
        self.assertEqual(result["floatingPins"][0], {"reference": "UBIG", "id": None, "pin": "N1", "net": "NC1"})
        self.assertEqual(result["totals"]["nets"], 6)  # IN1-3 and OUT1-3
        self.assertNotIn("NC1", {net["name"] for net in result["nets"]})
        self.assertTrue(result["truncated"])

    def test_power_connections_cap_their_pins(self) -> None:
        index = _small_index()
        index["terminals"].extend(
            {"componentUid": "cmp:u1", "reference": "U1", "pin": f"G{number}", "pinType": "PASSIVE",
             "netUid": "net:GND", "netName": "GND"}
            for number in range(10)
        )
        gnd = next(row for row in nbr.neighborhood(index, "U1")["powerConnections"] if row["net"] == "GND")
        self.assertEqual(gnd["pinCount"], 11)
        self.assertEqual(len(gnd["pins"]), nbr.MAX_POWER_PINS)

    def test_duplicate_references_stay_separate_parts_with_an_id(self) -> None:
        """Two ``R?`` are two parts, told apart by footprint UUID, else component id; unique refs have none."""

        index = _small_index()
        for uid, footprint, net, pin in (("cmp:dup1", "fp-uuid-dup1", "LOCAL", "5"), ("cmp:dup2", None, "SIG_A", "5")):
            record = {"componentUid": uid, "reference": "R?", "value": "10k", "footprint": "", "schematicRefs": [], "pcbRefs": []}
            if footprint:
                record["pcbRefs"] = [{"footprintUuid": footprint}]
            index["components"].append(record)
            index["terminals"].append({"componentUid": uid, "reference": "R?", "pin": pin, "pinType": "PASSIVE",
                                       "netUid": f"net:{net}", "netName": net})
        result = nbr.neighborhood(index, "U1", depth=1)
        dups = [part for part in result["parts"] if part["reference"] == "R?"]
        self.assertEqual({part["id"] for part in dups}, {"fp-uuid-dup1", "cmp:dup2"})
        self.assertEqual(len(dups), 2)
        self.assertTrue(all(part["id"] is None for part in result["parts"] if part["reference"] != "R?"))
        self.assertIsNone(result["start"]["id"])
        text = neighborhood_text.render(result, COMMIT)
        self.assertIn("ref|value|d|id|rails", text.splitlines())
        self.assertIn("R?|10k|1|fp-uuid-dup1", text.splitlines())
        self.assertIn("R?|10k|1|cmp:dup2", text.splitlines())
        self.assertIn("C2|val-C2|1||GND", text.splitlines())  # a unique reference has an empty id cell; its rail is GND
        self.assertIn("Q1|val-Q1|1", text.splitlines())  # no id, no rail: the trailing cells are dropped

    def test_identical_pin_numbers_on_a_shared_net_keep_both_parts_and_what_lies_beyond(self) -> None:
        """Two ``R?`` both have a pin 1 on SIG_A: both are members; the second one's other net is walked."""

        index = _small_index()
        index["components"].append({"componentUid": "cmp:zz", "reference": "Z1", "value": "", "footprint": ""})
        index["nets"].append({"netUid": "net:SIG_Y", "name": "SIG_Y", "netClass": "Default"})
        for uid, net, pin in (("cmp:dup1", "SIG_A", "1"), ("cmp:dup2", "SIG_A", "1"), ("cmp:dup2", "SIG_Y", "2"), ("cmp:zz", "SIG_Y", "1")):
            if not any(c["componentUid"] == uid for c in index["components"]):
                index["components"].append({"componentUid": uid, "reference": "R?", "value": "", "footprint": ""})
            ref = "Z1" if uid == "cmp:zz" else "R?"
            index["terminals"].append({"componentUid": uid, "reference": ref, "pin": pin, "pinType": "PASSIVE",
                                       "netUid": f"net:{net}", "netName": net})
        result = nbr.neighborhood(index, "U1", depth=2)
        self.assertEqual([p["reference"] for p in result["parts"]].count("R?"), 2)
        self.assertIn("Z1", {p["reference"] for p in result["parts"]})  # beyond the second R?
        sig_a = _net(result, "SIG_A")
        self.assertEqual(sig_a["pinCount"], 5)  # U1.3, R1.1, Q1.1 and both R?.1
        self.assertEqual({pin["id"] for pin in sig_a["pins"] if pin["reference"] == "R?"}, {"cmp:dup1", "cmp:dup2"})
        self.assertEqual(result["totals"]["parts"], len(result["parts"]))
        text = neighborhood_text.render(result)
        self.assertIn("R?[cmp:dup1].1", text)
        self.assertIn("R?[cmp:dup2].1", text)

    def test_the_start_part_of_a_repeated_reference_is_the_one_get_component_returns(self) -> None:
        index = _small_index()
        index["components"].append({"componentUid": "cmp:u1b", "reference": "U1", "value": "second", "footprint": "",
                                    "schematicRefs": [], "pcbRefs": []})
        index["indexes"] = {"componentByReference": {"U1": len(index["components"]) - 1}}  # later wins
        wanted = design_index.component(index, "U1")["componentUid"]
        self.assertEqual(wanted, "cmp:u1b")
        result = nbr.neighborhood(index, "U1")
        self.assertEqual(result["start"]["value"], "second")
        self.assertEqual(result["start"]["id"], "cmp:u1b")
        # A case variant resolves as get_component resolves it (the index is keyed by the exact reference).
        self.assertEqual(
            nbr.neighborhood(index, "u1")["start"]["id"], design_index.component(index, "u1")["componentUid"]
        )
        # REF[id] picks one; the other component keeps its own terminals.
        first = nbr.neighborhood(index, "U1[cmp:u1]")
        self.assertEqual(first["start"]["id"], "cmp:u1")
        self.assertEqual(first["start"]["reference"], "U1")
        self.assertTrue(first["parts"])
        self.assertEqual(nbr.neighborhood(index, "U1[cmp:u1b]")["parts"], [])

    def test_get_component_takes_the_id_as_ref_form_or_argument(self) -> None:
        index = _small_index()
        for uid, footprint in (("cmp:dup1", "fp-uuid-dup1"), ("cmp:dup2", None)):
            record = {"componentUid": uid, "reference": "R?", "value": "", "footprint": "", "schematicRefs": [], "pcbRefs": []}
            if footprint:
                record["pcbRefs"] = [{"footprintUuid": footprint}]
            index["components"].append(record)
            index["terminals"].append({"componentUid": uid, "reference": "R?", "pin": uid[-1], "pinType": "PASSIVE",
                                       "netUid": "net:LOCAL", "netName": "LOCAL"})
        doc = design_index.indexed(index)
        for args in (("R?[fp-uuid-dup1]", None), ("R?", "fp-uuid-dup1"), ("R?[cmp:dup1]", None)):
            found = design_index.component(doc, *args)
            self.assertEqual(found["componentUid"], "cmp:dup1", args)
            self.assertEqual([pin["pin"] for pin in found["pins"]], ["1"])  # not the other R?'s pin
        self.assertEqual(design_index.component(doc, "R?[cmp:dup2]")["componentUid"], "cmp:dup2")
        self.assertIsNone(design_index.component(doc, "R?[nope]"))
        self.assertIsNone(design_index.component(doc, "U1", "cmp:dup1"))  # the id must belong to that reference
        self.assertEqual(design_index.component(doc, "U1")["reference"], "U1")

    def test_a_duplicate_reference_does_not_pull_in_the_other_parts_nets(self) -> None:
        index = _small_index()
        for uid, net in (("cmp:dup1", "SIG_A"), ("cmp:dup2", "SIG_Z")):
            index["components"].append({"componentUid": uid, "reference": "R?", "value": "", "footprint": ""})
            if net == "SIG_Z":
                index["nets"].append({"netUid": "net:SIG_Z", "name": "SIG_Z", "netClass": "Default"})
            index["terminals"].append({"componentUid": uid, "reference": "R?", "pin": "1", "pinType": "PASSIVE",
                                       "netUid": f"net:{net}", "netName": net})
        result = nbr.neighborhood(index, "U1", depth=2)
        # q2 touches only SIG_Z, which nothing in the neighbourhood reaches.
        self.assertEqual([p["reference"] for p in result["parts"]].count("R?"), 1)
        self.assertNotIn("SIG_Z", {net["name"] for net in result["nets"]})

    def test_the_start_part_names_its_sheet_and_no_per_net_geometry_ids_are_emitted(self) -> None:
        index = _small_index()
        index["components"][0]["schematicRefs"] = [{"sheetInstancePath": "/Power/ADC1/", "page": "x.kicad_sch"}]
        index["nets"][0]["schematicRefs"] = [{"wireUuids": ["w1"], "labelUuids": ["l1"], "junctionUuids": ["j1"]}]
        result = nbr.neighborhood(index, "U1")
        self.assertEqual(result["start"]["sheet"], "/Power/ADC1/")
        text = neighborhood_text.render(result, COMMIT)
        self.assertIn("sheet: /Power/ADC1/", text.splitlines())
        for geometry in ("w1", "l1", "j1", "wireUuids"):
            self.assertNotIn(geometry, text)

    def test_an_absorbed_alias_name_resolves_to_the_same_net(self) -> None:
        """A terminal carrying an alias name (no uid) joins the net that absorbed it."""

        self.index["nets"][self.index["nets"].index(_find(self.index["nets"], "SIG_A"))]["aliases"] = ["OLD_A"]
        self.index["terminals"].append(
            {"componentUid": "cmp:r3", "reference": "R3", "pin": "3", "pinType": "PASSIVE", "netUid": None, "netName": "OLD_A"}
        )
        result = nbr.neighborhood(self.index, "U1", depth=1)
        self.assertIn("R3", {part["reference"] for part in result["parts"]})


def _fan_out(count: int) -> dict:
    """``UBIG`` with ``count`` own nets, each to a neighbour ``Rn``, whose other net leads on to ``Xn``, then ``Yn``.

    ``INn`` (UBIG-Rn, distance 0), ``OUTn`` (Rn-Xn, boundary at depth 1) and ``FARn`` (Xn-Yn, boundary at depth 2).
    """

    components = [{"componentUid": "cmp:ubig", "reference": "UBIG", "value": "", "footprint": ""}]
    nets: list[dict] = []
    terminals: list[dict] = []

    def wire(net: str, *pins: tuple[str, str]) -> None:
        nets.append({"netUid": f"net:{net}", "name": net, "netClass": "Default"})
        terminals.extend(
            {"componentUid": f"cmp:{ref.lower()}", "reference": ref, "pin": pin, "pinType": "PASSIVE",
             "netUid": f"net:{net}", "netName": net}
            for ref, pin in pins
        )

    for number in range(1, count + 1):
        for prefix in ("R", "X", "Y"):
            components.append({"componentUid": f"cmp:{prefix.lower()}{number}", "reference": f"{prefix}{number}",
                               "value": "", "footprint": ""})
        wire(f"IN{number}", ("UBIG", str(number)), (f"R{number}", "1"))
        wire(f"OUT{number}", (f"R{number}", "2"), (f"X{number}", "1"))
        wire(f"FAR{number}", (f"X{number}", "2"), (f"Y{number}", "1"))
    return {"components": components, "nets": nets, "terminals": terminals}


def _find(nets: list[dict], name: str) -> dict:
    return next(net for net in nets if net["name"] == name)


def _sections(text: str) -> dict[str, tuple[int, int, int]]:
    """``{title: (shown, total, rows printed)}`` for each ``title shown/total`` line of a compact text."""

    import re

    lines = text.splitlines()
    found: dict[str, tuple[int, int, int]] = {}
    for position, line in enumerate(lines):
        match = re.fullmatch(r"(parts|nets|power|floating) (\d+)/(\d+)", line)
        if not match:
            continue
        rows = 0
        if int(match[2]):
            end = next((i for i in range(position + 1, len(lines)) if re.fullmatch(r"[a-z]+ \d+/\d+|more: .*", lines[i])), len(lines))
            rows = end - position - 2
            if match[1] == "floating":
                cells = lines[position + 2].replace(" +", ",+").split(",")
                rows = len([cell for cell in cells if cell and not cell.startswith("+")])
        found[match[1]] = (int(match[2]), int(match[3]), rows)
    return found


class _RouteBase(unittest.TestCase):
    index: dict
    path: Path

    def setUp(self) -> None:
        design_index.clear_cache()
        self.addCleanup(design_index.clear_cache)
        artifact = semantic_index_bundle.ArtifactFile(self.path, REVISION_KEY, GENERATOR)
        self.enterContext(mock.patch.object(design_index.semantic_index_service, "artifact_file", return_value=artifact))
        self.enterContext(mock.patch.object(api, "get_project_for_role_or_404", return_value=SimpleNamespace(id="p1")))
        self.resolve = self.enterContext(mock.patch.object(api.design_revision, "resolve", return_value=COMMIT))

    def _get(
        self,
        ref: str,
        *,
        depth: int = 1,
        exclude_power_nets: bool = True,
        ranked: bool = False,
        revision: str | None = None,
    ):
        response = Response()
        user = SimpleNamespace(role="viewer", email="viewer@example.com", name="Viewer")
        payload = asyncio.run(
            api.get_design_neighborhood(
                "p1", response, ref, depth=depth, exclude_power_nets=exclude_power_nets, ranked=ranked,
                revision=revision, user=user
            )
        )
        api.DesignNeighborhoodOut(**payload)
        return payload, response


class NeighborhoodRouteTests(_RouteBase):
    def setUp(self) -> None:
        directory = tempfile.TemporaryDirectory()
        self.addCleanup(directory.cleanup)
        self.path = Path(directory.name) / "semantic-index.json"
        self.path.write_text(json.dumps(_small_index()), encoding="utf-8")
        super().setUp()

    def test_the_answer_names_the_revision_and_matches_the_service(self) -> None:
        payload, response = self._get("U1", depth=2)
        self.assertEqual(payload["revision"], {"commit": COMMIT, "designKey": REVISION_KEY})
        self.assertEqual(payload["neighborhood"]["totals"]["parts"], 5)
        self.assertEqual(response.headers["cache-control"], "private, no-cache")

    def test_a_full_sha_is_served_with_the_immutable_cache_header(self) -> None:
        _payload, response = self._get("U1", revision=COMMIT)
        self.assertEqual(response.headers["cache-control"], api.PINNED_CACHE_CONTROL)

    def test_an_unknown_reference_is_a_404(self) -> None:
        with self.assertRaises(NotFound) as caught:
            self._get("U99")
        self.assertEqual(caught.exception.code, "component-not-found")

    def test_the_route_declares_depth_one_or_two(self) -> None:
        depth = next(p for p in api.router.routes if getattr(p, "path", "").endswith("/neighborhood")).dependant.query_params
        by_name = {param.name: param for param in depth}
        self.assertEqual(set(by_name), {"depth", "exclude_power_nets", "ranked", "revision"})
        constraints = " ".join(str(item) for item in by_name["depth"].field_info.metadata)
        self.assertIn("ge=1", constraints)
        self.assertIn("le=2", constraints)


class RealBundleTests(_RouteBase):
    """``rs-usb-pd``: the USB-PD trigger board's own semantic index."""

    path = REAL_BUNDLE

    def test_the_pd_controller_neighbourhood(self) -> None:
        payload, _response = self._get("U1", depth=1)
        result = payload["neighborhood"]
        self.assertEqual(result["start"]["value"], "CYPD3177-24LQ")
        rails = {row["net"]: row["pinTypes"] for row in result["powerConnections"]}
        self.assertEqual(
            rails,
            {"GND": ["POWER_IN"], "Net-(U1-VCCD)": ["POWER_OUT"], "V3P3": ["POWER_OUT"], "VCC_USB_PD_IN": ["POWER_IN"]},
        )
        names = {net["name"] for net in result["nets"]}
        self.assertFalse(names & set(rails))
        self.assertIn("VCC_USB_PD_OUT", names)  # U1.11 is a plain output pin, so the index marks no power
        self.assertFalse(_net(result, "VCC_USB_PD_OUT")["power"])
        parts = {part["reference"] for part in result["parts"]}
        self.assertTrue({"J1", "Q2", "R5"} <= parts)
        self.assertNotIn("C1", parts)  # a VCC_USB_PD_IN/GND decoupling cap: reachable only through power rails
        self.assertTrue(_net(result, "Net-(D1-A)")["boundary"])
        # 22 of U1's 37 non-power nets are single-pin: reported apart, not as nets.
        self.assertEqual(result["totals"]["floatingPins"], 22)
        self.assertEqual(result["totals"]["nets"], 15)
        self.assertEqual({row["reference"] for row in result["floatingPins"]} - {"U1", "J1"}, set())
        self.assertEqual(result["totals"]["parts"], len(result["parts"]))

    def test_depth_two_is_a_superset(self) -> None:
        one = self._get("U1", depth=1)[0]["neighborhood"]
        two = self._get("U1", depth=2)[0]["neighborhood"]
        self.assertLess(one["totals"]["parts"], two["totals"]["parts"])
        self.assertTrue({p["reference"] for p in one["parts"]} <= {p["reference"] for p in two["parts"]})
        self.assertFalse(_net(two, "Net-(D1-A)")["boundary"])

    def test_power_nets_walk_when_asked(self) -> None:
        walked = self._get("U1", depth=1, exclude_power_nets=False)[0]["neighborhood"]
        self.assertEqual(walked["powerConnections"], [])
        self.assertTrue(_net(walked, "GND")["power"])
        self.assertIn("C1", {part["reference"] for part in walked["parts"]})


def _http_app(path: Path):
    """The design-query router alone, with the viewer check stood in, for real HTTP parsing."""

    from fastapi import FastAPI

    from app.core import security

    from app.core.errors import install_error_handlers

    app = FastAPI()
    install_error_handlers(app)
    app.include_router(api.router, prefix="/api/v1/projects")
    user = SimpleNamespace(role="viewer", email="viewer@example.com", name="Viewer")
    app.dependency_overrides[security.require_viewer] = lambda: user
    return app


class HttpAndMcpTests(_RouteBase):
    def setUp(self) -> None:
        directory = tempfile.TemporaryDirectory()
        self.addCleanup(directory.cleanup)
        self.path = Path(directory.name) / "semantic-index.json"
        self.path.write_text(json.dumps(_small_index()), encoding="utf-8")
        super().setUp()
        from starlette.testclient import TestClient

        self.app = _http_app(self.path)
        self.client = TestClient(self.app)
        self.url = "/api/v1/projects/p1/design/components/U1/neighborhood"

    def test_depth_outside_one_or_two_is_a_422_over_http(self) -> None:
        for depth in (0, 3):
            self.assertEqual(self.client.get(self.url, params={"depth": depth}).status_code, 422)
        self.assertEqual(self.client.get(self.url, params={"depth": 2}).status_code, 200)

    def test_the_http_answer_has_the_documented_shape(self) -> None:
        body = self.client.get(self.url, params={"depth": 1, "exclude_power_nets": "false"}).json()
        self.assertEqual(set(body["neighborhood"]),
                         {"start", "depth", "excludePowerNets", "parts", "nets", "boundaryPorts", "floatingPins",
                          "powerConnections", "totals", "truncated"})
        self.assertEqual(body["neighborhood"]["powerConnections"], [])

    def _call(self, arguments: dict) -> dict:
        """The tool as ``/mcp`` runs it: the route call, then the tool's presenter."""

        from app.services.mcp import invoke, registry
        from app.services.mcp import tools as _tools  # noqa: F401 - registers the tools

        tool = registry.tool_named("get_neighborhood")
        raw = asyncio.run(invoke.call_tool(self.app, tool, arguments, authorization="Bearer unused"))
        return raw, registry.present(tool, arguments, dict(raw))

    def test_the_mcp_tool_round_trips_exclude_power_nets_false(self) -> None:
        raw, walked = self._call({"project_id": "p1", "reference": "U1", "depth": 1, "exclude_power_nets": False})
        hood = raw["structuredContent"]["neighborhood"]  # what the route answered, before the presenter
        self.assertFalse(hood["excludePowerNets"])
        self.assertEqual(hood["powerConnections"], [])
        self.assertIn("VIN", {net["name"] for net in hood["nets"]})
        self.assertIn("power_nets: walked", walked["content"][0]["text"])
        self.assertIn("name|d|p|pins", walked["content"][0]["text"])
        _raw, default = self._call({"project_id": "p1", "reference": "U1"})
        text = default["content"][0]["text"]
        self.assertIn("power 2/2", text)
        self.assertIn("VIN|U1.1|C1 val-C1", text.splitlines())  # the rail, the part's pin, the cap on the rail/GND pair
        self.assertNotIn("power_nets: walked", text)
        self.assertNotIn("|p|", text)

    def test_the_tool_asks_the_route_for_ranked_rows(self) -> None:
        raw, _text = self._call({"project_id": "p1", "reference": "U1"})
        # Ranked rows keep the start part's nets first, in the order of its pins (SIG_A is pin 3, LOCAL pin 4).
        names = [net["name"] for net in raw["structuredContent"]["neighborhood"]["nets"]]
        self.assertEqual(names[:2], ["SIG_A", "LOCAL"])

    def test_the_revision_is_stated_only_when_the_caller_did_not_pin_a_full_sha(self) -> None:
        _raw, open_ = self._call({"project_id": "p1", "reference": "U1"})
        self.assertIn(f"rev: {COMMIT}", open_["content"][0]["text"].splitlines())
        _raw, pinned = self._call({"project_id": "p1", "reference": "U1", "revision": COMMIT})
        self.assertNotIn("rev:", pinned["content"][0]["text"])
        _raw, named = self._call({"project_id": "p1", "reference": "U1", "revision": "main"})
        self.assertIn(f"rev: {COMMIT}", named["content"][0]["text"].splitlines())  # a branch moves: say where it was

    def test_the_result_is_one_compact_text_block_without_structured_content(self) -> None:
        from app.services.mcp import invoke

        _raw, result = self._call({"project_id": "p1", "reference": "U1", "depth": 2})
        self.assertNotIn("structuredContent", result)
        self.assertFalse(result["isError"])
        self.assertEqual(result["_meta"], {"source": "prism", "untrusted": True})
        (block,) = result["content"]
        self.assertEqual(block["type"], "text")
        lines = block["text"].splitlines()
        self.assertEqual(lines[0], invoke.DATA_PREFIX)
        self.assertEqual(lines[1], "start: U1 val-U1")
        self.assertNotIn("{", block["text"])
        self.assertIn("rev: " + COMMIT, lines)

    def test_a_compact_tool_is_flagged_and_no_tool_advertises_an_output_schema(self) -> None:
        from app.services.mcp import registry
        from app.services.mcp import tools as _tools  # noqa: F401 - registers the tools

        compact = registry.tool_definition(registry.tool_named("get_neighborhood"))
        self.assertNotIn("outputSchema", compact)
        self.assertTrue(compact["annotations"]["readOnlyHint"])
        self.assertNotIn("outputSchema", registry.tool_definition(registry.tool_named("get_net")))
        self.assertTrue(registry.tool_named("get_neighborhood").compact)
        self.assertTrue(registry.tool_named("get_net").compact)  # one text block, no structured content

    def test_an_unknown_reference_is_a_one_line_error(self) -> None:
        raw, missing = self._call({"project_id": "p1", "reference": "U99"})
        self.assertTrue(missing["isError"])
        from app.api.mcp import compact_error_result

        missing = compact_error_result(missing)
        self.assertEqual(missing["content"][0]["text"].splitlines()[1], "error: component-not-found Component not found")
        self.assertNotIn("structuredContent", missing)  # never on the wire
        self.assertEqual(missing["_structured"]["error"]["status"], 404)  # /mcp keeps it for the audit log


class LargePartTests(_RouteBase):
    """``rs-cynthion`` IC1 (about 400 pins): the answer fills the budget and says what it cut."""

    path = REPO / "native" / "parity" / "goldens" / "rs-cynthion" / "semantic-index.json"

    def test_the_ranked_text_fills_the_budget_and_keeps_every_count_exact(self) -> None:
        for depth in (1, 2):
            payload, _response = self._get("IC1", depth=depth, ranked=True)
            result = payload["neighborhood"]
            self.assertTrue(result["truncated"])
            text = neighborhood_text.render(result, COMMIT)
            size = len(text.encode("utf-8")) + 80
            self.assertLessEqual(size, neighborhood_text.BUDGET)
            # A cut answer is filled to the budget: the next row (well under 400 B) did not fit.
            self.assertGreater(size, neighborhood_text.BUDGET - 400, f"depth {depth}")
            sections = _sections(text)
            for title, (shown, _total, rows) in sections.items():
                self.assertEqual(shown, rows, f"{title} at depth {depth}")
            self.assertEqual(sections["nets"][1], result["totals"]["nets"])
            self.assertEqual(sections["power"][0], sections["power"][1])  # the part's rails are always listed
            self.assertTrue(text.endswith(neighborhood_text._MORE))
            self.assertNotIn("\nboundary ", text)  # the outside parts are a column of nets
        two = self._get("IC1", depth=2, ranked=True)[0]["neighborhood"]
        self.assertIn(2, {net["distance"] for net in two["nets"]})

    def test_the_start_parts_own_pins_come_first_and_show_more_than_the_old_row_cap(self) -> None:
        result = self._get("IC1", depth=1, ranked=True)[0]["neighborhood"]
        own = [net for net in result["nets"] if net["distance"] == 0]
        self.assertGreater(len(own), nbr.MAX_NETS // 2)  # the capped answer lists 12 of them
        first_nets = [net["distance"] for net in result["nets"]]
        self.assertEqual(first_nets, sorted(first_nets))
        text = neighborhood_text.render(result, COMMIT)
        self.assertGreater(_sections(text)["nets"][0], nbr.MAX_NETS)

    def test_the_capped_answer_of_the_route_is_unchanged_without_ranked(self) -> None:
        result = self._get("IC1", depth=1)[0]["neighborhood"]
        self.assertLessEqual(len(result["nets"]), nbr.MAX_NETS)
        self.assertLessEqual(len(result["parts"]), nbr.MAX_PARTS)

    def test_the_net_with_a_slash_escape_is_printed_with_a_slash_and_found_either_way(self) -> None:
        index = json.loads(self.path.read_text(encoding="utf-8"))
        escaped = next(net["name"] for net in index["nets"] if "{slash}" in net["name"])
        plain = escaped.replace("{slash}", "/")
        self.assertEqual(design_index.net(index, escaped)["netUid"], design_index.net(index, plain)["netUid"])
        member = design_index.net(index, plain)["pins"][0]["reference"]
        text = neighborhood_text.render(nbr.neighborhood(index, member, 1, True, True))
        self.assertIn(plain, text)
        self.assertNotIn("{slash}", text)


class CompactTextTests(unittest.TestCase):
    def test_the_rows_follow_the_conventions(self) -> None:
        text = neighborhood_text.render(nbr.neighborhood(_small_index(), "U1", depth=1), COMMIT)
        lines = text.splitlines()
        self.assertEqual(
            lines[:6],
            ["start: U1 val-U1", "footprint: fp-U1", f"rev: {COMMIT}", "power 2/2", "rail|pins|passives", "GND|U1.2"],
        )
        self.assertIn("VIN|U1.1|C1 val-C1", lines)
        self.assertIn("ref|value|d|rails", lines)
        self.assertIn("C2|val-C2|1|GND", lines)  # a neighbour lists the power nets its pins tie to
        self.assertIn("Q1|val-Q1|1", lines)  # a part on no rail has no cell
        self.assertIn("name|d|pins|out", lines)
        # The start part's pin first, REF.PIN; an internal net has no outside parts.
        self.assertIn("SIG_A|0|U1.3,Q1.1,R1.1", lines)
        # A boundary net names its outside parts in its own row, so the net is named once.
        self.assertIn("SIG_B|1|R1.2|R2", lines)
        self.assertEqual(sum(1 for line in lines if line.startswith("SIG_B")), 1)
        self.assertNotIn("boundary", text)
        self.assertIn("floating 1/1\npins\nU1.5", text)
        self.assertNotIn("more:", text)  # nothing was cut

    def test_a_cut_cell_ends_with_plus_n_and_one_more_line_says_where_to_look(self) -> None:
        components = [{"componentUid": "cmp:u1", "reference": "U1", "value": "", "footprint": ""}]
        terminals = [{"componentUid": "cmp:u1", "reference": "U1", "pin": "7", "pinType": "OUTPUT",
                      "netUid": "net:BUS", "netName": "BUS"}]
        for number in range(1, 21):
            components.append({"componentUid": f"cmp:c{number}", "reference": f"C{number}", "value": "", "footprint": ""})
            terminals.append({"componentUid": f"cmp:c{number}", "reference": f"C{number}", "pin": "1",
                              "pinType": "PASSIVE", "netUid": "net:BUS", "netName": "BUS"})
        index = {"components": components, "nets": [{"netUid": "net:BUS", "name": "BUS", "netClass": ""}], "terminals": terminals}
        text = neighborhood_text.render(nbr.neighborhood(index, "U1", 1, True, True))
        # A small answer gets the generous bound: the data lists twelve pins (the start part's and eleven others); 21 on the net, so nine more.
        self.assertIn("BUS|0|U1.7," + ",".join(f"C{n}.1" for n in range(1, 12)) + " +9", text.splitlines())
        self.assertEqual(text.splitlines()[-1], neighborhood_text._MORE)
        self.assertEqual(text.count("more:"), 1)

    def test_cut_says_what_is_left_and_whether_anything_was(self) -> None:
        self.assertEqual(neighborhood_text._cut(["A.1", "A.2"], 0, 14), ("+14", True))
        self.assertEqual(neighborhood_text._cut(["A.1", "A.2"], 1, 3), ("A.1 +2", True))
        self.assertEqual(neighborhood_text._cut(["A.1", "A.2"], 5, 2), ("A.1,A.2", False))

    def test_a_value_with_a_pipe_is_quoted(self) -> None:
        index = _small_index()
        index["components"][1]["value"] = "a|b"
        text = neighborhood_text.render(nbr.neighborhood(index, "U1"))
        self.assertIn('R1|"a|b"|1', text.splitlines())

    def test_an_empty_floating_section_is_omitted(self) -> None:
        index = _small_index()
        index["terminals"] = [t for t in index["terminals"] if t["netName"] != "NC_U1_5"]
        text = neighborhood_text.render(nbr.neighborhood(index, "U1"))
        self.assertNotIn("floating", text)

    def test_a_duplicated_reference_prints_as_ref_id_in_pin_and_outside_cells(self) -> None:
        index = _small_index()
        # Two R? beyond R1's SIG_B: they are outside at depth 1 and both have a pin 1 there.
        for uid in ("cmp:dup1", "cmp:dup2"):
            index["components"].append({"componentUid": uid, "reference": "R?", "value": "", "footprint": ""})
            index["terminals"].append({"componentUid": uid, "reference": "R?", "pin": "1", "pinType": "PASSIVE",
                                       "netUid": "net:SIG_B", "netName": "SIG_B"})
        result = nbr.neighborhood(index, "U1", depth=1)
        port = next(row for row in result["boundaryPorts"] if row["net"] == "SIG_B")
        self.assertEqual(port["outsidePartCount"], 3)  # R2 and both R?, counted by component
        self.assertEqual(port["outsideParts"], ["R2", "R?[cmp:dup1]", "R?[cmp:dup2]"])
        text = neighborhood_text.render(result)
        self.assertIn("SIG_B|1|R1.2|R2,R?[cmp:dup1],R?[cmp:dup2]", text.splitlines())

    def test_every_section_count_matches_the_rows_printed_at_every_budget(self) -> None:
        """Long names and hundreds of nets: rows are added by priority, and the headers say how many are left."""

        index = _fan_out(300)
        for net in index["nets"]:
            net["name"] = net["name"] + "_" + "x" * 150
        for terminal in index["terminals"]:
            terminal["netName"] = next(n["name"] for n in index["nets"] if n["netUid"] == terminal["netUid"])
        result = nbr.neighborhood(index, "UBIG", depth=2, ranked=True)
        previous = None
        for budget in (6000, 4000, 2500, 1500, 1000, 600):
            text = neighborhood_text.render(result, COMMIT, budget=budget)
            self.assertLessEqual(len(text.encode("utf-8")) + 80, budget, budget)
            sections = _sections(text)
            for title, (shown, total, rows) in sections.items():
                self.assertEqual(shown, rows, f"{title} at {budget}")
                self.assertLessEqual(shown, total)
            self.assertEqual(sections["nets"][1], 900)
            self.assertEqual(sections["parts"][1], 600)
            self.assertTrue(text.endswith(neighborhood_text._MORE))
            if previous is not None:
                self.assertLessEqual(sections["nets"][0], previous)  # a smaller budget never prints more
            previous = sections["nets"][0]

    def test_the_own_nets_come_first_in_pin_order_and_all_print_when_they_fit(self) -> None:
        result = nbr.neighborhood(_fan_out(130), "UBIG", depth=2, ranked=True)
        text = neighborhood_text.render(result, COMMIT)
        lines = text.splitlines()
        header = next(i for i, line in enumerate(lines) if line.startswith("name|d|pins"))
        rows = [line.split("|") for line in lines[header + 1 :] if line.startswith(("IN", "OUT", "FAR"))]
        own = [row for row in rows if row[1] == "0"]
        self.assertEqual(len(own), 130)  # all of the part's own nets: far more than the 12 the capped answer keeps
        self.assertEqual([row[0] for row in own[:3]], ["IN1", "IN2", "IN3"])  # its pin order
        self.assertEqual([row[1] for row in rows], sorted(row[1] for row in rows))  # nearest first
        self.assertIn("more: ", text)  # depth 2 does not fit

    def test_nothing_cut_means_no_more_line_even_for_a_part_with_many_own_nets(self) -> None:
        result = nbr.neighborhood(_fan_out(40), "UBIG", depth=1, ranked=True)
        text = neighborhood_text.render(result, COMMIT)
        self.assertEqual(_sections(text)["nets"], (80, 80, 80))  # the capped answer prints 24
        self.assertNotIn("more:", text)

    def test_the_budget_is_enforced_whatever_the_answer(self) -> None:
        result = nbr.neighborhood(_fan_out(130), "UBIG", depth=2, ranked=True)
        full = neighborhood_text.render(result, COMMIT)
        self.assertGreater(len(full.encode("utf-8")) + 80, 900)
        for budget in (500, 700, 900, 6000):
            text = neighborhood_text.render(result, COMMIT, budget=budget)
            self.assertLessEqual(len(text.encode("utf-8")) + 80, budget, budget)
            self.assertTrue(text.startswith("start: UBIG"))
            self.assertTrue(text.endswith(neighborhood_text._MORE))
        self.assertGreater(len(full), len(neighborhood_text.render(result, COMMIT, budget=500)))

    def test_the_worst_case_over_every_golden_stays_inside_the_budget(self) -> None:
        """About 40 parts of every committed bundle, depth 1 and 2, power nets excluded and walked."""

        from app.services.mcp import invoke

        paths = sorted((REPO / "native" / "parity" / "goldens").glob("*/semantic-index.json"))
        self.assertGreater(len(paths), 20)
        sizes: list[int] = []
        for path in paths:
            index = json.loads(path.read_text(encoding="utf-8"))
            # On a big board most answers already reach the budget, so every Nth part finds the same worst case.
            parts = index["components"]
            for component in parts[:: max(1, len(parts) // 40)]:
                for depth in (1, 2):
                    for exclude in (True, False):
                        result = nbr.neighborhood(index, component["reference"], depth, exclude, True)
                        text = f"{invoke.DATA_PREFIX}\n{neighborhood_text.render(result, COMMIT)}"
                        sizes.append(len(text.encode("utf-8")))
        sizes.sort()
        self.assertLessEqual(sizes[-1], neighborhood_text.BUDGET)
        self.assertLess(sizes[len(sizes) // 2], 2000)  # typical parts: 1-2 kB


if __name__ == "__main__":
    unittest.main()
