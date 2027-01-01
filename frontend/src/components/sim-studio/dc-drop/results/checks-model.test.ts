import { describe, expect, it } from "vitest";

import checksFixture from "../../suite/fixtures/dc-checks.json";
import type { DcChecks } from "../../suite/summaries";
import type { SimSetup } from "../../types";

import { budgetRows, checkMarkers, markOf, orderedLoads, partOfLoad, spotId, viaId } from "./checks-model";

const checks = checksFixture as unknown as DcChecks;

describe("DC drop checks", () => {
    it("order loads by verdict, then by how much of the limit they use", () => {
        expect(orderedLoads(checks.loads).map((item) => item.load)).toEqual(["ic1-core", "u4", "ic1-io", "u8"]);
        const failing = checks.loads.map((item) => (item.load === "u8" ? { ...item, verdict: "fail" as const } : item.load === "u4" ? { ...item, verdict: "unjudged" as const } : item));
        expect(orderedLoads(failing).map((item) => item.load).slice(0, 2)).toEqual(["u8", "u4"]);
    });

    it("name the part of a load, also when a converter is the load", () => {
        const setup = { loads: [{ id: "ic1-io", component: "main:IC1" }], converters: [{ id: "u4", component: "main:U4" }] } as unknown as SimSetup;
        expect(["ic1-io", "u4", "gone"].map((id) => partOfLoad(setup, id))).toEqual(["IC1", "U4", undefined]);
    });

    it("split a rail's drop by layer and vias, supply before return, losing none", () => {
        const budget = checks.budgets.find((item) => item.rail === "3v3")!;
        const rows = budgetRows(budget);
        expect(rows[0].label).toBe("Copper on In2.Cu");
        expect(rows.filter((row) => row.label.startsWith("Vias")).length).toBeLessThanOrEqual(2);
        const firstReturn = rows.findIndex((row) => row.path === "return");
        expect(rows.slice(firstReturn).every((row) => row.path === "return")).toBe(true);
        const sum = (values: number[]) => values.reduce((a, b) => a + b, 0);
        expect(sum(rows.map((row) => row.share))).toBeCloseTo(sum(budget.items.map((item) => item.share)), 9);
    });

    it("mark hot spots, and a via only when it fails or is selected", () => {
        expect(checkMarkers(checks, null, null).map((item) => [item.id, item.tone])).toEqual([[spotId(0), "bad"]]);
        const via = viaId(checks.vias[0].operation_index);
        expect(checkMarkers(checks, "no such net", null)).toEqual([]);
        expect(checkMarkers(checks, null, via).map((item) => item.id)).toEqual([spotId(0), via]);
    });

    it("find the mark a finding is about", () => {
        const hot = checks.findings.find((item) => item.severity === "fail")!;
        expect(markOf(checks, hot)).toBe(spotId(0));
        expect(markOf(checks, { objects: [`main:hole-${checks.vias[1].operation_index}`] })).toBe(viaId(checks.vias[1].operation_index));
        expect(markOf(checks, { objects: ["main:IC1.G6"] })).toBeNull();
    });
});
