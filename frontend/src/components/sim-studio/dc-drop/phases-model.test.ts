import { describe, expect, it } from "vitest";

import type { SimSetup, ThermalPhase } from "../types";

import type { BoardIndex } from "./board-index";
import { changesOf, formatSpan, offers, overTimeOf, spanTicks, withChange, withPhases } from "./phases-model";
import { partModelDraft, partModelOf, regionText, screwRegion } from "./thermal-model";

const setup = {
    rails: [{ id: "3v3", net: "main:/power/+3V3", voltage_v: 3.3 }],
    loads: [{ id: "mcu", rail: "3v3", component: "main:U1", current_a: 0.2 }], converters: [{ id: "u5", component: "main:U5" }],
    part_facts: { "main:U5": { dissipation_w: 0.4 } },
    thermal_environment: { medium: "vacuum", ambient_c: 20, mounts: [{ id: "frame", temperature_c: 30 }], attachments: [{ component: "main:U5", sink_c: 35 }] },
    analyses: [{ id: "dc", kind: "dc-drop", rails: [] }],
} as unknown as SimSetup;

describe("phases", () => {
    it("offer what the tree and its surroundings hold, with the values they have", () => {
        expect(offers(setup).map(({ key, label, value }) => [key, label, value])).toEqual([
            ["load:mcu", "U1, +3V3", 0.2], ["power:main:U1", "U1 heat", undefined], ["power:main:U5", "U5 heat", 0.4],
            ["mount:frame", "Mount frame", 30], ["sink:main:U5", "Heatsink on U5", 35], ["ambient", "Ambient", 20],
        ]);
    });

    it("hold only what differs, and read it back", () => {
        const set: [string, number][] = [["load:mcu", 1.5], ["power:main:U5", 2], ["mount:frame", 50], ["sink:main:U5", 60], ["ambient", 0]];
        const phase = set.reduce<ThermalPhase>((held, [key, value]) => withChange(held, key, value), { id: "overload", duration_s: 30 });
        expect(phase).toEqual({
            id: "overload", duration_s: 30, ambient_c: 0, loads: [{ load: "mcu", current_a: 1.5 }], part_power: [{ component: "main:U5", power_w: 2 }],
            held: [{ mount: "frame", temperature_c: 50 }, { component: "main:U5", temperature_c: 60 }],
        });
        expect(changesOf(phase, offers(setup)).map((item) => [item.key, item.value])).toEqual(set);
        expect(withChange(phase, "load:mcu", 2).loads).toEqual([{ load: "mcu", current_a: 2 }]);
        expect(set.reduce<ThermalPhase>((held, [key]) => withChange(held, key, undefined), phase)).toEqual({ id: "overload", duration_s: 30 });
    });

    it("live on the thermal analysis, which the first phase brings and the last leaves without them", () => {
        const phased = withPhases(setup, (value) => ({ ...value, phases: [{ id: "on", duration_s: 5 }] }));
        expect(phased.analyses[1]).toEqual({ id: "thermal", kind: "thermal", over_time: { phases: [{ id: "on", duration_s: 5 }] } });
        const cleared = withPhases(phased, (value) => ({ ...value, phases: [] }));
        expect(cleared.analyses).toHaveLength(2);
        expect(overTimeOf(cleared)).toBeUndefined();
    });

    it("say a time in the unit people use", () => {
        expect([0, 0.0033, 0.5, 90, 900, 9000].map(formatSpan)).toEqual(["0 s", "3.3 ms", "0.5 s", "90 s", "15 min", "2.5 h"]);
        expect(spanTicks(600).map(formatSpan)).toEqual(["0 s", "2 min", "4 min", "6 min", "8 min", "10 min"]);
    });
});

describe("screw mounts", () => {
    const board = { parts: new Map([["H1", {}], ["H2", {}]]) } as unknown as BoardIndex;

    it("are named by their holes", () => {
        const region = screwRegion("H1, H2", board, 6e-3);
        expect(region).toEqual({ holes: [{ component: "main:H1", contact_diameter_m: 6e-3 }, { component: "main:H2", contact_diameter_m: 6e-3 }] });
        expect(regionText(region)).toBe("H1, H2");
        expect(() => screwRegion("H1 H9", board, 6e-3)).toThrow("H9 is not a part on the board.");
    });
});

describe("a part's thermal model", () => {
    const board = { padsOf: () => [{ pin: "1" }, { pin: "EP" }] } as unknown as BoardIndex;

    it("is saved only once it is complete", () => {
        const draft = { ...partModelDraft(undefined), jc: 5 };
        expect(partModelOf(draft, "U1", board)).toBeNull();
        expect(partModelOf({ ...draft, jb: 10 }, "U1", board)).toEqual({ kind: "two-resistor", theta_jc_k_per_w: 5, theta_jb_k_per_w: 10 });
    });

    it("keeps its groups of pads through an edit", () => {
        const model = { kind: "pad-resolved" as const, groups: [{ pads: ["main:U1.1", "main:U1.EP"], theta_k_per_w: 2 }], theta_jc_k_per_w: 8 };
        const draft = partModelDraft(model);
        expect(draft.groups).toEqual([{ pads: "1, EP", theta: 2 }]);
        expect(partModelOf(draft, "U1", board)).toEqual(model);
        expect(() => partModelOf({ ...draft, groups: [{ pads: "7", theta: 2 }] }, "U1", board)).toThrow("U1 has no pad 7.");
    });
});
