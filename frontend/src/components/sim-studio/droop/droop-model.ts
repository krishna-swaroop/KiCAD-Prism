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

/** A waveform as its change from `start`. */
export const about = (wave: Waveform | null, start: number): Waveform | null => wave && { t: wave.t, v: wave.v.map((v) => v - start) };

/** The share of a window that shows the time before the loads change. */
const LEAD = 0.12;

/** A waveform with the level it starts from before time zero, so that the change is inside the plot of a run that lasts until `end`. */
export const withLead = (wave: Waveform | null, end: number): Waveform | null =>
    wave && { t: [-LEAD * end, ...wave.t], v: [wave.v[0], ...wave.v] };

/** When the last sample of any of the waveforms is. */
export const endOf = (...waves: (Waveform | null)[]) => Math.max(0, ...waves.map((wave) => wave?.t[wave.t.length - 1] ?? 0));

/** The lowest point of a change, and its highest when that is worth a word beside it. */
export function extremesOf(wave: Waveform): { t: number; v: number }[] {
    const at = (pick: (a: number, b: number) => boolean) => wave.v.reduce((held, v, k) => (pick(v, wave.v[held]) ? k : held), 0);
    const [low, high] = [at((a, b) => a < b), at((a, b) => a > b)];
    const swing = wave.v[high] - wave.v[low];
    return [low, high].filter((k) => swing > 0 && Math.abs(wave.v[k]) > 0.1 * swing).map((k) => ({ t: wave.t[k], v: wave.v[k] }));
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
 * The samples inside a window, with its ends, thinned to `limit` buckets that
 * each keep their first, lowest and highest sample, so no dip is lost. Two
 * samples at one instant (a step) both stay.
 */
export function cut(wave: Waveform, window: TimeWindow, limit = 500): { t: number; v: number }[] {
    const inside: { t: number; v: number }[] = [];
    for (let k = 0; k < wave.t.length; k += 1) if (wave.t[k] > window.from && wave.t[k] < window.to) inside.push({ t: wave.t[k], v: wave.v[k] });
    let kept = inside;
    if (inside.length > 3 * limit) {
        kept = [];
        const size = inside.length / limit;
        for (let b = 0; b < limit; b += 1) {
            const part = inside.slice(Math.floor(b * size), Math.floor((b + 1) * size));
            if (!part.length) continue;
            const low = part.reduce((a, p) => (p.v < a.v ? p : a));
            const high = part.reduce((a, p) => (p.v > a.v ? p : a));
            kept.push(...[...new Set([part[0], low, high])].sort((a, p) => a.t - p.t));
        }
    }
    const end = (t: number) => { const v = valueAt(wave, t); return v === null ? [] : [{ t, v }]; };
    // a step at the window's start shows from its first value
    const first = wave.t.findIndex((t) => t >= window.from);
    const start = first >= 0 && wave.t[first] === window.from
        ? wave.t.flatMap((t, k) => (t === window.from ? [{ t, v: wave.v[k] }] : [])) : end(window.from);
    return [...start, ...kept, ...end(window.to)];
}

export type View = "edge" | "settle" | "all";

/** How long after the last change a waveform still moves by more than `share` of its swing. */
function settled(wave: Waveform, share = 0.02): number {
    const last = wave.v[wave.v.length - 1];
    const swing = Math.max(...wave.v.map((v) => Math.abs(v - last)));
    for (let k = wave.t.length - 1; k >= 0; k -= 1) if (Math.abs(wave.v[k] - last) > share * swing) return wave.t[k];
    return wave.t[wave.t.length - 1];
}

/**
 * The windows worth opening on: `edge` the current's fast change and the first
 * swing (for a pattern of steps, the stretch around the deepest dip), `settle`
 * until the voltage stays within 2 % of its swing, `all` every sample. Each
 * opens a little before the loads change.
 */
export function windowOf(view: View, voltage: Waveform, current: Waveform | null): TimeWindow {
    const end = endOf(voltage, current);
    const opening = (to: number) => ({ from: -LEAD * to, to });
    if (view === "all") return opening(end);
    if (view === "settle") return opening(Math.min(end, settled(voltage) * 1.1 || end));
    const stop = current?.t[current.t.length - 1] ?? 0;
    if (current && current.t.length <= 3) return opening(Math.min(end, stop > 0 ? stop * 12 : end / 50));
    const dip = voltage.t[voltage.v.indexOf(Math.min(...voltage.v))];
    const half = end / 40;
    return { from: Math.max(-LEAD * end, dip - 1.5 * half), to: Math.min(end, dip + half) };
}

/** The lowest and highest voltage a load may see: the rail's ripple limit about the voltage before the change, inside the rail's own band. */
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
