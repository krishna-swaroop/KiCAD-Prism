// Highlight pass: an outline, a soft halo and a one-time ping around what is
// highlighted (the lit nets' copper, or the selected component), drawn over
// the finished frame.
//
// An id pass draws only the highlighted geometry through the existing pick
// pipelines (rg32uint) into a target of its own; one full-screen pass then
// reads that mask and blends the outline, halo and ping onto the canvas.
// Nothing here exists while nothing is highlighted: the default view draws
// exactly as before.

import { LIT_NET_WGSL } from "./analytic-shaders.js";

const UNIFORM_BYTES = 32;
// How long the ping runs (seconds); the frame loop animates only this long.
export const PING_SECONDS = 0.6;

const SHADER = /* wgsl */ `
struct Highlight {
  size: vec4f,      // width, height, 1/width, 1/height
  ping: f32,        // seconds since the highlight began (>= PING: none)
  scale: f32,       // device pixels per CSS pixel
  feature: u32,     // the selected component's feature id, or 0
  pad: u32,
};
@group(0) @binding(0) var<uniform> highlight: Highlight;
@group(0) @binding(1) var idTex: texture_2d<u32>;
// The analytic board's operation → net table, and the net mask (an emphasised
// net's word holds its packed colour; net-emphasis.js packNetEmphasis).
@group(0) @binding(2) var<storage, read> nets: array<u32>;
@group(0) @binding(3) var<storage, read> netMask: array<u32>;

const TAG: u32 = 0x80000000u;
const PING: f32 = ${PING_SECONDS.toFixed(3)};
${LIT_NET_WGSL}

@vertex fn vs(@builtin(vertex_index) vertex: u32) -> @builtin(position) vec4f {
  let uv = vec2f(f32((vertex << 1u) & 2u), f32(vertex & 2u));
  return vec4f(uv * 2.0 - 1.0, 0.0, 1.0);
}

// What is highlighted at p, and its colour: w = 1 for lit copper (in its
// net's colour) or the selected component (Prism blue), 0 for nothing.
fn markAt(p: vec2i) -> vec4f {
  let q = clamp(p, vec2i(0), vec2i(highlight.size.xy) - vec2i(1));
  let id = textureLoad(idTex, q, 0).xy;
  if (id.x == 0u) { return vec4f(0.0); }
  if ((id.x & TAG) != 0u) {
    if (id.y == 0u) { return vec4f(0.0); }
    let op = id.y - 1u;
    return vec4f(litColor(select(0u, nets[op], op < arrayLength(&nets))), 1.0);
  }
  if (highlight.feature != 0u && id.y == highlight.feature) { return vec4f(LIT_NET, 1.0); }
  return vec4f(0.0);
}

// A ring of radius r around p: the highlighted share (w) and those taps' mean colour (rgb).
fn ring(p: vec2i, r: f32, taps: u32, spin: f32) -> vec4f {
  var colour = vec3f(0.0);
  var hits = 0.0;
  for (var i = 0u; i < taps; i += 1u) {
    let a = spin + f32(i) * 6.2831853 / f32(taps);
    let m = markAt(p + vec2i(round(vec2f(cos(a), sin(a)) * r)));
    colour += m.rgb;
    hits += m.w;
  }
  return vec4f(colour / max(hits, 1.0), hits / f32(taps));
}

@fragment fn fs(@builtin(position) position: vec4f) -> @location(0) vec4f {
  let p = vec2i(floor(position.xy));
  let s = highlight.scale;
  if (markAt(p).w > 0.0) { return vec4f(0.0); }
  var colour = vec3f(0.0);
  var alpha = 0.0;
  // A crisp outline within 2 px, lighter than the copper it rims.
  let near = ring(p, 1.0 * s, 8u, 0.0);
  let next = ring(p, 2.0 * s, 8u, 0.39);
  let edge = max(near.w, next.w);
  if (edge > 0.0) {
    colour = mix(select(next.rgb, near.rgb, near.w > 0.0), vec3f(1.0), 0.45);
    alpha = min(1.0, 0.3 + edge * 1.5);
  }
  // A soft halo out to 3 px.
  let h1 = ring(p, 2.5 * s, 12u, 0.2);
  let h2 = ring(p, 3.0 * s, 12u, 0.45);
  let halo = h1.w * 0.65 + h2.w * 0.35;
  if (halo > 0.0 && alpha < 0.3) {
    colour = select(select(h2.rgb, h1.rgb, h1.w > 0.0), colour, alpha > 0.0);
    alpha = max(alpha, min(1.0, halo * 1.3) * 0.3);
  }
  // The ping: one faint ring easing out a short way, then gone.
  if (highlight.ping < PING) {
    let t = clamp(highlight.ping / PING, 0.0, 1.0);
    let r = (3.0 + 18.0 * (1.0 - (1.0 - t) * (1.0 - t))) * s;
    let front = ring(p, r, 16u, 0.1);
    let fade = (1.0 - t) * (1.0 - t);
    if (front.w > 0.0) {
      colour = mix(colour, front.rgb, fade);
      alpha = max(alpha, min(1.0, front.w * 2.5) * 0.3 * fade);
    }
  }
  return vec4f(colour, alpha);
}
`;

export class HighlightPass {
  constructor(renderer) {
    this.renderer = renderer;
    this.device = renderer.device;
    this.width = 0;
    this.height = 0;
    this.targets = null;
    this.uniform = this.device.createBuffer({ label: "highlight", size: UNIFORM_BYTES, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });
    const module = this.device.createShaderModule({ label: "highlight", code: SHADER });
    this.layout = this.device.createBindGroupLayout({
      entries: [
        { binding: 0, visibility: GPUShaderStage.FRAGMENT, buffer: { type: "uniform" } },
        { binding: 1, visibility: GPUShaderStage.FRAGMENT, texture: { sampleType: "uint" } },
        { binding: 2, visibility: GPUShaderStage.FRAGMENT, buffer: { type: "read-only-storage" } },
        { binding: 3, visibility: GPUShaderStage.FRAGMENT, buffer: { type: "read-only-storage" } },
      ],
    });
    // Stands in for the net table when the board has no analytic pack.
    this.noNets = this.device.createBuffer({ label: "highlight-no-nets", size: 16, usage: GPUBufferUsage.STORAGE });
    this.pipeline = this.device.createRenderPipeline({
      label: "highlight",
      layout: this.device.createPipelineLayout({ bindGroupLayouts: [this.layout] }),
      vertex: { module, entryPoint: "vs" },
      fragment: {
        module,
        entryPoint: "fs",
        targets: [{
          format: renderer.format,
          blend: {
            color: { srcFactor: "src-alpha", dstFactor: "one-minus-src-alpha", operation: "add" },
            alpha: { srcFactor: "zero", dstFactor: "one", operation: "add" },
          },
        }],
      },
      primitive: { topology: "triangle-list" },
    });
  }

  ensure(width, height) {
    if (this.targets && this.width === width && this.height === height) return this.targets;
    this.destroyTargets();
    const ids = this.device.createTexture({ label: "highlight-ids", size: [width, height], format: "rg32uint", usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING });
    const depth = this.device.createTexture({ label: "highlight-depth", size: [width, height], format: this.renderer.depthFormat, usage: GPUTextureUsage.RENDER_ATTACHMENT });
    this.width = width;
    this.height = height;
    this.targets = { ids, depth, bindGroups: new Map(), idsView: ids.createView(), depthView: depth.createView() };
    return this.targets;
  }

  /** The bind group over the current net table and mask (either is replaced as it grows). */
  bindGroup(nets, netMask) {
    const targets = this.targets;
    const source = nets || this.noNets;
    // Each board of a system scene has tables of its own.
    let held = targets.bindGroups.get(source);
    if (held?.netMask !== netMask) {
      const group = this.device.createBindGroup({
        layout: this.layout,
        entries: [
          { binding: 0, resource: { buffer: this.uniform } },
          { binding: 1, resource: targets.idsView },
          { binding: 2, resource: { buffer: source } },
          { binding: 3, resource: { buffer: netMask } },
        ],
      });
      held = { netMask, group };
      targets.bindGroups.set(source, held);
    }
    return held.group;
  }

  write({ width, height, ping, scale, feature }) {
    const buffer = new ArrayBuffer(UNIFORM_BYTES);
    const floats = new Float32Array(buffer);
    const words = new Uint32Array(buffer);
    floats.set([width, height, 1 / width, 1 / height, ping, scale], 0);
    words[6] = feature >>> 0;
    this.device.queue.writeBuffer(this.uniform, 0, buffer);
  }

  /** Bytes of the targets: ids (rg32uint) and their depth. */
  gpuMemoryBytes() {
    if (!this.targets) return 0;
    return this.width * this.height * (8 + (this.renderer.stencil ? 8 : 4));
  }

  destroyTargets() {
    if (!this.targets) return;
    this.targets.ids.destroy();
    this.targets.depth.destroy();
    this.targets = null;
  }

  dispose() {
    this.destroyTargets();
    this.uniform.destroy();
    this.noNets.destroy();
  }
}
