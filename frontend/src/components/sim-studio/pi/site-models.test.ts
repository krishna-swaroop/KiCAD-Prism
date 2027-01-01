import { describe, expect, it } from "vitest";

import { bodyInductance, joiningKind, modelLabel, seriesComponent } from "./site-models";

describe("parts that join two rails", () => {
    it("are told by their reference", () => {
        expect(["main:R42", "F1", "main:FB3", "NT1", "main:U5", "D2"].map(joiningKind)).toEqual(["shunt", "resistor", "ferrite-bead", "jumper", undefined, undefined]);
    });

    it("have a body inductance unless it is what they are for", () => {
        expect([bodyInductance("main:R42"), bodyInductance("main:FB1"), bodyInductance("L2")]).toEqual([5e-10, undefined, undefined]);
    });

    it("carry a series model the parts list can print", () => {
        const { source, model } = seriesComponent("main:R42", { resistance_ohm: 0.01, inductance_h: 5e-10 });
        expect([source, model?.kind, modelLabel(model)]).toEqual(["override", "shunt", "10 mΩ · 500 pH"]);
    });
});
