import { describe, expect, it } from "vitest";

import type { DocumentHarness, Matrix4, SceneBody, SystemScene, ViewHarness } from "../api";
import {
  boardBodiesOf, bodyForSelection, buildSceneDescriptor, coveringLook, type DescriptorOccurrence, harnessDescriptors, mateAnchors, modelInstances,
  parseWaypoint, PATHWAYS, pathwayDescriptor, SYSTEM_SCENE_SCHEMA, TUBE_RADIUS_MM, waypointId,
} from "./scene-descriptor";

const modelled = (occurrences: { kind: string }[]) => occurrences.filter((o): o is DescriptorOccurrence => o.kind === "body");

const translate = (x: number, y: number, z: number): Matrix4 => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1];
/** glTF metres, y up → body mm, z up: (x, y, z) → (1000x, −1000z, 1000y). */
const GLTF_TO_BODY: Matrix4 = [1000, 0, 0, 0, 0, 0, 1000, 0, 0, -1000, 0, 0, 0, 0, 0, 1];

function body(id: string, model: string | null, matrix: Matrix4, path = [id]): SceneBody {
  return { id, path, name: id.toUpperCase(), kind: "board", source: "mate", model, matrix };
}

function scene(bodies: SceneBody[]): SystemScene {
  return {
    systemId: "sys_1", revision: 7, status: "ready", root: "carrier",
    models: {
      carrier: { url: "/api/v1/carrier.glb", toBody: GLTF_TO_BODY },
      som: { url: "/api/v1/som.glb", toBody: translate(0, 0, -1.6) },
    },
    bodies,
  };
}

/** The viewer's composition (system-placement.js modelOccurrenceMatrix): world × matrixMm, column-major. */
function apply(matrices: Matrix4[], point: [number, number, number]): number[] {
  let p = [...point, 1];
  for (const m of [...matrices].reverse()) {
    p = [0, 1, 2, 3].map((row) => m[row] * p[0] + m[4 + row] * p[1] + m[8 + row] * p[2] + m[12 + row] * p[3]);
  }
  return p.slice(0, 3);
}

describe("system scene descriptor", () => {
  const bodies = [
    body("carrier", "carrier", translate(0, 0, 0)),
    body("som-1", "som", translate(10, 0, 5)),
    body("som-2", "som", translate(40, 0, 5)),
    body("bare", null, translate(0, 0, 0)),
    body("lost", "missing", translate(0, 0, 0)),
  ];

  it("groups the bodies by model: one model key, one instanced set", () => {
    const groups = modelInstances(scene(bodies));
    expect([...groups.keys()]).toEqual(["carrier", "som"]);
    expect(groups.get("som")?.map((b) => b.id)).toEqual(["som-1", "som-2"]);
  });

  it("draws each modelled body once, sharing its model's key and URL; no model, nothing drawn", () => {
    const descriptor = buildSceneDescriptor(scene(bodies));
    expect(descriptor.schema).toBe(SYSTEM_SCENE_SCHEMA);
    expect(descriptor.occurrences.map((o) => o.path)).toEqual(["carrier", "som-1", "som-2"]);
    const soms = modelled(descriptor.occurrences).filter((o) => o.model.glbKey === "som");
    expect(new Set(soms.map((o) => o.model.url))).toEqual(new Set(["/api/v1/som.glb"]));
    expect(soms.every((o) => o.kind === "body" && !o.movable && o.label.startsWith("SOM"))).toBe(true);
  });

  it("places a body's model at matrix × toBody", () => {
    const descriptor = buildSceneDescriptor(scene([body("carrier", "carrier", translate(1, 2, 3))]));
    const [occurrence] = modelled(descriptor.occurrences);
    expect(occurrence.worldMatrix).toEqual(translate(1, 2, 3));
    expect(occurrence.model.matrixMm).toEqual(GLTF_TO_BODY);
    // glTF (0.01, 0.002, 0) m → body (10, 0, 2) mm → root (11, 2, 5) mm.
    const at = apply([occurrence.worldMatrix, occurrence.model.matrixMm], [0.01, 0.002, 0]);
    [11, 2, 5].forEach((value, index) => expect(at[index]).toBeCloseTo(value, 9));
  });

  it("draws a board body from its bundle alone, at the body's path, movable like any body", () => {
    const withBundle = scene([{ ...bodies[0], source: "free" as const }, ...bodies.slice(1),
      body("carrier-2", "carrier", translate(0, 0, -20))]);
    withBundle.models.carrier.bundleUrl = "/api/v1/projects/p1/bundle";
    const descriptor = buildSceneDescriptor(withBundle);
    // One asset per occurrence (V2): an analytic board draws one placement of its asset.
    expect(descriptor.assets).toEqual([
      { assetId: "occurrence:carrier", status: "ready", bundleUrl: "/api/v1/projects/p1/bundle", bundleToBoard: null },
      { assetId: "occurrence:carrier-2", status: "ready", bundleUrl: "/api/v1/projects/p1/bundle", bundleToBoard: null },
    ]);
    // Its parts come with the bundle (instanced, loaded on approach): no parts model drawn beside it.
    const carrier = descriptor.occurrences.filter((o) => o.path === "carrier");
    expect(carrier.map((o) => [o.kind, o.assetId, o.worldMatrix, o.movable, "model" in o]))
      .toEqual([["board", "occurrence:carrier", translate(0, 0, 0), true, false]]);
    expect(carrier[0].pose).toMatchObject({ translationMm: [0, 0, 0] });
    expect(descriptor.occurrences.find((o) => o.path === "som-1")).toMatchObject({ kind: "body", model: { glbKey: "som" } });
  });

  it("lights the selected occurrence's body, or the first body under it", () => {
    const nested = scene([
      body("carrier", "carrier", translate(0, 0, 0)),
      body("pkg/a", "som", translate(0, 0, 0), ["pkg", "a"]),
      body("pkg/b", "som", translate(0, 0, 0), ["pkg", "b"]),
      body("bare", null, translate(0, 0, 0)),
    ]);
    expect(bodyForSelection(nested, "carrier")).toBe("carrier");
    expect(bodyForSelection(nested, "pkg")).toBe("pkg/a");
    expect(bodyForSelection(nested, "bare")).toBeNull();
    expect(bodyForSelection(nested, "c1")).toBeNull();
    expect(bodyForSelection(nested, null)).toBeNull();
  });

  it("lets the gizmo move a free or unplaced top-level body, posed where it sits", () => {
    const free = { ...body("dev", "som", translate(5, 6, 7)), source: "free" as const };
    const inner = { ...body("pkg/inner", "som", translate(0, 0, 0), ["pkg", "inner"]), source: "free" as const };
    const occurrences = modelled(buildSceneDescriptor(scene([free, inner])).occurrences);
    const dev = occurrences.find((o) => o.path === "dev");
    expect(dev?.movable).toBe(true);
    expect(dev?.pose?.translationMm).toEqual([5, 6, 7]);
    expect(dev?.pose?.rotation).toEqual([0, 0, 0, 1]);
    expect(occurrences.find((o) => o.path === "pkg/inner")?.movable).toBe(false);
  });
});

describe("packages (V2 group entries)", () => {
  const pkg: SceneBody = { id: "eps", path: ["eps"], name: "EPS", kind: "package", source: "free", model: null,
    matrix: translate(100, 0, 0) };
  const inner: SceneBody = { ...body("eps/pcu", "som", translate(100, 20, 0), ["eps", "pcu"]), parent: "eps", source: "root" };

  it("draws a free package as a movable group entry whose contents follow it", () => {
    const descriptor = buildSceneDescriptor(scene([pkg, inner]));
    const entry = descriptor.occurrences.find((o) => o.path === "eps");
    expect(entry).toMatchObject({ kind: "entry", group: true, movable: true, assetId: null });
    const child = descriptor.occurrences.find((o) => o.path === "eps/pcu");
    expect(child).toMatchObject({ parent: "eps", movable: false, localMatrix: translate(0, 20, 0) });
  });

  it("keeps a mated package in place, and selects a package as itself", () => {
    const descriptor = buildSceneDescriptor(scene([{ ...pkg, source: "mate" }, inner]));
    expect(descriptor.occurrences.find((o) => o.path === "eps")?.movable).toBe(false);
    expect(bodyForSelection(scene([pkg, inner]), "eps")).toBe("eps");
  });
});

describe("mated groups (V2 group roots)", () => {
  const place = (occ: string, source: "root" | "mate" | "free" | "unplaced", via: string | null = null) =>
    ({ occ, source, via, pose: { x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0, matrix: translate(0, 0, 0) } });
  const end = (occ: string) => ({ occ, conn: "J1" });
  const connections = [{ id: "m1", kind: "mate", a: end("eps"), b: end("bat") },
    { id: "m2", kind: "mate", a: end("bat"), b: end("cell") }, { id: "m3", kind: "mate", a: end("obc"), b: end("cmbd") }];
  const view = { placement: { root: "cmbd", loops: [], occurrences: [
    place("cmbd", "root"), place("obc", "mate", "m3"), place("eps", "free"), place("bat", "mate", "m1"), place("cell", "mate", "m2")] } };

  it("anchors a mated occurrence at its group's free one, the root's group at the root", () => {
    const anchors = mateAnchors(view as unknown as Parameters<typeof mateAnchors>[0], connections);
    expect([...anchors]).toEqual([["obc", "cmbd"], ["bat", "eps"], ["cell", "eps"]]);
    const descriptor = buildSceneDescriptor(scene([body("bat", "carrier", translate(0, 0, 0))]), [], anchors);
    expect(descriptor.occurrences[0]).toMatchObject({ path: "bat", movable: false, moveWith: "eps" });
  });
});

describe("harness tubes", () => {
  const view = [{
    id: "h1", name: "H", ends: [], wires: [], assemblies: [], cables: [], bom: [],
    nodes: [{ id: "n1", kind: "breakout", name: "N1", ways: null, plug: null, receptacle: null, used: 0, assemblies: [] }],
    bundles: [
      { id: "b1", a: "e1", b: "n1", lengthMm: null, assembly: null, wires: [],
        pointsMm: [[0, 0, 0], [0, 10, 0], [5, 10, 0]] },
      { id: "b2", a: "n1", b: "e2", lengthMm: null, assembly: null, wires: [], pointsMm: null },
    ],
  }] as ViewHarness[];
  const doc = [{ id: "h1", name: "H", ends: [], wires: [], bundles: [],
    nodes: [{ id: "n1", kind: "breakout", name: "N1", pose: { x: 5, y: 10, z: 0, rx: 0, ry: 0, rz: 0 } }] }] as DocumentHarness[];

  it("draws a covered bundle thicker, in its covering's colour and pattern", () => {
    const covered = [{ ...view[0], bundles: [{ ...view[0].bundles[0], covering: { kind: "braid" } }] }] as ViewHarness[];
    const [tube] = harnessDescriptors(covered, doc, null)[0].segments;
    expect(tube).toMatchObject({ pattern: "braid", color: coveringLook({ kind: "braid" }).color });
    expect(tube.radiusMm).toBeGreaterThan(TUBE_RADIUS_MM);
    expect(coveringLook(null)).toEqual({ radiusMm: TUBE_RADIUS_MM });
  });

  it("draws a bundle with a polyline as a tube with a handle per waypoint, and placed breakouts", () => {
    const [h] = harnessDescriptors(view, doc, "h1/b1:0");
    const [tube] = h.segments;
    expect(tube).toMatchObject({ id: "b1", radiusMm: TUBE_RADIUS_MM, selected: false });
    // The viewer derives rounded tube samples from `pathMm` + `normals` (tube-path.js).
    expect(tube.pathMm).toEqual([[0, 0, 0], [0, 10, 0], [5, 10, 0]]);
    expect(tube.normals).toEqual([null, null]);
    expect(h.handles).toEqual([
      { id: waypointId("b1", 0), kind: "waypoint", positionMm: [0, 10, 0], selected: true },
      { id: "n1", kind: "branch-point", positionMm: [5, 10, 0], selected: false },
    ]);
    expect(buildSceneDescriptor(scene([]), [h]).showHarnesses).toBe(true);
  });

  it("draws an unrouted bundle solid along its suggested route, with no waypoint handles", () => {
    const suggested = [{ ...view[0], bundles: [{ id: "b3", a: "e1", b: "e2", lengthMm: null, assembly: null, wires: [],
      pointsMm: [[0, 0, 0], [0, 0, -20]], suggestedMm: [[0, 0, 10], [40, 0, 10], [40, 0, -30], [0, 0, -30]] }] }] as ViewHarness[];
    const [h] = harnessDescriptors(suggested, [], null);
    const [tube] = h.segments;
    expect(tube.preview).toBeUndefined();
    expect(tube.pathMm?.[0]).toEqual([0, 0, 0]);
    expect(tube.pathMm?.[tube.pathMm.length - 1]).toEqual([0, 0, -20]);
    expect(Math.max(...(tube.pathMm ?? []).map((p) => p[0]))).toBeGreaterThan(30);
    expect(h.handles).toEqual([]);
  });

  it("draws a bundle with a known section wire by wire, a twist turning, the tracked net's wires lit", () => {
    const section = { packedMm: 3, members: [
      { kind: "twist", id: "cb1", wires: ["w1", "w2"], dMm: 2, xMm: -0.5, yMm: 0, layMm: 12 },
      { kind: "wire", id: "w3", wires: ["w3"], dMm: 1, xMm: 1, yMm: 0 },
    ] } as const;
    const wire = (id: string, base: string) => ({ id, colour: { base }, odMm: 1 });
    const sectioned = [{ ...view[0], wires: [wire("w1", "red"), wire("w2", "black"), wire("w3", "blue")],
      bundles: [{ ...view[0].bundles[0], section }] }] as unknown as ViewHarness[];
    const green: [number, number, number, number] = [0, 1, 0, 1];
    const lit = { bundles: new Map([["h1/b1", green]]), wires: new Map([["h1/w3", green]]) };
    const [tube] = harnessDescriptors(sectioned, doc, null, () => null, lit)[0].segments;
    expect(tube.radiusMm).toBe(1.5);
    expect(tube.strands).toHaveLength(3);
    expect(tube.strands?.[0]).toMatchObject({ ringMm: 0.5, layMm: 12, phase: 0, radiusMm: 0.5 });
    expect(tube.strands?.[1].phase).toBeCloseTo(Math.PI);
    expect(tube.strands?.[2]).toMatchObject({ xMm: 1, radiusMm: 0.5, color: [0, 1, 0, 1] });
    // Covered, the covering draws alone, sized from the section.
    const covered = [{ ...sectioned[0], bundles: [{ ...sectioned[0].bundles[0], covering: { kind: "heat-shrink" } }] }] as ViewHarness[];
    const [sleeve] = harnessDescriptors(covered, doc, null)[0].segments;
    expect(sleeve.strands).toBeUndefined();
    expect(sleeve.radiusMm).toBeCloseTo(1.8);
  });

  it("names the bodies a tube's ends hang on, and none at a node", () => {
    const ended = [{ ...view[0], ends: [{ id: "e1", occ: "occ1" }] }] as unknown as ViewHarness[];
    const [tube] = harnessDescriptors(ended, doc, null, (occ) => `${occ}-body`)[0].segments;
    expect(tube.ends).toEqual(["occ1-body", null]);
  });

  it("reads a waypoint handle back to its bundle and index", () => {
    expect(parseWaypoint(waypointId("b-1", 3))).toEqual({ bundle: "b-1", index: 3 });
    expect(parseWaypoint("n1")).toBeNull();
  });
});

describe("pathways", () => {
  it("draw as thin coloured tubes through their points, and a one-point or empty list draws nothing", () => {
    const [drawn] = pathwayDescriptor([
      { id: "p1", name: "Spine", points: [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 50 }, { x: 20, y: 0, z: 50 }] },
      { id: "p2", name: "Stub", points: [{ x: 1, y: 1, z: 1 }] },
    ]);
    expect(drawn.harness).toBe(PATHWAYS);
    expect(drawn.handles).toEqual([]);
    expect(drawn.segments).toHaveLength(1);
    expect(drawn.segments[0]).toMatchObject({ id: "p1", samplesMm: [0, 0, 0, 0, 0, 50, 20, 0, 50], radiusMm: TUBE_RADIUS_MM / 2, selected: false });
    expect(drawn.segments[0].color).toHaveLength(4);
    expect(pathwayDescriptor([])).toEqual([]);
  });
});

describe("boardBodiesOf", () => {
  it("expands a package occurrence to every drawn child board body and skips non-board devices", () => {
    const pkgScene: SystemScene = {
      systemId: "sys_pkg", revision: 1, status: "ready", root: "eps",
      models: {
        hpdrm: { url: "/api/hpdrm.glb", toBody: GLTF_TO_BODY, bundleUrl: "/api/hpdrm/bundle" },
        mppt: { url: "/api/mppt.glb", toBody: GLTF_TO_BODY, bundleUrl: "/api/mppt/bundle" },
        box: { url: "/api/box.glb", toBody: GLTF_TO_BODY },
      },
      bodies: [
        { id: "eps", path: ["eps"], name: "EPS", kind: "package", source: "root", model: null, matrix: translate(0, 0, 0) },
        { id: "eps/hpdrm", path: ["eps", "hpdrm"], name: "HPDRM", kind: "board", source: "root", parent: "eps", model: "hpdrm", matrix: translate(0, 0, 0) },
        { id: "eps/mppt", path: ["eps", "mppt"], name: "MPPT", kind: "board", source: "mate", parent: "eps", model: "mppt", matrix: translate(0, 0, 20) },
        { id: "eps/box", path: ["eps", "box"], name: "BOX", kind: "device", source: "free", parent: "eps", model: "box", matrix: translate(0, 0, 40) },
      ],
    };
    expect(bodyForSelection(pkgScene, "eps")).toBe("eps");
    expect(boardBodiesOf(pkgScene, "eps")).toEqual(["eps/hpdrm", "eps/mppt"]);
    expect(boardBodiesOf(pkgScene, "eps/hpdrm")).toEqual(["eps/hpdrm"]);
    expect(boardBodiesOf(pkgScene, "missing")).toEqual([]);
  });
});
