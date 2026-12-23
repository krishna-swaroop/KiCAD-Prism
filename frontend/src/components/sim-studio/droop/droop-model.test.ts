import { describe, expect, it } from "vitest";

import droop from "../suite/fixtures/droop.json";
import type { SimSetup } from "../types";

import { cut, limitsOf, valueAt, voltageRange, waveform, windowOf, type DroopResult } from "./droop-model";

const result = droop as unknown as DroopResult;
const setup = { rails: [{ id: "1v1", net: "main:+1V1", voltage_v: 1.1, tolerance_pct: 5, limits: { ripple_pct: 3 } }] } as unknown as SimSetup;
const [voltage, current] = [waveform(result, "v-l-ic1")!, waveform(result, "i-l-ic1")!];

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

    it("keeps both sides of a step at the window's start", () => {
        expect(cut({ t: [0, 0, 2], v: [1, 3, 3] }, { from: 0, to: 1 })).toEqual([{ t: 0, v: 1 }, { t: 0, v: 3 }, { t: 1, v: 3 }]);
    });
});

describe("time windows", () => {
    it("opens the edge on nanoseconds and the settling on microseconds", () => {
        const [edge, settle, all] = (["edge", "settle", "all"] as const).map((view) => windowOf(view, voltage, current));
        expect(edge.from).toBe(0);
        expect(edge.to).toBeLessThan(1e-7);
        expect(settle.to).toBeGreaterThan(100 * edge.to);
        expect(all.to).toBeGreaterThanOrEqual(settle.to);
    });

    it("centres a pattern of steps on its deepest dip", () => {
        const [v, i] = [waveform(result, "v-l-ic1-worst")!, waveform(result, "i-l-ic1-worst")!];
        const dip = v.t[v.v.indexOf(Math.min(...v.v))];
        const window = windowOf("edge", v, i);
        expect(window.from).toBeLessThan(dip);
        expect(window.to).toBeGreaterThan(dip);
        expect(window.to - window.from).toBeLessThan(v.t[v.t.length - 1] / 10);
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
