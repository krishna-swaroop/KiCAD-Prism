// Mipmapped board-face texture impostor (top & bottom).
//
// Bakes an analytic board's assembled top and bottom faces (substrate, outer
// copper, barrels, conformal solder mask, silkscreen, paste) once into a
// mipmapped GPU texture matching the renderer's swapchain format. During heavy
// camera motion or distant LOD_BODY views, drawing two textured quads replaces
// blank solid slabs or expensive per-frame stencil passes, keeping silkscreen
// and copper visible without shimmer or abrupt pop-in.

import { lookAt, mat4Multiply, orthographic } from "./math.js";

export const IMPOSTOR_MAX_SIZE = 1024;
export const IMPOSTOR_MIN_SIZE = 128;
const BOUND_PAD_M = 1e-4;
const QUAD_LIFT_M = 2e-5;

/** Aspect-matched texture dimensions and mip count for a board's XY bounds. */
export function impostorDimensions(bounds, maxSize = IMPOSTOR_MAX_SIZE, minSize = IMPOSTOR_MIN_SIZE) {
  const dx = Math.max(1e-6, (bounds[3] - bounds[0]) + BOUND_PAD_M * 2);
  const dy = Math.max(1e-6, (bounds[4] - bounds[1]) + BOUND_PAD_M * 2);
  let width;
  let height;
  if (dx >= dy) {
    width = maxSize;
    height = Math.round(maxSize * (dy / dx));
  } else {
    height = maxSize;
    width = Math.round(maxSize * (dx / dy));
  }
  width = Math.max(minSize, Math.min(maxSize, width + (width & 1)));
  height = Math.max(minSize, Math.min(maxSize, height + (height & 1)));
  const mipLevelCount = Math.floor(Math.log2(Math.max(width, height))) + 1;
  return { width, height, mipLevelCount };
}

/**
 * Reverse-Z orthographic view-projection covering the board's padded XY box
 * from above (`top`) or below (`bottom`), matching `AnalyticRenderer`'s eye and
 * depth conventions.
 */
export function impostorOrthoMatrix(bounds, side) {
  const x0 = bounds[0] - BOUND_PAD_M;
  const y0 = bounds[1] - BOUND_PAD_M;
  const x1 = bounds[3] + BOUND_PAD_M;
  const y1 = bounds[4] + BOUND_PAD_M;
  const z0 = bounds[2];
  const z1 = bounds[5];
  const cx = (x0 + x1) * 0.5;
  const cy = (y0 + y1) * 0.5;
  const cz = (z0 + z1) * 0.5;
  const width = Math.max(1e-6, x1 - x0);
  const height = Math.max(1e-6, y1 - y0);
  const thick = Math.max(1e-4, z1 - z0);
  const zPad = Math.max(0.002, thick * 2);
  const eyeZ = side === "bottom" ? z0 - zPad : z1 + zPad;
  const view = lookAt([cx, cy, eyeZ], [cx, cy, cz], [0, 1, 0]);
  const proj = orthographic(width, height, 0, thick + zPad * 2);
  return mat4Multiply(proj, view);
}

const WORLD_LIGHT = [0.35, -0.5, 0.8];

/** Model-frame light direction matching `Renderer.writeGlobals` for a board occurrence. */
export function boardLightDirection(renderer) {
  const model = renderer?.occurrenceMatrices?.length === 1 ? renderer.occurrenceMatrices[0] : null;
  if (!model) return [...WORLD_LIGHT, 0];
  const [lx, ly, lz] = WORLD_LIGHT;
  const local = [0, 1, 2].map((a) => model[a * 4] * lx + model[a * 4 + 1] * ly + model[a * 4 + 2] * lz);
  const len = Math.hypot(...local) || 1;
  return [local[0] / len, local[1] / len, local[2] / len, 0];
}

/** Quantized light key so rotating a board in 3D triggers a fresh impostor bake. */
export function boardLightKey(renderer) {
  const [x, y, z] = boardLightDirection(renderer);
  return `${x.toFixed(3)},${y.toFixed(3)},${z.toFixed(3)}`;
}

/** Cache key capturing every visual setting that changes the baked faces. */
export function impostorBakeKey({ copperRealism, visibleLayers, hiddenBoardLayers, showPaste = true, lightKey = "", sliceCount = 0 }) {
  const layers = visibleLayers ? [...visibleLayers].sort((a, b) => a - b).join(",") : "*";
  const hidden = hiddenBoardLayers?.size ? [...hiddenBoardLayers].sort().join(",") : "";
  return `${Number(Boolean(copperRealism))}|${Number(Boolean(showPaste))}|${layers}|${hidden}|${lightKey}|${sliceCount}`;
}

/** Pack 12 vertices (2 quads: top CCW from +Z, bottom CCW from -Z) as (x, y, z, u, v, face). */
export function buildImpostorQuadVertices(bounds) {
  const x0 = bounds[0] - BOUND_PAD_M;
  const y0 = bounds[1] - BOUND_PAD_M;
  const x1 = bounds[3] + BOUND_PAD_M;
  const y1 = bounds[4] + BOUND_PAD_M;
  const zTop = bounds[5] + QUAD_LIFT_M;
  const zBot = bounds[2] - QUAD_LIFT_M;
  // Top ortho has +X right, +Y up: (x0,y1)->uv(0,0), (x1,y0)->uv(1,1).
  // Bottom ortho has -X right, +Y up: (x1,y1)->uv(0,0), (x0,y0)->uv(1,1).
  return new Float32Array([
    // Top face (CCW viewed from +Z): 2 triangles
    x0, y0, zTop, 0, 1, 0,
    x1, y0, zTop, 1, 1, 0,
    x1, y1, zTop, 1, 0, 0,
    x0, y0, zTop, 0, 1, 0,
    x1, y1, zTop, 1, 0, 0,
    x0, y1, zTop, 0, 0, 0,
    // Bottom face (CCW viewed from -Z): 2 triangles
    x1, y0, zBot, 0, 1, 1,
    x0, y0, zBot, 1, 1, 1,
    x0, y1, zBot, 1, 0, 1,
    x1, y0, zBot, 0, 1, 1,
    x0, y1, zBot, 1, 0, 1,
    x1, y1, zBot, 0, 0, 1,
  ]);
}

const MIPMAP_SHADER = /* wgsl */ `
@group(0) @binding(0) var srcTex: texture_2d<f32>;
@group(0) @binding(1) var srcSamp: sampler;

struct Out { @builtin(position) pos: vec4f, @location(0) uv: vec2f };

@vertex fn vs(@builtin(vertex_index) i: u32) -> Out {
  let x = select(-1.0, 3.0, i == 1u);
  let y = select(-1.0, 3.0, i == 2u);
  var out: Out;
  out.pos = vec4f(x, y, 0.0, 1.0);
  out.uv = vec2f(x * 0.5 + 0.5, 0.5 - y * 0.5);
  return out;
}

@fragment fn fs(in: Out) -> @location(0) vec4f {
  return textureSample(srcTex, srcSamp, in.uv);
}
`;

const IMPOSTOR_SHADER = /* wgsl */ `
struct Uniforms { mvp: mat4x4f };
@group(0) @binding(0) var<uniform> u: Uniforms;
@group(0) @binding(1) var topTex: texture_2d<f32>;
@group(0) @binding(2) var botTex: texture_2d<f32>;
@group(0) @binding(3) var faceSamp: sampler;

struct In {
  @location(0) pos: vec3f,
  @location(1) uv: vec2f,
  @location(2) face: f32,
};
struct Out {
  @builtin(position) pos: vec4f,
  @location(0) uv: vec2f,
  @location(1) face: f32,
};

@vertex fn vs(in: In) -> Out {
  var out: Out;
  out.pos = u.mvp * vec4f(in.pos, 1.0);
  out.uv = in.uv;
  out.face = in.face;
  return out;
}

@fragment fn fs(in: Out) -> @location(0) vec4f {
  let topSample = textureSample(topTex, faceSamp, in.uv);
  let botSample = textureSample(botTex, faceSamp, in.uv);
  let c = select(topSample, botSample, in.face > 0.5);
  if (c.a < 0.25) { discard; }
  return vec4f(c.rgb / max(c.a, 0.25), 1.0);
}
`;

export class BoardImpostor {
  constructor(renderer) {
    this.renderer = renderer;
    this.device = renderer.device;
    this.key = "";
    this.ready = false;
    this.width = 0;
    this.height = 0;
    this.mipLevelCount = 0;
    this.topTexture = null;
    this.bottomTexture = null;
    this.vertexBuffer = null;
    this.uniformBuffer = this.device.createBuffer({
      label: "board-impostor-uniforms",
      size: 64,
      usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
    });
    this.bindGroup = null;
    this.shared = this.ensureShared(renderer.shareFrom || renderer);
  }

  ensureShared(owner) {
    if (owner._impostorShared) return owner._impostorShared;
    const device = this.device;
    const mipModule = device.createShaderModule({ label: "board-impostor-mip", code: MIPMAP_SHADER });
    const mipPipeline = device.createRenderPipeline({
      label: "board-impostor-mip",
      layout: "auto",
      vertex: { module: mipModule, entryPoint: "vs" },
      fragment: { module: mipModule, entryPoint: "fs", targets: [{ format: owner.format }] },
      primitive: { topology: "triangle-list" },
    });
    const mipSampler = device.createSampler({ minFilter: "linear", magFilter: "linear" });
    const faceSampler = device.createSampler({
      minFilter: "linear",
      magFilter: "linear",
      mipmapFilter: "linear",
      maxAnisotropy: 8,
    });
    const drawModule = device.createShaderModule({ label: "board-impostor-draw", code: IMPOSTOR_SHADER });
    const drawBgl = device.createBindGroupLayout({
      label: "board-impostor-bgl",
      entries: [
        { binding: 0, visibility: GPUShaderStage.VERTEX, buffer: { type: "uniform" } },
        { binding: 1, visibility: GPUShaderStage.FRAGMENT, texture: { sampleType: "float" } },
        { binding: 2, visibility: GPUShaderStage.FRAGMENT, texture: { sampleType: "float" } },
        { binding: 3, visibility: GPUShaderStage.FRAGMENT, sampler: { type: "filtering" } },
      ],
    });
    const drawLayout = device.createPipelineLayout({ bindGroupLayouts: [drawBgl] });
    const drawPipelines = new Map();
    const pipelineFor = (sampleCount) => {
      let pipeline = drawPipelines.get(sampleCount);
      if (pipeline) return pipeline;
      pipeline = device.createRenderPipeline({
        label: `board-impostor-draw-${sampleCount}x`,
        layout: drawLayout,
        vertex: {
          module: drawModule,
          entryPoint: "vs",
          buffers: [{
            arrayStride: 24,
            attributes: [
              { shaderLocation: 0, offset: 0, format: "float32x3" },
              { shaderLocation: 1, offset: 12, format: "float32x2" },
              { shaderLocation: 2, offset: 20, format: "float32" },
            ],
          }],
        },
        fragment: { module: drawModule, entryPoint: "fs", targets: [{ format: owner.format }] },
        primitive: { topology: "triangle-list", frontFace: "ccw", cullMode: "back" },
        depthStencil: { format: owner.depthFormat, depthWriteEnabled: true, depthCompare: "greater" },
        multisample: { count: sampleCount },
      });
      drawPipelines.set(sampleCount, pipeline);
      return pipeline;
    };
    owner._impostorShared = { mipPipeline, mipSampler, faceSampler, drawBgl, pipelineFor };
    return owner._impostorShared;
  }

  /** Bake top and bottom faces offscreen when the key changed or not yet ready. */
  bake(options, key) {
    const renderer = this.renderer;
    const analytic = renderer.analytic;
    const bounds = renderer.boardBounds;
    if (!analytic || !bounds || !renderer.stencil) return false;
    if (this.ready && this.key === key) return true;
    const { width, height, mipLevelCount } = impostorDimensions(bounds);
    if (this.width !== width || this.height !== height || !this.topTexture || !this.bottomTexture) {
      this.topTexture?.destroy();
      this.bottomTexture?.destroy();
      const desc = {
        size: [width, height],
        mipLevelCount,
        format: renderer.format,
        usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING,
      };
      this.topTexture = this.device.createTexture({ ...desc, label: "board-impostor-top" });
      this.bottomTexture = this.device.createTexture({ ...desc, label: "board-impostor-bottom" });
      this.width = width;
      this.height = height;
      this.mipLevelCount = mipLevelCount;
      this.bindGroup = this.device.createBindGroup({
        label: "board-impostor-bg",
        layout: this.shared.drawBgl,
        entries: [
          { binding: 0, resource: { buffer: this.uniformBuffer } },
          { binding: 1, resource: this.topTexture.createView() },
          { binding: 2, resource: this.bottomTexture.createView() },
          { binding: 3, resource: this.shared.faceSampler },
        ],
      });
    }
    const quadData = buildImpostorQuadVertices(bounds);
    if (!this.vertexBuffer) {
      this.vertexBuffer = this.device.createBuffer({
        label: "board-impostor-verts",
        size: quadData.byteLength,
        usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST,
      });
    }
    this.device.queue.writeBuffer(this.vertexBuffer, 0, quadData);

    const depthTex = this.device.createTexture({
      label: "board-impostor-bake-depth",
      size: [width, height],
      format: renderer.depthFormat,
      usage: GPUTextureUsage.RENDER_ATTACHMENT,
    });
    const depthView = depthTex.createView();
    const prevSamples = renderer.activeSampleCount;
    const prevViewport = analytic.viewport;
    const prevNetHighlight = renderer.netHighlightActive;
    renderer.activeSampleCount = 1;
    analytic.viewport = { x: 0, y: 0, width, height };
    const globalBuf = renderer.analyticGlobalBuffer || renderer.globalBuffer;
    const globalData = new ArrayBuffer(112);
    const globalF32 = new Float32Array(globalData);
    // Match the board's scene-frame light direction so baked shading matches settled frames.
    const light = boardLightDirection(renderer);
    try {
      const bakeFace = (side, texture) => {
        const matrix = impostorOrthoMatrix(bounds, side);
        globalF32.fill(0);
        globalF32.set(matrix, 0);
        globalF32.set(light, 24);
        this.device.queue.writeBuffer(globalBuf, 0, globalData);
        const encoder = this.device.createCommandEncoder({ label: `board-impostor-bake-${side}` });
        const pass = encoder.beginRenderPass({
          colorAttachments: [{
            view: texture.createView({ baseMipLevel: 0, mipLevelCount: 1 }),
            clearValue: { r: 0, g: 0, b: 0, a: 0 },
            loadOp: "clear",
            storeOp: "store",
          }],
          depthStencilAttachment: {
            view: depthView,
            depthClearValue: 0,
            depthLoadOp: "clear",
            depthStoreOp: "discard",
            stencilClearValue: 0,
            stencilLoadOp: "clear",
            stencilStoreOp: "discard",
          },
        });
        pass.setViewport(0, 0, width, height, 0, 1);
        pass.setScissorRect(0, 0, width, height);
        pass.setStencilReference(1);
        const ctx = {
          matrix,
          showBoard: true,
          boardOpacity: 1,
          hidePaste: !options.showPaste,
          isolateNet: false,
          panelLayer: 0,
          assemblyOpacity: 1,
          hiddenBoardLayers: renderer.hiddenBoardLayers,
          xray: false,
          litNets: null,
          interactive: false,
          bodyOnly: false,
        };
        analytic.encodeInto(pass, null, options.visibleLayers, false, ctx);
        analytic.encodeBarrels(pass, null, matrix);
        analytic.encodeBlended(pass, null, options.visibleLayers, ctx);
        pass.end();
        this.encodeMipmaps(encoder, texture, mipLevelCount);
        this.device.queue.submit([encoder.finish()]);
      };
      bakeFace("top", this.topTexture);
      bakeFace("bottom", this.bottomTexture);
      this.key = key;
      this.ready = true;
      return true;
    } finally {
      void prevNetHighlight;
      analytic._lastViewMatrix = null;
      renderer.activeSampleCount = prevSamples;
      analytic.viewport = prevViewport;
      depthTex.destroy();
    }
  }

  encodeMipmaps(encoder, texture, mipLevelCount) {
    const { mipPipeline, mipSampler } = this.shared;
    for (let level = 1; level < mipLevelCount; level += 1) {
      const bindGroup = this.device.createBindGroup({
        layout: mipPipeline.getBindGroupLayout(0),
        entries: [
          { binding: 0, resource: texture.createView({ baseMipLevel: level - 1, mipLevelCount: 1 }) },
          { binding: 1, resource: mipSampler },
        ],
      });
      const pass = encoder.beginRenderPass({
        colorAttachments: [{
          view: texture.createView({ baseMipLevel: level, mipLevelCount: 1 }),
          loadOp: "clear",
          storeOp: "store",
          clearValue: { r: 0, g: 0, b: 0, a: 0 },
        }],
      });
      pass.setPipeline(mipPipeline);
      pass.setBindGroup(0, bindGroup);
      pass.draw(3);
      pass.end();
    }
  }

  /** Draw top/bottom mipmapped quads (backface-culled) into the active render pass. */
  draw(pass, mvpMatrix) {
    if (!this.ready || !this.bindGroup || !this.vertexBuffer) return 0;
    const samples = this.renderer.activeSampleCount || this.renderer.sampleCount;
    this.device.queue.writeBuffer(this.uniformBuffer, 0, mvpMatrix instanceof Float32Array ? mvpMatrix : new Float32Array(mvpMatrix));
    pass.setPipeline(this.shared.pipelineFor(samples));
    pass.setBindGroup(0, this.bindGroup);
    pass.setVertexBuffer(0, this.vertexBuffer);
    pass.draw(12);
    return 1;
  }

  gpuMemoryBytes() {
    if (!this.ready) return 0;
    return Math.round(this.width * this.height * 4 * (4 / 3) * 2);
  }

  dispose() {
    this.topTexture?.destroy();
    this.bottomTexture?.destroy();
    this.vertexBuffer?.destroy();
    this.uniformBuffer?.destroy();
    this.topTexture = null;
    this.bottomTexture = null;
    this.vertexBuffer = null;
    this.bindGroup = null;
    this.ready = false;
  }
}
