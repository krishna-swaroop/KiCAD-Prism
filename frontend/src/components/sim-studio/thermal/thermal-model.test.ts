import { describe, expect, it } from "vitest";

import thermal from "../suite/fixtures/thermal.json";
import { layerName } from "../suite/quantities";
import type { SimSetup } from "../types";

import { boardVerdict, hotSpots, partRows, partsVerdict, type ThermalResult } from "./thermal-model";

const result = thermal as unknown as ThermalResult;
const setup = { part_facts: { "main:U1": { max_junction_c: 105 } }, limits: { board_c: 70 } } as unknown as SimSetup;

describe("thermal results", () => {
    it("show a part nothing judged before one that passes, with the limits it was held to", () => {
        const rows = partRows(result.summary, setup);
        expect(rows.map((row) => [row.name, row.verdict])).toEqual([["R12", "unjudged"], ["U1", "pass"]]);
        expect(rows[1]).toMatchObject({ junctionC: 71.5, junctionLimitC: 105, caseLimitC: undefined, marginK: 33.5 });
        expect(partsVerdict(rows)).toEqual({ passing: 1, verdict: "unjudged" });
        expect(partsVerdict([])).toEqual({ passing: 0, verdict: "unjudged" });
    });

    it("lead with a part that fails", () => {
        const failing = { ...result.summary, components: [...result.summary.components, { component: "main:U5", verdict: "fail" as const }] };
        const rows = partRows(failing as typeof result.summary, null);
        expect(rows[0].name).toBe("U5");
        expect(partsVerdict(rows).verdict).toBe("fail");
    });

    it("judge the board only against a stated limit", () => {
        expect(boardVerdict(result.summary, setup)).toEqual({ limitC: 70, verdict: "fail" });
        expect(boardVerdict(result.summary, null).verdict).toBe("unjudged");
    });

    it("list hot spots by layer name", () => {
        expect(hotSpots(result).map((spot) => layerName(spot.slice_key))).toEqual(["F.Cu"]);
        expect(hotSpots({ ...result, fields: undefined })).toEqual([]);
        expect(["copper.back", "copper.in2", "dielectric.1", undefined].map(layerName)).toEqual(["B.Cu", "In2.Cu", "dielectric.1", "?"]);
    });
});
