import { describe, expect, it } from "vitest";

import type { HarnessCad, Point3, Pose, SystemScene, ViewHarness } from "../api";
import { harnessBodies, harnessSegments, ownHarnesses, packagedHarnesses, type Drawn } from "./harness";

const LINE: Point3[] = [[0, 0, 0], [50, 0, 0], [100, 0, 0]];
const drawn = (more: Partial<Drawn> = {}): Drawn => ({
  key: "h1", nodes: [{ id: "bp1", kind: "branch" }], cables: [], inside: null, holders: new Map([["c1", "obc"]]), contacts: new Map([["c1 w1", [-3, 1, 0]]]),
  housings: new Map([["c1", { atMm: [0, 0, 0], key: [0, 1, 0], sizeMm: [12, 6, 10], normal: [1, 0, 0] }]]),
  wires: [{ id: "w1", color: "red", at: ["c1", "c2"] }, { id: "w2" }],
  bundles: [{ id: "b1", a: "c1", b: "bp1", run: { points: LINE, source: "cad", diameterMm: 3, section: [{ id: "w1", x: 0.5, y: 0, d: 1 }, { id: "w2", x: -0.5, y: 0, d: 1 }] } }],
  ...more,
});
const only = (h: Drawn) => harnessSegments(h)[0];

describe("a harness in 3D", () => {
  it("draws each wire in its colour, from its own contact, on the connector's board", () => {
    const { strands, ends, nodes, samplesMm } = only(drawn());
    expect(samplesMm).toEqual(LINE.flat());
    expect([ends, nodes]).toEqual([["obc", null], ["c1", "bp1"]]);
    expect(strands.map((s) => [s.id, s.radiusMm, s.endsMm])).toEqual([["w1", 0.5, [[-3, 1, 0], null]], ["w2", 0.5, undefined]]);
    expect(strands[0].color).not.toEqual(strands[1].color);
  });

  it("turns a twist's wires round each other inside the room it has", () => {
    const h = drawn({ cables: [{ id: "tw1", kind: "twist" }], wires: [{ id: "w1", twist: "tw1" }, { id: "w2", twist: "tw1" }] });
    h.bundles[0].run!.section = [{ id: "tw1", x: 0, y: 0, d: 2 }];
    const [p, q] = only(h).strands;
    expect(p.ringMm! + p.radiusMm).toBeCloseTo(1);
    expect(q.phase! - p.phase!).toBeCloseTo(Math.PI);
  });

  it("puts a cable's cores in a jacket, stripped at the connector, with its shield under it", () => {
    const h = drawn({ cables: [{ id: "cb1", kind: "cable", shielded: true }], wires: [{ id: "w1", cable: "cb1", core: "1" }, { id: "w2", cable: "cb1", core: "2" }, { id: "w3", cable: "cb1", core: "S" }] });
    h.bundles[0].run!.section = [{ id: "cb1", x: 0, y: 0, d: 4 }];
    const { strands, wires } = only(h);
    expect(strands.filter((s) => !s.cover).map((s) => s.id)).toEqual(["w1", "w2"]);
    const [shield, jacket] = strands.filter((s) => s.cover);
    expect(shield.pattern).toBe("braid");
    expect(shield.trimMm![0]).toBeLessThan(jacket.trimMm![0]);
    expect(jacket.trimMm![1]).toBe(0);
    expect(wires).toEqual(["w1", "w2", "w3"]);
  });

  it("covers a bundle in order, a short piece in its middle, and a branch along each bundle", () => {
    const h = drawn({ nodes: [{ id: "bp1", kind: "branch", coverings: [{ kind: "heat-shrink" }] }] });
    h.bundles[0].coverings = [{ kind: "braid" }, { kind: "heat-shrink", lengthMm: 20 }];
    const covers = only(h).strands.filter((s) => s.cover);
    expect(covers.map((s) => s.pattern)).toEqual(["braid", "heat-shrink", "heat-shrink"]);
    expect(covers[1].radiusMm).toBeGreaterThan(covers[0].radiusMm);
    expect(covers[1].trimMm).toEqual([40, 40]);
    expect(covers[2].reachMm).toEqual([0, 14]);
  });

  it("puts a connector's body on what it mates, with the wires straight through it", () => {
    const h = drawn();
    expect(only(h).leadMm).toEqual([10, 0]);
    expect(harnessBodies(h)).toEqual([expect.objectContaining({
      id: "c1", samplesMm: [-4, 0, 0, 10, 0, 0], radiusMm: 6, box: { halfMm: 3, acrossMm: [-4, 1, 0] }, ends: ["obc", "obc"], wires: ["w1"],
    })]);
    expect(harnessBodies(h, new Set(["c1"]))).toEqual([]);
    h.bundles[0].run = null;
    expect(harnessSegments(h)).toEqual([]);
  });

  it("leaves a connector through its back, whichever way it was drawn", () => {
    const h = drawn();
    h.bundles[0].run!.points = [[0, 0, 0], [0, 6, 0], [0, 30, 0], [0, 90, 0]];
    const drawnAt = only(h).samplesMm;
    expect(drawnAt.slice(0, 6)).toEqual([0, 0, 0, 25, 0, 0]);
    // It goes on the way it left before it turns.
    expect(drawnAt[6]).toBeGreaterThan(25);
    expect(drawnAt.slice(-3)).toEqual([0, 90, 0]);
  });

  it("spreads wires across a connector whose contacts nobody has placed", () => {
    const [w1, w2] = only(drawn({ contacts: new Map(), wires: [{ id: "w1", at: ["c1"] }, { id: "w2", at: ["c1"] }] })).strands;
    expect([w1.endsMm, w2.endsMm]).toEqual([[[0, 2.5, 0], null], [[0, -2.5, 0], null]]);
  });
});

it("follows a harness as it is being shaped in CAD", () => {
  const end = (id: string, occ: string, pins: Record<string, Point3>) => ({ id, occ, at: { pins } });
  const own = { id: "h1", ...drawn(), ends: [end("c1", "obc", { 4: [1, 2, 3] }), end("c2", "eps", {})], wires: [{ id: "w1", a: { at: "c1", cavity: "4" }, b: { at: "c2", cavity: "1" } }] } as unknown as ViewHarness;
  const path: Point3[] = [[0, 0, 0], [50, 30, 0], [100, 0, 0]];
  const cad = { bundles: [], shape: { bundles: [{ id: "b1", kept: true, path }] } } as unknown as HarnessCad;
  const [h] = ownHarnesses([own], new Map([["h1", cad]]));
  expect(h.bundles[0].run!.points).toEqual(path);
  expect([...h.contacts]).toEqual([["c1 w1", [1, 2, 3]]]);
  expect(h.holders.get("c2")).toBe("eps");
  expect(ownHarnesses([own])[0].bundles[0].run!.points).toEqual(LINE);

  // Shaped here too: both are shown until someone chooses, and then the one from here.
  const clash = { ...cad, link: { live: true }, clashes: ["b1"], bundles: [{ bundle: "b1", state: "changed", path }] } as unknown as HarnessCad;
  const [both] = ownHarnesses([own], new Map([["h1", clash]]));
  expect([both.bundles[0].run!.points, both.theirs!.map((t) => t.points)]).toEqual([LINE, [path]]);
  const [kept] = ownHarnesses([own], new Map([["h1", { ...clash, clashes: [], keep: ["b1"] }]]));
  expect([kept.bundles[0].run!.points, kept.theirs]).toEqual([LINE, []]);
});

it("puts a package's harness where the package is, whatever it is moved to now", () => {
  const home: Pose = { translationMm: [0, 0, 100], rotation: [0, 0, 0, 1] };
  const scene = {
    items: [{ path: "stack", parent: null, translationMm: [500, 0, 0], rotation: [0, 0, 0, 1] }],
    harnesses: [{ at: "stack", id: "h2", name: "", ends: [], nodes: [], cables: [], wires: [{ id: "w1", ends: [{ at: "c1", pointMm: [1, 0, 0] }, { at: "c2", pointMm: null }] }],
      bundles: [{ id: "b1", a: "c1", b: "c2", run: { points: LINE, source: "cad", diameterMm: 1, section: [] } }] }],
  } as unknown as SystemScene;
  const [h] = packagedHarnesses(scene, new Map([["stack", home]]));
  expect([h.key, h.inside]).toEqual(["stack/h2", "stack"]);
  expect(h.bundles[0].run!.points[2]).toEqual([100, 0, 100]);
  expect([...h.contacts]).toEqual([["c1 w1", [1, 0, 100]]]);
});
