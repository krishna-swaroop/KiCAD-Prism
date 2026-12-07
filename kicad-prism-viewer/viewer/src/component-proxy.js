// Coloured 3D component proxy boxes with hero/passive split.
//
// Builds a single-draw coloured 3D box mesh from decoded component models
// (exact per-component AABB + dominant body material colour, ordered passive
// boxes first and hero boxes second). During heavy camera motion or LOD_BOARD,
// large hero components (connectors, shields, ICs) keep their full 3D meshes
// while small passives draw as coloured 3D boxes; at far LOD_BODY, all
// components draw as one proxy call so silhouettes never vanish.

export const HERO_HEIGHT_M = 0.0035; // 3.5 mm tall
export const HERO_FOOTPRINT_M2 = 0.000064; // 8 mm × 8 mm = 64 mm²

const FALLBACK_COLOR = [0.22, 0.24, 0.28, 1];
const LIGHT_DIRECTION = [0.35, -0.5, 0.8];

/** True when a 3D bounding box represents a prominent "hero" component (connector, shield, large IC). */
export function isHeroBounds(bounds) {
  if (!bounds || bounds.length < 6) return true;
  const dx = Math.max(0, bounds[3] - bounds[0]);
  const dy = Math.max(0, bounds[4] - bounds[1]);
  const dz = Math.max(0, bounds[5] - bounds[2]);
  return dz >= HERO_HEIGHT_M || (dx * dy) >= HERO_FOOTPRINT_M2;
}

/**
 * Pick the dominant body colour across a component's weighted material samples.
 * Non-metallic body materials get a 2× weight boost over metallic leads/pins so
 * SMD resistors, ICs, and connectors keep their recognisable body colour.
 */
export function dominantMaterialColor(samples) {
  if (!samples?.length) return [...FALLBACK_COLOR];
  let best = null;
  let bestScore = -1;
  for (const sample of samples) {
    const color = sample.material?.baseColor;
    if (!color || color.length < 3) continue;
    const metallic = Number(sample.material?.metallic ?? 0);
    const weight = Math.max(1, Number(sample.weight || 1)) * (metallic < 0.6 ? 2 : 1);
    if (weight > bestScore) {
      bestScore = weight;
      best = [color[0], color[1], color[2], color[3] ?? 1];
    }
  }
  return best || [...FALLBACK_COLOR];
}

/** Canonical identity for a component instance across all of its material primitives. */
export function placementInstanceKey(placement) {
  if (placement.node != null) return `n:${placement.node}`;
  if (placement.designator) return `d:${placement.designator}`;
  return `f:${placement.featureId || 0}:${(placement.bounds || []).join(",")}`;
}

/**
 * Group all decoded model primitives by component instance, merge each
 * instance's full 3D AABB across all of its materials, and classify hero vs
 * passive once from the merged bounds so `componentDraws` and
 * `extractComponentBoxes` always agree on every sub-mesh.
 */
export function classifyComponentInstances(models, minInstances = 4) {
  const byInstance = new Map();
  for (const model of models || []) {
    const triWeight = Math.max(1, (model.primitive?.indices?.length || 3) / 3);
    const isBaked = (model.placements?.length || 0) < minInstances;
    for (const placement of model.placements || []) {
      if (!placement.bounds) continue;
      const key = placementInstanceKey(placement);
      let record = byInstance.get(key);
      if (!record) {
        record = {
          bounds: [...placement.bounds],
          featureId: placement.featureId || 0,
          baked: isBaked,
          hero: isBaked,
          samples: [],
        };
        byInstance.set(key, record);
      } else {
        for (let axis = 0; axis < 3; axis += 1) {
          record.bounds[axis] = Math.min(record.bounds[axis], placement.bounds[axis]);
          record.bounds[axis + 3] = Math.max(record.bounds[axis + 3], placement.bounds[axis + 3]);
        }
        if (isBaked) record.baked = true;
        if (!record.featureId && placement.featureId) record.featureId = placement.featureId;
      }
      record.samples.push({ material: model.primitive?.material, weight: triWeight });
    }
  }
  for (const record of byInstance.values()) {
    record.hero = record.baked || isHeroBounds(record.bounds);
  }
  return byInstance;
}

/**
 * Extract one merged coloured 3D box per component instance from `parseGltfModelsBytes`
 * models, tagging `hero` to match `componentDraws` so no part is ever doubled or
 * dropped when switching between full, hero+passive-proxy, and all-proxy modes.
 */
export function extractComponentBoxes(models, minInstances = 4) {
  const byInstance = classifyComponentInstances(models, minInstances);
  const boxes = [];
  for (const record of byInstance.values()) {
    const [x0, y0, z0, x1, y1, z1] = record.bounds;
    if (!(x1 > x0 || y1 > y0 || z1 > z0)) continue;
    boxes.push({
      bounds: record.bounds,
      color: dominantMaterialColor(record.samples),
      featureId: record.featureId,
      hero: record.hero,
    });
  }
  return boxes;
}

// 24 vertices (4 per face with flat outward normals) and 36 indices per box.
const FACE_VERTS = [
  // +Z top
  { n: [0, 0, 1], c: [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]] },
  // -Z bottom
  { n: [0, 0, -1], c: [[0, 1, 0], [1, 1, 0], [1, 0, 0], [0, 0, 0]] },
  // +X right
  { n: [1, 0, 0], c: [[1, 0, 0], [1, 1, 0], [1, 1, 1], [1, 0, 1]] },
  // -X left
  { n: [-1, 0, 0], c: [[0, 1, 0], [0, 0, 0], [0, 0, 1], [0, 1, 1]] },
  // +Y back
  { n: [0, 1, 0], c: [[1, 1, 0], [0, 1, 0], [0, 1, 1], [1, 1, 1]] },
  // -Y front
  { n: [0, -1, 0], c: [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]] },
];

const VERTEX_FLOATS = 11; // pos(3) + normal(3) + color(4) + featureId(u32 in 1 slot)
export const PROXY_VERTEX_STRIDE = VERTEX_FLOATS * 4;

/**
 * Pack boxes into one interleaved vertex buffer + index buffer, with passive
 * boxes first `[0..passiveIndexCount)` and hero boxes after `[passiveIndexCount..totalIndexCount)`.
 */
export function packProxyBoxes(boxes) {
  const passive = [];
  const hero = [];
  for (const box of boxes || []) {
    if (box.hero) hero.push(box);
    else passive.push(box);
  }
  const ordered = [...passive, ...hero];
  const boxCount = ordered.length;
  const vertexBuffer = new ArrayBuffer(boxCount * 24 * PROXY_VERTEX_STRIDE);
  const floats = new Float32Array(vertexBuffer);
  const words = new Uint32Array(vertexBuffer);
  const useU32 = boxCount * 24 > 65535;
  const indices = useU32 ? new Uint32Array(boxCount * 36) : new Uint16Array(boxCount * 36);

  let vOffset = 0;
  let iOffset = 0;
  for (const box of ordered) {
    const [x0, y0, z0, x1, y1, z1] = box.bounds;
    const xs = [x0, x1];
    const ys = [y0, y1];
    const zs = [z0, z1];
    const [r, g, b, a = 1] = box.color || FALLBACK_COLOR;
    const fid = box.featureId || 0;
    for (const face of FACE_VERTS) {
      const base = vOffset;
      for (const [cx, cy, cz] of face.c) {
        const at = vOffset * VERTEX_FLOATS;
        floats[at] = xs[cx];
        floats[at + 1] = ys[cy];
        floats[at + 2] = zs[cz];
        floats[at + 3] = face.n[0];
        floats[at + 4] = face.n[1];
        floats[at + 5] = face.n[2];
        floats[at + 6] = r;
        floats[at + 7] = g;
        floats[at + 8] = b;
        floats[at + 9] = a;
        words[at + 10] = fid;
        vOffset += 1;
      }
      indices[iOffset++] = base;
      indices[iOffset++] = base + 1;
      indices[iOffset++] = base + 2;
      indices[iOffset++] = base;
      indices[iOffset++] = base + 2;
      indices[iOffset++] = base + 3;
    }
  }
  return {
    vertices: vertexBuffer,
    indices,
    indexFormat: useU32 ? "uint32" : "uint16",
    passiveCount: passive.length,
    heroCount: hero.length,
    passiveIndexCount: passive.length * 36,
    totalIndexCount: boxCount * 36,
  };
}

const PROXY_SHADER = /* wgsl */ `
struct Uniforms {
  mvp: mat4x4f,
  light: vec4f,
  params: vec4f, // x: opacity, y: time, z: selectedFeature (as bitcast u32), w: unused
};
@group(0) @binding(0) var<uniform> u: Uniforms;
@group(0) @binding(1) var<storage, read> featureMask: array<u32>;

struct In {
  @location(0) pos: vec3f,
  @location(1) normal: vec3f,
  @location(2) color: vec4f,
  @location(3) featureId: u32,
};
struct Out {
  @builtin(position) pos: vec4f,
  @location(0) normal: vec3f,
  @location(1) color: vec4f,
  @location(2) @interpolate(flat) featureId: u32,
};

fn featureHidden(id: u32) -> bool {
  if (id == 0u) { return false; }
  let word = id >> 5u;
  if (word >= arrayLength(&featureMask)) { return false; }
  return (featureMask[word] & (1u << (id & 31u))) != 0u;
}

fn aces(color: vec3f) -> vec3f {
  let a = 2.51;
  let b = 0.03;
  let c = 2.43;
  let d = 0.59;
  let e = 0.14;
  return clamp((color * (a * color + b)) / (color * (c * color + d) + e), vec3f(0.0), vec3f(1.0));
}

@vertex fn vs(in: In) -> Out {
  var out: Out;
  out.pos = u.mvp * vec4f(in.pos, 1.0);
  out.normal = in.normal;
  out.color = in.color;
  out.featureId = in.featureId;
  return out;
}

@fragment fn fs(in: Out) -> @location(0) vec4f {
  if (featureHidden(in.featureId)) { discard; }
  var base = in.color.rgb;
  let selectedId = bitcast<u32>(u.params.z);
  if (selectedId != 0u && in.featureId == selectedId) {
    let pulse = 0.84 + 0.16 * sin(u.params.y * 3.6);
    base = mix(base, vec3f(0.15, 0.72, 1.0) * pulse, 0.72);
  }
  let normal = normalize(in.normal);
  let side = vec3f(1.0, 1.0, select(1.0, -1.0, normal.z < 0.0));
  let light = normalize(u.light.xyz * side);
  let diffuse = max(dot(normal, light), 0.0);
  let hemi = mix(0.28, 0.62, abs(normal.z) * 0.5 + 0.5);
  let specular = pow(max(dot(normal, normalize(light + vec3f(0.3, -0.4, 0.85) * side)), 0.0), 24.0);
  let lit = base * (hemi + diffuse * 0.72) + vec3f(0.04) * specular * 0.4;
  return vec4f(aces(lit), in.color.a * u.params.x);
}
`;

export class ComponentProxyRenderer {
  constructor(renderer) {
    this.renderer = renderer;
    this.device = renderer.device;
    this.vertexBuffer = null;
    this.indexBuffer = null;
    this.indexFormat = "uint16";
    this.passiveCount = 0;
    this.heroCount = 0;
    this.passiveIndexCount = 0;
    this.totalIndexCount = 0;
    this.vertexBytes = 0;
    this.indexBytes = 0;
    this.uniformBuffer = this.device.createBuffer({
      label: "component-proxy-uniforms",
      size: 96,
      usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
    });
    this.uniformScratch = new ArrayBuffer(96);
    this.uniformF32 = new Float32Array(this.uniformScratch);
    this.uniformU32 = new Uint32Array(this.uniformScratch);
    this.boundFeatureMask = null;
    this.bindGroup = null;
    this.shared = this.ensureShared(renderer.shareFrom || renderer);
  }

  ensureShared(owner) {
    if (owner._componentProxyShared) return owner._componentProxyShared;
    const device = this.device;
    const module = device.createShaderModule({ label: "component-proxy", code: PROXY_SHADER });
    const bgl = device.createBindGroupLayout({
      label: "component-proxy-bgl",
      entries: [
        { binding: 0, visibility: GPUShaderStage.VERTEX | GPUShaderStage.FRAGMENT, buffer: { type: "uniform" } },
        { binding: 1, visibility: GPUShaderStage.FRAGMENT, buffer: { type: "read-only-storage" } },
      ],
    });
    const layout = device.createPipelineLayout({ bindGroupLayouts: [bgl] });
    const pipelines = new Map();
    const pipelineFor = (sampleCount, blended) => {
      const key = `${sampleCount}:${blended ? 1 : 0}`;
      let pipeline = pipelines.get(key);
      if (pipeline) return pipeline;
      pipeline = device.createRenderPipeline({
        label: `component-proxy-${sampleCount}x-${blended ? "blend" : "opaque"}`,
        layout,
        vertex: {
          module,
          entryPoint: "vs",
          buffers: [{
            arrayStride: PROXY_VERTEX_STRIDE,
            attributes: [
              { shaderLocation: 0, offset: 0, format: "float32x3" },
              { shaderLocation: 1, offset: 12, format: "float32x3" },
              { shaderLocation: 2, offset: 24, format: "float32x4" },
              { shaderLocation: 3, offset: 40, format: "uint32" },
            ],
          }],
        },
        fragment: {
          module,
          entryPoint: "fs",
          targets: [{
            format: owner.format,
            blend: blended ? {
              color: { srcFactor: "src-alpha", dstFactor: "one-minus-src-alpha", operation: "add" },
              alpha: { srcFactor: "one", dstFactor: "one-minus-src-alpha", operation: "add" },
            } : undefined,
          }],
        },
        primitive: { topology: "triangle-list", frontFace: "ccw", cullMode: "back" },
        depthStencil: { format: owner.depthFormat, depthWriteEnabled: !blended, depthCompare: "greater" },
        multisample: { count: sampleCount },
      });
      pipelines.set(key, pipeline);
      return pipeline;
    };
    owner._componentProxyShared = { bgl, pipelineFor };
    return owner._componentProxyShared;
  }

  /** Upload packed boxes; safe to call again on reload or clear with an empty list. */
  setBoxes(boxes) {
    this.vertexBuffer?.destroy();
    this.indexBuffer?.destroy();
    this.vertexBuffer = null;
    this.indexBuffer = null;
    this.passiveCount = 0;
    this.heroCount = 0;
    this.passiveIndexCount = 0;
    this.totalIndexCount = 0;
    this.vertexBytes = 0;
    this.indexBytes = 0;
    if (!boxes?.length) return;
    const packed = packProxyBoxes(boxes);
    if (!packed.totalIndexCount) return;
    const pad4 = (n) => Math.max(4, Math.ceil(n / 4) * 4);
    this.vertexBytes = pad4(packed.vertices.byteLength);
    this.indexBytes = pad4(packed.indices.byteLength);
    this.vertexBuffer = this.device.createBuffer({
      label: "component-proxy-vertices",
      size: this.vertexBytes,
      usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST,
    });
    this.indexBuffer = this.device.createBuffer({
      label: "component-proxy-indices",
      size: this.indexBytes,
      usage: GPUBufferUsage.INDEX | GPUBufferUsage.COPY_DST,
    });
    this.device.queue.writeBuffer(this.vertexBuffer, 0, packed.vertices);
    this.device.queue.writeBuffer(this.indexBuffer, 0, packed.indices);
    this.indexFormat = packed.indexFormat;
    this.passiveCount = packed.passiveCount;
    this.heroCount = packed.heroCount;
    this.passiveIndexCount = packed.passiveIndexCount;
    this.totalIndexCount = packed.totalIndexCount;
  }

  ensureBindGroup() {
    const mask = this.renderer.featureMaskBuffer;
    if (this.bindGroup && this.boundFeatureMask === mask) return this.bindGroup;
    this.boundFeatureMask = mask;
    this.bindGroup = this.device.createBindGroup({
      label: "component-proxy-bg",
      layout: this.shared.bgl,
      entries: [
        { binding: 0, resource: { buffer: this.uniformBuffer } },
        { binding: 1, resource: { buffer: mask } },
      ],
    });
    return this.bindGroup;
  }

  /** Draw `"passive"` or `"all"` proxy boxes in 1 draw call. Returns `{ triangles, draws }`. */
  draw(pass, mvpMatrix, mode = "passive", { opacity = 1, time = 0, selectedFeatureId = 0, lightDirection = LIGHT_DIRECTION } = {}) {
    const count = mode === "all" ? this.totalIndexCount : this.passiveIndexCount;
    if (!count || !this.vertexBuffer || !this.indexBuffer || opacity <= 0.001) return { triangles: 0, draws: 0 };
    this.uniformF32.set(mvpMatrix, 0);
    this.uniformF32[16] = lightDirection[0];
    this.uniformF32[17] = lightDirection[1];
    this.uniformF32[18] = lightDirection[2];
    this.uniformF32[19] = 0;
    this.uniformF32[20] = opacity;
    this.uniformF32[21] = time;
    this.uniformU32[22] = selectedFeatureId || 0;
    this.uniformF32[23] = 0;
    this.device.queue.writeBuffer(this.uniformBuffer, 0, this.uniformScratch);
    const samples = this.renderer.activeSampleCount || this.renderer.sampleCount;
    const blended = opacity < 0.999;
    pass.setPipeline(this.shared.pipelineFor(samples, blended));
    pass.setBindGroup(0, this.ensureBindGroup());
    pass.setVertexBuffer(0, this.vertexBuffer);
    pass.setIndexBuffer(this.indexBuffer, this.indexFormat);
    pass.drawIndexed(count, 1, 0);
    return { triangles: count / 3, draws: 1 };
  }

  gpuMemoryBytes() {
    return this.vertexBytes + this.indexBytes;
  }

  dispose() {
    this.vertexBuffer?.destroy();
    this.indexBuffer?.destroy();
    this.uniformBuffer?.destroy();
    this.vertexBuffer = null;
    this.indexBuffer = null;
    this.bindGroup = null;
    this.vertexBytes = 0;
    this.indexBytes = 0;
    this.passiveIndexCount = 0;
    this.totalIndexCount = 0;
  }
}
