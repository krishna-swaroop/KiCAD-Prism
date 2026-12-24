// Several board assets in one WebGPU view (System Builder SB2-27, SB3b).
//
// Each asset (one board bundle) is its own `Renderer`: geometry, occurrences,
// cull state and indirect slots, exactly as a one-asset scene. They share the
// host renderer's device, canvas, pipelines and targets, and a frame records
// every asset's cull pass, then every asset's draws into one render pass, so
// depth testing works across boards. Occurrence numbers are scene-wide: each
// asset's first occurrence is its `occurrenceBase`, written into its Globals,
// so the rg32uint pick target names one occurrence of the whole scene.
//
// Stand-ins are assets too: boxes for occurrences without geometry (restricted
// boards, bundles still building), one renderer per colour, drawing a unit box
// scaled into each occurrence's matrix, always at box detail. The host renderer
// owns the device and targets and draws nothing itself.

import { LOD_BOX, LOD_THRESHOLDS, normalizeLodThresholds } from "./occurrences.js";
import { Renderer } from "./renderer.js";
import { TUBE_PICK, TubeRenderer } from "./tube-renderer.js";

const UNIT_BOX = [0, 0, 0, 1, 1, 1];

export class SceneRenderer {
  static async create(canvas) {
    return new SceneRenderer(await Renderer.create(canvas));
  }

  constructor(host) {
    this.host = host;
    this.canvas = host.canvas;
    this.device = host.device;
    host.alwaysInstanced = true;
    host.setOccurrences([]);
    this.assets = new Map();
    this.order = [];
    this.frameStats = { triangles: 0, draws: 0 };
    this.lodThresholds = { ...LOD_THRESHOLDS };
    // Harness tubes (4c): created with the first harness; the version bumps when they change.
    this.tubes = null;
    this.tubeVersion = 0;
  }

  /** Harness tubes to draw (harness-descriptor.js output) and how to colour each: `[r, g, b, a]`. */
  setTubes(tubes, colorOf) {
    if (!tubes.length && !this.tubes) return;
    this.tubes ??= new TubeRenderer(this.host);
    this.tubes.setTubes(tubes, colorOf);
    this.tubeVersion += 1;
  }

  /** Recolour the tubes (a selection or drag preview changed) without re-uploading geometry. */
  setTubeColors(colorOf) {
    this.tubes?.setColors(colorOf);
    this.tubeVersion += 1;
  }

  /** A renderer for one asset, created on first use. */
  asset(id) {
    let renderer = this.assets.get(id);
    if (!renderer) {
      renderer = new Renderer(this.canvas, this.device, { shareFrom: this.host });
      renderer.setLodThresholds(this.lodThresholds);
      this.assets.set(id, renderer);
    }
    return renderer;
  }

  /** A stand-in renderer: occurrences draw as a unit box in `color`, mapped by their matrices. */
  standIn(id, color) {
    const renderer = this.asset(id);
    if (!renderer.standIn) {
      renderer.standIn = true;
      renderer.setBoardBounds(UNIT_BOX);
      renderer.setLodOverride(LOD_BOX);
    }
    renderer.boxColor = [...color];
    return renderer;
  }

  removeAsset(id) {
    const renderer = this.assets.get(id);
    if (!renderer) return;
    renderer.dispose();
    this.assets.delete(id);
  }

  /** The placed renderers, in the order of the last `setOccurrences`. */
  get renderers() {
    return this.order.map((id) => this.assets.get(id)).filter(Boolean);
  }

  /**
   * Place the scene: `assets` maps asset (or stand-in) id → `{ matrix, key }[]`,
   * matrices column-major in renderer units. Occurrences are numbered
   * scene-wide in that order; assets left out draw nothing.
   */
  setOccurrences(assets) {
    this.order = [...assets.keys()].filter((id) => this.assets.has(id));
    for (const [id, renderer] of this.assets) {
      if (!assets.has(id)) renderer.setOccurrences([]);
    }
    for (const id of this.order) this.assets.get(id).setOccurrences(assets.get(id));
    let base = 0;
    for (const renderer of this.renderers) {
      renderer.occurrenceBase = base;
      base += renderer.occurrenceCount;
    }
    this.occurrenceCount = base;
  }

  /** The renderer and local index of a scene-wide occurrence number, or null. */
  locate(index) {
    for (const renderer of this.renderers) {
      const local = index - renderer.occurrenceBase;
      if (local >= 0 && local < renderer.occurrenceCount) return { renderer, local };
    }
    return null;
  }

  keyOf(index) {
    const found = this.locate(index);
    return found ? found.renderer.occurrenceKeys[found.local] ?? null : null;
  }

  /** Keep the occurrence holding the selection at full detail (scene-wide number, or -1). */
  setSelectedOccurrence(index) {
    const found = index >= 0 ? this.locate(index) : null;
    for (const renderer of this.renderers) {
      renderer.selectedOccurrence = !renderer.standIn && found?.renderer === renderer ? found.local : -1;
    }
  }

  resize() {
    this.host.resize();
  }

  /**
   * One frame. `optionsFor(renderer)` gives each renderer's draw options
   * (visible layers and so on, as `Renderer.render` takes them); `layerOffsets`
   * there, when given, is that board's exploded-stackup offsets.
   */
  render(panel, optionsFor, { interactive = false } = {}) {
    const host = this.host;
    host.resize();
    const live = this.renderers.filter((renderer) => renderer.occurrenceCount > 0);
    const options = new Map(live.map((renderer) => [renderer, { ...optionsFor(renderer), interactive: Boolean(interactive) }]));
    const viewport = clampedViewport(panel.viewport, this.canvas);
    const hazy = live.filter((renderer) => options.get(renderer).xray && !options.get(renderer).quiet).length;
    for (const [renderer, value] of options) {
      if (interactive && hazy) value.faintFaces = movingFaces(hazy);
      writeLayerOffsets(renderer, value);
      // An analytic board draws through its own viewport, as the one-board path sets it.
      if (renderer.analytic) renderer.analytic.viewport = viewport;
    }
    const useInteractive1x = Boolean(
      interactive
      && host.sampleCount > 1
      && (host.pickDepthView || host.pickDepth)
      && live.every((renderer) => !renderer.meshOverlay?.shown && !renderer.relief?.ready && !renderer.analytic?.arrows),
    );
    const prevHostSamples = host.activeSampleCount;
    const prevSamples = live.map((renderer) => renderer.activeSampleCount);
    const activeSamples = useInteractive1x ? 1 : host.sampleCount;
    host.activeSampleCount = activeSamples;
    for (const renderer of live) renderer.activeSampleCount = activeSamples;
    const encoder = this.device.createCommandEncoder();
    const reads = live.filter((renderer) => renderer.encodeCull(encoder, panel));
    this.tubes?.encodeCompute(encoder);
    let triangles = 0;
    let draws = 0;
    try {
      const pass = encoder.beginRenderPass({
        colorAttachments: [host.colorAttachment(host.context.getCurrentTexture().createView())],
        depthStencilAttachment: host.depthAttachment(),
      });
      setViewport(pass, panel.viewport, this.canvas);
      // X-ray: the faint boards back to front, then the lit nets of all of them over every faint layer.
      const xray = live.some((renderer) => options.get(renderer).xray);
      for (const renderer of xray ? farthestFirst(live, panel.matrix) : live) {
        const counted = renderer.encodeDraws(pass, panel, xray ? { ...options.get(renderer), deferNets: true } : options.get(renderer));
        triangles += counted.triangles;
        draws += counted.draws;
      }
      if (xray) for (const renderer of live) draws += renderer.encodeNets(pass, panel, options.get(renderer));
      if (this.tubes?.counts.segments) {
        triangles += this.tubes.draw(pass, panel.matrix, performance.now() / 1000);
        draws += 1;
      }
      pass.end();
    } finally {
      host.activeSampleCount = prevHostSamples;
      for (let i = 0; i < live.length; i += 1) live[i].activeSampleCount = prevSamples[i];
    }
    this.device.queue.submit([encoder.finish()]);
    for (const renderer of reads) renderer.readCullCounts();
    this.frameStats = { triangles: Math.round(triangles), draws };
    // The outline is two passes a lit board: it steps aside while the camera moves, and is back when it stops.
    const outlined = interactive ? [] : live.filter((renderer) => options.get(renderer).highlight);
    for (const renderer of outlined) renderer.renderHighlight({ ...options.get(renderer), panels: [panel] }, host);
    if (!hazy) host.highlightPass?.destroyTargets();
  }

  /**
   * Pick at canvas pixel (x, y): the nearest thing drawn there on any asset,
   * its key, renderer and local hit. Every asset draws in a pass of its own
   * (an analytic tag is pack-local, so the pass is what names its board), all
   * of them against one depth buffer: what a pass leaves at the pixel is in
   * front of every earlier one, so the last pass that left anything wins.
   */
  pick(panel, x, y, optionsFor) {
    const operation = this.host.pickSerial.then(() => this.performPick(panel, x, y, optionsFor));
    this.host.pickSerial = operation.catch(() => 0);
    return operation;
  }

  async performPick(panel, x, y, optionsFor) {
    const host = this.host;
    host.resize();
    const pixelX = Math.max(0, Math.min(this.canvas.width - 1, Math.floor(x)));
    const pixelY = Math.max(0, Math.min(this.canvas.height - 1, Math.floor(y)));
    const steps = [];
    const staleRenderers = [];
    for (const renderer of this.renderers) {
      if (renderer.occurrenceCount === 0) continue;
      if (!renderer.identityOnly && renderer.cullStale) staleRenderers.push(renderer);
      const options = optionsFor(renderer);
      writeLayerOffsets(renderer, options);
      if (renderer.analytic) renderer.analytic.viewport = clampedViewport(panel.viewport, this.canvas);
      // A solid board stops a click: its body first, so what lies on it still wins.
      if (renderer.picksBody(options)) steps.push({ kind: "body", renderer, draw: (pass) => renderer.encodeBodyPick(pass, panel, options) });
      steps.push({ kind: "asset", renderer, draw: (pass) => renderer.encodePick(pass, panel, options) });
    }
    if (this.tubes?.counts.segments) steps.push({ kind: "tube", renderer: null, draw: (pass) => this.tubes.drawPick(pass, panel.matrix, host.pickTexture.format) });
    const texels = await this.pickTexels(panel, pixelX, pixelY, steps, staleRenderers);
    const nearest = lastHit(texels);
    if (nearest < 0) return { occurrenceIndex: -1, occurrenceKey: null, featureId: 0, kind: "empty", renderer: null, standIn: false };
    const { kind, renderer } = steps[nearest];
    const [red, green] = texels[nearest];
    if (kind === "tube") {
      const tube = red === TUBE_PICK ? this.tubes.kept[green - 1] ?? null : null;
      return { occurrenceIndex: -1, occurrenceKey: null, featureId: 0, kind: tube ? "tube" : "empty", tube, renderer: null, standIn: false };
    }
    if (kind === "body") {
      return { occurrenceIndex: renderer.occurrenceBase, occurrenceKey: renderer.occurrenceKeys[0] ?? null, featureId: 0, kind: "board", renderer, standIn: false };
    }
    const hit = host.decodePickTexel(red, green, renderer);
    // The read names a scene-wide occurrence; this asset's keys are local.
    const local = hit.occurrenceIndex - renderer.occurrenceBase;
    return {
      ...hit,
      occurrenceKey: local >= 0 ? renderer.occurrenceKeys[local] ?? null : renderer.occurrenceKeys[0] ?? null,
      renderer,
      standIn: Boolean(renderer.standIn),
    };
  }

  /** Run `steps` over the one picked pixel, sharing depth: the texel each left there. */
  async pickTexels(panel, pixelX, pixelY, steps, staleRenderers = []) {
    if (!steps.length) return [];
    const host = this.host;
    const encoder = this.device.createCommandEncoder({ label: "scene-pick" });
    for (const renderer of staleRenderers) renderer.encodeCull(encoder, panel);
    const buffer = this.device.createBuffer({ label: "pick-readback", size: 256 * steps.length, usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ });
    const view = host.pickTexture.createView();
    steps.forEach((step, index) => {
      const pass = encoder.beginRenderPass({
        colorAttachments: [{ view, clearValue: { r: 0, g: 0, b: 0, a: 0 }, loadOp: "clear", storeOp: "store" }],
        depthStencilAttachment: { ...host.depthAttachment(true), depthLoadOp: index ? "load" : "clear", depthStoreOp: "store" },
      });
      setViewport(pass, panel.viewport, this.canvas);
      // Only the picked pixel is read: nothing else needs shading.
      pass.setScissorRect(pixelX, pixelY, 1, 1);
      step.draw(pass);
      pass.end();
      encoder.copyTextureToBuffer({ texture: host.pickTexture, origin: { x: pixelX, y: pixelY } }, { buffer, offset: 256 * index, bytesPerRow: 256 }, { width: 1, height: 1 });
    });
    this.device.queue.submit([encoder.finish()]);
    try {
      await buffer.mapAsync(GPUMapMode.READ);
      const data = new DataView(buffer.getMappedRange());
      return steps.map((_, index) => [data.getUint32(256 * index, true), data.getUint32(256 * index + 4, true)]);
    } finally {
      if (buffer.mapState === "mapped") buffer.unmap();
      buffer.destroy();
    }
  }

  gpuMemoryBytes() {
    let bytes = 0;
    for (const renderer of this.renderers) bytes += renderer.gpuMemoryBytes();
    bytes += this.tubes?.gpuMemoryBytes() || 0;
    // SB2-90: the shared geometry arena's unused space, held by the host.
    bytes += this.host.arenaSlackBytes();
    // Every renderer counts the shared depth, MSAA, and pick targets; count them once.
    const targets = this.host.targetMemoryBytes();
    return bytes - Math.max(0, this.renderers.length - 1) * targets;
  }

  /** `gpuMemoryBytes()` per asset (SB2-80); the shared depth, MSAA, and pick targets are counted once, on the host. */
  gpuMemoryBreakdown() {
    const assets = {};
    for (const [id, renderer] of this.assets) {
      const breakdown = renderer.gpuMemoryBreakdown();
      delete breakdown.targets;
      assets[id] = breakdown;
    }
    return { assets, targets: this.host.targetMemoryBytes(), arena: this.host.arenaStats() };
  }

  /** Level-of-detail thresholds for every asset, now and later (SB2-30a). */
  setLodThresholds(thresholds) {
    this.lodThresholds = normalizeLodThresholds({ ...this.lodThresholds, ...thresholds });
    for (const renderer of this.assets.values()) renderer.setLodThresholds(this.lodThresholds);
    return { ...this.lodThresholds };
  }

  /** Occurrences per level of detail, summed over the assets (stand-ins count as box). */
  cullCounts() {
    const total = { full: 0, board: 0, body: 0, box: 0, culled: 0 };
    for (const renderer of this.renderers) {
      if (!renderer.occurrenceCount) continue;
      for (const key of Object.keys(total)) total[key] += renderer.cullCounts[key] || 0;
    }
    return total;
  }

  /** Release everything, the device included: a closed tab frees its GPU memory at once, not at GC. */
  dispose() {
    this.tubes?.dispose();
    this.tubes = null;
    for (const id of [...this.assets.keys()]) this.removeAsset(id);
    this.host.dispose();
    this.host.context?.unconfigure?.();
    this.device.destroy?.();
  }
}

/** While the camera moves, the faint copper layers X-ray draws in all: each costs its board's whole area. */
const MOVING_FACES = 12;
/** The share of them each of `boards` gets. */
export function movingFaces(boards) {
  return Math.max(1, Math.floor(MOVING_FACES / boards));
}

/** The last of the picked texels that holds anything, or -1 (see `pick`). */
export function lastHit(texels) {
  return texels.findLastIndex(([red]) => red !== 0);
}

/** `renderers` from the farthest to the nearest, by each one's first placement: faint boards blend in that order. */
export function farthestFirst(renderers, matrix) {
  const depth = (renderer) => {
    const m = renderer.occurrenceMatrices?.[0];
    return m ? matrix[3] * m[12] + matrix[7] * m[13] + matrix[11] * m[14] + matrix[15] : 0;
  };
  return renderers.map((renderer) => [depth(renderer), renderer]).sort((a, b) => b[0] - a[0]).map(([, renderer]) => renderer);
}

/**
 * Conservative screen-space AABB check for pick pre-filtering so clicks skip
 * boards/models completely away from `(pixelX, pixelY)` (cutting `2N+1` passes to 1-3).
 */
export function rendererMayCoverPixel(renderer, panel, canvas, pixelX, pixelY, options = null) {
  const b = renderer?.boardBounds;
  const matrices = renderer?.occurrenceMatrices;
  const vp = panel?.matrix;
  if (!b || b.length !== 6 || !matrices?.length || !vp || matrices.length > 8) return true;
  if (options?.layerOffsets) {
    for (let i = 0; i < options.layerOffsets.length; i += 1) {
      if (Math.abs(options.layerOffsets[i] || 0) > 1e-6) return true;
    }
  }
  const v = panel.viewport || { x: 0, y: 0, width: canvas.width, height: canvas.height };
  const pad = 4;
  for (let mIdx = 0; mIdx < matrices.length; mIdx += 1) {
    const m = matrices[mIdx];
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (let c = 0; c < 8; c += 1) {
      const lx = (c & 1) ? b[3] : b[0];
      const ly = (c & 2) ? b[4] : b[1];
      const lz = (c & 4) ? b[5] : b[2];
      const wx = m[0] * lx + m[4] * ly + m[8] * lz + m[12];
      const wy = m[1] * lx + m[5] * ly + m[9] * lz + m[13];
      const wz = m[2] * lx + m[6] * ly + m[10] * lz + m[14];
      const ww = m[3] * lx + m[7] * ly + m[11] * lz + m[15] || 1;
      const x = wx / ww, y = wy / ww, z = wz / ww;
      const cw = vp[3] * x + vp[7] * y + vp[11] * z + vp[15];
      if (!(cw > 1e-6)) return true;
      const sx = v.x + ((vp[0] * x + vp[4] * y + vp[8] * z + vp[12]) / cw * 0.5 + 0.5) * v.width;
      const sy = v.y + (0.5 - (vp[1] * x + vp[5] * y + vp[9] * z + vp[13]) / cw * 0.5) * v.height;
      if (sx < minX) minX = sx;
      if (sx > maxX) maxX = sx;
      if (sy < minY) minY = sy;
      if (sy > maxY) maxY = sy;
    }
    if (pixelX >= minX - pad && pixelX <= maxX + pad && pixelY >= minY - pad && pixelY <= maxY + pad) return true;
  }
  return false;
}

function writeLayerOffsets(renderer, options) {
  if (typeof renderer.uploadLayerOffsetsIfChanged === "function") {
    renderer.uploadLayerOffsetsIfChanged(options?.layerOffsets);
  } else if (options?.layerOffsets) {
    renderer.device.queue.writeBuffer(renderer.layerOffsetBuffer, 0, options.layerOffsets);
  }
}

function clampedViewport(viewport, canvas) {
  const x = Math.max(0, Math.min(canvas.width - 1, Math.floor(viewport.x)));
  const y = Math.max(0, Math.min(canvas.height - 1, Math.floor(viewport.y)));
  const width = Math.max(1, Math.min(canvas.width - x, Math.floor(viewport.width)));
  const height = Math.max(1, Math.min(canvas.height - y, Math.floor(viewport.height)));
  return { x, y, width, height };
}

function setViewport(pass, viewport, canvas) {
  const rect = clampedViewport(viewport, canvas);
  pass.setViewport(rect.x, rect.y, rect.width, rect.height, 0, 1);
  pass.setScissorRect(rect.x, rect.y, rect.width, rect.height);
}
