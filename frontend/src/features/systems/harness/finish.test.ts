import { expect, it } from "vitest";

import type { ViewEnd, ViewHarness, ViewWire } from "../api";
import { harnessState } from "./harness-panel";
import { finishAt, finishText, gripOf, lacksLength } from "./model";
import type { Run } from "./runs";

const end = (patch: Partial<ViewEnd>) => ({ id: "c1", kind: "connector", pins: [], ...patch }) as unknown as ViewEnd;

it("finishes a pin as its connector does, unless it has its own", () => {
  const ring = end({ finish: "ring", cavities: { 3: { finish: "solder" }, 4: { contact: "RING-M4" } } });
  expect(["1", "3", "4"].map((n) => finishAt(ring, n))).toEqual(["ring", "solder", "ring"]);
  expect(finishAt(end({}), "1")).toBeUndefined();
  expect([undefined, "ring", "ferrule"].map((f) => gripOf(f as never)[1])).toEqual(["Contacts", "Terminals", "Ferrules"]);
});

it("wants no housing of a connector with a finish", () => {
  const run = { strands: [{}], done: 1 } as unknown as Run;
  const state = (e: ViewEnd) => harnessState({ ends: [e], bundles: [] } as unknown as ViewHarness, [run]);
  expect(state(end({}))).toBe("No housing");
  expect(state(end({ finish: "solder" }))).toBeUndefined();
});

it("names a pin that is finished unlike the rest", () => {
  expect(finishText(end({}))).toBeUndefined();
  expect(finishText(end({ finish: "ring", cavities: { 4: { contact: "RING-M4" } } }))).toBe("Ring terminals");
  expect(finishText(end({ finish: "ring", cavities: { 3: { finish: "solder" } } }))).toBe("Ring terminals, pin 3 soldered");
  expect(finishText(end({ cavities: { 3: { finish: "solder" }, 4: { finish: "ferrule" } } }))).toBe("2 pins differ");
});

it("doubts a cut only where it follows its bundles and a length is missing", () => {
  const wire = (patch: object) => ({ a: {}, b: {}, route: ["b1"], lengths: { a: { entry: { missing: "SHELL" } }, b: {} }, ...patch }) as unknown as ViewWire;
  expect([wire({}), wire({ lengthMm: 10 }), wire({ a: { lengths: { entryMm: 8 } } }), wire({ route: [] })].map(lacksLength)).toEqual([true, false, false, false]);
});
