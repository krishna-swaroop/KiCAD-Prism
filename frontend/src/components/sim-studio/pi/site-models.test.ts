import { describe, expect, it } from "vitest";

import { modelLabel, parseCapacitance, regulatorComponent, rlcComponent } from "./site-models";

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

    it("builds and labels regulator models", () => {
        const network = regulatorComponent({ network: { r0_ohm: 0.002, l_out_h: 5e-9, r_flat_ohm: 0.001, l_skew_h: 1e-9 } });
        expect(network.model.ac).toEqual({ kind: "vrm", phases: [{ percent: 100, r0_ohm: 0.002, l_out_h: 5e-9, r_flat_ohm: 0.001, l_skew_h: 1e-9 }] });
        expect(modelLabel(network.model)).toBe("network · 2 mΩ · 5 nH");
        const avp = regulatorComponent({ avp: { f_loop_lo_hz: 1e3, f_loop_hi_hz: 1e5, r_droop_ohm: 0.0008, l_out_h: 2e-9, l_skew_h: 1e-9 } });
        expect(avp.model.ac.kind).toBe("vrm-avp");
        expect(modelLabel(avp.model)).toBe("AVP · 800 µΩ droop");
    });
});
