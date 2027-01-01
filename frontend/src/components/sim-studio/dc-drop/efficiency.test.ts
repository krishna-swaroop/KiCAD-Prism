import { describe, expect, it } from "vitest";

import type { EfficiencyCurve } from "../types";

import { efficiencyAt, efficiencyProblem, efficiencyText, pastedRows, withCurve } from "./efficiency";

const curve = (input_v: number, ...points: [number, number][]): EfficiencyCurve => ({ input_v, points: points.map(([output_a, efficiency]) => ({ output_a, efficiency })) });

describe("a converter's efficiency", () => {
    it("is refused when the engine would refuse it", () => {
        expect(efficiencyProblem(0.92)).toBeNull();
        expect(efficiencyProblem([curve(5, [0.1, 0.8], [1, 0.9]), curve(12, [0.1, 0.7], [1, 0.88])])).toBeNull();
        for (const wrong of [0, 92, [], [curve(5, [1, 0.9])], [curve(5, [1, 0.9], [1, 0.8])], [curve(5, [0.1, 0.8], [1, 90])], [curve(12, [0.1, 0.8], [1, 0.9]), curve(5, [0.1, 0.8], [1, 0.9])]]) {
            expect(efficiencyProblem(wrong)).toMatch(/efficiency/i);
        }
    });

    it("reads as one number or as the range of its curves", () => {
        expect([undefined, 0.905, [curve(5, [0.1, 0.744], [1, 0.95])], [curve(5, [0.1, 0.9], [1, 0.9])]].map(efficiencyText)).toEqual(["—", "90.5 %", "74.4–95 %", "90 %"]);
    });

    it("keeps curves by input voltage, and none is no efficiency", () => {
        const [five, twelve] = [curve(5, [0.1, 0.8], [1, 0.9]), curve(12, [0.1, 0.7], [1, 0.8])];
        expect(withCurve([twelve], null, five)).toEqual([five, twelve]);
        expect(withCurve([five, twelve], 5, { ...five, input_v: 24 })?.map((item) => item.input_v)).toEqual([12, 24]);
        expect(withCurve([five], 5, null)).toBeUndefined();
    });

    it("has its loss straight between points, as the engine takes it", () => {
        // 0.1 A lost per volt at 0.1 A, 0.25 A at 1 A.
        const item = curve(5, [0.1, 0.5], [1, 0.8]);
        expect(efficiencyAt(item, 0.1)).toBeCloseTo(0.5, 12);
        expect(efficiencyAt(item, 1)).toBeCloseTo(0.8, 12);
        expect(efficiencyAt(item, 0.55)).toBeCloseTo(0.55 / (0.55 + 0.175), 12);
    });

    it("comes from a pasted table with or without its headings", () => {
        expect(pastedRows("Iout (A)\tEff (%)\n0.01\t82.1\n1,90\n\n3 A  88 %")).toEqual([[0.01, 82.1], [1, 90], [3, 88]]);
        expect(pastedRows("0.92")).toBeNull();
        expect(pastedRows("0.1 80\n0.2")).toBeNull();
    });
});
