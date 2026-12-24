"""Power-integrity models of the ``a0`` setup contract (``contracts/contracts/pi_setup.tsp``).

The facts the power tree holds beside rails and currents (part heat and
thermal models, how heat leaves the board) and the analyses that ask
questions of it. An analysis never holds a fact about the board; ``targets``,
``stimuli`` and ``heat_sources`` are explicit overrides.
"""

from __future__ import annotations

from typing import Annotated, Any, Literal, Optional, Union

from pydantic import Field

from app.sim_studio.model_base import (
    AtLeastTwo, ComponentRef, Fraction, LinearSolverSettings, LoweringSettings, NetRef, NonNegativeFloat, NonNegativeInt, PinRef,
    PositiveFloat, PositiveInt, Slug, Strict,
)

Share = Annotated[float, Field(ge=0, le=1)]


class BoardPoint(Strict):
    x_m: float
    y_m: float


class FrequencyBand(Strict):
    f_min_hz: PositiveFloat
    f_max_hz: PositiveFloat


# ------------------------------------------------- ports, targets, stimuli


class TerminalPort(Strict):
    id: Slug
    terminal: Slug
    grouping: Literal["tie", "uniform"]


class PinPort(Strict):
    id: Slug
    positive: Annotated[list[PinRef], Field(min_length=1)]
    reference: Annotated[list[PinRef], Field(min_length=1)]
    grouping: Literal["tie", "uniform"]


Port = Union[TerminalPort, PinPort]


class FlatTarget(Strict):
    id: Slug
    port: Slug
    kind: Literal["flat"]
    z_ohm: PositiveFloat
    band: Optional[FrequencyBand] = None


class TargetPoint(Strict):
    f_hz: PositiveFloat
    z_ohm: PositiveFloat


class MaskTarget(Strict):
    id: Slug
    port: Slug
    kind: Literal["mask"]
    points: Annotated[list[TargetPoint], Field(min_length=2)]


Target = Annotated[Union[FlatTarget, MaskTarget], Field(discriminator="kind")]


class StepStimulus(Strict):
    id: Slug
    port: Slug
    kind: Literal["step"]
    i_initial_a: float
    i_final_a: float
    t_start_s: NonNegativeFloat
    rise_time_s: NonNegativeFloat


class PwlPoint(Strict):
    t_s: NonNegativeFloat
    i_a: float


class PwlStimulus(Strict):
    id: Slug
    port: Slug
    kind: Literal["pwl"]
    points: Annotated[list[PwlPoint], Field(min_length=2)]


class BoundsStimulus(Strict):
    id: Slug
    port: Slug
    kind: Literal["bounds"]
    i_min_a: float
    i_max_a: float
    slew_a_per_s: Optional[PositiveFloat] = None


Stimulus = Annotated[Union[StepStimulus, PwlStimulus, BoundsStimulus], Field(discriminator="kind")]


# ------------------------------------------------- how heat leaves the board

BoardAxis = Literal["+x", "-x", "+y", "-y"]


class NoConvection(Strict):
    kind: Literal["none"]


class FixedConvection(Strict):
    kind: Literal["fixed"]
    h_w_per_m2k: NonNegativeFloat


class NaturalConvection(Strict):
    kind: Literal["natural"]
    orientation: Literal["horizontal", "vertical"]
    #: Required for vertical boards.
    up: Optional[BoardAxis] = None


class ForcedConvection(Strict):
    kind: Literal["forced"]
    air_speed_m_per_s: PositiveFloat
    direction: BoardAxis


Convection = Annotated[
    Union[NoConvection, FixedConvection, NaturalConvection, ForcedConvection], Field(discriminator="kind")
]


class FaceBoundary(Strict):
    convection: Convection
    emissivity: Optional[Share] = None


class HoleContact(Strict):
    """A screw or standoff through a part's hole, touching the board in a ring round it."""

    component: ComponentRef
    contact_diameter_m: PositiveFloat
    #: Absent means both faces.
    face: Optional[Literal["top", "bottom"]] = None


class ThermalRegion(Strict):
    pads: Optional[list[PinRef]] = None
    components: Optional[list[ComponentRef]] = None
    holes: Optional[Annotated[list[HoleContact], Field(min_length=1)]] = None
    polygon: Optional[Annotated[list[BoardPoint], Field(min_length=3)]] = None
    #: The face it is held on. Absent: the bottom for a polygon, else wherever the pads show.
    face: Optional[Literal["top", "bottom"]] = None


class ThermalMount(Strict):
    id: Slug
    region: ThermalRegion
    temperature_c: float
    resistance_k_per_w: NonNegativeFloat
    #: Of the contact by area, in series: a gap pad's thickness over its conductivity.
    contact_k_m2_per_w: Optional[NonNegativeFloat] = None


class ComponentSink(Strict):
    component: ComponentRef
    resistance_k_per_w: PositiveFloat
    sink_c: float


class ThermalEnvironment(Strict):
    medium: Literal["air", "vacuum"]
    ambient_c: float
    surroundings_c: Optional[float] = None
    top: FaceBoundary
    bottom: FaceBoundary
    edges: Optional[FaceBoundary] = None
    mounts: Optional[list[ThermalMount]] = None
    attachments: Optional[list[ComponentSink]] = None


# ------------------------------------------------------------ part facts


class TwoResistorModel(Strict):
    kind: Literal["two-resistor"]
    theta_jc_k_per_w: PositiveFloat
    theta_jb_k_per_w: PositiveFloat
    theta_sa_k_per_w: Optional[PositiveFloat] = None


class PadGroupResistance(Strict):
    pads: Annotated[list[PinRef], Field(min_length=1)]
    theta_k_per_w: PositiveFloat


class PadResolvedModel(Strict):
    kind: Literal["pad-resolved"]
    groups: Annotated[list[PadGroupResistance], Field(min_length=1)]
    theta_jc_k_per_w: Optional[PositiveFloat] = None


CompactThermalModel = Annotated[Union[TwoResistorModel, PadResolvedModel], Field(discriminator="kind")]


class PartBody(Strict):
    """The box round a part's body as it sits on the board."""

    x_mm: PositiveFloat
    y_mm: PositiveFloat
    height_mm: PositiveFloat


class PartFacts(Strict):
    """Facts about one part that are not its electrical model; nothing here has a built-in value."""

    dissipation_w: Optional[NonNegativeFloat] = None
    thermal: Optional[CompactThermalModel] = None
    body: Optional[PartBody] = None
    emissivity: Optional[Share] = None
    heat_capacity_j_per_k: Optional[PositiveFloat] = None
    max_junction_c: Optional[float] = None
    max_case_c: Optional[float] = None
    max_voltage_v: Optional[PositiveFloat] = None
    max_current_a: Optional[PositiveFloat] = None
    max_ripple_current_a: Optional[PositiveFloat] = None


# ----------------------------------------------------------------- pi-ac


class PiAcLoad(Strict):
    id: Slug
    part: str
    rail: Slug
    target: Optional[Slug] = None


class PiAcSettings(Strict):
    f_min_hz: Optional[PositiveFloat] = None
    f_max_hz: Optional[PositiveFloat] = None
    points: Optional[AtLeastTwo] = None
    derate: Optional[bool] = None
    board_temperature_c: Optional[float] = None
    peak_prominence_db: Optional[NonNegativeFloat] = None
    redundant_db: Optional[NonNegativeFloat] = None


class PiAcAnalysis(Strict):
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


# ------------------------------------------------------------ decoupling


class DecouplingOptimiser(Strict):
    objective: Optional[Literal["min-cost", "min-violation"]] = None
    existing: Optional[Literal["fixed", "swappable", "removable"]] = None
    parts: Optional[Annotated[list[Slug], Field(min_length=1)]] = None
    max_count: Optional[NonNegativeInt] = None
    max_bom_lines: Optional[PositiveInt] = None
    priority: Optional[Annotated[list[Literal["count", "bom-lines", "area", "cost"]], Field(min_length=1)]] = None
    #: The part limit of min-violation; required for it.
    count: Optional[NonNegativeInt] = None


class SiteChange(Strict):
    site: Annotated[str, Field(min_length=1)]
    part: Optional[Slug] = None
    like: Optional[str] = None


class DecouplingSettings(Strict):
    guard_db: Optional[NonNegativeFloat] = None
    idle_db: Optional[NonNegativeFloat] = None
    suggestions: Optional[NonNegativeInt] = None
    use_unpopulated: Optional[bool] = None
    changes: Optional[list[SiteChange]] = None
    optimiser: Optional[DecouplingOptimiser] = None


class DecouplingAnalysis(Strict):
    id: Slug
    kind: Literal["decoupling"]
    #: The pi-ac analysis it works on.
    impedance: Slug
    settings: Optional[DecouplingSettings] = None


# --------------------------------------------------------- pdn-transient


class PdnTransientSettings(Strict):
    fit_tolerance: Optional[PositiveFloat] = None
    max_order: Optional[PositiveInt] = None
    max_points: Optional[AtLeastTwo] = None
    t_stop_s: Optional[PositiveFloat] = None
    worst_case: Optional[bool] = None


class PdnTransientAnalysis(Strict):
    id: Slug
    kind: Literal["pdn-transient"]
    #: The pi-ac analysis it works on.
    impedance: Slug
    stimuli: Optional[Annotated[list[Slug], Field(min_length=1)]] = None
    settings: Optional[PdnTransientSettings] = None


# --------------------------------------------------------------- thermal


class HeatSource(Strict):
    component: ComponentRef
    power_w: NonNegativeFloat
    compact_model: Optional[CompactThermalModel] = None


class ThermalMeshSettings(Strict):
    min_cells_across_footprint: Optional[PositiveInt] = None
    source_power_fraction: Optional[Fraction] = None
    gradient_tolerance_k: Optional[PositiveFloat] = None
    coverage_low: Optional[Share] = None
    coverage_high: Optional[Share] = None
    coverage_contrast: Optional[Share] = None


class ThermalNonlinearSettings(Strict):
    tolerance_k: Optional[PositiveFloat] = None
    relaxation: Optional[Fraction] = None
    initial_rise_k: Optional[NonNegativeFloat] = None
    max_iterations: Optional[PositiveInt] = None


class ThermalOverTimeSettings(Strict):
    tolerance_k: Optional[PositiveFloat] = None


class CouplingSettings(Strict):
    mode: Optional[Literal["two-way", "one-way"]] = None
    relaxation: Optional[Fraction] = None
    voltage_tolerance: Optional[PositiveFloat] = None
    max_iterations: Optional[PositiveInt] = None


class ThermalSettings(Strict):
    linear_solver: Optional[LinearSolverSettings] = None
    mesh: Optional[ThermalMeshSettings] = None
    nonlinear: Optional[ThermalNonlinearSettings] = None
    coupling: Optional[CouplingSettings] = None
    over_time: Optional[ThermalOverTimeSettings] = None
    engine_options: Optional[dict[str, Any]] = None


class PhaseLoad(Strict):
    load: Slug
    current_a: NonNegativeFloat


class PhasePower(Strict):
    component: ComponentRef
    power_w: NonNegativeFloat


class PhaseHold(Strict):
    """What a mount or a part's heatsink is held at; exactly one of the two is given."""

    mount: Optional[Slug] = None
    component: Optional[ComponentRef] = None
    temperature_c: float


class ThermalPhase(Strict):
    """A stretch of time with the same loads and surroundings; what it leaves out is as the setup has it."""

    id: Slug
    duration_s: PositiveFloat
    loads: Optional[Annotated[list[PhaseLoad], Field(min_length=1)]] = None
    part_power: Optional[Annotated[list[PhasePower], Field(min_length=1)]] = None
    ambient_c: Optional[float] = None
    surroundings_c: Optional[float] = None
    held: Optional[Annotated[list[PhaseHold], Field(min_length=1)]] = None


class ThermalOverTime(Strict):
    start: Optional[Literal["ambient", "steady", "average"]] = None
    phases: Annotated[list[ThermalPhase], Field(min_length=1)]
    repeat: Optional[PositiveInt] = None


class ThermalAnalysis(Strict):
    id: Slug
    kind: Literal["thermal"]
    #: The dc-drop analysis whose copper loss heats the board.
    dc: Optional[Slug] = None
    heat_sources: Optional[list[HeatSource]] = None
    over_time: Optional[ThermalOverTime] = None
    settings: Optional[ThermalSettings] = None


# ------------------------------------------------------- loop-inductance


class LoopRegion(Strict):
    nets: Optional[list[NetRef]] = None
    margin_m: Optional[NonNegativeFloat] = None


class FrequencyList(Strict):
    kind: Literal["list"]
    values_hz: Annotated[list[float], Field(min_length=1)]


class FrequencyLogSweep(Strict):
    kind: Literal["log"]
    f_min_hz: PositiveFloat
    f_max_hz: PositiveFloat
    points_per_decade: PositiveInt


class LoopInductanceSettings(Strict):
    dense_max_branches: Optional[PositiveInt] = None


class LoopInductanceAnalysis(Strict):
    id: Slug
    kind: Literal["loop-inductance"]
    converters: Annotated[list[Slug], Field(min_length=1)]
    region: Optional[LoopRegion] = None
    frequencies: Optional[Annotated[Union[FrequencyList, FrequencyLogSweep], Field(discriminator="kind")]] = None
    switching_frequency_hz: Optional[PositiveFloat] = None
    settings: Optional[LoopInductanceSettings] = None
