"""What every fact of the power tree means, its unit, and the form it is entered in.

Readiness asks only for what a question lacks. This lists everything a setup
can say, the optional facts too, so that a script or an agent can enter what a
datasheet states without knowing the contract. Units are in the names:
``_a`` ampere, ``_v`` volt, ``_h`` henry, ``_c`` degrees Celsius and so on.
"""

from __future__ import annotations

from typing import Literal, Optional

from app.sim_studio.model_base import Strict

Topic = Literal["rails", "loads", "converters", "parts", "models", "library", "limits", "cooling", "phases", "analyses", "sources"]


class GuideField(Strict):
    name: str
    meaning: str
    unit: Optional[str] = None


class GuideTopic(Strict):
    topic: Topic
    about: str
    #: The keys these fields are entered at.
    key: str
    example: str
    fields: list[GuideField]


def _topic(topic: Topic, key: str, about: str, example: str, *fields: tuple[str, str | None, str]) -> GuideTopic:
    return GuideTopic(topic=topic, key=key, about=about, example=example, fields=[GuideField(name=name, unit=unit, meaning=meaning) for name, unit, meaning in fields])


_STEP = ("the largest fast change of the current: amplitude_a, rise_time_s (10 to 90 %), and optionally from_a, the current before it "
         "(the steady current less the amplitude when left out). amplitude_a 0 states that the current does not change")

GUIDE: tuple[GuideTopic, ...] = (
    _topic(
        "rails", "rails/<id>", "What the loads of a rail accept.",
        '{"key":"rails/3v3","value":{"tolerance_pct":5,"limits":{"ripple_pct":2}},"source":"datasheet"}',
        ("voltage_v", "V", "nominal voltage"),
        ("tolerance_pct", "%", "voltage tolerance of its loads, plus or minus; the voltage at each load is judged against it"),
        ("limits/dc_drop_pct", "%", "optional: the part of the tolerance DC drop may use"),
        ("limits/ripple_pct", "%", "largest AC ripple; with a load's step it sets the target impedance and the allowed droop"),
        ("limits/min_v", "V", "optional: lowest voltage any load accepts, instead of the tolerance"),
        ("limits/max_v", "V", "optional: highest voltage any load accepts"),
    ),
    _topic(
        "loads", "loads/<id>", "What a part draws from its rail. Use the current it draws on this board, not its rating.",
        '{"key":"loads/u7-3v3","value":{"current_a":0.45,"step":{"amplitude_a":0.3,"rise_time_s":5e-9}},"source":"datasheet","note":"Table 12"}',
        ("current_a", "A", "steady current; 0 is accepted once stated"),
        ("step", None, _STEP),
    ),
    _topic(
        "converters", "converters/<id>", "A regulator between two rails. A linear one passes its output current and needs only its quiescent current. A shunt, fuse or 0 ohm resistor between two rails is one too: it needs only its resistance (models).",
        '{"key":"converters/u3-3v3","value":{"efficiency":0.92,"switching_hz":5e5,"max_output_current_a":3},"source":"datasheet"}',
        ("efficiency", None, "at this load, 0 to 1; or curves by rising input voltage and current: "
                             '[{"input_v":12,"points":[{"output_a":0.1,"efficiency":0.8},{"output_a":3,"efficiency":0.92}]}]'),
        ("switching_hz", "Hz", "switching frequency; needed for the droop model and the converter's loop"),
        ("output_inductance_h", "H", "output inductor, phases in parallel; needed for the droop model of a step-down converter"),
        ("control_bandwidth_hz", "Hz", "where its control loop crosses over; a tenth of switching_hz when left out"),
        ("max_output_current_a", "A", "rated output current"),
        ("quiescent_current_a", "A", "linear only: current it takes for itself"),
        ("input_step", None, "how its input current changes when its loads step, as step of a load; a linear one passes the size of its loads' steps, a switching one that times Vout/(Vin efficiency); rise time is about 0.35 over its control bandwidth"),
        ("max_loop_inductance_h", "H", "optional: the most inductance its hot loop may have; without it the loop is not judged"),
    ),
    _topic(
        "parts", "part_facts/<ref>", "Ratings and heat of a part, or of several: part_facts/C1,C2.",
        '{"key":"part_facts/U7","value":{"max_junction_c":125,"thermal":{"theta_jc_k_per_w":8,"theta_jb_k_per_w":12}},"source":"datasheet"}',
        ("dissipation_w", "W", "heat it gives off here, when that is not its load power or converter loss; 0 for a connector feeding something off the board"),
        ("max_junction_c", "°C", "highest junction temperature"),
        ("max_case_c", "°C", "highest case temperature"),
        ("thermal", None, "theta_jc_k_per_w (junction to case top) and theta_jb_k_per_w (to board), K/W, with theta_sa_k_per_w for a heatsink on top, in air only; "
                          "or groups of pads: [{pads, theta_k_per_w}]. Not theta-JA"),
        ("body", None, "case size x_mm, y_mm, height_mm; Prism takes it from the 3D model when it can"),
        ("emissivity", None, "of its case, 0 to 1"),
        ("heat_capacity_j_per_k", "J/K", "optional: for temperature over time"),
        ("max_voltage_v", "V", "voltage rating of a capacitor"),
        ("max_current_a", "A", "current rating of a connector or an inductor"),
        ("max_ripple_current_a", "A", "RMS ripple current rating of a capacitor"),
    ),
    _topic(
        "models", "components/<ref>/model", "The electrical model of a capacitor, a supply, or a part that joins two rails. For a linear regulator r0_ohm is its load regulation (dV/dI), and the "
        "rest fits its output impedance curve. Readiness asks once per rail for its like capacitors, "
        "and an answer to one holds for those; name one of each rail to answer for all rails.",
        '{"key":"components/C12/model","value":{"esr_ohm":0.004,"esl_h":3e-10,"dc_bias":[{"v":0,"c_ratio":1},{"v":3.3,"c_ratio":0.62}]},"source":"datasheet"}',
        ("capacitance_f", "F", "nominal; read from the part's value when left out"),
        ("esr_ohm", "ohm", "series resistance at its lowest impedance"),
        ("esl_h", "H", "series inductance of the part alone, without its pads and vias"),
        ("dissipation_factor", None, "optional: loss at low frequency"),
        ("dielectric", None, "optional: X7R, C0G; a C0G needs no dc_bias"),
        ("dc_bias", None, "share of the capacitance left at a voltage: points of v, c_ratio"),
        ("temperature", None, "optional: share of the capacitance left at a temperature: points of t_c, c_ratio"),
        ("resistance_ohm", "ohm", "shunt, 0 ohm resistor, fuse or bead between two rails: its resistance; Prism reads a resistor's from its value"),
        ("inductance_h", "H", "the same: its inductance; 0.5 nH when left out, except for a bead or an inductor"),
        ("r0_ohm", "ohm", "supply: output resistance inside its control loop"),
        ("l_out_h", "H", "supply: output inductance above the loop's bandwidth"),
        ("r_flat_ohm", "ohm", "supply: resistance of the flat part between the two"),
        ("l_skew_h", "H", "supply: inductance that shapes the flat part. A step-down converter needs none of these four: its inductor and switching "
                         "frequency make its model"),
    ),
    _topic(
        "library", "library/<id>", "Capacitors the decoupling proposals may use, beside those on the board.",
        '{"key":"library/c4u7-0402","value":{"part":"GRM155R60J475ME47","capacitance_f":4.7e-6,"esr_ohm":0.005,"esl_h":2.5e-10,"max_voltage_v":6.3}}',
        ("part", None, "part number"),
        ("max_voltage_v", "V", "voltage rating"),
        ("footprints", None, "optional: footprints it fits, as on the board"),
        ("cost", None, "optional: any unit, the same for all"),
        ("area_mm2", "mm²", "optional: board area it takes"),
        ("model", None, "capacitance_f, esr_ohm, esl_h, dielectric, dc_bias beside the others, as for a part's model"),
    ),
    _topic(
        "limits", "limits", "What the whole board has to stay under.",
        '{"key":"limits","value":{"board_c":105,"via_current_a":1.5,"current_density_a_per_mm2":50}}',
        ("current_density_a_per_mm2", "A/mm²", "highest current density in copper"),
        ("via_current_a", "A", "highest current through one via"),
        ("board_c", "°C", "highest board temperature"),
    ),
    _topic(
        "cooling", "thermal_environment", "How heat leaves the board. top and bottom are one face each; both gives them the same.",
        '{"key":"thermal_environment","value":{"medium":"air","ambient_c":40,"both":{"convection":{"kind":"natural","orientation":"vertical","up":"+y"},"emissivity":0.9}}}',
        ("medium", None, "air or vacuum"),
        ("ambient_c", "°C", "temperature of the air"),
        ("surroundings_c", "°C", "optional: temperature of what the board radiates to, if not the air's"),
        ("top", None, "convection and emissivity (0 to 1). Convection: {kind:none}; {kind:natural, orientation:horizontal}, or vertical with up: +x, -x, +y or -y; "
                      "{kind:forced, air_speed_m_per_s, direction}; {kind:fixed, h_w_per_m2k}. In vacuum only none"),
        ("bottom", None, "as top"),
        ("edges", None, "optional: as top"),
        ("mounts", None, "held spots, at thermal_environment/mounts/<id>: region {holes:[{component:main:H1, contact_diameter_m}]} or {pads}, {components}, "
                         "{polygon, face}; temperature_c; resistance_k_per_w; optional contact_k_m2_per_w"),
        ("attachments", None, "a heatsink on a part held at a temperature, at thermal_environment/attachments/U7: resistance_k_per_w from case to sink, sink_c"),
    ),
    _topic(
        "phases", "analyses/thermal/over_time", "Temperature over time: stretches with their own loads and surroundings. Needs the cooling first.",
        '{"key":"analyses/thermal/over_time","value":{"start":"steady","repeat":10,"phases":[{"id":"burst","duration_s":30,"loads":[{"load":"u7-3v3","current_a":1.2}]},'
        '{"id":"idle","duration_s":300,"loads":[{"load":"u7-3v3","current_a":0.1}]}]}}',
        ("start", None, "ambient (just switched on, the default), steady (the setup as it stands) or average (a cycle that has run for long)"),
        ("phases", None, "id, duration_s, and what differs then: loads [{load, current_a}], part_power [{component, power_w}], ambient_c, surroundings_c, "
                         "held [{mount or component, temperature_c}]"),
        ("repeat", None, "how many times the phases run"),
    ),
    _topic(
        "analyses", "analyses/<id>", "How an analysis runs. Prism makes them from the tree (dc, z-<rail>, caps-<rail>, droop-<rail>, thermal, loops), so most setups "
        "need nothing here. Rails joined by a shunt or the like share those of the rail before it.",
        '{"key":"analyses/caps-3v3/settings/optimiser","value":{"objective":"min-cost","existing":"swappable"}}',
        ("reference", None, "z-<rail>: the ground net, when it is not the board's main one"),
        ("probes", None, "z-<rail>: more parts to show the impedance at, as a list of references"),
        ("settings/f_min_hz", "Hz", "z-<rail>: lowest frequency"),
        ("settings/f_max_hz", "Hz", "z-<rail>: highest frequency"),
        ("settings/guard_db", "dB", "caps-<rail>: margin the proposals keep to the target"),
        ("settings/optimiser", None, "caps-<rail>: objective (min-cost or min-violation, which needs count), existing (fixed, swappable or removable), parts "
                                     "(library ids), max_count, max_bom_lines, priority"),
        ("settings/t_stop_s", "s", "droop-<rail>: how long the answer is computed for"),
        ("heat_sources", None, "thermal: heat used instead of the tree's: [{component, power_w}]"),
        ("settings/mesh", None, "dc: max_element_um, min_element_um, max_adaptive_passes; thermal: min_cells_across_footprint"),
    ),
    _topic(
        "sources", "source and note", "Where a value came from, given beside it. Sign-off lists every assumed one, so an honest guess is better than an unmarked one. Confirm a readiness warning with key confirmed/<warning>, value true and a note.",
        '{"key":"loads/u9-1v8/current_a","value":0.05,"source":"assumed","note":"Typical for its class; datasheet gives no figure"}',
        ("user", None, "the person said so"),
        ("datasheet", None, "read in the part's datasheet; name the page or table in note"),
        ("measurement", None, "measured on hardware"),
        ("vendor-tool", None, "from the maker's design tool, such as an efficiency estimate"),
        ("project", None, "stated by the schematic or its documents"),
        ("assumed", None, "a guess, to be confirmed"),
    ),
)
