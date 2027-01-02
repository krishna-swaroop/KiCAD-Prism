// @vitest-environment node
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

import type { HarnessCad, Point3, ViewBundle, ViewHarness } from "../api";
import { apart, asShaped, beginDrag, branchPlaces, clashing, fitted, handlesOf, waitsOn, lengthOf, nearest, runThrough, saveDraft, shapedRun, shapingOf, tightest, withoutPoint, withPoint, type Side } from "./shaping";

interface Case { a: Side; b: Side; straight: [number, number]; points: Point3[]; run: Point3[] }
const FILE = resolve(process.cwd(), "../native/src/rs/prism-systems/tests/shaped-runs.json");

const INPUTS: Omit<Case, "run">[] = [
  { a: [[0, 0, 0], [0, 1, 0]], b: [[90, 0, 0], null], straight: [25, 0], points: [] },
  { a: [[0, 0, 0], [0, 1, 0]], b: [[90, 0, 0], [0, 0, 1]], straight: [25, 30], points: [[10, 40, 5], [60, 50, -20]] },
  { a: [[0, 0, 0], [1, 0, 0]], b: [[200, 0, 0], [-1, 0, 0]], straight: [40, 20], points: [[6, 0, 0]] },
  { a: [[5, 5, 5], null], b: [[5, 5, 25], null], straight: [0, 0], points: [[80, 5, 5], [80, 5, 5], [80, 60, 25]] },
];

/** c1 – bp1 – c2, with a third leg to c3; connectors face up. */
const harness = (bundles: Partial<ViewBundle>[], nodes: object[] = [{ id: "bp1", kind: "branch" }]) => ({
  id: "h1", nodes, bundles,
  ends: [["c1", 0], ["c2", 200]].map(([id, x]) => ({ id, at: { pointMm: [x, 0, 0], normal: [0, 0, 1], source: "pads" } })),
}) as unknown as ViewHarness;
const leg = (id: string, a: string, b: string, points: Point3[], more: object = {}) => ({ id, a, b, minBendMm: null, run: { points, source: "estimated", diameterMm: 3, section: [] }, ...more }) as unknown as ViewBundle;

describe("the run through the points someone gave", () => {
  it("is the one the engine draws", () => {
    const made = INPUTS.map((c) => ({ ...c, run: shapedRun(c.a, c.b, c.straight, c.points).map((p) => p.map((v) => Math.round(v * 1e6) / 1e6 + 0)) }));
    if (process.env.UPDATE_SHAPED_RUNS) writeFileSync(FILE, `${JSON.stringify(made)}\n`);
    expect(made).toEqual(JSON.parse(readFileSync(FILE, "utf8")));
  });

  it("leaves a connector straight, and by less where a point is close", () => {
    const run = shapedRun([[0, 0, 0], [0, 0, 1]], [[100, 0, 0], null], [20, 0], [[0, 0, 9], [50, 0, 30]]);
    expect(run[1]).toEqual([0, 0, 3]);
    expect(run.some((p) => apart(p, [50, 0, 30]) < 1e-9)).toBe(true);
  });
});

describe("the points there are to drag", () => {
  const places = new Map<string, Point3>([["bp1", [100, 0, 60]]]);

  it("has a run go on as it did", () => {
    const shaped = runThrough(harness([]), leg("b1", "c1", "bp1", []), [[-40, 30, 40], [20, 60, 80]], places)!;
    const bundle = leg("b1", "c1", "bp1", shaped);
    const points = fitted(harness([bundle]), bundle, places);
    const again = runThrough(harness([bundle]), bundle, points, places)!;
    expect(points.length).toBeLessThanOrEqual(12);
    expect(Math.max(...shaped.map((p) => nearest(again, p).mm))).toBeLessThan(2);
  });

  it("is one in the middle where nothing has to be kept to, and what was saved as it is", () => {
    const plain = leg("b2", "bp1", "c9", [[0, 0, 0], [100, 0, 0]]);
    expect(fitted(harness([plain]), plain, new Map([["bp1", [0, 0, 0]], ["c9", [100, 0, 0]]]))).toEqual([[50, 0, 0]]);
    expect(fitted(harness([plain]), { ...plain, points: [] }, places)).toEqual([]);
  });

  it("takes one more where the run was pressed", () => {
    const run: Point3[] = [[0, 0, 0], [100, 0, 0]];
    expect(withPoint(run, [[20, 0, 0], [80, 0, 0]], [50, 1, 0])).toEqual({ points: [[20, 0, 0], [50, 1, 0], [80, 0, 0]], index: 1 });
    expect(withPoint(run, [[20, 0, 0]], [90, 0, 0]).index).toBe(1);
  });
});

it("has a branch where it is dragged, else where CAD or someone put it", () => {
  const legs = [leg("b1", "c1", "bp1", [[0, 0, 0], [50, 0, 0]]), leg("b2", "bp1", "c2", [[50, 0, 0], [200, 0, 0]])];
  const placed = [{ id: "bp1", kind: "branch", at: [60, 10, 0] }];
  expect(branchPlaces(harness(legs)).get("bp1")).toEqual([50, 0, 0]);
  expect(branchPlaces(harness(legs, placed)).get("bp1")).toEqual([60, 10, 0]);
  const cad = [{ ...legs[0], run: { ...legs[0].run!, source: "cad" as const } }, legs[1]];
  expect(branchPlaces(harness(cad, placed)).get("bp1")).toEqual([50, 0, 0]);
  expect(branchPlaces(harness(cad, placed), { harness: "h1", points: new Map(), nodes: new Map([["bp1", [1, 2, 3]]]) }).get("bp1")).toEqual([1, 2, 3]);
});

it("measures a run and its tightest bend", () => {
  const arc = Array.from({ length: 91 }, (_, i): Point3 => [30 * Math.cos((i * Math.PI) / 180), 30 * Math.sin((i * Math.PI) / 180), 0]);
  expect(lengthOf(arc)).toBeCloseTo(15 * Math.PI, 1);
  expect(tightest(arc, 5)).toBeCloseTo(30, 0);
  expect(tightest([[0, 0, 0], [10, 0, 0], [20, 0, 0], [30, 0, 0]], 5)).toBeNull();
});

describe("shaping a harness", () => {
  const first = leg("b1", "c1", "bp1", [[0, 0, 0], [0, 0, 40], [100, 0, 40]], { points: [[0, 0, 20], [40, 0, 40]] });
  const second = leg("b2", "bp1", "c2", [[100, 0, 40], [200, 0, 40], [200, 0, 0]]);
  const h = harness([first, second]);
  const set = (list: string, id: string, patch: object) => ({ op: "set-harness-items", harness: "h1", list, ids: [id], set: patch });

  it("offers a bundle's points and its ends, and a branch alone", () => {
    expect(handlesOf(h, shapingOf(h, "b1")!, null, "b1:1").map((k) => [k.id, k.kind, k.selected])).toEqual([
      ["c1", "end", false], ["bp1", "branch-point", false], ["b1:0", "waypoint", false], ["b1:1", "waypoint", true],
    ]);
    expect(handlesOf(h, shapingOf(h, "bp1")!, null, null)).toEqual([{ id: "bp1", kind: "branch-point", positionMm: [100, 0, 40], selected: true }]);
    expect([shapingOf(h, "c1"), shapingOf(h, null), shapingOf(harness([{ ...first, run: null } as ViewBundle]), "b1")]).toEqual([null, null, null]);
  });

  it("moves one point, and adds one where the cable is pulled", () => {
    const moved = beginDrag(h, first, { kind: "waypoint", id: "b1:1" }, [40, 0, 40])!;
    expect(saveDraft(h, moved.at([41.004, 5, 40]))).toEqual([set("bundles", "b1", { points: [[0, 0, 20], [41, 5, 40]] })]);
    const pulled = beginDrag(h, first, { kind: "segment", id: "b1" }, [70, 0, 40])!;
    expect([pulled.chosen, pulled.at([70, 30, 40]).points.get("b1")]).toEqual(["b1:2", [[0, 0, 20], [40, 0, 40], [70, 30, 40]]]);
    expect(beginDrag(h, { ...first, points: Array.from({ length: 100 }, (_, i): Point3 => [i, 0, 20]) }, { kind: "segment", id: "b1" }, [70, 0, 40])).toBeNull();
    expect(beginDrag(h, undefined, { kind: "segment", id: "b1" }, [70, 0, 40])).toBeNull();
  });

  it("takes a point away and goes on to the next, never past the last", () => {
    expect(withoutPoint(h, first, "b1:0")).toEqual({ ops: [set("bundles", "b1", { points: [[40, 0, 40]] })], chosen: "b1:0" });
    expect(withoutPoint(h, first, "b1:1")!.chosen).toBe("b1:0");
    const last = withoutPoint(h, { ...first, points: [[1, 2, 3]] }, "b1:0")!;
    expect([last.ops, last.chosen]).toEqual([[set("bundles", "b1", { points: [] })], "b1:-1"]);
    for (const chosen of [last.chosen, "b1:7", "bp1", "b2:0"]) expect(withoutPoint(h, first, chosen)).toBeNull();
  });

  it("takes every bundle along with its branch, one CAD shaped as points of its own", () => {
    const cad = harness([first, { ...second, run: { ...second.run!, source: "cad", pathId: "a1" } }]);
    const draft = beginDrag(cad, undefined, { kind: "branch-point", id: "bp1" }, [100, 0, 40])!.at([100, 50, 40]);
    const ops = saveDraft(cad, draft);
    // It says which path from CAD it was shaped on, and a path that was shaped here before does not.
    expect(ops[1]).toMatchObject({ ids: ["b2"], set: { replaces: "a1" } });
    expect(ops[0]).toEqual(set("nodes", "bp1", { at: [100, 50, 40] }));
    expect(ops).toHaveLength(2);
    const [a, b] = asShaped(cad, draft).bundles.map((x) => x.run!);
    expect([a.points.at(-1), b.points[0], b.points.at(-1)]).toEqual([[100, 50, 40], [100, 50, 40], [200, 0, 0]]);
    expect([a.source, b.source]).toEqual(["shaped", "shaped"]);
  });

  it("leaves a harness nobody has shaped as it is", () => {
    const plain = harness([second]);
    expect(asShaped(plain)).toBe(plain);
    expect(asShaped(plain, { harness: "h2", points: new Map(), nodes: new Map() })).toBe(plain);
  });
});

it("asks which path to keep only where there is a clash and the design is open", () => {
  const cad = (live: boolean, clashes: string[]) => ({ link: { live }, clashes, bundles: [{ bundle: "b1", state: "changed", path: [] }] }) as unknown as HarnessCad;
  expect(clashing(cad(true, ["b1"]), "b1")).toMatchObject({ bundle: "b1" });
  for (const c of [null, cad(false, ["b1"]), cad(true, []), cad(true, ["b2"])]) expect(clashing(c, "b1")).toBeNull();
});

it("holds a bundle back by whatever is on the branches that were put somewhere, and on from there", () => {
  const legs = [["b1", "c1", "n1"], ["b2", "n1", "n2"], ["b3", "n2", "c2"], ["b4", "n1", "c3"], ["b5", "n2", "c4"]].map(([id, a, b]) => leg(id, a, b, [[0, 0, 0], [1, 0, 0]]));
  const held = (...put: string[]) => waitsOn(harness(legs, ["n1", "n2"].map((id) => ({ id, kind: "branch", at: put.includes(id) ? [1, 2, 3] : undefined }))), legs[2]).map((b) => b.id);
  expect([held("n1", "n2"), held("n2"), held("n1"), held()]).toEqual([["b2", "b5", "b1", "b4"], ["b2", "b5"], [], []]);
});
