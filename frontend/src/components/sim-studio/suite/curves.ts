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
