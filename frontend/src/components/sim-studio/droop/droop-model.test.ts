import { describe, expect, it } from "vitest";

import droop from "../suite/fixtures/droop.json";
import type { SimSetup } from "../types";

import { cut, extremesOf, limitsOf, marginOf, originOf, pulseOf, turnsOf, valueAt, voltageRange, waveform, windowOf, worstOf, type DroopResult } from "./droop-model";

const result = droop as unknown as DroopResult;
const setup = { rails: [{ id: "1v1", net: "main:+1V1", voltage_v: 1.1, tolerance_pct: 5, limits: { ripple_pct: 3 } }] } as unknown as SimSetup;
const voltage = waveform(result, "v-l-ic1")!;

describe("waveforms", () => {
    it("reads a series by its id and says so when there is none", () => {
        expect(voltage.t.length).toBe(voltage.v.length);
        expect(waveform(result, "v-nothing")).toBeNull();
        expect(waveform({ ...result, fields: undefined }, "v-l-ic1")).toBeNull();
    });

    it("interpolates between uneven samples and holds the last", () => {
        const wave = { t: [0, 1, 1, 10], v: [0, 0, 5, 14] };
        expect([valueAt(wave, -1), valueAt(wave, 0.5), valueAt(wave, 1), valueAt(wave, 4), valueAt(wave, 99)]).toEqual([null, 0, 5, 8, 14]);
    });

    it("keeps the deepest sample when it thins a long waveform", () => {
        const n = 20000;
        const wave = { t: Array.from({ length: n }, (_, k) => k), v: Array.from({ length: n }, (_, k) => (k === 12345 ? -7 : 1)) };
        const points = cut(wave, { from: 0, to: n }, 100);
        expect(points.length).toBeLessThan(320);
        expect(points).toContainEqual({ t: 12345, v: -7 });
    });

    it("keeps every sample of a slow stretch beside a crowded one", () => {
        const fast = Array.from({ length: 5000 }, (_, k) => k / 5000);
        const slow = Array.from({ length: 99 }, (_, k) => k + 1);
        const wave = { t: [...fast, ...slow], v: [...fast, ...slow].map(Math.sin) };
        const points = cut(wave, { from: 0, to: 100 }, 200);
        expect(points.filter((p) => p.t >= 1).length).toBeGreaterThanOrEqual(99);
        expect(points.length).toBeLessThan(120);
    });

    it("keeps both sides of a step at the window's start", () => {
        expect(cut({ t: [0, 0, 2], v: [1, 3, 3] }, { from: 0, to: 1 })).toEqual([{ t: 0, v: 1 }, { t: 0, v: 3 }, { t: 1, v: 3 }]);
    });
});

describe("a load pulse", () => {
    const ramp = { t: [0, 0, 5, 10, 100], v: [3, 3, 2.5, 2.9, 2.9] };
    const back = { t: [0, 0, 5, 10, 100], v: [2.9, 2.9, 3.4, 3, 3] };
    const series = (id: string, { t, v }: typeof ramp) => ({ id, axes: [{ values: t }], values: { type: "real", values: v } });
    const both = { ...result, fields: [series("v-x", ramp), series("v-x-release", back), series("i-x", { t: [0, 0, 1], v: [0, 0, 2] }), series("i-x-release", { t: [0, 0, 1], v: [2, 2, 0] })] } as unknown as DroopResult;

    it("steps up, holds until the voltage settles, and comes back down", () => {
        const { voltage: v, current: i, edges, start, end } = pulseOf(both, "x")!;
        const [up, down] = edges;
        expect([up, start]).toEqual([0, 3]);
        expect(down).toBeGreaterThan(9);
        expect(down).toBeLessThan(20);
        expect(end).toBeCloseTo(2 * down);
        // before, on the dip, held, on the rise, and settled again
        expect([-1e-3, 5, down - 1e-3, down + 5, end].map((t) => +valueAt(v, t)!.toFixed(2))).toEqual([0, -0.5, -0.1, 0.4, 0]);
        expect([-1e-3, 5, down + 5].map((t) => valueAt(i!, t))).toEqual([0, 2, 0]);
    });

    it("plays the inductor's current beside the load's", () => {
        const fed = { ...both, fields: [...both.fields!, series("l-x", { t: [0, 0, 4], v: [0, 0, 2] }), series("l-x-release", { t: [0, 0, 4], v: [2, 2, 0] })] } as unknown as DroopResult;
        const { inductor, edges } = pulseOf(fed, "x")!;
        expect([2, 6, edges[1] + 2].map((t) => +valueAt(inductor!, t)!.toFixed(3))).toEqual([1, 2, 1]);
        expect(pulseOf(both, "x")!.inductor).toBeNull();
    });

    it("names the dip after the step and the rise after the release", () => {
        const pulse = pulseOf(both, "x")!;
        expect(turnsOf(pulse).map(({ t, v, edge }) => [+(t - edge).toFixed(6), +v.toFixed(3)])).toEqual([[5, -0.5], [5, 0.4]]);
    });

    it("only steps where nothing says how the loads fall back", () => {
        const pulse = pulseOf({ ...both, fields: both.fields!.slice(0, 1) }, "x")!;
        expect(pulse.edges).toEqual([0]);
        expect(pulse.current).toBeNull();
        expect(pulseOf(both, "y")).toBeNull();
    });

    it("counts the loads falling back among a load's margins", () => {
        const load = result.summary.loads[0];
        const extreme = { min_v: 1, max_v: 1.1, droop_v: 0, overshoot_v: 0.1 };
        expect(marginOf({ ...load, step: { ...extreme, margin_v: 0.03 }, release: { ...extreme, margin_v: -0.01 }, worst_case: undefined })).toBe(-0.01);
        expect(marginOf({ ...load, step: extreme, release: undefined, worst_case: undefined })).toBeUndefined();
    });
});

describe("time windows", () => {
    it("opens an edge on nanoseconds and the pulse on microseconds", () => {
        const pulse = pulseOf(result, "l-ic1")!;
        const [all, step] = (["all", "step"] as const).map((view) => windowOf(view, pulse));
        // the change itself is inside the window
        for (const window of [all, step]) expect(window.from).toBeCloseTo(-0.08 * window.to, 12);
        expect(step.to).toBeLessThan(1e-7);
        expect(all.to).toBeGreaterThan(100 * step.to);
    });

    it("counts times from the change a narrow window shows", () => {
        expect(originOf({ from: -1, to: 25 }, [0, 12])).toBe(0);
        expect(originOf({ from: 11, to: 14 }, [0, 12])).toBe(12);
        expect(originOf({ from: 0, to: 3 }, [0, 12])).toBe(0);
    });

    it("centres the worst pattern on its furthest point", () => {
        const worst = worstOf(result, result.summary.loads[0])!;
        const dip = worst.voltage.t[extremesOf(worst.voltage).low];
        const window = windowOf("worst", worst);
        expect(window.from).toBeLessThan(dip);
        expect(window.to).toBeGreaterThan(dip);
        expect(window.to - window.from).toBeLessThan(worst.end / 10);
    });

    it("counts a worst pattern that starts with the loads on from the voltage before their step", () => {
        const wave = (id: string, v: number[]) => ({ id, axes: [{ values: [0, 5, 10, 100] }], values: { type: "real", values: v } });
        const from = { ...result, fields: [wave("v-x-worst", [2.9, 3.4, 3, 3]), wave("l-x-worst", [2, 1.5, 0, 0])] } as unknown as DroopResult;
        const worst = worstOf(from, { id: "x", start_v: 3 })!;
        expect([worst.voltage.v[0], valueAt(worst.inductor!, 5)].map((v) => +v!.toFixed(3))).toEqual([-0.1, 1.5]);
        expect(turnsOf(worst).map(({ t, v }) => [t, +v.toFixed(3)])).toEqual([[5, 0.4]]);
    });
});

describe("limits", () => {
    const load = result.summary.loads[0];

    it("takes the tighter of ripple and rail band", () => {
        const limits = limitsOf(setup, load)!;
        expect(limits.low).toBeCloseTo(1.067);
        expect(limits.high).toBeCloseTo(1.133);
    });

    it("has none when the tree states none", () => {
        expect(limitsOf({ rails: [{ id: "1v1", net: "n", voltage_v: 1.1 }] } as unknown as SimSetup, load)).toBeNull();
        expect(limitsOf(null, load)).toBeNull();
    });

    it("draws them unless they would flatten the waveform", () => {
        const limits = { low: 1.067, high: 1.133 };
        const near = voltageRange(voltage.v, limits);
        expect(near.limitsShown).toBe(true);
        expect(near.range[1]).toBeGreaterThan(limits.high);
        const far = voltageRange([1.0995, 1.1], limits);
        expect(far.limitsShown).toBe(false);
        expect(far.range[1]).toBeLessThan(1.101);
    });
});
