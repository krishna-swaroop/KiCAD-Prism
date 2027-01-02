import assert from "node:assert/strict";
import test from "node:test";

import { Renderer } from "./renderer.js";
import { farthestFirst, lastHit, movingFaces } from "./scene-renderer.js";

test("a click takes the last pass that left something: passes share a depth buffer, so it is the nearest", () => {
  assert.equal(lastHit([[7, 0], [0, 0], [3, 1], [0, 0]]), 2);
  assert.equal(lastHit([[0, 0], [0, 0]]), -1);
  assert.equal(lastHit([]), -1);
});

test("seen-through boards draw from the farthest to the nearest", () => {
  // Looking down +z from the origin: depth is z.
  const matrix = new Float32Array(16);
  matrix[11] = 1;
  const at = (name, z) => ({ name, occurrenceMatrices: [Object.assign(new Float32Array(16), { 14: z })] });
  assert.deepEqual(farthestFirst([at("near", 1), at("far", 9), at("middle", 4)], matrix).map((r) => r.name), ["far", "middle", "near"]);
  assert.deepEqual(farthestFirst([{ name: "empty" }, at("far", 9)], matrix).map((r) => r.name), ["far", "empty"]);
});

test("faint layers drawn while moving are shared out, and every board keeps one", () => {
  assert.ok(movingFaces(1) > movingFaces(4));
  assert.ok(movingFaces(4) * 4 <= movingFaces(1));
  assert.equal(movingFaces(500), 1);
});

test("Renderer.dispose destroys per-board uniform/storage buffers, analytic and relief, and invalidate bumps host sceneVersion", () => {
  const destroyed = [];
  const track = (name) => ({ destroy() { destroyed.push(name); } });
  const host = { sceneVersion: 0, _ownGpuBytes: 1234 };
  const renderer = Object.create(Renderer.prototype);
  Object.assign(renderer, {
    disposed: false,
    shareFrom: host,
    version: 0,
    _ownGpuBytes: 999,
    entries: [],
    bundleCache: new Map(),
    placementBuffer: track("placementBuffer"),
    netMaskBuffer: track("netMaskBuffer"),
    layerOffsetBuffer: track("layerOffsetBuffer"),
    globalBuffer: track("globalBuffer"),
    analyticGlobalBuffer: track("analyticGlobalBuffer"),
    analytic: track("analytic"),
    relief: track("relief"),
  });
  renderer.invalidate();
  assert.equal(renderer.version, 1);
  assert.equal(host.sceneVersion, 1);
  assert.equal(renderer._ownGpuBytes, null);
  assert.equal(host._ownGpuBytes, null);
  renderer.dispose();
  assert.deepEqual(destroyed.sort(), [
    "analytic", "analyticGlobalBuffer", "globalBuffer", "layerOffsetBuffer", "netMaskBuffer", "placementBuffer", "relief",
  ]);
  assert.equal(renderer.placementBuffer, null);
  assert.equal(renderer.analyticGlobalBuffer, null);
});

test("SceneRenderer.gpuMemoryBytes counts host shared component allocations once across copies", async () => {
  const { SceneRenderer } = await import("./scene-renderer.js");
  const alloc = (size) => ({ size });
  const host = Object.create(Renderer.prototype);
  Object.assign(host, {
    canvas: { width: 10, height: 10 },
    stencil: false,
    sampleCount: 1,
    entries: [],
    sharedAllocations: new Map([
      ["comp:r1", { vertexAllocation: alloc(4000), indexAllocation: alloc(1000), refs: 2 }],
    ]),
    arenaSlackBytes: () => 0,
  });
  const makeChild = () => {
    const child = Object.create(Renderer.prototype);
    Object.assign(child, {
      shareFrom: host,
      canvas: host.canvas,
      stencil: false,
      sampleCount: 1,
      entries: [
        { kind: "component", sharedKey: "comp:r1", vertexAllocation: alloc(4000), indexAllocation: alloc(1000) },
      ],
    });
    return child;
  };
  const scene = Object.create(SceneRenderer.prototype);
  Object.assign(scene, { host, assets: new Map([["a", makeChild()], ["b", makeChild()]]), order: ["a", "b"], tubes: null });
  const expected = host.targetMemoryBytes() + 5000;
  assert.equal(scene.gpuMemoryBytes(), expected);
});
