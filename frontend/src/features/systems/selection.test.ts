import { describe, expect, it } from "vitest";

import type { SystemDocument } from "./api";
import { existing, goesOn, in3d, inHarness, onSheet, subjectOf } from "./selection";

const document = {
  occurrences: [{ id: "a", kind: "board", name: "A", source: {} }, { id: "b", kind: "board", name: "B", source: {} }],
  connections: [
    { id: "l1", kind: "link", a: { occ: "a", conn: "J1" }, b: { occ: "b", conn: "J1" } },
    { id: "l2", kind: "link", a: { occ: "a", conn: "J2" }, b: { occ: "b", conn: "J2" } },
    { id: "m1", kind: "mate", a: { occ: "a", conn: "J3" }, b: { occ: "b", conn: "J3" } },
  ],
  patches: [{ id: "pc1", name: "PC1", pinCount: 4 }],
  harnesses: [{
    id: "h1", name: "Power", links: [{ link: "l1" }, { link: "l2" }],
    ends: [{ id: "c1", kind: "connector", occ: "a", conn: "J1" }, { id: "c2", kind: "connector", occ: "b", conn: "J1" }, { id: "c3", kind: "connector", occ: "a", conn: "J2" }, { id: "c4", kind: "connector", occ: "b", conn: "J2" }],
    wires: [{ id: "w1", a: { at: "c1", cavity: "1" }, b: { at: "c2", cavity: "1" }, twist: "tw1" }, { id: "w2", a: { at: "c4", cavity: "1" }, b: { at: "c3", cavity: "1" } }],
    cables: [{ id: "tw1", kind: "twist" }],
    bundles: [{ id: "b1", a: "c1", b: "c2" }],
  }],
  retiredIds: ["l9"],
} as unknown as SystemDocument;

describe("a selection", () => {
  it.each([
    ["l1,l9", "l1"], ["l9", null], ["h1/w1,w8", "h1/w1"], ["h1/w8", "h1"], ["h2/w1", null], ["a/J1", "a/J1"], ["gone/J1", null], ["sug:x", "sug:x"], ["l1,l2", "l1,l2"],
  ])("%s keeps only what is still there", (was, is) => expect(existing(document, was)).toBe(is));

  it.each([
    ["h1/w1", "l1"], ["h1/w1,w2", "l1,l2"], ["h1/tw1", "l1"], ["h1/c3", "a/J2"], ["h1/b1", null], ["h1", "l1,l2"], ["pc1", null], ["a", "a"], [null, null],
  ])("%s is %s on the Sheet", (was, is) => expect(onSheet(document, was)).toBe(is));

  it("shows one thing in 3D, or several of a harness", () => {
    expect([in3d("l1,l2"), in3d("h1/w1,w2"), in3d("a")]).toEqual([null, "h1/w1,w2", "a"]);
  });

  const left = { harness: "h1", hview: "layout", scale: null, selected: "h1/w1" };
  it("comes back to the harness as it was left", () => {
    expect(inHarness(document, "l1", left)).toEqual(left);
    expect(inHarness(document, null, { ...left, selected: "h1/b1" })).toEqual({ ...left, selected: "h1/b1" });
    expect(inHarness(document, null, left)).toEqual({ ...left, selected: null });
    expect(inHarness(document, "a", { ...left, harness: "h7" })).toEqual({ harness: null, hview: null, scale: null, selected: null });
  });

  it("opens the Harness tab on what is selected", () => {
    expect(inHarness(document, "h1/w2", undefined)).toMatchObject({ harness: "h1", selected: "h1/w2" });
    expect(inHarness(document, "h1/b1", undefined)).toMatchObject({ harness: "h1", hview: "layout" });
    expect(inHarness(document, "b/J2", undefined)).toMatchObject({ harness: "h1", selected: "h1/c4" });
    expect(inHarness(document, "l2", left)).toMatchObject({ harness: null, selected: "l2" });
  });

  it.each([
    [["a", "b", "m1"], "m1"], [["a", "a/J1/4", "b"], "a/J1"], [["a", "h1/c1"], "h1/c1"], [["gone", "b"], "b"], [["gone"], null],
  ])("a finding on %j is about %s", (items, id) => expect(subjectOf(document, items)).toBe(id));
});

it("keeps a list's place while some are left out of it, and nothing else", () => {
  expect(goesOn("h1  w1,w2,w3", "h1  w1,w3")).toBe(true);
  for (const [was, now] of [["h1  w1,w2", "h1  w1"], ["h1  w1,w2", "h1  w1,w2,w3"], ["h1  w1,w2,w3", "h2  w1,w2"], ["h1 c1/1 c1", "h1 c1/2 c1"]]) expect(goesOn(was, now)).toBe(false);
});
