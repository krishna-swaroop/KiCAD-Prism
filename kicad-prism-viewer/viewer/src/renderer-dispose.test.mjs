import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { Renderer } from "./renderer.js";
import { SceneRenderer } from "./scene-renderer.js";
import { attachAnalyticPack } from "./analytic-board.js";
import { AnalyticRenderer } from "./analytic-renderer.js";
import { AnalyticPack } from "../vendor/prism-kicad-wasm/prism_kicad_analytic.js";

function installWebGpuGlobals() {
  globalThis.devicePixelRatio ??= 1;
  globalThis.GPUMapMode ??= { READ: 1 };
  globalThis.GPUColorWrite ??= { RED: 1, GREEN: 2, BLUE: 4, ALPHA: 8, ALL: 15 };
  globalThis.GPUBufferUsage ??= { STORAGE: 1, COPY_DST: 2, COPY_SRC: 4, UNIFORM: 8, VERTEX: 16, INDEX: 32, INDIRECT: 64, MAP_READ: 128 };
  globalThis.GPUShaderStage ??= { VERTEX: 1, FRAGMENT: 2, COMPUTE: 4 };
  globalThis.GPUTextureUsage ??= { RENDER_ATTACHMENT: 1, COPY_SRC: 2, TEXTURE_BINDING: 4 };
  if (!globalThis.navigator?.gpu) {
    Object.defineProperty(globalThis.navigator, "gpu", {
      value: { getPreferredCanvasFormat: () => "bgra8unorm" },
      configurable: true,
    });
  }
}

function makeTrackingDevice({ includeDestroy = true } = {}) {
  const buffers = [];
  const textures = [];
  const liveBuffers = new Set();
  const liveTextures = new Set();
  let deviceDestroyCalls = 0;

  const device = {
    buffers,
    textures,
    liveBuffers,
    liveTextures,
    get deviceDestroyCalls() {
      return deviceDestroyCalls;
    },
    addEventListener() {},
    lost: new Promise(() => {}),
    createBuffer(descriptor) {
      let destroyCalls = 0;
      const buffer = {
        label: descriptor.label || "unlabeled",
        size: descriptor.size,
        get destroyCalls() {
          return destroyCalls;
        },
        destroy() {
          destroyCalls += 1;
          liveBuffers.delete(buffer);
        },
      };
      buffers.push(buffer);
      liveBuffers.add(buffer);
      return buffer;
    },
    createTexture(descriptor) {
      let destroyCalls = 0;
      const texture = {
        label: descriptor.label || "unlabeled",
        ...descriptor,
        get destroyCalls() {
          return destroyCalls;
        },
        createView: () => ({}),
        destroy() {
          destroyCalls += 1;
          liveTextures.delete(texture);
        },
      };
      textures.push(texture);
      liveTextures.add(texture);
      return texture;
    },
    createSampler: () => ({}),
    createBindGroupLayout: (descriptor) => ({ descriptor }),
    createPipelineLayout: (descriptor) => ({ descriptor }),
    createBindGroup: (descriptor) => ({ descriptor }),
    createShaderModule: (descriptor) => ({ ...descriptor }),
    createRenderPipeline: (descriptor) => ({ descriptor }),
    createComputePipeline: (descriptor) => ({ label: descriptor.label, getBindGroupLayout: () => ({}) }),
    createCommandEncoder: () => ({ finish: () => ({}) }),
    queue: { writeBuffer() {}, writeTexture() {}, submit() {} },
  };
  if (includeDestroy) {
    device.destroy = () => {
      deviceDestroyCalls += 1;
    };
  }
  return device;
}

function makeCanvas({ includeUnconfigure = true } = {}) {
  let unconfigureCalls = 0;
  const context = { configure() {} };
  if (includeUnconfigure) {
    context.unconfigure = () => {
      unconfigureCalls += 1;
    };
  }
  return {
    width: 64,
    height: 64,
    clientWidth: 64,
    clientHeight: 64,
    get unconfigureCalls() {
      return unconfigureCalls;
    },
    getContext: () => context,
  };
}

test("root renderer dispose destroys every owned buffer and texture and destroys device once", () => {
  installWebGpuGlobals();
  const device = makeTrackingDevice();
  const canvas = makeCanvas();
  const renderer = new Renderer(canvas, device, { stencil: true, sampleCount: 4 });
  canvas.clientWidth = 128;
  canvas.clientHeight = 96;
  renderer.resize();
  renderer.setBarrels([{
    centerMm: [1, 2], drillWidthMm: 0.6, drillHeightMm: 1.3, outerWidthMm: 0.65, outerHeightMm: 1.35,
    startZMm: 1.5, endZMm: 0, startLayerId: 4, endLayerId: 14, netId: 1, objectFeatureId: 2,
  }]);
  renderer.boardBounds = [0, 0, 0, 10, 10, 1.6];
  renderer.createBox();
  renderer.createCull();

  assert.ok(device.liveBuffers.size > 0);
  assert.ok(device.liveTextures.size > 0);

  renderer.dispose();

  assert.equal(device.liveBuffers.size, 0, `leaked buffers: ${[...device.liveBuffers].map((b) => b.label).join(", ")}`);
  assert.equal(device.liveTextures.size, 0, `leaked textures: ${[...device.liveTextures].map((t) => t.label).join(", ")}`);
  assert.equal(device.deviceDestroyCalls, 1);
  assert.equal(canvas.unconfigureCalls, 1);
  assert.equal(renderer.globalBuffer, null);
  assert.equal(renderer.layerOffsetBuffer, null);
  assert.equal(renderer.placementBuffer, null);
  assert.equal(renderer.netMaskBuffer, null);
  assert.equal(renderer.featureMaskBuffer, null);
  assert.equal(renderer.occurrenceBuffer, null);
  assert.equal(renderer.barrelRecordBuffer, null);
  assert.equal(renderer.listBuffer, null);
  assert.equal(renderer.argsBuffer, null);
  assert.equal(renderer.classesBuffer, null);
  assert.equal(renderer.drawSlotBuffer, null);

  // Calling dispose() twice must be a safe idempotent no-op.
  const destroyCountsBefore = device.buffers.map((b) => b.destroyCalls);
  renderer.dispose();
  assert.equal(device.deviceDestroyCalls, 1);
  assert.equal(canvas.unconfigureCalls, 1);
  assert.deepEqual(device.buffers.map((b) => b.destroyCalls), destroyCountsBefore);
});

test("shared renderer dispose frees its own buffers including analyticGlobalBuffer without destroying device", () => {
  installWebGpuGlobals();
  const device = makeTrackingDevice();
  const canvas = makeCanvas();
  const root = new Renderer(canvas, device, { stencil: true });
  // Ensure root already owns shared instanced pipelines/box/cull before snapshotting.
  root.ensureInstancedPipelines();
  const rootBuffers = new Set(device.liveBuffers);

  const shared = new Renderer(canvas, device, { shareFrom: root });
  const sharedBuffers = [...device.liveBuffers].filter((b) => !rootBuffers.has(b));
  assert.ok(shared.analyticGlobalBuffer);
  assert.ok(sharedBuffers.includes(shared.analyticGlobalBuffer));
  assert.ok(sharedBuffers.includes(shared.globalBuffer));
  assert.ok(sharedBuffers.includes(shared.layerOffsetBuffer));
  assert.ok(sharedBuffers.includes(shared.placementBuffer));
  assert.ok(sharedBuffers.includes(shared.netMaskBuffer));

  shared.dispose();

  for (const buffer of sharedBuffers) {
    assert.equal(device.liveBuffers.has(buffer), false, `shared renderer leaked buffer: ${buffer.label}`);
  }
  assert.equal(shared.analyticGlobalBuffer, null);
  assert.equal(device.deviceDestroyCalls, 0);
  assert.equal(canvas.unconfigureCalls, 0);

  // Root renderer still owns and frees the remaining buffers and device.
  root.dispose();
  assert.equal(device.liveBuffers.size, 0);
  assert.equal(device.deviceDestroyCalls, 1);
  assert.equal(canvas.unconfigureCalls, 1);
});

test("renderer dispose tolerates partial mock devices and destroys attached analytic/relief", () => {
  installWebGpuGlobals();
  const device = makeTrackingDevice({ includeDestroy: false });
  const canvas = makeCanvas({ includeUnconfigure: false });
  const renderer = new Renderer(canvas, device, { stencil: true });
  let analyticDestroyed = 0;
  let reliefDestroyed = 0;
  renderer.analytic = { destroy() { analyticDestroyed += 1; } };
  renderer.relief = { destroy() { reliefDestroyed += 1; } };

  assert.doesNotThrow(() => renderer.dispose());
  assert.doesNotThrow(() => renderer.dispose());
  assert.equal(analyticDestroyed, 1);
  assert.equal(reliefDestroyed, 1);
  assert.equal(device.liveBuffers.size, 0);
});

test("SceneRenderer dispose destroys device once, frees all asset buffers, and is idempotent", () => {
  installWebGpuGlobals();
  const device = makeTrackingDevice();
  const canvas = makeCanvas();
  const host = new Renderer(canvas, device, { stencil: true });
  const scene = new SceneRenderer(host);
  scene.standIn("box-1", [0.2, 0.3, 0.4, 1]);
  scene.asset("board-1");
  assert.equal(scene.assets.size, 2);

  scene.dispose();
  assert.equal(scene.assets.size, 0);
  assert.equal(device.liveBuffers.size, 0, `leaked buffers: ${[...device.liveBuffers].map((b) => b.label).join(", ")}`);
  assert.equal(device.liveTextures.size, 0);
  assert.equal(device.deviceDestroyCalls, 1);
  assert.equal(canvas.unconfigureCalls, 1);

  // Calling scene.dispose() twice is a safe no-op.
  scene.dispose();
  assert.equal(device.deviceDestroyCalls, 1);
  assert.equal(canvas.unconfigureCalls, 1);
});

test("SceneRenderer dispose handles host disposed before scene without double-destroying or writing", () => {
  installWebGpuGlobals();
  const device = makeTrackingDevice();
  const canvas = makeCanvas();
  const host = new Renderer(canvas, device, { stencil: true });
  const scene = new SceneRenderer(host);
  scene.standIn("box-1", [0.2, 0.3, 0.4, 1]);
  const board = scene.asset("board-1");
  board.entries.push({ id: 1, drawSlot: 0, slot: 0 });
  assert.equal(scene.assets.size, 2);

  let writesAfterHostDispose = 0;
  host.dispose();
  device.queue.writeBuffer = () => { writesAfterHostDispose += 1; };

  assert.doesNotThrow(() => scene.dispose());
  assert.equal(writesAfterHostDispose, 0);
  assert.equal(scene.assets.size, 0);
  assert.equal(device.liveBuffers.size, 0);
  assert.equal(device.deviceDestroyCalls, 1);
  assert.equal(canvas.unconfigureCalls, 1);
});

test("Renderer resize, render, renderInto, performPick, and readPick handle dispose safely", async () => {
  installWebGpuGlobals();
  const device = makeTrackingDevice();
  const canvas = makeCanvas();
  let encoderCalls = 0;
  let textureCalls = 0;
  canvas.getContext = () => ({
    configure() {},
    unconfigure() {},
    getCurrentTexture() {
      textureCalls += 1;
      throw new Error("should not be called after dispose");
    },
  });
  device.createCommandEncoder = () => {
    encoderCalls += 1;
    return { copyTextureToBuffer() {}, finish: () => ({}) };
  };
  const renderer = new Renderer(canvas, device, { stencil: true });
  renderer.dispose();

  canvas.clientWidth = 256;
  canvas.clientHeight = 128;
  renderer.resize();
  assert.equal(canvas.width, 64);
  assert.equal(device.liveTextures.size, 0);

  renderer.render({ panels: [], layerOffsets: null });
  assert.equal(textureCalls, 0);

  assert.deepEqual(renderer.renderInto({}, { viewport: { x: 0, y: 0, width: 1, height: 1 } }, {}), { triangles: 0, draws: 0 });
  assert.equal(encoderCalls, 0);

  const empty = { occurrenceIndex: -1, occurrenceKey: null, featureId: 0, kind: "empty" };
  assert.deepEqual(await renderer.performPick({ viewport: { x: 0, y: 0, width: 1, height: 1 } }, 0, 0, {}), empty);
  assert.deepEqual(await renderer.readPick({ copyTextureToBuffer() {}, finish: () => ({}) }, 0, 0), empty);
  assert.equal(encoderCalls, 0);

  // In-flight mapAsync rejection after dispose returns empty pick and destroys readback buffer.
  const inflightDevice = makeTrackingDevice();
  const inflightCanvas = makeCanvas();
  const inflightRenderer = new Renderer(inflightCanvas, inflightDevice, { stencil: true });
  let rejectMap;
  const origCreateBuffer = inflightDevice.createBuffer.bind(inflightDevice);
  inflightDevice.createBuffer = (descriptor) => {
    const buffer = origCreateBuffer(descriptor);
    if (descriptor.label === "pick-readback") {
      buffer.mapAsync = () => new Promise((_res, rej) => { rejectMap = rej; });
    }
    return buffer;
  };
  const readPromise = inflightRenderer.readPick({ copyTextureToBuffer() {}, finish: () => ({}) }, 0, 0);
  inflightRenderer.dispose();
  rejectMap(Object.assign(new Error("device destroyed"), { name: "OperationError" }));
  assert.deepEqual(await readPromise, empty);
  assert.equal(inflightDevice.liveBuffers.size, 0);
});

test("SceneRenderer performPick returns empty when disposed before or during host readPick", async () => {
  installWebGpuGlobals();
  const device = makeTrackingDevice();
  const canvas = makeCanvas();
  const host = new Renderer(canvas, device, { stencil: true });
  const scene = new SceneRenderer(host);
  const board = scene.asset("board-1");
  const identity = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
  board.setOccurrences([{ matrix: identity, key: "occ-0" }]);
  board.occurrenceBase = 0;
  board.encodePick = () => {};
  scene.order = ["board-1"];
  device.createCommandEncoder = () => ({
    beginRenderPass: () => ({ setViewport() {}, setScissorRect() {}, end() {} }),
    finish: () => ({}),
  });
  host.pickTexture = { createView: () => ({}) };
  host.depth = { createView: () => ({}) };
  host.readPick = async () => {
    board.dispose();
    return { occurrenceIndex: 0, featureId: 7, kind: "feature" };
  };
  const empty = { occurrenceIndex: -1, occurrenceKey: null, featureId: 0, kind: "empty", renderer: null, standIn: false };
  const panel = { viewport: { x: 0, y: 0, width: 64, height: 64 } };
  assert.deepEqual(await scene.performPick(panel, 0, 0, () => ({})), empty);

  host.readPick = async () => {
    scene.dispose();
    return { occurrenceIndex: 0, featureId: 7, kind: "feature" };
  };
  const board2 = scene.asset("board-2");
  board2.setOccurrences([{ matrix: identity, key: "occ-1" }]);
  board2.occurrenceBase = 0;
  board2.encodePick = () => {};
  scene.order = ["board-2"];
  assert.deepEqual(await scene.performPick(panel, 0, 0, () => ({})), empty);
  assert.deepEqual(await scene.performPick(panel, 0, 0, () => ({})), empty);
  assert.doesNotThrow(() => scene.render(panel, () => ({})));
});

test("attachAnalyticPack returns null and releases analytic resources when renderer disposes mid-lowering", async () => {
  installWebGpuGlobals();
  const origPrewarm = AnalyticRenderer.prewarm;
  AnalyticRenderer.prewarm = async () => {};
  try {
    // Case 1: disposed before AnalyticRenderer construction (during prewarm).
    const device1 = makeTrackingDevice();
    const renderer1 = new Renderer(makeCanvas(), device1, { stencil: true });
    let prewarmResolved = false;
    AnalyticRenderer.prewarm = async () => {
      prewarmResolved = true;
      renderer1.dispose();
    };
    const res1 = await attachAnalyticPack({
      renderer: renderer1,
      layers: [],
      colorFor: () => [1, 1, 1, 1],
      pack: {
        header: { stack: { layers: [] }, slices: [], operation_count: 0 },
        barrels: async () => ({ words: new Uint32Array(0), floats: new Float32Array(0) }),
        free() {},
      },
    });
    assert.equal(prewarmResolved, true);
    assert.equal(res1, null);
    assert.equal(device1.liveBuffers.size, 0);
    assert.equal(device1.liveTextures.size, 0);

    // Case 2: disposed during await pack.barrels() after AnalyticRenderer creation.
    AnalyticRenderer.prewarm = async () => {};
    const device2 = makeTrackingDevice();
    const renderer2 = new Renderer(makeCanvas(), device2, { stencil: true });
    const res2 = await attachAnalyticPack({
      renderer: renderer2,
      layers: [],
      colorFor: () => [1, 1, 1, 1],
      pack: {
        header: { stack: { layers: [] }, slices: [], operation_count: 0 },
        barrels: async () => {
          renderer2.dispose();
          return { words: new Uint32Array(0), floats: new Float32Array(0) };
        },
        free() {},
      },
    });
    assert.equal(res2, null);
    assert.equal(device2.liveBuffers.size, 0);
    assert.equal(device2.liveTextures.size, 0);

    // Case 3: disposed during await pack.netIndices() with caller-owned openPack.
    const device3 = makeTrackingDevice();
    const renderer3 = new Renderer(makeCanvas(), device3, { stencil: true });
    let netIndicesCalled = false;
    let callerPackFreed = 0;
    const res3 = await attachAnalyticPack({
      renderer: renderer3,
      layers: [],
      colorFor: () => [1, 1, 1, 1],
      pack: {
        header: { stack: { layers: [] }, slices: [], operation_count: 0 },
        barrels: async () => ({ words: new Uint32Array(0), floats: new Float32Array(0) }),
        netIndices: async () => {
          netIndicesCalled = true;
          renderer3.dispose();
          return new Uint32Array(0);
        },
        free() {
          callerPackFreed += 1;
        },
      },
    });
    assert.equal(netIndicesCalled, true);
    assert.equal(callerPackFreed, 0);
    assert.equal(res3, null);
    assert.equal(device3.liveBuffers.size, 0);
    assert.equal(device3.liveTextures.size, 0);

    // Case 4: !openPack frees the WASM pack it opened when renderer disposes mid-attach.
    const demoPack = readFileSync(new URL("../../tests/fixtures/analytic/demo.kmpack", import.meta.url));
    const wasmBytes = readFileSync(new URL("../vendor/prism-kicad-wasm/prism_kicad_analytic_bg.wasm", import.meta.url));
    const device4 = makeTrackingDevice();
    const renderer4 = new Renderer(makeCanvas(), device4, { stencil: true });
    const origFree = AnalyticPack.prototype.free;
    let wasmPackFreeCalls = 0;
    AnalyticPack.prototype.free = function () {
      wasmPackFreeCalls += 1;
      return origFree.call(this);
    };
    AnalyticRenderer.prewarm = async () => {
      renderer4.dispose();
    };
    try {
      const res4 = await attachAnalyticPack({
        renderer: renderer4,
        layers: [],
        colorFor: () => [1, 1, 1, 1],
        bytes: demoPack,
        wasm: wasmBytes,
      });
      assert.equal(res4, null);
      assert.equal(wasmPackFreeCalls, 1);
      assert.equal(device4.liveBuffers.size, 0);
      assert.equal(device4.liveTextures.size, 0);
    } finally {
      AnalyticPack.prototype.free = origFree;
    }
  } finally {
    AnalyticRenderer.prewarm = origPrewarm;
  }
});
