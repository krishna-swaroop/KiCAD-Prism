"""Pre-run setup warnings, confirmation notes, copper connectivity, and droop regulator checks.

All boards here are synthetic fixtures — never public or private user boards.
"""

from __future__ import annotations

import copy
from types import SimpleNamespace
import unittest
from typing import Any
from unittest import mock

from app.services.mcp import tools_pi, tools_pi_signoff, tools_pi_setup  # noqa: F401 - registers pi_readiness renderer
from app.sim_studio import copper_connectivity, derivation, fact_edit, pi_validation, power_tree, readiness, runs, setup_warnings, validation
from app.sim_studio.board_facts import BoardFacts, from_semantic_index
from app.sim_studio.copper_connectivity import NetCopper
from app.sim_studio.fact_edit import FactEntry, FactError
from app.sim_studio.models import PiAcAnalysis, SimSetup
from app.sim_studio.store import SetupStore
from test_sim_studio_tree import buck_board, buck_setup, inductor_board, small_board, small_setup


def _read(document: dict[str, Any], facts: BoardFacts, copper: dict[str, NetCopper] | None = None) -> readiness.SetupReadiness:
    return readiness.read(document, facts, power_tree.infer(facts).document(), copper=copper)


def _board_with(parts: dict[str, dict[str, Any]], nets: tuple[str, ...], pads: tuple[tuple[str, str, str, str, str], ...]) -> BoardFacts:
    return from_semantic_index({
        "components": [{"reference": ref, "pcbRefs": [{}], **info} for ref, info in parts.items()],
        "nets": [{"name": net} for net in nets],
        "terminals": [
            {"reference": ref, "pin": pad, "netName": net, "pcbPadUuid": f"{ref}-{pad}", "pinName": pname, "pinType": ptype}
            for ref, pad, net, pname, ptype in pads
        ],
    })


class DroopRegulatorModelTest(unittest.TestCase):
    def test_unmodelled_regulator_and_ignored_model_are_caught(self) -> None:
        facts = small_board()
        doc = derivation.derive(small_setup(), facts)
        setup = SimSetup.model_validate(doc)
        pi_3v3 = next(item for item in setup.analyses if isinstance(item, PiAcAnalysis) and item.id == "z-3v3")
        self.assertIsNotNone(pi_validation.droop_unmodelled(setup, pi_3v3))

        # Preflight warns (does not block DC drop).
        issues = validation.preflight(setup, facts)
        self.assertIn("regulator-unmodelled", [item.code for item in issues if item.severity == "warning"])
        self.assertEqual([item for item in issues if item.code == "regulator-unmodelled" and item.severity == "error"], [])

        # An ignored component assignment with a stale model still counts as unmodelled.
        doc["components"]["main:U5"] = {
            "source": "ignored",
            "model": {"kind": "regulator", "ac": {"kind": "vrm", "phases": [{"percent": 100, "r0_ohm": 0.01, "l_out_h": 1e-8, "r_flat_ohm": 0.01, "l_skew_h": 1e-9}]}},
        }
        setup_ignored = SimSetup.model_validate(doc)
        self.assertIsNotNone(pi_validation.droop_unmodelled(setup_ignored, pi_3v3))
        report = _read(doc, facts)
        self.assertIn("components/main:U5/model", {fact.key for fact in report.missing})

        # A valid regulator model clears droop_unmodelled.
        doc["components"]["main:U5"]["source"] = "override"
        setup_ok = SimSetup.model_validate(doc)
        self.assertIsNone(pi_validation.droop_unmodelled(setup_ok, pi_3v3))

    def test_step_down_switcher_with_inductor_and_frequency_needs_no_vrm_model(self) -> None:
        facts = buck_board()
        doc = buck_setup()
        doc["converters"][0]["output_inductance_h"] = 4.7e-6
        doc = derivation.derive(doc, facts)
        setup = SimSetup.model_validate(doc)
        pi_3v3 = next(item for item in setup.analyses if isinstance(item, PiAcAnalysis) and item.id == "z-3v3")
        self.assertIsNone(pi_validation.droop_unmodelled(setup, pi_3v3))
        self.assertNotIn("vrm-without-model", [item.code for item in validation.preflight(setup, facts) if item.path.endswith("/vrm") and "U5" in item.message])

    def test_unmodelled_series_link_disconnects_loads_behind_it_only(self) -> None:
        facts = _board_with(
            {"J1": {}, "F1": {"value": "FUSE"}, "U1": {}, "U2": {}},
            ("+5V", "+5V_FUSED", "GND"),
            (
                ("J1", "1", "+5V", "1", "power_out"), ("J1", "2", "GND", "2", "power_in"),
                ("F1", "1", "+5V", "1", "passive"), ("F1", "2", "+5V_FUSED", "2", "passive"),
                ("U1", "1", "+5V", "VCC", "power_in"), ("U1", "2", "GND", "GND", "power_in"),
                ("U2", "1", "+5V_FUSED", "VCC", "power_in"), ("U2", "2", "GND", "GND", "power_in"),
            ),
        )
        doc: dict[str, Any] = {
            "schema": "prism.sim.setup", "version": "a0", "name": "fused", "bundle": {"board_id": "main"}, "materials": {"slices": {}},
            "components": {
                "main:J1": {"source": "override", "model": {"kind": "regulator", "ac": {"kind": "vrm", "phases": [{"percent": 100, "r0_ohm": 0.01, "l_out_h": 1e-8, "r_flat_ohm": 0.01, "l_skew_h": 1e-9}]}}},
            },
            "probes": [],
            "rails": [{"id": "5v", "net": "main:+5V", "voltage_v": 5.0}, {"id": "5v_f", "net": "main:+5V_FUSED", "voltage_v": 5.0}],
            "terminals": [
                {"id": "j1", "positive": ["main:J1.1"], "reference": ["main:J1.2"]},
                {"id": "f1-in", "positive": ["main:F1.1"], "reference": []},
                {"id": "f1-out", "positive": ["main:F1.2"], "reference": []},
                {"id": "u1", "positive": ["main:U1.1"], "reference": ["main:U1.2"]},
                {"id": "u2", "positive": ["main:U2.1"], "reference": ["main:U2.2"]},
            ],
            "sources": [
                {"id": "j1-s", "rail": "5v", "terminal": "j1", "component": "main:J1"},
                {"id": "f1-s", "rail": "5v_f", "terminal": "f1-out", "component": "main:F1"},
            ],
            "loads": [
                {"id": "u1-l", "rail": "5v", "terminal": "u1", "current_a": 0.2, "distribution": "uniform", "component": "main:U1"},
                {"id": "u2-l", "rail": "5v_f", "terminal": "u2", "current_a": 0.2, "distribution": "uniform", "component": "main:U2"},
            ],
            "converters": [
                {"id": "f1-c", "component": "main:F1", "input_rail": "5v", "input_terminal": "f1-in", "output_source": "f1-s", "kind": "linear"},
            ],
            "analyses": [{"id": "dc", "kind": "dc-drop", "rails": ["5v", "5v_f"]}],
        }
        derived = derivation.derive(doc, facts)
        setup = SimSetup.model_validate(derived)
        pi = next(item for item in setup.analyses if isinstance(item, PiAcAnalysis))
        # U2 sits behind unmodelled F1 -> caught!
        problem = pi_validation.droop_unmodelled(setup, pi)
        self.assertIsNotNone(problem)
        self.assertIn("F1", problem[0])

        # With F1 modelled -> passes!
        derived["components"]["main:F1"] = {"source": "override", "model": {"kind": "resistor", "ac": {"kind": "series", "resistance_ohm": 0.05, "inductance_h": 5e-10}}}
        self.assertIsNone(pi_validation.droop_unmodelled(SimSetup.model_validate(derived), pi))

        # Without U2 (no loads behind unmodelled F1) -> passes!
        no_u2 = copy.deepcopy(doc)
        no_u2["loads"] = [no_u2["loads"][0]]
        no_u2_derived = derivation.derive(no_u2, facts)
        no_u2_setup = SimSetup.model_validate(no_u2_derived)
        no_u2_pi = next(item for item in no_u2_setup.analyses if isinstance(item, PiAcAnalysis))
        self.assertIsNone(pi_validation.droop_unmodelled(no_u2_setup, no_u2_pi))

    def test_submit_refuses_droop_without_regulator_model(self) -> None:
        facts = small_board()
        doc = derivation.derive(small_setup(), facts)
        fake_row = {"setup_id": "s1", "revision": 1, "document": doc, "source_commit": None, "project_path": "p.kicad_pro"}
        store = mock.Mock(spec=SetupStore)
        store.read.return_value = fake_row
        project = SimpleNamespace(id="proj-1")
        with mock.patch.object(copper_connectivity, "load_for_revision", return_value={}):
            with self.assertRaises(runs.SetupNotReady) as ctx:
                runs.submit(project, "s1", 1, "droop-3v3", "alice@example.com", lambda _p, _c: facts, setups=store)
        codes = [item["code"] for item in ctx.exception.extra["report"]["issues"] if item["severity"] == "error"]
        self.assertIn("regulator-unmodelled", codes)


class CopperConnectivityTest(unittest.TestCase):
    def test_disconnected_supply_and_return_pads_are_flagged_in_readiness_and_preflight(self) -> None:
        facts = small_board()
        doc = small_setup()
        topology = {
            "nets": [
                {"net": "+3V3", "islands": [{"pads": ["U1.1"]}], "unrouted": []},
                {"net": "GND", "islands": [{"pads": ["J2.2"]}], "unrouted": []},
                {"net": "+12V", "islands": [], "unrouted": []},
            ],
        }
        copper = copper_connectivity.parse_topology(topology)
        report = _read(doc, facts, copper=copper)
        disc = {item.key: item for item in report.warnings if item.code == "disconnected-copper"}
        self.assertIn("disconnected-copper/load:u1/supply", disc)
        self.assertIn("disconnected-copper/load:j2/return", disc)
        self.assertEqual(disc["disconnected-copper/load:u1/supply"].severity, "error")
        self.assertFalse(disc["disconnected-copper/load:u1/supply"].confirmable)
        self.assertIsNone(disc["disconnected-copper/load:u1/supply"].confirm_key)
        self.assertIn("U1", disc["disconnected-copper/load:u1/supply"].message)
        self.assertIn("supply", disc["disconnected-copper/load:u1/supply"].message)

        # Readiness marks DC drop as blocked when copper blocks it.
        q_status = {item.question: item.status for item in report.questions}
        self.assertEqual(q_status["dc-drop"], "blocked")

        issues = validation.preflight(SimSetup.model_validate(doc), facts, copper=copper)
        self.assertEqual([item.code for item in issues if item.code == "connectivity-not-checked"], [])
        self.assertEqual(len([item for item in issues if item.code == "disconnected-copper" and item.severity == "error"]), 2)

    def test_same_island_is_connected(self) -> None:
        facts = small_board()
        doc = small_setup()
        copper = {"+3V3": NetCopper(islands=(frozenset({"U5.2", "U1.1", "J2.1"}),)), "GND": NetCopper()}
        report = _read(doc, facts, copper=copper)
        self.assertEqual([item for item in report.warnings if item.code == "disconnected-copper"], [])

    def test_partial_copper_still_reports_connectivity_not_checked(self) -> None:
        facts = small_board()
        doc = small_setup()
        # Only +3V3 answered; +12V and GND are missing.
        copper = {"+3V3": NetCopper(islands=(frozenset({"U1.1"}),))}
        issues = validation.preflight(SimSetup.model_validate(doc), facts, copper=copper)
        self.assertEqual(len([item for item in issues if item.code == "disconnected-copper" and item.severity == "error"]), 1)
        unchecked = [item for item in issues if item.code == "connectivity-not-checked"]
        self.assertEqual(len(unchecked), 1)
        self.assertIn("+12V", unchecked[0].message)
        self.assertIn("GND", unchecked[0].message)

    def test_disconnected_copper_cannot_be_confirmed_or_hidden(self) -> None:
        facts = small_board()
        doc = small_setup()
        copper = {"+3V3": NetCopper(islands=(frozenset({"U1.1"}),)), "GND": NetCopper(), "+12V": NetCopper()}
        report = _read(doc, facts, copper=copper)
        self.assertEqual(len(report.warnings), 1)
        self.assertFalse(report.warnings[0].confirmable)

        # fact_edit (used by REST /facts and MCP pi_set_facts) refuses confirming disconnected-copper,
        # even when readiness did not carry copper.
        for key in (
            "confirmed/disconnected-copper/load:u1/supply",
            "confirmed/disconnected-copper/net/+3V3/supply",
            "confirmed/disconnected-copper/board",
        ):
            with self.assertRaisesRegex(FactError, "cannot be confirmed"):
                fact_edit.apply(doc, [FactEntry(key=key, value=True, source="user", note="ignore")], _read(doc, facts), facts)

        # Even if written directly into provenance, the warning stays visible so it matches preflight.
        forced = copy.deepcopy(doc)
        forced["provenance"] = {"confirmed/disconnected-copper/load:u1/supply": {"source": "user", "note": "forced"}}
        after = _read(forced, facts, copper=copper)
        self.assertEqual([item.key for item in after.warnings], ["disconnected-copper/load:u1/supply"])

        # MCP pi_readiness does not print a confirm key for disconnected-copper, and does not duplicate it under problem:.
        rendered = tools_pi_setup._readiness({}, report.model_dump(mode="json")).render()
        self.assertIn("not joined by copper", rendered)
        self.assertNotIn("confirmed/", rendered)
        self.assertEqual(rendered.count("not joined by copper"), 1)

    def test_many_disconnected_loads_group_by_net_side_or_board(self) -> None:
        parts: dict[str, dict[str, Any]] = {"J1": {}}
        pads: list[tuple[str, str, str, str, str]] = [
            ("J1", "1", "+3V3", "1", "power_out"),
            ("J1", "2", "+5V", "2", "power_out"),
            ("J1", "3", "GND", "3", "power_in"),
        ]
        terminals: list[dict[str, Any]] = [
            {"id": "j1-3v3", "positive": ["main:J1.1"], "reference": ["main:J1.3"]},
            {"id": "j1-5v", "positive": ["main:J1.2"], "reference": ["main:J1.3"]},
        ]
        loads: list[dict[str, Any]] = []
        for idx in range(1, 13):
            ref = f"U{idx}"
            parts[ref] = {}
            net = "+3V3" if idx <= 6 else "+5V"
            rail = "3v3" if idx <= 6 else "5v"
            pads.extend([(ref, "1", net, "VCC", "power_in"), (ref, "2", "GND", "GND", "power_in")])
            terminals.append({"id": f"t{idx}", "positive": [f"main:{ref}.1"], "reference": [f"main:{ref}.2"]})
            loads.append({"id": f"u{idx}", "rail": rail, "terminal": f"t{idx}", "current_a": 0.1, "distribution": "uniform", "component": f"main:{ref}"})

        facts = _board_with(parts, ("+3V3", "+5V", "GND"), tuple(pads))
        doc: dict[str, Any] = {
            "schema": "prism.sim.setup", "version": "a0", "name": "many", "bundle": {"board_id": "main"}, "materials": {"slices": {}},
            "components": {}, "probes": [],
            "rails": [{"id": "3v3", "net": "main:+3V3", "voltage_v": 3.3}, {"id": "5v", "net": "main:+5V", "voltage_v": 5.0}],
            "terminals": terminals,
            "sources": [
                {"id": "s3", "rail": "3v3", "terminal": "j1-3v3", "component": "main:J1"},
                {"id": "s5", "rail": "5v", "terminal": "j1-5v", "component": "main:J1"},
            ],
            "loads": loads,
            "converters": [],
            "analyses": [{"id": "dc", "kind": "dc-drop", "rails": ["3v3", "5v"]}],
        }

        # 5 of 12 loads on +3V3 supply disconnected -> grouped into 1 (net, side) warning & 1 preflight error.
        partial_copper = {
            "+3V3": NetCopper(islands=tuple(frozenset({f"U{i}.1"}) for i in range(1, 6))),
            "+5V": NetCopper(),
            "GND": NetCopper(),
        }
        report = _read(doc, facts, copper=partial_copper)
        copper_warns = [item for item in report.warnings if item.code == "disconnected-copper"]
        self.assertEqual(len(copper_warns), 1)
        self.assertEqual(copper_warns[0].key, "disconnected-copper/net/+3V3/supply")
        self.assertEqual(copper_warns[0].severity, "error")
        self.assertEqual(copper_warns[0].node, "rail:3v3")
        self.assertFalse(copper_warns[0].confirmable)
        self.assertIn("+3V3: 5 supply pads", copper_warns[0].message)
        self.assertIn("U1, U2, U3, U4 +1 more", copper_warns[0].message)
        self.assertTrue({"rail:3v3", "load:u1", "load:u5"} <= set(copper_warns[0].nodes))

        preflight_errors = [
            item for item in validation.preflight(SimSetup.model_validate(doc), facts, copper=partial_copper)
            if item.code == "disconnected-copper" and item.severity == "error"
        ]
        self.assertEqual(len(preflight_errors), 1)
        self.assertEqual(preflight_errors[0].message, copper_warns[0].message)

        # Unrouted board: 11 of 12 loads disconnected -> collapses to 1 board-level error framing all unjoined loads.
        unrouted_copper = {
            "+3V3": NetCopper(islands=tuple(frozenset({f"U{i}.1"}) for i in range(1, 6))),
            "+5V": NetCopper(islands=tuple(frozenset({f"U{i}.1"}) for i in range(7, 12))),
            "GND": NetCopper(islands=tuple(frozenset({f"U{i}.2"}) for i in range(1, 11))),
        }
        board_report = _read(doc, facts, copper=unrouted_copper)
        board_warns = [item for item in board_report.warnings if item.code == "disconnected-copper"]
        self.assertEqual(len(board_warns), 1)
        self.assertEqual(board_warns[0].key, "disconnected-copper/board")
        self.assertEqual(board_warns[0].severity, "error")
        self.assertEqual(board_warns[0].node, "board")
        self.assertEqual(len(board_warns[0].nodes), 11)
        self.assertIn("11 of 12 loads", board_warns[0].message)
        self.assertIn("+7 more", board_warns[0].message)
        self.assertEqual({item.question: item.status for item in board_report.questions}["dc-drop"], "blocked")

        board_errors = [
            item for item in validation.preflight(SimSetup.model_validate(doc), facts, copper=unrouted_copper)
            if item.code == "disconnected-copper" and item.severity == "error"
        ]
        self.assertEqual(len(board_errors), 1)
        self.assertEqual(board_errors[0].message, board_warns[0].message)


class HeatWarningsTest(unittest.TestCase):
    def test_connector_load_without_dissipation_warns_and_offers_zero_fix(self) -> None:
        facts = small_board()
        doc = small_setup()
        doc["loads"][1]["current_a"] = 5.0  # J2 on 3V3 -> 16.5 W
        report = _read(doc, facts)
        conn = [item for item in report.warnings if item.code == "connector-heat"]
        self.assertEqual(len(conn), 1)
        self.assertEqual(conn[0].key, "connector-heat/J2")
        self.assertEqual(conn[0].node, "load:j2")
        self.assertIsNotNone(conn[0].fix)
        self.assertEqual(conn[0].fix.fact_key, "part_facts/main:J2/dissipation_w")
        self.assertEqual(conn[0].fix.label, "Set J2 heat to 0 W")
        self.assertEqual(conn[0].fix.value, 0.0)
        # Does not double-warn as outlier-heat.
        self.assertEqual([item for item in report.warnings if item.code == "outlier-heat" and "J2" in item.key], [])

        # Setting dissipation_w: 0 clears the warning.
        doc["part_facts"] = {"main:J2": {"dissipation_w": 0.0}}
        report2 = _read(doc, facts)
        self.assertEqual([item for item in report2.warnings if item.code == "connector-heat"], [])

    def test_multi_rail_heat_opens_largest_share_load_and_attaches_to_every_load_of_part(self) -> None:
        facts = _board_with(
            {"J9": {}, "J1": {"library_ref": "Connector:Conn_02x04"}, "U1": {}},
            ("+1V8", "+0V9", "+3V3", "GND"),
            (
                ("J9", "1", "+1V8", "1", "power_out"), ("J9", "2", "+0V9", "2", "power_out"),
                ("J9", "3", "+3V3", "3", "power_out"), ("J9", "4", "GND", "4", "power_in"),
                ("U1", "1", "+1V8", "VDD18", "power_in"), ("U1", "2", "+0V9", "VDD09", "power_in"), ("U1", "3", "GND", "GND", "power_in"),
                ("J1", "1", "+1V8", "1", "passive"), ("J1", "2", "+3V3", "2", "passive"), ("J1", "3", "GND", "3", "passive"),
            ),
        )
        doc: dict[str, Any] = {
            "schema": "prism.sim.setup", "version": "a0", "name": "multi-rail", "bundle": {"board_id": "main"}, "materials": {"slices": {}},
            "components": {}, "probes": [],
            "rails": [
                {"id": "1v8", "net": "main:+1V8", "voltage_v": 1.8},
                {"id": "0v9", "net": "main:+0V9", "voltage_v": 0.9},
                {"id": "3v3", "net": "main:+3V3", "voltage_v": 3.3},
            ],
            "terminals": [
                {"id": "s18", "positive": ["main:J9.1"], "reference": ["main:J9.4"]},
                {"id": "s09", "positive": ["main:J9.2"], "reference": ["main:J9.4"]},
                {"id": "s33", "positive": ["main:J9.3"], "reference": ["main:J9.4"]},
                {"id": "u1-18", "positive": ["main:U1.1"], "reference": ["main:U1.3"]},
                {"id": "u1-09", "positive": ["main:U1.2"], "reference": ["main:U1.3"]},
                {"id": "j1-18", "positive": ["main:J1.1"], "reference": ["main:J1.3"]},
                {"id": "j1-33", "positive": ["main:J1.2"], "reference": ["main:J1.3"]},
            ],
            "sources": [
                {"id": "src-18", "rail": "1v8", "terminal": "s18", "component": "main:J9"},
                {"id": "src-09", "rail": "0v9", "terminal": "s09", "component": "main:J9"},
                {"id": "src-33", "rail": "3v3", "terminal": "s33", "component": "main:J9"},
            ],
            # Put the smaller load FIRST in setup.loads to prove sorting by power share picks the larger load.
            "loads": [
                {"id": "u1-1v8", "rail": "1v8", "terminal": "u1-18", "current_a": 0.68, "distribution": "uniform", "component": "main:U1"},
                {"id": "u1-0v9", "rail": "0v9", "terminal": "u1-09", "current_a": 15.0, "distribution": "uniform", "component": "main:U1"},
                {"id": "j1-1v8", "rail": "1v8", "terminal": "j1-18", "current_a": 0.1, "distribution": "uniform", "component": "main:J1"},
                {"id": "j1-3v3", "rail": "3v3", "terminal": "j1-33", "current_a": 0.1, "distribution": "uniform", "component": "main:J1"},
            ],
            "converters": [],
            "analyses": [{"id": "dc", "kind": "dc-drop", "rails": ["1v8", "0v9", "3v3"]}],
        }
        report = _read(doc, facts)
        by_key = {item.key: item for item in report.warnings}

        u1 = by_key["outlier-heat/U1"]
        self.assertEqual(u1.node, "load:u1-0v9")
        self.assertEqual(u1.nodes, ["load:u1-0v9", "load:u1-1v8"])
        self.assertIn("+0V9", u1.message)
        self.assertIn("+1V8", u1.message)

        j1 = by_key["connector-heat/J1"]
        self.assertEqual(j1.node, "load:j1-3v3")
        self.assertEqual(j1.nodes, ["load:j1-3v3", "load:j1-1v8"])
        self.assertEqual(j1.fix.label, "Set J1 heat to 0 W")
        self.assertIn("Thermal", j1.message)
        self.assertIn("+3V3", j1.message)
        self.assertIn("+1V8", j1.message)

    def test_ic_in_connector_library_and_oscillator_x_are_not_connectors(self) -> None:
        facts = _board_with(
            {
                "J1": {},
                "U10": {"library_ref": "Connector_Generic:PCIe_Switch", "value": "PI7C9X"},
                "X1": {"value": "25MHz", "library_ref": "Osc:XO"},
            },
            ("+3V3", "GND"),
            (
                ("J1", "1", "+3V3", "1", "power_out"), ("J1", "2", "GND", "2", "power_in"),
                ("U10", "1", "+3V3", "VCC", "power_in"), ("U10", "2", "GND", "GND", "power_in"),
                ("X1", "1", "+3V3", "VCC", "power_in"), ("X1", "2", "GND", "GND", "power_in"),
            ),
        )
        doc: dict[str, Any] = {
            "schema": "prism.sim.setup", "version": "a0", "name": "not-conn", "bundle": {"board_id": "main"}, "materials": {"slices": {}},
            "components": {}, "probes": [],
            "rails": [{"id": "3v3", "net": "main:+3V3", "voltage_v": 3.3}],
            "terminals": [
                {"id": "j1", "positive": ["main:J1.1"], "reference": ["main:J1.2"]},
                {"id": "u10", "positive": ["main:U10.1"], "reference": ["main:U10.2"]},
                {"id": "x1", "positive": ["main:X1.1"], "reference": ["main:X1.2"]},
            ],
            "sources": [{"id": "j1-s", "rail": "3v3", "terminal": "j1", "component": "main:J1"}],
            "loads": [
                {"id": "u10-l", "rail": "3v3", "terminal": "u10", "current_a": 0.5, "distribution": "uniform", "component": "main:U10"},
                {"id": "x1-l", "rail": "3v3", "terminal": "x1", "current_a": 0.05, "distribution": "uniform", "component": "main:X1"},
            ],
            "converters": [],
            "analyses": [{"id": "dc", "kind": "dc-drop", "rails": ["3v3"]}],
        }
        report = _read(doc, facts)
        self.assertEqual([item for item in report.warnings if item.code == "connector-heat"], [])

    def test_outlier_heat_fires_on_extreme_or_dominant_part_without_heatsink(self) -> None:
        facts = _board_with(
            {"J1": {}, "U1": {}, "U2": {}, "U3": {}},
            ("+5V", "GND"),
            (
                ("J1", "1", "+5V", "1", "power_out"), ("J1", "2", "GND", "2", "power_in"),
                ("U1", "1", "+5V", "VCC", "power_in"), ("U1", "2", "GND", "GND", "power_in"),
                ("U2", "1", "+5V", "VCC", "power_in"), ("U2", "2", "GND", "GND", "power_in"),
                ("U3", "1", "+5V", "VCC", "power_in"), ("U3", "2", "GND", "GND", "power_in"),
            ),
        )
        doc: dict[str, Any] = {
            "schema": "prism.sim.setup", "version": "a0", "name": "heat", "bundle": {"board_id": "main"}, "materials": {"slices": {}},
            "components": {}, "probes": [],
            "rails": [{"id": "5v", "net": "main:+5V", "voltage_v": 5.0}],
            "terminals": [
                {"id": "j1", "positive": ["main:J1.1"], "reference": ["main:J1.2"]},
                {"id": "u1", "positive": ["main:U1.1"], "reference": ["main:U1.2"]},
                {"id": "u2", "positive": ["main:U2.1"], "reference": ["main:U2.2"]},
                {"id": "u3", "positive": ["main:U3.1"], "reference": ["main:U3.2"]},
            ],
            "sources": [{"id": "j1-s", "rail": "5v", "terminal": "j1", "component": "main:J1"}],
            "loads": [
                {"id": "u1-l", "rail": "5v", "terminal": "u1", "current_a": 1.0, "distribution": "uniform", "component": "main:U1"},
                {"id": "u2-l", "rail": "5v", "terminal": "u2", "current_a": 0.05, "distribution": "uniform", "component": "main:U2"},
                {"id": "u3-l", "rail": "5v", "terminal": "u3", "current_a": 0.05, "distribution": "uniform", "component": "main:U3"},
            ],
            "converters": [],
            "analyses": [{"id": "dc", "kind": "dc-drop", "rails": ["5v"]}],
        }
        # U1 = 5 W vs U2/U3 = 0.25 W (20x) -> fires outlier-heat.
        report = _read(doc, facts)
        self.assertEqual([item.key for item in report.warnings if item.code == "outlier-heat"], ["outlier-heat/U1"])

        # Adding a heatsink attachment silences outlier-heat.
        doc["thermal_environment"] = {
            "medium": "air", "ambient_c": 25.0,
            "top": {"convection": {"kind": "natural", "orientation": "horizontal"}, "emissivity": 0.9},
            "bottom": {"convection": {"kind": "none"}, "emissivity": 0.9},
            "attachments": [{"component": "main:U1", "resistance_k_per_w": 2.0, "sink_c": 40.0}],
        }
        self.assertEqual([item for item in _read(doc, facts).warnings if item.code == "outlier-heat"], [])


class LinearRailAndGroundWarningsTest(unittest.TestCase):
    def test_linear_converter_output_above_input_warns(self) -> None:
        facts = small_board()
        doc = small_setup()
        doc["rails"][0]["voltage_v"] = 3.3  # +12V rail mis-entered as 3.3 V
        doc["rails"][1]["voltage_v"] = 5.0  # +3V3 rail mis-entered as 5.0 V
        report = _read(doc, facts)
        codes = {item.code: item for item in report.warnings}
        self.assertIn("linear-step-up", codes)
        self.assertEqual(codes["linear-step-up"].node, "converter:u5")

    def test_rail_voltage_checks_net_name_rating_and_motor_supply(self) -> None:
        facts = _board_with(
            {
                "J1": {},
                "U1": {"value": "DRV8301", "description": "Three-phase motor driver"},
                "C1": {"value": "10uF"},
            },
            ("VIN_LDO_1V8", "+5V", "VDRIVE", "GND"),
            (
                ("J1", "1", "VIN_LDO_1V8", "1", "power_out"), ("J1", "2", "+5V", "2", "power_out"),
                ("J1", "3", "VDRIVE", "3", "power_out"), ("J1", "4", "GND", "4", "power_in"),
                ("U1", "1", "VDRIVE", "PVDD1", "power_in"), ("U1", "2", "GND", "GND", "power_in"),
                ("C1", "1", "+5V", "1", "passive"), ("C1", "2", "GND", "2", "passive"),
            ),
        )
        doc: dict[str, Any] = {
            "schema": "prism.sim.setup", "version": "a0", "name": "volts", "bundle": {"board_id": "main"}, "materials": {"slices": {}},
            "components": {}, "probes": [],
            "rails": [
                {"id": "vin", "net": "main:VIN_LDO_1V8", "voltage_v": 5.0},  # valid: VIN of 1.8V LDO
                {"id": "5v", "net": "main:+5V", "voltage_v": 12.0},          # wrong vs +5V and above C1 6.3V rating
                {"id": "vdrive", "net": "main:VDRIVE", "voltage_v": 3.3},    # wrong: motor supply at 3.3V
            ],
            "terminals": [
                {"id": "j1-vin", "positive": ["main:J1.1"], "reference": ["main:J1.4"]},
                {"id": "j1-5v", "positive": ["main:J1.2"], "reference": ["main:J1.4"]},
                {"id": "j1-vd", "positive": ["main:J1.3"], "reference": ["main:J1.4"]},
                {"id": "u1-vd", "positive": ["main:U1.1"], "reference": ["main:U1.2"]},
            ],
            "sources": [
                {"id": "s-vin", "rail": "vin", "terminal": "j1-vin", "component": "main:J1"},
                {"id": "s-5v", "rail": "5v", "terminal": "j1-5v", "component": "main:J1"},
                {"id": "s-vd", "rail": "vdrive", "terminal": "j1-vd", "component": "main:J1"},
            ],
            "loads": [{"id": "u1-l", "rail": "vdrive", "terminal": "u1-vd", "current_a": 1.0, "distribution": "uniform", "component": "main:U1"}],
            "converters": [],
            "part_facts": {"main:C1": {"max_voltage_v": 6.3}},
            "analyses": [{"id": "dc", "kind": "dc-drop", "rails": ["vin", "5v", "vdrive"]}],
        }
        report = _read(doc, facts)
        keys = {item.key for item in report.warnings}
        self.assertNotIn("rail-voltage-net/vin", keys)  # VIN_LDO_1V8 at 5V must not false-fire
        self.assertIn("rail-voltage-net/5v", keys)
        self.assertIn("rail-voltage-rating/5v/C1", keys)
        self.assertIn("rail-voltage-motor/vdrive", keys)

    def test_motor_net_regex_excludes_motherboard_motion_and_poe(self) -> None:
        non_motor = ("MOTHERBOARD_3V3", "MOTION_3V3", "POE_3V3", "MOTOR_3V3", "MOTHERBOARD", "MOTION", "POE")
        motor = ("VMOT", "V_MOTOR", "VDRIVE")
        all_nets = (*non_motor, *motor, "GND")
        pads = [
            ("J1", str(i + 1), net, str(i + 1), "power_out") for i, net in enumerate((*non_motor, *motor))
        ] + [("J1", "99", "GND", "99", "power_in")]
        facts = _board_with({"J1": {}}, all_nets, tuple(pads))
        rails = [{"id": f"r{i}", "net": f"main:{net}", "voltage_v": 3.3} for i, net in enumerate((*non_motor, *motor))]
        terminals = [{"id": f"t{i}", "positive": [f"main:J1.{i + 1}"], "reference": ["main:J1.99"]} for i in range(len(rails))]
        sources = [{"id": f"s{i}", "rail": f"r{i}", "terminal": f"t{i}", "component": "main:J1"} for i in range(len(rails))]
        doc: dict[str, Any] = {
            "schema": "prism.sim.setup", "version": "a0", "name": "motor-neg", "bundle": {"board_id": "main"}, "materials": {"slices": {}},
            "components": {}, "probes": [], "rails": rails, "terminals": terminals, "sources": sources, "loads": [], "converters": [],
            "analyses": [{"id": "dc", "kind": "dc-drop", "rails": [r["id"] for r in rails]}],
        }
        warned_nets = {
            rails[int(item.key.split("/")[1][1:])]["net"].split(":", 1)[1]
            for item in _read(doc, facts).warnings
            if item.code == "rail-voltage-motor"
        }
        self.assertEqual(warned_nets, set(motor))

    def test_part_on_different_ground_warns_without_duplicating_copper_return(self) -> None:
        facts = _board_with(
            {"J1": {}, "U1": {}},
            ("+5V", "GND", "GND_ISO"),
            (
                ("J1", "1", "+5V", "1", "power_out"), ("J1", "2", "GND", "2", "power_in"),
                ("U1", "1", "+5V", "VCC", "power_in"), ("U1", "2", "GND_ISO", "GND", "power_in"),
            ),
        )
        doc: dict[str, Any] = {
            "schema": "prism.sim.setup", "version": "a0", "name": "gnd", "bundle": {"board_id": "main"}, "materials": {"slices": {}},
            "components": {}, "probes": [],
            "rails": [{"id": "5v", "net": "main:+5V", "voltage_v": 5.0}],
            "terminals": [
                {"id": "j1", "positive": ["main:J1.1"], "reference": ["main:J1.2"]},
                {"id": "u1", "positive": ["main:U1.1"], "reference": ["main:U1.2"]},
            ],
            "sources": [{"id": "j1-s", "rail": "5v", "terminal": "j1", "component": "main:J1"}],
            "loads": [{"id": "u1-l", "rail": "5v", "terminal": "u1", "current_a": 0.2, "distribution": "uniform", "component": "main:U1"}],
            "converters": [],
            "analyses": [{"id": "dc", "kind": "dc-drop", "rails": ["5v"]}],
        }
        report = _read(doc, facts, copper={"+5V": NetCopper(), "GND": NetCopper(), "GND_ISO": NetCopper()})
        self.assertEqual([item.key for item in report.warnings], ["different-ground/load:u1-l"])
        self.assertIn("GND_ISO", report.warnings[0].message)
        self.assertIn("GND", report.warnings[0].message)


class WarningConfirmationAndMcpTest(unittest.TestCase):
    def test_confirm_once_with_note_silences_warning_and_stays_valid(self) -> None:
        facts = small_board()
        doc = small_setup()
        doc["loads"][1]["current_a"] = 0.5  # connector-heat/J2 (1.65 W)
        report = _read(doc, facts)
        self.assertEqual([item.key for item in report.warnings], ["connector-heat/J2"])

        # Missing note is refused.
        with self.assertRaisesRegex(FactError, "requires a note"):
            fact_edit.apply(doc, [FactEntry(key="confirmed/connector-heat/J2", value=True, source="user")], report, facts)

        # Confirmed with a note -> valid SimSetup, stored with value digest, and warning stays quiet.
        expected_key = report.warnings[0].confirm_key
        self.assertIsNotNone(expected_key)
        self.assertTrue(expected_key.startswith("confirmed/connector-heat/J2@"))
        confirmed, keys = fact_edit.apply(
            doc, [FactEntry(key="confirmed/connector-heat/J2", value=True, source="user", note="Heater plug dissipates on board")], report, facts,
        )
        self.assertEqual(keys, [expected_key])
        SimSetup.model_validate(confirmed)
        confirmed_report = _read(confirmed, facts)
        self.assertEqual(confirmed_report.warnings, [])
        self.assertEqual(len(confirmed_report.confirmed_warnings), 1)
        self.assertEqual(confirmed_report.confirmed_warnings[0].confirm_key, expected_key)
        self.assertEqual(confirmed_report.confirmed_warnings[0].note, "Heater plug dissipates on board")

        # Preflight includes active setup warnings with identical wording and drops them once confirmed.
        preflight_before = validation.preflight(SimSetup.model_validate(doc), facts)
        self.assertIn(report.warnings[0].message, [item.message for item in preflight_before if item.code == "connector-heat"])
        preflight_after = validation.preflight(SimSetup.model_validate(confirmed), facts)
        self.assertEqual([item for item in preflight_after if item.code == "connector-heat"], [])

        # Changing the underlying value makes the warning reappear (confirmation does not outlive its value).
        changed = copy.deepcopy(confirmed)
        changed["loads"][1]["current_a"] = 0.8  # 2.64 W instead of 1.65 W
        reappeared = _read(changed, facts)
        self.assertEqual([item.key for item in reappeared.warnings], ["connector-heat/J2"])
        self.assertEqual(reappeared.confirmed_warnings, [])
        self.assertNotEqual(reappeared.warnings[0].confirm_key, expected_key)

        # Confirming with the stale digested key is refused.
        with self.assertRaisesRegex(FactError, "values have changed"):
            fact_edit.apply(changed, [FactEntry(key=expected_key, value=True, source="user", note="stale")], reappeared, facts)

        # Re-confirming at the new value prunes the stale confirmation entry.
        reconfirmed, _ = fact_edit.apply(
            changed, [FactEntry(key=reappeared.warnings[0].confirm_key, value=True, source="user", note="Now 6.6 W heater")], reappeared, facts,
        )
        self.assertNotIn(expected_key, reconfirmed.get("provenance") or {})
        self.assertIn(reappeared.warnings[0].confirm_key, reconfirmed.get("provenance") or {})
        self.assertEqual(_read(reconfirmed, facts).warnings, [])

        # Removing confirmation (by bare key) brings the warning back.
        unconfirmed, _ = fact_edit.apply(reconfirmed, [FactEntry(key="confirmed/connector-heat/J2", value=None, source="user")], _read(reconfirmed, facts), facts)
        self.assertEqual([item.key for item in _read(unconfirmed, facts).warnings], ["connector-heat/J2"])

    def test_confirmation_expires_when_values_change_for_every_rule(self) -> None:
        facts = _board_with(
            {
                "J1": {}, "U1": {"value": "DRV8301", "description": "Motor driver"},
                "U2": {}, "U3": {}, "U4": {}, "U5": {}, "C1": {"value": "10uF"},
            },
            ("SBC_3.3V", "VDRIVE", "VOUT_HI", "GND", "GND_ISO", "GND_ALT"),
            (
                ("J1", "1", "SBC_3.3V", "1", "power_out"), ("J1", "2", "VDRIVE", "2", "power_out"), ("J1", "3", "GND", "3", "power_in"),
                ("U5", "1", "SBC_3.3V", "IN", "power_in"), ("U5", "2", "VOUT_HI", "OUT", "power_out"), ("U5", "3", "GND", "GND", "power_in"),
                ("U1", "1", "VDRIVE", "PVDD", "power_in"), ("U1", "2", "GND", "GND", "power_in"),
                ("U2", "1", "SBC_3.3V", "VCC", "power_in"), ("U2", "2", "GND_ISO", "GND", "power_in"), ("U2", "3", "GND_ALT", "GND2", "power_in"),
                ("U3", "1", "SBC_3.3V", "VCC", "power_in"), ("U3", "2", "GND", "GND", "power_in"),
                ("U4", "1", "SBC_3.3V", "VCC", "power_in"), ("U4", "2", "GND", "GND", "power_in"),
                ("C1", "1", "SBC_3.3V", "1", "passive"), ("C1", "2", "GND", "2", "passive"),
            ),
        )
        doc: dict[str, Any] = {
            "schema": "prism.sim.setup", "version": "a0", "name": "expire", "bundle": {"board_id": "main"}, "materials": {"slices": {}},
            "components": {}, "probes": [],
            "rails": [
                {"id": "sbc", "net": "main:SBC_3.3V", "voltage_v": 5.0},
                {"id": "vd", "net": "main:VDRIVE", "voltage_v": 3.3},
                {"id": "hi", "net": "main:VOUT_HI", "voltage_v": 9.0},
            ],
            "terminals": [
                {"id": "j1-sbc", "positive": ["main:J1.1"], "reference": ["main:J1.3"]},
                {"id": "j1-vd", "positive": ["main:J1.2"], "reference": ["main:J1.3"]},
                {"id": "u5-in", "positive": ["main:U5.1"], "reference": ["main:U5.3"]},
                {"id": "u5-out", "positive": ["main:U5.2"], "reference": ["main:U5.3"]},
                {"id": "u1-t", "positive": ["main:U1.1"], "reference": ["main:U1.2"]},
                {"id": "u2-t", "positive": ["main:U2.1"], "reference": ["main:U2.2"]},
                {"id": "u3-t", "positive": ["main:U3.1"], "reference": ["main:U3.2"]},
                {"id": "u4-t", "positive": ["main:U4.1"], "reference": ["main:U4.2"]},
            ],
            "sources": [
                {"id": "s-sbc", "rail": "sbc", "terminal": "j1-sbc", "component": "main:J1"},
                {"id": "s-vd", "rail": "vd", "terminal": "j1-vd", "component": "main:J1"},
                {"id": "s-hi", "rail": "hi", "terminal": "u5-out", "component": "main:U5"},
            ],
            "loads": [
                {"id": "u1-l", "rail": "vd", "terminal": "u1-t", "current_a": 0.1, "distribution": "uniform", "component": "main:U1"},
                {"id": "u2-l", "rail": "sbc", "terminal": "u2-t", "current_a": 0.1, "distribution": "uniform", "component": "main:U2"},
                {"id": "u3-l", "rail": "sbc", "terminal": "u3-t", "current_a": 0.1, "distribution": "uniform", "component": "main:U3"},
                {"id": "u4-l", "rail": "sbc", "terminal": "u4-t", "current_a": 3.0, "distribution": "uniform", "component": "main:U4"},
            ],
            "converters": [
                {"id": "u5-c", "component": "main:U5", "input_rail": "sbc", "input_terminal": "u5-in", "output_source": "s-hi", "kind": "linear"},
            ],
            "part_facts": {"main:C1": {"max_voltage_v": 4.0}},
            "analyses": [{"id": "dc", "kind": "dc-drop", "rails": ["sbc", "vd", "hi"]}],
        }

        initial = _read(doc, facts)
        by_code = {item.code: item for item in initial.warnings}
        expected_codes = {"rail-voltage-net", "rail-voltage-rating", "rail-voltage-motor", "linear-step-up", "outlier-heat", "different-ground"}
        self.assertEqual(set(by_code), expected_codes)

        # Confirm all 6 warnings.
        entries = [FactEntry(key=item.confirm_key, value=True, source="user", note="checked") for item in initial.warnings]
        confirmed, _ = fact_edit.apply(doc, entries, initial, facts)
        self.assertEqual(_read(confirmed, facts).warnings, [])

        # 1. rail-voltage-net & rail-voltage-rating: SBC_3.3V raised from 5 V to 48 V.
        d1 = copy.deepcopy(confirmed)
        d1["rails"][0]["voltage_v"] = 48.0
        codes1 = {item.code for item in _read(d1, facts).warnings}
        self.assertTrue({"rail-voltage-net", "rail-voltage-rating"} <= codes1)

        # 2. rail-voltage-motor: VDRIVE changed from 3.3 V to 1.8 V.
        d2 = copy.deepcopy(confirmed)
        d2["rails"][1]["voltage_v"] = 1.8
        self.assertIn("rail-voltage-motor", {item.code for item in _read(d2, facts).warnings})

        # 3. linear-step-up: VOUT_HI changed from 9 V to 12 V.
        d3 = copy.deepcopy(confirmed)
        d3["rails"][2]["voltage_v"] = 12.0
        self.assertIn("linear-step-up", {item.code for item in _read(d3, facts).warnings})

        # 4. outlier-heat: U4 current increased from 3 A to 5 A.
        d4 = copy.deepcopy(confirmed)
        d4["loads"][3]["current_a"] = 5.0
        self.assertIn("outlier-heat", {item.code for item in _read(d4, facts).warnings})

        # 5. different-ground: U2 return changed from GND_ISO to GND_ALT.
        d5 = copy.deepcopy(confirmed)
        d5["terminals"][5]["reference"] = ["main:U2.3"]
        self.assertIn("different-ground", {item.code for item in _read(d5, facts).warnings})

    def test_rating_warning_links_directly_to_part_voltage_rating(self) -> None:
        facts = _board_with(
            {"J1": {}, "U5": {"value": "Flash_EMMC"}},
            ("+3V3", "GND"),
            (
                ("J1", "1", "+3V3", "1", "power_out"), ("J1", "2", "GND", "2", "power_in"),
                ("U5", "1", "+3V3", "VCC", "power_in"), ("U5", "2", "GND", "GND", "power_in"),
            ),
        )
        doc: dict[str, Any] = {
            "schema": "prism.sim.setup", "version": "a0", "name": "u5-rating", "bundle": {"board_id": "main"}, "materials": {"slices": {}},
            "components": {}, "probes": [],
            "rails": [{"id": "3v3", "net": "main:+3V3", "voltage_v": 3.3}],
            "terminals": [
                {"id": "j1-t", "positive": ["main:J1.1"], "reference": ["main:J1.2"]},
                {"id": "u5-t", "positive": ["main:U5.1"], "reference": ["main:U5.2"]},
            ],
            "sources": [{"id": "j1-s", "rail": "3v3", "terminal": "j1-t", "component": "main:J1"}],
            "loads": [{"id": "u5-3v3", "rail": "3v3", "terminal": "u5-t", "current_a": 0.06, "distribution": "uniform", "component": "main:U5"}],
            "converters": [],
            "part_facts": {"main:U5": {"max_voltage_v": 1.5}},
            "analyses": [{"id": "dc", "kind": "dc-drop", "rails": ["3v3"]}],
        }
        report = _read(doc, facts)
        rating = next(item for item in report.warnings if item.code == "rail-voltage-rating")
        self.assertEqual(rating.node, "rail:3v3")
        self.assertEqual(rating.nodes, ["rail:3v3", "load:u5-3v3"])
        self.assertIsNotNone(rating.secondary)
        self.assertEqual(rating.secondary.label, "U5 rating")
        self.assertEqual(rating.secondary.node, "load:u5-3v3")
        self.assertEqual(rating.secondary.fact_key, "part_facts/main:U5/max_voltage_v")

    def test_mcp_pi_readiness_renders_warnings_table(self) -> None:
        facts = small_board()
        doc = small_setup()
        doc["loads"][1]["current_a"] = 0.5
        report = _read(doc, facts)
        rendered = tools_pi_setup._readiness({}, report.model_dump(mode="json")).render()
        self.assertIn("warnings", rendered)
        self.assertIn(report.warnings[0].confirm_key, rendered)
        self.assertIn("part_facts/J2/dissipation_w", rendered)


if __name__ == "__main__":
    unittest.main()
