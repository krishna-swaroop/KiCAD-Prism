import { describe, expect, it } from "vitest";

import type { AssemblyFile, AssemblyPlacement, Op, Pose, SystemDocument, SystemModel } from "../api";
import { changesBetween, preview, undoOps } from "../working-copy";
import { acceptOps, changesIn, lacks, nameRows, picksOf, pinsIn, readTree, takeOps, type Marks, type Shapes } from "./assembly";
import { carried, samePose } from "./scene";

const at = (x: number, y = 0, rotation: Pose["rotation"] = [0, 0, 0, 1]): Pose => ({ translationMm: [x, y, 0], rotation });
const part = (path: string, pose = at(0)): AssemblyPlacement => ({
  path, name: path.split("/").pop()!.replace(/\[\d+\]$/, ""), parent: null, ...pose, anchor: pose, children: 0, shape: true,
});
const model = (key: string): SystemModel => ({ key, name: key, kind: "step", up: "z", url: "", boundsMm: { minMm: [0, 0, 0], maxMm: [20, 10, 4] } });
const shapes: Shapes = { get: (path) => (path.includes("GHOST") ? { model: null, reason: "It has no shape" } : { model: model(`m:${path.split("/").pop()!.replace(/\[\d+\]$/, "")}`), reason: null }) };

/** Each part knows what holds it by its place in the list. */
const placed = (list: AssemblyPlacement[]) => list.map((p) => { const i = list.findIndex((h) => h.path === p.path.slice(0, p.path.lastIndexOf("/"))); return { ...p, parent: i < 0 ? null : i }; });
const TREE = readTree(placed([
  part("TOP"), part("TOP/BRACKET 50PIN", at(10)), part("TOP/BRACKET 50PIN/BRACKET 50PIN", at(10)), part("TOP/BRACKET 50PIN[2]", at(20)),
  part("TOP/WHEEL", at(30)), part("TOP/WHEEL/NUT", at(31)), part("NUT", at(5)), part("BOTTOM"), part("BOTTOM/CARD", at(100, 50)), part("BOTTOM/GHOST", at(1)),
]));
const MARKS: Marks = { TOP: "section", BOTTOM: "section", "BRACKET 50PIN": "patch", WHEEL: "device", CARD: "board", GHOST: "model", NUT: "model" };
const BOARD: SystemDocument = { occurrences: [{ id: "obc", name: "OBC", kind: "board", source: { projectId: "p", commit: "c" } }] };

function taken(document = BOARD) {
  const picks = picksOf(TREE, MARKS, new Set(), { "BOTTOM/CARD": "obc" }, document);
  return takeOps({ document, file: { key: "k1", name: "sat.step" }, tree: TREE, marks: MARKS, picks, pins: {}, shapes, below: 40, sizes: new Map([["obc", { minMm: [-2, -2, 0], maxMm: [2, 2, 0] }]]) });
}

describe("reading the tree", () => {
  it("counts a part inside another of its name once, and dims what is taken with what holds it", () => {
    const rows = nameRows(TREE, MARKS, "", false);
    expect(rows.find((r) => r.name === "BRACKET 50PIN")!.parts).toHaveLength(2);
    expect(rows.find((r) => r.name === "NUT")).toMatchObject({ covered: false, within: ["TOP"] });
    expect(nameRows(TREE, { WHEEL: "device" }, "top wheel", false).map((r) => r.name)).toEqual(["WHEEL"]);
  });

  it("reads pins only where a name says pins", () => {
    expect(["PATCH 50PIN TYPE A", "CONN-15 way", "D38999 24P", "BOX 120MM", "PLATE 3"].map(pinsIn)).toEqual([50, 15, 24, null, null]);
  });

  it("takes no part twice, and asks which board", () => {
    const picks = picksOf(TREE, MARKS, new Set(["TOP/BRACKET 50PIN[2]"]), {}, { ...BOARD, assemblyParts: { d: { path: "TOP/WHEEL", at: at(30) } } });
    expect(picks.map((p) => p.part.path).sort()).toEqual(["BOTTOM", "BOTTOM/CARD", "BOTTOM/GHOST", "NUT", "TOP", "TOP/BRACKET 50PIN"]);
    expect(lacks(picks.find((p) => p.use === "board")!, {})).toBe("Choose the board");
  });
});

describe("taking parts", () => {
  const { ops, failed } = taken();
  const document = preview(BOARD, ops);

  it("makes each thing where the file has it, in its section", () => {
    expect(document.sections?.map((s) => s.name)).toEqual(["TOP", "BOTTOM"]);
    expect(document.patches?.map((p) => [p.name, p.pinCount, p.mounting])).toEqual([["PC1", 50, "panel"], ["PC2", 50, "panel"]]);
    expect(document.poses?.pc2.translationMm).toEqual([20, 0, 0]);
    expect(document.inSection).toMatchObject({ pc1: "s1", wheel: "s1", obc: "s2" });
    expect(document.assemblyParts?.wheel).toMatchObject({ path: "TOP/WHEEL", model: "m:WHEEL" });
    expect(document.layout?.wheel.y).toBe(40);
  });

  it("puts a board's middle on the middle of its CAD part", () => {
    // The part's box is centred on 10, 5, 2 of its own frame.
    expect(document.poses?.obc.translationMm).toEqual([110, 55, 2]);
    expect(document.assemblyParts?.obc.model).toBeUndefined();
  });

  it("says what has no shape", () => expect(failed).toEqual([{ name: "GHOST", reason: "It has no shape" }]));

  it("is undone in one step, and redone", () => {
    const changes = changesBetween(BOARD, document);
    const back = preview(document, undoOps(document, changes)!);
    expect(changesBetween(BOARD, back)).toEqual([]);
    const again = preview(back, undoOps(back, changesBetween(document, back))!);
    expect(changesBetween(document, again)).toEqual([]);
  });
});

it("stands an imported thing where its shape is, not where what wraps it is", () => {
  const wrapped = { ...part("BOX"), anchor: at(70, 5) };
  const { ops } = takeOps({ document: {}, file: { key: "k", name: "s" }, tree: readTree([wrapped]), marks: { BOX: "device" }, picks: [{ part: wrapped, use: "device", target: null }], pins: {}, shapes, below: 0, sizes: new Map() });
  expect(preview({}, ops).poses?.box.translationMm).toEqual([70, 5, 0]);
});

describe("a newer file", () => {
  const document = preview(BOARD, taken().ops);
  const file = (parts: AssemblyFile["parts"], placements: AssemblyPlacement[]): AssemblyFile => ({ key: "k2", name: "sat2.step", placements, parts, added: [] });

  it("moves a thing as its part moved, wherever someone had put it", () => {
    const turned = at(50, 0, [0, 0, Math.SQRT1_2, Math.SQRT1_2]);
    const mine = preview(document, [{ op: "set-poses", items: { wheel: at(33, 0) } }]);
    const next = file([{ id: "wheel", state: "moved", path: "TOP/WHEEL", at: turned, pose: null, candidates: [] }, { id: "pc1", state: "gone", path: null, at: null, pose: null, candidates: [] }], [part("TOP/WHEEL", turned)]);
    const after = preview(mine, acceptOps(mine, next, {}, shapes));
    expect(samePose(after.poses!.wheel, at(50, 3, turned.rotation))).toBe(true);
    expect(after.poses!.pc1).toEqual(mine.poses!.pc1);
    expect(after.patches).toHaveLength(2);
    expect(after.assembly).toMatchObject({ file: "k2", marks: MARKS });
  });

  it("keeps the use of a part with a new name", () => {
    const next = file([{ id: "wheel", state: "renamed", path: "TOP/WHEEL B", at: at(30), pose: null, candidates: [] }], [part("TOP/WHEEL B", at(30))]);
    const after = preview(document, acceptOps(document, next, {}, shapes));
    expect(after.assembly!.marks!["WHEEL B"]).toBe("device");
    expect(after.poses!.wheel).toEqual(document.poses!.wheel);
  });

  it("goes by what someone chose when parts are alike", () => {
    const next = file([{ id: "pc1", state: "unclear", path: null, at: null, pose: null, candidates: ["A", "B"] }], [part("A", at(70)), part("B", at(80))]);
    expect(changesIn(next)).toHaveLength(1);
    const ops = acceptOps(document, next, { pc1: "B" }, shapes);
    expect(preview(document, ops).poses!.pc1.translationMm[0]).toBeCloseTo(80);
    expect(acceptOps(document, next, {}, shapes).filter((o: Op) => o.op === "set-poses")).toEqual([]);
  });

  it("carries a pose back to where it started", () => {
    const [a, b, own] = [at(5, 6, [0, 0, 0.6, 0.8]), at(-3, 2, [0.6, 0, 0, 0.8]), at(1, 2, [0, 0.6, 0, 0.8])];
    expect(samePose(carried(carried(own, a, b), b, a), own)).toBe(true);
  });
});
