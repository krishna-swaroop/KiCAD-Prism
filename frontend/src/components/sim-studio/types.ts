// Mirrors prism-sim-studio's a0 contracts (contracts/contracts/setup.tsp and
// studio.tsp). The TypeSpec there is the authority.

export type CatalogStatus = "available" | "planned";

export interface CatalogEntry {
    kind: string;
    display_name: string;
    summary: string;
    status: CatalogStatus;
}

export interface SimCatalog {
    schema: "prism.sim.catalog";
    version: "a0";
    entries: CatalogEntry[];
}

export interface Rail {
    id: string;
    net: string;
    voltage_v: number;
    tolerance_pct?: number;
    limits?: RailLimits;
    inferred?: boolean;
}

/** What a rail's loads accept beyond its tolerance; percentages are of its nominal voltage. */
export interface RailLimits {
    dc_drop_pct?: number;
    ripple_pct?: number;
    min_v?: number;
    max_v?: number;
}

/** The largest fast change of a load's current. */
export interface LoadStep {
    amplitude_a: number;
    rise_time_s: number;
    /** Current before the step; absent means the load's current less the step. */
    from_a?: number;
}

export interface Terminal {
    id: string;
    positive: string[];
    reference: string[];
}

export interface Source {
    id: string;
    rail: string;
    terminal: string;
    /** Where it regulates its voltage. Absent: at its output. */
    sense_terminal?: string;
    component?: string;
}

export interface Load {
    id: string;
    rail: string;
    terminal: string;
    current_a: number;
    distribution: "uniform";
    component?: string;
    step?: LoadStep;
}

/** At one input voltage, by rising output current. */
export interface EfficiencyCurve {
    input_v: number;
    points: { output_a: number; efficiency: number }[];
}

/** One fraction for every load, or curves by rising input voltage. */
export type Efficiency = number | EfficiencyCurve[];

export interface Converter {
    id: string;
    component: string;
    input_rail: string;
    input_terminal: string;
    output_source: string;
    /** Absent means switching. */
    kind?: "switching" | "linear";
    /** Switching converters only. */
    efficiency?: Efficiency;
    /** Linear converters: the regulator's own input current. */
    quiescent_current_a?: number;
    /** The highest output current it is rated for. Absent: its current is not judged. */
    max_output_current_a?: number;
    /** Switching converters: the frequency the hot loop is judged at. */
    switching_hz?: number;
    /** Switching converters: the most inductance the hot loop's copper may have. Absent: the loop is not judged. */
    max_loop_inductance_h?: number;
    /** Switching step-down converters: the output inductor, phases in parallel. With `switching_hz` it makes the converter an averaged model on its rail. */
    output_inductance_h?: number;
    /** Where its control loop crosses over. Absent: a tenth of `switching_hz`. */
    control_bandwidth_hz?: number;
    /** How its input current changes when the output load steps. */
    input_step?: LoadStep;
}

export type ThermalModel =
    | { kind: "two-resistor"; theta_jc_k_per_w: number; theta_jb_k_per_w: number; theta_sa_k_per_w?: number }
    | { kind: "pad-resolved"; groups: { pads: string[]; theta_k_per_w: number }[]; theta_jc_k_per_w?: number };

/** The case as it sits on the board. */
export interface PartBody {
    x_mm: number;
    y_mm: number;
    height_mm: number;
}

/** Facts about one part that are not its electrical model. */
export interface PartFacts {
    dissipation_w?: number;
    thermal?: ThermalModel;
    body?: PartBody;
    /** Of the case. */
    emissivity?: number;
    heat_capacity_j_per_k?: number;
    max_junction_c?: number;
    max_case_c?: number;
    max_voltage_v?: number;
    max_current_a?: number;
    max_ripple_current_a?: number;
}

/** A part's electrical model in the setup. */
export interface ComponentAssignment {
    source: "component-db" | "override" | "assumed" | "ignored";
    model?: {
        kind: string;
        ac?: Record<string, unknown>;
        derating?: { dc_bias?: { v: number; c_ratio: number }[]; temperature?: { t_c: number; c_ratio: number }[] };
        [key: string]: unknown;
    };
}

/** A capacitor the decoupling optimiser may use. */
export interface LibraryPart {
    id: string;
    part: string;
    model: NonNullable<ComponentAssignment["model"]>;
    footprints?: string[];
    cost?: number;
    area_mm2?: number;
    max_voltage_v?: number;
}

export interface BoardLimits {
    current_density_a_per_mm2?: number;
    via_current_a?: number;
    board_c?: number;
}

export type BoardAxis = "+x" | "-x" | "+y" | "-y";

export type Convection =
    | { kind: "none" }
    | { kind: "fixed"; h_w_per_m2k: number }
    | { kind: "natural"; orientation: "horizontal" | "vertical"; up?: BoardAxis }
    | { kind: "forced"; air_speed_m_per_s: number; direction: BoardAxis };

export interface FaceBoundary {
    convection: Convection;
    emissivity?: number;
}

/** A screw, standoff or rivet through a part's hole. */
export interface HoleContact {
    component: string;
    /** The screw's head, washer or standoff. */
    contact_diameter_m: number;
    /** Absent: both faces. */
    face?: BoardFace;
}

export type BoardFace = "top" | "bottom";

export interface ThermalMount {
    id: string;
    region: { pads?: string[]; components?: string[]; holes?: HoleContact[]; polygon?: { x_m: number; y_m: number }[]; face?: BoardFace };
    temperature_c: number;
    resistance_k_per_w: number;
    /** Of the contact by area: a gap pad's thickness over its conductivity. */
    contact_k_m2_per_w?: number;
}

export interface ComponentSink {
    component: string;
    resistance_k_per_w: number;
    sink_c: number;
}

export interface ThermalEnvironment {
    medium: "air" | "vacuum";
    ambient_c: number;
    surroundings_c?: number;
    top: FaceBoundary;
    bottom: FaceBoundary;
    edges?: FaceBoundary;
    mounts?: ThermalMount[];
    attachments?: ComponentSink[];
}

export type FactSource = "user" | "datasheet" | "measurement" | "vendor-tool" | "project" | "assumed";

export interface Provenance {
    source: FactSource;
    note?: string;
}

export interface Probe {
    id: string;
    terminal: string;
}

export interface DcDropAnalysis {
    id: string;
    kind: "dc-drop";
    rails: string[];
    settings?: Record<string, unknown>;
}

/** A load the impedance check judges: a part's pads on the rail and the reference. */
export interface PiAcLoad {
    id: string;
    part: string;
    rail: string;
    target?: string;
}

/** The impedance check of rails (one per rail, from the power tree). */
export interface PiAcAnalysis {
    id: string;
    kind: "pi-ac";
    rails: string[];
    reference?: string;
    loads: PiAcLoad[];
    vrm?: string;
    /** The setup terminal the regulator's port stands at, when its own pads are not on the rail. */
    vrm_terminal?: string;
    probes?: string[];
    settings?: Record<string, unknown>;
}

/** Analyses derived from the tree beside the impedance checks; each names the analysis it works on. */
export interface DecouplingAnalysis {
    id: string;
    kind: "decoupling";
    impedance: string;
    settings?: Record<string, unknown>;
}

export interface PdnTransientAnalysis {
    id: string;
    kind: "pdn-transient";
    impedance: string;
    stimuli?: string[];
    settings?: Record<string, unknown>;
}

/** A stretch of time; what it leaves out is as the setup has it. */
export interface ThermalPhase {
    id: string;
    duration_s: number;
    loads?: { load: string; current_a: number }[];
    part_power?: { component: string; power_w: number }[];
    ambient_c?: number;
    surroundings_c?: number;
    held?: { mount?: string; component?: string; temperature_c: number }[];
}

/** `average`: a cycle that has been running for long. */
export type ThermalStart = "ambient" | "steady" | "average";

export interface ThermalOverTime {
    /** Absent: ambient. */
    start?: ThermalStart;
    phases: ThermalPhase[];
    /** Times the phases are run; absent: once. */
    repeat?: number;
}

export interface ThermalAnalysis {
    id: string;
    kind: "thermal";
    dc?: string;
    heat_sources?: unknown[];
    over_time?: ThermalOverTime;
    settings?: Record<string, unknown>;
}

export interface LoopInductanceAnalysis {
    id: string;
    kind: "loop-inductance";
    converters?: string[];
    settings?: Record<string, unknown>;
    [key: string]: unknown;
}

export type Analysis =
    | DcDropAnalysis | PiAcAnalysis | DecouplingAnalysis | PdnTransientAnalysis | ThermalAnalysis | LoopInductanceAnalysis;

export type ImpedanceTarget =
    | { id: string; port: string; kind: "flat"; z_ohm: number; band?: { f_min_hz: number; f_max_hz: number } }
    | { id: string; port: string; kind: "mask"; points: { f_hz: number; z_ohm: number }[] };

export interface SimSetup {
    schema: "prism.sim.setup";
    version: "a0";
    name: string;
    bundle: { board_id: string; sha256?: string };
    materials: { library?: Record<string, string>; slices: Record<string, unknown> };
    components: Record<string, ComponentAssignment>;
    rails: Rail[];
    terminals: Terminal[];
    sources: Source[];
    loads: Load[];
    converters: Converter[];
    probes: Probe[];
    ports?: unknown[];
    targets?: ImpedanceTarget[];
    stimuli?: unknown[];
    thermal_environment?: ThermalEnvironment;
    /** By component reference, `main:U5`. */
    part_facts?: Record<string, PartFacts>;
    library?: LibraryPart[];
    limits?: BoardLimits;
    /** Where values came from, by fact key: `loads/u7/step`, `part_facts/main:U5/dissipation_w`. */
    provenance?: Record<string, Provenance>;
    analyses: Analysis[];
}

export interface SetupSource {
    commit?: string;
    project_path: string;
}

export interface SetupRecord {
    schema: "prism.sim.setup-record";
    version: "a0";
    setup_id: string;
    project_id: string;
    etag: string;
    revision: number;
    kind: string;
    source: SetupSource;
    created_by: string;
    created_at: string;
    updated_at: string;
    setup: SimSetup;
}

export interface SetupRecordSummary {
    setup_id: string;
    etag: string;
    revision: number;
    kind: string;
    name: string;
    source: SetupSource;
    updated_at: string;
}

export interface SetupIssue {
    severity: "error" | "warning";
    code: string;
    path: string;
    message: string;
    refs?: string[];
}

export interface SetupReport {
    schema: "prism.sim.setup-report";
    version: "a0";
    stage: "validate" | "preflight";
    setup_sha256: string;
    ok: boolean;
    issues: SetupIssue[];
}

export type RunStatus = "queued" | "running" | "succeeded" | "failed" | "cancelled";

export interface SimRun {
    schema: "prism.sim.run";
    version: "a0";
    run_id: string;
    job_id: string;
    setup_id: string;
    setup_revision: number;
    setup_sha256: string;
    analysis_id: string;
    commit?: string;
    status: RunStatus;
    /** Why a failed or cancelled run stopped. */
    message?: string;
    created_at: string;
    /** A child run (a field view or a what-if) names its parent and what it varies. */
    parent_run_id?: string;
    variant?: RunVariant | null;
}

export type RunVariant = { field: { f_hz: number; drive: string } } | { what_if: JsonPatchOperation[] };

export type JsonPatchOperation =
    | { op: "add" | "replace" | "test"; path: string; value: unknown }
    | { op: "remove"; path: string }
    | { op: "move" | "copy"; from: string; path: string };

// --- readiness (GET .../readiness) ------------------------------------------------

export type QuestionId = "dc-drop" | "impedance" | "decoupling" | "droop" | "thermal" | "converter-layout" | "sign-off";
/** `answer`: nothing without it. `verdict`: it runs, but nothing is judged. `accuracy`: a less exact answer. */
export type FactNeed = "answer" | "verdict" | "accuracy";
export type ReadinessStatus = "ready" | "partial" | "blocked" | "off";

export interface FactField {
    name: string;
    meaning: string;
    unit?: string | null;
    choices?: string[] | null;
}

export interface MissingFact {
    /** The fact's provenance key. */
    key: string;
    path: string;
    /** The canvas element it belongs to (`rail:3v3`), or `board`. */
    node: string;
    title: string;
    message: string;
    why: string;
    /** The `null` values of `patch` to fill in; empty when the patch is complete. */
    fields: FactField[];
    patch: { op: "add"; path: string; value: unknown }[];
    refs: string[];
    needed_for: { question: QuestionId; need: FactNeed }[];
    /** What such a part usually has, for someone to take as `assumed`. */
    typical?: Record<string, number> | null;
}

export interface ReadinessQuestion {
    question: QuestionId;
    title: string;
    status: ReadinessStatus;
    subjects: { kind: "rail" | "part" | "board"; id: string; status: ReadinessStatus; missing: string[]; reason?: string | null }[];
    problems: SetupIssue[];
}

export interface WarningFix {
    label: string;
    fact_key: string;
    value: unknown;
    source?: "user" | "project" | "assumed";
}

export interface WarningLink {
    label: string;
    node: string;
    fact_key: string;
}

export interface SetupWarning {
    /** Stable identifier. */
    key: string;
    code: string;
    /** `error` for hard engine refusals (disconnected copper), `warning` otherwise. */
    severity?: "warning" | "error";
    /** Primary canvas element (`rail:3v3`, `load:u7`, `converter:u3`, `source:j1`) or `board`. */
    node: string;
    /** Every canvas element this warning applies to. */
    nodes?: string[];
    /** Fact key where the value is edited. */
    fact_key: string;
    message: string;
    fix?: WarningFix | null;
    /** Optional secondary jump (e.g. to a part's voltage rating). */
    secondary?: WarningLink | null;
    /** Whether confirming this warning with a note silences it (false for hard engine errors). */
    confirmable?: boolean;
    /** Exact provenance key tying confirmation to current values (`confirmed/<key>@<digest>`). */
    confirm_key?: string | null;
    /** Questions whose readiness state this warning affects. */
    questions?: QuestionId[];
}

export interface ConfirmedWarning {
    key: string;
    code: string;
    node: string;
    nodes?: string[];
    fact_key: string;
    message: string;
    confirm_key: string;
    note: string;
    source: FactSource;
    questions?: QuestionId[];
}

export interface SetupReadiness {
    setup_id: string;
    revision: number;
    etag: string;
    questions: ReadinessQuestion[];
    missing: MissingFact[];
    /** What the parts named in `missing` are, by the first of each group. */
    parts: Record<string, { value?: string | null; part_number?: string | null; package?: string | null; count: number }>;
    /** Creates the parents the patches write into; apply it first. */
    prepare: { op: "add"; path: string; value: unknown }[];
    /** Fact keys of values marked `assumed`. */
    unconfirmed: string[];
    /** Supplies whose loads already draw more than their rating. */
    overloads?: { node: string; current_a: number; rating_a: number; message: string }[];
    /** Pre-run setup warnings that can be fixed or confirmed once with a note. */
    warnings?: SetupWarning[];
    /** Confirmable warnings confirmed for their current values, with the recorded reason. */
    confirmed_warnings?: ConfirmedWarning[];
}
