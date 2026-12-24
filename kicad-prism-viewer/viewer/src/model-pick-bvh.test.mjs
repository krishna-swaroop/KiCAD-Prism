import assert from "node:assert/strict";
import test from "node:test";
import { rayTriangles } from "./model-pick.js";
import { rendererMayCoverPixel, SceneRenderer } from "./scene-renderer.js";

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

test("SceneRenderer.performPick does not skip assets outside laminate bounds and refreshes stale cull", async () => {
  const prevUsage = globalThis.GPUBufferUsage;
  const prevMapMode = globalThis.GPUMapMode;
  globalThis.GPUBufferUsage = { COPY_DST: 8, MAP_READ: 1 };
  globalThis.GPUMapMode = { READ: 1 };
  try {
    const identity = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
    const calls = { cull: 0, pick: 0 };
    const canvas = { width: 100, height: 100 };
    const mapped = new Uint32Array(64);
    mapped[0] = 1; // occurrence 1
    mapped[1] = 42; // feature 42
    const encoder = {
      beginRenderPass: () => ({ setViewport() {}, setScissorRect() {}, end() {} }),
      copyTextureToBuffer() {},
      finish: () => ({}),
    };
    const device = {
      createCommandEncoder: () => encoder,
      createBuffer: () => ({
        mapState: "unmapped",
        async mapAsync() { this.mapState = "mapped"; },
        getMappedRange() { return mapped.buffer; },
        unmap() { this.mapState = "unmapped"; },
        destroy() {},
      }),
      queue: { submit() {} },
    };
    const host = {
      canvas,
      device,
      alwaysInstanced: true,
      setOccurrences() {},
      resize() {},
      pickTexture: { format: "rg32uint", createView: () => ({}) },
      depthAttachment: () => ({}),
      decodePickTexel: (r, g) => ({ kind: "feature", occurrenceIndex: r - 1, featureId: g }),
    };
    const renderer = {
      occurrenceCount: 1,
      occurrenceBase: 0,
      occurrenceKeys: ["occ-1"],
      occurrenceMatrices: [identity],
      boardBounds: [-0.9, -0.9, 0.0, -0.5, -0.5, 0.01], // far from clicked pixel (85, 15)
      identityOnly: false,
      cullStale: true,
      encodeCull() { calls.cull += 1; this.cullStale = false; },
      picksBody: () => false,
      encodePick() { calls.pick += 1; },
    };
    const scene = new SceneRenderer(host);
    scene.assets.set("b1", renderer);
    scene.order = ["b1"];
    const hit = await scene.performPick(
      { matrix: identity, viewport: { x: 0, y: 0, width: 100, height: 100 } },
      85,
      15,
      () => ({}),
    );
    assert.equal(calls.cull, 1, "stale cull pass must run before pick pass");
    assert.equal(calls.pick, 1, "asset must not be skipped by bare boardBounds");
    assert.equal(hit.occurrenceKey, "occ-1");
    assert.equal(hit.featureId, 42);
  } finally {
    if (prevUsage === undefined) delete globalThis.GPUBufferUsage;
    else globalThis.GPUBufferUsage = prevUsage;
    if (prevMapMode === undefined) delete globalThis.GPUMapMode;
    else globalThis.GPUMapMode = prevMapMode;
  }
});
