import { expect, it } from "vitest";

import type { Op, SystemDocument } from "../api";
import { changesBetween, preview, rebase, undoOps } from "../working-copy";

const link = (id: string, a: string, b: string): Op => ({ op: "connect", id, kind: "link", a: { occ: a, conn: "J1" }, b: { occ: b, conn: "J1" } });
const cav = (at: string, cavity: string) => ({ at, cavity });
const add = (list: string, items: object[]): Op => ({ op: "add-harness-items", harness: "h1", list, items });

const LINKED = preview({}, [link("l1", "a", "b"), link("l2", "a", "c")]);
const BASE = preview(LINKED, [
  { op: "add-harness", id: "h1", name: "Main", links: ["l1"] },
  add("wires", [{ a: cav("c1", "1"), b: cav("c2", "1"), awg: 22 }, { a: cav("c1", "2"), b: cav("c2", "2") }]),
]);
const harness = (doc: SystemDocument) => doc.harnesses![0];
/** An edit and its undo leave the harnesses as they were. */
const undone = (from: SystemDocument, ops: Op[]) => {
  const to = preview(from, ops);
  expect(changesBetween(from, to)).not.toHaveLength(0);
  return preview(to, undoOps(to, changesBetween(from, to))!);
};

it("gives a harness the ends of its links and numbers what is added", () => {
  expect(harness(BASE).ends!.map((e) => [e.id, e.occ])).toEqual([["c1", "a"], ["c2", "b"]]);
  expect(harness(BASE).wires!.map((w) => w.id)).toEqual(["w1", "w2"]);
  const again = preview(BASE, [{ op: "remove-harness-items", harness: "h1", list: "wires", ids: ["w2"] }, add("wires", [{ a: cav("c1", "3"), b: cav("c2", "3") }])]);
  expect(harness(again).wires!.map((w) => w.id)).toEqual(["w1", "w3"]);
});

it.each<[string, Op[]]>([
  ["a field set and one cleared", [{ op: "set-harness-items", harness: "h1", list: "wires", ids: ["w1", "w2"], set: { awg: null, color: "red" } }]],
  ["wires moved to another pin", [{ op: "move-wires", harness: "h1", from: cav("c1", "1"), to: cav("c1", "9") }]],
  ["a splice put into a wire", [
    add("nodes", [{ id: "s1", kind: "splice" }]),
    { op: "set-harness-items", harness: "h1", list: "wires", ids: ["w1"], set: { b: { at: "s1" } } },
    add("wires", [{ id: "w3", a: { at: "s1" }, b: cav("c2", "1") }]),
    { op: "set-layout", items: { "h1/s1": { x: 1, y: 2 } } },
  ]],
  ["a removed harness", [{ op: "remove-harness", id: "h1" }]],
  ["a part number", [{ op: "set-harness", id: "h1", partNumber: "CBL-100", partRevision: "B" }]],
  ["notes and a picture", [{ op: "set-harness", id: "h1", notes: [{ text: "Tie it.", at: ["c1"] }], pictures: [{ file: "a.png" }] }]],
  ["a link more and a default", [{ op: "set-harness", id: "h1", links: ["l1", "l2"], defaults: { awg: 26 } }]],
])("undoes %s", (_what, ops) => {
  const back = undone(BASE, ops);
  expect(changesBetween(BASE, back)).toEqual([]);
});

it("leaves nothing of a removed harness behind", () => {
  const laid = preview(BASE, [{ op: "set-layout", items: { h1: { x: 10, y: 20 }, "h1/c1": { x: 1, y: 2 } } }]);
  const gone = preview(laid, [{ op: "remove-harness", id: "h1" }]);
  expect(Object.keys(gone.layout ?? {}).filter((key) => key.startsWith("h1"))).toEqual([]);
  expect(undone(laid, [{ op: "remove-harness", id: "h1" }]).layout).toMatchObject({ h1: { x: 10, y: 20 }, "h1/c1": { x: 1, y: 2 } });
});

it("keeps a part number through a removal, and clears it", () => {
  const numbered = preview(BASE, [{ op: "set-harness", id: "h1", partNumber: "CBL-100", partRevision: "B" }]);
  expect(harness(undone(numbered, [{ op: "remove-harness", id: "h1" }]))).toMatchObject({ partNumber: "CBL-100", partRevision: "B" });
  const cleared = preview(numbered, [{ op: "set-harness", id: "h1", partRevision: null }]);
  expect([harness(cleared).partNumber, harness(cleared).partRevision]).toEqual(["CBL-100", undefined]);
  expect(harness(undone(numbered, [{ op: "set-harness", id: "h1", partRevision: null }]))).toEqual(harness(numbered));
  const gone: Op[] = [{ op: "set-harness", id: "h1", partNumber: null }];
  expect(harness(preview(numbered, gone)).partRevision).toBeUndefined();
  expect(harness(undone(numbered, gone))).toEqual(harness(numbered));
});

it("keeps notes through a removal, and puts a cleared list back", () => {
  const noted = preview(BASE, [{ op: "set-harness", id: "h1", notes: [{ text: "Tie it." }], pictures: [{ file: "a.png", at: ["c1"] }] }]);
  expect(harness(undone(noted, [{ op: "remove-harness", id: "h1" }]))).toMatchObject({ notes: [{ text: "Tie it." }], pictures: [{ file: "a.png", at: ["c1"] }] });
  const cleared: Op[] = [{ op: "set-harness", id: "h1", notes: [] }];
  expect(harness(preview(noted, cleared)).notes).toBeUndefined();
  expect(harness(undone(noted, cleared))).toEqual(harness(noted));
});

it("undoes a new harness, and brings an end back with its link", () => {
  expect(undone(LINKED, [{ op: "add-harness", id: "h1", name: "Main", links: ["l1"] }]).harnesses).toEqual([]);
  const both = preview(BASE, [
    { op: "set-harness", id: "h1", links: ["l1", "l2"] }, { op: "set-harness-items", harness: "h1", list: "ends", ids: ["c3"], set: { part: "P" } },
  ]);
  expect(harness(undone(both, [{ op: "set-harness", id: "h1", links: ["l1"] }]))).toEqual(harness(both));
});

it("renumbers new items someone else's save has overtaken, with what refers to them", () => {
  const theirs = preview(BASE, [add("nodes", [{ kind: "splice" }]), add("wires", [{ a: cav("c1", "5"), b: { at: "s1" } }])]);
  const [mine] = rebase([[
    add("nodes", [{ id: "s1", kind: "splice" }]),
    add("wires", [{ id: "w3", a: { at: "s1" }, b: cav("c2", "7") }]),
    { op: "set-layout", items: { "h1/s1": { x: 1, y: 2 } } },
    { op: "set-harness", id: "h1", notes: [{ text: "Solder it", at: ["s1", "c1"] }] },
  ]], theirs);
  expect(mine).toEqual([
    add("nodes", [{ id: "s2", kind: "splice" }]),
    add("wires", [{ id: "w4", a: { at: "s2" }, b: cav("c2", "7") }]),
    { op: "set-layout", items: { "h1/s2": { x: 1, y: 2 } } },
    { op: "set-harness", id: "h1", notes: [{ text: "Solder it", at: ["s2", "c1"] }] },
  ]);
});

it("drops where a bundle ran in CAD with its length, and brings both back", () => {
  const measured = { tool: "solidcraft", design: "Sat" };
  const routed = preview(BASE, [add("bundles", [{ a: "c1", b: "c2", lengthMm: 120, measured, path: [[0, 0, 0], [60, 20, 0], [120, 0, 0]] }])]);
  const typed: Op[] = [{ op: "set-harness-items", harness: "h1", list: "bundles", ids: ["b1"], set: { lengthMm: 90 } }];
  expect(harness(preview(routed, typed)).bundles).toEqual([{ id: "b1", a: "c1", b: "c2", lengthMm: 90 }]);
  expect(harness(undone(routed, typed)).bundles).toEqual(harness(routed).bundles);
});

it("puts a removed wire back in its row", () => {
  const back = undone(BASE, [{ op: "remove-harness-items", harness: "h1", list: "wires", ids: ["w1"] }]);
  expect(harness(back).wires!.map((w) => w.id)).toEqual(["w1", "w2"]);
});

it("lets a shape given in Prism and one from CAD replace each other, and undoes either", () => {
  const set = (patch: object, list = "bundles", id = "b1"): Op => ({ op: "set-harness-items", harness: "h1", list, ids: [id], set: patch });
  const path = [[0, 0, 0], [9, 0, 0]];
  const measured = { tool: "solidcraft", design: "Sat", at: "2027-01-02" };
  const routed = preview(BASE, [add("nodes", [{ id: "bp1", kind: "branch" }]), add("bundles", [{ a: "c1", b: "bp1", lengthMm: 90, measured, path }])]);
  const bundle = (doc: SystemDocument) => harness(doc).bundles![0];
  const shaped = preview(routed, [set({ points: [[1, 2, 3]], replaces: [9, 0, 0] }), set({ at: [5, 5, 5] }, "nodes", "bp1")]);
  expect(bundle(shaped)).toMatchObject({ points: [[1, 2, 3]], replaces: [9, 0, 0], lengthMm: 90 });
  // What an undo brings back says nothing of a path it was not shaped on.
  const first = preview(BASE, [add("nodes", [{ id: "bp1", kind: "branch" }]), add("bundles", [{ a: "c1", b: "bp1", points: [[4, 4, 4]] }])]);
  const taken = set({ lengthMm: 95, measured, path });
  expect([bundle(preview(shaped, [taken])).replaces, bundle(undone(first, [taken]))]).toEqual([undefined, bundle(first)]);
  expect([bundle(shaped).path, bundle(shaped).measured, harness(shaped).nodes![0].at]).toEqual([undefined, undefined, [5, 5, 5]]);
  // A length typed says nothing of where it runs; other ends do.
  expect(bundle(preview(shaped, [set({ lengthMm: 120 })])).points).toEqual([[1, 2, 3]]);
  expect(bundle(preview(shaped, [set({ b: "c2" })])).points).toBeUndefined();
  expect(bundle(preview(shaped, [set({ points: null })])).points).toBeUndefined();
  expect(bundle(preview(shaped, [set({ lengthMm: 95, measured, path })]))).toMatchObject({ path, measured });
  expect(bundle(preview(shaped, [set({ lengthMm: 95, measured, path })])).points).toBeUndefined();
  for (const [from, ops] of [[routed, [set({ points: [[1, 2, 3]] })]], [shaped, [set({ lengthMm: 95, measured, path })]], [shaped, [set({ at: null }, "nodes", "bp1")]]] as const) {
    expect(changesBetween(from, undone(from, [...ops]))).toEqual([]);
  }
});
