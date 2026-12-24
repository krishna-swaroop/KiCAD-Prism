import type { ResultWarning } from "../suite/summaries";
import type { ImpedanceTarget, PiAcAnalysis, SimRun, SimSetup } from "../types";

/** The pi-ac summary the engine writes (prism-sim-studio `PiAcSummary`). */
export interface PiLoadSummary {
    id: string;
    part: string;
    rail: string;
    target?: string;
    worst_margin_db?: number;
    worst_f_hz?: number;
    verdict?: "pass" | "fail" | "unjudged";
    /** The target the power tree gave it, when that is what it was judged against. */
    tree_target?: { z_ohm: number; f_max_hz: number };
}

export interface PiPartSummary {
    part: string;
    site: string;
    model_id?: string;
    derates?: boolean;
    if_removed?: { load: string; worst_margin_db: number }[];
}

export interface PiMode {
    f_hz: number;
    q?: number;
    /** The observed port where the mode is strongest, and |Z| there. */
    port: string;
    z_ohm: number;
    /** Observed ports within 3 dB of the strongest. */
    antinodes: string[];
}

/** Peak transfer impedance between two observed ports. */
export interface PiCoupling {
    a: string;
    b: string;
    f_hz: number;
    z_ohm: number;
}

export interface PiFinding {
    check: string;
    kind: string;
    severity: "fail" | "warn" | "info";
    load?: string;
    at_hz?: number;
    band_hz?: [number, number];
    value_ohm?: number;
    limit_ohm?: number;
    margin_db?: number;
    objects: string[];
    fixes?: { kind: string; site: string; predicted_margin_db?: number }[];
}

export interface PiAcSummary {
    kind: "pi-ac";
    band: { f_min_hz: number; f_max_hz: number };
    validity_limit_hz?: number;
    extraction: { key: string; cached: boolean; ports: number; unknowns?: number; seconds?: number };
    loads: PiLoadSummary[];
    parts: PiPartSummary[];
    modes: PiMode[];
    couplings: PiCoupling[];
    findings: PiFinding[];
    field?: { ports: { port: string; v_re: number; v_im: number; i_re: number; i_im: number }[] };
}

export interface SeriesField {
    id: string;
    refs?: string[];
    axes: { name: string; values: number[] }[];
    values: { type: "complex"; re: number[]; im: number[] } | { type: "real"; values: number[] };
}

export interface PiResult {
    status: string;
    summary: PiAcSummary;
    warnings?: ResultWarning[];
    fields?: SeriesField[];
    artifacts?: { kind: string; path: string }[];
}

export interface Curve {
    f: number[];
    z: number[];
}

/** What the target of a load judged by the power tree was in the run itself. */
export function runTarget(load: PiLoadSummary | undefined): ImpedanceTarget | null {
    if (!load?.tree_target) return null;
    const { z_ohm, f_max_hz } = load.tree_target;
    return { id: `${load.id}-tree`, port: load.id, kind: "flat", z_ohm, band: { f_min_hz: 0, f_max_hz } };
}

/** The load's curve: `""` with parts, `"bare"` the board alone, `"nominal"` without derating, `"proposed"` with an optimiser's parts. */
export function loadCurve(result: { fields?: { id: string }[] }, load: string, kind: "" | "bare" | "nominal" | "proposed" = ""): Curve | null {
    const id = kind ? `z-${load}-${kind}` : `z-${load}`;
    const field = result.fields?.find((item) => item.id === id) as SeriesField | undefined;
    if (!field) return null;
    const f = field.axes[0]?.values ?? [];
    const z = field.values.type === "complex"
        ? field.values.re.map((re, k) => Math.hypot(re, (field.values as { im: number[] }).im[k]))
        : field.values.values.map(Math.abs);
    return { f, z };
}

/** The target's limit at each of `f` (null outside a flat target's band), as the engine judges it. */
export function targetCurve(target: ImpedanceTarget, f: number[]): (number | null)[] {
    if (target.kind === "flat") {
        return f.map((x) => (!target.band || (x >= target.band.f_min_hz && x <= target.band.f_max_hz) ? target.z_ohm : null));
    }
    const points = target.points;
    return f.map((x) => {
        if (x < points[0].f_hz || x > points[points.length - 1].f_hz) return null;
        const k = Math.max(0, points.findIndex((p, i) => i > 0 && x <= p.f_hz) - 1);
        const [a, b] = [points[k], points[k + 1] ?? points[k]];
        if (b.f_hz === a.f_hz) return a.z_ohm;
        const t = Math.log(x / a.f_hz) / Math.log(b.f_hz / a.f_hz);
        return Math.exp(Math.log(a.z_ohm) + t * Math.log(b.z_ohm / a.z_ohm));
    });
}

/** The steps of a part on a rail, as a load and as a converter's input, taken as one. */
function partStep(setup: SimSetup, part: string, rail: string): { amplitude_a: number; rise_time_s: number } | null {
    const steps = [
        ...setup.loads.filter((item) => item.rail === rail).map((item) => ({ component: item.component, step: item.step })),
        ...setup.converters.filter((item) => item.input_rail === rail).map((item) => ({ component: item.component, step: item.input_step })),
    ].flatMap(({ component, step }) => (step && component?.slice(component.indexOf(":") + 1) === part ? [step] : []));
    if (!steps.length) return null;
    return { amplitude_a: steps.reduce((sum, step) => sum + step.amplitude_a, 0), rise_time_s: Math.min(...steps.map((step) => step.rise_time_s)) };
}

/**
 * What a load is judged against: its own target, else the tree's: the rail's
 * ripple limit over the current step of the load or converter input, up to 0.35 over its rise time
 * (sim-adr-0023). Null when the tree lacks either fact.
 */
export function loadTarget(setup: SimSetup, analysis: PiAcAnalysis, loadId: string): ImpedanceTarget | null {
    const own = analysis.loads.find((item) => item.id === loadId)?.target;
    if (own) return setup.targets?.find((item) => item.id === own) ?? null;
    const port = analysis.loads.find((item) => item.id === loadId);
    const step = port && partStep(setup, port.part, port.rail);
    const rail = setup.rails.find((item) => item.id === port?.rail);
    const ripple = rail?.limits?.ripple_pct;
    if (!rail || !step || !ripple) return null;
    return {
        id: `${loadId}-tree`, port: loadId, kind: "flat", z_ohm: (rail.voltage_v * ripple) / 100 / step.amplitude_a,
        band: { f_min_hz: 0, f_max_hz: 0.35 / step.rise_time_s },
    };
}

/** The setup's pi-ac analyses, in setup order. */
export function piAnalyses(setup: SimSetup): PiAcAnalysis[] {
    return setup.analyses.filter((analysis): analysis is PiAcAnalysis => analysis.kind === "pi-ac");
}

/** An analysis's newest finished parent run, or a newer one still going. */
export function latestRun(runs: SimRun[], setupId: string, analysisId: string): SimRun | null {
    return runs.find((run) => run.setup_id === setupId && run.analysis_id === analysisId && !run.parent_run_id) ?? null;
}

/** Each part's cost to the load's worst margin if removed (dB, negative is worse), worst first. */
export function partEffects(summary: PiAcSummary, load: string): { part: string; derates: boolean; delta: number | null }[] {
    const base = summary.loads.find((item) => item.id === load)?.worst_margin_db;
    return summary.parts
        .map((part) => {
            const removed = part.if_removed?.find((item) => item.load === load)?.worst_margin_db;
            return { part: part.part, derates: !!part.derates, delta: base !== undefined && removed !== undefined ? removed - base : null };
        })
        .sort((a, b) => (a.delta ?? 0) - (b.delta ?? 0));
}

export function formatHz(hz: number): string {
    const [scale, unit] = hz >= 1e9 ? [1e9, "GHz"] : hz >= 1e6 ? [1e6, "MHz"] : hz >= 1e3 ? [1e3, "kHz"] : [1, "Hz"];
    return `${Number((hz / scale).toPrecision(3))} ${unit}`;
}

export function formatOhm(ohm: number): string {
    const [scale, unit] = ohm >= 1 ? [1, "Ω"] : ohm >= 1e-3 ? [1e-3, "mΩ"] : [1e-6, "µΩ"];
    return `${Number((ohm / scale).toPrecision(3))} ${unit}`;
}

export function formatDb(db: number): string {
    const shown = Math.abs(db).toFixed(1);
    if (shown === "0.0") return "0.0 dB";
    return `${db >= 0 ? "+" : "−"}${shown} dB`;
}

/** A curve's value at `hz`, from its nearest sample. */
export function impedanceAt(curve: Curve, hz: number): number | undefined {
    let best = 0;
    for (let k = 1; k < curve.f.length; k += 1) if (Math.abs(Math.log(curve.f[k] / hz)) < Math.abs(Math.log(curve.f[best] / hz))) best = k;
    return curve.z[best];
}

export const targetAt = (target: ImpedanceTarget, hz: number): number | null => targetCurve(target, [hz])[0];

/** Where the run's verdicts start: above what a regulator holds, when its model is missing. The engine's rule. */
export const judgedFrom = (summary: PiAcSummary): number => (summary.findings.some((item) => item.kind === "unmodelled_regulator") ? 1e5 : 0);

/** Whether the run gave this load a margin. */
export const hasMargin = (load: PiAcSummary["loads"][number]): boolean => load.worst_margin_db !== undefined;

/** Loads by their margin in a run, the smallest first; those without one keep their order, last. */
export function closestFirst<T extends { id: string }>(loads: T[], summary: Pick<PiAcSummary, "loads"> | undefined): T[] {
    const margins = new Map(summary?.loads.map((item) => [item.id, item.worst_margin_db]));
    const margin = (load: T) => margins.get(load.id) ?? Infinity;
    return [...loads].sort((a, b) => (margin(a) === margin(b) ? 0 : margin(a) - margin(b)));
}

/** The peaks of one load's impedance, by frequency, against the target where it holds. */
export function peaksOf(summary: PiAcSummary, load: string): { hz: number; ohm: number; limit?: number; over: boolean }[] {
    return summary.findings
        .filter((item) => (item.kind === "anti_resonance" || item.kind === "vrm_peak") && item.load === load && item.at_hz !== undefined && item.value_ohm !== undefined)
        .map((item) => ({ hz: item.at_hz!, ohm: item.value_ohm!, limit: item.limit_ohm, over: item.limit_ohm !== undefined && item.value_ohm! > item.limit_ohm }))
        .sort((a, b) => a.hz - b.hz);
}
