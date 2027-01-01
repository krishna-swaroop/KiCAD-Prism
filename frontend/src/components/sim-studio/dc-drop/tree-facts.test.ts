import { describe, expect, it } from "vitest";

import { withDerating, withModel, withModelSource } from "../pi/site-models";
import { loadTarget } from "../pi/pi-result";
import type { MissingFact, PiAcAnalysis, SetupReadiness, SimSetup } from "../types";
import type { PrismSemanticIndex } from "@/types/prism-selection";

import { BoardIndex } from "./board-index";
import { acceptProposal, elementFor, gapsByNode, isProposal, missingFor, missingKeys } from "./readiness";
import { convectionOf, draftOf, newEnvironment, padRefs, putEnvironment, regionOf, regionText, withEnvironment } from "./thermal-model";
import { factAt, isSteady, withFact, withFacts, withoutFacts, withSourceOf, withSteadyCurrent } from "./tree-facts";

const CHECK: PiAcAnalysis = { id: "z-3v3", kind: "pi-ac", rails: ["3v3"], loads: [{ id: "u7", part: "U7", rail: "3v3" }] };

function setup(): SimSetup {
    return {
        schema: "prism.sim.setup", version: "a0", name: "t", bundle: { board_id: "main" }, materials: { slices: {} }, components: {},
        rails: [{ id: "3v3", net: "main:+3V3", voltage_v: 3.3 }], terminals: [], sources: [], converters: [], probes: [],
        loads: [{ id: "u7", rail: "3v3", terminal: "t", current_a: 1, distribution: "uniform", component: "main:U7" }],
        analyses: [{ id: "dc", kind: "dc-drop", rails: ["3v3"] }, CHECK],
    };
}

function board(): BoardIndex {
    const pads = [["C1", "1", "+3V3"], ["C1", "2", "GND"], ["C2", "1", "+3V3"], ["C2", "2", "GND"], ["C3", "1", "+3V3"], ["C3", "2", "GND"],
        ["C4", "1", "+3V3"], ["C4", "2", "GND"], ["C5", "1", "+3V3"], ["C5", "2", "SW"], ["H1", "1", "GND"]];
    const parts: Record<string, { value: string; fields?: Record<string, string> }> = {
        C1: { value: "100nF" }, C2: { value: "100nF" }, C3: { value: "10uF" }, C4: { value: "10uF", fields: { kicad_dnp: "yes" } }, C5: { value: "1nF" }, H1: { value: "Hole" },
    };
    return new BoardIndex({
        components: Object.entries(parts).map(([reference, part]) => ({ componentUid: reference, reference, pcbRefs: [{}], footprint: "0402", ...part })),
        terminals: pads.map(([reference, pin, netName]) => ({ terminalUid: `${reference}.${pin}`, componentUid: reference, reference, pin, netName, pcbPadUuid: "p" })),
    } as unknown as PrismSemanticIndex);
}

const fact = (over: Partial<MissingFact>): MissingFact => ({
    key: "k", path: "/k", node: "board", title: "", message: "", why: "", fields: [], patch: [], refs: [], needed_for: [], ...over,
});

describe("facts by key", () => {
    it("writes a value with its source, and removes both", () => {
        let next = withFact(setup(), "rails/3v3/limits/ripple_pct", 2, { source: "datasheet" });
        next = withFact(next, "part_facts/main:U7/max_junction_c", 105);
        next = withFact(next, "limits/board_c", 85);
        expect([factAt(next, "rails/3v3/limits/ripple_pct"), next.part_facts, next.limits]).toEqual([2, { "main:U7": { max_junction_c: 105 } }, { board_c: 85 }]);
        expect(next.provenance?.["rails/3v3/limits/ripple_pct"]).toEqual({ source: "datasheet" });
        for (const key of ["rails/3v3/limits/ripple_pct", "part_facts/main:U7/max_junction_c", "limits/board_c"]) next = withFact(next, key, undefined);
        expect(next).toEqual(setup());
    });

    it("holds a current that does not change as a source without a step", () => {
        const key = "loads/u7/step";
        expect(isSteady(setup(), key)).toBe(false);
        const stepping = withFact(setup(), key, { amplitude_a: 1, rise_time_s: 1e-9 });
        const steady = withSourceOf(withSteadyCurrent(stepping, key), [key], { source: "datasheet" });
        expect([isSteady(stepping, key), isSteady(steady, key), factAt(steady, key), steady.provenance]).toEqual([false, true, undefined, { [key]: { source: "datasheet" } }]);
        expect(withFact(steady, key, undefined)).toEqual(setup());
    });

    it("refuses an element that is not there", () => {
        expect(() => withFact(setup(), "loads/gone/current_a", 1)).toThrow("loads/gone");
    });

    it("sets like parts together, and a source only where there is a value", () => {
        const keys = ["part_facts/main:C1/max_voltage_v", "part_facts/main:C2/max_voltage_v"];
        const next = withSourceOf(withFacts(setup(), keys, 16), [...keys, "part_facts/main:C3/max_voltage_v"], { source: "datasheet" });
        expect(next.provenance).toEqual({ [keys[0]]: { source: "datasheet" }, [keys[1]]: { source: "datasheet" } });
        expect(withoutFacts(next, "part_facts/main:C1/").provenance).toEqual({ [keys[1]]: { source: "datasheet" } });
    });
});

describe("readiness report", () => {
    const step = fact({ key: "loads/u7/step", node: "load:u7", patch: [{ op: "add", path: "/loads/0/step", value: { amplitude_a: null, rise_time_s: null } }],
        needed_for: [{ question: "impedance", need: "verdict" }, { question: "droop", need: "answer" }] });
    const heat = fact({ key: "part_facts/main:J1/dissipation_w", node: "load:j1", needed_for: [{ question: "thermal", need: "answer" }], refs: ["main:J1"], patch: [
        { op: "add", path: "/part_facts/main:J1/dissipation_w", value: 0 },
        { op: "add", path: "/provenance/part_facts~1main:J1~1dissipation_w", value: { source: null } },
    ] });
    const rated = fact({ key: "part_facts/main:C1/max_voltage_v", node: "rail:3v3", refs: ["main:C1", "main:C2"], needed_for: [{ question: "decoupling", need: "accuracy" }],
        patch: [{ op: "add", path: "/part_facts/main:C1/max_voltage_v", value: null }] });
    const report: SetupReadiness = {
        setup_id: "s", revision: 1, etag: "e", questions: [], missing: [rated, step, heat], unconfirmed: [],
        prepare: [{ op: "add", path: "/part_facts", value: {} }, { op: "add", path: "/part_facts/main:J1", value: {} }, { op: "add", path: "/provenance", value: {} }],
    };

    it("puts what stops a question first and marks elements that lack a real answer", () => {
        expect(missingFor(report, null).map((item) => item.key)).toEqual([step.key, heat.key, rated.key]);
        expect(missingFor(report, "impedance")).toEqual([step]);
        expect([...gapsByNode(report)]).toEqual([["load:u7", 1], ["load:j1", 1]]);
        expect(missingKeys(report)).toContain("part_facts/main:C2/max_voltage_v");
    });

    it("applies a complete proposal as the user's, and asks for the rest", () => {
        expect([heat, step, rated].map(isProposal)).toEqual([true, false, false]);
        const next = acceptProposal(setup(), report, heat);
        expect(next.part_facts).toEqual({ "main:J1": { dissipation_w: 0 } });
        expect(next.provenance).toEqual({ "part_facts/main:J1/dissipation_w": { source: "user" } });
        const kept = withFact(setup(), "part_facts/main:U7/dissipation_w", 1);
        expect(acceptProposal(kept, report, heat).part_facts).toEqual({ "main:U7": { dissipation_w: 1 }, "main:J1": { dissipation_w: 0 } });
    });

    it("names the element a fact needs on the canvas", () => {
        expect(elementFor(fact({ path: "/rails/-", refs: ["main:VBUS"] }))).toEqual({ kind: "rail", net: "VBUS" });
        expect(elementFor(fact({ path: "/loads/-", node: "rail:3v3" }))).toEqual({ kind: "load", rail: "3v3" });
        expect(elementFor(step)).toBeNull();
    });
});

describe("capacitors on a rail", () => {
    it("groups the fitted ones to ground by value and footprint", () => {
        expect(board().capacitorsOn("+3V3").map((group) => [group.value, group.parts])).toEqual([["100nF", ["C1", "C2"]], ["10uF", ["C3"]]]);
    });

    it("keeps each part's derating when a model is replaced", () => {
        const model = (c: number) => ({ kind: "capacitor", ac: { kind: "rlc", capacitance_f: c, esr_ohm: 0.01, esl_h: 1e-10 } });
        let next = withModel(setup(), ["main:C1", "main:C2"], model(1e-7));
        next = withDerating(next, ["main:C1"], { dc_bias: [{ v: 3.3, c_ratio: 0.8 }] });
        next = withModel(next, ["main:C1", "main:C2"], model(2e-7));
        expect(next.components["main:C1"].model).toEqual({ ...model(2e-7), derating: { dc_bias: [{ v: 3.3, c_ratio: 0.8 }] } });
        expect(next.components["main:C2"].model).toEqual(model(2e-7));
        expect(withDerating(next, ["main:C1"], { dc_bias: [] }).components["main:C1"].model).toEqual(model(2e-7));
        expect(withModelSource(next, ["main:C2", "main:C3"], "ignored").components["main:C3"]).toEqual({ source: "ignored" });
        expect(withModelSource(next, ["main:C3"], "assumed").components).not.toHaveProperty("main:C3");
        expect(withModel(next, ["main:C1", "main:C2"], null).components).toEqual({});
    });
});

describe("a load's target", () => {
    it("follows from the ripple limit and the step, unless the load has its own", () => {
        expect(loadTarget(setup(), CHECK, "u7")).toBeNull();
        let next = withFact(setup(), "rails/3v3/limits/ripple_pct", 2);
        next = withFact(next, "loads/u7/step", { amplitude_a: 2, rise_time_s: 1e-8 });
        const target = loadTarget(next, CHECK, "u7");
        expect(target).toMatchObject({ kind: "flat", port: "u7" });
        expect(target?.kind === "flat" && [target.z_ohm, target.band?.f_max_hz]).toEqual([expect.closeTo(0.033, 9), expect.closeTo(35e6, 0)]);
        const own = { id: "mine", port: "u7", kind: "flat" as const, z_ohm: 0.01 };
        expect(loadTarget({ ...next, targets: [own] }, { ...CHECK, loads: [{ ...CHECK.loads[0], target: "mine" }] }, "u7")).toBe(own);
    });

    it("follows from a converter's input step, together with the loads of the same part", () => {
        let next = withFact(setup(), "rails/3v3/limits/ripple_pct", 2);
        next = { ...next, converters: [{ id: "u9", component: "main:U9", input_rail: "3v3", input_terminal: "t", output_source: "s", input_step: { amplitude_a: 1, rise_time_s: 1e-5 } }] };
        const check = { ...CHECK, loads: [{ id: "u9", part: "U9", rail: "3v3" }] };
        const own = loadTarget(next, check, "u9");
        expect(own?.kind === "flat" && [own.z_ohm, own.band?.f_max_hz]).toEqual([expect.closeTo(0.066, 9), expect.closeTo(35e3, 3)]);
        next = { ...next, loads: [...next.loads, { ...next.loads[0], id: "u9-core", component: "main:U9", step: { amplitude_a: 1, rise_time_s: 1e-6 } }] };
        const both = loadTarget(next, check, "u9");
        expect(both?.kind === "flat" && [both.z_ohm, both.band?.f_max_hz]).toEqual([expect.closeTo(0.033, 9), expect.closeTo(35e4, 2)]);
    });
});

describe("surroundings", () => {
    it("are only written once a face's cooling is complete", () => {
        expect([{}, { cooling: "upright" as const }, { cooling: "forced" as const, amount: 2 }, { cooling: "fixed" as const }].map(convectionOf)).toEqual([null, null, null, null]);
        for (const convection of [{ kind: "none" }, { kind: "fixed", h_w_per_m2k: 8 }, { kind: "natural", orientation: "horizontal" },
            { kind: "natural", orientation: "vertical", up: "+y" }, { kind: "forced", air_speed_m_per_s: 2, direction: "-x" }] as const) {
            expect(convectionOf(draftOf(convection))).toEqual(convection);
        }
    });

    it("lose their airflow in vacuum", () => {
        const air = putEnvironment(setup(), newEnvironment("air", 25, { kind: "fixed", h_w_per_m2k: 8 }));
        expect(air.provenance).toEqual({ thermal_environment: { source: "user" } });
        const space = withEnvironment(air, (value) => ({ ...value, medium: "vacuum" }));
        expect(space.thermal_environment).toMatchObject({ top: { convection: { kind: "none" } }, bottom: { convection: { kind: "none" } } });
        expect(air.thermal_environment?.top.convection.kind).toBe("fixed");
    });

    it("name real parts and pads only", () => {
        const region = regionOf("H1, C1.2", board());
        expect(region).toEqual({ components: ["main:H1"], pads: ["main:C1.2"] });
        expect(regionText(region)).toBe("H1, C1.2");
        expect(() => regionOf("H9", board())).toThrow("H9 is not a part or pad");
        expect(() => regionOf(" ", board())).toThrow("Name a part");
        expect(padRefs("C1", "1 2", board())).toEqual(["main:C1.1", "main:C1.2"]);
        expect(() => padRefs("C1", "3", board())).toThrow("no pad 3");
    });
});
