import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { AnalyticRenderer, BARREL_LOD_INTERACTIVE_CSS_PX, BARREL_LOD_RADIUS_CSS_PX, FieldTextureCache, WALL_MIN_PIXELS, bucketBarrels, bucketEdgeRange, bucketFanBatch, bucketShapeRange, conductorMask, dilateClip, unionRect, viewEye, withStackupLooks } from "./analytic-renderer.js";
import { lookAt, mat4Multiply, orthographic, perspective } from "./math.js";
import { ANALYTIC_BARREL_SHADER, ANALYTIC_SHADER, BARREL_VIA, BARREL_VIEW_BYTES, STENCIL_STEPS } from "./analytic-shaders.js";

// WebGPU stencil semantics on one 8-bit value.
function stencilTest(face, reference, stored, readMask) {
  const ref = reference & readMask;
  const value = stored & readMask;
  switch (face.compare) {
    case "always": return true;
    case "equal": return ref === value;
    case "not-equal": return ref !== value;
    case "greater": return ref > value;
    default: throw new Error(face.compare);
  }
}
function stencilOp(op = "keep", stored, reference) {
  switch (op) {
    case "keep": return stored;
    case "zero": return 0;
    case "replace": return reference;
    case "invert": return ~stored & 0xff;
    default: throw new Error(op);
  }
}

/**
 * Replay the recorded draws of one slice over a few pixels. `cover(step,
 * draw)` says how many times a draw rasterises each pixel (fans may cover a
 * pixel more than once). Returns the final stencil values and the pixels
 * colour reached.
 */
function replay(calls, pixels, cover, initial = {}, hidden = () => false) {
  const stencil = new Map(pixels.map((pixel) => [pixel, initial[pixel] || 0]));
  const coloured = new Set();
  const writes = new Map();
  const colouredBy = new Map();
  let step = null;
  let reference = 0;
  for (const call of calls) {
    if (call.op === "pipeline") step = call.name;
    else if (call.op === "reference") reference = call.value;
    else if (call.op === "draw") {
      const plan = STENCIL_STEPS[step];
      for (const pixel of pixels) {
        for (let n = 0; n < cover(step, call, pixel); n += 1) {
          const stored = stencil.get(pixel);
          const passed = stencilTest(plan.face, reference, stored, plan.read);
          // A depth-tested draw behind a nearer surface takes its depth-fail op.
          const occluded = passed && Boolean(plan.depth || plan.depthTest) && hidden(step, call, pixel);
          const op = !passed ? plan.face.failOp : occluded ? plan.face.depthFailOp : plan.face.passOp;
          const result = stencilOp(op, stored, reference);
          stencil.set(pixel, (stored & ~plan.write) | (result & plan.write));
          if (passed && !occluded && plan.color) {
            coloured.add(pixel);
            writes.set(pixel, (writes.get(pixel) || 0) + 1);
            colouredBy.set(pixel, step);
          }
        }
      }
    }
  }
  return { stencil, coloured, writes, colouredBy };
}

function recordingPass() {
  const calls = [];
  return {
    calls,
    setPipeline: (name) => calls.push({ op: "pipeline", name }),
    setStencilReference: (value) => calls.push({ op: "reference", value }),
    setVertexBuffer: () => {},
    setBindGroup: (index, group) => { calls.group = group; },
    draw: (count, instances = 1, first = 0, firstInstance = 0) => calls.push({ op: "draw", count, instances, first, firstInstance, ...(calls.group ? { group: calls.group } : {}) }),
  };
}

test("the stencil plan removes subtracts, keeps region holes, and cleans up", () => {
  const renderer = Object.create(AnalyticRenderer.prototype);
  const names = Object.fromEntries(Object.keys(STENCIL_STEPS).map((name) => [name, name]));
  // Instance 0 is a hole; 1 a pad; 2 a track. Batch 0 subtracts a region,
  // batch 1 adds a zone with a hole (its fan covers the hole twice). The pad
  // and track overlap at "joint"; the zone also covers the pad at "padZone".
  // The outward face of an outer copper slab: it marks bit 0.
  const slice = {
    outer: true,
    mark: true,
    shapeCount: 3,
    subtractShapes: 1,
    fans: {},
    batches: [
      { subtract: true, firstVertex: 0, vertexCount: 3, firstCover: 0, coverCount: 1 },
      { subtract: false, firstVertex: 3, vertexCount: 6, firstCover: 1, coverCount: 1 },
    ],
  };
  const pass = recordingPass();
  renderer.encodeStencilled(pass, names, slice);
  const pixels = ["hole", "pad", "track", "joint", "padZone", "zone", "zoneHole", "cutZone", "outside"];
  const instancesOf = (call) => Array.from({ length: call.instances }, (_, i) => call.firstInstance + i);
  const covers = {
    shapeMask: { 0: ["hole"] },
    shapeAdd: { 1: ["hole", "pad", "joint", "padZone"], 2: ["track", "joint"] },
    coverSubtract: { 0: ["cutZone"] },
    coverMark: { 1: ["zone", "zoneHole", "cutZone", "padZone"] },
    coverAdd: { 1: ["zone", "zoneHole", "cutZone", "padZone"] },
    coverClear: { 1: ["zone", "zoneHole", "cutZone", "padZone"] },
  };
  const fans = { 0: { cutZone: 1 }, 3: { zone: 1, zoneHole: 2, cutZone: 1, padZone: 1 } };
  const cover = (step, call, pixel) => {
    if (step === "clear") return pixel === "outside" ? 0 : 1;
    if (step === "fan") return fans[call.first]?.[pixel] || 0;
    return instancesOf(call).filter((i) => covers[step]?.[i]?.includes(pixel)).length;
  };
  const { stencil, coloured, writes } = replay(pass.calls, pixels, cover);
  assert.deepEqual([...coloured].sort(), ["joint", "pad", "padZone", "track", "zone"]);
  // The first operation to colour a pixel keeps it: overlaps in one plane
  // never fight by depth rounding.
  for (const [pixel, count] of writes) assert.equal(count, 1, `${pixel} coloured once`);
  for (const [pixel, value] of stencil) assert.equal(value & 0xe0, 0, `${pixel} bits 5, 6 and 7 cleared`);
  // Outer copper shapes mark bit 0 for the mask, as mesh copper does.
  assert.equal(stencil.get("pad") & 1, 1);
  assert.equal(stencil.get("hole") & 1, 0);
  // So do outer regions, but not their holes or the parts a subtract cuts.
  assert.equal(stencil.get("zone") & 1, 1);
  assert.equal(stencil.get("zoneHole") & 1, 0);
  assert.equal(stencil.get("cutZone") & 1, 0);
});

test("without the stencil feature only the add shapes draw", () => {
  const renderer = Object.create(AnalyticRenderer.prototype);
  const pass = recordingPass();
  renderer.encodeAddsOnly(pass, { shapeAdd: "shapeAdd" }, { shapeCount: 5, subtractShapes: 2 });
  assert.deepEqual(pass.calls.filter((call) => call.op === "draw"), [{ op: "draw", count: 6, instances: 3, first: 0, firstInstance: 2 }]);
});

test("the analytic family leaves the pinned base shaders alone", () => {
  const renderer = readFileSync(new URL("./renderer.js", import.meta.url), "utf8");
  assert.ok(!renderer.includes("ANALYTIC_SHADER"), "the base shader sources do not embed the analytic one");
  for (const entry of ["vs_shape", "fs_shape", "fs_shape_pick", "vs_fan", "vs_cover", "fs_cover", "fs_cover_pick", "vs_clear"]) {
    assert.match(ANALYTIC_SHADER, new RegExp(`fn ${entry}\\(`), entry);
  }
});

test("barrels find the camera from the view matrix, perspective or orthographic", () => {
  const view = lookAt([0.1, -0.2, 0.3], [0, 0, 0], [0, 0, 1]);
  const eye = viewEye(mat4Multiply(perspective(Math.PI / 4, 1.5, 0.01, 2), view));
  assert.equal(eye[3], 1);
  [0.1, -0.2, 0.3].forEach((value, axis) => assert.ok(Math.abs(eye[axis] - value) < 1e-5, `eye ${axis}: ${eye[axis]}`));
  const flat = viewEye(mat4Multiply(orthographic(0.2, 0.1, -3, 3), lookAt([0, 0, 1], [0, 0, 0], [0, 1, 0])));
  assert.equal(flat[3], 0);
  // Looking down: the view direction is -z (into the scene).
  assert.ok(Math.abs(flat[2] + 1) < 1e-6 && Math.abs(flat[0]) < 1e-6 && Math.abs(flat[1]) < 1e-6);
});

test("a solid board hides the slices facing away from the eye, and nothing else", () => {
  const behind = (eye, slice, { mode = "none", context = {} } = {}) => AnalyticRenderer.prototype.behindBoard.call({
    skin: { top: 0.0008, bottom: -0.0008 },
    eye,
    renderer: { innerCopperMode: mode },
    boardShown: AnalyticRenderer.prototype.boardShown,
  }, slice, context);
  const up = { faceDown: false };
  const down = { faceDown: true };
  const above = [0.01, 0.02, 0.05, 1];
  const below = [0.01, 0.02, -0.05, 1];
  const edgeOn = [0.01, 0.02, 0, 1];
  assert.deepEqual([behind(above, down), behind(above, up)], [true, false]);
  assert.deepEqual([behind(below, up), behind(below, down)], [true, false]);
  assert.deepEqual([behind(edgeOn, up), behind(edgeOn, down)], [false, false]);
  // Orthographic eyes are view directions.
  assert.deepEqual([behind([0, 0, -1, 0], down), behind([0, 0, 1, 0], up)], [true, true]);
  // Separated (all inner copper shows), hidden, or fading: everything draws.
  assert.equal(behind(above, down, { mode: "all" }), false);
  assert.equal(behind(above, down, { context: { showBoard: false } }), false);
  assert.equal(behind(above, down, { context: { boardOpacity: 0.5 } }), false);
});

test("a mask slice lays itself down, then tints over outer copper and elsewhere", () => {
  const renderer = Object.create(AnalyticRenderer.prototype);
  const names = Object.fromEntries(Object.keys(STENCIL_STEPS).map((name) => [name, name]));
  // The board profile is one region; a pad opening is a subtract shape.
  const slice = {
    role: "mask",
    shapeCount: 1,
    subtractShapes: 1,
    fans: {},
    batches: [{ subtract: false, firstVertex: 0, vertexCount: 3, firstCover: 0, coverCount: 1 }],
  };
  const pass = recordingPass();
  renderer.encodeStencilled(pass, names, slice, "mask");
  const pixels = ["overCopper", "overBoard", "opening"];
  const cover = (step, call, pixel) => {
    if (step === "clear" || step === "tintCovered" || step === "tintPlain") return 1;
    if (step === "fan" || step === "coverLay" || step === "coverClear") return 1;
    if (step === "shapeMask") return pixel === "opening" ? 1 : 0;
    return 0;
  };
  // Outer copper marked bit 0 under "overCopper" and "opening" (a pad).
  const { stencil, writes, colouredBy } = replay(pass.calls, pixels, cover, { overCopper: 1, opening: 1 });
  const tints = pass.calls.filter((call) => call.op === "pipeline").map((call) => call.name).filter((name) => name.startsWith("tint"));
  assert.deepEqual(tints, ["tintCovered", "tintPlain"]);
  // Each mask pixel is tinted once; the opening is not tinted at all.
  assert.equal(writes.get("overCopper"), 1);
  assert.equal(writes.get("overBoard"), 1);
  assert.equal(writes.get("opening"), undefined);
  assert.equal(colouredBy.get("overCopper"), "tintCovered");
  assert.equal(colouredBy.get("overBoard"), "tintPlain");
  // The copper mark survives for the mesh's own blended layers; the slice's bits are cleared.
  assert.deepEqual([stencil.get("overCopper"), stencil.get("overBoard"), stencil.get("opening")], [1, 0, 1]);
});

test("shape walls are drawn only where a slab's walls can span a third of a pixel", () => {
  const extent = [[0, -0.1, -0.0008], [0.1, 0, 0.0008]];
  const pixels = (matrix, eye) => AnalyticRenderer.prototype.wallPixels.call({
    viewMatrix: matrix, extent, eye, renderer: { canvas: { width: 2560, height: 1600 } },
  }, 0.000035);
  // Straight down, orthographic: a wall projects to nothing.
  const down = mat4Multiply(orthographic(0.06, 0.06, -3, 3), lookAt([0.05, -0.05, 1], [0.05, -0.05, 0], [0, 1, 0]));
  assert.ok(pixels(down, viewEye(down)) < 1e-6);
  // The whole board, obliquely: a 35 um wall is under half a pixel.
  const far = mat4Multiply(perspective(Math.PI / 4, 1.6, 0.01, 2), lookAt([0.05, -0.25, 0.15], [0.05, -0.05, 0], [0, 0, 1]));
  const overview = pixels(far, viewEye(far));
  assert.ok(overview > 0 && overview < 0.5, `${overview}`);
  // Close in: many pixels.
  const near = mat4Multiply(perspective(Math.PI / 4, 1.6, 0.0001, 2), lookAt([0.05, -0.052, 0.002], [0.05, -0.05, 0], [0, 0, 1]));
  assert.ok(pixels(near, viewEye(near)) > 10);
});

test("a conformal mask rises over copper, lies low on laminate, steps between, and cleans up", () => {
  const renderer = Object.create(AnalyticRenderer.prototype);
  // The step pipelines run the coat plan.
  renderer.pipelines = { color: { ...Object.fromEntries(Object.keys(STENCIL_STEPS).map((name) => [name, name])), step: "coat", regionStep: "coat" } };
  renderer.writeSlice = () => {};
  renderer.wallPixels = () => 10;
  // The mask: one region (its fan leaves "opening", a hole, twice covered).
  const region = { shapeCount: 0, subtractShapes: 0, fans: {}, batches: [{ subtract: false, firstVertex: 0, vertexCount: 3, firstCover: 0, coverCount: 1 }] };
  const mask = { ...region, role: "mask", key: "mask" };
  const low = { ...region, role: "mask", key: "low" };
  // The footprint: one trace; its walls (a region edge and a skirt).
  const foot = { shapeCount: 1, subtractShapes: 0, batches: [], regionEdges: 1, skirtEdges: 1, zTop: 1, zBottom: 0 };
  const silk = { shapeCount: 1, subtractShapes: 0, batches: [], role: "silk", key: "silk" };
  const silkLow = { ...silk, key: "silkLow" };
  renderer.twins = new Map([[silk, { low: silkLow }]]);
  const pass = recordingPass();
  renderer.encodeConformal(pass, mask, { low, foot }, [silk], null, () => null);
  // Calls are recorded per pipeline; bind groups are not, so step names
  // stand in for which slice draws (shape steps are the trace or the silk).
  // "joint": a step that lies inside other copper (a track's end inside the
  // next segment), reaching past the mask's face there.
  const pixels = ["copper", "laminate", "opening", "wall", "joint", "silkOnCopper", "silkOnLaminate"];
  const inMask = ["copper", "laminate", "wall", "joint", "silkOnCopper", "silkOnLaminate"];
  const cover = (step, call, pixel) => {
    if (step === "fan") return pixel === "opening" ? 2 : inMask.includes(pixel) ? 1 : 0;
    if (step === "footShape") return ["copper", "joint", "silkOnCopper"].includes(pixel) ? 1 : 0;
    if (step === "shapeOnFoot" || step === "shapeOffFoot") return pixel.startsWith("silk") ? 1 : 0;
    if (step === "coat") return pixel === "wall" || pixel === "joint" ? 1 : 0;
    return 1;
  };
  const { stencil } = replay(pass.calls, pixels, cover);
  // The last colour step to pass at each pixel.
  const coloured = (pixel) => replay(pass.calls, [pixel], cover).colouredBy.get(pixel);
  assert.equal(coloured("copper"), "tintHigh");
  assert.equal(coloured("laminate"), "tintLow");
  assert.equal(coloured("opening"), undefined);
  // The step shows off the footprint only, never over the mask on copper
  // (depth aside: the mask over laminate lies behind a step's face).
  const unlaid = (step, call, pixel) => (step === "tintLow" ? 0 : cover(step, call, pixel));
  assert.equal(replay(pass.calls, ["wall"], unlaid).colouredBy.get("wall"), "coat");
  assert.equal(replay(pass.calls, ["joint"], unlaid).colouredBy.get("joint"), "tintHigh");
  assert.equal(coloured("silkOnCopper"), "shapeOnFoot");
  assert.equal(coloured("silkOnLaminate"), "shapeOffFoot");
  // Both kinds of step draw, between the mask over copper and the mask over laminate.
  const names = pass.calls.filter((call) => call.op === "pipeline").map((call) => call.name);
  const coat = names.indexOf("coat");
  assert.ok(coat > names.indexOf("tintHigh") && coat < names.indexOf("tintLow"));
  assert.equal(names.filter((name) => name === "coat").length, 2);
  for (const [pixel, value] of stencil) assert.equal(value & 0xe6, 0, `${pixel}: bits 1, 2, 5, 6 and 7 clear`);

  // Grazing far-edge copper (bit 0 set from outer copper, missed by raised footprint
  // and front-facing coat) is tinted by tintHighCopper outside mask openings.
  const farEdgeReplay = replay(
    pass.calls,
    ["farEdgeCopper", "openingCopper", "frontWallCopper"],
    (step, call, pixel) => {
      if (step === "fan") return pixel === "openingCopper" ? 2 : 1;
      if (step === "coat") return pixel === "frontWallCopper" ? 1 : 0;
      if (step === "footShape" || step === "tintLow" || step === "shapeOnFoot" || step === "shapeOffFoot") return 0;
      return 1;
    },
    { farEdgeCopper: 1, openingCopper: 1, frontWallCopper: 1 },
  );
  assert.equal(farEdgeReplay.colouredBy.get("farEdgeCopper"), "tintHighCopper");
  assert.equal(farEdgeReplay.colouredBy.get("openingCopper"), undefined);
  assert.equal(farEdgeReplay.colouredBy.get("frontWallCopper"), "coat");
  assert.equal(farEdgeReplay.stencil.get("farEdgeCopper") & 0xe6, 0);
  assert.equal(farEdgeReplay.stencil.get("frontWallCopper") & 0xe6, 0);
});

test("silkscreen on a trace survives the mask over laminate hidden beneath it", () => {
  const renderer = Object.create(AnalyticRenderer.prototype);
  renderer.pipelines = { color: { ...Object.fromEntries(Object.keys(STENCIL_STEPS).map((name) => [name, name])), step: "coat", regionStep: "coat" } };
  renderer.writeSlice = () => {};
  renderer.wallPixels = () => 10;
  const batches = [{ subtract: false, firstVertex: 0, vertexCount: 3, firstCover: 0, coverCount: 1 }];
  // Every layer here is one region over the pixel: a trace's footprint, the
  // mask (high and low) and a silkscreen box (high, and its low twin).
  const slice = (key) => ({ shapeCount: 0, subtractShapes: 0, fans: {}, batches, bindGroup: key, key });
  const mask = { ...slice("mask"), role: "mask" };
  const low = { ...slice("low"), role: "mask" };
  const foot = { ...slice("foot"), regionEdges: 0, skirtEdges: 0, zTop: 1, zBottom: 0 };
  const silk = { ...slice("silk"), role: "silk" };
  renderer.twins = new Map([[silk, { low: slice("silkLow") }]]);
  const pass = recordingPass();
  renderer.encodeConformal(pass, mask, { low, foot }, [silk], null, () => null);
  // On the trace, the low mask lies under the high one: its cover fails depth.
  const hidden = (step, call) => step === "coverLay" && call.group === "low";
  const { stencil, colouredBy } = replay(pass.calls, ["trace"], () => 1, {}, hidden);
  assert.equal(colouredBy.get("trace"), "coverOnFoot");
  assert.equal(stencil.get("trace") & 0xe6, 0);
});

test("silkscreen never prints in a mask opening", () => {
  const renderer = Object.create(AnalyticRenderer.prototype);
  renderer.pipelines = { color: { ...Object.fromEntries(Object.keys(STENCIL_STEPS).map((name) => [name, name])), step: "coat", regionStep: "coat" } };
  renderer.writeSlice = () => {};
  renderer.wallPixels = () => 10;
  const batches = [{ subtract: false, firstVertex: 0, vertexCount: 3, firstCover: 0, coverCount: 1 }];
  const slice = (key) => ({ shapeCount: 0, subtractShapes: 0, fans: {}, batches, bindGroup: key, key });
  const mask = { ...slice("mask"), role: "mask" };
  const low = { ...slice("low"), role: "mask" };
  const foot = { ...slice("foot"), regionEdges: 0, skirtEdges: 0, zTop: 1, zBottom: 0 };
  const silk = { ...slice("silk"), role: "silk" };
  renderer.twins = new Map([[silk, { low: slice("silkLow") }]]);
  const pass = recordingPass();
  renderer.encodeConformal(pass, mask, { low, foot }, [silk], null, () => null);
  // A pad in an opening (on the footprint, the mask's fan twice: a hole),
  // and bare laminate in an opening (off it); silk crosses both.
  const cover = (step, call, pixel) => {
    if (step !== "fan") return 1;
    if (call.group === "mask" || call.group === "low") return 2;
    if (call.group === "foot") return pixel === "pad" ? 1 : 0;
    return 1;
  };
  const { stencil, colouredBy } = replay(pass.calls, ["pad", "laminate"], cover);
  assert.equal(colouredBy.get("pad"), undefined);
  assert.equal(colouredBy.get("laminate"), undefined);
  for (const [pixel, value] of stencil) assert.equal(value & 0xe6, 0, `${pixel} clean: ${value.toString(16)}`);
});

test("the stackup's mask and paste fill in when no mesh layer gives them", () => {
  const stackup = { soldermask: { front: [0.05, 0.05, 0.05, 0.85], back: [0.9, 0.9, 0.9, 0.83] }, paste: [0.62, 0.63, 0.65, 1] };
  const looks = withStackupLooks({ substrate: { color: [0.3, 0.3, 0.2, 1] } }, stackup);
  assert.deepEqual(looks.soldermask.color, [0.05, 0.05, 0.05, 0.85]);
  assert.deepEqual(looks.paste.color, [0.62, 0.63, 0.65, 1]);
  const mesh = { color: [0.5, 0.1, 0.1, 0.83], metallic: 0, roughness: 0.6 };
  assert.equal(withStackupLooks({ soldermask: mesh }, stackup).soldermask, mesh);
  assert.deepEqual(withStackupLooks({}, null), {});
});

test("each side draws its own mask and silkscreen colour, and so do its via covers", () => {
  const looks = withStackupLooks({}, {
    soldermask: { front: [0.1, 0, 0, 0.8], back: [0, 0, 0.1, 0.8] },
    silkscreen: { front: [1, 1, 1, 1], back: [0, 0, 0, 1] },
  });
  const renderer = Object.create(AnalyticRenderer.prototype);
  const colour = (role, faceDown) => renderer.lookFor({ role, faceDown }, new Map(), looks, {}).color;
  assert.deepEqual(colour("mask", false), [0.1, 0, 0, 0.72]);
  assert.deepEqual(colour("mask", true), [0, 0, 0.1, 0.72]);
  assert.deepEqual(colour("silk", false), [1, 1, 1, 0.92]);
  assert.deepEqual(colour("silk", true), [0, 0, 0, 0.92]);
  assert.match(ANALYTIC_BARREL_SHADER, /select\(view\.coverBack\.rgb, view\.coverColor\.rgb, hit\.normal\.z > 0\.0\)/);
});

test("the 2D view lays a layer's slices flat at its place in the grid", () => {
  const renderer = Object.create(AnalyticRenderer.prototype);
  renderer.uniformScratch = new ArrayBuffer(256);
  renderer.overlay = { mode: 0, range: [0, 1] };
  renderer.renderer = { innerCopperMode: "all" };
  let written = null;
  renderer.device = { queue: { writeBuffer: (_buffer, _offset, data) => { written = new Float32Array(data.slice(0)); } } };
  const slice = { layerId: 4, z: 0.0008, color: [1, 0, 0, 1], bounds: [0, 0, 10, 10], uniform: {} };
  renderer.context = { flat: new Map([[4, { layerId: 4, offset: [0.03, -0.01, 0], z: 0.0008 }]]) };
  renderer.writeSlice(slice, null);
  assert.equal(written[4], 0, "z to 0");
  assert.deepEqual([written[44], written[45]].map((v) => +v.toFixed(6)), [0.03, -0.01]);
  // In 3D it stays where it is.
  renderer.context = {};
  renderer.writeSlice(slice, null);
  assert.deepEqual([+written[4].toFixed(6), written[44], written[45]], [0.0008, 0, 0]);
  // The flat shift sits where the shader's Slice struct puts it (after clipPad, 44 floats in).
  assert.match(ANALYTIC_SHADER, /clipPad: u32,\s*\/\/[^\n]*\n[^\n]*\n\s*flatShift: vec2f,/);
});

test("the dilated board clip answers in one lookup what nine did", () => {
  // The shader's rule before: a cell is board when any texel within one step is.
  const nine = ({ data, width, height }, i, j) => {
    for (let dy = -1; dy <= 1; dy += 1) for (let dx = -1; dx <= 1; dx += 1) {
      const x = i + dx;
      const y = j + dy;
      if (x >= 0 && y >= 0 && x < width && y < height && data[y * width + x]) return true;
    }
    return false;
  };
  let seed = 7;
  const random = () => ((seed = (seed * 1103515245 + 12345) >>> 0) / 2 ** 32);
  for (const [width, height] of [[1, 1], [5, 3], [17, 11]]) {
    const mask = { data: Uint8Array.from({ length: width * height }, () => (random() < 0.3 ? 1 : 0)), width, height };
    const dilated = dilateClip(mask);
    assert.equal(dilated.width, width + 2);
    assert.equal(dilated.height, height + 2);
    // The dilated mask's origin is one texel before the original's.
    for (let j = -3; j < height + 3; j += 1) {
      for (let i = -3; i < width + 3; i += 1) {
        const [x, y] = [i + 1, j + 1];
        const one = x >= 0 && y >= 0 && x < dilated.width && y < dilated.height && dilated.data[y * dilated.width + x] !== 0;
        assert.equal(one, nine(mask, i, j), `${width}x${height} at ${i},${j}`);
      }
    }
  }
});

test("unionRect covers its rects, and keeps the whole viewport and off-screen cases", () => {
  assert.deepEqual(unionRect([{ x: 10, y: 20, width: 5, height: 5 }, null, { x: 0, y: 22, width: 4, height: 10 }]), { x: 0, y: 20, width: 15, height: 12 });
  assert.equal(unionRect([null, null]), null);
  assert.equal(unionRect([{ x: 0, y: 0, width: 1, height: 1 }, undefined]), undefined);
});

test("the field cache shares a raster's texture and drops the least recent past its budget", () => {
  const made = [];
  const texture = (name) => ({ name, destroyed: false, destroy() { this.destroyed = true; } });
  const cache = new FieldTextureCache(2 * 400);
  const raster = (name) => ({ values: new Float32Array(1), width: 10, height: 10, name });
  const [a, b, c] = [raster("a"), raster("b"), raster("c")];
  const get = (r) => cache.texture(r, () => { made.push(r.name); return texture(r.name); });
  // One overlay showing `a` on a slab's two faces: one texture.
  assert.equal(get(a), get(a));
  cache.trim();
  get(b);
  cache.trim();
  // Back to `a`: no new texture.
  get(a);
  cache.trim();
  assert.deepEqual(made, ["a", "b"]);
  // `c` takes the budget's last room: `b`, least recently shown, goes.
  const kept = get(c);
  cache.trim();
  assert.deepEqual([...cache.entries.values()].map((entry) => entry.texture.name), ["a", "c"]);
  assert.equal(cache.bytes(), 800);
  // The overlay in force stays even over budget.
  const big = { values: new Float32Array(1), width: 100, height: 100, name: "big" };
  get(big);
  cache.trim();
  assert.ok([...cache.entries.values()].some((entry) => entry.texture.name === "big"));
  assert.equal(kept.destroyed, true);
  cache.clear();
  assert.equal(cache.bytes(), 0);
});

test("AnalyticRenderer.destroy succeeds when lazy arrow resources were never initialized", () => {
  const destroyed = [];
  const buf = (name) => ({ destroy() { destroyed.push(name); } });
  const emptyValues = buf("emptyValues");
  const renderer = Object.create(AnalyticRenderer.prototype);
  renderer.slices = [];
  renderer.onTopTwins = null;
  renderer.twins = new Map();
  renderer.held = new Set();
  renderer.fieldCache = null;
  renderer.barrels = null;
  renderer.walls = null;
  renderer.arrows = null;
  renderer.drawnLayersBuffer = null; // lazy arrow buffer never created
  renderer.palette = buf("palette");
  renderer.netsBuffer = buf("netsBuffer");
  renderer.barrelView = buf("barrelView");
  renderer.layerOffsets = buf("layerOffsets");
  renderer.valuesBuffer = emptyValues;
  renderer.emptyValues = emptyValues;
  renderer.emptyField = buf("emptyField");
  renderer.boardClip = null;
  renderer.emptyClip = buf("emptyClip");

  assert.doesNotThrow(() => renderer.destroy());
  assert.deepEqual(destroyed, [
    "palette",
    "netsBuffer",
    "barrelView",
    "layerOffsets",
    "emptyValues",
    "emptyField",
    "emptyClip",
  ]);
});

test("writeView deduplicates identical per-frame calls and skips unchanged layerOffsets uploads", () => {
  const writes = [];
  const renderer = Object.create(AnalyticRenderer.prototype);
  renderer.device = { queue: { writeBuffer(buf) { writes.push(buf); } } };
  renderer.renderer = { barrelColor: [0.5, 0.3, 0.2, 1], entries: [], innerCopperMode: "lit" };
  renderer.slices = [];
  renderer.overlay = { mode: 0, range: [0, 1] };
  renderer.valuesBuffer = {};
  renderer.emptyValues = renderer.valuesBuffer;
  renderer.layerOffsets = "layerOffsets";
  renderer.barrelView = "barrelView";
  renderer.viewScratch = new ArrayBuffer(BARREL_VIEW_BYTES);
  renderer.layerOffsetsScratch = new Float32Array(256);
  renderer.lastLayerOffsets = new Float32Array(256);
  renderer.layerOffsetsUploaded = false;
  renderer._wallPixelsCache = new Map();

  const matrix1 = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
  const matrix2 = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0.1, 0, 0, 1]);
  const offsets = new Float32Array(256);
  const ctx = { showBoard: true, boardOpacity: 1 };

  renderer.writeView(matrix1, offsets, ctx);
  assert.deepEqual(writes, ["layerOffsets", "barrelView"]);
  // Exact same frame (encodeBarrels right after encodeInto): zero writes.
  renderer.writeView(matrix1, offsets, ctx);
  assert.deepEqual(writes, ["layerOffsets", "barrelView"]);
  // Camera moved, layerOffsets unchanged: only barrelView updates.
  renderer.writeView(matrix2, offsets, ctx);
  assert.deepEqual(writes, ["layerOffsets", "barrelView", "barrelView"]);
});

test("bucketEdgeRange and bucketBarrels preserve all records in tight spatial tiles", () => {
  const edgeCount = 600;
  const src = new Uint32Array(edgeCount * 7);
  const f32 = new Float32Array(src.buffer);
  for (let i = 0; i < edgeCount; i += 1) {
    const x = (i % 30) * 10;
    const y = Math.floor(i / 30) * 10;
    f32[i * 7] = x;
    f32[i * 7 + 1] = y;
    f32[i * 7 + 2] = x + 1;
    f32[i * 7 + 3] = y + 1;
    src[i * 7 + 4] = i + 1;
  }
  const dst = new Uint32Array(src.length);
  const tiles = bucketEdgeRange(src, dst, 0, edgeCount);
  assert.ok(tiles && tiles.length > 1 && tiles.length <= 64);
  const total = tiles.reduce((sum, t) => sum + t.count, 0);
  assert.equal(total, edgeCount);
  const seen = new Set();
  for (let i = 0; i < edgeCount; i += 1) seen.add(dst[i * 7 + 4]);
  assert.equal(seen.size, edgeCount);

  const barrelCount = 300;
  const barrelBuf = new ArrayBuffer(barrelCount * 64);
  const bf = new Float32Array(barrelBuf);
  const bu = new Uint32Array(barrelBuf);
  for (let i = 0; i < barrelCount; i += 1) {
    const off = i * 16;
    bf[off] = (i % 20) * 0.01;
    bf[off + 1] = Math.floor(i / 20) * 0.01;
    bf[off + 4] = 0.0005;
    bf[off + 6] = 0.0008;
    bf[off + 7] = -0.0008;
    bu[off + 8] = i + 1;
  }
  const bucketed = bucketBarrels(barrelBuf, barrelCount);
  assert.ok(bucketed.tiles && bucketed.tiles.length > 1 && bucketed.tiles.length <= 64);
  assert.equal(bucketed.tiles.reduce((sum, t) => sum + t.count, 0), barrelCount);
  const outU = new Uint32Array(bucketed.data);
  const seenB = new Set();
  for (let i = 0; i < barrelCount; i += 1) seenB.add(outU[i * 16 + 8]);
  assert.equal(seenB.size, barrelCount);

  const triCount = 600;
  const fanVerts = triCount * 3;
  const srcFan = new Float32Array(fanVerts * 2);
  for (let t = 0; t < triCount; t += 1) {
    const x = (t % 30) * 5;
    const y = Math.floor(t / 30) * 5;
    const off = t * 6;
    srcFan[off] = x;
    srcFan[off + 1] = y;
    srcFan[off + 2] = x + 1;
    srcFan[off + 3] = y;
    srcFan[off + 4] = x;
    srcFan[off + 5] = y + 1;
  }
  const dstFan = new Float32Array(srcFan.length);
  const fanTiles = bucketFanBatch(srcFan, dstFan, 0, fanVerts);
  assert.ok(fanTiles && fanTiles.length > 1 && fanTiles.length <= 64);
  assert.equal(fanTiles.reduce((sum, t) => sum + t.vertexCount, 0), fanVerts);
  for (const tile of fanTiles) {
    assert.equal(tile.vertexCount % 3, 0);
    for (let v = tile.firstVertex; v < tile.firstVertex + tile.vertexCount; v += 1) {
      const wx = dstFan[v * 2] * 0.001;
      const wy = -dstFan[v * 2 + 1] * 0.001;
      assert.ok(wx >= tile.x0 && wx <= tile.x1 && wy >= tile.y0 && wy <= tile.y1);
    }
  }
});


test("slabBackFace culls only the occluded opposite face of a paired copper slab", () => {
  const top = { pairedSlab: true, faceDown: false, layerId: 0, zTop: 0.0008, zBottom: 0.000765 };
  const bot = { pairedSlab: true, faceDown: true, layerId: 0, zTop: 0.0008, zBottom: 0.000765 };
  const testEye = (eye, slice) => AnalyticRenderer.prototype.slabBackFace.call({ eye }, slice, null);
  assert.equal(testEye([0, 0, 0.05, 1], top), false);
  assert.equal(testEye([0, 0, 0.05, 1], bot), true);
  assert.equal(testEye([0, 0, -0.05, 1], top), true);
  assert.equal(testEye([0, 0, -0.05, 1], bot), false);
  // Edge-on inside slab thickness: neither face culled.
  assert.equal(testEye([0, 0, 0.00078, 1], top), false);
  assert.equal(testEye([0, 0, 0.00078, 1], bot), false);
});

test("wallMinPixels adapts to DPR and skips raymarched skirts during interactive camera motion", () => {
  const minFor = (canvas, interactive, kind) =>
    AnalyticRenderer.prototype.wallMinPixels.call({ renderer: { canvas }, context: { interactive } }, kind);
  assert.equal(minFor({ height: 800, clientHeight: 800 }, false, "region"), WALL_MIN_PIXELS);
  assert.equal(minFor({ height: 800, clientHeight: 800 }, false, "skirt"), WALL_MIN_PIXELS);
  assert.equal(minFor({ height: 1600, clientHeight: 800 }, false, "region"), WALL_MIN_PIXELS * 2);
  assert.ok(minFor({ height: 1600, clientHeight: 800 }, false, "skirt") >= 1.5);
  assert.equal(minFor({ height: 1600, clientHeight: 800 }, true, "skirt"), 5.0);
  assert.ok(minFor({ height: 1600, clientHeight: 800 }, true, "region") >= 3.0);
});

test("writeView encodes barrel distance LOD thresholds and skips LOD on pick or flat views", () => {
  const writes = [];
  const renderer = {
    canvas: { width: 2000, height: 1200, clientHeight: 600 },
    entries: [],
    copperColors: new Map(),
    barrelColor: [0.55, 0.35, 0.16, 1],
    innerCopperMode: "all",
  };
  const stub = {
    renderer,
    device: { queue: { writeBuffer(buf, _off, data) { writes.push({ buf, floats: new Float32Array(data.slice ? data.slice(0) : data) }); } } },
    layerOffsets: "offsets",
    barrelView: "view",
    lastLayerOffsets: new Float32Array(256),
    layerOffsetsUploaded: true,
    viewScratch: new ArrayBuffer(BARREL_VIEW_BYTES),
    overlay: { mode: 0, range: [0, 1] },
    slices: [],
    boardLooks: () => ({}),
    laminateColor: () => null,
    boardShown: () => false,
    edgePlated: false,
  };
  const m = perspective(Math.PI / 4, 1, 0.01, 10);
  AnalyticRenderer.prototype.writeView.call(stub, m, null, { interactive: false });
  const settled = writes.at(-1).floats;
  assert.equal(settled[28], 600);
  assert.equal(settled[29], BARREL_LOD_RADIUS_CSS_PX * 2);

  AnalyticRenderer.prototype.writeView.call(stub, m, null, { interactive: true });
  const moving = writes.at(-1).floats;
  assert.equal(moving[28], 600);
  assert.equal(moving[29], BARREL_LOD_INTERACTIVE_CSS_PX * 2);

  AnalyticRenderer.prototype.writeView.call(stub, m, null, { flat: new Map() });
  const flat = writes.at(-1).floats;
  assert.equal(flat[29], 0);
});

test("bucketShapeRange preserves all shape records, bijection map, and tight world bounds", () => {
  const count = 600;
  const src = new Uint32Array(count * 20);
  const sf = new Float32Array(src.buffer);
  for (let i = 0; i < count; i += 1) {
    const off = i * 20;
    src[off + 1] = i + 100; // operation id
    // Identity 2x2 linear transform + translation (x, y) in board mm + local box [-0.5, -0.5, 0.5, 0.5]
    sf[off + 4] = 1;
    sf[off + 7] = 1;
    sf[off + 8] = (i % 30) * 5;
    sf[off + 9] = Math.floor(i / 30) * 5;
    sf[off + 10] = -0.5;
    sf[off + 11] = -0.5;
    sf[off + 12] = 0.5;
    sf[off + 13] = 0.5;
  }
  const dst = new Uint32Array(src.length);
  const remap = new Uint32Array(count);
  const tiles = bucketShapeRange(src, dst, 0, count, remap);
  assert.ok(tiles && tiles.length > 1 && tiles.length <= 64);
  assert.equal(tiles.reduce((sum, t) => sum + t.count, 0), count);
  const seen = new Set();
  for (let oldIdx = 0; oldIdx < count; oldIdx += 1) {
    const newIdx = remap[oldIdx];
    seen.add(newIdx);
    assert.equal(dst[newIdx * 20 + 1], oldIdx + 100);
  }
  assert.equal(seen.size, count);
  const df = new Float32Array(dst.buffer);
  for (const tile of tiles) {
    for (let idx = tile.first; idx < tile.first + tile.count; idx += 1) {
      const wx = df[idx * 20 + 8] * 0.001;
      const wy = -df[idx * 20 + 9] * 0.001;
      assert.ok(wx >= tile.x0 && wx <= tile.x1 && wy >= tile.y0 && wy <= tile.y1);
    }
  }
});

test("uploadSlice skips edge buffers for non-copper slices and evicts deferred walls cleanly", () => {
  const prevUsage = globalThis.GPUBufferUsage;
  globalThis.GPUBufferUsage = { STORAGE: 128, UNIFORM: 64, COPY_DST: 8, VERTEX: 32 };
  try {
  const created = [];
  const renderer = Object.create(AnalyticRenderer.prototype);
  renderer.device = {
    createBuffer: (d) => { const b = { label: d.label, size: d.size, destroy() {} }; created.push(b); return b; },
    createBindGroup: () => ({}),
    queue: { writeBuffer() {} },
  };
  renderer.renderer = { netMaskBuffer: {}, invalidate() {} };
  renderer.geometry = {
    entries: new Map(),
    take: (k, u) => { const e = renderer.geometry.entries.get(k); if (e) { e.users += 1; return e.uploaded; } const v = u(); renderer.geometry.entries.set(k, { uploaded: v, users: 1 }); return v; },
    release: (k) => { const e = renderer.geometry.entries.get(k); if (!e) return; e.users -= 1; if (!e.users) renderer.geometry.entries.delete(k); },
    bytes: () => 0,
  };
  renderer.held = new Set();
  renderer.emptyEdges = { size: 28, label: "analytic-edges-empty" };
  renderer.emptyCuts = { size: 16, label: "analytic-cuts-empty" };
  renderer.emptyField = { createView: () => ({}) };
  renderer.emptyClip = { createView: () => ({}) };
  renderer.valuesBuffer = { size: 16 };
  renderer.netsBuffer = { size: 16 };
  renderer.palette = { size: 16 };
  renderer.layout = {};
  renderer.deferWalls = true;
  renderer.deferBindGroups = false;
  renderer.detailWalls = new Map();
  renderer.detailSteps = new Map();
  renderer.twins = new Map();
  renderer.globals = () => ({});
  const lowered = {
    shapes: new Uint32Array(0),
    subtractShapes: 0,
    fanVertices: new Float32Array(0),
    covers: new Uint32Array(6),
    batches: new Uint32Array(0),
    edgeWords: new Uint32Array(700),
    cutWords: new Uint32Array(100),
    regionEdges: 100,
    skirtEdges: 0,
  };
  const silk = renderer.uploadSlice({ key: "silk", role: "silk", layerId: 1, z: 0, bounds: [0, 0, 1, 1], lowered });
  assert.equal(silk.edges, renderer.emptyEdges);
  assert.equal(created.some((b) => b.label === "analytic-edges-silk"), false);
  const cu = renderer.uploadSlice({ key: "cu", role: "copper", layerId: 1, z: 0, bounds: [0, 0, 1, 1], lowered });
  assert.equal(cu.wallsLoaded, false);
  assert.equal(cu.edges, renderer.emptyEdges);
  renderer.slices = [silk, cu];
  assert.equal(renderer.ensureSliceWalls(cu), true);
  assert.equal(cu.wallsLoaded, true);
  assert.equal(cu.regionEdges, 100);
  assert.equal(renderer.evictDetailBuffers(), 1);
  assert.equal(cu.wallsLoaded, false);
  assert.equal(cu.edges, renderer.emptyEdges);
  } finally {
    if (prevUsage === undefined) delete globalThis.GPUBufferUsage;
    else globalThis.GPUBufferUsage = prevUsage;
  }
});

test("Tier 1 inner slices attach and evict without touching Tier 0 and gpuMemoryBytes counts clip and nets", async () => {
  const { isTier0Slice } = await import("./analytic-pack.js");
  const { fitTubesToVertexBudget, tubeVertexCount } = await import("./tube-mesh.js");
  assert.equal(isTier0Slice({ role: "mask" }), true);
  assert.equal(isTier0Slice({ role: "silk" }), true);
  assert.equal(isTier0Slice({ role: "paste" }), true);
  assert.equal(isTier0Slice({ role: "dielectric", skin: true }), true);
  assert.equal(isTier0Slice({ role: "dielectric", skin: false }), false);
  assert.equal(isTier0Slice({ role: "copper", outer: true }), true);
  assert.equal(isTier0Slice({ role: "copper", outer: false }), false);

  const prevUsage = globalThis.GPUBufferUsage;
  globalThis.GPUBufferUsage = { STORAGE: 128, UNIFORM: 64, COPY_DST: 8, VERTEX: 32 };
  try {
    const renderer = Object.create(AnalyticRenderer.prototype);
    renderer.device = {
      createBuffer: (d) => ({ label: d.label, size: d.size, destroy() {} }),
      createBindGroup: () => ({}),
      queue: { writeBuffer() {} },
    };
    renderer.renderer = { netMaskBuffer: {}, innerCopperMode: "none", invalidate() {} };
    renderer.geometry = {
      entries: new Map(),
      take: (k, u) => { const e = renderer.geometry.entries.get(k); if (e) { e.users += 1; return e.uploaded; } const v = u(); renderer.geometry.entries.set(k, { uploaded: v, users: 1 }); return v; },
      release: (k) => { const e = renderer.geometry.entries.get(k); if (!e) return; e.users -= 1; if (!e.users) renderer.geometry.entries.delete(k); },
      bytes: () => 64,
    };
    renderer.held = new Set();
    renderer.emptyValues = { size: 4 };
    renderer.valuesBuffer = renderer.emptyValues;
    renderer.netsBuffer = { size: 4096 };
    renderer.boardClip = { width: 100, height: 50 };
    renderer.emptyEdges = { size: 28 };
    renderer.emptyCuts = { size: 16 };
    renderer.emptyField = { createView: () => ({}) };
    renderer.emptyClip = { createView: () => ({}) };
    renderer.palette = { size: 16 };
    renderer.layout = {};
    renderer.deferWalls = true;
    renderer.deferBindGroups = false;
    renderer.detailWalls = new Map();
    renderer.detailSteps = new Map();
    renderer.twins = new Map();
    renderer.fieldCache = { bytes: () => 0, clear() {} };
    renderer.hasInnerSlices = true;
    renderer.innerLoaded = false;
    renderer.innerPending = false;
    renderer.outerLayerIds = new Set([0, 3]);
    renderer.globals = () => ({});
    const lowered = { shapes: new Uint32Array(0), subtractShapes: 0, fanVertices: new Float32Array(0), covers: new Uint32Array(6), batches: new Uint32Array(0), edgeWords: new Uint32Array(0), cutWords: new Uint32Array(0), regionEdges: 0, skirtEdges: 0 };
    const outer = renderer.uploadSlice({ key: "outer", role: "copper", outer: true, layerId: 0, z: 0, zTop: 0.001, zBottom: 0, bounds: [0, 0, 1, 1], lowered: { ...lowered } });
    renderer.slices = [outer];
    assert.equal(renderer.innerNeeded({ showBoard: true, xray: false, compareMode: false }, new Set([0, 1, 3])), false);
    assert.equal(renderer.innerNeeded({ showBoard: true, xray: false, compareMode: false }, new Set([1])), true);
    assert.equal(renderer.innerNeeded({ showBoard: false, xray: false, compareMode: false }, new Set([0, 1, 3])), true);
    assert.equal(renderer.innerNeeded({ showBoard: true, xray: true, compareMode: false }, new Set([0, 1, 3])), true);
    assert.equal(renderer.attachInnerSlices([{ key: "inner", role: "copper", outer: false, layerId: 1, z: 0, zTop: 0.0005, zBottom: 0.0004, bounds: [0, 0, 1, 1], lowered: { ...lowered } }]), 1);
    assert.equal(renderer.innerLoaded, true);
    assert.equal(renderer.slices.length, 2);
    assert.ok(renderer.gpuMemoryBytes() >= 4096 + 5000);
    assert.equal(renderer.evictInnerSlices(), 1);
    assert.equal(renderer.innerLoaded, false);
    assert.equal(renderer.slices.length, 1);
    assert.equal(renderer.slices[0].key, "outer");
  } finally {
    if (prevUsage === undefined) delete globalThis.GPUBufferUsage;
    else globalThis.GPUBufferUsage = prevUsage;
  }

  // Tube vertex buffer cap shrinks rings and decimates interior samples under budget.
  const samplesMm = new Float32Array(300 * 3);
  for (let i = 0; i < 300; i += 1) samplesMm[i * 3] = i;
  const big = [{ samplesMm, radiusMm: 1, ring: 24 }];
  const fitted = fitTubesToVertexBudget(big, 4096, 48);
  const verts = tubeVertexCount(fitted[0].samplesMm.length / 3, fitted[0].ring);
  assert.ok(verts * 48 <= 4096, `expected <= 4096 bytes, got ${verts * 48}`);
  assert.equal(fitted[0].samplesMm[0], 0);
  assert.equal(fitted[0].samplesMm[fitted[0].samplesMm.length - 3], 299);
});

test("planWalls emits slabs and copper bands for every layer even when only skin dielectric is lowered", async () => {
  const { planWalls } = await import("./analytic-pack.js");
  const edges = new Float32Array([0, 0, 10, 0, 10, 0, 10, 10]);
  const planned = [
    { key: "d0", role: "dielectric", face: "top", zTop: 0.0008, zBottom: 0.0002, offsetLayers: [0, 1] },
    { key: "d0", role: "dielectric", face: "bottom", zTop: 0.0008, zBottom: 0.0002, offsetLayers: [0, 1] },
    { key: "d1", role: "dielectric", face: "top", zTop: -0.0002, zBottom: -0.0008, offsetLayers: [1, 2] },
    { key: "c0", role: "copper", face: "top", layerId: 0, outer: true, bottom: false, zTop: 0.00085, zBottom: 0.0008 },
    { key: "c1", role: "copper", face: "top", layerId: 1, outer: false, bottom: false, zTop: 0.00002, zBottom: -0.00002 },
    { key: "c2", role: "copper", face: "top", layerId: 2, outer: true, bottom: true, zTop: -0.0008, zBottom: -0.00085 },
  ];
  const lowered = new Map([["d0", { contourEdges: edges }]]);
  const walls = planWalls(planned, lowered, [], 0);
  assert.equal(walls.count, (2 + 3) * 2);
});

test("bucketLoweredSlice marks prebucketed metadata across a2 encode/decode and lazyStoredPack defers open", async () => {
  const { bucketLoweredSlice } = await import("./analytic-prepare.js");
  const { decodeLowered, encodeLowered, loweredSliceKey, tier0Key } = await import("./analytic-lower-cache.js");
  const { lazyStoredPack } = await import("./analytic-lower-client.js");
  assert.ok(loweredSliceKey("ck", "wk", 1000, "cu").startsWith("analytic-lowered-a2/"));
  assert.ok(tier0Key("ck", "wk", 1000).endsWith("/.tier0"));
  const slice = {
    shapes: new Uint32Array(0),
    subtractShapes: 0,
    fanVertices: new Float32Array(0),
    covers: new Uint32Array(6),
    batches: new Uint32Array(0),
    contourEdges: new Float32Array(0),
    contourEdgeOperations: new Uint32Array(0),
  };
  const bucketed = bucketLoweredSlice(slice, true);
  const roundTripped = decodeLowered(encodeLowered(bucketed));
  assert.equal(roundTripped.prebucketed, true);
  assert.equal(roundTripped.edgesRemapped, true);
  const clipRt = decodeLowered(encodeLowered({ data: new Uint8Array([0, 1, 1, 0]), width: 2, height: 2, originMm: [0, 0], pitchMm: 0.5, dilated: true }));
  assert.deepEqual([...clipRt.data], [0, 1, 1, 0]);
  assert.equal(clipRt.dilated, true);
  let opened = 0;
  const pack = lazyStoredPack(
    { header: { stack: {} }, barrelFloats: new Float32Array(0), barrelWords: new Uint32Array(0), barrelSkipped: 0, netIndices: new Uint32Array(0) },
    async () => { opened += 1; return { binding: async (i) => ({ op: i }), free() {} }; },
  );
  await pack.barrels();
  await pack.netIndices();
  assert.equal(opened, 0);
  assert.deepEqual(await pack.binding(7), { op: 7 });
  assert.equal(opened, 1);
});

test("quiet X-ray skips Tier 1 inner slices, conformal mask gates bare copper walls, and prepareStepOpenings prebuckets", async () => {
  const fs = await import("node:fs");
  const { prepareStepOpenings } = await import("./analytic-prepare.js");
  const { decodeLowered, encodeLowered } = await import("./analytic-lower-cache.js");
  const step = prepareStepOpenings(
    { shapes: new Uint32Array(0), subtractShapes: 0, contourEdges: new Float32Array(0), contourEdgeOperations: new Uint32Array(0), outlineEdges: new Float32Array(0), outlineShapes: new Uint32Array(0) },
    { shapes: new Uint32Array(0), subtractShapes: 0 },
  );
  assert.equal(step.edgesRemapped, true);
  assert.equal(decodeLowered(encodeLowered(step)).edgesRemapped, true);

  const renderer = Object.create(AnalyticRenderer.prototype);
  renderer.hasInnerSlices = true;
  renderer.innerLoaded = false;
  renderer.separated = false;
  renderer.renderer = { innerCopperMode: "none", canvas: { width: 1000, height: 1000, clientHeight: 1000 } };
  assert.equal(renderer.innerNeeded({ xray: true, quiet: true }), false);
  assert.equal(renderer.innerNeeded({ xray: true, quiet: false }), true);

  const copper = { role: "copper", mark: true, faceDown: false, layerId: 0, z: 0, zBottom: 0, zTop: 0.001, wallsLoaded: false, regionEdges: 1, skirtEdges: 0, bindGroup: {} };
  const mask = { role: "mask", faceDown: false };
  const entry = { foot: {}, copper, stepLoaded: false, stepPending: false };
  renderer.slices = [copper, mask];
  renderer.twins = new Map([[mask, entry]]);
  renderer.context = { showBoard: true, assemblyOpacity: 1, xray: false, interactive: false };
  renderer.stencil = false;
  renderer.wallPixels = () => 10;
  let requestedStep = 0;
  let loadedWalls = 0;
  let drew = 0;
  renderer.ensureMaskStep = () => { requestedStep += 1; return false; };
  renderer.ensureSliceWalls = () => { loadedWalls += 1; copper.wallsLoaded = true; return true; };
  const pass = { setBindGroup() {}, setStencilReference() {}, setPipeline() {}, draw() { drew += 1; } };
  renderer.encodeSlabWalls(pass, { regionWall: {}, skirt: {} }, copper, null);
  assert.equal(requestedStep, 1, "requests conformal step off-thread first");
  assert.equal(loadedWalls, 0, "does not upload bare copper walls before mask step is ready");
  assert.equal(drew, 0, "does not draw uncoated bare copper walls");
  entry.stepLoaded = true;
  renderer.encodeSlabWalls(pass, { regionWall: {}, skirt: {} }, copper, null);
  assert.equal(loadedWalls, 1, "uploads copper walls once conformal step is ready");
  assert.equal(drew, 1, "draws copper walls once conformal step is ready");

  const mainSource = fs.readFileSync(new URL("./main.js", import.meta.url), "utf8");
  const showNetBody = mainSource.slice(mainSource.indexOf("function showNetLayers()"), mainSource.indexOf("function showNetLayers()") + 600);
  assert.doesNotMatch(showNetBody, /\bpreset\b/, "showNetLayers must not reference undefined preset");

  // evictDetailBuffers must destroy and clear onTopTwins so stale bindGroups never reference freed edge buffers.
  let released = 0;
  let twinDestroyed = 0;
  let invalidated = 0;
  const lowered = {};
  const edgeTag = { kind: "edges", source: lowered };
  const evictSlice = { key: "cu", lowered, wallsLoaded: true, edges: {}, cuts: {} };
  renderer.slices = [evictSlice];
  renderer.twins = new Map();
  renderer.held = new Set([edgeTag]);
  renderer.geometry = { release() { released += 1; } };
  renderer._edgeTag = () => edgeTag;
  renderer.emptyEdges = {};
  renderer.emptyCuts = {};
  renderer.bindGroup = () => ({});
  renderer.detailWalls = new Map([[lowered, {}]]);
  renderer.detailSteps = new Map();
  renderer.onTopTwins = new Map([[evictSlice, { uniform: { destroy() { twinDestroyed += 1; } } }]]);
  renderer.renderer = { invalidate() { invalidated += 1; } };
  assert.equal(renderer.evictDetailBuffers(), 1);
  assert.equal(released, 1);
  assert.equal(twinDestroyed, 1);
  assert.equal(renderer.onTopTwins, null);
  assert.equal(invalidated, 1);
});


test("the visible copper layers reach the barrels as a bit per conductor", () => {
  // Conductors in the stack's order, their layer ids in none; one is not drawn.
  assert.equal(conductorMask([4, 6, null, 14], new Set([4, 14])), 0b1001);
  assert.equal(conductorMask([4, 6, null, 14], new Set()), 0);
  assert.equal(conductorMask([4, 6], null), 0xffffffff);
  assert.equal(conductorMask(null, new Set([4])), 0xffffffff);
  assert.equal(conductorMask(Array.from({ length: 32 }, (_, id) => id), new Set([31])), 0x80000000);
});

test("every barrel pass, ghosts included, asks whether the barrel is hidden", () => {
  // Issue #1419: the ghosts of a separated stack ignored isolation.
  const body = (name) => ANALYTIC_BARREL_SHADER.split(`fn ${name}(`)[1].split("\n}")[0];
  for (const vertex of ["vs_barrel", "vs_barrel_lod", "vs_ghost"]) assert.match(body(vertex), /barrelHidden\(b\)/, vertex);
  assert.match(body("barrelHidden"), /view\.isolate == 1u && unlit/);
  assert.match(body("barrelHidden"), /crossesCopper\(b\)/);
});

test("a separated stack's ghost barrels are picked only where nothing solid is", () => {
  const draws = [];
  const renderer = Object.create(AnalyticRenderer.prototype);
  const aux = { barrelPick: "solid", ghostPick: "ghost" };
  Object.assign(renderer, { barrels: { count: 3, bindGroup: {} }, activeSet: () => ({ aux }) });
  const pass = { setBindGroup() {}, setPipeline: (pipeline) => draws.push(pipeline), draw() {} };
  renderer.separated = false;
  renderer.encodeBarrels(pass, null, null, true);
  assert.deepEqual(draws.splice(0), ["solid"]);
  renderer.separated = true;
  renderer.encodeBarrels(pass, null, null, true);
  assert.deepEqual(draws, ["solid", "ghost"]);
  assert.match(ANALYTIC_BARREL_SHADER, /ghosted\(b\) != \(PICK_PASS == 2u\)/);
  assert.match(ANALYTIC_BARREL_SHADER, /out\.depth = select\(hitDepth\([^;]*, 0\.0, PICK_PASS == 2u\);/);
});

test("hiding vias marks the vias' barrels alone and tells the shader", () => {
  const writes = [];
  const data = new ArrayBuffer(2 * 64);
  new Uint32Array(data).set([7, 1, 2, 1], 8);
  new Uint32Array(data).set([9, 1, 2, 1], 24);
  const renderer = Object.create(AnalyticRenderer.prototype);
  Object.assign(renderer, { renderer: {}, barrels: { buffer: "barrels", data }, device: { queue: { writeBuffer: (buffer, _at, words) => writes.push([buffer, words[11], words[27]]) } } });
  renderer.markVias(new Set([9]));
  assert.deepEqual(writes, [["barrels", 1, 1 | BARREL_VIA]]);
});

test("a mask over hidden copper draws flat at rest, as it does in motion", () => {
  // Issue #1420: the relief of hidden outer copper showed at rest only.
  const mask = { role: "mask", faceDown: false };
  const drawn = [];
  const renderer = Object.create(AnalyticRenderer.prototype);
  Object.assign(renderer, {
    stencil: true, slices: [mask], twins: new Map([[mask, { low: {}, foot: { layerId: 1 } }]]),
    copperLooks: () => new Map(), boardLooks: () => ({}), boardShown: () => true, behindBoard: () => false, lookFor: () => ({}),
    activeSet: () => ({ color: {} }), encodeSlice: () => drawn.push("flat"), encodeConformal: () => { drawn.push("relief"); return 1; },
  });
  const pass = { setStencilReference() {} };
  renderer.encodeBlended(pass, null, new Set([1, 2]), {});
  renderer.encodeBlended(pass, null, new Set([2]), {});
  renderer.encodeBlended(pass, null, new Set([1, 2]), { interactive: true });
  assert.deepEqual(drawn, ["relief", "flat", "flat"]);
});

test("a net's layers are unknown until the inner copper is in, never only the outer ones", () => {
  const land = (operation, x) => { const words = new Float32Array(32); new Uint32Array(words.buffer)[1] = operation; words[8] = x; return words; };
  const copper = (layerId, operation, x) => ({ role: "copper", layerId, lowered: { shapes: land(operation, x), covers: new Uint32Array(0), batches: null } });
  let asked = 0;
  const renderer = Object.create(AnalyticRenderer.prototype);
  Object.assign(renderer, { layerIndex: null, hasInnerSlices: true, innerLoaded: false, slices: [copper(0, 1, 5)], operationNets: new Uint32Array([0, 7]), holeCentres: new Set(["5000,0"]), ensureInnerSlices: () => { asked += 1; } });
  assert.equal(renderer.netLayers(7).size, 0);
  assert.equal(asked, 1);
  renderer.innerLoaded = true;
  renderer.slices = [copper(0, 1, 5), copper(3, 1, 9)];
  assert.deepEqual([...renderer.netLayers(7)], [3]);
  // Dropped to save memory, its layers are still known.
  renderer.innerLoaded = false;
  assert.deepEqual([...renderer.netLayers(7)], [3]);
});

/** A renderer with its outer copper resident; `arrive()` delivers the inner copper it asked for. */
function lazyBoard() {
  globalThis.GPUBufferUsage ??= { STORAGE: 128, UNIFORM: 64, COPY_DST: 8, VERTEX: 32 };
  const renderer = Object.create(AnalyticRenderer.prototype);
  const buffer = (size = 4) => ({ size, destroy() {} });
  const lowered = () => ({ shapes: new Uint32Array(0), subtractShapes: 0, fanVertices: new Float32Array(0), covers: new Uint32Array(6), batches: new Uint32Array(0) });
  const slice = (key, layerId, outer) => ({ key, role: "copper", outer, layerId, z: 0, bounds: [0, 0, 1, 1], lowered: lowered() });
  const board = { renderer, asked: 0, arrive: null };
  Object.assign(renderer, {
    device: { createBuffer: (d) => buffer(d.size) }, renderer: { invalidate() {}, innerCopperMode: "none" },
    buffer: (data) => buffer(data.byteLength), hold: (key, make) => make(), geometry: { release() {} }, held: new Set(), detailWalls: new Map(),
    emptyEdges: buffer(), emptyCuts: buffer(), emptyValues: buffer(), deferWalls: true,
    // The field a slice's bind group reads is the one it had when the group was made.
    bindGroup: (item) => ({ field: item.field }),
    rebind() { for (const item of this.slices) item.bindGroup = this.bindGroup(item); },
    fieldCache: new FieldTextureCache(1e6), fieldTexture: () => buffer(), refreshPairedSlabs() {},
    hasInnerSlices: true, innerLoaded: false, innerPending: false, outerLayerIds: new Set([1]),
    onRequestInnerSlices: () => { board.asked += 1; return new Promise((resolve) => { board.arrive = async () => { resolve([slice("in1", 2, false)]); await null; await null; }; }); },
  });
  renderer.valuesBuffer = renderer.emptyValues;
  renderer.slices = [renderer.uploadSlice(slice("front", 1, true))];
  board.fields = () => renderer.slices.map((item) => [item.key, item.field?.values[0] ?? null, item.bindGroup.field === item.field]);
  return board;
}
const rasterOf = (value) => ({ originMm: [0, 0], pitchMm: 1, width: 1, height: 1, values: new Float32Array([value]) });
const rastersOf = (value) => new Map([["front", rasterOf(value)], ["in1", rasterOf(value + 1)]]);

test("a field colours inner copper that arrives after it, and again after an eviction", async () => {
  const board = lazyBoard();
  board.renderer.setFieldRasters(rastersOf(1), [0, 5]);
  assert.equal(board.asked, 1, "a field on inner copper asks for it");
  // Another quantity before the copper is in: the later one shows.
  board.renderer.setFieldRasters(rastersOf(3), [0, 5]);
  await board.arrive();
  assert.deepEqual(board.fields(), [["front", 3, true], ["in1", 4, true]]);
  board.renderer.evictInnerSlices();
  board.renderer.ensureInnerSlices();
  await board.arrive();
  assert.deepEqual(board.fields(), [["front", 3, true], ["in1", 4, true]]);
});

test("a field set after the inner copper colours it, and a cleared one does not come back", async () => {
  const board = lazyBoard();
  board.renderer.ensureInnerSlices();
  await board.arrive();
  board.renderer.setFieldRasters(rastersOf(1), [0, 5]);
  assert.deepEqual(board.fields(), [["front", 1, true], ["in1", 2, true]]);
  // A field without the inner layer leaves it plain.
  board.renderer.setFieldRasters(new Map([["front", rasterOf(7)]]), [0, 5]);
  assert.deepEqual(board.fields(), [["front", 7, true], ["in1", null, true]]);
  board.renderer.clearOverlay();
  board.renderer.evictInnerSlices();
  board.renderer.ensureInnerSlices();
  await board.arrive();
  assert.deepEqual(board.fields(), [["front", null, true], ["in1", null, true]]);
});

test("a mask step in view counts as used, so a still view keeps it; one too small to draw does not", () => {
  const renderer = Object.create(AnalyticRenderer.prototype);
  const slice = { shapeCount: 0, subtractShapes: 0, batches: [], regionEdges: 0, skirtEdges: 0, zTop: 1, zBottom: 0 };
  const [mask, low, foot] = [{ ...slice }, { ...slice }, { ...slice }];
  let pixels = 10;
  Object.assign(renderer, {
    context: {}, twins: new Map([[mask, { foot, stepLoaded: true }]]), activeSet: () => ({ color: {} }),
    writeSlice() {}, wallMinPixels: () => 1, wallPixels: () => pixels, lastWallUseAt: 0,
  });
  const pass = { setPipeline() {}, setStencilReference() {}, setBindGroup() {}, draw() {} };
  renderer.encodeConformalIn(pass, mask, { low, foot }, [], null, () => null);
  assert.ok(renderer.lastWallUseAt > 0);
  renderer.lastWallUseAt = 0;
  pixels = 0.1;
  renderer.encodeConformalIn(pass, mask, { low, foot }, [], null, () => null);
  assert.equal(renderer.lastWallUseAt, 0);
});

test("quiet boards during X-ray do not request inner slices even though showBoard is false", () => {
  const renderer = Object.create(AnalyticRenderer.prototype);
  Object.assign(renderer, { hasInnerSlices: true, separated: false, renderer: { innerCopperMode: "none" }, outerLayerIds: new Set([1, 2]) });
  assert.equal(renderer.innerNeeded({ xray: true, quiet: true, showBoard: false }, new Set([1, 2])), false);
  assert.equal(renderer.innerNeeded({ xray: true, quiet: false, showBoard: false }, new Set([1, 2])), true);
  assert.equal(renderer.innerNeeded({ xray: false, quiet: false, showBoard: false }, new Set([1, 2])), true);
});

test("releaseLoweredData frees slice lowered arrays while preserving netIndex, netLayers and stats", () => {
  const renderer = Object.create(AnalyticRenderer.prototype);
  const shapes = new Uint32Array(20);
  const sf = new Float32Array(shapes.buffer);
  shapes[1] = 0; // operation 0
  sf.set([1, 0, 0, 1, 10, 20, -1, -2, 3, 4], 4);
  const lowered = { shapes, covers: new Uint32Array(0), batches: new Uint32Array(0), fanVertices: new Float32Array(6), subtractShapes: 0, stats: { operations: 1 } };
  const slice = { key: "cu:top", role: "copper", face: "top", layerId: 1, z: 0, geoKey: { sliceKey: "cu:top" }, shapeCount: 1, subtractShapes: 0, batches: [], fanVertexCount: 3, coverCount: 0, approximations: lowered.stats, lowered };
  const low = { lowered };
  const foot = { lowered };
  Object.assign(renderer, {
    slices: [slice],
    twins: new Map([[slice, { low, foot, copper: slice }]]),
    onTopTwins: null,
    operationNets: new Uint32Array([7]),
    holeCentres: new Set(),
    hasInnerSlices: false,
    innerLoaded: true,
    overlay: { mode: 0 },
    barrels: null,
    walls: null,
    stencil: true,
    gpuMemoryBytes: () => 128,
  });
  renderer.releaseLoweredData();
  assert.equal(slice.lowered, null);
  assert.equal(low.lowered, null);
  assert.equal(foot.lowered, null);
  assert.deepEqual([...renderer.netLayers(7)], [1]);
  assert.ok(renderer.netIndex().slices.get(7)?.has(slice));
  assert.equal(renderer.stats().slices[0].fanVertices, 3);
});

test("copies sharing geoKeys share conformal mask step GPU buffers in SharedGeometry", async () => {
  const { SharedGeometry } = await import("./shared-geometry.js");
  const prevUsage = globalThis.GPUBufferUsage;
  globalThis.GPUBufferUsage = { STORAGE: 128, UNIFORM: 64, COPY_DST: 8, VERTEX: 32, INDEX: 16 };
  try {
    const geometry = new SharedGeometry();
    let bufferCount = 0;
    const makeRenderer = (geoKeys) => {
      const r = Object.create(AnalyticRenderer.prototype);
      Object.assign(r, {
        geometry,
        held: new Set(),
        detailSteps: new Map(),
        deferBindGroups: true,
        renderer: { invalidate() {} },
        device: {
          createBuffer({ size }) {
            bufferCount += 1;
            return { size, destroy() {} };
          },
          queue: { writeBuffer() {} },
        },
        stepGeoKeyFor: (copper, mask) => {
          const k = `step:${copper.key}:${mask.key}`;
          let tok = geoKeys.get(k);
          if (!tok) geoKeys.set(k, (tok = { kind: "step", key: `${copper.key}:${mask.key}` }));
          return tok;
        },
      });
      return r;
    };
    const sharedGeoKeys = new Map();
    const a = makeRenderer(sharedGeoKeys);
    const b = makeRenderer(sharedGeoKeys);
    const step = {
      shapes: new Uint32Array(20),
      contourEdges: new Float32Array(8),
      contourEdgeOperations: new Uint32Array(2),
      outlineEdges: new Float32Array(0),
      outlineShapes: new Uint32Array(0),
    };
    const mk = () => {
      const copper = { key: "copper.front", shapes: {} };
      const mask = { key: "mask.front" };
      const entry = { copper, foot: {}, stepLoaded: false, stepPending: false };
      return { mask, entry };
    };
    const first = mk();
    const second = mk();
    assert.equal(a.applyMaskStep(first.mask, first.entry, step), true);
    const afterFirst = bufferCount;
    assert.equal(b.applyMaskStep(second.mask, second.entry, step), true);
    assert.equal(bufferCount, afterFirst, "second copy must reuse first copy's step buffers");
    assert.equal(geometry.entries.size, 1, "SharedGeometry must hold one entry for both copies");
    assert.equal([...geometry.entries.values()][0].users, 2, "both copies hold a reference");
  } finally {
    if (prevUsage === undefined) delete globalThis.GPUBufferUsage;
    else globalThis.GPUBufferUsage = prevUsage;
  }
});
