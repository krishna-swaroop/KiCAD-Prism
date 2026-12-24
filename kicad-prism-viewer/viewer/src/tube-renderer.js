// Harness tubes on the GPU.
//
// `setTubes` uploads the samples and the index buffer (tube-mesh.js packs
// them); the next frame's compute pass rebuilds the mesh: `frames` walks each
// segment's samples once for its rotation-minimising normals (double
// reflection), then `rings` writes every vertex in parallel. The draw shares
// the scene's render pass and depth buffer, so tubes and boards hide each
// other properly. Colours live in their own small buffer with their alpha, so
// a drag preview can be translucent and a selected segment tinted without
// re-uploading geometry. A covered tube carries its covering's pattern
// (braid, tape, heat-shrink, conduit, sleeve), shaded in the fragment from the
// distance along the tube and the angle around it, so it stays sharp at any zoom.

import { invert4 } from "./model-pick.js";
import { fitTubesToVertexBudget, MAX_TUBE_VERTEX_BYTES, packTubes, tubeIndexCount } from "./tube-mesh.js";

/** In the pick target's first channel: the second is a tube's number, from 1. */
export const TUBE_PICK = 0xffffffff;

const IDENTITY = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];

const COMMON = /* wgsl */ `
struct Segment { start: u32, count: u32, vertexStart: u32, color: u32, radius: f32, ring: u32, half: f32, turn: f32 }; // half: a box's other half size, 0 for a tube
struct Vertex { position: vec4f, normal: vec4f, surface: vec4f }; // surface: along, cos, sin, radius (scene units)
`;

const COMPUTE = /* wgsl */ `${COMMON}
const TAU: f32 = 6.283185307179586;
@group(0) @binding(0) var<storage, read> samples: array<vec4f>;
@group(0) @binding(1) var<storage, read> segments: array<Segment>;
@group(0) @binding(2) var<storage, read_write> frames: array<vec4f>;
@group(0) @binding(3) var<storage, read_write> vertices: array<Vertex>;
@group(0) @binding(4) var<uniform> counts: vec4u; // segments, samples, vertices

fn safeNormalize(v: vec3f) -> vec3f {
  let length = sqrt(dot(v, v));
  return select(vec3f(0.0, 0.0, 1.0), v / length, length > 1e-12);
}
fn point(s: Segment, i: u32) -> vec3f { return samples[s.start + i].xyz; }
fn tangent(s: Segment, i: u32) -> vec3f {
  let a = point(s, select(i - 1u, 0u, i == 0u));
  let b = point(s, min(i + 1u, s.count - 1u));
  return safeNormalize(b - a);
}
fn perpendicularTo(t: vec3f) -> vec3f {
  let a = abs(t);
  var axis = vec3f(0.0, 0.0, 1.0);
  if (a.x <= a.y && a.x <= a.z) { axis = vec3f(1.0, 0.0, 0.0); } else if (a.y <= a.z) { axis = vec3f(0.0, 1.0, 0.0); }
  return safeNormalize(cross(t, axis));
}

@compute @workgroup_size(64) fn framesMain(@builtin(global_invocation_id) id: vec3u) {
  if (id.x >= counts.x) { return; }
  let s = segments[id.x];
  var r = perpendicularTo(tangent(s, 0u));
  var along = 0.0;
  frames[s.start] = vec4f(r, 0.0);
  for (var i = 0u; i + 1u < s.count; i++) {
    let v1 = point(s, i + 1u) - point(s, i);
    let c1 = dot(v1, v1);
    along += sqrt(c1);
    if (c1 >= 1e-24) {
      let rL = r - (2.0 / c1) * dot(v1, r) * v1;
      let tL = tangent(s, i) - (2.0 / c1) * dot(v1, tangent(s, i)) * v1;
      let v2 = tangent(s, i + 1u) - tL;
      let c2 = dot(v2, v2);
      r = safeNormalize(select(rL - (2.0 / c2) * dot(v2, rL) * v2, rL, c2 < 1e-24));
    }
    frames[s.start + i + 1u] = vec4f(r, along);
  }
}

fn segmentOf(vertex: u32) -> u32 {
  var low = 0u;
  var high = counts.x - 1u;
  loop {
    if (low >= high) { break; }
    let middle = (low + high + 1u) / 2u;
    if (segments[middle].vertexStart <= vertex) { low = middle; } else { high = middle - 1u; }
  }
  return low;
}

@compute @workgroup_size(64) fn ringsMain(@builtin(global_invocation_id) id: vec3u) {
  if (id.x >= counts.z) { return; }
  let index = segmentOf(id.x);
  let s = segments[index];
  let local = id.x - s.vertexStart;
  let ringVertices = s.count * s.ring;
  var position: vec3f;
  var normal: vec3f;
  var surface = vec4f(0.0, 0.0, 0.0, s.radius);
  if (local < ringVertices) {
    let i = local / s.ring;
    let angle = TAU * f32(local % s.ring) / f32(s.ring);
    let t = tangent(s, i);
    let frame = frames[s.start + i];
    let r = frame.xyz;
    normal = cos(angle) * r + sin(angle) * cross(t, r);
    position = point(s, i) + s.radius * normal;
    if (s.half > 0.0) {
      // A box: a quarter of the ring round each of its edges.
      let across = cos(s.turn) * r + sin(s.turn) * cross(t, r);
      let quarter = s.ring / 4u;
      let corner = (local % s.ring) / quarter;
      let round = 0.12 * min(s.radius, s.half);
      let a = TAU * (f32(corner) + f32((local % s.ring) % quarter) / f32(quarter - 1u)) / 4.0;
      let side = vec2f(select(-1.0, 1.0, corner == 0u || corner == 3u), select(-1.0, 1.0, corner < 2u));
      let off = side * (vec2f(s.radius, s.half) - round) + round * vec2f(cos(a), sin(a));
      normal = cos(a) * across + sin(a) * cross(t, across);
      position = point(s, i) + off.x * across + off.y * cross(t, across);
    }
    surface = vec4f(frame.w, cos(angle), sin(angle), s.radius);
  } else if (local == ringVertices) {
    normal = -tangent(s, 0u);
    position = point(s, 0u);
  } else {
    normal = tangent(s, s.count - 1u);
    position = point(s, s.count - 1u);
    surface.x = frames[s.start + s.count - 1u].w;
  }
  vertices[id.x] = Vertex(vec4f(position, bitcast<f32>(s.color)), vec4f(normal, 0.0), surface);
}
`;

const DRAW = /* wgsl */ `
struct Globals { viewProjection: mat4x4f, inverseViewProjection: mat4x4f, light: vec4f, time: vec4f };
@group(0) @binding(0) var<uniform> globals: Globals;
@group(0) @binding(1) var<storage, read> colors: array<vec4f>; // per tube: (rgb, alpha), (pattern, is a box, 0, 0)

const TAU: f32 = 6.283185307179586;
const PI: f32 = 3.141592653589793;

struct Out {
  @builtin(position) position: vec4f,
  @location(0) normal: vec3f,
  @location(1) @interpolate(flat) color: u32,
  @location(2) surface: vec4f,
  @location(3) world: vec3f,
  @location(4) toEye: vec3f,
};
@vertex fn vs(@location(0) position: vec4f, @location(1) normal: vec4f, @location(2) surface: vec4f) -> Out {
  var out: Out;
  let clip = globals.viewProjection * vec4f(position.xyz, 1.0);
  out.position = clip;
  out.normal = normal.xyz;
  out.color = bitcast<u32>(position.w);
  out.surface = surface;
  out.world = position.xyz;
  // The eye ray through this vertex (reversed depth: 1 is the near plane), for highlights in any projection.
  let ndc = clip.xy / clip.w;
  let near = globals.inverseViewProjection * vec4f(ndc, 1.0, 1.0);
  let far = globals.inverseViewProjection * vec4f(ndc, 0.0, 1.0);
  out.toEye = near.xyz / near.w - far.xyz / far.w;
  return out;
}

fn hash(p: vec2f) -> f32 {
  return fract(sin(dot(p, vec2f(127.1, 311.7))) * 43758.5453);
}
// Value noise, wrapping every \`period\` cells across x so it stays seamless round the tube.
fn noise(p: vec2f, period: f32) -> f32 {
  let i = floor(p);
  let f = fract(p);
  let u = f * f * (3.0 - 2.0 * f);
  let i1 = vec2f((i.x + 1.0) % period, i.y);
  let i0 = vec2f(i.x % period, i.y);
  return mix(mix(hash(i0), hash(i1), u.x), mix(hash(i0 + vec2f(0.0, 1.0)), hash(i1 + vec2f(0.0, 1.0)), u.x), u.y);
}

// A covering's look at one point: relief height (0..1), albedo scale, gloss (0..1), metal (0 or 1).
struct Look { height: f32, albedo: f32, gloss: f32, metal: f32 };

// How much of a pattern with \`cells\` cells per unit survives a pixel footprint of \`footprint\` units.
fn detail(footprint: f32, cells: f32) -> f32 {
  return 1.0 - smoothstep(0.35, 0.9, footprint * cells);
}

// Interlaced strands crossing as helices, each a flat ribbon of \`ends\` filaments, two over and two under
// (a diamond braid). \`u\` runs along the tube in radii, \`v\` round it in turns; \`fw\` is the pixel footprint
// in strand cells.
fn woven(u: f32, v: f32, carriers: f32, lay: f32, ends: f32, fill: f32, fw: f32) -> Look {
  let x1 = (v + u / lay) * carriers;
  let x2 = (v - u / lay) * carriers;
  let i = i32(floor(x1));
  let j = i32(floor(x2));
  let phase = ((i + j) % 4 + 4) % 4;
  let over = phase < 2; // the first lay's strand is on top
  let across = select(fract(x2), fract(x1), over);
  // Where along its two-cell run over the other lay the top strand is: it rises, crosses and dives.
  let run = select(f32(phase - 2), f32(phase), over);
  let lengthwise = (run + select(fract(x1), fract(x2), over)) / 2.0;
  let ribbon = clamp(1.0 - abs(across - 0.5) * 2.0 / fill, 0.0, 1.0); // 1 mid-strand, 0 at its edges
  let edge = smoothstep(0.0, 0.3, ribbon);
  let t = clamp((across - 0.5) / fill + 0.5, 0.0, 1.0); // across the strand, 0..1
  let filament = mix(1.0, 0.6 + 0.4 * sqrt(abs(sin(PI * t * ends))), detail(fw, ends));
  let arch = 0.35 + 0.65 * sin(PI * lengthwise);
  let height = edge * filament * arch;
  let keep = detail(fw, 1.0);
  return Look(mix(0.5, height, keep), mix(0.85, 0.3 + 0.7 * edge * mix(1.0, arch, 0.5) * filament, keep), 1.0, 0.0);
}

fn covering(kind: u32, u: f32, v: f32, fwU: f32, fwV: f32) -> Look {
  if (kind == 1u) { // braid shield: 16 carriers of 7 tinned wires each, two lays crossing
    var look = woven(u, v, 8.0, 9.0, 7.0, 0.92, max(fwU / 9.0, fwV) * 8.0);
    look.metal = 1.0;
    look.gloss = 0.85;
    return look;
  }
  if (kind == 5u) { // expandable sleeve: fine monofilaments with the core showing between them
    var look = woven(u, v, 18.0, 5.0, 1.0, 0.72, max(fwU / 5.0, fwV) * 18.0);
    look.gloss = 0.6;
    return look;
  }
  if (kind == 2u) { // tape: a helical wrap, each turn's raised edge lying over the last, with a fine grain
    let w = fract(u / 2.4 + v);
    let keep = detail(max(fwU / 2.4, fwV), 1.0);
    let lap = 0.35 * w + 0.65 * smoothstep(0.0, 0.035, w);
    let grain = noise(vec2f(v * 96.0, u * 16.0), 96.0) * detail(max(fwU * 16.0, fwV * 96.0), 1.0);
    let shade = 0.78 + 0.22 * smoothstep(0.0, 0.12, w);
    return Look(mix(0.5, lap + 0.12 * grain, keep), mix(0.9, shade * (0.94 + 0.12 * grain), keep), 0.45, 0.0);
  }
  if (kind == 3u) { // heat-shrink: satin, with the faint wrinkles of shrinking along it
    let wrinkle = noise(vec2f(v * 10.0, u * 0.9), 10.0) * detail(max(fwU * 0.9, fwV * 10.0), 1.0);
    let peel = noise(vec2f(v * 120.0, u * 20.0), 120.0) * detail(max(fwU * 20.0, fwV * 120.0), 1.0);
    return Look(0.6 * wrinkle + 0.1 * peel, 1.0, 0.7, 0.0);
  }
  if (kind == 4u) { // corrugated split loom: rounded ribs, and the slit along one side
    let keep = detail(fwU / 0.75, 1.0);
    let rib = pow(abs(sin(PI * u / 0.75)), 0.6);
    let slit = smoothstep(0.006, 0.014, abs(v - 0.25));
    return Look(mix(0.5, rib, keep) * slit, mix(1.0, 0.7 + 0.3 * rib, keep) * mix(0.25, 1.0, slit), 0.35, 0.0);
  }
  return Look(0.0, 1.0, 0.3, 0.0);
}

// Tilt \`n\` by the screen-space slope of \`height\` over the surface (bump mapping without tangents).
fn bumped(n: vec3f, p: vec3f, dhx: f32, dhy: f32) -> vec3f {
  let dpx = dpdx(p);
  let dpy = dpdy(p);
  let r1 = cross(dpy, n);
  let r2 = cross(n, dpx);
  let det = dot(dpx, r1);
  let gradient = sign(det) * (dhx * r1 + dhy * r2);
  let tilted = abs(det) * n - gradient;
  return select(n, normalize(tilted), dot(tilted, tilted) > 1e-30);
}

@fragment fn fs(input: Out) -> @location(0) vec4f {
  let entry = colors[2u * input.color];
  let kind = u32(colors[2u * input.color + 1u].x);
  let r = max(input.surface.w, 1e-9);
  let u = input.surface.x / r; // along, in radii
  let v = atan2(input.surface.z, input.surface.y) / TAU; // round, in turns
  // Footprints from the continuous coordinates, so the seam where \`v\` wraps leaves no line.
  let fwU = fwidth(u);
  let fwV = length(fwidth(input.surface.yz)) / TAU;
  let capped = input.surface.y == 0.0 && input.surface.z == 0.0;
  var look = covering(select(kind, 0u, capped), u, v, fwU, fwV);
  let relief = select(0.0, select(0.06, 0.1, kind == 4u), kind != 0u && kind != 3u) + select(0.0, 0.015, kind == 3u);
  let height = look.height * relief * r;
  // Out here because a derivative may not depend on a condition.
  let facet = cross(dpdx(input.world), dpdy(input.world));
  var n0 = normalize(input.normal);
  if (colors[2u * input.color + 1u].y > 0.5) { // flat faces, each lit as it lies
    n0 = normalize(facet);
    n0 = select(-n0, n0, dot(n0, input.toEye) > 0.0);
  }
  let n = bumped(n0, input.world, dpdx(height), dpdy(height));
  let l = normalize(globals.light.xyz);
  let e = normalize(input.toEye);
  let h = normalize(l + e);
  let base = entry.rgb * look.albedo;
  let hemi = mix(0.35, 0.7, n.z * 0.5 + 0.5);
  let diffuse = max(dot(n, l), 0.0);
  let shininess = mix(8.0, 90.0, look.gloss);
  let specular = pow(max(dot(n, h), 0.0), shininess) * mix(0.04, 0.6, look.gloss);
  // Metal: little diffuse, highlights and a sky reflection in its own colour.
  let sky = mix(0.45, 1.0, reflect(-e, n).z * 0.5 + 0.5);
  let plain = base * (hemi + 0.6 * diffuse) + vec3f(specular);
  let metal = base * (0.45 * hemi + 0.35 * diffuse + 0.6 * sky) + mix(base, vec3f(1.0), 0.3) * specular * 2.5;
  return vec4f(select(plain, metal, look.metal > 0.5), entry.a);
}
`;

// What a click reads: a mark no board writes, and which tube.
const PICK = /* wgsl */ `
struct Globals { viewProjection: mat4x4f, inverseViewProjection: mat4x4f, light: vec4f, time: vec4f };
@group(0) @binding(0) var<uniform> globals: Globals;
struct Out { @builtin(position) position: vec4f, @location(0) @interpolate(flat) tube: u32 };
@vertex fn vs(@location(0) position: vec4f) -> Out {
  return Out(globals.viewProjection * vec4f(position.xyz, 1.0), bitcast<u32>(position.w));
}
@fragment fn fs(input: Out) -> @location(0) vec2u { return vec2u(${TUBE_PICK}u, input.tube + 1u); }
`;

const GLOBAL_BYTES = 160;
const VERTEX_BYTES = 48;

/** The shader's pattern number for each covering kind; any other tube is plain. */
export const TUBE_PATTERNS = Object.freeze({ braid: 1, tape: 2, "heat-shrink": 3, conduit: 4, sleeve: 5 });

export class TubeRenderer {
  /** `host` is the scene's host `Renderer`: device, colour format and depth state. */
  constructor(host) {
    this.host = host;
    this.device = host.device;
    this.counts = { segments: 0, samples: 0, vertices: 0, indices: 0 };
    this.dirty = false;
    this.kept = [];
    const device = this.device;
    const computeModule = device.createShaderModule({ label: "harness-tubes-compute", code: COMPUTE });
    this.computeLayout = device.createBindGroupLayout({
      label: "harness-tubes-compute",
      entries: [
        { binding: 0, visibility: GPUShaderStage.COMPUTE, buffer: { type: "read-only-storage" } },
        { binding: 1, visibility: GPUShaderStage.COMPUTE, buffer: { type: "read-only-storage" } },
        { binding: 2, visibility: GPUShaderStage.COMPUTE, buffer: { type: "storage" } },
        { binding: 3, visibility: GPUShaderStage.COMPUTE, buffer: { type: "storage" } },
        { binding: 4, visibility: GPUShaderStage.COMPUTE, buffer: { type: "uniform" } },
      ],
    });
    const computePipelineLayout = device.createPipelineLayout({ bindGroupLayouts: [this.computeLayout] });
    this.framesPipeline = device.createComputePipeline({ layout: computePipelineLayout, compute: { module: computeModule, entryPoint: "framesMain" } });
    this.ringsPipeline = device.createComputePipeline({ layout: computePipelineLayout, compute: { module: computeModule, entryPoint: "ringsMain" } });
    const drawModule = device.createShaderModule({ label: "harness-tubes-draw", code: DRAW });
    this.drawLayout = device.createBindGroupLayout({
      label: "harness-tubes-draw",
      entries: [
        { binding: 0, visibility: GPUShaderStage.VERTEX | GPUShaderStage.FRAGMENT, buffer: { type: "uniform" } },
        { binding: 1, visibility: GPUShaderStage.FRAGMENT, buffer: { type: "read-only-storage" } },
      ],
    });
    this.drawModule = drawModule;
    this.drawPipelineLayout = device.createPipelineLayout({ bindGroupLayouts: [this.drawLayout] });
    this.drawPipelines = new Map();
    this.drawPipeline = this.pipelineFor(host.sampleCount, true);
    this.tubeSpans = [];
    this.opaqueRuns = [];
    this.translucentRuns = [];
    this.globals = device.createBuffer({ label: "harness-tubes-globals", size: GLOBAL_BYTES, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });
    this.countBuffer = device.createBuffer({ label: "harness-tubes-counts", size: 16, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });
    this.buffers = {};
    this.capacity = { samples: 0, segments: 0, vertices: 0, indices: 0 };
    this.globalScratch = new Float32Array(GLOBAL_BYTES / 4);
  }

  /** Render pipeline for `(sampleCount, depthWrite)` (cached so 1× interactive LOD & translucency share one module). */
  pipelineFor(sampleCount, depthWrite) {
    const key = `${sampleCount}:${depthWrite ? 1 : 0}`;
    let pipeline = this.drawPipelines.get(key);
    if (!pipeline) {
      pipeline = this.device.createRenderPipeline({
        label: `harness-tubes-${sampleCount}x-${depthWrite ? "opaque" : "blend"}`,
        layout: this.drawPipelineLayout,
        vertex: {
          module: this.drawModule,
          entryPoint: "vs",
          buffers: [{
            arrayStride: VERTEX_BYTES,
            attributes: [
              { shaderLocation: 0, offset: 0, format: "float32x4" },
              { shaderLocation: 1, offset: 16, format: "float32x4" },
              { shaderLocation: 2, offset: 32, format: "float32x4" },
            ],
          }],
        },
        fragment: {
          module: this.drawModule,
          entryPoint: "fs",
          targets: [{
            format: this.host.format,
            blend: {
              color: { srcFactor: "src-alpha", dstFactor: "one-minus-src-alpha", operation: "add" },
              alpha: { srcFactor: "one", dstFactor: "one-minus-src-alpha", operation: "add" },
            },
          }],
        },
        primitive: { topology: "triangle-list", cullMode: "none" },
        depthStencil: this.host.depthStencilState(null, depthWrite),
        multisample: { count: sampleCount },
      });
      this.drawPipelines.set(key, pipeline);
    }
    return pipeline;
  }

  /** Pre-compile 1× interactive pipelines during idle frames so first drag never hitches. */
  prewarmInteractive() {
    if (this.host.sampleCount <= 1 || this.drawPipelines.has("1:1")) return;
    this.pipelineFor(1, true);
    this.pipelineFor(1, false);
  }

  /** A buffer of at least `bytes`, grown by half again when it must grow (clamped to `maxBytes`). */
  ensure(name, bytes, usage, maxBytes = Infinity) {
    const current = this.buffers[name];
    if (current && current.size >= bytes) return false;
    current?.destroy();
    const grown = Math.max(256, Math.ceil((bytes * 1.5) / 4) * 4);
    const size = Number.isFinite(maxBytes) && bytes <= maxBytes ? Math.min(maxBytes, grown) : grown;
    this.buffers[name] = this.device.createBuffer({ label: `harness-tubes-${name}`, size, usage });
    return true;
  }

  /**
   * The tubes to draw (`{samplesMm, radiusMm}` each) and their colours
   * (`colorOf(tube) → [r, g, b, a]`).
   */
  setTubes(tubes, colorOf) {
    const storageLimit = this.device.limits?.maxStorageBufferBindingSize || 128 * 1024 * 1024;
    const maxVertexBytes = Math.min(MAX_TUBE_VERTEX_BYTES, storageLimit);
    const bounded = fitTubesToVertexBudget(tubes, maxVertexBytes, VERTEX_BYTES);
    const packed = packTubes(bounded, this.shape);
    this.shape = packed.shape;
    this.kept = packed.kept.map((index) => bounded[index]);
    this.counts = { segments: packed.kept.length, samples: packed.sampleCount, vertices: packed.vertexCount, indices: packed.indexCount };
    this.tubeSpans = [];
    this.opaqueRuns = [];
    this.translucentRuns = [];
    if (!this.counts.segments) {
      this.dirty = false;
      return;
    }
    let firstIndex = 0;
    for (const tube of this.kept) {
      const count = Math.floor(tube.samplesMm.length / 3);
      const indexCount = tubeIndexCount(count, tube.ring);
      this.tubeSpans.push({ firstIndex, indexCount });
      firstIndex += indexCount;
    }
    const usage = GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST;
    let rebind = false;
    rebind = this.ensure("samples", packed.samples.byteLength, usage, storageLimit) || rebind;
    rebind = this.ensure("segments", packed.segments.byteLength, usage, storageLimit) || rebind;
    rebind = this.ensure("frames", packed.samples.byteLength, GPUBufferUsage.STORAGE, storageLimit) || rebind;
    rebind = this.ensure("vertices", this.counts.vertices * VERTEX_BYTES, GPUBufferUsage.STORAGE | GPUBufferUsage.VERTEX, maxVertexBytes) || rebind;
    if (packed.indices) this.ensure("indices", packed.indices.byteLength, GPUBufferUsage.INDEX | GPUBufferUsage.COPY_DST);
    const queue = this.device.queue;
    queue.writeBuffer(this.buffers.samples, 0, packed.samples);
    queue.writeBuffer(this.buffers.segments, 0, packed.segments);
    if (packed.indices) queue.writeBuffer(this.buffers.indices, 0, packed.indices);
    queue.writeBuffer(this.countBuffer, 0, new Uint32Array([this.counts.segments, this.counts.samples, this.counts.vertices, 0]));
    if (rebind || !this.computeGroup) {
      this.computeGroup = this.device.createBindGroup({
        layout: this.computeLayout,
        entries: ["samples", "segments", "frames", "vertices"].map((name, binding) => ({ binding, resource: { buffer: this.buffers[name] } }))
          .concat([{ binding: 4, resource: { buffer: this.countBuffer } }]),
      });
    }
    this.setColors(colorOf);
    this.dirty = true;
  }

  /** Recolour the tubes set last (selection or drag preview): only the small colour buffer changes. */
  setColors(colorOf) {
    if (!this.counts.segments) return;
    const data = new Float32Array(this.counts.segments * 8);
    const opaque = [];
    const translucent = [];
    const pushRun = (runs, span) => {
      const last = runs[runs.length - 1];
      if (last && last.firstIndex + last.indexCount === span.firstIndex) last.indexCount += span.indexCount;
      else runs.push({ firstIndex: span.firstIndex, indexCount: span.indexCount });
    };
    this.kept.forEach((tube, index) => {
      const rgba = colorOf(tube);
      data.set(rgba, index * 8);
      data[index * 8 + 4] = TUBE_PATTERNS[tube.pattern] ?? 0;
      data[index * 8 + 5] = tube.box ? 1 : 0;
      const span = this.tubeSpans[index];
      if (span) pushRun((rgba[3] ?? 1) < 0.999 ? translucent : opaque, span);
    });
    this.opaqueRuns = opaque;
    this.translucentRuns = translucent;
    if (this.ensure("colors", data.byteLength, GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST) || !this.drawGroup || this.drawGroupColors !== this.buffers.colors) {
      this.drawGroup = this.device.createBindGroup({
        layout: this.drawLayout,
        entries: [{ binding: 0, resource: { buffer: this.globals } }, { binding: 1, resource: { buffer: this.buffers.colors } }],
      });
      this.drawGroupColors = this.buffers.colors;
    }
    this.device.queue.writeBuffer(this.buffers.colors, 0, data);
  }

  /** Rebuild the mesh in `encoder` when the tubes changed since the last frame. */
  encodeCompute(encoder) {
    if (!this.dirty || !this.counts.segments) return;
    const pass = encoder.beginComputePass({ label: "harness-tubes" });
    pass.setBindGroup(0, this.computeGroup);
    pass.setPipeline(this.framesPipeline);
    pass.dispatchWorkgroups(Math.ceil(this.counts.segments / 64));
    pass.setPipeline(this.ringsPipeline);
    pass.dispatchWorkgroups(Math.ceil(this.counts.vertices / 64));
    pass.end();
    this.dirty = false;
  }

  writeGlobals(viewProjection, time) {
    const g = this.globalScratch;
    g.fill(0);
    g.set(viewProjection, 0);
    g.set(invert4(Array.from(viewProjection, Number)) ?? IDENTITY, 16);
    g.set([0.35, -0.45, 0.82, 0], 32);
    g[36] = time;
    this.device.queue.writeBuffer(this.globals, 0, g);
  }

  /** Draw every tube's number into an open pick pass of `format`, hidden by what is already there. */
  drawPick(pass, viewProjection, format) {
    if (!this.counts.segments || this.dirty) return;
    this.writeGlobals(viewProjection, 0);
    if (!this.pickPipeline) {
      const module = this.device.createShaderModule({ label: "harness-tubes-pick", code: PICK });
      this.pickPipeline = this.device.createRenderPipeline({
        label: "harness-tubes-pick",
        layout: this.drawPipelineLayout,
        vertex: { module, entryPoint: "vs", buffers: [{ arrayStride: VERTEX_BYTES, attributes: [{ shaderLocation: 0, offset: 0, format: "float32x4" }] }] },
        fragment: { module, entryPoint: "fs", targets: [{ format }] },
        primitive: { topology: "triangle-list", cullMode: "none" },
        depthStencil: this.host.depthStencilState(),
      });
    }
    pass.setPipeline(this.pickPipeline);
    pass.setBindGroup(0, this.drawGroup);
    pass.setVertexBuffer(0, this.buffers.vertices);
    pass.setIndexBuffer(this.buffers.indices, "uint32");
    // One seen through does not take the click from what is behind it.
    for (const run of this.opaqueRuns) pass.drawIndexed(run.indexCount, 1, run.firstIndex);
  }

  /** Draw into the scene's open pass; returns the triangles drawn. */
  draw(pass, viewProjection, time = 0) {
    if (!this.counts.segments) return 0;
    this.writeGlobals(viewProjection, time);
    const samples = this.host.activeSampleCount || this.host.sampleCount;
    pass.setBindGroup(0, this.drawGroup);
    pass.setVertexBuffer(0, this.buffers.vertices);
    pass.setIndexBuffer(this.buffers.indices, "uint32");
    if (this.opaqueRuns.length) {
      pass.setPipeline(this.pipelineFor(samples, true));
      for (const run of this.opaqueRuns) pass.drawIndexed(run.indexCount, 1, run.firstIndex);
    }
    if (this.translucentRuns.length) {
      pass.setPipeline(this.pipelineFor(samples, false));
      for (const run of this.translucentRuns) pass.drawIndexed(run.indexCount, 1, run.firstIndex);
    }
    return this.counts.indices / 3;
  }

  gpuMemoryBytes() {
    return Object.values(this.buffers).reduce((sum, buffer) => sum + buffer.size, 0);
  }

  dispose() {
    for (const buffer of Object.values(this.buffers)) buffer.destroy();
    this.globals.destroy();
    this.countBuffer.destroy();
    this.buffers = {};
  }
}
