"""Pydantic projection of the prism-sim-studio ``a0`` setup contracts.

The TypeSpec in prism-sim-studio (``contracts/contracts/setup.tsp``,
``pi_setup.tsp`` and ``studio.tsp``) is the authority. These models mirror it field for field;
``tests/test_sim_studio_setup.py`` checks them against the contract's own
accepted and rejected vectors, vendored under ``tests/fixtures/sim_studio_contract``.
"""

from __future__ import annotations

from typing import Annotated, Any, Literal, Optional, Union

from pydantic import ConfigDict, Field

from app.sim_studio.model_base import (
    AtLeastTwo, CommitSha, ComponentRef, Fraction, LinearSolverSettings, LoweringSettings, NetRef, NonNegativeFloat, Percent, PinRef,
    PositiveFloat, PositiveInt, Sha256, SliceRef, Slug, Strict,
)
from app.sim_studio.pi_models import (
    DecouplingAnalysis, LoopInductanceAnalysis, PartFacts, PdnTransientAnalysis, PiAcAnalysis, Port,
    Stimulus, Target, ThermalAnalysis, ThermalEnvironment,
)


class SetupBundle(Strict):
    board_id: Slug
    sha256: Optional[Sha256] = None


PropertySource = Literal["kicad", "datasheet", "measurement", "assumed"]


class ConductorOverride(Strict):
    conductivity_s_per_m: Optional[PositiveFloat] = None
    reference_temperature_c: Optional[float] = None
    temperature_coefficient_per_k: Optional[float] = None
    thickness_um: Optional[PositiveFloat] = None
    source: PropertySource


class SliceThermal(Strict):
    """How a slice conducts and stores heat; what is left out is the engine's default."""

    conductivity_w_per_mk: Optional[PositiveFloat] = None
    conductivity_z_w_per_mk: Optional[PositiveFloat] = None
    volumetric_heat_capacity_j_per_m3k: Optional[PositiveFloat] = None
    emissivity: Optional[Annotated[float, Field(ge=0, le=1)]] = None
    source: PropertySource


class SliceMaterial(Strict):
    material: Optional[Slug] = None
    conductor: Optional[ConductorOverride] = None
    thermal: Optional[SliceThermal] = None


class MaterialLibraryRef(Strict):
    id: Slug
    version: str
    sha256: Sha256


class SetupMaterials(Strict):
    library: Optional[MaterialLibraryRef] = None
    slices: dict[SliceRef, SliceMaterial]


DeviceModelKind = Literal[
    "resistor", "jumper", "connector-pin", "shunt", "inductor", "ferrite-bead", "capacitor", "regulator", "load",
]


class DcSeriesModel(Strict):
    resistance_ohm: NonNegativeFloat
    pads: Optional[list[str]] = None


class RlcAcModel(Strict):
    kind: Literal["rlc"]
    capacitance_f: PositiveFloat
    esr_ohm: NonNegativeFloat
    esl_h: NonNegativeFloat
    dissipation_factor: Optional[NonNegativeFloat] = None
    dielectric: Optional[str] = None


class SeriesAcModel(Strict):
    """A part that joins two rails: resistance + j w inductance."""

    kind: Literal["series"]
    resistance_ohm: NonNegativeFloat
    inductance_h: NonNegativeFloat


class TouchstoneAcModel(Strict):
    kind: Literal["touchstone"]
    file: str
    mount: Optional[Literal["series-through", "shunt-through"]] = None


class SpiceAcModel(Strict):
    kind: Literal["spice"]
    file: str
    subcircuit: Optional[str] = None


class RegulatorPhase(Strict):
    percent: Annotated[float, Field(gt=0, le=100)]
    r0_ohm: NonNegativeFloat
    l_out_h: NonNegativeFloat
    r_flat_ohm: NonNegativeFloat
    l_skew_h: NonNegativeFloat


class NetworkRegulatorModel(Strict):
    kind: Literal["vrm"]
    phases: Annotated[list[RegulatorPhase], Field(min_length=1)]


class MeasuredRegulatorPoint(Strict):
    file: str
    load_current_a: Optional[float] = None


class MeasuredRegulatorModel(Strict):
    kind: Literal["vrm-measured"]
    points: Annotated[list[MeasuredRegulatorPoint], Field(min_length=1)]
    load_current_a: Optional[float] = None
    reference_impedance_ohm: Optional[PositiveFloat] = None


class AvpRegulatorModel(Strict):
    kind: Literal["vrm-avp"]
    f_loop_lo_hz: PositiveFloat
    f_loop_hi_hz: PositiveFloat
    r_droop_ohm: NonNegativeFloat
    l_out_h: NonNegativeFloat
    l_skew_h: NonNegativeFloat


AcDeviceModel = Annotated[
    Union[RlcAcModel, SeriesAcModel, TouchstoneAcModel, SpiceAcModel, NetworkRegulatorModel, MeasuredRegulatorModel, AvpRegulatorModel],
    Field(discriminator="kind"),
]


class BiasPoint(Strict):
    v: NonNegativeFloat
    c_ratio: PositiveFloat


class TemperaturePoint(Strict):
    t_c: float
    c_ratio: PositiveFloat


class CapacitorDerating(Strict):
    dc_bias: Optional[Annotated[list[BiasPoint], Field(min_length=1)]] = None
    temperature: Optional[Annotated[list[TemperaturePoint], Field(min_length=1)]] = None


class DeviceModelSnapshot(Strict):
    kind: DeviceModelKind
    revision_id: Optional[str] = None
    file_sha256: Optional[dict[str, Sha256]] = None
    dc: Optional[DcSeriesModel] = None
    ac: Optional[AcDeviceModel] = None
    derating: Optional[CapacitorDerating] = None


class ComponentAssignment(Strict):
    source: Literal["component-db", "override", "assumed", "ignored"]
    model: Optional[DeviceModelSnapshot] = None


class RailLimits(Strict):
    """What a rail's loads accept beyond its tolerance, in percent of its nominal voltage."""

    dc_drop_pct: Optional[Percent] = None
    ripple_pct: Optional[Percent] = None
    min_v: Optional[float] = None
    max_v: Optional[float] = None


class Rail(Strict):
    id: Slug
    net: NetRef
    voltage_v: PositiveFloat
    tolerance_pct: Optional[NonNegativeFloat] = None
    limits: Optional[RailLimits] = None
    inferred: Optional[bool] = None


class Terminal(Strict):
    id: Slug
    positive: Annotated[list[PinRef], Field(min_length=1)]
    reference: list[PinRef]


class Source(Strict):
    id: Slug
    rail: Slug
    terminal: Slug
    # Where it regulates its voltage, on its rail. Absent: at its output.
    sense_terminal: Optional[Slug] = None
    component: Optional[ComponentRef] = None


class LoadStep(Strict):
    """The largest fast change of a load's or a converter input's current: its target impedance, droop and worst case."""

    amplitude_a: PositiveFloat
    rise_time_s: PositiveFloat
    from_a: Optional[NonNegativeFloat] = None


class Load(Strict):
    id: Slug
    rail: Slug
    terminal: Slug
    current_a: NonNegativeFloat
    distribution: Literal["uniform"]
    component: Optional[ComponentRef] = None
    step: Optional[LoadStep] = None


class EfficiencyPoint(Strict):
    output_a: PositiveFloat
    efficiency: Fraction


class EfficiencyCurve(Strict):
    """Efficiency against output current at one input voltage, by rising current."""

    input_v: PositiveFloat
    points: Annotated[list[EfficiencyPoint], Field(min_length=2)]


#: One fraction for every load, or curves by rising input voltage.
Efficiency = Union[Fraction, Annotated[list[EfficiencyCurve], Field(min_length=1)]]


class Converter(Strict):
    id: Slug
    component: ComponentRef
    input_rail: Slug
    input_terminal: Slug
    output_source: Slug
    # Absent means switching; a linear regulator passes its output current.
    kind: Optional[Literal["switching", "linear"]] = None
    efficiency: Optional[Efficiency] = None
    quiescent_current_a: Optional[NonNegativeFloat] = None
    # The highest output current it is rated for. Without it the current is not judged.
    max_output_current_a: Optional[PositiveFloat] = None
    switching_hz: Optional[PositiveFloat] = None
    # The most inductance the copper of its hot loop may have. Optional: without it the loop is not judged.
    max_loop_inductance_h: Optional[PositiveFloat] = None
    # Its output inductor, phases in parallel. With it and switching_hz a step-down converter is an averaged model on its rail.
    output_inductance_h: Optional[PositiveFloat] = None
    # Where its control loop crosses over. Absent: a tenth of switching_hz.
    control_bandwidth_hz: Optional[PositiveFloat] = None
    # How the input current changes when the output load steps; the control loop sets how fast.
    input_step: Optional[LoadStep] = None


class LibraryPart(Strict):
    """A capacitor the decoupling optimiser may use."""

    id: Slug
    part: Annotated[str, Field(min_length=1)]
    model: DeviceModelSnapshot
    footprints: Optional[Annotated[list[str], Field(min_length=1)]] = None
    cost: Optional[NonNegativeFloat] = None
    area_mm2: Optional[PositiveFloat] = None
    max_voltage_v: Optional[PositiveFloat] = None


class BoardLimits(Strict):
    current_density_a_per_mm2: Optional[PositiveFloat] = None
    via_current_a: Optional[PositiveFloat] = None
    board_c: Optional[float] = None


FactSource = Literal["user", "datasheet", "measurement", "vendor-tool", "project", "assumed"]


class Provenance(Strict):
    source: FactSource
    note: Optional[str] = None


class Probe(Strict):
    id: Slug
    terminal: Slug


class OutputSettings(Strict):
    fields: Optional[list[Literal["voltage", "current-density", "power-density", "joule-loss"]]] = None
    field_pitch_um: Optional[PositiveFloat] = None
    via_currents: Optional[bool] = None


class DcMeshSettings(Strict):
    accuracy_level: Optional[Annotated[int, Field(ge=0, le=16)]] = None
    max_element_um: Optional[PositiveFloat] = None
    min_element_um: Optional[PositiveFloat] = None
    min_angle_deg: Optional[Annotated[float, Field(gt=0, lt=60)]] = None
    refine_near_terminals: Optional[bool] = None
    refine_near_vias: Optional[bool] = None
    adaptive: Optional[bool] = None
    max_adaptive_passes: Optional[PositiveInt] = None
    target_error: Optional[PositiveFloat] = None
    # Stop once no load's drop moves more than this share of the largest, two passes running.
    convergence_tolerance: Optional[Fraction] = None


class DcCopperCleanupSettings(Strict):
    drop_floating_islands: Optional[bool] = None
    min_neck_um: Optional[NonNegativeFloat] = None


class DcViaMatch(Strict):
    sources: Optional[list[Literal["via", "pad"]]] = None
    spans: Optional[list[Literal["through", "blind", "buried"]]] = None
    min_layers: Optional[AtLeastTwo] = None
    max_layers: Optional[AtLeastTwo] = None
    min_drill_um: Optional[PositiveFloat] = None
    max_drill_um: Optional[PositiveFloat] = None
    nets: Optional[list[str]] = None
    filled: Optional[bool] = None


class DcViaFill(Strict):
    kind: Literal["none", "non-conductive", "conductive"]
    conductivity_s_per_m: Optional[PositiveFloat] = None


class DcViaClass(Strict):
    id: Annotated[str, Field(min_length=1)]
    match: Optional[DcViaMatch] = None
    plating_um: Optional[PositiveFloat] = None
    plating_conductivity_s_per_m: Optional[PositiveFloat] = None
    fill: Optional[DcViaFill] = None


class DcViaSettings(Strict):
    plating_um: Optional[PositiveFloat] = None
    pad_to_barrel: Optional[Literal["annular-ring", "ideal"]] = None
    merge_arrays: Optional[bool] = None
    classes: Optional[list[DcViaClass]] = None


class DcTerminalSettings(Strict):
    contact: Optional[Literal["ideal-pad", "distributed"]] = None
    source_pin_resistance_ohm: Optional[PositiveFloat] = None
    pad_association: Optional[Literal["touch", "majority"]] = None


class DcTemperatureSettings(Strict):
    board_c: Optional[float] = None


class DcDropSettings(Strict):
    lowering: Optional[LoweringSettings] = None
    linear_solver: Optional[LinearSolverSettings] = None
    outputs: Optional[OutputSettings] = None
    mesh: Optional[DcMeshSettings] = None
    copper_cleanup: Optional[DcCopperCleanupSettings] = None
    vias: Optional[DcViaSettings] = None
    terminals: Optional[DcTerminalSettings] = None
    temperature: Optional[DcTemperatureSettings] = None
    engine_options: Optional[dict[str, Any]] = None


class DcDropAnalysis(Strict):
    id: Slug
    kind: Literal["dc-drop"]
    rails: list[Slug]
    ports: Optional[list[Slug]] = None
    settings: Optional[DcDropSettings] = None


Analysis = Annotated[
    Union[
        DcDropAnalysis, PiAcAnalysis, DecouplingAnalysis, PdnTransientAnalysis, ThermalAnalysis,
        LoopInductanceAnalysis,
    ],
    Field(discriminator="kind"),
]


class SimSetup(Strict):
    schema_: Literal["prism.sim.setup"] = Field(alias="schema")
    version: Literal["a0"]
    name: Annotated[str, Field(min_length=1)]
    bundle: SetupBundle
    materials: SetupMaterials
    components: dict[ComponentRef, ComponentAssignment]
    rails: list[Rail]
    terminals: list[Terminal]
    sources: list[Source]
    loads: list[Load]
    converters: list[Converter]
    probes: list[Probe]
    ports: Optional[list[Port]] = None
    targets: Optional[list[Target]] = None
    stimuli: Optional[list[Stimulus]] = None
    thermal_environment: Optional[ThermalEnvironment] = None
    part_facts: Optional[dict[ComponentRef, PartFacts]] = None
    library: Optional[list[LibraryPart]] = None
    limits: Optional[BoardLimits] = None
    #: Keyed ``<collection>/<id>/<field>``, e.g. ``loads/u7/step``.
    provenance: Optional[dict[str, Provenance]] = None
    analyses: Annotated[list[Analysis], Field(min_length=1)]

    model_config = ConfigDict(extra="forbid", populate_by_name=True)

    def document(self) -> dict[str, Any]:
        """The setup as contract JSON (``schema`` key, unset optionals omitted)."""
        return self.model_dump(mode="json", by_alias=True, exclude_none=True)


class SetupIssue(Strict):
    severity: Literal["error", "warning"]
    code: Annotated[str, Field(pattern=r"^[a-z][a-z0-9-]*$")]
    path: str
    message: Annotated[str, Field(min_length=1)]
    refs: Optional[list[str]] = None


class CatalogEntry(Strict):
    kind: Slug
    display_name: str
    summary: str
    status: Literal["available", "planned"]


class SetupSource(Strict):
    commit: Optional[CommitSha] = None
    project_path: Annotated[str, Field(min_length=1)]


class DraftSetupRequest(Strict):
    kind: Slug
    name: Annotated[str, Field(min_length=1, max_length=200)]
    commit: Optional[CommitSha] = None
    #: What the power tree starts from: what the netlist proposes, or nothing. Absent: the rails alone.
    seed: Optional[Literal["inferred", "blank"]] = None


class JsonPatchOperation(Strict):
    op: Literal["add", "remove", "replace", "move", "copy", "test"]
    path: str
    from_: Optional[str] = Field(default=None, alias="from")
    value: Any = None

    model_config = ConfigDict(extra="forbid", populate_by_name=True)


class SubmitSetupRequest(Strict):
    analysis_id: Slug


class FieldRunRequest(Strict):
    """Plane voltage at one frequency with 1 A into ``drive`` (a load's or site's part)."""

    f_hz: PositiveFloat
    drive: Annotated[str, Field(min_length=1, max_length=80)]


class WhatIfRequest(Strict):
    """JSON Patch on the parent run's frozen setup (part models, targets, settings)."""

    operations: Annotated[list[JsonPatchOperation], Field(max_length=500)] = Field(default_factory=list)
