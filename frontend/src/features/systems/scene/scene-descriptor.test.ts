import { describe, expect, it } from "vitest";

import type { Matrix4, SceneBody, SystemScene } from "../api";
import {
  bodyForSelection, bodyId, buildSceneDescriptor, type DescriptorOccurrence, modelInstances, SYSTEM_SCENE_SCHEMA,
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

  it("draws a board from its bundle once per board body, and maps its clicks to the body", () => {
    const withBundle = scene(bodies);
    withBundle.models.carrier.bundleUrl = "/api/v1/projects/p1/bundle";
    const descriptor = buildSceneDescriptor(withBundle);
    expect(descriptor.assets).toEqual([
      { assetId: "carrier", status: "ready", bundleUrl: "/api/v1/projects/p1/bundle", bundleToBoard: null },
    ]);
    const boards = descriptor.occurrences.filter((o) => o.kind === "board");
    expect(boards.map((o) => [o.path, o.assetId, o.worldMatrix])).toEqual([["carrier#board", "carrier", translate(0, 0, 0)]]);
    expect(bodyId("carrier#board")).toBe("carrier");
    expect(bodyId("som-1")).toBe("som-1");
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
});
