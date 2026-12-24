import { describe, expect, it } from "vitest";

import thermal from "../suite/fixtures/thermal.json";
import { layerName } from "../suite/quantities";
import type { SimSetup } from "../types";

import { spread } from "./time-chart";
import { curvesOf, decisive, findingsOf, heatShares, hotSpots, partRows, phaseSpans, verdictOf, type PartRow, type ThermalResult } from "./thermal-model";

const result = thermal as unknown as ThermalResult;
const setup = { part_facts: { "main:U1": { max_junction_c: 105 } }, limits: { board_c: 70 } } as unknown as SimSetup;

describe("thermal results", () => {
    it("show a part nothing judged before one that passes, with the limits it was held to", () => {
        const rows = partRows(result.summary, setup);
        expect(rows.map((row) => [row.name, row.verdict])).toEqual([["R12", "unjudged"], ["U1", "pass"]]);
        expect(rows[1]).toMatchObject({ junctionC: 71.5, junctionLimitC: 105, caseLimitC: undefined, marginK: 33.5 });
        expect(verdictOf(rows, "pass")).toEqual({ over: 0, verdict: "unjudged" });
        expect(verdictOf([], "fail")).toEqual({ over: 1, verdict: "fail" });
    });

    it("judge a part by the temperature nearest its limit", () => {
        const part = (facts: Partial<PartRow>): PartRow => ({ component: "main:U1", name: "U1", verdict: "pass", ...facts });
        expect(decisive(part({ junctionC: 90, junctionLimitC: 125, caseC: 80, caseLimitC: 85, boardC: 70 }))).toEqual({ node: "case", valueC: 80, limitC: 85 });
        expect(decisive(part({ junctionC: 90, boardC: 70 }))).toEqual({ node: "junction", valueC: 90, limitC: undefined });
        expect(decisive(part({ junctionLimitC: 125, boardC: 70 }))).toEqual({ node: "board", valueC: 70, limitC: 125 });
    });

    it("lead with a part that fails", () => {
        const failing = { ...result.summary, components: [...result.summary.components, { component: "main:U5", verdict: "fail" as const }] };
        const rows = partRows(failing as typeof result.summary, null);
        expect(rows[0].name).toBe("U5");
        expect(verdictOf(rows, "pass")).toEqual({ over: 1, verdict: "fail" });
    });

    it("say what heats a part, its own heat by name and small shares together", () => {
        const heated = heatShares(result.summary, "main:U1")!;
        expect(heated.riseK).toBe(46.5);
        expect(heated.shares.map((item) => [item.name, item.riseK])).toEqual([["Its own heat", 43.89], ["Copper loss", 2.31], ["Mounts and heatsinks", 0.3]]);
        expect(heatShares(result.summary, "main:U9")).toBeNull();
    });

    it("leave out the findings the list of parts shows, and those of the other view", () => {
        const kinds = ["part-too-hot", "part-too-hot-over-time", "load-fails-hot", "cycle-not-settled", "heat-unknown"];
        const summary = { ...result.summary, findings: kinds.map((kind) => ({ kind })) } as unknown as typeof result.summary;
        expect(findingsOf(summary, false).map((item) => item.kind)).toEqual(["load-fails-hot", "heat-unknown"]);
        expect(findingsOf(summary, true).map((item) => item.kind)).toEqual(["cycle-not-settled", "heat-unknown"]);
    });

    it("judge parts over time by their peaks", () => {
        const [row] = partRows(result.summary, setup, result.summary.over_time!.components);
        expect(row).toMatchObject({ name: "U1", verdict: "fail", junctionC: 108.1, junctionLimitC: 105, atS: 330, overFromS: 26.4, powerW: undefined });
    });

    it("read every part's temperatures through the phases beside the board's", () => {
        const series = (id: string, refs: string[], values: number[]) => ({ discretization: "series", id, refs, axes: [{ name: "time", values: [0, 10] }], values: { type: "real", values } });
        const timed = { ...result, fields: [
            series("over-time.board", ["board"], [25, 40]), series("over-time.0.board", ["main:U1", "board"], [25, 38]), series("over-time.0.junction", ["main:U1", "junction"], [25, 60]),
        ] } as unknown as ThermalResult;
        const curves = curvesOf(timed)!;
        expect([curves.t, curves.board]).toEqual([[0, 10], [25, 40]]);
        expect(curves.parts.get("main:U1")).toEqual({ board: [25, 38], junction: [25, 60] });
        expect(curvesOf(result)).toBeNull();
    });

    it("lay repeated phases end to end", () => {
        const phases = [{ id: "on", duration_s: 30 }, { id: "rest", duration_s: 120 }];
        expect(phaseSpans({ phases, repeat: 2 })).toEqual([
            { id: "on", from: 0, to: 30 }, { id: "rest", from: 30, to: 150 }, { id: "on", from: 150, to: 180 }, { id: "rest", from: 180, to: 300 },
        ]);
        expect(phaseSpans(undefined)).toEqual([]);
    });

    it("list hot spots by layer name", () => {
        expect(hotSpots(result).map((spot) => layerName(spot.slice_key))).toEqual(["F.Cu"]);
        expect(hotSpots({ ...result, fields: undefined })).toEqual([]);
        expect(["copper.back", "copper.in2", "dielectric.1", undefined].map(layerName)).toEqual(["B.Cu", "In2.Cu", "dielectric.1", "?"]);
    });
});

describe("names at the ends of lines", () => {
    it("stay where they are wanted when there is room", () => {
        expect(spread([10, 40, 90], 0, 100)).toEqual([10, 40, 90]);
    });

    it("move apart around where they meet, and stay inside the plot", () => {
        expect(spread([50, 50, 50], 0, 100)).toEqual([36, 50, 64]);
        expect(spread([96, 98], 0, 100)).toEqual([86, 100]);
        expect(spread([2, 3, 30], 0, 100)).toEqual([0, 14, 30]);
    });
});
