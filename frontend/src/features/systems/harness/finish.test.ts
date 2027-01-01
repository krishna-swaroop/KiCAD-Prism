import { expect, it } from "vitest";

import type { ViewEnd, ViewHarness, ViewWire } from "../api";
import { finishOps } from "./finish";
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
  const state = (e: ViewEnd) => harnessState({ ends: [e], bundles: [], cables: [] } as unknown as ViewHarness, [run]);
  expect(state(end({}))).toBe("No housing");
  expect(state(end({ finish: "solder" }))).toBeUndefined();
  expect([state(end({ finish: "prewired" })), state(end({ finish: "prewired", part: "P" })), state(end({ comesWith: "cb1" }))]).toEqual(["No part", undefined, undefined]);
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

it("lets go of the old contact's parts and lengths with its finish, and keeps the rest", () => {
  const c1 = end({ part: "HSG", lengths: { insertionMm: 9, extraMm: 20 } });
  const wires = [
    { id: "w1", a: { at: "c1", cavity: "1", lengths: { stripMm: 7 } }, b: { at: "c2", cavity: "1", lengths: { stripMm: 7 } } },
    { id: "w2", a: { at: "c1", cavity: "2", lengths: { extraMm: 5 } }, b: { at: "c2", cavity: "2" } },
  ];
  const [first, ...rest] = finishOps({ id: "h1", wires } as unknown as ViewHarness, c1, "solder");
  expect(first).toMatchObject({ set: { finish: "solder", part: null, contacts: null, lengths: { extraMm: 20 } } });
  expect(rest).toEqual([{ op: "set-harness-items", harness: "h1", list: "wires", ids: ["w1"], set: { a: { at: "c1", cavity: "1" } } }]);
});
