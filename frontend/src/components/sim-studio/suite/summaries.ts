import type { PiLoadSummary, SeriesField } from "../pi/pi-result";
import type { ThermalStart } from "../types";

/**
 * The result summaries of the power-integrity suite (prism-sim-studio
 * `contracts/pi_result.tsp` and `result.tsp`; the TypeSpec there is the
 * authority). Impedance keeps its own types in `pi/pi-result.ts`.
 */

export type Verdict = "pass" | "fail" | "unjudged";
export type Severity = "fail" | "warn" | "info";

/** A place on the board, metres in the board frame. */
export interface FieldPoint {
    x_m: number;
    y_m: number;
    slice_key?: string;
    value?: number;
    refs?: string[];
}

/** A change and what it is predicted to do; `estimate` when only to first order. */
export interface Fix {
    kind: string;
    objects: string[];
    text: string;
    value?: number;
    estimate: boolean;
}

/** One answer to a check: what, where, how far from its limit, and what would help. */
export interface Finding {
    check: string;
    kind: string;
    severity: Severity;
    text: string;
    rail?: string;
    load?: string;
    /** The loop a loop finding is about; its converter's id when no loop was found. */
    loop?: string;
    value?: number;
    limit?: number;
    unit?: string;
    margin_pct?: number;
    at_hz?: number;
    at_s?: number;
    at?: FieldPoint;
    objects: string[];
    fixes: Fix[];
    assumptions?: string[];
}

// --- DC drop -------------------------------------------------------------------------

export interface LoadCheck {
    load: string;
    rail: string;
    voltage_v: number;
    drop_v: number;
    supply_drop_v?: number;
    return_drop_v?: number;
    limit_drop_v?: number;
    min_v?: number;
    margin_v?: number;
    verdict: Verdict;
    worst_pin?: string;
}

export interface BudgetItem {
    kind: "copper" | "via" | "series";
    path: "supply" | "return";
    name: string;
    drop_v?: number;
    share: number;
    at?: FieldPoint;
}

export interface DropBudget {
    rail: string;
    load?: string;
    items: BudgetItem[];
}

export interface HotSpot {
    net: string;
    slice_key: string;
    peak_a_per_mm2: number;
    mean_a_per_mm2?: number;
    area_mm2?: number;
    width_mm?: number;
    current_a?: number;
    at: FieldPoint;
    limit_a_per_mm2?: number;
    verdict: Verdict;
}

export interface ViaCheck {
    operation_index: number;
    net: string;
    at: FieldPoint;
    current_a: number;
    limit_a?: number;
    /** Its current over the mean of the vias it shares the current with. */
    crowding?: number;
    verdict: Verdict;
}

export interface DcChecks {
    loads: LoadCheck[];
    budgets: DropBudget[];
    hot_spots: HotSpot[];
    vias: ViaCheck[];
    findings: Finding[];
}

// --- decoupling ------------------------------------------------------------------------

export interface FrequencyBand { f_min_hz: number; f_max_hz: number }

export interface DecouplingScore {
    worst_margin_db?: number;
    worst_load?: string;
    worst_f_hz?: number;
    violation_db_decades: number;
    met: boolean;
    count: number;
    bom_lines: number;
    cost?: number;
    area_mm2?: number;
}

/** What to put on a site: a library part, a copy of a fitted part, or nothing. */
export interface SiteChange { site: string; part?: string; like?: string }

export interface DecouplingStep { changes: SiteChange[]; score: DecouplingScore }

export interface CapacitorSummary {
    component: string;
    site?: string;
    effectiveness_db: number;
    violation_area_db_decade: number;
    idle: boolean;
    mounted_inductance_h?: number;
    loop_inductance?: { port: string; inductance_h: number }[];
    band_of_action?: FrequencyBand;
    derated_capacitance_f?: number;
    flags?: string[];
}

export interface DecouplingSummary {
    kind: "decoupling";
    band: FrequencyBand;
    extraction: { key: string; cached: boolean; ports: number; seconds?: number };
    loads: PiLoadSummary[];
    score: DecouplingScore;
    capacitors: CapacitorSummary[];
    suggestions: DecouplingStep[];
    optimisation?: {
        objective: "min-cost" | "min-violation";
        met: boolean;
        steps: DecouplingStep[];
        changes: SiteChange[];
        score: DecouplingScore;
        front: DecouplingStep[];
    };
    findings: Finding[];
}

export interface DecouplingOptimiser {
    objective?: "min-cost" | "min-violation";
    existing?: "fixed" | "swappable" | "removable";
    parts?: string[];
    max_count?: number;
    max_bom_lines?: number;
    priority?: ("count" | "bom-lines" | "area" | "cost")[];
    count?: number;
}

export interface DecouplingSettings {
    guard_db?: number;
    idle_db?: number;
    suggestions?: number;
    use_unpopulated?: boolean;
    changes?: SiteChange[];
    optimiser?: DecouplingOptimiser;
}

// --- droop -----------------------------------------------------------------------------

export interface DroopExtreme {
    min_v: number;
    max_v: number;
    droop_v: number;
    overshoot_v: number;
    t_min_s?: number;
    t_max_s?: number;
    margin_v?: number;
    /** How long a converter's inductor current ran as fast as the voltages let it and still fell behind its loop. */
    converter_limited_s?: number;
}

/** A step-down converter that holds a rail in this answer, as an averaged model. */
export interface DroopConverter {
    converter: string;
    component: string;
    rail: string;
    bandwidth_hz: number;
    /** A tenth of the switching frequency, for want of a given one. */
    bandwidth_assumed: boolean;
    crossover_hz?: number;
    phase_margin_deg?: number;
}

export interface DroopLoad {
    id: string;
    part: string;
    rail: string;
    start_v: number;
    step?: DroopExtreme;
    /** Every load falls back together after its step has settled. */
    release?: DroopExtreme;
    worst_case?: DroopExtreme;
    verdict: Verdict;
    contributions: { frequency_hz: number; q: number; share: number }[];
}

export interface CapacitorRipple {
    component: string;
    rms_current_a: number;
    dissipation_w?: number;
    limit_a?: number;
    verdict: Verdict;
}

export interface DroopSummary {
    kind: "pdn-transient";
    extraction: { key: string; cached: boolean; ports: number; seconds?: number };
    loads: DroopLoad[];
    converters: DroopConverter[];
    capacitors: CapacitorRipple[];
    fit: { order: number; f_max_hz: number; rms_relative_error: number; passive: boolean; low_frequency: string };
    findings: Finding[];
}

// --- thermal ---------------------------------------------------------------------------

export interface PartTemperature {
    component: string;
    model: "uniform" | "two-resistor" | "pad-resolved";
    case_c?: number;
    junction_c?: number;
    board_c?: number;
    power_w?: number;
    margin_k?: number;
    verdict?: Verdict;
}

/** What is behind one part's rise above ambient. */
export interface PartHeating {
    component: string;
    rise_k: number;
    /** Every part of the result, itself too. */
    by: { component: string; k_per_w: number; rise_k: number }[];
    copper_loss_k: number;
    /** Mounts, heatsinks and surroundings that are not at ambient. */
    held_k: number;
}

/** Heat that leaves through a mount or a heatsink. */
export interface SinkHeat {
    mount?: string;
    component?: string;
    temperature_c: number;
    /** Negative where it heats the board. */
    heat_w: number;
    contact_max_c: number;
}

export interface PartPeak {
    component: string;
    case_c?: number;
    junction_c?: number;
    board_c: number;
    at_s: number;
    margin_k?: number;
    verdict?: Verdict;
    over_limit_from_s?: number;
}

export interface ThermalOverTimeSummary {
    start: ThermalStart;
    duration_s: number;
    board: { max_temperature_c: number; at_s: number; margin_k?: number; verdict?: Verdict; over_limit_from_s?: number };
    components: PartPeak[];
    /** The last time each phase was run. */
    phases: { phase: string; start_s: number; end_s: number; heat_w: number; board_c: number }[];
    cycle_drift_k?: number;
}

export interface ThermalSummary {
    kind: "thermal";
    ambient_c: number;
    /** Of the board itself. */
    max_temperature_c: number;
    margin_k?: number;
    verdict?: Verdict;
    energy_balance: { sources_w: number; losses_w: number; convection_w: number; radiation_w: number; conduction_w: number; relative_error: number };
    components: PartTemperature[];
    heating: PartHeating[];
    nets?: { net: string; max_temperature_c: number }[];
    faces: { face: "top" | "bottom" | "edges"; convection_w_per_m2k: number; radiation_w_per_m2k: number }[];
    sinks?: SinkHeat[];
    coupling?: { iterations: number; converged: boolean };
    over_time?: ThermalOverTimeSummary;
    findings?: Finding[];
}

// --- converter hot loops ----------------------------------------------------------------

export interface LoopImpedance { f_hz: number; resistance_ohm: number; inductance_h: number }

/** A capacitor's part of the loop current; near a resonance it can be over 100 %. */
export interface LoopShare { f_hz: number; percent: number; phase_deg: number }

export interface LoopCapacitor {
    component: string;
    distance_m: number;
    /** Of the loop closed by this capacitor alone. */
    inductance_h: number;
    resistance_ohm: number;
    /** The loop's inductance without it. */
    if_removed_h?: number;
    modelled: boolean;
    shares: LoopShare[];
}

export interface ConverterLoop {
    /** The converter's id; `-2`, `-3` for its further phases. */
    loop: string;
    converter: string;
    topology: "buck" | "boost";
    hot_net: string;
    switch_net: string;
    return_net: string;
    parts: { component: string; role: "high-side" | "low-side" | "switch-pair" | "inductor"; share_pct?: number }[];
    capacitors: LoopCapacitor[];
    /** Whether the shares count the capacitors' own impedance, not the copper's alone. */
    shares_with_parts: boolean;
    /** Of the copper, the parts standing as shorts. */
    impedance: LoopImpedance[];
    /** The power tree's limit; without one the loop is not judged. */
    limit_h?: number;
    verdict?: Verdict;
    switch_node_area_m2?: number;
    left_out_capacitors?: string[];
    field_paths?: string[];
    field_f_hz?: number;
}

export interface LoopInductanceSummary {
    kind: "loop-inductance";
    loops: { loop: string; dc_resistance_ohm: number; low_frequency_inductance_h: number; high_frequency_inductance_h: number }[];
    converters?: ConverterLoop[];
    findings?: Finding[];
}

/** What an engine assumed or left out, without stopping. */
export interface ResultWarning { code: string; message: string; refs?: string[] }

/** A result document of the suite, by its summary. */
export interface SuiteResult<S> {
    status: string;
    summary: S;
    warnings?: ResultWarning[];
    fields?: (SeriesField | PointsField)[];
    artifacts?: { kind: string; path: string; quantity?: string }[];
}

/** Values at places on the board: thermal's hot spots, a loop's path and suggested vias. */
export interface PointsField {
    discretization: "points";
    id: string;
    quantity: { name: string; unit: string };
    points: FieldPoint[];
}
