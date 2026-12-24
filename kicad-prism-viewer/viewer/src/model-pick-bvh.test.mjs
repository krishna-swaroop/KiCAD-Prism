import assert from "node:assert/strict";
import test from "node:test";
import { rayTriangles } from "./model-pick.js";
import { rendererMayCoverPixel } from "./scene-renderer.js";

test("rayTriangles BVH matches exact triangle hit for meshes above BVH threshold", () => {
  const tris = 64;
  const pos = new Float32Array(tris * 9);
  for (let i = 0; i < tris; i += 1) {
    const z = -i * 0.5;
    pos.set([-1, -1, z, 1, -1, z, 0, 1, z], i * 9);
  }
  const hit = rayTriangles([{ position: pos, bounds: [-1, -1, -tris, 1, 1, 1] }], [0, 0, 5], [0, 0, -1]);
  assert.ok(hit);
  assert.ok(Math.abs(hit.t - 5) < 1e-6);
  const miss = rayTriangles([{ position: pos, bounds: [-1, -1, -tris, 1, 1, 1] }], [10, 10, 5], [0, 0, -1]);
  assert.equal(miss, null);
});

test("rendererMayCoverPixel rejects assets projected outside the picked pixel", () => {
  const identity = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
  const panel = { matrix: identity, viewport: { x: 0, y: 0, width: 100, height: 100 } };
  const renderer = { boardBounds: [-0.9, -0.9, 0.1, -0.5, -0.5, 0.2], occurrenceMatrices: [identity] };
  assert.equal(rendererMayCoverPixel(renderer, panel, { width: 100, height: 100 }, 15, 85), true);
  assert.equal(rendererMayCoverPixel(renderer, panel, { width: 100, height: 100 }, 85, 15), false);
});
