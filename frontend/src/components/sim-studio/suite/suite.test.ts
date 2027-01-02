import { describe, expect, it } from "vitest";

import type { PiFinding } from "../pi/pi-result";
import type { MissingFact, SetupReadiness, SimSetup } from "../types";

import { logTicks, niceTicks, resample, spread, valueAlong } from "./curves";
import { fixValue, rankFindings } from "./finding-list";
import { factNames, factsBehind, gapsFor, loadNodes, railNodes } from "./gaps";
import { nearestOn, placeTags } from "./label-places";
import { celsius, describePi, formatFarad, formatHenry, formatTime, formatUnit } from "./quantities";
import { factLabel } from "./verdict";

const fact = (over: Partial<MissingFact>): MissingFact => ({
    key: "k", path: "", node: "board", title: "Current step", message: "", why: "", fields: [], patch: [], refs: [], needed_for: [{ question: "droop", need: "answer" }], ...over,
});
const report = (missing: MissingFact[]) => ({ missing, questions: [] }) as unknown as SetupReadiness;

describe("missing facts", () => {
    it("names assumed facts by part, like ones together", () => {
        const setup = {
            rails: [{ id: "3v3", net: "main:/power/+3V3" }], loads: [{ id: "ic1-3v3", component: "main:IC1" }],
            converters: [{ id: "u3-3v3", component: "main:U3" }, { id: "u4-1v1", component: "main:U4" }],
        } as unknown as SimSetup;
        expect(factNames(setup, ["converters/u3-3v3/quiescent_current_a", "converters/u4-1v1/quiescent_current_a", "rails/3v3/voltage_v", "part_facts/main:J1/max_current_a"]))
            .toBe("U3, U4 quiescent current; +3V3 voltage; J1 max current");
    });

    const step = fact({ key: "a", node: "load:u1-core", refs: ["main:U1"] });
    const accuracy = fact({ key: "b", node: "load:u1-core", needed_for: [{ question: "droop", need: "accuracy" }] });
    const model = fact({ key: "c", node: "source:s", refs: ["main:U9"], needed_for: [{ question: "impedance", need: "accuracy" }] });

    it("keeps what a verdict needs and drops what only sharpens it", () => {
        const all = report([step, accuracy, model]);
        expect(gapsFor(all, "droop", ["load:u1-core"])).toEqual([step]);
        expect(gapsFor(all, "impedance", ["load:u1-core"])).toEqual([]);
        expect(gapsFor(all, "droop", [], ["main:U1"])).toEqual([step]);
        expect(gapsFor(null, "droop", ["load:u1-core"])).toEqual([]);
    });

    it("finds the tree's load behind the id an analysis gives it", () => {
        const setup = { loads: [{ id: "u1-core", rail: "1v1", component: "main:U1" }, { id: "u1-io", rail: "3v3", component: "main:U1" }] } as unknown as SimSetup;
        expect(loadNodes(setup, { id: "l-u1", part: "U1", rail: "1v1" })).toEqual(["load:u1-core", "rail:1v1"]);
    });

    it("includes the rail's supply converter and source in railNodes so droop links to missing regulator models", () => {
        const setup = {
            sources: [{ id: "u5-out", rail: "3v3" }, { id: "j1-in", rail: "5v" }],
            converters: [{ id: "u5", input_rail: "5v", output_source: "u5-out" }],
            loads: [{ id: "u1-3v3", rail: "3v3" }],
        } as unknown as SimSetup;
        expect(railNodes(setup, "3v3")).toEqual(["rail:3v3", "converter:u5", "load:u1-3v3"]);
        expect(railNodes(setup, "5v")).toEqual(["rail:5v", "source:j1-in", "converter:u5"]);
    });

    it("links a finding about a missing model to its fact, and no other finding", () => {
        expect(factsBehind(report([model]), "impedance", { kind: "unmodelled_regulator", objects: ["U9"] })).toEqual([model]);
        expect(factsBehind(report([model]), "impedance", { kind: "over_target", objects: ["U9"] })).toEqual([]);
    });

    it("names the part only when two facts share a title", () => {
        const other = fact({ key: "d", refs: ["main:U8"] });
        expect(factLabel(step, [step, other])).toBe("Current step, U1");
        expect(factLabel(step, [step])).toBe("Current step");
    });
});

describe("findings", () => {
    it("puts failures before warnings before notes", () => {
        expect(rankFindings([{ severity: "info" as const }, { severity: "fail" as const }, { severity: "warn" as const }]).map((item) => item.severity)).toEqual(["fail", "warn", "info"]);
    });

    it("says a regulator has no model", () => {
        const shown = describePi({ check: "vrm", kind: "unmodelled_regulator", severity: "warn", objects: ["U5"] } as unknown as PiFinding);
        expect(shown.text).toBe("U5 has no output impedance model and is left open.");
        expect(shown.fixes).toEqual([]);
    });

    it("gives a fix's value once", () => {
        const fix = { kind: "add", objects: [], estimate: false };
        expect(fixValue({ ...fix, text: "Change C1: worst margin becomes -7.9 dB.", value: -7.93 }, "dB")).toBe("");
        expect(fixValue({ ...fix, text: "Add vias.", value: 118 }, "degC")).toBe("to 118 °C");
        expect(fixValue({ ...fix, text: "Add vias." }, "degC")).toBe("");
    });
});

describe("numbers", () => {
    it("picks the unit that fits", () => {
        expect([formatTime(0), formatTime(2e-9), formatTime(4.73e-6)]).toEqual(["0 s", "2 ns", "4.73 µs"]);
        expect([formatFarad(1e-7), formatHenry(1.34e-9)]).toEqual(["100 nF", "1.34 nH"]);
        expect(formatUnit(47, "A/mm²")).toBe("47 A/mm²");
        expect(celsius(undefined)).toBe("–");
    });
});

describe("chart axes", () => {
    it("steps in round numbers inside the range", () => {
        expect(niceTicks(-19, 2, 4)).toEqual([-10, 0]);
        expect(niceTicks(0, 10)).toEqual([0, 2, 4, 6, 8, 10]);
        expect(niceTicks(1, 1)).toEqual([]);
    });

    it("uses decades, and finer steps on a short range", () => {
        expect(logTicks(1e4, 2e9)).toEqual([1e4, 1e5, 1e6, 1e7, 1e8, 1e9]);
        expect(logTicks(1, 10)).toEqual([1, 2, 5, 10]);
        expect(logTicks(0, 10)).toEqual([]);
    });

    it("puts curves of different runs on one frequency list, with gaps outside", () => {
        const z = resample({ f: [10, 1000], z: [1, 100] }, [1, 10, 100, 1000, 1e4]);
        expect(z.map((value) => value && Math.round(value * 1e6) / 1e6)).toEqual([null, 1, 10, 100, null]);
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

describe("reading a curve between its samples", () => {
    it("draws a line between them and stops at the ends and at gaps", () => {
        const read = (x: number) => valueAlong([1, 2, 4], [10, 20, null], x);
        expect([read(0.9), read(1), read(1.5), read(3), read(5)]).toEqual([null, 10, 15, null, null]);
        expect(valueAlong([], [], 1)).toBeNull();
    });
});

describe("tags over a board", () => {
    const size = { width: 400, height: 300 };
    const tag = (x: number, y: number) => ({ x, y, width: 60, height: 20 });
    const apart = (a: { left: number; top: number }, b: { left: number; top: number }) => Math.abs(a.left - b.left) >= 60 || Math.abs(a.top - b.top) >= 20;

    it("keeps clear of each other and of every dot", () => {
        const tags = [tag(200, 150), tag(204, 152), tag(208, 148), tag(212, 154)];
        const places = placeTags(tags, tags, size);
        places.forEach((place, k) => {
            expect(place).not.toBeNull();
            for (const other of places.slice(0, k)) expect(apart(place!, other!)).toBe(true);
            for (const dot of tags) expect(dot.x > place!.left && dot.x < place!.left + 60 && dot.y > place!.top && dot.y < place!.top + 20).toBe(false);
        });
    });

    it("stays on the board's view, keeps its side while that fits, and gives up without room", () => {
        const [edge] = placeTags([tag(395, 150)], [], size);
        expect(edge!.left + 60).toBeLessThanOrEqual(size.width);
        const [held] = placeTags([tag(200, 150)], [], size, [1]);
        expect([held!.slot, held!.left < 200]).toEqual([1, true]);
        expect(placeTags([tag(20, 10)], [], { width: 40, height: 20 })).toEqual([null]);
    });

    it("leads from the dot to the tag's nearest edge", () => {
        expect(nearestOn(tag(0, 10), { left: 30, top: 0, slot: 0 })).toEqual({ x: 30, y: 10 });
    });
});
