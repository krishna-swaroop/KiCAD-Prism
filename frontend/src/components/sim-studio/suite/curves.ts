import type { Curve } from "../pi/pi-result";

/** `curve` at the frequencies `f`, log-log between its own points, null outside them. */
export function resample(curve: Curve, f: number[]): (number | null)[] {
    if (curve.f.length === f.length && curve.f.every((x, k) => x === f[k])) return curve.z;
    let k = 0;
    return f.map((x) => {
        if (!curve.f.length || x < curve.f[0] || x > curve.f[curve.f.length - 1]) return null;
        while (k < curve.f.length - 2 && curve.f[k + 1] < x) k += 1;
        const [fa, fb, za, zb] = [curve.f[k], curve.f[k + 1] ?? curve.f[k], curve.z[k], curve.z[k + 1] ?? curve.z[k]];
        if (fa === fb || za <= 0 || zb <= 0) return za;
        return Math.exp(Math.log(za) + (Math.log(x / fa) / Math.log(fb / fa)) * Math.log(zb / za));
    });
}

/** `values` at `x` along the rising `xs`: linear between them, null outside. */
export function valueAlong(xs: number[], values: (number | null)[], x: number): number | null {
    if (!xs.length || x < xs[0] || x > xs[xs.length - 1]) return null;
    let [low, high] = [0, xs.length - 1];
    while (high - low > 1) {
        const mid = (low + high) >> 1;
        if (xs[mid] <= x) low = mid; else high = mid;
    }
    const [a, b] = [values[low], values[high]];
    if (a === null || b === null) return null;
    return xs[high] === xs[low] ? b : a + ((x - xs[low]) / (xs[high] - xs[low])) * (b - a);
}

/** Round steps (1, 2, 5 times a power of ten) that fall inside a linear range. */
export function niceTicks(min: number, max: number, count = 5): number[] {
    const raw = (max - min) / count;
    if (!(raw > 0)) return [];
    const decade = 10 ** Math.floor(Math.log10(raw));
    const step = [1, 2, 5, 10].map((m) => m * decade).find((s) => s >= raw * 0.999)!;
    const ticks: number[] = [];
    for (let k = Math.ceil(min / step - 1e-9); k * step <= max + step * 1e-9; k += 1) ticks.push(Number((k * step).toPrecision(12)));
    return ticks;
}

/** Powers of ten inside a range, or 1-2-5 steps when it holds fewer than three. */
export function logTicks(min: number, max: number): number[] {
    if (!(min > 0) || !(max > min)) return [];
    const steps = (each: number[]) => {
        const out: number[] = [];
        for (let e = Math.floor(Math.log10(min)); e <= Math.ceil(Math.log10(max)); e += 1) {
            for (const m of each) if (m * 10 ** e >= min * 0.9999 && m * 10 ** e <= max * 1.0001) out.push(Number(`${m}e${e}`));
        }
        return out;
    };
    const decades = steps([1]);
    return decades.length >= 3 ? decades : steps([1, 2, 5]);
}

/** Pixels between two names under each other. */
const LINE_HEIGHT = 14;

/** Places as near as they can be to where they are wanted, `LINE_HEIGHT` apart and inside `low` to `high`; `wanted` rises. */
export function spread(wanted: number[], low: number, high: number): number[] {
    const groups: { sum: number; count: number }[] = [];
    const top = (group: { sum: number; count: number }) => Math.max(low, Math.min(high - (group.count - 1) * LINE_HEIGHT, group.sum / group.count));
    for (const at of wanted) {
        let group = { sum: at, count: 1 };
        for (let last = groups[groups.length - 1]; last && top(last) + last.count * LINE_HEIGHT > top(group); last = groups[groups.length - 1]) {
            groups.pop();
            group = { sum: last.sum + group.sum - group.count * last.count * LINE_HEIGHT, count: last.count + group.count };
        }
        groups.push(group);
    }
    return groups.flatMap((group) => Array.from({ length: group.count }, (_, k) => top(group) + k * LINE_HEIGHT));
}
