import { describe, expect, it } from "vitest";
import type { DocumentHarness, SystemDocument } from "../api";
import { addPortOps, arrangeViaOps, bindOps, coreOptions, innerId, newBlockOps, removeOps, shiftViaOps, spliceOps } from "./ops";

const harness: DocumentHarness = {
  id: "h1",
  name: "H",
  ends: [{ id: "e1", occ: "a", conn: "J1" }, { id: "e2", occ: "b", conn: "J2" }],
  nodes: [],
  bundles: [{ id: "b1", a: "e1", b: "e2" }],
  wires: [],
  retiredIds: ["e3"],
};

describe("harness ops", () => {
  it("places a new block with one unbound port each side", () => {
    const document = { occurrences: [], connections: [], harnesses: [harness] } as unknown as SystemDocument;
    const made = newBlockOps(document, { x: 50.8, y: 25.4 });
    expect(made.id).toBe("h2");
    expect(made.ops).toEqual([
      { op: "add-harness", id: "h2", name: "H2" },
      { op: "add-harness-end", harness: "h2", id: "e1", side: "left" },
      { op: "add-harness-end", harness: "h2", id: "e2", side: "right" },
      { op: "add-bundle", harness: "h2", id: "b1", a: "e1", b: "e2" },
      { op: "set-layout", items: { h2: { x: 50.8, y: 25.4 } } },
    ]);
  });

  it("adds a port bundled across, and rebinds a bound port", () => {
    expect(addPortOps(harness, "right")).toEqual([
      { op: "add-harness-end", harness: "h1", id: "e4", side: "right" },
      { op: "add-bundle", harness: "h1", id: "b2", a: "e1", b: "e4" },
    ]);
    expect(bindOps(harness, "e2", { occ: "c", conn: "J9", subport: "sp1" })).toEqual([
      { op: "unbind-harness-end", harness: "h1", end: "e2" },
      { op: "bind-harness-end", harness: "h1", end: "e2", occ: "c", conn: "J9", subport: "sp1" },
    ]);
  });

  it("skips retired ids inside a harness", () => {
    expect(innerId(harness, "e")).toBe("e4");
  });

  it("removes an item by its kind", () => {
    expect(removeOps(harness, "b1")).toEqual([{ op: "remove-bundle", harness: "h1", bundle: "b1" }]);
    expect(removeOps(harness, "e2")).toEqual([{ op: "remove-harness-end", harness: "h1", end: "e2" }]);
    expect(removeOps(harness, "zz")).toEqual([]);
  });
});

describe("patch cavities", () => {
  const patched: DocumentHarness = {
    ...harness,
    nodes: [{ id: "pc1", kind: "patch", name: "PC1" }],
    wires: [
      { id: "w1", a: { end: "e1", cavity: "2" }, b: { end: "e2", cavity: "2" }, via: [{ node: "pc1", cavity: "1" }] },
      { id: "w2", a: { end: "e1", cavity: "1" }, b: { end: "e2", cavity: "1" }, via: [{ node: "pc1", cavity: "2" }] },
    ],
  };

  it("swaps two cavities through placeholders", () => {
    const ops = shiftViaOps(patched, "pc1", "w1", 1);
    expect(ops.map((op) => [op.id, (op.via as { cavity: string }[])[0].cavity])).toEqual([
      ["w1", "~1"], ["w2", "~2"], ["w1", "2"], ["w2", "1"],
    ]);
    expect(shiftViaOps(patched, "pc1", "w1", -1)).toEqual([]);
  });

  it("arranges by the first end's cavity and leaves seated wires alone", () => {
    expect(arrangeViaOps(patched, "pc1").map((op) => op.id)).toEqual(["w2", "w1", "w2", "w1"]);
    const arranged = { ...patched, wires: [
      { ...patched.wires[0], via: [{ node: "pc1", cavity: "2" }] },
      { ...patched.wires[1], via: [{ node: "pc1", cavity: "1" }] },
    ] };
    expect(arrangeViaOps(arranged, "pc1")).toEqual([]);
  });
});

describe("cable cores", () => {
  const cabled: DocumentHarness = {
    ...harness,
    cables: [{ id: "cb1", name: "CB1", jacket: true, shield: true }],
    wires: [
      { id: "w1", a: { end: "e1", cavity: "1" }, b: { end: "e2", cavity: "1" }, cable: { cable: "cb1", core: "1" } },
      { id: "w2", a: { end: "e1", cavity: "2" }, b: { end: "e2", cavity: "2" } },
    ],
  };

  it("offers a wire its own core, the next free number and the shield", () => {
    const [first, second] = cabled.wires;
    expect(coreOptions(cabled, "cb1", first.id)).toEqual(["1", "2", "S"]);
    expect(coreOptions(cabled, "cb1", second.id)).toEqual(["2", "S"]);
  });

  it("never hands out a retired or live cable id", () => {
    expect(innerId(cabled, "cb")).toBe("cb2");
  });
});

describe("splices", () => {
  const wired: DocumentHarness = {
    ...harness,
    wires: [{ id: "w1", a: { end: "e1", cavity: "1" }, b: { end: "e2", cavity: "4" }, awg: 24, colour: { base: "red" } }],
  };

  it("cuts a wire at a splice in its first bundle and carries its gauge and colour on", () => {
    const ops = spliceOps(wired, "w1", "b1");
    expect(ops[0]).toMatchObject({ op: "split-bundle", bundle: "b1", node: { id: "sp1", kind: "splice", name: "SP1" }, ids: ["b2", "b3"] });
    expect(ops[1]).toEqual({ op: "set-wire", harness: "h1", id: "w1", b: { end: "sp1" } });
    expect(ops[2]).toEqual({ op: "add-wire", harness: "h1", id: "w2", a: { end: "sp1" }, b: { end: "e2", cavity: "4" }, awg: 24, colour: { base: "red" } });
  });

  it("adds a free splice when the wire has no route", () => {
    expect(spliceOps(wired, "w1", null)[0]).toMatchObject({ op: "add-harness-node", id: "sp1", kind: "splice" });
  });
});
