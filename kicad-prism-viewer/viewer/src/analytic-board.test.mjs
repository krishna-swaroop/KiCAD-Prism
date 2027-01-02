import assert from "node:assert/strict";
import test from "node:test";
import { analyticOperationFeature, applyAnalyticVectors, attachAnalyticPack, describeAnalyticHit, fieldAlongRay, operationSliceKey, planArrows, sampleFieldRaster, viaOperations } from "./analytic-board.js";
import { encodeLowered } from "./analytic-lower-cache.js";
import { ANALYTIC_OPERATION_FEATURES } from "./analytic-scene.js";
import { AnalyticRenderer } from "./analytic-renderer.js";
import { SharedGeometry } from "./shared-geometry.js";

// A 4 x 2 raster of v = x (mm) on a 1 mm pitch, origin at (0, 0); one hole.
const field = {
  originMm: [0, 0],
  pitchMm: [1, 1],
  width: 4,
  height: 2,
  values: new Float32Array([0.5, 1.5, 2.5, 3.5, 0.5, 1.5, NaN, 3.5]),
};

test("the field is sampled bilinearly between texel centres", () => {
  assert.equal(sampleFieldRaster(field, [1.0, 0.5]), 1.0);
  assert.equal(sampleFieldRaster(field, [0.5, 0.5]), 0.5);
});

test("a missing neighbour falls back to the nearest texel, and off the raster is NaN", () => {
  // Near texel (1,1), whose right neighbour (2,1) holds no value.
  assert.equal(sampleFieldRaster(field, [1.6, 1.2]), 1.5);
  assert.ok(Number.isNaN(sampleFieldRaster(field, [9, 9])));
});

test("a ray meets the nearest slice that has a value under it", () => {
  const slice = (key, z, values = field.values) => ({ key, z, layerId: 0, field: { ...field, values } });
  const state = {
    analytic: {
      slices: [
        slice("copper.back", 0.0, field.values.map(() => 7)),
        slice("copper.front", 0.0016),
        { key: "copper.mid", z: 0.0008, layerId: 0, field: null },
      ],
    },
  };
  // Straight down at board (1.0, 0.5) mm: world (0.001, -0.0005), from above.
  const ray = { origin: [0.001, -0.0005, 0.01], direction: [0, 0, -1] };
  const hit = fieldAlongRay(state, ray, null);
  assert.equal(hit.sliceKey, "copper.front");
  assert.equal(hit.value, 1.0);
  assert.deepEqual(hit.boardMm.map((v) => Math.round(v * 1e6) / 1e6), [1, 0.5]);
  // From below, the back slice comes first.
  const below = fieldAlongRay(state, { origin: [0.001, -0.0005, -0.01], direction: [0, 0, 1] }, null);
  assert.equal(below.sliceKey, "copper.back");
});

test("an operation's slice is its chunk's", () => {
  const header = { chunks: [
    { slice_key: "copper.front", first_operation_index: 0, operation_count: 3 },
    { slice_key: "copper.in4", first_operation_index: 3, operation_count: 2 },
  ] };
  assert.equal(operationSliceKey(header, 2), "copper.front");
  assert.equal(operationSliceKey(header, 3), "copper.in4");
  assert.equal(operationSliceKey(header, 5), null);
});

test("the picked slice is read even with another slice nearer the ray's origin", () => {
  const slice = (key, z) => ({ key, z, layerId: 0, field: { ...field } });
  const state = { analytic: { slices: [slice("copper.front", 0.001), slice("copper.in4", 0)] } };
  // The ray starts between the two faces: unrestricted it can only see in4.
  const ray = { origin: [0.001, -0.0005, 0.0005], direction: [0, 0, -1] };
  assert.equal(fieldAlongRay(state, ray, null).sliceKey, "copper.in4");
  const picked = fieldAlongRay(state, ray, null, "copper.front");
  assert.equal(picked.sliceKey, "copper.front");
  assert.deepEqual(picked.world.map((v) => Math.round(v * 1e9) / 1e9), [0.001, -0.0005, 0.001]);
});

test("hidden layers are skipped along the ray", () => {
  const state = { analytic: { slices: [
    { key: "copper.front", z: 0.0016, layerId: 1, field: { ...field } },
    { key: "copper.in4", z: 0.0008, layerId: 4, field: { ...field } },
  ] } };
  const ray = { origin: [0.001, -0.0005, 0.01], direction: [0, 0, -1] };
  assert.equal(fieldAlongRay(state, ray, null, null, new Set([4])).sliceKey, "copper.in4");
  assert.equal(fieldAlongRay(state, ray, null, null, new Set([2])), null);
});

test("with reach, copper smaller than a texel still stops the ray", () => {
  // Front has one texel of copper at (1, 0); the ray lands just outside its reach-0 sample.
  const pad = { ...field, values: new Float32Array([NaN, 9, NaN, NaN, NaN, NaN, NaN, NaN]) };
  const state = { analytic: { slices: [
    { key: "copper.front", z: 0.0016, layerId: 1, field: pad },
    { key: "copper.back", z: 0, layerId: 2, field: { ...field } },
  ] } };
  const ray = { origin: [0.0021, -0.0004, 0.01], direction: [0, 0, -1] };
  assert.equal(fieldAlongRay(state, ray, null).sliceKey, "copper.back");
  const reached = fieldAlongRay(state, ray, null, null, null, 1);
  assert.equal(reached.sliceKey, "copper.front");
  assert.equal(reached.value, 9);
});

test("plane copper with a per-operation value reads the raster, not a via barrel", async () => {
  // The run's per-operation values cover planes as well as barrels; only the pack's barrels are barrels.
  const state = {
    overlay: { kind: "field_grid", quantity: "voltage_v", units: "V", barrels: [0.9, 0.8] },
    barrelOperations: new Set([1]),
    pack: { binding: () => null },
  };
  const field = { value: 0.85, sliceKey: "copper.in4", boardMm: [1, 2], world: [0.001, -0.002, 0] };
  const plane = await describeAnalyticHit(state, 0, field);
  assert.equal(plane.sliceKey, "copper.in4");
  assert.equal(plane.value, 0.85);
  const barrel = await describeAnalyticHit(state, 1, field);
  assert.equal(barrel.sliceKey, "via barrel");
  assert.equal(barrel.value, 0.8);
});

test("arrows follow the field on each copper face, sized against a high quantile", () => {
  // 10 x 10 mm, J = (2, 0) on the left half and (0, 0.5) on the right; board Y down.
  const raster = (f) => ({ originMm: [0, 0], pitchMm: [1, 1], width: 10, height: 10,
    values: Float32Array.from({ length: 100 }, (_, k) => f(k % 10)) });
  const jx = new Map([["copper.front", raster((i) => (i < 5 ? 2 : 0))]]);
  const jy = new Map([["copper.front", raster((i) => (i < 5 ? 0 : 0.5))]]);
  const face = { key: "copper.front", role: "copper", face: "top", bottom: false, z: 0.001, layerId: 3, bounds: [0, 0, 10, 10] };
  const other = { ...face, face: "bottom", z: 0.0009 };
  const arrows = planArrows([face, other], jx, jy, { spacingMm: 2 });
  assert.equal(arrows.count, 25);
  assert.equal(arrows.max, 2);
  assert.equal(arrows.reference, 2);
  const floats = new Float32Array(arrows.data);
  const words = new Uint32Array(arrows.data);
  const round = (values) => [...values].map((v) => Math.round(v * 1e6) / 1e6 + 0);
  // The first arrow, at (1, 1) mm, points +x full length and full colour.
  assert.deepEqual(round(floats.slice(4, 8)), [1, 0, 0.0018, 1]);
  assert.ok(Math.abs(floats[2] - 0.001002) < 1e-9);
  // One at (9, 1) points to world -y (board +y), a quarter of the reference:
  // length 0.3 + 0.7 * sqrt(1/4) of full.
  const right = 20 * 12;
  assert.deepEqual(round(floats.slice(right, right + 2)), [0.009, -0.001]);
  assert.deepEqual(round(floats.slice(right + 4, right + 8)), [0, -1, 0.00117, 0.25]);
  assert.deepEqual([...words.slice(8, 10)], [3, 3]);
});

test("one hot spot does not shrink or hide the other arrows", () => {
  const values = (hot) => Float32Array.from({ length: 400 }, (_, k) => (k === 0 ? hot : 1));
  const raster = (v) => ({ originMm: [0, 0], pitchMm: [1, 1], width: 20, height: 20, values: v });
  const face = { key: "copper.in4", role: "copper", face: "top", bottom: false, z: 0, layerId: 5, bounds: [0, 0, 20, 20] };
  const arrows = planArrows([face], new Map([["copper.in4", raster(values(1000))]]), new Map([["copper.in4", raster(new Float32Array(400))]]), { spacingMm: 1 });
  // The raster's last row and column are edge texels: 19 x 19 arrows.
  assert.equal(arrows.count, 361);
  assert.equal(arrows.reference, 1);
  const floats = new Float32Array(arrows.data);
  // A plain-current arrow is full length and full colour, as is the hot one.
  assert.ok(Math.abs(floats[12 + 6] - 0.0009) < 1e-9);
  assert.equal(floats[7], 1);
});

test("no arrow sits at an edge texel, where copper does not surround it", () => {
  // A 6 x 6 mm square of copper inside a 10 x 10 raster; outside is NaN.
  const inside = (k) => { const [i, j] = [k % 10, Math.floor(k / 10)]; return i >= 2 && i < 8 && j >= 2 && j < 8; };
  const raster = (v) => ({ originMm: [0, 0], pitchMm: [1, 1], width: 10, height: 10,
    values: Float32Array.from({ length: 100 }, (_, k) => (inside(k) ? v : NaN)) });
  const face = { key: "copper.front", role: "copper", face: "top", bottom: false, z: 0, layerId: 0, bounds: [0, 0, 10, 10] };
  const arrows = planArrows([face], new Map([["copper.front", raster(1)]]), new Map([["copper.front", raster(0)]]), { spacingMm: 0.5 });
  const floats = new Float32Array(arrows.data);
  for (let i = 0; i < arrows.count; i++) {
    const [x, y] = [floats[i * 12] * 1000, -floats[i * 12 + 1] * 1000];
    // Texel centres of the copper span 2.5 .. 7.5 mm.
    assert.ok(x >= 2.5 && x <= 7.5 && y >= 2.5 && y <= 7.5, `${x}, ${y}`);
  }
  assert.equal(arrows.count, 100);
});

test("a click selects a pad's terminal, a footprint's component, or copper's net", async () => {
  const bindings = [
    { refdes: "U1", pad_number: "4", source_kind: "pad", source_uid: "p4" },
    { refdes: "U1", source_kind: "footprint_graphic", source_uid: "g1" },
    { source_kind: "track", source_uid: "t1" },
    { source_kind: "board_profile", source_uid: "b" },
  ];
  let reads = 0;
  const state = { pack: { binding: async (index) => { reads += 1; return bindings[index] ?? null; } }, netIds: new Uint32Array([7, 0, 9, 0]) };
  const scene = { features: new Map(), componentFeatures: new Map([["U1", { featureId: 123 }]]) };
  const pad = await analyticOperationFeature(state, 0, scene);
  assert.equal(pad, ANALYTIC_OPERATION_FEATURES);
  assert.deepEqual(scene.features.get(pad), { id: pad, kind: "pad", designator: "U1", padNumber: "4", netId: 7, sourceUid: "p4", bounds: null });
  assert.equal(await analyticOperationFeature(state, 1, scene), 123, "a footprint's graphic is its component");
  const track = await analyticOperationFeature(state, 2, scene);
  assert.deepEqual(scene.features.get(track), { id: track, kind: "track", netId: 9, sourceUid: "t1", bounds: null });
  assert.equal(await analyticOperationFeature(state, 3, scene), 0, "the board outline selects nothing");
  assert.equal(await analyticOperationFeature(state, 9, scene), 0, "no binding, no feature");
  const before = reads;
  assert.equal(await analyticOperationFeature(state, 0, scene), pad);
  assert.equal(reads, before, "a feature made once is not read again");
});

test("vias are told from plated pads by their bindings; an unreadable one is left out", async () => {
  const kinds = { 3: "via", 4: "pad", 5: "via" };
  const pack = { binding: async (op) => { if (op === 5) throw new Error("gone"); return { source_kind: kinds[op] }; } };
  assert.deepEqual([...await viaOperations({ pack, barrelOperations: new Set([3, 4, 5]) })], [3]);
});

test("arrows are laid on inner copper that is still loading", () => {
  const face = (key, layerId) => ({ key, role: "copper", face: "top", bottom: false, z: 0, layerId, bounds: [0, 0, 4, 4] });
  const [front, inner] = [face("copper.front", 1), face("copper.in1", 2)];
  const grid = (value) => ({ origin_x_m: 0, origin_y_m: 0, dx_m: 0.001, dy_m: 0.001, slices: [front, inner].map(({ key }) => ({ slice_key: key, ix0: 0, iy0: 0, nx: 4, ny: 4, values: new Float32Array(16).fill(value) })) });
  let drawn = null;
  const analytic = { planned: [front, inner], slices: [front], style: { arrowDensity: 4, arrowWidth: 0.07, arrowMinLength: 0.3 }, setArrows: (arrows) => { drawn = arrows; } };
  applyAnalyticVectors({ analytic }, { quantity: "j", units: "A/m^2", x: grid(1), y: grid(0) });
  const words = new Uint32Array(drawn.data);
  assert.deepEqual(new Set(Array.from({ length: drawn.count }, (_, k) => words[k * 12 + 8])), new Set([1, 2]));
});

function withWebGpuStubs(fn) {
  const prev = {
    GPUBufferUsage: globalThis.GPUBufferUsage,
    GPUTextureUsage: globalThis.GPUTextureUsage,
    GPUShaderStage: globalThis.GPUShaderStage,
    GPUColorWrite: globalThis.GPUColorWrite,
  };
  globalThis.GPUBufferUsage = { STORAGE: 128, UNIFORM: 64, COPY_DST: 8, VERTEX: 32, INDEX: 16 };
  globalThis.GPUTextureUsage = { TEXTURE_BINDING: 4, COPY_DST: 2 };
  globalThis.GPUShaderStage = { VERTEX: 1, FRAGMENT: 2, COMPUTE: 4 };
  globalThis.GPUColorWrite = { ALL: 15 };
  return Promise.resolve().then(fn).finally(() => {
    for (const [k, v] of Object.entries(prev)) {
      if (v === undefined) delete globalThis[k];
      else globalThis[k] = v;
    }
  });
}

function makeStubDevice() {
  const buf = (size = 16) => ({ size, destroyed: false, destroy() { this.destroyed = true; } });
  const tex = () => ({ destroyed: false, createView: () => ({}), destroy() { this.destroyed = true; } });
  return {
    createBuffer: ({ size }) => buf(size),
    createTexture: () => tex(),
    createSampler: () => ({}),
    createShaderModule: () => ({}),
    createBindGroupLayout: () => ({}),
    createPipelineLayout: () => ({}),
    createRenderPipeline: () => ({}),
    createRenderPipelineAsync: async () => ({}),
    createBindGroup({ entries }) {
      for (const entry of entries || []) {
        if (entry?.resource && "buffer" in entry.resource && !entry.resource.buffer) {
          throw new TypeError("GPUBindGroupEntry.resource.buffer must not be null");
        }
      }
      return {};
    },
    queue: { writeBuffer() {}, writeTexture() {} },
  };
}

function makeStubRenderer(device) {
  const buf = () => ({ size: 64, destroy() {} });
  return {
    device,
    format: "bgra8unorm",
    stencil: true,
    sampleCount: 1,
    disposed: false,
    entries: [],
    globalBuffer: buf(),
    analyticGlobalBuffer: buf(),
    netMaskBuffer: buf(),
    layerOffsetBuffer: buf(),
    occurrenceBuffer: buf(),
    placementBuffer: buf(),
    invalidate() {},
    invalidateGpuBytes() {},
    dispose() {
      this.disposed = true;
      this.globalBuffer = null;
      this.analyticGlobalBuffer = null;
      this.netMaskBuffer = null;
      this.layerOffsetBuffer = null;
      this.occurrenceBuffer = null;
      this.placementBuffer = null;
    },
  };
}

function makeMinimalPack(loweredByKey, { onBarrels } = {}) {
  const bounds = { min_x_nm: 0, min_y_nm: 0, max_x_nm: 10_000_000, max_y_nm: 10_000_000 };
  const header = {
    stack: {
      slices: [
        { order: 0, key: "copper.front", role: "conductor", kicad_layer: "F.Cu", thickness_nm: 35_000 },
        { order: 1, key: "copper.in1", role: "conductor", kicad_layer: "In1.Cu", thickness_nm: 35_000 },
        { order: 2, key: "copper.back", role: "conductor", kicad_layer: "B.Cu", thickness_nm: 35_000 },
      ],
    },
    chunks: [
      { slice_key: "copper.front", first_operation_index: 0, operation_count: 1, bounds },
      { slice_key: "copper.in1", first_operation_index: 1, operation_count: 1, bounds },
      { slice_key: "copper.back", first_operation_index: 2, operation_count: 1, bounds },
    ],
  };
  const sliceData = (key) => loweredByKey.get(key) || {
    shapes: new Uint32Array(20),
    subtractShapes: 0,
    fanVertices: new Float32Array(0),
    covers: new Uint32Array(0),
    batches: new Uint32Array(0),
    contourEdges: new Float32Array([0, 0, 10, 0, 10, 0, 10, 10, 10, 10, 0, 10, 0, 10, 0, 0]),
    contourEdgeOperations: new Uint32Array([0, 0, 0, 0]),
    outlineEdges: new Float32Array(0),
    outlineShapes: new Uint32Array(0),
    stats: { operations: 1, degraded: false },
  };
  return {
    header,
    hosted: true,
    async barrels() {
      if (onBarrels) await onBarrels();
      return { floats: new Float32Array(0), words: new Uint32Array(0), skipped: 0 };
    },
    async netIndices() { return new Uint32Array([0, 0, 0]); },
    async binding() { return null; },
    lowerSlice(key) { return sliceData(key); },
    free() {},
  };
}

test("Finding 1: second copy attaches after releaseLowered without OPFS, and loads inner/walls with its own loader after first copy is removed", async () => {
  await withWebGpuStubs(async () => {
    const device = makeStubDevice();
    const layers = [
      { id: 1, name: "F.Cu", kind: "copper", z_mm: 1.5825, thickness_mm: 0.035 },
      { id: 2, name: "In1.Cu", kind: "copper", z_mm: 0.7975, thickness_mm: 0.035 },
      { id: 3, name: "B.Cu", kind: "copper", z_mm: 0.0175, thickness_mm: 0.035 },
    ];
    const pack1 = makeMinimalPack(new Map());
    const pack2 = makeMinimalPack(new Map());
    let firstAborted = false;
    let firstLoaderCalls = 0;
    let secondLoaderCalls = 0;
    const fakeGlobalPool = {
      async lower(_packKey, bytesOrLoader, _wasmUrl, keys) {
        const bytes = typeof bytesOrLoader === "function" ? await bytesOrLoader() : bytesOrLoader;
        if (!bytes) throw new Error("pack bytes missing for global worker");
        const out = new Map();
        for (const k of keys) out.set(k, encodeLowered(pack1.lowerSlice(k)));
        return out;
      },
      async ask() { return { clip: null }; },
    };
    const ensureBytes1 = async () => {
      firstLoaderCalls += 1;
      if (firstAborted) throw new Error("first copy aborted");
      return new Uint8Array([1, 2, 3, 4]);
    };
    const ensureBytes2 = async () => {
      secondLoaderCalls += 1;
      return new Uint8Array([1, 2, 3, 4]);
    };

    const first = await attachAnalyticPack({
      renderer: makeStubRenderer(device),
      layers,
      colorFor: () => [0.8, 0.5, 0.2, 1],
      pack: pack1,
      cache: null,
      globalPool: fakeGlobalPool,
      packKey: "board-a",
      ensureBytes: ensureBytes1,
    });
    // Simulate LRU eviction emptying the first copy's lowered slices, then removing the first copy.
    first.releaseLowered();
    assert.equal(first.lowered.size, 0);

    // Attach second copy after releaseLowered with no OPFS cache, using its own ensureBytes.
    const second = await attachAnalyticPack({
      renderer: makeStubRenderer(device),
      layers,
      colorFor: () => [0.8, 0.5, 0.2, 1],
      pack: pack2,
      cache: null,
      globalPool: fakeGlobalPool,
      packKey: "board-a",
      ensureBytes: ensureBytes2,
      copyOf: first,
    });
    assert.ok(second.analytic.slices.length > 0, "second copy attached after releaseLowered without OPFS");

    // Now remove/abort first copy and release second copy's lowered slices too.
    firstAborted = true;
    second.releaseLowered();
    const prevFirstCalls = firstLoaderCalls;

    // Inner layers, walls, and steps on second copy must use second copy's loader, never the removed first copy's.
    const inner = await second.loadInner();
    assert.ok(inner.slices.length > 0, "second copy must load inner slices after first copy is removed");
    assert.equal(firstLoaderCalls, prevFirstCalls, "removed first copy's loader must never be called");
    assert.ok(secondLoaderCalls >= 2, "second copy used its own byte loader");

    const walls = await second.analytic.onRequestWalls(second.analytic.slices[0]);
    assert.ok(walls, "onRequestWalls must succeed on copy after releaseLowered without OPFS");

    const step = await second.analytic.onRequestStep(second.analytic.slices[0], second.analytic.slices[0]);
    assert.ok(step, "onRequestStep must succeed on copy after releaseLowered without OPFS");

    // Verify stepGeoKeyFor shares the exact same key object across copies.
    assert.equal(
      first.analytic.stepGeoKeyFor({ key: "copper.front" }, { key: "mask.front" }),
      second.analytic.stepGeoKeyFor({ key: "copper.front" }, { key: "mask.front" }),
      "copies must share mask step geoKey object",
    );

    first.analytic.destroy();
    second.analytic.destroy();
  });
});

test("Finding 3: removing a board while attaching destroys AnalyticRenderer and leaks no SharedGeometry buffers", async () => {
  await withWebGpuStubs(async () => {
    const device = makeStubDevice();
    const renderer = makeStubRenderer(device);
    const layers = [
      { id: 1, name: "F.Cu", kind: "copper", z_mm: 1.5825, thickness_mm: 0.035 },
      { id: 3, name: "B.Cu", kind: "copper", z_mm: 0.0175, thickness_mm: 0.035 },
    ];
    // Dispose renderer mid-attach (during pack.barrels(), after slices have been uploaded to SharedGeometry).
    const pack = makeMinimalPack(new Map(), {
      onBarrels() {
        renderer.dispose();
      },
    });
    const fakeGlobalPool = {
      async lower(_packKey, bytesOrLoader, _wasmUrl, keys) {
        const bytes = typeof bytesOrLoader === "function" ? await bytesOrLoader() : bytesOrLoader;
        const out = new Map();
        for (const k of keys) out.set(k, encodeLowered(pack.lowerSlice(k)));
        return out;
      },
      async ask() { return { clip: null }; },
    };
    await assert.rejects(
      attachAnalyticPack({
        renderer,
        layers,
        colorFor: () => [0.8, 0.5, 0.2, 1],
        pack,
        cache: null,
        globalPool: fakeGlobalPool,
        packKey: "board-drop",
        ensureBytes: async () => new Uint8Array([9, 9, 9]),
      }),
    );
    // Access the SharedGeometry table for this device via a fresh AnalyticRenderer on the same device.
    const probe = new AnalyticRenderer(makeStubRenderer(device));
    assert.equal(probe.geometry.entries.size, 0, "no GPU buffers may remain leaked in SharedGeometry after aborted attach");
    probe.destroy();
  });
});

test("disposed renderer skips main-thread lowering in attachAnalyticPack and fetchLoweredSlices", async () => {
  await withWebGpuStubs(async () => {
    const device = makeStubDevice();
    const layers = [
      { id: 1, name: "F.Cu", kind: "copper", z_mm: 1.5825, thickness_mm: 0.035 },
      { id: 2, name: "In1.Cu", kind: "copper", z_mm: 0.7975, thickness_mm: 0.035 },
      { id: 3, name: "B.Cu", kind: "copper", z_mm: 0.0175, thickness_mm: 0.035 },
    ];
    // Part 1: view left during cache read -> renderer disposed before lowering -> must not lower on main thread.
    const r1 = makeStubRenderer(device);
    let mainThreadLowers = 0;
    const basePack = makeMinimalPack(new Map());
    const pack1 = {
      ...basePack,
      lowerSlice(key) {
        mainThreadLowers += 1;
        return basePack.lowerSlice(key);
      },
    };
    const fakeCache = {
      cacheKey: "k-dispose",
      store: {
        async read() {
          r1.dispose();
          return null;
        },
        async write() {},
      },
    };
    await assert.rejects(() => attachAnalyticPack({
      renderer: r1,
      layers,
      colorFor: () => [0.8, 0.5, 0.2, 1],
      pack: pack1,
      cache: fakeCache,
      globalPool: { async lower() { return null; } },
      packKey: "k-dispose",
      ensureBytes: async () => new Uint8Array([1, 2, 3]),
    }));
    assert.equal(mainThreadLowers, 0, "must not lower on the main thread after renderer is disposed");

    // Part 2: already attached, then renderer disposed + pool closed -> onRequestWalls must not fetch/lower on main thread.
    const r2 = makeStubRenderer(device);
    const pack2 = makeMinimalPack(new Map());
    let byteCalls = 0;
    const attached = await attachAnalyticPack({
      renderer: r2,
      layers,
      colorFor: () => [0.8, 0.5, 0.2, 1],
      pack: pack2,
      cache: null,
      globalPool: {
        async lower(_k, _b, _w, keys) {
          const out = new Map();
          for (const k of keys) out.set(k, encodeLowered(pack2.lowerSlice(k)));
          return out;
        },
        async ask() { return { clip: null }; },
      },
      packKey: "k-dispose-2",
      ensureBytes: async () => {
        byteCalls += 1;
        return new Uint8Array([4, 5, 6]);
      },
    });
    attached.releaseLowered();
    const callsBeforeDispose = byteCalls;
    r2.dispose();
    // Simulate a pool that throws because it was closed when leaving the view.
    const res = await attached.analytic.onRequestWalls(attached.analytic.slices[0]);
    assert.equal(res, null, "onRequestWalls must return null once renderer is disposed");
    assert.equal(byteCalls, callsBeforeDispose, "must not fetch bytes or lower on main thread after renderer is disposed");
    attached.analytic.destroy();
  });
});
