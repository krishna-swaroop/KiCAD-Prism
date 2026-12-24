import { describe, expect, it } from "vitest";

import type { SimSetup } from "../types";

import { checkLines } from "./check-state";
import { checksByNode, elementOfFact, groupAssumptions, marginText, outdatedRuns, railName, runAllText, targetOf, valueText, type SignoffCheck, type SignoffReport } from "./signoff-model";

const setup = {
    rails: [{ id: "3v3" }, { id: "1v1" }],
    loads: [{ id: "u1-3v3", rail: "3v3", component: "main:U1" }],
    converters: [{ id: "u3-1v1", component: "main:U3", output_source: "u3-out" }],
    sources: [{ id: "u3-out", rail: "1v1" }, { id: "j1", rail: "3v3" }],
    analyses: [
        { id: "dc", kind: "dc-drop", rails: ["3v3", "1v1"] },
        { id: "z-3v3", kind: "pi-ac", rails: ["3v3"] },
        { id: "caps-3v3", kind: "decoupling", impedance: "z-3v3" },
    ],
} as unknown as SimSetup;
const check = (fields: Partial<SignoffCheck>): SignoffCheck => ({ question: "impedance", state: "pass", missing: [], ...fields });

describe("sign-off model", () => {
    it("calls a run out of date only when what it read has changed", () => {
        const ran = (analysis_id: string, state: "done" | "stale", changed: string[]) => ({ analysis_id, question: "impedance" as const, rails: ["3v3"], state, run_id: `run_${analysis_id}`, revision: 1, changed });
        const report = { analyses: [ran("a", "done", []), ran("b", "stale", ["C4 model"])] } as unknown as SignoffReport;
        expect([...outdatedRuns(report)]).toEqual([["run_b", ["C4 model"]]]);
        expect(outdatedRuns(null).size).toBe(0);
    });

    it("opens each check on its tab, rail and run", () => {
        expect(targetOf(setup, check({ question: "dc-drop", run_id: "run_1" }), "3v3")).toEqual({ tab: "results", rail: null, run: "run_1" });
        expect(targetOf(setup, check({ analysis_id: "z-3v3" }), "3v3")).toEqual({ tab: "impedance", rail: "z-3v3", run: null });
        expect(targetOf(setup, check({ question: "decoupling", analysis_id: "caps-3v3" }), "3v3").rail).toBe("z-3v3");
        expect(targetOf(setup, check({ question: "droop" }), "3v3")).toEqual({ tab: "droop", rail: "z-3v3", run: null });
        expect(targetOf(setup, check({ question: "thermal" })).tab).toBe("thermal");
        expect(targetOf(setup, check({ question: "converter-layout" }), "3v3")).toEqual({ tab: "converter-layout", rail: null, run: null });
    });

    it("leaves out the questions that do not apply", () => {
        const report = { rows: [{ node: "rail:3v3", checks: [check({}), check({ question: "droop", state: "off" })] }] } as unknown as SignoffReport;
        expect(checksByNode(report).get("rail:3v3")?.map((item) => item.question)).toEqual(["impedance"]);
        expect(checksByNode(null).size).toBe(0);
    });

    it("finds the element that holds a fact", () => {
        expect(elementOfFact(setup, "rails/3v3/tolerance_pct")).toBe("rail:3v3");
        expect(elementOfFact(setup, "sources/u3-out/pins")).toBe("converter:u3-1v1");
        expect(elementOfFact(setup, "sources/j1/pins")).toBe("source:j1");
        expect(elementOfFact(setup, "terminals/u3-1v1/reference")).toBe("converter:u3-1v1");
        expect(elementOfFact(setup, "part_facts/main:U1/thermal")).toBe("load:u1-3v3");
        expect(elementOfFact(setup, "part_facts/main:C9/max_voltage_v")).toBeNull();
        expect(elementOfFact(setup, "limits/board_c")).toBe("board");
    });

    it("says a check in words", () => {
        expect(checkLines(check({ state: "fail", margin: { value: -15.8, unit: "dB", of: "U1" }, reason: "Over the target at 80 MHz" })))
            .toEqual(["Impedance: fail", "Worst margin −15.8 dB (U1)", "Over the target at 80 MHz"]);
        expect(marginText({ value: 0.048, unit: "V" })).toMatch(/^\+48/);
        expect(marginText({ value: 12, unit: "K" })).toBe("+12 °C");
        expect(valueText({ amplitude_a: 2, rise_time_s: 1e-8 }, "loads/u1/step")).toBe("amplitude 2 A, rise time 10 ns");
        expect(valueText(5, "rails/3v3/tolerance_pct")).toBe("5 %");
        expect(valueText({ kind: "vacuum", ambient_c: 40 }, "thermal_environment")).toBe("kind vacuum, ambient 40 °C");
    });

    it("lists the same assumption of many parts once", () => {
        const cap = (ref: string, esr_ohm: number) => ({
            key: `components/main:${ref}/model`, label: `${ref} model`, value: { kind: "rlc", esr_ohm }, questions: ["impedance" as const], analyses: ["z"],
        });
        const groups = groupAssumptions([cap("C10", 0.02), cap("C2", 0.02), cap("C3", 0.01), cap("C4", 0.02), cap("C5", 0.02), cap("C6", 0.02)]);
        expect(groups.map(({ label, value, items }) => [label, value, items.length])).toEqual([
            ["C2, C4, C5, C6 +1 model", "esr 20 mΩ", 5], ["C3 model", "esr 10 mΩ", 1],
        ]);
    });

    it("calls a rail by its net", () => {
        const rows = [{ kind: "rail", id: "3v3", label: "/power/+3V3" }] as SignoffReport["rows"];
        expect(railName({ rows }, "3v3")).toBe("+3V3");
        expect(railName({ rows }, "gone")).toBe("gone");
    });

    it("sums up a Run all", () => {
        const item = { analysis_id: "dc", question: "dc-drop" as const, rails: [], run_id: "r", reason: "", missing: [] };
        const result = { setup_id: "s", revision: 1, started: [item], skipped: [item, item], current: [] };
        expect(runAllText(result)).toBe("1 started, 2 skipped.");
        expect(runAllText({ ...result, started: [], skipped: [] })).toBe("Everything is up to date.");
    });
});
