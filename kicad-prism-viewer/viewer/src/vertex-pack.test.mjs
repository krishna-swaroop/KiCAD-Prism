import assert from "node:assert/strict";
import test from "node:test";
import { materialMergeKey, mergePrimitivesByMaterial } from "./bundle-geometry.js";
import { packPrimitiveForGpu } from "./vertex-pack.js";

test("materialMergeKey ignores material.name while preserving optical PBR differences", () => {
  const a = { name: "Mat_1", baseColor: [0.2, 0.3, 0.4, 1], metallic: 0.5, roughness: 0.4, emissive: [0, 0, 0] };
  const b = { name: "Mat_2", baseColor: [0.2, 0.3, 0.4, 1], metallic: 0.5, roughness: 0.4, emissive: [0, 0, 0] };
  const c = { name: "Mat_1", baseColor: [0.2, 0.3, 0.4, 1], metallic: 0.8, roughness: 0.4, emissive: [0, 0, 0] };
  assert.equal(materialMergeKey(a), materialMergeKey(b));
  assert.notEqual(materialMergeKey(a), materialMergeKey(c));
  const prim = (material) => ({
    position: new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0]),
    normal: new Float32Array([0, 0, 1, 0, 0, 1, 0, 0, 1]),
    netId: new Uint32Array([0, 0, 0]),
    objectFeatureId: new Uint32Array([1, 1, 1]),
    indices: new Uint32Array([0, 1, 2]),
    bounds: [0, 0, 0, 1, 1, 0],
    material,
  });
  const merged = mergePrimitivesByMaterial([prim(a), prim(b), prim(c)]);
  assert.equal(merged.length, 2);
  assert.equal(merged[0].material.name, "Mat_1");
});

test("packPrimitiveForGpu quantizes vertices to 20-byte stride and packs 16-bit indices", () => {
  const packed = packPrimitiveForGpu({
    position: new Float32Array([0, 0, 0, 2, 0, 0, 0, 4, 0]),
    normal: new Float32Array([0, 0, 1, 0, 0, 1, 0, 0, 1]),
    netId: new Uint32Array([3, 3, 3]),
    objectFeatureId: new Uint32Array([9, 9, 9]),
    indices: new Uint32Array([0, 1, 2]),
  });
  assert.equal(packed.vertices.byteLength, 60);
  assert.equal(packed.indexFormat, "uint16");
  assert.equal(packed.indices.length, 4);
  assert.equal(packed.indexCount, 3);
  assert.deepEqual(packed.quantMin, [0, 0, 0]);
  assert.deepEqual(packed.quantSize, [2, 4, 1]);
  const words = new Uint32Array(packed.vertices);
  assert.equal(words[3], 3);
  assert.equal(words[4], 9);
});

test("Renderer shares component arena allocations across copies and counts them once", async () => {
  const { Renderer } = await import("./renderer.js");
  let allocs = 0;
  let frees = 0;
  const makeArena = () => ({
    alloc: (size) => { allocs += 1; return { size, id: allocs }; },
    write() {},
    free: () => { frees += 1; },
  });
  const owner = Object.create(Renderer.prototype);
  owner.shareFrom = null;
  owner.geometryArenas = { vertex: makeArena(), index: makeArena() };
  owner.sharedAllocations = new Map();
  owner.entries = [];
  owner.freeDrawSlots = [];
  owner.freeSlots = [];
  owner.nextEntryId = 1;
  owner.canvas = { width: 0, height: 0 };
  owner.bundleCache = { clear() {} };
  owner.invalidate = () => {};
  owner.allocateDrawSlot = () => 0;
  owner.makeBindGroup = () => ({});
  owner.allocSlot = () => 0;
  owner.setSlot = () => {};
  owner.arenaSlackBytes = () => 0;
  const child = Object.create(Renderer.prototype);
  Object.assign(child, {
    shareFrom: owner, entries: [], freeDrawSlots: [], freeSlots: [], nextEntryId: 1,
    bundleCache: { clear() {} }, invalidate() {}, allocateDrawSlot: () => 0,
    makeBindGroup: () => ({}), allocSlot: () => 0, setSlot() {},
  });
  const packed = packPrimitiveForGpu({
    position: new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0]),
    normal: new Float32Array([0, 0, 1, 0, 0, 1, 0, 0, 1]),
    netId: new Uint32Array([0, 0, 0]),
    objectFeatureId: new Uint32Array([1, 1, 1]),
    indices: new Uint32Array([0, 1, 2]),
  });
  const e1 = owner.addPrimitive({ packed, bounds: [0, 0, 0, 1, 1, 0] }, { kind: "component", shareKey: "u#0" });
  const e2 = child.addPrimitive({ packed, bounds: [0, 0, 0, 1, 1, 0] }, { kind: "component", shareKey: "u#0" });
  assert.equal(allocs, 2);
  assert.equal(owner.sharedAllocations.get("u#0").refs, 2);
  assert.equal(owner.gpuMemoryBytes(), 60 + 8);
  owner.removeEntries([e1]);
  assert.equal(frees, 0);
  child.removeEntries([e2]);
  assert.equal(frees, 2);
  assert.equal(owner.sharedAllocations.size, 0);
});
