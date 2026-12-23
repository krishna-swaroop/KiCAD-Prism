import { describe, expect, it } from "vitest";

import loops from "../suite/fixtures/converter-loops.json";
import type { Finding } from "../suite/summaries";
import type { SimSetup } from "../types";

import { densityPath, findingsOf, loopRows, mainCapacitor, mainLayer, pathOf, shareAt, shareColumns, viasOf, type LoopResult } from "./loop-model";

/** Two of the loops solved on a real board. */
const result = loops as unknown as LoopResult;
const partOf = (id: string) => result.summary.converters!.find((item) => item.converter === id)!.parts[0].component;
const setup = {
    converters: [
        { id: "u3", component: partOf("u3"), kind: "switching" }, { id: "u8", component: partOf("u8"), kind: "switching" },
        { id: "u5", component: "main:U5", kind: "switching" }, { id: "ldo", component: "main:U6", kind: "linear" },
    ],
} as unknown as SimSetup;
const rows = loopRows(result.summary, setup);
const u3 = rows.find((row) => row.id === "u3")!;
const finding = (kind: string, objects: string[]): Finding => ({ check: "layout", kind, severity: "warn", text: kind, objects, fixes: [] }) as unknown as Finding;

describe("converter loops", () => {
    it("list the largest loop first and a switching converter without a loop last", () => {
        expect(rows).toHaveLength(3);
        expect(rows[0].inductanceH).toBeGreaterThan(rows[1].inductanceH!);
        expect(rows[2]).toEqual({ id: "u5", converter: "u5", name: "U5", loop: null });
        expect(mainCapacitor(rows[2])).toBeNull();
    });

    it("name the further phases of a converter", () => {
        const [first] = result.summary.converters!;
        const second = { ...first, loop: `${first.converter}-2` };
        const names = loopRows({ ...result.summary, converters: [first, second] }, setup).filter((row) => row.loop).map((row) => row.name);
        expect(names.sort()).toEqual(["U3", "U3 phase 2"]);
    });

    it("say which capacitor carries the current and what the loop is without it", () => {
        const main = mainCapacitor(u3)!;
        expect(main.component).toBe("main:C173");
        expect(Math.round(main.percent)).toBe(80);
        expect(main.growth).toBeCloseTo(0.77, 1);
    });

    it("give the shares from the switching frequency up, never at 0 Hz", () => {
        const columns = shareColumns(u3.loop!);
        expect(columns).toHaveLength(3);
        expect(columns[0]).toBe(u3.loop!.field_f_hz);
        for (const f of columns) {
            expect(u3.loop!.capacitors.reduce((sum, item) => sum + shareAt(item, f)!, 0)).toBeCloseTo(100, 0);
        }
        expect(shareAt(u3.loop!.capacitors[0], 1)).toBeUndefined();
    });

    it("keep a finding with its converter, and one about capacitors with their loop", () => {
        const own = finding("far-capacitor", [partOf("u3"), "main:C999"]);
        const other = finding("no-return-plane", [partOf("u8")]);
        const idle = finding("idle-capacitor", ["main:C172"]);
        expect(findingsOf({ ...result.summary, findings: [own, other, idle] }, u3, setup)).toEqual([own, idle]);
        expect(findingsOf(result.summary, u3, setup)).toEqual([]);
    });

    it("take the loop's own route and current density", () => {
        expect(mainLayer(pathOf(result, "u3"))).toBe("copper.front");
        expect(viasOf(result, "u3")).toEqual([]);
        expect(densityPath(result, u3.loop)).toMatch(/\/u3\//);
        expect(densityPath(result, null)).toBeNull();
        expect(mainLayer([])).toBeUndefined();
    });
});
