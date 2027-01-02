import { describe, expect, it } from "vitest";

import type { MissingFact, SetupReadiness, SetupWarning, SimSetup } from "../types";

import { answers, confirmedWarningsForNode, gapsByNode, groupsOf, inlineFields, inlineValues, subjectOf, warningsByNode, warningsForNode, withAnswers, withFactRestored, withTypical, withWarningConfirmed, withWarningFix, withWarningWithdrawn } from "./readiness";

const setup = {
    rails: [{ id: "3v3", net: "main:/power/+3V3", voltage_v: 3.3 }],
    sources: [{ id: "u3-out", rail: "3v3" }],
    converters: [{ id: "u3-3v3", component: "main:U3", output_source: "u3-out" }],
    loads: [{ id: "u2-3v3", component: "main:U2", rail: "3v3", current_a: 0 }, { id: "u10-3v3", component: "main:U10", rail: "3v3", current_a: 0 }],
} as unknown as SimSetup;

const fact = (key: string, fields: MissingFact["fields"], value: unknown, extra: Partial<MissingFact> = {}): MissingFact => ({
    key, path: `/${key}`, node: "board", title: "Fact", message: "", why: "Because.", fields: [...fields, { name: "source", meaning: "", choices: ["user"] }],
    patch: [{ op: "add", path: `/x/${key.split("/").at(-1)}`, value }, { op: "add", path: "/provenance/x", value: { source: null } }], refs: [],
    needed_for: [{ question: "dc-drop", need: "answer" }], ...extra,
});
const amps = { name: "current_a", meaning: "", unit: "A" };
const current = (load: string) => fact(`loads/${load}/current_a`, [amps], null, { title: "Current" });
const step = fact("loads/u2-3v3/step", [{ name: "amplitude_a", meaning: "", unit: "A" }, { name: "rise_time_s", meaning: "", unit: "s" }],
    { amplitude_a: null, rise_time_s: null }, { title: "Current step", needed_for: [{ question: "droop", need: "verdict" }] });
const report = (missing: MissingFact[]) => ({ missing, parts: { "main:C1": { value: "1uF", count: 4 } } }) as unknown as SetupReadiness;

describe("the missing list", () => {
    it("asks a question once, with its parts in order and what stops a run first", () => {
        const groups = groupsOf(report([step, current("u10-3v3"), current("u2-3v3")]), null);
        expect(groups.map((group) => [group.title, group.need, group.facts.map((item) => item.key)])).toEqual([
            ["Current", "answer", ["loads/u2-3v3/current_a", "loads/u10-3v3/current_a"]], ["Current step", "verdict", ["loads/u2-3v3/step"]]]);
        expect(groupsOf(report([step, current("u2-3v3")]), "droop").map((group) => group.title)).toEqual(["Current step"]);
    });

    it("keeps an answered row in its place", () => {
        const groups = groupsOf(report([current("u10-3v3")]), null, [current("u2-3v3")]);
        expect(groups[0].facts.map((item) => item.key)).toEqual(["loads/u2-3v3/current_a", "loads/u10-3v3/current_a"]);
    });

    it("names parts and nets, not ids", () => {
        const empty = report([]);
        expect(subjectOf(current("u2-3v3"), setup, empty)).toEqual({ name: "U2", detail: "+3V3" });
        expect(subjectOf(fact("converters/u3-3v3/efficiency", [], null), setup, empty)).toEqual({ name: "U3", detail: "+3V3" });
        expect(subjectOf(fact("rails/3v3/tolerance_pct", [], null), setup, empty)).toEqual({ name: "+3V3" });
        const caps = fact("part_facts/main:C1/max_voltage_v", [], null, { refs: ["main:C1", "main:C2", "main:C3", "main:C4"] });
        expect(subjectOf(caps, setup, empty)).toEqual({ name: "C1, C2, C3 +1", detail: "1uF" });
    });

    it("types a few numbers in place, in the units people use", () => {
        expect(inlineFields(current("u2-3v3"))).toEqual([{ name: "current_a", label: "Current", unit: "A", scale: 1 }]);
        expect(inlineFields(step)?.map((field) => [field.label, field.unit])).toEqual([["Step", "A"], ["Rise time", "ns"]]);
        // A choice, a list and an element that does not exist yet have their own forms.
        expect(inlineFields(fact("thermal_environment", [{ name: "medium", meaning: "", choices: ["air"] }], { medium: null }))).toBeNull();
        expect(inlineFields(fact("library", [{ name: "part", meaning: "" }], [{ part: null }]))).toBeNull();
        expect(inlineFields({ ...current("u2-3v3"), patch: [{ op: "add", path: "/rails/-", value: { voltage_v: null } }] })).toBeNull();
    });

    it("writes one answer to every part it covers, with who said so", () => {
        const volts = { name: "max_voltage_v", meaning: "", unit: "V" };
        const caps = fact("part_facts/main:C1/max_voltage_v", [volts], null, { refs: ["main:C1", "main:C2"], patch: [
            { op: "add", path: "/part_facts/main:C1/max_voltage_v", value: null }, { op: "add", path: "/part_facts/main:C2/max_voltage_v", value: null }] });
        expect(inlineFields(caps)).toHaveLength(1);
        const next = withAnswers(setup, [caps], { max_voltage_v: 16 });
        expect(next.part_facts).toEqual({ "main:C1": { max_voltage_v: 16 }, "main:C2": { max_voltage_v: 16 } });
        expect(next.provenance?.["part_facts/main:C2/max_voltage_v"]).toEqual({ source: "user" });
        expect(inlineValues(caps, next)).toEqual({ max_voltage_v: 16 });
    });

    it("writes a part's model with the part, and typical values as assumed", () => {
        const model = { source: null, model: { kind: "capacitor", ac: { kind: "rlc", capacitance_f: 1e-6, esr_ohm: null, esl_h: null } } };
        const fields = [{ name: "esr_ohm", meaning: "", unit: "ohm" }, { name: "esl_h", meaning: "", unit: "H" }];
        const caps = fact("components/main:C1/model", fields, model, { refs: ["main:C1", "main:C2"], path: "/components/main:C1", typical: { esr_ohm: 0.02, esl_h: 3e-10 }, patch: [
            { op: "add", path: "/components/main:C1", value: model }, { op: "add", path: "/components/main:C2", value: model }] });
        const bare = { ...setup, components: {} } as SimSetup;
        expect(inlineFields(caps)?.map((field) => `${field.label} ${field.unit}`)).toEqual(["ESR mΩ", "ESL nH"]);
        const mine = withAnswers(bare, [caps], { esr_ohm: 0.01, esl_h: 2e-10 });
        expect(mine.components["main:C2"]).toEqual({ source: "override", model: { kind: "capacitor", ac: { kind: "rlc", capacitance_f: 1e-6, esr_ohm: 0.01, esl_h: 2e-10 } } });
        expect(inlineValues(caps, mine)).toMatchObject({ esr_ohm: 0.01, esl_h: 2e-10 });
        expect(withTypical(bare, [caps]).components["main:C1"].source).toBe("assumed");
    });

    it("leaves a placeholder current empty until someone says it is 0", () => {
        expect(inlineValues(current("u2-3v3"), setup)).toEqual({});
        expect(inlineValues(current("u2-3v3"), withAnswers(setup, [current("u2-3v3")], { current_a: 0 }))).toEqual({ current_a: 0 });
    });

    it("takes a step of 0 A as a steady current, without a rise time", () => {
        const fields = inlineFields(step)!;
        expect(answers(fields, { amplitude_a: 1 })).toBe(false);
        expect(answers(fields, { amplitude_a: 0 })).toBe(true);
        const next = withAnswers(setup, [step], { amplitude_a: 0 });
        expect(next.loads[0].step).toBeUndefined();
        expect(inlineValues(step, next)).toEqual({ amplitude_a: 0 });
        expect(withAnswers(setup, [step], { amplitude_a: 1, rise_time_s: 1e-7 }).loads[0].step).toEqual({ amplitude_a: 1, rise_time_s: 1e-7 });
    });

    it("tracks warnings separately from missing gaps, matches multi-node warnings, supports undo and withdraw", () => {
        const warning: SetupWarning = {
            key: "connector-heat/J2", code: "connector-heat", severity: "warning",
            node: "load:u2-3v3", nodes: ["load:u2-3v3", "load:u10-3v3"],
            fact_key: "part_facts/main:J2/dissipation_w", message: "J2 connector: 0.38 W counted as heat",
            fix: { label: "Set J2 heat to 0 W", fact_key: "part_facts/main:J2/dissipation_w", value: 0, source: "user" },
            confirmable: true, confirm_key: "confirmed/connector-heat/J2@1111aaaa",
        };
        const copper: SetupWarning = {
            key: "disconnected-copper/board", code: "disconnected-copper", severity: "error",
            node: "board", nodes: ["load:u2-3v3"],
            fact_key: "analyses", message: "Disconnected.", confirmable: false, confirm_key: null,
        };
        const withWarn = {
            ...report([]),
            warnings: [warning, copper],
            confirmed_warnings: [{
                key: "outlier-heat/U2", code: "outlier-heat", node: "load:u2-3v3", nodes: ["load:u2-3v3", "load:u10-3v3"],
                fact_key: "part_facts/main:U2/dissipation_w", message: "U2: 15 W", confirm_key: "confirmed/outlier-heat/U2@aaaa1111",
                note: "Heatsink", source: "user",
            }],
        } as unknown as SetupReadiness;

        // Warnings are not counted in missing gaps; they have their own per-node map covering every node in warning.nodes.
        expect(gapsByNode(withWarn).get("load:u2-3v3")).toBeUndefined();
        expect(warningsByNode(withWarn).get("load:u2-3v3")).toMatchObject({ count: 2, error: true });
        expect(warningsByNode(withWarn).get("load:u10-3v3")).toMatchObject({ count: 1, error: false });
        expect(warningsForNode(withWarn, "load:u10-3v3")).toEqual([warning]);
        expect(confirmedWarningsForNode(withWarn, "load:u10-3v3")).toHaveLength(1);

        const fixed = withWarningFix(setup, warning);
        expect(fixed.part_facts?.["main:J2"]?.dissipation_w).toBe(0);
        expect(fixed.provenance?.["part_facts/main:J2/dissipation_w"]).toEqual({ source: "user" });

        // Undo restores missing fact and clears provenance.
        const restored = withFactRestored(fixed, "part_facts/main:J2/dissipation_w", undefined, undefined);
        expect(restored.part_facts?.["main:J2"]).toBeUndefined();
        expect(restored.provenance?.["part_facts/main:J2/dissipation_w"]).toBeUndefined();

        // Blank note does nothing; non-empty note records confirmation under confirm_key and prunes stale digests.
        expect(withWarningConfirmed(setup, warning, "   ")).toBe(setup);
        const confirmed = withWarningConfirmed(setup, warning, "  On-board heater plug  ");
        expect(confirmed.provenance?.["confirmed/connector-heat/J2@1111aaaa"]).toEqual({ source: "user", note: "On-board heater plug" });

        const updatedWarning: SetupWarning = { ...warning, confirm_key: "confirmed/connector-heat/J2@2222bbbb" };
        const reconfirmed = withWarningConfirmed(confirmed, updatedWarning, "Updated rating");
        expect(reconfirmed.provenance?.["confirmed/connector-heat/J2@1111aaaa"]).toBeUndefined();
        expect(reconfirmed.provenance?.["confirmed/connector-heat/J2@2222bbbb"]).toEqual({ source: "user", note: "Updated rating" });

        // Withdraw clears the confirmation entry.
        const withdrawn = withWarningWithdrawn(reconfirmed, { key: warning.key, confirm_key: updatedWarning.confirm_key! });
        expect(withdrawn.provenance).toBeUndefined();

        // Non-confirmable warning is a no-op.
        expect(withWarningConfirmed(setup, copper, "ignore")).toBe(setup);
    });
});
