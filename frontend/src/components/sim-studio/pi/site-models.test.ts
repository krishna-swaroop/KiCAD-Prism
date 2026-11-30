import { describe, expect, it } from "vitest";

import { modelLabel, parseCapacitance, rlcComponent } from "./site-models";

describe("site models", () => {
    it("reads the capacitance a value field states, and nothing it does not", () => {
        expect(parseCapacitance("100nF")).toBeCloseTo(1e-7);
        expect(parseCapacitance("4.7uF")).toBeCloseTo(4.7e-6);
        expect(parseCapacitance("4u7")).toBeCloseTo(4.7e-6);
        expect(parseCapacitance("10u")).toBeCloseTo(1e-5);
        expect(parseCapacitance("0.1µF/16V")).toBeCloseTo(1e-7);
        expect(parseCapacitance("22p")).toBeCloseTo(2.2e-11);
        expect(parseCapacitance("DNP")).toBeNull();
        expect(parseCapacitance("10k")).toBeNull();
        expect(parseCapacitance("1M")).toBeNull();
        expect(parseCapacitance("10UF")).toBeCloseTo(1e-5);
        expect(parseCapacitance("1mF")).toBeCloseTo(1e-3);
        expect(parseCapacitance("1m")).toBeNull();
    });

    it("keeps a part's derating when its model changes, and labels it", () => {
        const next = rlcComponent({ capacitance_f: 1e-7, esr_ohm: 0.02, esl_h: 4e-10 }, { model: { derating: { dc_bias: [] } } });
        expect(next.model.derating).toEqual({ dc_bias: [] });
        expect(modelLabel(next.model)).toBe("100 nF · 20 mΩ · 400 pH");
        expect(modelLabel(null)).toBe("—");
    });
});
