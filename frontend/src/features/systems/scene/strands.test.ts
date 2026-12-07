import { describe, expect, it } from "vitest";

import type { ViewHarnessWire } from "../api";
import { endPins, OFF_NET_ALPHA, sectionStrands } from "./strands";

describe("wire termination", () => {
  it("gives each wire the pin of its cavity at the bundle's ends", () => {
    const pins = endPins([{ id: "e1", cavities: [{ wire: "w1", atMm: [1, 2, 3] }, { wire: null, atMm: [0, 0, 0] }] }, { id: "e2" }]);
    const wires = new Map([["w1", { id: "w1", odMm: 1 } as ViewHarnessWire], ["w2", { id: "w2", odMm: 1 } as ViewHarnessWire]]);
    const section = { packedMm: 2, members: [
      { kind: "wire" as const, id: "w1", wires: ["w1"], dMm: 1, xMm: -0.5, yMm: 0 },
      { kind: "wire" as const, id: "w2", wires: ["w2"], dMm: 1, xMm: 0.5, yMm: 0 },
    ] };
    const [a, b] = sectionStrands(section, wires, null, [pins.get("e1") ?? null, pins.get("e2") ?? null]);
    expect(a.endsMm).toEqual([[1, 2, 3], null]);
    expect(b.endsMm).toBeUndefined();
  });
});

describe("net tracking on wires", () => {
  const wires = new Map([["w1", { id: "w1", odMm: 1 } as ViewHarnessWire], ["w2", { id: "w2", odMm: 1 } as ViewHarnessWire]]);
  const section = { packedMm: 2, members: [
    { kind: "wire" as const, id: "w1", wires: ["w1"], dMm: 1, xMm: -0.5, yMm: 0 },
    { kind: "wire" as const, id: "w2", wires: ["w2"], dMm: 1, xMm: 0.5, yMm: 0 },
  ] };
  const blue: [number, number, number, number] = [0.2, 0.5, 0.9, 1];

  it("lights each tracked net's wire in its own colour and fades the others", () => {
    const [on, off] = sectionStrands(section, wires, new Map([["w1", blue]]));
    expect(on.color).toEqual(blue);
    expect(off.color[3]).toBe(OFF_NET_ALPHA);
  });

  it("leaves every wire its own colour with nothing tracked", () => {
    const [a, b] = sectionStrands(section, wires);
    expect(a.color[3]).toBe(1);
    expect(b.color[3]).toBe(1);
  });
});
