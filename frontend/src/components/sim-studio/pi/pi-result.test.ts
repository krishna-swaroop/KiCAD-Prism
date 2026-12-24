import { describe, expect, it } from "vitest";

import { closestFirst, latestRun, loadCurve, partEffects, targetCurve, type PiAcSummary, type PiResult } from "./pi-result";
import type { SimRun } from "../types";

const result: PiResult = {
    status: "succeeded",
    summary: {
        kind: "pi-ac", band: { f_min_hz: 1e5, f_max_hz: 1e8 }, extraction: { key: "k", cached: false, ports: 3 },
        loads: [{ id: "ld", part: "U1", rail: "r", target: "t", worst_margin_db: -2, worst_f_hz: 1e7, verdict: "fail" },
            { id: "aux", part: "U2", rail: "r" }],
        parts: [
            { part: "C1", site: "C1", derates: true, if_removed: [{ load: "ld", worst_margin_db: -5 }] },
            { part: "C2", site: "C2", if_removed: [{ load: "ld", worst_margin_db: -2.1 }] },
        ],
        modes: [], couplings: [], findings: [],
    },
    fields: [{ id: "z-ld", axes: [{ name: "frequency", values: [1, 2] }], values: { type: "complex", re: [3, 0], im: [4, 2] } }],
};

describe("pi-ac results", () => {
    it("reads a load's curve as |Z|", () => {
        expect(loadCurve(result, "ld")).toEqual({ f: [1, 2], z: [5, 2] });
        expect(loadCurve(result, "ld", "bare")).toBeNull();
    });

    it("draws flat targets in their band and masks in log-log", () => {
        expect(targetCurve({ id: "t", port: "ld", kind: "flat", z_ohm: 0.1, band: { f_min_hz: 10, f_max_hz: 100 } }, [1, 10, 100, 1000]))
            .toEqual([null, 0.1, 0.1, null]);
        const mask = targetCurve({ id: "m", port: "ld", kind: "mask", points: [{ f_hz: 10, z_ohm: 1 }, { f_hz: 1000, z_ohm: 100 }] }, [100]);
        expect(mask[0]).toBeCloseTo(10);
    });

    it("gives the part effects worst first", () => {
        expect(partEffects(result.summary, "ld").map((p) => [p.part, Number(p.delta?.toFixed(2))])).toEqual([["C1", -3], ["C2", -0.1]]);
    });

    it("lists the load closest to its target first, those without a margin last", () => {
        const summary = { loads: [{ id: "a" }, { id: "b", worst_margin_db: 9 }, { id: "c", worst_margin_db: -2 }] } as PiAcSummary;
        expect(closestFirst([{ id: "x" }, { id: "a" }, { id: "b" }, { id: "c" }], summary).map((load) => load.id)).toEqual(["c", "b", "x", "a"]);
    });

    it("picks the newest parent run of an analysis", () => {
        const run = (id: string, extra: Partial<SimRun> = {}) => ({ run_id: id, setup_id: "s", analysis_id: "z-r", ...extra }) as SimRun;
        expect(latestRun([run("child", { parent_run_id: "a" }), run("a"), run("b")], "s", "z-r")?.run_id).toBe("a");
    });
});
