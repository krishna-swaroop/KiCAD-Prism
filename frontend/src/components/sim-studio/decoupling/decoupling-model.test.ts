import { describe, expect, it } from "vitest";

import decoupling from "../suite/fixtures/decoupling.json";
import type { DecouplingSummary } from "../suite/summaries";
import type { SimSetup } from "../types";

import { changeText, costTerms, flagText, frontPoints, groupChanges, knownScore, rankCapacitors, sameChanges, scoreRows, whatIf, withChange, withSettings } from "./decoupling-model";

const summary = decoupling as unknown as DecouplingSummary;
const setup = {
    library: [{ id: "c4u7-0402", part: "4u7 0402" }],
    analyses: [{ id: "dc", kind: "dc-drop", rails: [] }, { id: "c", kind: "decoupling", impedance: "z", settings: { guard_db: 1, optimiser: { sites: [] } } }],
} as unknown as SimSetup;

describe("capacitors", () => {
    it("rank by what removing them costs, the idle one last", () => {
        const ranked = rankCapacitors([...summary.capacitors].reverse());
        const costs = ranked.map((item) => item.effectiveness_db);
        expect(costs).toEqual([...costs].sort((a, b) => b - a));
        expect(ranked[ranked.length - 1]).toMatchObject({ component: "main:C29", idle: true });
    });

    it("put flags in words, known or not", () => {
        expect([flagText("no-bias-derating"), flagText("some-new-flag")]).toEqual(["No bias derating", "Some new flag"]);
    });
});

describe("changes", () => {
    it("are named by what lands on the site", () => {
        expect([{ site: "C1" }, { site: "C1", part: "c4u7-0402" }, { site: "C1", like: "C2" }].map((item) => changeText(item, setup))).toEqual(["Remove", "4u7 0402", "Same as C2"]);
        expect(groupChanges([{ site: "C10" }, { site: "C3", part: "c4u7-0402" }, { site: "C2" }], setup)).toEqual([{ text: "Remove", sites: ["C2", "C10"] }, { text: "4u7 0402", sites: ["C3"] }]);
    });

    it("hold one per site and compare in any order", () => {
        const both = withChange(withChange([{ site: "C1" }], { site: "C2" }), { site: "C1", like: "C2" });
        expect(both).toEqual([{ site: "C2" }, { site: "C1", like: "C2" }]);
        expect(sameChanges(both, [...both].reverse())).toBe(true);
        expect(sameChanges(both, [{ site: "C2" }])).toBe(false);
    });

    it("become a patch on the run's own analysis, without the search", () => {
        expect(whatIf(setup, "c", [{ site: "C1" }])).toEqual([{ op: "add", path: "/analyses/1/settings", value: { guard_db: 1, changes: [{ site: "C1" }] } }]);
        expect(whatIf(setup, "gone", [])).toEqual([]);
    });

    it("leave the other analyses alone when settings are saved", () => {
        const next = withSettings(setup, "c", { guard_db: 2 });
        expect(next.analyses[0]).toBe(setup.analyses[0]);
        expect(next.analyses[1]).toMatchObject({ settings: { guard_db: 2 } });
    });
});

describe("trade-off", () => {
    it("runs from few parts to many, with the score of a picked point known", () => {
        const points = frontPoints(summary, "count");
        expect(points.map((point) => point.x)).toEqual([1, 4, 7]);
        expect(knownScore(summary, points[1].step.changes)).toBe(points[1].step.score);
        expect(knownScore(summary, [{ site: "C99" }])).toBeNull();
        expect(knownScore(summary, [])).toBeNull();
    });

    it("offers only the terms every point has", () => {
        expect(costTerms(summary)).toContain("cost");
        expect(costTerms({ ...summary, optimisation: undefined })).toEqual([]);
    });

    it("leaves out rows no score has", () => {
        const rows = scoreRows([{ met: true, count: 2 }, { met: false, count: 3, worst_margin_db: -1 }] as never);
        expect(rows.map((row) => [row.label, row.values])).toEqual([["Worst margin", [undefined, -1]], ["Parts", [2, 3]]]);
    });
});
