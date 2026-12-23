import { describe, expect, it } from "vitest";

import type { HarnessCad, Point3, Pose, SystemScene, ViewHarness } from "../api";
import { harnessSegments, ownHarnesses, packagedHarnesses, smooth, type Drawn } from "./harness";

const LINE: Point3[] = [[0, 0, 0], [50, 0, 0], [100, 0, 0]];
const drawn = (more: Partial<Drawn> = {}): Drawn => ({
  key: "h1", nodes: [{ id: "bp1", kind: "branch" }], cables: [], inside: null, holders: new Map([["c1", "obc"]]), contacts: new Map([["c1 w1", [-3, 1, 0]]]),
  wires: [{ id: "w1", color: "red" }, { id: "w2" }],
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

  it("smooths only what Prism worked out itself", () => {
    const h = drawn();
    h.bundles[0].run!.source = "estimated";
    expect(only(h).samplesMm.length).toBeGreaterThan(LINE.length * 3);
    expect(smooth([[0, 0, 0], [10, 5, 0], [20, 0, 0]])).toContainEqual([10, 5, 0]);
    h.bundles[0].run = null;
    expect(harnessSegments(h)).toEqual([]);
  });
});

it("follows a harness as it is being shaped in CAD", () => {
  const end = (id: string, occ: string, pins: Record<string, Point3>) => ({ id, occ, at: { pins } });
  const own = { id: "h1", ...drawn(), ends: [end("c1", "obc", { 4: [1, 2, 3] }), end("c2", "eps", {})], wires: [{ id: "w1", a: { at: "c1", cavity: "4" }, b: { at: "c2", cavity: "1" } }] } as unknown as ViewHarness;
  const path: Point3[] = [[0, 0, 0], [50, 30, 0], [100, 0, 0]];
  const cad = { shape: { bundles: [{ id: "b1", kept: true, path }] } } as unknown as HarnessCad;
  const [h] = ownHarnesses([own], new Map([["h1", cad]]));
  expect(h.bundles[0].run!.points).toEqual(path);
  expect([...h.contacts]).toEqual([["c1 w1", [1, 2, 3]]]);
  expect(h.holders.get("c2")).toBe("eps");
  expect(ownHarnesses([own])[0].bundles[0].run!.points).toEqual(LINE);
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
