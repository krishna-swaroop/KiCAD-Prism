import { describe, expect, it } from "vitest";

import type { Pose, SceneItem, SystemCad, SystemDocument, SystemModel, SystemScene } from "../api";
import { placeConnector } from "./connector-marks";
import type { Drawn } from "./harness";
import { cadChanges, changeCount, harnessesShown, hiddenCount, hidePart, hideThings, matePlaces, matrixOf, NO_CHANGES, NOTHING_HIDDEN, ownPoses, quarterTurn, samePose, sceneDescriptor, spotIn, takeChanges, viewerPoint } from "./scene";

const at = (x: number, y = 0, z = 0): Pose => ({ translationMm: [x, y, z], rotation: [0, 0, 0, 1] });
const model = (key: string): SystemModel => ({ key, name: "fan.glb", kind: "glb", up: "y", boundsMm: { minMm: [0, 0, 0], maxMm: [1, 1, 1] }, url: `/m/${key}.glb` });
const item = (path: string, pose: Pose, more: Partial<SceneItem> = {}): SceneItem => ({
  path, parent: null, kind: "board", name: path, source: "mate", boundsMm: { minMm: [0, 0, -1], maxMm: [10, 10, 1] }, measured: null, restricted: false,
  asset: path, model: null, opened: false, ...pose, ...more,
});
const scene = (...items: SceneItem[]): SystemScene => ({ status: "ready", retryAfterSeconds: null, etag: "e1", items, assets: [], harnesses: [], mates: [] });
const document = (ids: string[], more: Partial<SystemDocument> = {}) => ({ occurrences: ids.map((id) => ({ id, name: id.toUpperCase() })), ...more }) as unknown as SystemDocument;
const cad = (items: SystemCad["items"], live = true): SystemCad => ({
  link: { tool: "solidcraft", design: "Stack", live, seenAt: "2026-01-01T00:00:00Z", linkedBy: "a" }, caughtUp: "e1", items, harnesses: {} });
const place = (id: string, pose: Pose, m: SystemModel | null = null) => ({ id, name: id, model: m, ...pose });

describe("poses", () => {
  it("turns about the system's axis where the thing stands", () => {
    const turned = quarterTurn(quarterTurn(at(5, 6, 7), 2), 0);
    expect(turned.translationMm).toEqual([5, 6, 7]);
    const m = matrixOf(turned);
    // Its X first points along Y, then up.
    expect([m[0], m[1], m[2]].map((v) => Math.abs(Math.round(v)))).toEqual([0, 0, 1]);
  });

  it("treats a quaternion and its negative as one", () => {
    expect(samePose(at(1), { translationMm: [1.005, 0, 0], rotation: [0, 0, 0, -1] })).toBe(true);
    expect(samePose(at(1), at(1.02))).toBe(false);
    const turned = (degrees: number): Pose => ({ ...at(1), rotation: [0, 0, Math.sin((degrees * Math.PI) / 360), Math.cos((degrees * Math.PI) / 360)] });
    expect(samePose(at(1), turned(0.005))).toBe(true);
    expect(samePose(at(1), turned(0.1))).toBe(false);
  });

  it("shows a pose just set before the scene is read again, and leaves out what was deleted", () => {
    const own = ownPoses(scene(item("a", at(0)), item("b", at(1)), item("a/x", at(2), { parent: "a" })), document(["a"], { poses: { a: at(9) } }));
    expect([...own]).toEqual([["a", at(9)]]);
  });
});

describe("a linked design", () => {
  const before = new Map([["a", at(0)], ["b", at(1)]]);
  const settled = { etag: "e1", poses: before };

  it("offers what it moved, and nothing while it is away", () => {
    const there = cad([place("a", at(4)), place("b", at(1))]);
    expect([...cadChanges(before, there, settled, document(["a", "b"])).moved]).toEqual([["a", at(4)]]);
    expect(cadChanges(before, { ...there, link: { ...there.link!, live: false } }, settled, document([]))).toBe(NO_CHANGES);
    expect(cadChanges(before, there, null, document([]))).toBe(NO_CHANGES);
  });

  it("does not take a move made in Prism for one of its own", () => {
    const now = new Map([["a", at(30)], ["b", at(1)]]);
    expect(cadChanges(now, cad([place("a", at(0))]), settled, document(["a", "b"])).moved.size).toBe(0);
  });

  it("brings its own parts and new shapes, but not a part deleted in Prism", () => {
    const doc = document([], { bodies: [{ id: "p1", name: "Fan", model: "old" }], retiredIds: ["p3"] });
    const own = new Map([["p1", at(0)]]);
    const there = cad([place("p1", at(0), model("new")), place("p2", at(2), model("two")), place("p3", at(3), model("three"))]);
    const changes = cadChanges(own, there, { etag: "e1", poses: own }, doc);
    expect(changeCount(changes)).toBe(2);
    expect(takeChanges(changes, there)).toEqual([
      { op: "set-body", id: "p1", model: "new" },
      { op: "add-body", id: "p2", name: "p2", model: "two" },
      { op: "set-poses", items: { p2: { ...at(2), measured: { tool: "solidcraft", design: "Stack" } } } },
    ]);
  });
});

describe("the drawing", () => {
  it("moves only top-level things, keeps contents in their package, and stands up Y-up models", () => {
    const things = scene(
      item("a", at(1)), item("p", at(2), { kind: "package", opened: true, asset: null }), item("p/x", at(3), { parent: "p" }),
      item("f", at(4), { kind: "body", asset: null, model: model("k"), boundsMm: null }),
    );
    const own = ownPoses(things, document(["a", "p"], { bodies: [{ id: "f", name: "Fan", model: "k" }] }));
    const { occurrences } = sceneDescriptor(things, own, { ...NO_CHANGES, moved: new Map([["a", at(8)]]) }, new Map([["a", "Main"]]), true);
    const by = Object.fromEntries(occurrences.map((o) => [o.path, o]));
    expect(by.a).toMatchObject({ kind: "board", label: "Main", movable: true });
    expect(by.a.worldMatrix[12]).toBe(8);
    expect(by.p).toMatchObject({ kind: "entry", group: true });
    expect(by["p/x"]).toMatchObject({ parent: "p" });
    expect(by["p/x"]).not.toHaveProperty("movable");
    expect(by.f.model?.matrixMm.slice(4, 7)).toEqual([0, 0, 1]);
    expect(sceneDescriptor(things, own, NO_CHANGES, new Map(), false).occurrences[0]).not.toHaveProperty("movable");
  });
});

it("gives every placed copy of a board its own asset, all of one bundle", () => {
  const things: SystemScene = {
    ...scene(item("a", at(0), { asset: "x@1" }), item("b", at(1), { asset: "x@1" }), item("c", at(2), { asset: null, restricted: true })),
    assets: [{ id: "x@1", status: "ready", bundleUrl: "/bundle", detail: null }],
  };
  const { assets, occurrences } = sceneDescriptor(things, ownPoses(things, document(["a", "b", "c"])), NO_CHANGES, new Map(), false);
  expect(assets.map((a) => [a.assetId, a.bundleUrl])).toEqual([["at:a", "/bundle"], ["at:b", "/bundle"]]);
  expect(occurrences.map((o) => o.assetId)).toEqual(["at:a", "at:b", null]);
});

it("draws a device or patch connector with a shape of its own as that shape, and a missing-model box otherwise", () => {
  const things = scene(
    item("d", at(0), { kind: "device", asset: null, model: model("k") }),
    item("pc1", at(1), { kind: "patch", asset: null, model: model("k") }),
    item("e", at(2), { kind: "device", asset: null }),
    item("pc2", at(3), { kind: "patch", asset: null }),
    item("pkg", at(4), { kind: "package", asset: null, opened: true }),
  );
  const own = new Map(["d", "pc1", "e", "pc2", "pkg"].map((id) => [id, at(0)]));
  const { occurrences } = sceneDescriptor(things, own, NO_CHANGES, new Map(), true);
  expect(occurrences.map((o) => [o.kind, o.model?.glbKey, (o as { standIn?: string }).standIn])).toEqual([
    ["body", "k", undefined],
    ["body", "k", undefined],
    ["entry", undefined, "missing"],
    ["entry", undefined, "missing"],
    ["entry", undefined, undefined],
  ]);
});

it("reuses unchanged harness descriptor entries when hiding or moving one board", async () => {
  const { ownHarnesses } = await import("./harness");
  const makeViewHarness = (id: string, occA: string, occB: string, x: number) => ({
    id,
    cables: [],
    nodes: [],
    ends: [
      { id: "c1", occ: occA, at: { normal: [1, 0, 0] as [number, number, number] } },
      { id: "c2", occ: occB, at: { normal: [-1, 0, 0] as [number, number, number] } },
    ],
    wires: [{ id: "w1", color: "red", a: { at: "c1" }, b: { at: "c2" } }],
    bundles: [{
      id: "b1", a: "c1", b: "c2",
      run: { points: [[x, 0, 0], [x + 50, 0, 0]] as [number, number, number][], source: "cad" as const, diameterMm: 2, section: [{ id: "w1", x: 0, y: 0, d: 1 }] },
    }],
  });
  const vh1 = makeViewHarness("h1", "a", "b", 0);
  const vh2 = makeViewHarness("h2", "b", "c", 100);
  const things = scene(item("a", at(0)), item("b", at(100)), item("c", at(200)));
  const own = ownPoses(things, document(["a", "b", "c"]));
  const drawn1 = ownHarnesses([vh1, vh2] as never);
  const desc1 = sceneDescriptor(things, own, NO_CHANGES, new Map(), true, drawn1, own, NOTHING_HIDDEN);
  // Hiding "a" drops h1 and reuses h2's exact descriptor entry reference.
  const descHidden = sceneDescriptor(things, own, NO_CHANGES, new Map(), true, drawn1, own, hideThings(NOTHING_HIDDEN, ["a"]));
  expect(descHidden.harnesses).toHaveLength(1);
  expect(descHidden.harnesses[0]).toBe(desc1.harnesses[1]);
  // A move commit with fresh JSON clones only rebuilds the moved harness h1 and reuses h2.
  const vh1Moved = makeViewHarness("h1", "a", "b", 25);
  const vh2Clone = makeViewHarness("h2", "b", "c", 100);
  const drawn2 = ownHarnesses([vh1Moved, vh2Clone] as never);
  expect(drawn2[0]).not.toBe(drawn1[0]);
  expect(drawn2[1]).toBe(drawn1[1]);
  const descMoved = sceneDescriptor(things, own, NO_CHANGES, new Map(), true, drawn2, own, NOTHING_HIDDEN);
  expect(descMoved.harnesses[0]).not.toBe(desc1.harnesses[0]);
  expect(descMoved.harnesses[1]).toBe(desc1.harnesses[1]);
  expect((descMoved.harnesses[0].segments[0] as { samplesMm: number[] }).samplesMm[0]).toBe(25);
});

it("keeps a point of a shape in the shape's own frame", () => {
  const turned: Pose = { translationMm: [100, 0, 0], rotation: [0, 0, Math.SQRT1_2, Math.SQRT1_2] };
  expect(spotIn(turned, [100, 5, 2], [0, 1, 0])).toEqual({ pointMm: [5, 0, 2], normal: [1, 0, 0] });
  expect(viewerPoint([1000, 2000, 3000], "z")).toEqual([1, -3, 2]);
});

it("puts a connector only on a device whose connectors are typed", () => {
  const spot = { pointMm: [1, 2, 3], normal: [0, 0, 1] } as const satisfies { pointMm: unknown; normal: unknown };
  const at = { pointMm: [...spot.pointMm] as [number, number, number], normal: [...spot.normal] as [number, number, number] };
  const system = { occurrences: [{ id: "w", name: "Wheel", kind: "device", source: {}, connectors: [{ name: "J1", pinCount: 4 }] }, { id: "b", name: "Main", kind: "board", source: {} }] } as SystemDocument;
  expect(placeConnector(system, { device: null, name: null }, "w", at)).toMatchObject({ name: "J2", op: { connectors: [{ name: "J1", pinCount: 4 }, { name: "J2", pinCount: 1, at }] } });
  expect(placeConnector(system, { device: "w", name: "J1" }, "w", at)).toMatchObject({ op: { connectors: [{ name: "J1", pinCount: 4, at }] } });
  expect(placeConnector(system, { device: "w", name: "J1" }, "b", at)).toEqual({ error: "Click Wheel" });
  const patched = { ...system, patches: [{ id: "pc1", name: "PC1", pinCount: 9 }] } as SystemDocument;
  expect(placeConnector(patched, { device: "pc1", name: "PC1" }, "pc1", at)).toMatchObject({ op: { op: "set-patch", id: "pc1", set: { at } } });
  expect(placeConnector(patched, { device: "pc1", name: "PC1" }, "w", at)).toEqual({ error: "Click PC1" });
  expect(placeConnector(system, { device: null, name: null }, "b", at)).toEqual({ error: "Main has the connectors of its part" });
});

it("puts a mating part's model face to face with its connector, pin 1 to pin 1", () => {
  const model = { key: "k", name: "Plug", kind: "step", up: "z", url: "/m.glb", boundsMm: { minMm: [0, 0, 0], maxMm: [1, 1, 1] } } as SystemModel;
  const h = {
    key: "h1", inside: null, holders: new Map([["c1", "a"]]), contacts: new Map(), bundles: [], cables: [], wires: [], nodes: [],
    housings: new Map([["c1", { atMm: [10, 0, 0], key: [0, 1, 0], normal: [1, 0, 0], sizeMm: [8, 4, 6] }]]),
  } as unknown as Drawn;
  const homes = new Map<string, Pose>([["a", { translationMm: [10, 0, 5], rotation: [0, 0, 0, 1] }]]);
  const [{ on, localMatrix: m }] = matePlaces([{ harness: "h1", end: "c1", model, matrixMm: [] }], [h], homes);
  expect(on).toBe("a");
  const at = (x: number, y: number, z: number) => [0, 1, 2].map((k) => m[k] * x + m[4 + k] * y + m[8 + k] * z + m[12 + k] + 0);
  expect(at(0, 0, 0)).toEqual([0, 0, -5]);
  // Its pin 1, at -X, is where the connector's is, and it mates towards the connector.
  expect(at(-1, 0, 0)).toEqual([0, 1, -5]);
  expect(at(0, 0, 1)).toEqual([-1, 0, -5]);
  expect(matePlaces([{ harness: "h2", end: "c1", model, matrixMm: [] }], [h], homes)).toEqual([]);
});

it("leaves out what is hidden, and keeps its board loaded", () => {
  const things = { ...scene(item("a", at(0)), item("a/x", at(1), { parent: "a" }), item("b", at(2))), assets: [{ id: "a", status: "ready" as const, bundleUrl: "/a" }, { id: "b", status: "ready" as const, bundleUrl: "/b" }] };
  const own = ownPoses(things, document(["a", "b"]));
  const hidden = hidePart(hideThings(NOTHING_HIDDEN, ["a"]), "b", "J4");
  const { assets, occurrences } = sceneDescriptor(things, own, NO_CHANGES, new Map(), false, [], new Map(), hidden);
  expect(occurrences.map((o) => o.path)).toEqual(["b"]);
  expect(occurrences[0]).toMatchObject({ hiddenParts: ["J4"] });
  expect(assets.map((a) => a.assetId)).toEqual(["at:a", "at:b"]);
  expect(hiddenCount(hidden)).toBe(2);
  // A part of something hidden whole is not counted again.
  expect(hiddenCount(hidePart(hidden, "a", "U1"))).toBe(2);
});

it("takes a harness away with what it joins, and the connectors of what is hidden off the others", () => {
  const body = { atMm: [0, 0, 0], key: [0, 1, 0], normal: [1, 0, 0], sizeMm: [8, 4, 6] };
  const loom = (key: string, on: string[], inside: string | null = null) => ({ key, inside, holders: new Map(on.map((id, i) => [`c${i}`, id])), housings: new Map(on.map((_, i) => [`c${i}`, body])) }) as unknown as Drawn;
  const all = [loom("h1", ["a", "b"]), loom("h2", ["a", "b", "c"]), loom("h3", ["b", "c"]), loom("h4", ["b", "b"]), loom("p/h5", [], "a")];
  expect(harnessesShown(all, NOTHING_HIDDEN)).toBe(all);
  const left = harnessesShown(all, hideThings(NOTHING_HIDDEN, ["a"]));
  expect(left.map((h) => [h.key, [...h.housings.keys()]])).toEqual([["h2", ["c1", "c2"]], ["h3", ["c0", "c1"]], ["h4", ["c0", "c1"]]]);
});
