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

import { LOD_BOX, LOD_THRESHOLDS, normalizeLodThresholds, projectToViewport, transformBounds } from "./occurrences.js";
import { Renderer } from "./renderer.js";
import { TubeRenderer } from "./tube-renderer.js";

const UNIT_BOX = [0, 0, 0, 1, 1, 1];

/**
 * While the camera moves, the boards' copper draws within this many vertices
 * (analytic-renderer `copperWeight`), largest on screen first; the rest draw
 * as bodies until the view settles (P3-08). Every board's copper costs its
 * full geometry however small it is on screen, so a system of many boards is
 * vertex-bound while a single board is not.
 */
export const INTERACTIVE_COPPER_BUDGET = 30_000_000;

/**
 * The boards that keep their copper this interaction: by on-screen size,
 * largest first, while their weights fit the budget; the largest always does.
 */
export function copperBoards(boards, budget = INTERACTIVE_COPPER_BUDGET) {
  const ranked = [...boards].sort((a, b) => b.size - a.size);
  const kept = new Set();
  let spent = 0;
  for (const board of ranked) {
    if (kept.size && spent + board.weight > budget) continue;
    kept.add(board.key);
    spent += board.weight;
  }
  return kept;
}

/** A renderer's on-screen size in pixels (its bounds' screen box, larger side); Infinity when it reaches behind the eye. */
function screenSize(renderer, panel) {
  const bounds = transformBounds(renderer.occurrenceMatrices?.[0] || IDENTITY_MATRIX, renderer.boardBounds);
  if (!bounds) return 0;
  let x0 = Infinity; let y0 = Infinity; let x1 = -Infinity; let y1 = -Infinity;
  for (let corner = 0; corner < 8; corner += 1) {
    const point = projectToViewport(panel.matrix, [bounds[corner & 1 ? 3 : 0], bounds[corner & 2 ? 4 : 1], bounds[corner & 4 ? 5 : 2]], panel.viewport);
    if (!point) return Infinity;
    x0 = Math.min(x0, point.x); y0 = Math.min(y0, point.y); x1 = Math.max(x1, point.x); y1 = Math.max(y1, point.y);
  }
  return Math.max(x1 - x0, y1 - y0);
}

const IDENTITY_MATRIX = Object.freeze([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);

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
    // The copper kept is chosen once per interaction, so no board flickers mid-drag.
    if (!interactive) this.copperKept = null;
    else this.copperKept ||= copperBoards(live.filter((renderer) => renderer.analytic).map((renderer) => ({
      key: renderer, size: screenSize(renderer, panel), weight: renderer.analytic.copperWeight(),
    })), this.copperBudget ?? INTERACTIVE_COPPER_BUDGET);
    const kept = this.copperKept;
    const options = new Map(live.map((renderer) => {
      const value = optionsFor(renderer);
      return [renderer, {
        ...value,
        interactive: Boolean(interactive),
        // X-ray boards always keep their lit copper & halo active during drags.
        bodyOnly: Boolean(kept && renderer.analytic && !kept.has(renderer) && !value.xray),
      }];
    }));
    const viewport = clampedViewport(panel.viewport, this.canvas);
    for (const [renderer, value] of options) {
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
      for (const renderer of live) {
        const counted = renderer.encodeDraws(pass, panel, options.get(renderer));
        triangles += counted.triangles;
        draws += counted.draws;
      }
      if (this.tubes?.counts.segments) {
        triangles += this.tubes.draw(pass, panel.matrix, performance.now() / 1000);
        draws += this.tubes.opaqueRuns.length + this.tubes.translucentRuns.length;
      }
      pass.end();
    } finally {
      host.activeSampleCount = prevHostSamples;
      for (let i = 0; i < live.length; i += 1) live[i].activeSampleCount = prevSamples[i];
    }
    this.device.queue.submit([encoder.finish()]);
    for (const renderer of reads) renderer.readCullCounts();
    this.frameStats = { triangles: Math.round(triangles), draws, copperBoards: kept ? kept.size : null };
    // A board with a lit net gets the 3D tab's outline, halo and ping over the frame,
    // so a thin trace reads at system scale (each board's pass composites in turn).
    for (const renderer of live) {
      const value = options.get(renderer);
      if (haloRuns(renderer, value)) {
        renderer.frameStats ||= {};
        renderer.renderHighlight({ ...value, panels: [panel] });
      } else if (renderer.highlightPass?.targets) {
        renderer.highlightPass.destroyTargets();
      }
    }
  }

  /**
   * Pick at canvas pixel (x, y) across every asset: its key, renderer and
   * local hit. Each asset is picked into the shared target in turn, so an
   * analytic hit (whose tags are pack-local) still names its board. Depth is
   * kept from one asset's pass to the next, so an asset only writes the pixel
   * where it is nearer than every asset picked before it: the last hit is the
   * front one (a part on a board, not the board under it).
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
    let front = null;
    let first = true;
    for (const renderer of this.renderers) {
      if (renderer.occurrenceCount === 0) continue;
      const options = optionsFor(renderer);
      writeLayerOffsets(renderer, options);
      if (renderer.analytic) renderer.analytic.viewport = clampedViewport(panel.viewport, this.canvas);
      const encoder = this.device.createCommandEncoder();
      const depth = { ...host.depthAttachment(true), depthLoadOp: first ? "clear" : "load", depthStoreOp: "store" };
      first = false;
      const pass = encoder.beginRenderPass({
        colorAttachments: [{ view: host.pickTexture.createView(), clearValue: { r: 0, g: 0, b: 0, a: 0 }, loadOp: "clear", storeOp: "store" }],
        depthStencilAttachment: depth,
      });
      setViewport(pass, panel.viewport, this.canvas);
      renderer.encodePick(pass, panel, options);
      pass.end();
      const hit = await host.readPick(encoder, pixelX, pixelY, renderer);
      if (hit.kind === "analytic" || hit.occurrenceIndex >= 0) {
        // The read names a scene-wide occurrence; this asset's keys are local.
        const local = hit.occurrenceIndex - renderer.occurrenceBase;
        front = {
          ...hit,
          occurrenceKey: local >= 0 ? renderer.occurrenceKeys[local] ?? null : renderer.occurrenceKeys[0] ?? null,
          renderer,
          standIn: Boolean(renderer.standIn),
        };
      }
    }
    return front ?? { occurrenceIndex: -1, occurrenceKey: null, featureId: 0, kind: "empty", renderer: null, standIn: false };
  }

  gpuMemoryBytes() {
    let bytes = 0;
    for (const renderer of this.renderers) bytes += renderer.gpuMemoryBytes();
    bytes += this.tubes?.gpuMemoryBytes() || 0;
    // SB2-90: the shared geometry arena's unused space, held by the host.
    bytes += this.host.arenaSlackBytes();
    // Every renderer counts the shared depth and pick targets; count them once.
    return bytes - Math.max(0, this.renderers.length - 1) * this.canvas.width * this.canvas.height * 12;
  }

  /** `gpuMemoryBytes()` per asset (SB2-80); the shared depth and pick targets are counted once, on the host. */
  gpuMemoryBreakdown() {
    const assets = {};
    for (const [id, renderer] of this.assets) {
      const breakdown = renderer.gpuMemoryBreakdown();
      delete breakdown.targets;
      assets[id] = breakdown;
    }
    return { assets, targets: this.canvas.width * this.canvas.height * 12, arena: this.host.arenaStats() };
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

function writeLayerOffsets(renderer, options) {
  if (options?.layerOffsets) renderer.device.queue.writeBuffer(renderer.layerOffsetBuffer, 0, options.layerOffsets);
}

/** Whether `renderer` draws the highlight pass this frame: an analytic, single-copy board in X-ray. */
export function haloRuns(renderer, options) {
  return Boolean(options?.highlight && options.xray && !options.bodyOnly && renderer.analytic
    && renderer.stencil && renderer.occurrenceMatrices?.length === 1);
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
