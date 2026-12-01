"""Pydantic projection of the prism-sim-studio ``a0`` setup contracts.

The TypeSpec in prism-sim-studio (``contracts/contracts/setup.tsp`` and
``studio.tsp``) is the authority. These models mirror it field for field;
``tests/test_sim_studio_contract.py`` checks them against the contract's own
accepted and rejected vectors, vendored under ``contract_vectors/``.
"""

from __future__ import annotations

from typing import Annotated, Any, Literal, Optional, Union

from pydantic import BaseModel, ConfigDict, Field

Slug = Annotated[str, Field(pattern=r"^[a-z0-9][a-z0-9._-]{0,79}$")]
Sha256 = Annotated[str, Field(pattern=r"^[0-9a-f]{64}$")]
CommitSha = Annotated[str, Field(pattern=r"^[0-9a-f]{40}$")]
PinRef = Annotated[str, Field(pattern=r"^[a-z0-9][a-z0-9._-]{0,79}:[^:.\s]+\.[^:\s]+$")]
NetRef = Annotated[str, Field(pattern=r"^[a-z0-9][a-z0-9._-]{0,79}:\S+$")]
ComponentRef = Annotated[str, Field(pattern=r"^[a-z0-9][a-z0-9._-]{0,79}:[^:.\s]+$")]
SliceRef = Annotated[str, Field(pattern=r"^[a-z0-9][a-z0-9._-]{0,79}:\S+$")]
PositiveFloat = Annotated[float, Field(gt=0)]
NonNegativeFloat = Annotated[float, Field(ge=0)]


class _Strict(BaseModel):
    model_config = ConfigDict(extra="forbid")


class SetupBundle(_Strict):
    board_id: Slug
    sha256: Optional[Sha256] = None


PropertySource = Literal["kicad", "datasheet", "measurement", "assumed"]


class ConductorOverride(_Strict):
    conductivity_s_per_m: Optional[PositiveFloat] = None
    reference_temperature_c: Optional[float] = None
    temperature_coefficient_per_k: Optional[float] = None
    thickness_um: Optional[PositiveFloat] = None
    source: PropertySource


class SliceMaterial(_Strict):
    material: Optional[Slug] = None
    conductor: Optional[ConductorOverride] = None


class MaterialLibraryRef(_Strict):
    id: Slug
    version: str
    sha256: Sha256


class SetupMaterials(_Strict):
    library: Optional[MaterialLibraryRef] = None
    slices: dict[SliceRef, SliceMaterial]


DeviceModelKind = Literal[
    "resistor", "jumper", "connector-pin", "shunt", "inductor", "ferrite-bead", "capacitor", "regulator", "load",
]


class DcSeriesModel(_Strict):
    resistance_ohm: NonNegativeFloat
    pads: Optional[list[str]] = None


class RlcAcModel(_Strict):
    kind: Literal["rlc"]
    capacitance_f: PositiveFloat
    esr_ohm: NonNegativeFloat
    esl_h: NonNegativeFloat
    dissipation_factor: Optional[NonNegativeFloat] = None
    dielectric: Optional[str] = None


class TouchstoneAcModel(_Strict):
    kind: Literal["touchstone"]
    file: str
    mount: Optional[Literal["series-through", "shunt-through"]] = None


class SpiceAcModel(_Strict):
    kind: Literal["spice"]
    file: str
    subcircuit: Optional[str] = None


class RegulatorPhase(_Strict):
    percent: Annotated[float, Field(gt=0, le=100)]
    r0_ohm: NonNegativeFloat
    l_out_h: NonNegativeFloat
    r_flat_ohm: NonNegativeFloat
    l_skew_h: NonNegativeFloat


class NetworkRegulatorModel(_Strict):
    kind: Literal["vrm"]
    phases: Annotated[list[RegulatorPhase], Field(min_length=1)]


class MeasuredRegulatorPoint(_Strict):
    file: str
    load_current_a: Optional[float] = None


class MeasuredRegulatorModel(_Strict):
    kind: Literal["vrm-measured"]
    points: Annotated[list[MeasuredRegulatorPoint], Field(min_length=1)]
    load_current_a: Optional[float] = None
    reference_impedance_ohm: Optional[PositiveFloat] = None


class AvpRegulatorModel(_Strict):
    kind: Literal["vrm-avp"]
    f_loop_lo_hz: PositiveFloat
    f_loop_hi_hz: PositiveFloat
    r_droop_ohm: NonNegativeFloat
    l_out_h: NonNegativeFloat
    l_skew_h: NonNegativeFloat


AcDeviceModel = Annotated[
    Union[RlcAcModel, TouchstoneAcModel, SpiceAcModel, NetworkRegulatorModel, MeasuredRegulatorModel, AvpRegulatorModel],
    Field(discriminator="kind"),
]


class BiasPoint(_Strict):
    v: NonNegativeFloat
    c_ratio: PositiveFloat


class TemperaturePoint(_Strict):
    t_c: float
    c_ratio: PositiveFloat


class CapacitorDerating(_Strict):
    dc_bias: Optional[Annotated[list[BiasPoint], Field(min_length=1)]] = None
    temperature: Optional[Annotated[list[TemperaturePoint], Field(min_length=1)]] = None


class DeviceModelSnapshot(_Strict):
    kind: DeviceModelKind
    revision_id: Optional[str] = None
    file_sha256: Optional[dict[str, Sha256]] = None
    dc: Optional[DcSeriesModel] = None
    ac: Optional[AcDeviceModel] = None
    derating: Optional[CapacitorDerating] = None


class ComponentAssignment(_Strict):
    source: Literal["component-db", "override", "assumed", "ignored"]
    model: Optional[DeviceModelSnapshot] = None


class Rail(_Strict):
    id: Slug
    net: NetRef
    voltage_v: PositiveFloat
    tolerance_pct: Optional[NonNegativeFloat] = None
    inferred: Optional[bool] = None


class Terminal(_Strict):
    id: Slug
    positive: Annotated[list[PinRef], Field(min_length=1)]
    reference: list[PinRef]


class Source(_Strict):
    id: Slug
    rail: Slug
    terminal: Slug
    sense_terminal: Optional[Slug] = None
    component: Optional[ComponentRef] = None


class Load(_Strict):
    id: Slug
    rail: Slug
    terminal: Slug
    current_a: NonNegativeFloat
    distribution: Literal["uniform"]
    component: Optional[ComponentRef] = None


class Converter(_Strict):
    id: Slug
    component: ComponentRef
    input_rail: Slug
    input_terminal: Slug
    output_source: Slug
    # Absent means switching; a linear regulator passes its output current.
    kind: Optional[Literal["switching", "linear"]] = None
    efficiency: Optional[Annotated[float, Field(gt=0, le=1)]] = None
    quiescent_current_a: Optional[Annotated[float, Field(ge=0)]] = None


class Probe(_Strict):
    id: Slug
    terminal: Slug


class LoweringSettings(_Strict):
    chord_tolerance_um: Optional[PositiveFloat] = None
    min_feature_um: Optional[NonNegativeFloat] = None


class LinearSolverSettings(_Strict):
    method: Optional[Literal["direct", "iterative"]] = None
    backend: Optional[Annotated[str, Field(min_length=1)]] = None
    ordering: Optional[Annotated[str, Field(min_length=1)]] = None
    preconditioner: Optional[Annotated[str, Field(min_length=1)]] = None
    tolerance: Optional[PositiveFloat] = None
    max_iterations: Optional[Annotated[int, Field(ge=1)]] = None


class OutputSettings(_Strict):
    fields: Optional[list[Literal["voltage", "current-density", "power-density"]]] = None
    field_pitch_um: Optional[PositiveFloat] = None
    via_currents: Optional[bool] = None


class DcMeshSettings(_Strict):
    accuracy_level: Optional[Annotated[int, Field(ge=0, le=16)]] = None
    budget_mode: Optional[Literal["single", "trial"]] = None
    representative_point: Optional[Literal["fragment-centroid", "cell-blend"]] = None
    max_element_um: Optional[PositiveFloat] = None
    min_element_um: Optional[PositiveFloat] = None
    min_angle_deg: Optional[Annotated[float, Field(gt=0, lt=60)]] = None
    refine_near_terminals: Optional[bool] = None
    refine_near_vias: Optional[bool] = None
    adaptive: Optional[bool] = None
    max_adaptive_passes: Optional[Annotated[int, Field(ge=1)]] = None
    target_error: Optional[PositiveFloat] = None
    # Stop once no load's drop moves more than this share of the largest, two passes running.
    convergence_tolerance: Optional[Annotated[float, Field(gt=0, lt=1)]] = None


class DcCopperCleanupSettings(_Strict):
    drop_floating_islands: Optional[bool] = None
    min_neck_um: Optional[NonNegativeFloat] = None


class DcViaMatch(_Strict):
    sources: Optional[list[Literal["via", "pad"]]] = None
    spans: Optional[list[Literal["through", "blind", "buried"]]] = None
    min_layers: Optional[Annotated[int, Field(ge=2)]] = None
    max_layers: Optional[Annotated[int, Field(ge=2)]] = None
    min_drill_um: Optional[PositiveFloat] = None
    max_drill_um: Optional[PositiveFloat] = None
    nets: Optional[list[str]] = None
    filled: Optional[bool] = None


class DcViaFill(_Strict):
    kind: Literal["none", "non-conductive", "conductive"]
    conductivity_s_per_m: Optional[PositiveFloat] = None


class DcViaClass(_Strict):
    id: Annotated[str, Field(min_length=1)]
    match: Optional[DcViaMatch] = None
    plating_um: Optional[PositiveFloat] = None
    plating_conductivity_s_per_m: Optional[PositiveFloat] = None
    fill: Optional[DcViaFill] = None


class DcViaSettings(_Strict):
    plating_um: Optional[PositiveFloat] = None
    pad_to_barrel: Optional[Literal["annular-ring", "ideal"]] = None
    merge_arrays: Optional[bool] = None
    classes: Optional[list[DcViaClass]] = None


class DcTerminalSettings(_Strict):
    contact: Optional[Literal["ideal-pad", "distributed"]] = None
    source_pin_resistance_ohm: Optional[PositiveFloat] = None
    pad_association: Optional[Literal["touch", "majority"]] = None


class DcTemperatureSettings(_Strict):
    board_c: Optional[float] = None


class DcDropSettings(_Strict):
    lowering: Optional[LoweringSettings] = None
    linear_solver: Optional[LinearSolverSettings] = None
    outputs: Optional[OutputSettings] = None
    mesh: Optional[DcMeshSettings] = None
    copper_cleanup: Optional[DcCopperCleanupSettings] = None
    vias: Optional[DcViaSettings] = None
    terminals: Optional[DcTerminalSettings] = None
    temperature: Optional[DcTemperatureSettings] = None
    engine_options: Optional[dict[str, Any]] = None


class DcDropAnalysis(_Strict):
    id: Slug
    kind: Literal["dc-drop"]
    rails: list[Slug]
    settings: Optional[DcDropSettings] = None


class FrequencyBand(_Strict):
    f_min_hz: PositiveFloat
    f_max_hz: PositiveFloat


class TerminalPort(_Strict):
    id: Slug
    terminal: Slug
    grouping: Literal["tie", "uniform"]


class PinPort(_Strict):
    id: Slug
    positive: Annotated[list[PinRef], Field(min_length=1)]
    reference: Annotated[list[PinRef], Field(min_length=1)]
    grouping: Literal["tie", "uniform"]


Port = Union[TerminalPort, PinPort]


class FlatTarget(_Strict):
    id: Slug
    port: Slug
    kind: Literal["flat"]
    z_ohm: PositiveFloat
    band: Optional[FrequencyBand] = None


class TargetPoint(_Strict):
    f_hz: PositiveFloat
    z_ohm: PositiveFloat


class MaskTarget(_Strict):
    id: Slug
    port: Slug
    kind: Literal["mask"]
    points: Annotated[list[TargetPoint], Field(min_length=2)]


Target = Annotated[Union[FlatTarget, MaskTarget], Field(discriminator="kind")]


class PiAcLoad(_Strict):
    id: Slug
    part: str
    rail: Slug
    target: Optional[Slug] = None


class PiAcSettings(_Strict):
    f_min_hz: Optional[PositiveFloat] = None
    f_max_hz: Optional[PositiveFloat] = None
    points: Optional[Annotated[int, Field(ge=2)]] = None
    derate: Optional[bool] = None
    board_temperature_c: Optional[float] = None
    peak_prominence_db: Optional[NonNegativeFloat] = None
    redundant_db: Optional[NonNegativeFloat] = None


class PiAcAnalysis(_Strict):
    """The impedance check and plane noise of rails, on one extraction per board and port set."""

    id: Slug
    kind: Literal["pi-ac"]
    rails: Annotated[list[Slug], Field(min_length=1)]
    reference: Optional[str] = None
    loads: Annotated[list[PiAcLoad], Field(min_length=1)]
    vrm: Optional[str] = None
    #: The setup terminal the regulator's port stands at, when its own pads are
    #: not on the rail (a switching regulator behind its output inductor).
    vrm_terminal: Optional[Slug] = None
    probes: Optional[list[str]] = None
    settings: Optional[PiAcSettings] = None


Analysis = Annotated[Union[DcDropAnalysis, PiAcAnalysis], Field(discriminator="kind")]


class SimSetup(_Strict):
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
    analyses: Annotated[list[Analysis], Field(min_length=1)]

    model_config = ConfigDict(extra="forbid", populate_by_name=True)

    def document(self) -> dict[str, Any]:
        """The setup as contract JSON (``schema`` key, unset optionals omitted)."""
        return self.model_dump(mode="json", by_alias=True, exclude_none=True)


class SetupIssue(_Strict):
    severity: Literal["error", "warning"]
    code: Annotated[str, Field(pattern=r"^[a-z][a-z0-9-]*$")]
    path: str
    message: Annotated[str, Field(min_length=1)]
    refs: Optional[list[str]] = None


class CatalogEntry(_Strict):
    kind: Slug
    display_name: str
    summary: str
    status: Literal["available", "planned"]


class SetupSource(_Strict):
    commit: Optional[CommitSha] = None
    project_path: Annotated[str, Field(min_length=1)]


class DraftSetupRequest(_Strict):
    kind: Slug
    name: Annotated[str, Field(min_length=1, max_length=200)]
    commit: Optional[CommitSha] = None


class JsonPatchOperation(_Strict):
    op: Literal["add", "remove", "replace", "move", "copy", "test"]
    path: str
    from_: Optional[str] = Field(default=None, alias="from")
    value: Any = None

    model_config = ConfigDict(extra="forbid", populate_by_name=True)


class SubmitSetupRequest(_Strict):
    analysis_id: Slug


class FieldRunRequest(_Strict):
    """Plane voltage at one frequency with 1 A into ``drive`` (a load's or site's part)."""

    f_hz: PositiveFloat
    drive: Annotated[str, Field(min_length=1, max_length=80)]


class WhatIfRequest(_Strict):
    """JSON Patch on the parent run's frozen setup (part models, targets, settings)."""

    operations: Annotated[list[JsonPatchOperation], Field(min_length=1, max_length=500)]
