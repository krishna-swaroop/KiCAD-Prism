import { describe, expect, it } from "vitest";
import type { DocumentHarness, SystemDocument } from "../api";
import { addEndOps, arrangeViaOps, innerId, newHarnessOps, removeOps, shiftViaOps, splitOps } from "./ops";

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
  it("names a new harness after the document's ids, with two ends and one bundle", () => {
    const document = { occurrences: [], connections: [], harnesses: [harness] } as unknown as SystemDocument;
    const made = newHarnessOps(document, { occ: "a", conn: "J3" }, { occ: "b", conn: "J4" }, "J3 to J4");
    expect(made.id).toBe("h2");
    expect(made.ops.map((op) => op.op)).toEqual(["add-harness", "add-harness-end", "add-harness-end", "add-bundle"]);
  });

  it("skips retired ids inside a harness", () => {
    expect(innerId(harness, "e")).toBe("e4");
  });

  it("bundles a new end to the attach point", () => {
    const made = addEndOps(harness, "c", "J5", "e1");
    expect(made.ops).toEqual([
      { op: "add-harness-end", harness: "h1", id: "e4", occ: "c", conn: "J5" },
      { op: "add-bundle", harness: "h1", id: "b2", a: "e1", b: "e4" },
    ]);
    expect(addEndOps(harness, "c", "J5", null).ops).toHaveLength(1);
  });

  it("splits a bundle into two fresh bundles around a named node", () => {
    const made = splitOps(harness, "b1", "patch");
    expect(made.ops[0]).toMatchObject({ op: "split-bundle", bundle: "b1", node: { id: "pc1", kind: "patch", name: "PC1" },
      ids: ["b2", "b3"] });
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
