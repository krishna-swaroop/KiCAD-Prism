// Highlight pass: an outline, a soft halo and a one-time ping around what is
// highlighted (the lit nets' copper, or the selected component), drawn over
// the finished frame.
//
// An id pass draws only the highlighted geometry through the existing pick
// pipelines (rg32uint) into a target of its own; one full-screen pass then
// reads that mask and blends the outline, halo and ping onto the canvas.
// Nothing here exists while nothing is highlighted: the default view draws
// exactly as before.

import { LIT_NET_RGB } from "./analytic-shaders.js";

const UNIFORM_BYTES = 32;
// How long the ping runs (seconds); the frame loop animates only this long.
export const PING_SECONDS = 0.9;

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

const TAG: u32 = 0x80000000u;
const BLUE = vec3f(${LIT_NET_RGB.join(", ")});
const PING: f32 = ${PING_SECONDS.toFixed(3)};

@vertex fn vs(@builtin(vertex_index) vertex: u32) -> @builtin(position) vec4f {
  let uv = vec2f(f32((vertex << 1u) & 2u), f32(vertex & 2u));
  return vec4f(uv * 2.0 - 1.0, 0.0, 1.0);
}

// Highlighted: lit copper (analytic ids), or the selected component.
fn marked(p: vec2i) -> bool {
  let q = clamp(p, vec2i(0), vec2i(highlight.size.xy) - vec2i(1));
  let id = textureLoad(idTex, q, 0).xy;
  if (id.x == 0u) { return false; }
  if ((id.x & TAG) != 0u) { return id.y != 0u; }
  return highlight.feature != 0u && id.y == highlight.feature;
}

// How much of a ring of radius r around p is highlighted (0..1).
fn ring(p: vec2i, r: f32, taps: u32, spin: f32) -> f32 {
  var hits = 0.0;
  for (var i = 0u; i < taps; i += 1u) {
    let a = spin + f32(i) * 6.2831853 / f32(taps);
    if (marked(p + vec2i(round(vec2f(cos(a), sin(a)) * r)))) { hits += 1.0; }
  }
  return hits / f32(taps);
}

@fragment fn fs(@builtin(position) position: vec4f) -> @location(0) vec4f {
  let p = vec2i(floor(position.xy));
  let s = highlight.scale;
  let inside = marked(p);
  let t = clamp(highlight.ping / PING, 0.0, 1.0);
  let pinging = highlight.ping < PING;
  var colour = vec3f(0.0);
  var alpha = 0.0;
  if (inside) {
    // The ping's flash on the geometry itself.
    if (pinging) { return vec4f(vec3f(0.85, 0.93, 1.0), 0.55 * (1.0 - t) * (1.0 - t)); }
    return vec4f(0.0);
  }
  // A crisp outline: a highlighted pixel within 1.5 px.
  let edge = max(max(ring(p, 1.0 * s, 8u, 0.0), ring(p, 2.0 * s, 8u, 0.39)), ring(p, 3.0 * s, 12u, 0.2) * 0.6);
  if (edge > 0.0) {
    colour = mix(BLUE, vec3f(0.9, 0.95, 1.0), 0.55);
    alpha = min(1.0, 0.35 + edge * 1.6);
  }
  // A soft halo a few pixels out.
  let halo = ring(p, 5.0 * s, 12u, 0.2) * 0.6 + ring(p, 9.0 * s, 12u, 0.45) * 0.4;
  if (halo > 0.0 && alpha < 0.5) {
    colour = select(BLUE, colour, alpha > 0.0);
    alpha = max(alpha, min(1.0, halo * 1.4) * 0.5);
  }
  // The ping: a ring that leaves the geometry and fades.
  if (pinging) {
    let r = (6.0 + 54.0 * (1.0 - (1.0 - t) * (1.0 - t))) * s;
    let front = max(ring(p, r, 16u, 0.1), ring(p, r - 3.0 * s, 16u, 0.3));
    let fade = (1.0 - t);
    if (front > 0.0) {
      colour = mix(colour, mix(BLUE, vec3f(1.0), 0.35), fade);
      alpha = max(alpha, min(1.0, front * 3.0) * 0.8 * fade);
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
      ],
    });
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
    const bindGroup = this.device.createBindGroup({
      layout: this.layout,
      entries: [
        { binding: 0, resource: { buffer: this.uniform } },
        { binding: 1, resource: ids.createView() },
      ],
    });
    this.width = width;
    this.height = height;
    this.targets = { ids, depth, bindGroup, idsView: ids.createView(), depthView: depth.createView() };
    return this.targets;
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
  }
}
