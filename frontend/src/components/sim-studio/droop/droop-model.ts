import type { SeriesField } from "../pi/pi-result";
import type { DroopLoad, DroopSummary, SuiteResult } from "../suite/summaries";
import type { SimSetup } from "../types";

/** What the Droop tab shows, from a pdn-transient run's fields. */

export interface Waveform { t: number[]; v: number[] }

export type DroopResult = SuiteResult<DroopSummary>;

export function waveform(result: DroopResult, id: string): Waveform | null {
    const field = result.fields?.find((item) => item.id === id) as SeriesField | undefined;
    if (!field || field.values.type !== "real") return null;
    return { t: field.axes[0]?.values ?? [], v: field.values.values };
}

/** The samples of a waveform's lowest and highest points. */
export function extremesOf(wave: Waveform): { low: number; high: number } {
    return wave.v.reduce(({ low, high }, v, k) => ({ low: v < wave.v[low] ? k : low, high: v > wave.v[high] ? k : high }), { low: 0, high: 0 });
}

/** What a load has left to its limit, at the worst of its patterns. */
export function marginOf(load: DroopLoad): number | undefined {
    const margins = [load.step?.margin_v, load.release?.margin_v, load.worst_case?.margin_v].filter((v): v is number => v !== undefined);
    return margins.length ? Math.min(...margins) : undefined;
}

/** A waveform's value at `t`: linear between samples, held after its last one. */
export function valueAt(wave: Waveform, t: number): number | null {
    const n = wave.t.length;
    if (!n || t < wave.t[0]) return null;
    if (t >= wave.t[n - 1]) return wave.v[n - 1];
    let [low, high] = [0, n - 1];
    while (high - low > 1) {
        const mid = (low + high) >> 1;
        if (wave.t[mid] <= t) low = mid; else high = mid;
    }
    const span = wave.t[high] - wave.t[low];
    return span > 0 ? wave.v[low] + ((t - wave.t[low]) / span) * (wave.v[high] - wave.v[low]) : wave.v[high];
}

export interface TimeWindow { from: number; to: number }

/**
 * The samples inside a window, with its ends. A window with more of them than
 * the plot has room for is split into `columns` equal stretches of time that
 * each keep their first, lowest and highest sample, so no dip is lost and a
 * slow stretch beside a fast one keeps every sample. Two samples at one instant
 * (a step) both stay.
 */
export function cut(wave: Waveform, window: TimeWindow, columns = 800): { t: number; v: number }[] {
    const kept: { t: number; v: number }[] = [];
    let column: { t: number; v: number }[] = [];
    let at = -1;
    const close = () => {
        if (column.length <= 3) kept.push(...column);
        else {
            const low = column.reduce((a, p) => (p.v < a.v ? p : a));
            const high = column.reduce((a, p) => (p.v > a.v ? p : a));
            kept.push(...[...new Set([column[0], low, high])].sort((a, p) => a.t - p.t));
        }
        column = [];
    };
    for (let k = 0; k < wave.t.length; k += 1) {
        if (wave.t[k] <= window.from || wave.t[k] >= window.to) continue;
        const own = Math.floor(((wave.t[k] - window.from) / (window.to - window.from)) * columns);
        if (own !== at) close();
        at = own;
        column.push({ t: wave.t[k], v: wave.v[k] });
    }
    close();
    const end = (t: number) => { const v = valueAt(wave, t); return v === null ? [] : [{ t, v }]; };
    // a step at the window's start shows from its first value
    const first = wave.t.findIndex((t) => t >= window.from);
    const start = first >= 0 && wave.t[first] === window.from
        ? wave.t.flatMap((t, k) => (t === window.from ? [{ t, v: wave.v[k] }] : [])) : end(window.from);
    return [...start, ...kept, ...end(window.to)];
}

/** The share of a window that shows the time before the loads change. */
const LEAD = 0.08;

/** When a waveform stays within `share` of its swing from where it ends. */
function settled(wave: Waveform, share = 0.005): number {
    const last = wave.v[wave.v.length - 1];
    const swing = Math.max(...wave.v.map((v) => Math.abs(v - last)));
    for (let k = wave.t.length - 1; k >= 0; k -= 1) if (Math.abs(wave.v[k] - last) > share * swing) return wave.t[Math.min(k + 1, wave.t.length - 1)];
    return 0;
}

/** One case as it is plotted: the voltage as its change from where it starts, and the load's own current. */
export interface Played {
    voltage: Waveform;
    current: Waveform | null;
    /** The current of the output inductors that feed the rail, where its converter is modelled. */
    inductor: Waveform | null;
    /** The voltage it starts from. */
    start: number;
    /** When the loads step (zero) and, where they do, when they fall back. */
    edges: number[];
    /** How long the current's fast change takes. */
    ramp: number;
    end: number;
}

/** A waveform until `end`, held from its last sample if that comes sooner. */
function until(wave: Waveform, end: number): Waveform {
    const cutAt = wave.t.findIndex((t) => t >= end);
    const kept = cutAt < 0 ? wave.t.length : cutAt;
    return { t: [...wave.t.slice(0, kept), end], v: [...wave.v.slice(0, kept), valueAt(wave, end)!] };
}

/** A waveform about `start`, with the level it starts at before time zero, so that the change is inside the plot. */
const withLead = (wave: Waveform, start: number, end: number): Waveform =>
    ({ t: [-LEAD * end, ...wave.t], v: [wave.v[0], ...wave.v].map((v) => v - start) });

/**
 * A load's step and its release as one pulse: up at zero, held until the
 * voltage has settled, and down again for as long. Loads with no way back
 * (named stimuli) only step.
 */
export function pulseOf(result: DroopResult, load: string): Played | null {
    const [up, down, rise, fall, fed, back] = ["v", "i", "l"].flatMap((kind) => [`${kind}-${load}`, `${kind}-${load}-release`]).map((id) => waveform(result, id));
    if (!up) return null;
    const ramp = rise?.t[rise.t.length - 1] ?? 0;
    const hold = Math.max(1.1 * settled(up), down ? 1.1 * settled(down) : 0, 2 * ramp);
    const end = down ? 2 * hold : hold;
    const join = (first: Waveform, then: Waveform | null, start: number) => {
        const [a, b] = [until(first, hold), then && until(then, hold)];
        return withLead(b ? { t: [...a.t, ...b.t.map((t) => t + hold)], v: [...a.v, ...b.v] } : a, start, end);
    };
    return { voltage: join(up, down, up.v[0]), current: rise && join(rise, fall, 0), inductor: fed && join(fed, back, 0), start: up.v[0], edges: down ? [0, hold] : [0], ramp, end };
}

/** The worst pattern the loads' limits allow. It may start with the loads on, below the voltage before their step. */
export function worstOf(result: DroopResult, { id, start_v: start }: Pick<DroopLoad, "id" | "start_v">): Played | null {
    const [voltage, current, inductor] = ["v", "i", "l"].map((kind) => waveform(result, `${kind}-${id}-worst`));
    if (!voltage) return null;
    const end = 1.15 * Math.max(settled(voltage), current?.t[current.t.length - 1] ?? 0);
    const play = (wave: Waveform | null) => wave && withLead(until(wave, end), 0, end);
    return { voltage: withLead(until(voltage, end), start, end), current: play(current), inductor: play(inductor), start, edges: [0], ramp: 0, end };
}

/** The sample furthest from where the voltage starts. */
function furthest({ v }: Waveform): number {
    return v.reduce((best, value, k) => (Math.abs(value) > Math.abs(v[best]) ? k : best), 0);
}

/** The points of a case worth a word, each with the change it follows: the dip, and where the loads fall back the rise after it. The worst pattern has its furthest point. */
export function turnsOf({ voltage, edges, ramp }: Played): { t: number; v: number; edge: number }[] {
    if (ramp === 0 && edges.length === 1) return [{ t: voltage.t[furthest(voltage)], v: voltage.v[furthest(voltage)], edge: 0 }];
    const back = edges[1] ?? Infinity;
    const only = (keep: (t: number) => boolean): Waveform => ({ t: voltage.t, v: voltage.v.map((v, k) => (keep(voltage.t[k]) ? v : 0)) });
    const turns = [{ k: extremesOf(only((t) => t < back)).low, edge: 0 }, ...(edges.length > 1 ? [{ k: extremesOf(only((t) => t >= back)).high, edge: back }] : [])];
    return turns.filter(({ k }) => voltage.v[k] !== 0).map(({ k, edge }) => ({ t: voltage.t[k], v: voltage.v[k], edge }));
}

/** `all` of a case, the fast part of one of its changes, or the stretch around its furthest point. */
export type View = "all" | "step" | "release" | "worst";

/** The window a view opens on: a little before the change it shows. */
export function windowOf(view: View, { voltage, edges, ramp, end }: Played): TimeWindow {
    if (view === "worst") {
        const at = voltage.t[furthest(voltage)];
        return { from: Math.max(-LEAD * end, at - 0.0375 * end), to: Math.min(end, at + 0.025 * end) };
    }
    const from = view === "release" ? edges[1] ?? 0 : 0;
    const lasts = view === "all" ? end : Math.min(edges[1] ?? end, ramp > 0 ? 12 * ramp : end / 50);
    return { from: from - LEAD * lasts, to: from + lasts };
}

/** The change a window's times count from: the last one before its middle if the window is short beside that, else the first. */
export function originOf({ from, to }: TimeWindow, edges: number[]): number {
    const last = edges.filter((edge) => edge <= (from + to) / 2).pop() ?? 0;
    return to - from < last ? last : 0;
}

/** The lowest and highest voltage a load may see: the rail's ripple limit about the voltage before the step, inside the rail's own band. */
export function limitsOf(setup: SimSetup | null, load: Pick<DroopLoad, "rail" | "start_v">): { low: number; high: number } | null {
    const rail = setup?.rails.find((item) => item.id === load.rail);
    if (!rail) return null;
    const { voltage_v: nominal, tolerance_pct: tolerance, limits } = rail;
    const ripple = limits?.ripple_pct === undefined ? null : (nominal * limits.ripple_pct) / 100;
    const band = tolerance === undefined ? null : (nominal * tolerance) / 100;
    const lows = [ripple === null ? null : load.start_v - ripple, limits?.min_v ?? (band === null ? null : nominal - band)];
    const highs = [ripple === null ? null : load.start_v + ripple, limits?.max_v ?? (band === null ? null : nominal + band)];
    const known = (values: (number | null)[]) => values.filter((v): v is number => v !== null);
    if (!known(lows).length || !known(highs).length) return null;
    return { low: Math.max(...known(lows)), high: Math.min(...known(highs)) };
}

/**
 * The voltage axis. The limits are on it unless they lie so far out that the
 * waveform would be a flat line; then they are only written beside its name.
 * `head` is the room above, as a share of the range.
 */
export function voltageRange(values: number[], limits: { low: number; high: number } | null, head = 0.08): { range: [number, number]; limitsShown: boolean } {
    const low = values.reduce((a, b) => Math.min(a, b), Infinity);
    const high = values.reduce((a, b) => Math.max(a, b), -Infinity);
    const swing = high - low;
    const limitsShown = !!limits && swing > 0.2 * (Math.max(high, limits.high) - Math.min(low, limits.low));
    const [a, b] = limitsShown ? [Math.min(low, limits.low), Math.max(high, limits.high)] : [low, high];
    const span = b - a || Math.abs(b) * 1e-3 || 1;
    return { range: [a - 0.08 * span, b + head * span], limitsShown };
}
