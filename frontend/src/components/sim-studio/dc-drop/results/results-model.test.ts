import { describe, expect, it } from "vitest";

import type { RunResult } from "../../run-overlay";
import type { SimSetup } from "../../types";

import { buildResultsModel, largeDropHint } from "./results-model";

function setup(): SimSetup {
    return {
        schema: "prism.sim.setup", version: "a0", name: "t", bundle: { board_id: "main" }, materials: { slices: {} }, components: {},
        rails: [
            { id: "12v", net: "main:+12V", voltage_v: 12 },
            { id: "3v3", net: "main:+3V3", voltage_v: 3.3, tolerance_pct: 3 },
        ],
        terminals: [],
        sources: [
            { id: "j1", rail: "12v", terminal: "t1", component: "main:J1" },
            { id: "u5-out", rail: "3v3", terminal: "t2", component: "main:U5" },
        ],
        loads: [
            { id: "u1", rail: "3v3", terminal: "t3", current_a: 2, distribution: "uniform", component: "main:U1" },
            { id: "u2", rail: "12v", terminal: "t4", current_a: 0.1, distribution: "uniform", component: "main:U2" },
        ],
        converters: [{ id: "u5", component: "main:U5", input_rail: "12v", input_terminal: "t5", output_source: "u5-out", efficiency: 0.9 }],
        probes: [],
        analyses: [{ id: "dc", kind: "dc-drop", rails: ["12v", "3v3"] }],
    };
}

const result = {
    status: "succeeded",
    engine: { id: "dc-drop-grid", engine_version: "0" },
    artifacts: [],
    summary: {
        loads: [
            { load: "u1", rail: "3v3", min_voltage_v: 3.29, max_voltage_v: 3.29, max_drop_v: 0.0099, supply_drop_v: 0.006, return_drop_v: 0.0039 },
            { load: "u2", rail: "12v", min_voltage_v: 11.99, max_voltage_v: 11.99, max_drop_v: 0.012 },
        ],
        sources: [{ source: "j1", current_a: 0.8 }, { source: "u5-out", current_a: 2 }],
        converters: [{ converter: "u5", input_voltage_v: 12, input_current_a: 0.61, input_power_w: 7.33, output_voltage_v: 3.3, output_current_a: 2, output_power_w: 6.6, loss_w: 0.73, iterations: 4, converged: true }],
        copper_loss_w: 0.05,
        checks: {
            loads: [
                { load: "u5", rail: "12v", voltage_v: 11.98, drop_v: 0.02, verdict: "unjudged" },
                { load: "u2", rail: "12v", voltage_v: 11.988, drop_v: 0.012, limit_drop_v: 0.12, margin_v: 0.108, verdict: "pass", worst_pin: "main:U2.4" },
                { load: "u1", rail: "3v3", voltage_v: 3.2901, drop_v: 0.0099, supply_drop_v: 0.006, return_drop_v: 0.0039, limit_drop_v: 0.005, margin_v: -0.0049, verdict: "fail", worst_pin: "main:U1.7" },
            ],
            budgets: [], hot_spots: [], vias: [], findings: [],
        },
        probes: [],
        nets: [
            { net: "+12V", copper_loss_w: 0.01, max_current_density_a_per_m2: 1e7 },
            { net: "+3V3", copper_loss_w: 0.03, max_current_density_a_per_m2: 4e7 },
            { net: "GND", copper_loss_w: 0.01, max_current_density_a_per_m2: 2e7 },
        ],
    },
} as RunResult;

describe("results model", () => {
    const model = buildResultsModel(result, setup(), "dc");

    it("puts each load under its rail with the run's own verdict", () => {
        expect(model.rails.map((rail) => [rail.net, rail.loads.map((load) => [load.part, load.verdict, load.marginV, load.worstPin])])).toEqual([
            ["+12V", [["U5", "unjudged", undefined, undefined], ["U2", "pass", 0.108, "U2.4"]]],
            ["+3V3", [["U1", "fail", -0.0049, "U1.7"]]],
        ]);
        // a converter draws what the run found, a load what the setup says
        expect(model.rails[0].loads.map((load) => load.currentA)).toEqual([0.61, 0.1]);
        expect(model.rails[0].worst?.part).toBe("U5");
    });

    it("sums rails and inputs", () => {
        expect(model.rails.map((rail) => [rail.net, rail.currentA, rail.copperLossW])).toEqual([["+12V", 0.8, 0.01], ["+3V3", 2, 0.03]]);
        expect(model.inputs).toEqual([{ source: "j1", component: "J1", rail: "12v", currentA: 0.8, powerW: 9.600000000000001 }]);
        expect(model.returns).toEqual([{ net: "GND", copperLossW: 0.01, maxJ: 2e7 }]);
    });

    it("has nothing to list for a run without a summary", () => {
        const empty = buildResultsModel({ ...result, summary: undefined }, setup(), "dc");
        expect([empty.checks.loads, empty.rails.flatMap((rail) => rail.loads)]).toEqual([[], []]);
    });

    it("hints to check currents when a load loses at least 20% of its rail voltage", () => {
        expect(largeDropHint(model, model.rails[1].loads[0])).toBeNull();
        const huge = structuredClone(result);
        huge.summary!.checks!.loads[2].drop_v = 1.65; // 50% of 3.3 V
        huge.summary!.checks!.loads[2].voltage_v = 1.65;
        const bigModel = buildResultsModel(huge, setup(), "dc");
        const hint = largeDropHint(bigModel, bigModel.rails[0].loads[0]);
        expect(hint?.load.id).toBe("u1");
        expect(hint?.rail.id).toBe("3v3");
        expect(hint?.share).toBeCloseTo(0.5, 4);
    });
});
