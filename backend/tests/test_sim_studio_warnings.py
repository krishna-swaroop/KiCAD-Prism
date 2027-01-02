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
        self.assertIn("U1", disc["disconnected-copper/load:u1/supply"].message)
        self.assertIn("supply", disc["disconnected-copper/load:u1/supply"].message)

        issues = validation.preflight(SimSetup.model_validate(doc), facts, copper=copper)
        self.assertEqual([item.code for item in issues if item.code == "connectivity-not-checked"], [])
        self.assertEqual(len([item for item in issues if item.code == "disconnected-copper" and item.severity == "error"]), 2)

    def test_same_island_is_connected(self) -> None:
        facts = small_board()
        doc = small_setup()
        copper = {"+3V3": NetCopper(islands=(frozenset({"U5.2", "U1.1", "J2.1"}),)), "GND": NetCopper()}
        report = _read(doc, facts, copper=copper)
        self.assertEqual([item for item in report.warnings if item.code == "disconnected-copper"], [])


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
        self.assertEqual(conn[0].fix.value, 0.0)
        # Does not double-warn as outlier-heat.
        self.assertEqual([item for item in report.warnings if item.code == "outlier-heat" and "J2" in item.key], [])

        # Setting dissipation_w: 0 clears the warning.
        doc["part_facts"] = {"main:J2": {"dissipation_w": 0.0}}
        report2 = _read(doc, facts)
        self.assertEqual([item for item in report2.warnings if item.code == "connector-heat"], [])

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

        # Confirmed with a note -> valid SimSetup and warning stays quiet.
        confirmed, keys = fact_edit.apply(
            doc, [FactEntry(key="confirmed/connector-heat/J2", value=True, source="user", note="Heater plug dissipates on board")], report, facts,
        )
        self.assertEqual(keys, ["confirmed/connector-heat/J2"])
        SimSetup.model_validate(confirmed)
        self.assertEqual(_read(confirmed, facts).warnings, [])

        # Removing confirmation brings the warning back.
        unconfirmed, _ = fact_edit.apply(confirmed, [FactEntry(key="confirmed/connector-heat/J2", value=None, source="user")], _read(confirmed, facts), facts)
        self.assertEqual([item.key for item in _read(unconfirmed, facts).warnings], ["connector-heat/J2"])

    def test_mcp_pi_readiness_renders_warnings_table(self) -> None:
        facts = small_board()
        doc = small_setup()
        doc["loads"][1]["current_a"] = 0.5
        report = _read(doc, facts).model_dump(mode="json")
        rendered = tools_pi_setup._readiness({}, report).render()
        self.assertIn("warnings", rendered)
        self.assertIn("confirmed/connector-heat/J2", rendered)
        self.assertIn("part_facts/J2/dissipation_w", rendered)


if __name__ == "__main__":
    unittest.main()
