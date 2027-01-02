import {
  CameraController,
  DEFAULT_NAVIGATION_SENSITIVITY,
  clampNavigationSensitivity,
} from "./camera.js";
import { compareGrid } from "./compare-grid.js";
import { PivotMarker } from "./pivot-marker.js";
import { BomViewer } from "./bom-viewer.js";
import {
  boardRole,
  boardSide,
  copperLayerColor,
  FINISH_COLORS,
  isOuterCopperLayer,
  innerCopperLayer,
  mergeBounds,
  mergePrimitivesByMaterial,
  pasteLayerIdFor,
  runtimeBounds,
  runtimeBoundsFromGltf,
} from "./bundle-geometry.js";
import {
  buildComponentFeatureGroups,
  isComponentHidden,
  planComponentVisibility,
  planXrayVisibility,
} from "./component-visibility.js";
import { componentPrefetchFits, componentRetryDue, noteComponentFailure } from "./component-retry.js";
import {
  applyIsolationPrefs,
  applyNetProbePrefs,
  applyRestorePrefs,
  applyShowBoard,
  boardBodyShown,
  forgetNetLayers,
  rememberNetLayers,
  settleBoardOverPartial,
  takeNetLayers,
} from "./visibility-prefs.js";
import { escapeHtml } from "./escape-html.js";
import { findNetByName } from "./net-emphasis.js";
import { hasCommandModifier, isTypingTarget } from "./key-target.js";
import { decodeComponentGlbBytes, decodeModelGlbBytes, terminateGltfDecodeWorker } from "./gltf-decode-client.js";
import { loadGltf } from "./gltf-loader.js";
import { modelSource } from "./model-source.js";
import { add, boundsCenter, boundsRadius, clamp, cross, mat4Multiply, scale } from "./math.js";
import {
  AXES, DEFAULT_MOVE_SNAP, axisAmount, canonicalPose, localAxes, moveDescriptor, moveTarget, normalizeMoveSnap, perpendicular,
  ringRotation, rotatePoseAbout, screenAngle, snapSteps, snapTo, translatePose,
} from "./move-gizmo.js";
import {
  boxOutside, frustumPlanes, IDENTITY, isIdentity, LOD_FULL, LOD_THRESHOLDS, projectToViewport, transformBounds, transformPoint,
} from "./occurrences.js";
import { primitiveGpuBytes, Renderer } from "./renderer.js";
import { PING_SECONDS } from "./highlight-pass.js";
import { SceneRenderer } from "./scene-renderer.js";
import { SchematicWorldRenderer } from "./schematic-world-renderer.js";
import { collectStackupViaData } from "./stackup-vias.js";
import { SvgDomSchematicRenderer } from "./svg-dom-schematic-renderer.js";
import { cameraRay, matrixRay, surfaceHit } from "./model-pick.js";
import { InsetViews, insetMatrix } from "./inset-view.js";
import { DEFAULT_GPU_BUDGET_BYTES, isSelectionEcho } from "./viewer-controllers.js";
import { COLORMAPS, DEFAULT_ANALYTIC_STYLE } from "./analytic-colormaps.js";
import { analyticWasmKey, analyticWasmUrl, DEFAULT_TOLERANCE_NM, openAnalyticPack } from "./analytic-pack.js";
import { BOARD_RECORD_KEY, CLIP_RECORD_KEY, isLoweringCached, isTier0Cached, readLowered } from "./analytic-lower-cache.js";
import { compiledWasm, globalHostedPack, GlobalLowerPool, lazyStoredPack } from "./analytic-lower-client.js";
import { AnalyticRenderer } from "./analytic-renderer.js";
import { analyticSceneManifest } from "./analytic-scene.js";
import { analyticBoardLooks, appearanceView, applyAppearance, boardFinishColor, noAppearance } from "./board-appearance.js";
import { analyticFeatureId, analyticOperationFeature, applyAnalyticOverlay, applyAnalyticStyle, applyAnalyticVectors, attachAnalyticPack, describeAnalyticHit, fieldAlongRay, netIdByName, operationSliceKey, reliefSlices, viaOperations } from "./analytic-board.js";
import { FieldRelief } from "./field-relief.js";
import { meshPortMembers } from "./mesh-view.js";
import { barrelsAtCopperFaces } from "./barrel-records.js";
import {
  assetLoadable, assetOccurrenceMatrix, boardTransition, bundleToBoardFromBounds, childWorldMatrix, drawnOccurrences,
  explodedWorldMatrix, STAND_INS, standInKind, standInMatrix,
} from "./system-placement.js";
import { harnessEntrySignature, harnessOverlayItems, harnessTubes, tubeColor } from "./harness-descriptor.js";
import { carryHarnesses, moveDeltas } from "./harness-carry.js";
import { LoadQueue } from "./load-queue.js";
import { sharedHold } from "./shared-geometry.js";
import { STRAND_SAMPLE_BUDGET, drawnTubes } from "./harness-strands.js";
import { advanceHarnessDrag, beginHarnessDrag, settleHarnessDrag } from "./harness-drag.js";
import { pickTube } from "./tube-pick.js";

const COPPER_TILE_GPU_BUDGET_BYTES = 512 * 1024 * 1024;
const COPPER_TILE_PREFETCH_MARGIN = 0.65;
// SB2-87: tiles stay loaded within this wider margin; beyond it they go after a while unused.
const COPPER_TILE_KEEP_MARGIN = 1.5;
const COPPER_TILE_IDLE_RELEASE_MS = 15000;
const TILE_SCHEDULER_INTERVAL_MS = 120;
const MAX_TILE_LOADS_PER_TICK = 12;
const INTERACTIVE_TILE_LOADS_PER_TICK = 48;
const COMPARE_REVEAL_DURATION_MS = 230;
/** Systems up to this many boards load all components at once; larger systems prioritize by screen size within GPU budget. */
const SMALL_SYSTEM_BOARDS = 6;
const MAX_CONCURRENT_COMPONENT_LOADS = 3;
/** Boards in a system that keep CPU-side lowered slice arrays hot; older boards release theirs to bound JS heap. */
const MAX_RETAINED_LOWERED_BOARDS = 2;

let viewerRoot = document;
let appEl;
let canvas;
let schematicCanvas;
let schematicDomLayer;
let schematicFlowOverlay;
let bomViewEl;
let statusEl;
let viewerKindEl;
let selectionEl;
let diagnosticsEl;
let sceneStatsEl;
let layersEl;
let searchControlsEl;
let viewControlsEl;
let fallbackEl;
let labelsEl;
let schematicLabelsEl;
let gizmo;
let navGizmoEl;
let pivotMarker;
let selectionCardEl;
let primaryHeadingEl;
let primaryDescriptionEl;
let stackupWorkspaceViewEl;
let modeSwitchEl;
let systemLabelsEl;
let moveGizmoEl;
let harnessOverlayEl;
let systemHelpEl;

const query = (selector) => viewerRoot.querySelector(selector);
const queryAll = (selector) => viewerRoot.querySelectorAll(selector);

function resolveDom(root = document) {
  viewerRoot = root;
  appEl = query("#app");
  canvas = query("#viewport");
  schematicCanvas = query("#schematic-viewport");
  schematicDomLayer = query("#schematic-dom-layer");
  schematicFlowOverlay = query("#schematic-flow-overlay");
  bomViewEl = query("#bom-view");
  statusEl = query("#status") || { set textContent(_value) {} };
  viewerKindEl = query("#viewer-kind") || { set textContent(_value) {} };
  selectionEl = query("#selection") || { set textContent(v) {} };
  diagnosticsEl = query("#diagnostics") || { set innerHTML(v) {} };
  sceneStatsEl = query("#scene-stats");
  layersEl = query("#layers");
  searchControlsEl = query("#search-controls");
  viewControlsEl = query("#view-controls");
  stackupWorkspaceViewEl = query("#stackup-workspace-view");
  fallbackEl = query("#fallback");
  labelsEl = query("#panel-labels");
  schematicLabelsEl = query("#schematic-labels");
  gizmo = query("#axis-gizmo");
  navGizmoEl = query("#nav-gizmo");
  pivotMarker = new PivotMarker(query("#pivot-marker"));
  selectionCardEl = query("#selection-card");
  primaryHeadingEl = query("#primary-heading");
  primaryDescriptionEl = query("#primary-description");
  modeSwitchEl = query("#mode-switch");
  systemLabelsEl = query("#system-labels");
  moveGizmoEl = query("#move-gizmo");
  harnessOverlayEl = query("#harness-overlay");
  systemHelpEl = query("#system-help");
  appEl.classList.add("workspace-pcb");
}

/** Board roles drawn per side, each of which can be hidden on its own. */
const SIDED_BOARD_ROLES = ["soldermask", "silkscreen", "paste"];
/** Each side's solder mask, silkscreen and paste, by their KiCad layer names. */
const BOARD_LAYERS = Object.freeze([
  { role: "soldermask", side: "front", name: "F.Mask" },
  { role: "soldermask", side: "back", name: "B.Mask" },
  { role: "silkscreen", side: "front", name: "F.SilkS" },
  { role: "silkscreen", side: "back", name: "B.SilkS" },
  { role: "paste", side: "front", name: "F.Paste" },
  { role: "paste", side: "back", name: "B.Paste" },
]);
const BOARD_LAYER_COLORS = { soldermask: "#1f6b45", silkscreen: "#f2f2f2", paste: "#a0a3a8" };

const NAVIGATION_SENSITIVITY_STORAGE_KEY = "prism.3d.navigationSensitivity";

function readStoredNavigationSensitivity() {
  try {
    const raw = globalThis.localStorage?.getItem(NAVIGATION_SENSITIVITY_STORAGE_KEY);
    if (raw == null) return DEFAULT_NAVIGATION_SENSITIVITY;
    return clampNavigationSensitivity(raw);
  } catch {
    return DEFAULT_NAVIGATION_SENSITIVITY;
  }
}

function writeStoredNavigationSensitivity(value) {
  try {
    globalThis.localStorage?.setItem(NAVIGATION_SENSITIVITY_STORAGE_KEY, String(value));
  } catch {
    // Storage may be unavailable in private browsing or headless contexts.
  }
}

function initialState() {
  return {
    workspace: "pcb",
    // A click selects what is under it unless a host tool owns clicks (setClickSelect).
    clickSelect: true,
    mode: "3d",
    activeNetId: 0,
    selectedFeatureId: 0,
    // The occurrence the selection belongs to (SB2-24); 0 in the one-board view.
    selectedOccurrence: 0,
    selectionAnchor: null,
    showBoard: true,
    showComponents: true,
    showPlaceholders: true,
    showVias: true,
    realisticColors: true,
    /** Previewed mask, silkscreen and finish; gone with the scene, never saved (board-appearance.js). */
    appearance: noAppearance(),
    // "role:side" keys of the solder mask, silkscreen and paste layers hidden.
    hiddenBoardLayers: [],
    isolateNet: false,
    /** User/view prefs restored after Esc; not overwritten by net-probe toggles. */
    savedShowBoard: true,
    savedShowComponents: true,
    /** Snapshot of showBoard taken when entering Isolate (I); restored on exit. */
    preIsolationShowBoard: null,
    /** The user turned the board on while only some copper layers were visible. */
    boardOverPartial: false,
    separation: 0,
    navigationSensitivity: readStoredNavigationSensitivity(),
    dragging: false,
    dragMode: "orbit",
    lastX: 0,
    lastY: 0,
    pointerStartX: 0,
    pointerStartY: 0,
    frameCpuMs: 0,
    frameCpuP95Ms: 0,
    frameIntervalMs: 0,
    frameIntervalP95Ms: 0,
    frameSamples: [],
    fps: 0,
    frames: 0,
    fpsAt: performance.now(),
    activeTab: "layers",
    selectedPageId: "",
    selectedSchematicFeature: null,
    schematicDragging: false,
    schematicLastX: 0,
    schematicLastY: 0,
    schematicStartX: 0,
    schematicStartY: 0,
  };
}

/**
 * One board of the viewer (SB2-31d): its bundle (topology, semantic geometry,
 * readiness, asset cache), its loaded scene and renderer, and the view state
 * that is per board: layer visibility, tile residency, highlighted and hidden sets.
 */
function createBoard(options = {}) {
  return {
    key: options.key ?? "board",
    topology: options.topology || window.__TOPOLOGY__ || {},
    semanticGeometry: options.semanticGeometry || window.__SEMANTIC_GEOMETRY__ || {},
    viewerReadiness: options.readiness || { stage: "semantic-ready", progress: 100 },
    assetCache: options.assetCache || null,
    deferComponents: Boolean(options.deferComponents),
    scene: initialScene(),
    renderer: null,
    compareLayers: new Set(),
    desiredCompareLayers: new Set(),
    visible3dLayers: new Set(),
    preIsolation3dLayers: null,
    preIsolationCompareLayers: null,
    /** The layers before Net layers, restored when the selection clears. */
    preNet3dLayers: null,
    preNetCompareLayers: null,
    /** Host-highlighted nets (Prism #305), emphasised alongside the active net. */
    highlightedNetIds: new Set(),
    hiddenComponents: new Set(),
    hiddenComponentRequest: null,
    loadedBytes: 0,
    triangles: 0,
    residentTileBytes: 0,
    residentTileGpuBytes: 0,
    residentTileTriangles: 0,
    tileLoads: 0,
    tileEvictions: 0,
    tileSchedulerMs: 0,
    lastTileScheduleAt: 0,
    visibleTileIds: new Set(),
    gpuBytes: 0,
    // Analytic pack state (an analytic bundle, V2a) and its generation.
    analytic: null,
    analyticSource: null,
    /** The bundle's stackup projection, or null. */
    stackup: null,
    analyticGeneration: 0,
    // System scene state: the host's asset for this board and its load lifecycle.
    asset: null,
    bundleUrl: "",
    loadState: "",
    abort: null,
  };
}

function initialScene() {
  return {
    manifest: null,
    manifestUrl: "",
    layers: [],
    copperLayers: [],
    nets: [],
    features: new Map(),
    tiles: new Map(),
    loaded: new Set(),
    loading: new Map(),
    failed: new Map(),
    residentTiles: new Map(),
    componentFeatures: new Map(),
    componentModelCounts: new Map(),
    // The component tier (SB2-26): idle → loading → loaded, failed on a load
    // error (IS-14, retried with bounded backoff), and back to idle when evicted.
    componentTier: "idle",
    componentFailures: 0,
    componentRetryAt: 0,
    componentEntries: [],
    componentsWantedAt: 0,
    componentEvictions: 0,
    componentEvictedBytes: 0,
    runtimeBounds: null,
    layerZOffsets: new Float32Array(256),
    layerZOffsetSignature: "",
  };
}

function initialCompareAnimation() {
  return {
    key: "",
    started: 0,
    from: new Map(),
    current: new Map(),
    fit: null, // the view that shows the whole grid: { focus, scale, aspect }
  };
}

function initialCompareTransition() {
  return {
    phase: "idle",
    previous: new Set(),
    target: new Set(),
    previousOffsets: new Map(),
    started: 0,
  };
}

function initialSchematicScene() {
  return {
    manifest: null,
    manifestUrl: "",
    pages: [],
    byId: new Map(),
    activeNetUid: "",
    visiblePages: [],
    fitted: false,
    rendererMode: new URLSearchParams(location.search).get("schematicRenderer") || "svg-dom",
    domFallbackReason: "",
  };
}

const state = initialState();
let board = createBoard();
// The system scene's state (mountSystemViewer), or null in the one-board view.
let system = null;
const compareAnimation = initialCompareAnimation();
const compareTransition = initialCompareTransition();
const schematicScene = initialSchematicScene();
let gizmoHits = [];
// Components unused this long (no occurrence at full detail) may be evicted over budget.
const COMPONENT_IDLE_EVICT_MS = 5000;
const INNER_IDLE_EVICT_MS = 3000;
const WALL_IDLE_EVICT_MS = 1000;
// SB2-81: inner copper a system board no longer needs is released after this long unused.
const INNER_COPPER_IDLE_RELEASE_MS = 5000;

let schematicRenderer;
let schematicDomRenderer;
let bomViewer;
let camera;
let panel;
let compareOffsets = new Map();
let lastFrame = performance.now();
let activeViewerToken = 0;
let animationFrameId = 0;
let selectionChangeCallback = null;
let viewStateChangeCallback = null;
let contextMenuCallback = null;
let viewStateChangeQueued = false;
let suppressSelectionChange = false;
// The selection the viewer last emitted (a click), until the host echoes it back.
let emittedSelection = null;
let viewerIsActive = () => true;
let cachedCanvasRect = null;
let canvasResizeObserver = null;
let visibilityObserver = null;
let lastGizmoSignature = "";
let lastHarnessOverlayKey = "";

function invalidateCanvasRect() {
  cachedCanvasRect = null;
  lastGizmoSignature = "";
  lastHarnessOverlayKey = "";
}

function canvasRect() {
  if (!cachedCanvasRect && canvas) cachedCanvasRect = canvas.getBoundingClientRect();
  return cachedCanvasRect;
}

function bindCanvasObservers(token) {
  canvasResizeObserver?.disconnect();
  visibilityObserver?.disconnect();
  canvasResizeObserver = null;
  visibilityObserver = null;
  cachedCanvasRect = null;
  lastGizmoSignature = "";
  lastHarnessOverlayKey = "";
  if (!canvas) return;
  if (typeof ResizeObserver === "function") {
    canvasResizeObserver = new ResizeObserver(() => invalidateCanvasRect());
    canvasResizeObserver.observe(canvas);
  }
  window.addEventListener("resize", invalidateCanvasRect, { passive: true });
  window.addEventListener("scroll", invalidateCanvasRect, { passive: true, capture: true });
  const hiddenHost = canvas.closest?.("[aria-hidden]");
  if (hiddenHost && typeof MutationObserver === "function") {
    visibilityObserver = new MutationObserver(() => {
      if (token === activeViewerToken && viewerIsActive()) {
        invalidateCanvasRect();
        scheduleFrame(token);
      }
    });
    visibilityObserver.observe(hiddenHost, { attributes: true, attributeFilter: ["aria-hidden", "class", "style"] });
  }
}
let legacyWorkspacesEnabled = true;

function buildNetDetails(topo) {
  const components = new Map((topo.components || []).map(c => [c.uid, c]));
  const details = {};
  for (const terminal of topo.terminals || []) {
    const netUid = terminal.net_uid;
    if (!netUid) continue;
    const component = components.get(terminal.component_uid) || {};
    const endpoint = {
      designator: terminal.designator || component.designator || "",
      pin: terminal.pin || "",
      value: component.value || "",
      pcb_pad_id: terminal.pcb_pad_id || "",
      pcb_pad_source_uid: terminal.pcb_pad_source_uid || ""
    };
    if (!details[netUid]) {
      details[netUid] = { terminals: [] };
    }
    const terminals = details[netUid].terminals;
    if (!terminals.some(t => t.designator === endpoint.designator && t.pin === endpoint.pin)) {
      terminals.push(endpoint);
    }
  }
  return details;
}

// A terminal's pad is the scene feature whose sourceUid is the pad's KiCad
// UUID. Older bundles only carry the pad object uid, which resolves through
// physical_objects when the board emitted pad objects.
function findTerminalPadFeatureId(terminal, b = board) {
  if (!terminal || !b.scene?.features) return 0;
  let uuid = terminal.pcb_pad_source_uid || "";
  if (!uuid && terminal.pcb_pad_id) {
    const obj = (b.topology?.physical_objects || []).find(o => o.uid === terminal.pcb_pad_id);
    uuid = obj?.source_ids?.[0] || "";
  }
  if (!uuid) return 0;
  for (const [id, feat] of b.scene.features.entries()) {
    if (feat.sourceUid === uuid && feat.kind === "pad") return id;
  }
  return 0;
}

function findTopologyComponent(designator, b = board) {
  if (!designator || !b.topology || !b.topology.components) return null;
  return b.topology.components.find(c => c.designator === designator);
}

function resetObject(target, source) {
  for (const key of Object.keys(target)) delete target[key];
  Object.assign(target, source);
}

function disposeRuntimeResources() {
  if (animationFrameId) {
    cancelAnimationFrame(animationFrameId);
    animationFrameId = 0;
  }
  canvasResizeObserver?.disconnect();
  visibilityObserver?.disconnect();
  canvasResizeObserver = null;
  visibilityObserver = null;
  cachedCanvasRect = null;
  lastGizmoSignature = "";
  lastHarnessOverlayKey = "";
  window.removeEventListener("resize", invalidateCanvasRect);
  window.removeEventListener("scroll", invalidateCanvasRect, true);
  window.removeEventListener("keydown", handleKey);
  if (system) {
    system.abort?.abort();
    system.loads?.cancel();
    for (const b of system.boards.values()) {
      b.abort?.abort();
      releaseAnalytic(b);
    }
    system.scene.dispose();
    system = null;
    // The focused board may have been one of the scene's assets, now disposed with it.
    board.renderer = null;
  }
  releaseAnalytic();
  GlobalLowerPool.retireShared();
  terminateGltfDecodeWorker();
  board.renderer?.dispose?.();
  board.renderer = null;
  schematicRenderer = null;
  schematicDomRenderer?.dispose?.();
  schematicDomRenderer = null;
  bomViewer = null;
  selectionChangeCallback = null;
  viewerIsActive = () => true;
  legacyWorkspacesEnabled = true;
}

function beginViewerSession() {
  activeViewerToken += 1;
  disposeRuntimeResources();
  resetObject(state, initialState());
  board = createBoard();
  resetObject(compareAnimation, initialCompareAnimation());
  resetObject(compareTransition, initialCompareTransition());
  resetObject(schematicScene, initialSchematicScene());
  gizmoHits = [];
  gizmoHover = null;
  gizmoSphereHover = false;
  gizmoDragging = false;
  lastGizmoAzimuth = NaN;
  lastGizmoPolar = NaN;
  lastGizmoKey = "";
  lastFrameInputs = null;
  lastRender.at = 0;
  lastRender.movedAt = 0;
  lastRender.interactive = false;
  lastRender.key = "";
  camera = null;
  panel = null;
  compareOffsets = new Map();
  lastFrame = performance.now();
  return activeViewerToken;
}

function disposeViewerSession(token) {
  if (token !== activeViewerToken) return;
  activeViewerToken += 1;
  disposeRuntimeResources();
}

function scheduleFrame(token) {
  if (token !== activeViewerToken || animationFrameId) return;
  animationFrameId = requestAnimationFrame((now) => {
    animationFrameId = 0;
    frame(now, token);
  });
}

function viewerSessionActive(token) {
  return token === activeViewerToken;
}

export async function mountStandaloneViewer(options = {}) {
  const token = beginViewerSession();
  const performanceTimings = {};
  board.topology = options.topology || window.__TOPOLOGY__ || {};
  if (board.topology && !board.topology.net_details) {
    board.topology.net_details = buildNetDetails(board.topology);
  }
  board.semanticGeometry = options.semanticGeometry || window.__SEMANTIC_GEOMETRY__ || {};
  board.viewerReadiness = options.readiness || board.semanticGeometry.readiness || {
    stage: "semantic-ready",
    progress: 100,
  };
  selectionChangeCallback = typeof options.onSelectionChange === "function"
    ? options.onSelectionChange
    : null;
  contextMenuCallback = typeof options.onContextMenu === "function" ? options.onContextMenu : null;
  viewStateChangeCallback = typeof options.onViewStateChange === "function"
    ? options.onViewStateChange
    : null;
  viewerIsActive = typeof options.isActive === "function" ? options.isActive : () => true;
  legacyWorkspacesEnabled = options.workspaceScope !== "3d";
  board.assetCache = options.assetCache || null;
  state.gpuBudgetBytes = DEFAULT_GPU_BUDGET_BYTES;
  resolveDom(options.root || document);
  if (!appEl || !canvas) throw new Error("Semantic viewer shell is missing required DOM nodes");
  await boot(token, performanceTimings, options.onPerformanceEvent);
  // The board scene port (AC-30): BoardModeController in viewer-controllers.js drives it.
  return {
    performance: performanceTimings,
    ...sharedPortMembers(token),
    // The camera's resting place, to restore a view later: { focus, azimuth, polar, distance, orthoScale }.
    cameraState() {
      if (!camera) return null;
      return { focus: [...camera.targetFocus], azimuth: camera.targetAzimuth, polar: camera.targetPolar, distance: camera.targetDistance, orthoScale: camera.targetOrthoScale };
    },
    setCameraState(view) {
      if (!camera || !view || !Array.isArray(view.focus) || view.focus.length !== 3) return false;
      const values = [...view.focus, view.azimuth, view.polar, view.distance, view.orthoScale].map(Number);
      if (!values.every(Number.isFinite)) return false;
      [camera.targetFocus, camera.targetAzimuth, camera.targetPolar, camera.targetDistance, camera.targetOrthoScale] = [values.slice(0, 3), ...values.slice(3)];
      camera.snap();
      board.renderer?.invalidate?.();
      return true;
    },
    // Simulation meshes over the board (mesh-view.js).
    ...meshPortMembers({
      renderer: () => (viewerSessionActive(token) ? board.renderer : null),
      visibleLayers: () => (state.mode === "3d" ? board.visible3dLayers : null),
      layerOffsets: () => stackupOffsets(),
      worldRay: worldRayAt,
      frame: (bounds) => camera?.frame(bounds),
      project: (world) => projectBoardPoint(world, IDENTITY),
    }),
    selectOccurrence: selectOccurrenceByKey,
    setHighlightedNetIds(ids) {
      board.highlightedNetIds = ids;
      board.renderer?.setEmphasizedNetIds(ids);
    },
    resize() {
      board.renderer?.resize();
      schematicRenderer?.resize();
      if (state.workspace === "pcb" && state.mode === "layer") {
        activatePcbLayerMode();
      }
    },
    setWorkspace(workspace) {
      const nextWorkspace = workspace === "stackup" ? "stackup" : "pcb";
      if (state.workspace !== nextWorkspace) switchWorkspace(nextWorkspace);
    },
    setHiddenComponents: applyHiddenComponents,
    getComponentReferences() {
      return [...board.scene.componentFeatures.keys()];
    },
    // Analytic spike: copper from a kicad_monkey materialization pack (analytic-board.js).
    async loadAnalyticPack(bytes, options = {}) {
      if (!board.renderer) return null;
      const releaseStarted = performance.now();
      releaseAnalytic();
      const releaseMs = Math.round(performance.now() - releaseStarted);
      // Lowering is asynchronous (a worker): a newer load or an unload while it
      // runs wins, and this one's pack is dropped instead of attached.
      const generation = ++board.analyticGeneration;
      const attached = await attachAnalyticPack({
        renderer: board.renderer,
        layers: board.scene.layers,
        colorFor: (layer) => {
          const color = copperColor(layer, board);
          return color.length >= 4 ? color.slice(0, 4) : [...color, 1];
        },
        bytes,
        wasm: options.wasm,
        toleranceNm: options.toleranceNm,
        nets: board.scene.manifest?.nets,
        features: board.scene.manifest?.objectFeatures,
        boardZOffsetMm: board.scene.manifest?.boardZOffsetMm,
      });
      if (generation !== board.analyticGeneration || !board.renderer) {
        attached.analytic.destroy();
        attached.pack.free();
        return null;
      }
      const attachStarted = performance.now();
      board.renderer.setAnalytic(attached.analytic);
      attached.timings.attach = Math.round(performance.now() - attachStarted);
      board.analytic = attached;
      applyVias(board);
      board.analytic.timings = { release: releaseMs, ...board.analytic.timings };
      return analyticStats();
    },
    setAnalyticOverlay(overlay) {
      if (!board.analytic) return null;
      const applied = applyAnalyticOverlay(board.analytic, overlay);
      // A relief shows the overlay: raise the new one.
      if (board.reliefOptions) applyRelief(false);
      return applied;
    },
    // The overlay as a relief over one copper layer ({ sliceKey?, heightShare? }), in place of the
    // board; null returns to the board. Returns { sliceKey, slices } (the layers it can raise) or null.
    setAnalyticRelief(options) {
      board.reliefOptions = options || null;
      return applyRelief(true);
    },
    // Arrows of a vector result on the copper: { quantity, units, x, y } field grids, or null.
    setAnalyticVectors(vectors) {
      if (!board.analytic) return null;
      return applyAnalyticVectors(board.analytic, vectors);
    },
    // How result overlays look: colormaps and arrows (see DEFAULT_ANALYTIC_STYLE).
    setAnalyticStyle(style) {
      if (!board.analytic) return null;
      return applyAnalyticStyle(board.analytic, style);
    },
    // The named colormaps' hex stops and the default style, for hosts' legends and pickers.
    analyticColormaps() {
      return { colormaps: COLORMAPS, defaults: DEFAULT_ANALYTIC_STYLE };
    },
    // The field under a client point without a GPU pick: the first visible copper slice along the
    // view ray with a value there. Cheap enough for every pointer move; it can't tell a via barrel
    // from the copper around it, which `analyticAt` (exact, but a GPU round trip) can.
    // Whether a click selects what is under it (on by default); hosts turn it off while a tool owns clicks.
    setClickSelect(enabled) {
      state.clickSelect = enabled !== false;
    },
    analyticProbe(clientX, clientY) {
      if (!board.analytic?.overlay || board.analytic.overlay.kind === "operation_values") return null;
      const ray = worldRayAt(clientX, clientY);
      if (!ray) return null;
      const layers = state.mode === "3d" ? board.visible3dLayers : null;
      const field = fieldAlongRay(board.analytic, ray, stackupOffsets(), null, layers, 1);
      if (!field) return null;
      const { quantity, units } = board.analytic.overlay;
      return { value: field.value, quantity, units, sliceKey: field.sliceKey, boardMm: field.boardMm, world: field.world, marker: surfaceMarker(field.world) };
    },
    async analyticAt(clientX, clientY) {
      if (!board.analytic) return null;
      const hit = await pickHitAt(clientX, clientY);
      if (hit?.kind !== "analytic") return null;
      const ray = worldRayAt(clientX, clientY);
      if (!ray || board.analytic.overlay?.kind === "operation_values") return describeAnalyticHit(board.analytic, hit.operationIndex);
      // The slice the pick hit, so copper in front is read, not a plane behind it.
      const offsets = stackupOffsets();
      const picked = operationSliceKey(board.analytic.pack.header, hit.operationIndex);
      const field = (picked && fieldAlongRay(board.analytic, ray, offsets, picked)) || fieldAlongRay(board.analytic, ray, offsets);
      const described = await describeAnalyticHit(board.analytic, hit.operationIndex, field);
      return field ? { ...described, marker: surfaceMarker(field.world) } : described;
    },
    analyticStats,
    unloadAnalyticPack() {
      board.analyticGeneration += 1;
      releaseAnalytic();
    },
    // Force a level of detail on every occurrence (0 full, 1 board, 2 body, 3 box), or null for automatic.
    setLodOverride(lod) {
      board.renderer?.setLodOverride(lod);
    },
    // Where a component's centre appears on screen (client px), or null.
    projectComponent(reference) {
      return projectComponentCenter(board, reference, (local) => projectBoardPoint(local, IDENTITY));
    },
    // Where a board-local runtime point (metres) appears on screen (client px), or null.
    projectPoint(point) {
      return projectBoardPoint(point, IDENTITY);
    },
    setViewMode,
    // IN-60/IN-61: inset views through cameras of their own.
    renderInset: renderInsetView,
    insetReady: insetViewReady,
    releaseInset(key) {
      insetViews.release(key);
    },
    insetBoard: () => ({ scene: board.scene, topology: board.topology }),
    onSceneChange(listener) {
      insetListeners.add(listener);
      return () => insetListeners.delete(listener);
    },
    insetStats() {
      return { ...insetStats, views: insetViews.size, targets: [insetGpu.width, insetGpu.height] };
    },
    insetSettings(settings) {
      Object.assign(insetSettings, settings || {});
      return { ...insetSettings };
    },
    /** Resolves when the GPU has finished everything submitted so far. */
    gpuIdle() {
      return board.renderer?.device.queue.onSubmittedWorkDone() ?? Promise.resolve();
    },
    dispose() {
      releaseInsets();
      disposeViewerSession(token);
    },
  };
}

/** The analytic pack drawn on the board, as `analyticStats()` reports it; null without one. */
function analyticStats() {
  const analytic = board.analytic;
  if (!analytic) return null;
  return { operations: analytic.operations, lowerMs: analytic.lowerMs, timings: analytic.timings, zOffset: analytic.zOffset, unmatched: analytic.unmatched, ...analytic.analytic.stats() };
}

/**
 * Raise the overlay's field over the chosen layer (board.reliefOptions), or
 * put the board back. The layer defaults to the one with the most copper.
 */
function applyRelief(frame) {
  const renderer = board.renderer;
  if (!renderer) return null;
  const options = board.reliefOptions;
  const overlay = board.analytic?.overlay;
  if (!options || !overlay || overlay.kind === "operation_values") {
    const shown = renderer.relief?.ready;
    renderer.relief?.release();
    if (shown && frame) camera.frame(sceneRuntimeBounds());
    renderer.invalidate?.();
    return null;
  }
  const slices = reliefSlices(board.analytic).sort((a, b) => b.cells - a.cells);
  const chosen = slices.find((item) => item.key === options.sliceKey) || slices[0];
  if (!chosen) {
    renderer.relief?.release();
    renderer.invalidate?.();
    return { sliceKey: null, slices: [] };
  }
  renderer.relief ??= new FieldRelief(board.analytic.analytic);
  renderer.relief.build(chosen.slice, {
    range: overlay.range,
    netId: netIdByName(board.scene.manifest?.nets, overlay.net),
    heightShare: options.heightShare,
  });
  if (frame) camera.frame(renderer.relief.worldBounds());
  renderer.invalidate?.();
  return { sliceKey: chosen.key, slices: slices.map((item) => ({ key: item.key, layerId: item.layerId, cells: item.cells })) };
}

async function fetchAssetBytes(url, b = board) {
  // In a system scene, occurrences of one board share each download; each gets
  // its own copy, as a pack is handed to a worker.
  if (system?.boards.get(b.key) === b) return (await sharedDownload(url, b)).slice();
  return fetchAssetBytesOnce(url, b);
}

function sharedDownload(url, b) {
  let download = system.downloads.get(url);
  if (!download) {
    const signal = system.abort?.signal;
    download = fetchAssetBytesOnce(url, b, signal);
    system.downloads.set(url, download);
    download.then(() => system?.downloads.delete(url), () => system?.downloads.delete(url));
  }
  return download;
}

async function fetchAssetBytesOnce(url, b, signal = b?.abort?.signal) {
  const cached = assetFetcher(b, signal);
  if (cached) return new Uint8Array(await cached(url));
  const response = await fetch(url, { cache: "default", signal });
  if (!response.ok) throw new Error(`Failed to load ${url}: ${response.status}`);
  return new Uint8Array(await response.arrayBuffer());
}

/** Isolated loader so `openAnalyticSource`'s fetched `bytes` is never captured in V8's closure context. */
function makePackByteLoader(packUrl, b, wasmUrl) {
  let inFlight = null;
  return () => {
    if (!inFlight) {
      void compiledWasm(wasmUrl);
      inFlight = fetchAssetBytes(packUrl, b)
        .then((fetched) => {
          b.loadedBytes += fetched.byteLength;
          return fetched;
        })
        .finally(() => { inFlight = null; });
    }
    return inFlight;
  };
}

/**
 * V2a (ADR amendment V2 §2.1): open an analytic bundle's pack and build the
 * board scene from its header and the stackup. The pack stays open, in a
 * worker, on `b.analyticSource` for the board's attach.
 */
async function openAnalyticSource(b, token, performanceTimings) {
  const drawn = system && systemBoards().find((other) => other !== b && other.bundleUrl === b.bundleUrl && other.analytic);
  if (drawn) {
    const { pack, stackup } = drawn.analytic;
    b.analyticSource = {
      bytes: null,
      pack: pack.again(),
      stackup,
      pool: null,
      globalPool: GlobalLowerPool.shared(),
      packKey: b.semanticGeometry?.cache_key || "",
      ensureBytes: null,
      cachedClip: drawn.analytic.clipMask || null,
      attaching: false,
      copyOf: drawn.analytic,
    };
    b.stackup = stackup;
    b.scene.manifest = analyticSceneManifest(pack.header, stackup);
    return true;
  }
  const assets = b.semanticGeometry.assets || {};
  if (!assets.analytic_pack) throw new Error("The analytic bundle names no pack");
  const cacheKey = b.semanticGeometry.cache_key || "";
  const cacheIdentity = b.assetCache && cacheKey
    ? { cacheKey, wasmKey: analyticWasmKey(), toleranceNm: DEFAULT_TOLERANCE_NM }
    : null;
  const stackupPromise = assets.stackup ? fetchJson(assets.stackup, b).catch(() => null) : Promise.resolve(null);
  const wasmUrl = analyticWasmUrl();
  const packKey = cacheKey || assets.analytic_pack;
  const globalPool = GlobalLowerPool.shared();
  const ensureBytes = makePackByteLoader(assets.analytic_pack, b, wasmUrl);
  let started = performance.now();
  // Check OPFS Tier 0 record BEFORE fetching board.kmpack or spawning any worker.
  const cachedHits = cacheIdentity
    ? await readLowered(b.assetCache, cacheIdentity, [BOARD_RECORD_KEY, CLIP_RECORD_KEY])
    : new Map();
  const cachedRecord = cachedHits.get(BOARD_RECORD_KEY) || null;
  const cachedClip = cachedHits.get(CLIP_RECORD_KEY) || null;
  const tier0Ok = cachedRecord && cacheIdentity
    ? (await isTier0Cached(b.assetCache, cacheIdentity)) || (await isLoweringCached(b.assetCache, cacheIdentity))
    : false;
  if (tier0Ok && cachedRecord) {
    const stackup = await stackupPromise;
    performanceTimings.analytic_pack_fetch_ms = 0;
    performanceTimings.analytic_pack_bytes = 0;
    performanceTimings.analytic_lowering_cached = true;
    performanceTimings.analytic_pack_from_cache = true;
    performanceTimings.analytic_pack_open_ms = performance.now() - started;
    performanceTimings.analytic_pack_hosted = true;
    if (!viewerSessionActive(token) || b.abort?.signal?.aborted) return false;
    const pack = lazyStoredPack(cachedRecord, async () => {
      const fetched = await ensureBytes();
      if (globalPool) {
        const header = await globalPool.header(packKey, fetched, wasmUrl);
        if (header) return globalHostedPack(globalPool, packKey, ensureBytes, header, wasmUrl);
      }
      return openAnalyticPack(fetched);
    });
    b.analyticSource = {
      bytes: null, pack: sharedHold(pack), stackup, pool: null, globalPool, packKey, ensureBytes, cachedClip, attaching: false, copyOf: null,
    };
    b.stackup = stackup;
    b.scene.manifest = analyticSceneManifest(pack.header, stackup);
    return true;
  }
  const [bytes, stackup] = await Promise.all([ensureBytes(), stackupPromise]);
  performanceTimings.analytic_pack_fetch_ms = performance.now() - started;
  performanceTimings.analytic_pack_bytes = bytes.byteLength;
  if (!viewerSessionActive(token) || b.abort?.signal?.aborted) return false;
  performanceTimings.analytic_lowering_cached = false;
  started = performance.now();
  const header = globalPool ? await globalPool.header(packKey, bytes, wasmUrl) : null;
  const pack = header
    ? globalHostedPack(globalPool, packKey, ensureBytes, header, wasmUrl)
    : await openAnalyticPack(bytes);
  performanceTimings.analytic_pack_from_cache = false;
  performanceTimings.analytic_pack_open_ms = performance.now() - started;
  performanceTimings.analytic_pack_hosted = Boolean(pack.hosted);
  if (!viewerSessionActive(token) || b.abort?.signal?.aborted) {
    pack.free();
    return false;
  }
  b.analyticSource = {
    bytes, pack: sharedHold(pack), stackup, pool: null, globalPool, packKey, ensureBytes, cachedClip, attaching: false, copyOf: null,
  };
  b.stackup = stackup;
  b.scene.manifest = analyticSceneManifest(pack.header, stackup);
  return true;
}

/** Top-level helper so `colorFor` never captures `loadAnalyticBoard`'s `source.bytes` in V8's closure context. */
function makeCopperColorFor(b) {
  return (layer) => {
    const color = copperColor(layer, b);
    return color.length >= 4 ? color.slice(0, 4) : [...color, 1];
  };
}

/**
 * V2a: draw an analytic bundle's board, every slice at once: the board shows
 * whole, never layer by layer. Lowered slices are cached by the bundle's key,
 * so a board opened again lowers nothing. Resolves to the board's runtime
 * bounds once it is attached.
 */
async function loadAnalyticBoard(token, b, performanceTimings) {
  const source = b.analyticSource;
  const generation = ++b.analyticGeneration;
  // No mesh board carries the mask and silkscreen looks: they come from the stackup.
  b.renderer.stackupLooks = analyticBoardLooks(b.stackup, state.appearance);
  const cacheKey = b.semanticGeometry.cache_key || "";
  const common = {
    renderer: b.renderer,
    layers: b.scene.layers,
    colorFor: makeCopperColorFor(b),
    bytes: source.bytes,
    pack: source.pack,
    nets: b.scene.nets,
    cache: b.assetCache && cacheKey ? { store: b.assetCache, cacheKey } : null,
    pool: source.pool,
    globalPool: source.globalPool,
    packKey: source.packKey,
    ensureBytes: source.ensureBytes,
    cachedClip: source.cachedClip,
    copyOf: source.copyOf,
  };
  const started = performance.now();
  let full;
  source.attaching = true;
  try {
    full = await attachAnalyticPack(common);
  } catch (error) {
    source.attaching = false;
    disposeAnalyticSource(b, source);
    throw error;
  }
  source.attaching = false;
  // The host worker stays for the pack; the rest of the pool goes once its
  // cache writes have settled, written or not.
  const pool = source.pool;
  if (pool && full.pack.hosted) {
    const release = () => pool.release();
    void full.cacheWrites.then(release, release);
  } else pool?.close();
  source.pool = null;
  // Attached: the pack is the board's now, and the fetched bytes are not needed.
  if (b.analyticSource === source) b.analyticSource = null;
  if (generation !== b.analyticGeneration || !viewerSessionActive(token) || !b.renderer || b.abort?.signal?.aborted) {
    full.analytic.destroy();
    full.pack.free();
    return null;
  }
  b.renderer.setAnalytic(full.analytic);
  full.stackup = source.stackup;
  b.analytic = full;
  applyVias(b);
  full.analytic.onInnerSlices = () => innerCopperArrived(b);
  if (system) {
    // Slices are already uploaded to GPU and snapshotted for OPFS writes: trim CPU arrays immediately.
    touchLoweredLru(b);
  }
  // Isolated before the copper arrived: only now are the net's layers known.
  if (state.isolateNet) applyNetIsolationLayers();
  performanceTimings.analytic_board_ms = performance.now() - started;
  performanceTimings.analytic_board = full.timings;
  return runtimeBoundsFromGltf(b.scene.manifest.bbox);
}

/**
 * Free a pack that was opened but never attached (a failed or abandoned load).
 * An attach under way keeps its workers: it frees the pack itself when it
 * finds its board gone.
 */
function disposeAnalyticSource(b = board, source = b.analyticSource) {
  if (!source) return;
  if (b.analyticSource === source) b.analyticSource = null;
  if (source.attaching) return;
  source.pool?.close();
  source.pool = null;
  source.pack?.free();
}

function releaseAnalytic(b = board) {
  if (system?.loweredLru) system.loweredLru.delete(b);
  disposeAnalyticSource(b);
  b.renderer?.relief?.destroy();
  if (b.renderer) b.renderer.relief = null;
  b.renderer?.setAnalytic(null);
  b.analytic?.pack.free();
  b.analytic = null;
  // Net → part references were read from this pack's bindings.
  b.netPartCache = null;
  b.xrayKey = null;
}

/** Retain CPU lowered slice arrays on at most MAX_RETAINED_LOWERED_BOARDS boards in a system. */
function touchLoweredLru(b) {
  if (!system || !b?.analytic) return;
  const lru = system.loweredLru;
  lru.delete(b);
  lru.add(b);
  for (const old of lru) {
    if (lru.size <= MAX_RETAINED_LOWERED_BOARDS) break;
    if (old === b) continue;
    lru.delete(old);
    old.analytic?.releaseLowered?.();
  }
}

// ----- system scene (SB3b) -----------------------------------------------------
//
// The 3D tab with several boards (D-P2-25). Each board asset (one bundle) loads
// into its own renderer of a SceneRenderer and draws at its occurrence's
// matrix; occurrences without geometry draw as stand-in boxes. `board` is the
// board the selection belongs to, so everything the 3D tab does to "the board"
// (inspect, probe a net, frame, isolate) works on it unchanged, while the
// frame, picks, components and net emphasis run over every board. Each
// placement shows its own copper layers (D-P2-26).

const SYSTEM_SCENE_SCHEMA = "prism.system_scene.a0";

// Catalog models on bodies and parts: a proxy box while the GLB loads (or
// after it failed), and the GLB's own STEP frame once it is in.
const MODEL_PROXY_ID = "model-proxy";
const HOUSING_PROXY_RGBA = [0.42, 0.45, 0.5, 1];
// Geometer's GLBs keep the STEP's axes (z up) in metres; the loader reads glTF's
// y-up as z-up ((x, y, z) → (x, −z, y)). This undoes both: loader space → STEP mm.
const GLB_TO_STEP_MM = Object.freeze([1000, 0, 0, 0, 0, 0, -1000, 0, 0, 1000, 0, 0, 0, 0, 0, 1]);

/** Loaded boards of the system scene; empty in the one-board view. */
function systemBoards() {
  return system ? [...system.boards.values()].filter((b) => b.renderer && b.loadState === "loaded") : [];
}

export async function mountSystemViewer(options = {}) {
  const token = beginViewerSession();
  selectionChangeCallback = typeof options.onSelectionChange === "function" ? options.onSelectionChange : null;
  contextMenuCallback = typeof options.onContextMenu === "function" ? options.onContextMenu : null;
  viewStateChangeCallback = typeof options.onViewStateChange === "function" ? options.onViewStateChange : null;
  viewerIsActive = typeof options.isActive === "function" ? options.isActive : () => true;
  legacyWorkspacesEnabled = false;
  state.gpuBudgetBytes = DEFAULT_GPU_BUDGET_BYTES;
  resolveDom(options.root || document);
  if (!appEl || !canvas) throw new Error("Semantic viewer shell is missing required DOM nodes");
  if (typeof options.loadBundle !== "function") throw new Error("A system scene needs a bundle loader");
  const scene = await SceneRenderer.create(canvas);
  if (!viewerSessionActive(token)) {
    scene.dispose();
    return null;
  }
  // Every board draws analytic: compile its pipelines once while the bundles load.
  void AnalyticRenderer.prewarm(scene.host);
  system = {
    scene,
    abort: new AbortController(),
    loadBundle: options.loadBundle,
    loads: new LoadQueue(),
    componentDecodes: new Map(),
    onEmphasis: typeof options.onEmphasis === "function" ? options.onEmphasis : null,
    onMove: typeof options.onMove === "function" ? options.onMove : null,
    onHarness: typeof options.onHarness === "function" ? options.onHarness : null,
    onModelError: typeof options.onModelError === "function" ? options.onModelError : null,
    // The host's descriptor; `descriptor` is what is shown (with an unsaved move preview).
    baseDescriptor: null,
    descriptor: null,
    move: initialMove(),
    gizmo: null,
    // The Route tool: on only while the host runs it. `move.allowed` still gates dragging.
    routeMode: false,
    // Harnesses from the descriptor, in world mm (the host sends ready polylines).
    showHarnesses: true,
    harnesses: [],
    harnessTubes: [],
    // The tubes of each harness as last drawn, and what they were drawn from.
    drawnHarnesses: new Map(),
    harnessOrder: [],
    harnessMoved: "",
    harnessEmphasis: null,
    // The press/drag in flight, and whether the last click was on a harness.
    harnessDrag: null,
    harnessClicked: false,
    harnessOverlay: { signature: "", items: [] },
    harnessOverlayDirty: false,
    inputsVersion: 0,
    tiersCheckedAt: 0,
    lastSelectedOccIdx: -2,
    cachedXray: false,
    cachedLitKey: "",
    loweredLru: new Set(),
    // A selected stand-in board (it has no board of its own), or null.
    standInKey: null,
    // A selected body or part drawn from a catalog model, or null.
    bodyKey: null,
    showLabels: true,
    // The assembly explode, 0 (assembled) to 1: each occurrence's `explode` moves it.
    explode: 0,
    boards: new Map(),
    // Catalog models by glbKey, `{ state: "loading" | "ready" | "failed" }`.
    models: new Map(),
    // Asset downloads in flight by URL: occurrences of one board share one.
    downloads: new Map(),
    groups: new Map(),
    placed: [],
    placements: new Map(),
    // Placement path → copper layer ids that placement hides.
    hiddenLayers: new Map(),
    // Placement path → the layers it hid before Net layers.
    preNetHiddenLayers: new Map(),
    // Placement path → its stackup separation, 0…1 (SB2-31f).
    separation: new Map(),
    bounds: null,
    framed: false,
    snapped: false,
    boardSelected: false,
    inputs: new Map(),
    emphasisSets: [],
    emphasisBounds: new Map(),
    emphasisReport: null,
  };
  // No board is selected yet: an empty one stands in until a pick picks one.
  board = createBoard({ key: "" });
  camera = new CameraController([-0.1, -0.1, -0.01, 0.1, 0.1, 0.01]);
  camera.setNavigationSensitivity(state.navigationSensitivity);
  renderControls();
  bindInteractions();
  bindPanelTabs();
  bindGizmoInteraction();
  bindHarnessOverlay();
  bindCanvasObservers(token);
  statusEl.textContent = "System scene";
  scheduleFrame(token);
  // The system scene port (AC-30): SystemModeController in viewer-controllers.js drives it.
  return {
    ...sharedPortMembers(token),
    focusPlacement,
    selectBoardContext,
    setEmphasisSets,
    setSystemScene,
    frameNetEmphasis,
    frameAll,
    setMoveAllowed,
    setMoveMode,
    setMoveSpace,
    setRouteMode,
    setHarnessEmphasis,
    previewPose,
    cancelMove,
    getMoveState: () => (system ? moveState() : null),
    setAssemblyExplode,
    setMoveSnap,
    pickSurfaceAt,
    setLabelsVisible,
    setHelpVisible: setSystemHelpVisible,
    isHelpVisible: () => Boolean(systemHelpEl && !systemHelpEl.hidden),
    frameBoard,
    frameParts,
    resize() {
      invalidateCanvasRect();
      system?.scene.resize();
      if (viewerIsActive()) scheduleFrame(token);
    },
    wake() {
      invalidateCanvasRect();
      system?.loads?.resume();
      scheduleFrame(token);
    },
    setLodOverride(lod) {
      for (const b of systemBoards()) b.renderer.setLodOverride(lod);
    },
    /** Look along a world axis from its + side (or its − side), framing the scene. */
    viewAxis(axis, opposite = false) {
      if (!system || !["x", "y", "z"].includes(axis)) return;
      camera.setAxis(axis, Boolean(opposite));
      if (system.bounds) camera.frame(system.bounds);
    },
    projectPoint(point, occurrenceKey) {
      return projectPlacementPoint(point, occurrenceKey);
    },
    projectComponent(reference, occurrenceKey) {
      const item = system?.placements.get(String(occurrenceKey));
      if (!item?.board) return null;
      return projectComponentCenter(item.board, reference, (local) => projectPlacementPoint(local, occurrenceKey));
    },
    dispose() {
      disposeViewerSession(token);
    },
  };
}

/**
 * Show a `prism.system_scene.a0` descriptor (CONTRACTS_P2 §20). Boards already
 * loaded are kept; newly ready ones start loading.
 */
function setSystemScene(descriptor) {
  if (!system) return;
  if (descriptor?.schema !== SYSTEM_SCENE_SCHEMA) {
    throw new Error(`Unsupported system scene schema: ${descriptor?.schema || "missing"}`);
  }
  system.baseDescriptor = descriptor;
  // Harnesses are ready polylines in world mm: the host owns the route maths (4c).
  system.harnesses = Array.isArray(descriptor.harnesses) ? descriptor.harnesses : [];
  system.showHarnesses = descriptor.showHarnesses !== false;
  // A preview the host has now saved is simply the new state; any other survives re-reads.
  const target = system.move.target
    ? (descriptor.occurrences || []).find((item) => item.path === system.move.target)
    : null;
  if (!target) {
    system.move.drag = null;
    system.move.preview = null;
    system.move.target = null;
  } else if (!system.move.drag && samePose(system.move.preview, target.pose)) system.move.preview = null;
  system.descriptor = shownDescriptor();
  const live = new Set();
  for (const asset of descriptor.assets || []) {
    live.add(asset.assetId);
    const known = system.boards.get(asset.assetId);
    const transition = boardTransition(known, asset);
    if (transition !== "create") {
      known.asset = asset;
      // A staged bundle that became ready at the same URL loads now (retro D5).
      if (transition === "load") void loadSystemBoard(known, activeViewerToken);
      continue;
    }
    if (known) dropSystemBoard(asset.assetId);
    const b = createBoard({ key: asset.assetId, topology: {}, semanticGeometry: {}, deferComponents: true });
    Object.assign(b, { asset, bundleUrl: asset.bundleUrl, loadState: "waiting", abort: null });
    system.boards.set(asset.assetId, b);
    if (assetLoadable(asset)) void loadSystemBoard(b, activeViewerToken);
  }
  for (const id of [...system.boards.keys()]) if (!live.has(id)) dropSystemBoard(id);
  hideSystemParts(descriptor);
  placeSystem();
  syncSystemHarnesses();
  if (system.move.enabled) {
    retargetMove({ quiet: true });
    // The host re-read the scene (after a save, or while bundles build): let it show the saved state.
    emitMove("sync");
  }
}

/** Hide the parts each board's occurrence lists in `hiddenParts`; a board still loading hides them once its parts are in. */
function hideSystemParts(descriptor) {
  for (const { assetId, hiddenParts = [] } of descriptor.occurrences || []) {
    const b = system.boards.get(assetId);
    if (!b || (b.hiddenComponentRequest || []).join("\n") === hiddenParts.join("\n")) continue;
    if (b.loadState === "loaded") applyHiddenComponents(hiddenParts, b);
    else b.hiddenComponentRequest = hiddenParts;
  }
}

function dropSystemBoard(id) {
  const b = system.boards.get(id);
  b?.abort?.abort();
  system.boards.delete(id);
  system.scene.removeAsset(id);
  if (b) {
    releaseAnalytic(b);
    b.renderer = null;
  }
  if (board === b) unfocusBoard();
}

/** One board's bundle, analytic board and components; the scene places it once it is loaded. */
async function loadSystemBoard(b, token) {
  b.loadState = "loading";
  b.abort = new AbortController();
  await system.loads.run(b.bundleUrl, () => loadSystemBoardNow(b, token));
}

/** Load `b`: a copy of a board already drawn takes that one's artwork. */
async function loadSystemBoardNow(b, token) {
  const current = () => viewerSessionActive(token) && system?.boards.get(b.key) === b && !b.abort.signal.aborted;
  if (!current() || b.loadState !== "loading") return undefined;
  try {
    const loaded = await system.loadBundle(b.bundleUrl, b.abort.signal);
    if (!current()) return undefined;
    b.topology = loaded.topology || {};
    if (!b.topology.net_details) b.topology.net_details = buildNetDetails(b.topology);
    b.semanticGeometry = loaded.semanticGeometry || {};
    b.viewerReadiness = loaded.readiness || b.semanticGeometry.readiness || { stage: "semantic-ready", progress: 100 };
    b.assetCache = loaded.assetCache || null;
    const timings = {};
    if (!(await indexBoardScene(b, token, timings)) || !current()) return undefined;
    b.renderer = system.scene.asset(b.key);
    b.renderer.setBarrels(barrelsAtCopperFaces(b.scene.manifest.barrels, b.scene.manifest.layers));
    b.renderer.setHiddenBoardLayers(state.hiddenBoardLayers);
    b.renderer.setPlaceholdersVisible(state.showPlaceholders);
    applyCopperColors(b);
    const bounds = await loadAnalyticBoard(token, b, timings);
    if (!current()) return undefined;
    b.scene.runtimeBounds = bounds || runtimeBoundsFromGltf(b.scene.manifest.bbox);
    b.renderer.setBoardBounds(b.scene.runtimeBounds);
    // An analytic bundle sends no frame: its runtime bounds place it in the board frame.
    // Kept on the board: a re-read scene replaces the asset record.
    b.bundleToBoard = bundleToBoardFromBounds(b.scene.runtimeBounds);
    b.loadState = "loaded";
    b.performance = timings;
    placeSystem();
    // Small systems (<= 6 boards) load parts at once; larger systems let manageSystemTiers
    // prioritize nearest/largest-on-screen boards within the GPU budget.
    if (!b.deferComponents || system.boards.size <= SMALL_SYSTEM_BOARDS) {
      void loadComponents(token, b).catch((error) => console.warn("Failed to load components", error));
    } else {
      system.tiersCheckedAt = 0;
    }
    return undefined;
  } catch (error) {
    if (!current()) return undefined;
    console.warn(`[prism-semantic-viewer] system board ${b.key} failed to load`, error);
    b.loadState = "failed";
    b.error = error?.message || String(error);
    releaseAnalytic(b);
    system.scene.removeAsset(b.key);
    b.renderer = null;
    if (board === b) unfocusBoard();
    placeSystem();
    return undefined;
  }
}

/** Place every drawn occurrence: at its board's renderer, or as a stand-in box. */
function placeSystem({ relabel = true, poseOnly = false } = {}) {
  const descriptor = system?.descriptor;
  if (!descriptor) return;
  const selectedKey = selectedPlacementKey();
  const assetsById = new Map((descriptor.assets || []).map((asset) => [asset.assetId, asset]));
  const groups = new Map();
  const placed = [];
  // Every occurrence's current frame: its own exploded world matrix, or a
  // child's parent frame times its local matrix. Parents may be children too.
  const byPath = new Map((descriptor.occurrences || []).map((item) => [item.path, item]));
  const worlds = new Map();
  const worldOf = (occurrence, seen = new Set()) => {
    const known = worlds.get(occurrence.path);
    if (known) return known;
    let world;
    const parent = occurrence.parent != null ? byPath.get(occurrence.parent) : null;
    if (parent && parent !== occurrence && !seen.has(parent.path)) {
      world = childWorldMatrix(worldOf(parent, new Set(seen).add(occurrence.path)), occurrence.localMatrix);
    } else {
      world = explodedWorldMatrix(occurrence.worldMatrix, occurrence.explode, system.explode);
    }
    worlds.set(occurrence.path, world);
    return world;
  };
  for (const occurrence of drawnOccurrences(descriptor)) {
    const world = worldOf(occurrence);
    // A placed published entry is a group: its contents draw as its children
    // and it is placed by its box, drawing nothing itself; a box while its
    // contents load.
    if (occurrence.kind === "entry" && !occurrence.restricted) {
      if (!occurrence.boundsMm) continue;
      const matrix = standInMatrix(world, occurrence.boundsMm);
      const standIn = occurrence.group ? null : (STAND_INS[occurrence.standIn] ? occurrence.standIn : "missing");
      const rendererId = standIn ? `stand-in:${standIn}` : null;
      if (rendererId) {
        system.scene.standIn(rendererId, STAND_INS[standIn].color);
        if (!groups.has(rendererId)) groups.set(rendererId, []);
        groups.get(rendererId).push({ matrix, key: occurrence.path, hiddenLayers: [], explode: null });
      }
      placed.push({
        occurrence, world, rendererId, board: null, matrix, worldBounds: transformBounds(matrix, [0, 0, 0, 1, 1, 1]),
        standIn, child: false, parent: null, group: Boolean(occurrence.group),
      });
      continue;
    }
    const own = occurrence.kind !== "board" && !occurrence.restricted ? ownGeometry(occurrence, world) : null;
    if (own) {
      if (!groups.has(own.rendererId)) groups.set(own.rendererId, []);
      groups.get(own.rendererId).push({ matrix: own.matrix, key: occurrence.path, hiddenLayers: [], explode: null });
      placed.push({
        occurrence, world, rendererId: own.rendererId, board: null, matrix: own.matrix, worldBounds: own.worldBounds,
        standIn: null, model: true, child: occurrence.parent != null, parent: occurrence.parent ?? null,
        primitives: own.primitives,
      });
      continue;
    }
    // A body or part with neither a loaded model nor proxy bounds draws nothing.
    if (occurrence.kind === "body" || occurrence.kind === "part") continue;
    const asset = occurrence.assetId ? assetsById.get(occurrence.assetId) : null;
    const b = occurrence.assetId ? system.boards.get(occurrence.assetId) : null;
    const kind = standInKind(occurrence, asset, b?.loadState);
    let rendererId;
    let matrix;
    let worldBounds;
    const bundleToBoard = asset?.bundleToBoard ?? b?.bundleToBoard;
    if (!kind && b?.renderer && bundleToBoard) {
      rendererId = b.key;
      matrix = assetOccurrenceMatrix(world, bundleToBoard);
      worldBounds = transformBounds(matrix, b.scene.runtimeBounds);
    } else {
      if (!occurrence.boundsMm) continue; // no box known yet (no PCB or no interface)
      const standIn = kind || "loading";
      rendererId = `stand-in:${standIn}`;
      system.scene.standIn(rendererId, STAND_INS[standIn].color);
      matrix = standInMatrix(world, occurrence.boundsMm);
      worldBounds = transformBounds(matrix, [0, 0, 0, 1, 1, 1]);
    }
    if (!groups.has(rendererId)) groups.set(rendererId, []);
    const hiddenLayers = kind ? [] : [...(system.hiddenLayers.get(occurrence.path) || [])];
    groups.get(rendererId).push({
      matrix,
      key: occurrence.path,
      hiddenLayers,
      explode: kind ? null : explodeFor(b, system.separation.get(occurrence.path) || 0),
    });
    placed.push({
      occurrence, world, rendererId, board: kind ? null : b, matrix, worldBounds, standIn: kind,
      child: occurrence.parent != null, parent: occurrence.parent ?? null,
    });
  }
  // Renderers no longer used draw nothing.
  for (const id of system.scene.assets.keys()) if (!groups.has(id)) groups.set(id, []);
  system.scene.setOccurrences(groups);
  system.groups = groups;
  const previous = system.placements;
  system.placed = placed;
  system.placements = new Map(placed.map((item) => [item.occurrence.path, item]));
  if (system.standInKey && !system.placements.has(system.standInKey)) system.standInKey = null;
  if (system.bodyKey && !system.placements.has(system.bodyKey)) system.bodyKey = null;
  if (relabel || !previous) renderSystemLabels();
  else for (const item of placed) item.label = previous.get(item.occurrence.path)?.label;
  system.bounds = mergeBounds(placed.map((item) => item.worldBounds));
  if (system.bounds) {
    camera.sceneRadius = boundsRadius(system.bounds);
    // The opening view follows the boards as they load (a box while loading is
    // not the board's size), until every board is in or the reviewer moves.
    if (!system.framed) {
      camera.frame(system.bounds);
      if (!system.snapped) camera.snap();
      system.snapped = true;
      if (!placed.some((item) => item.standIn === "loading")) system.framed = true;
    }
  }
  if (poseOnly) {
    // Fast pose-only drag path: skip drawStateCache invalidation and 60 fps React view-state churn.
    lastGizmoSignature = "";
    lastHarnessOverlayKey = "";
    return;
  }
  system.inputsVersion += 1;
  system.lastSelectedOccIdx = -2;
  for (const b of systemBoards()) refreshBoardLayers(b);
  // The selection follows its placement to its new slot, or goes with it.
  if (selectedKey != null) {
    const item = system.placements.get(selectedKey);
    if (item?.board === board) state.selectedOccurrence = board.renderer.occurrenceKeys.indexOf(selectedKey);
    else unfocusBoard();
  }
  applySystemEmphasis();
  notifyViewStateChange();
}

/**
 * An occurrence's own catalog geometry: its GLB once loaded, or its proxy box
 * while the GLB loads or after it failed. Null with neither.
 */
function ownGeometry(occurrence, world) {
  const model = occurrence.model;
  if (!model?.glbKey) return null;
  const placed = mat4Multiply(world, model.matrixMm || IDENTITY);
  const source = modelSource(model, location.href);
  const entry = system.models.get(source.key);
  if (!entry) void loadModel(source);
  if (entry?.state === "ready") {
    const matrix = assetOccurrenceMatrix(placed, GLB_TO_STEP_MM);
    return {
      rendererId: `model:${source.key}`,
      matrix,
      primitives: entry.primitives,
      worldBounds: transformBounds(matrix, entry.bounds),
    };
  }
  if (model.boundsMm) {
    system.scene.standIn(MODEL_PROXY_ID, HOUSING_PROXY_RGBA);
    const matrix = standInMatrix(placed, model.boundsMm);
    return {
      rendererId: MODEL_PROXY_ID,
      matrix,
      primitives: null,
      worldBounds: transformBounds(matrix, [0, 0, 0, 1, 1, 1]),
    };
  }
  return null;
}

/** Fetch a catalog GLB once, decode and material-merge off-thread; the scene is placed again when it is in (or failed). */
async function loadModel({ key: glbKey, url }) {
  system.models.set(glbKey, { state: "loading" });
  const token = activeViewerToken;
  const signal = system.abort?.signal;
  try {
    const response = await fetch(url, { cache: "force-cache", signal });
    if (!response.ok) throw new Error(`Failed to load ${url}: ${response.status}`);
    const bytes = new Uint8Array(await response.arrayBuffer());
    if (!viewerSessionActive(token) || !system || signal?.aborted) return;
    const loaded = await decodeModelGlbBytes(bytes);
    if (!viewerSessionActive(token) || !system || signal?.aborted) return;
    if (!loaded.primitives.length) throw new Error("no primitives");
    const renderer = system.scene.asset(`model:${glbKey}`);
    renderer.model = true;
    renderer.setLodOverride(LOD_FULL);
    const bounds = loaded.bounds || [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
    for (const primitive of loaded.primitives) {
      renderer.addPrimitive(primitive, {
        kind: "component", layerId: 0, material: primitive.material, color: primitive.material.baseColor,
      });
    }
    renderer.setBoardBounds(bounds);
    // Keep position + indices for surface picks on model occurrences.
    system.models.set(glbKey, { state: "ready", bounds, primitives: loaded.primitives });
  } catch (error) {
    if (!viewerSessionActive(token) || !system) return;
    console.warn("[prism-semantic-viewer] model failed", glbKey, error);
    system.models.set(glbKey, { state: "failed" });
    system.onModelError?.(error);
  }
  // A model may draw its first occurrence only now (it had no proxy bounds):
  // label the whole set again.
  if (system?.descriptor) placeSystem();
}

/** The placement path the selection belongs to, or null. */
function selectedPlacementKey() {
  if (!system || !board.renderer || !hasSystemSelection()) return null;
  return board.renderer.occurrenceKeys[state.selectedOccurrence] ?? null;
}

/** The placement holding the selection: a board's occurrence, a body, or a stand-in. */
function selectedBoardKey() {
  if (!system) return null;
  return system.bodyKey ?? system.standInKey ?? selectedPlacementKey();
}

function hasSystemSelection() {
  return Boolean(state.selectedFeatureId || state.activeNetId || system?.boardSelected);
}

/** Make `b` the board the selection belongs to; a selection on another board goes. */
function focusBoard(b) {
  if (board === b) {
    system.standInKey = null;
    system.bodyKey = null;
    return;
  }
  const quiet = suppressSelectionChange;
  suppressSelectionChange = true;
  try {
    clearSelection();
  } finally {
    suppressSelectionChange = quiet;
  }
  system.standInKey = null;
  system.bodyKey = null;
  board = b;
  refreshControls();
}

/** The selected board went away (dropped, failed or no longer placed): clear and stand down. */
function unfocusBoard() {
  clearSelection();
  board = createBoard({ key: "" });
  refreshControls();
}

// ----- frame ------------------------------------------------------------------

function frameSystem(now, token) {
  const frameStarted = performance.now();
  const frameInterval = Math.max(0, now - lastFrame);
  const dt = Math.min(0.1, (now - lastFrame) / 1000);
  lastFrame = now;
  if (!camera) return;
  // Hidden behind another view: pause rAF and background board loads until visibilityObserver/wake resumes them.
  if (!viewerIsActive()) {
    system.loads.pause();
    if (!visibilityObserver) scheduleFrame(token);
    return;
  }
  system.loads.resume();
  if (system.move.stale) refreshPreview();
  camera.update(dt);
  system.scene.resize();
  panel = {
    layerId: 0,
    viewport: { x: 0, y: 0, width: canvas.width, height: canvas.height },
    matrix: camera.matrix(canvas.width, canvas.height, false),
    // Thresholds are in CSS pixels, so a 2× screen does not keep every board at full detail (SB2-30a).
    lod: cameraLod(canvas.height / Math.min(devicePixelRatio || 1, 2), false),
  };
  const emphasis = anyEmphasis();
  const selOccIdx = board.renderer && hasSystemSelection() ? board.renderer.occurrenceBase + state.selectedOccurrence : -1;
  if (selOccIdx !== system.lastSelectedOccIdx) {
    system.lastSelectedOccIdx = selOccIdx;
    system.scene.setSelectedOccurrence(selOccIdx);
  }
  const renderCheck = systemFrameNeedsRender(now, emphasis);
  if (renderCheck.draw) {
    if (renderCheck.inputsDirty || !system.inputs.size) {
      // As on the 3D tab: a lit net shows in X-ray, on every board at once.
      const xray = systemXray();
      system.cachedXray = xray;
      system.cachedLitKey = xray ? systemLitKey() : "";
      const boards = systemBoards();
      // Boards stacked on one another add their haze up: each gets less of it than a board on its own.
      let placedBoards = 0;
      for (const b of boards) if (b.renderer?.occurrenceCount) placedBoards += 1;
      const haze = placedBoards > 1 ? XRAY_SYSTEM_HAZE : undefined;
      const pingAge = highlightPingAge(now, system.cachedLitKey);
      const inputs = new Map();
      for (const b of boards) {
        const lit = litNetIds(b);
        applyXrayParts(xray ? lit : null, b);
        // An analytic board is one occurrence and lifts its slices by metres: its own
        // separation's offsets (the board 3D tab's rules). A mesh board holds per-layer
        // steps and each occurrence its gap (SB2-31f).
        const separation = b.analytic ? placementSeparation(b) : 0;
        const layerZOffsets = b.analytic ? analyticStackupOffsets(b, separation) : stackupSteps(b);
        if (b.scene.copperRealism !== copperRealism(b)) applyCopperColors(b);
        // As on the 3D tab (SB2-85): all inner copper once the board is exploded or hidden, else only lit nets'.
        b.renderer.setInnerCopperMode(innerCopperMode(!boardShown(b) || boardSeparated(b) || (xray && lit.size > 0), lit.size > 0));
        // Copper of boards with nothing lit dims too while any net is lit anywhere.
        b.renderer.dimCopper = emphasis;
        const selected = b === board;
        inputs.set(b.renderer, {
          activeNetId: selected ? state.activeNetId : 0,
          selectedFeatureId: selected ? state.selectedFeatureId : 0,
          time: now / 1000,
          layerOffsets: layerZOffsets,
          visibleLayers: b.visible3dLayers,
          showBoard: boardShown(b) && !xray,
          showComponents: state.showComponents,
          xray,
          // A board none of the lit nets reach steps back.
          quiet: xray && !lit.size,
          haze,
          xrayParts: xray ? b.xrayParts : null,
          highlight: xray && lit.size > 0,
          pingAge,
          // Paste, parts and mask opacity follow each placement's own separation
          // (explodeFor on a mesh board's occurrences; here for an analytic board).
          showPaste: separation === 0,
          componentOpacity: xray ? XRAY_PART_OPACITY : clamp(1 - separation / 0.1, 0, 1),
          boardOpacity: xray ? XRAY_BOARD_OPACITY : emphasis ? 0.34 : 1 - separation * 0.72,
          isolateNet: state.isolateNet,
          compareMode: false,
          compareOffsets: new Map(),
          layerAlphas: null,
          visibleTileIds: b.visibleTileIds,
        });
      }
      system.inputs = inputs;
      // Sync host.sceneVersion after any per-board color/innerCopperMode adjustments above.
      lastSystemRender.sceneVersion = system.scene.host.sceneVersion;
    } else {
      const time = now / 1000;
      const pingAge = system.cachedXray ? highlightPingAge(now, system.cachedLitKey) : Infinity;
      for (const opt of system.inputs.values()) {
        opt.time = time;
        opt.pingAge = pingAge;
      }
    }
    system.scene.render(panel, (renderer) => system.inputs.get(renderer) || extraInputs(renderer, now), { interactive: lastSystemRender.interactive });
    system.scene.host?.prewarmInteractive?.();
    drawGizmo();
    updateSystemLabels();
  }
  updateHarnessOverlay();
  updateMoveGizmo();
  updatePivotMarker(now);
  manageSystemTiers(now);
  recordFrameSample(frameInterval, performance.now() - frameStarted);
  updateDiagnostics(now);
  scheduleFrame(token);
}

// Stand-in boxes draw no entries; they only need valid options.
function standInInputs(now) {
  return {
    activeNetId: 0,
    selectedFeatureId: 0,
    time: now / 1000,
    visibleLayers: new Set(),
    showBoard: true,
    showComponents: false,
    componentOpacity: 1,
    boardOpacity: 1,
    isolateNet: false,
  };
}

/** A catalog model's triangles draw as components; the board's body and layers do not. */
function modelInputs(now) {
  // In X-ray the lit nets show through a unit or its case, as through a board's parts.
  const xray = systemXray();
  return { ...standInInputs(now), showBoard: false, showComponents: true, ...(xray ? { xray, componentOpacity: XRAY_PART_OPACITY } : {}) };
}

/** Inputs for a renderer the boards' frame inputs don't cover: a catalog model, or a stand-in box. */
function extraInputs(renderer, now) {
  return renderer.model ? modelInputs(now) : standInInputs(now);
}

// ----- picking and selection ----------------------------------------------------

function pickSystem(x, y) {
  const now = performance.now();
  return system.scene.pick(panel, x, y, (renderer) => system.inputs.get(renderer) || extraInputs(renderer, now));
}

/**
 * A click in the system scene: a feature or a board's body selects on that
 * board. A body or part drawn from a catalog model selects as itself, and a
 * child part selects its parent, reporting the part it hit.
 */
function selectSystemHit(hit) {
  const hitItem = hit.occurrenceKey != null ? system.placements.get(hit.occurrenceKey) : null;
  if (!hitItem) return clearSelection();
  const part = hitItem.parent != null ? hitItem.occurrence.path : null;
  // Something on a board inside a package selects there, as on any other board; the bare board selects the package.
  const inside = hitItem.board && hit.featureId && !system.move.enabled;
  const item = inside ? hitItem : placementItem(hit.occurrenceKey);
  if (!item) return clearSelection();
  if (item.standIn) return selectStandIn(item);
  if (!item.board) {
    selectBody(item);
    selectBoardContext(part);
    return;
  }
  const b = item.board;
  // Isolated, only lit copper draws: a hit on anything else is a click on empty space.
  if (state.isolateNet && !litFeatureAt(b, item.occurrence.path, hit.featureId)) return clearSelection();
  focusBoard(b);
  state.selectedOccurrence = b.renderer.occurrenceKeys.indexOf(item.occurrence.path);
  // Moving boards, a click picks the board and leaves the camera where it is.
  if (hit.featureId && !system.move.enabled) selectFeature(hit.featureId, true);
  else selectBoardContext(part);
}

/**
 * The placed item a path selects: a child part resolves to its occurrence (its
 * parent), following the chain when that parent is itself a child.
 */
function placementItem(key) {
  let item = key != null ? system?.placements.get(String(key)) ?? null : null;
  const seen = new Set();
  while (item?.parent && !seen.has(item.parent)) {
    seen.add(item.parent);
    item = system.placements.get(item.parent) ?? null;
  }
  return item ?? null;
}

/**
 * Select a placement for a host selection (SB2-24): a placed board, body or
 * part is focused at that placement ("board"); a stand-in selects as itself
 * ("stand-in"); null when nothing is placed there.
 */
function focusPlacement(occurrence) {
  const item = placementItem(occurrence);
  if (!item) return null;
  if (item.standIn) {
    selectStandIn(item);
    return "stand-in";
  }
  if (!item.board) {
    selectBody(item);
    return "board";
  }
  focusBoard(item.board);
  state.selectedOccurrence = board.renderer.occurrenceKeys.indexOf(item.occurrence.path);
  return "board";
}

// A board without geometry (restricted, still building) is selectable as itself.
function selectStandIn(item) {
  const quiet = suppressSelectionChange;
  suppressSelectionChange = true;
  try {
    clearSelection();
  } finally {
    suppressSelectionChange = quiet;
  }
  system.standInKey = item.occurrence.path;
  system.bodyKey = null;
  if (system.move.enabled) retargetMove();
  if (!suppressSelectionChange) {
    selectionChangeCallback?.({ kind: "board", sourceContext: "3D", occurrence: item.occurrence.path, standIn: item.standIn });
  }
}

// A body (or a part drawn on its own) has no board of its own: selecting it
// clears the board it belonged to and keeps it as the placement.
function selectBody(item) {
  if (!system) return;
  const quiet = suppressSelectionChange;
  suppressSelectionChange = true;
  try {
    clearSelection();
  } finally {
    suppressSelectionChange = quiet;
  }
  board = createBoard({ key: "" });
  refreshControls();
  system.standInKey = null;
  system.bodyKey = item.occurrence.path;
  if (system.move.enabled) retargetMove();
}

// A click on a system scene's board away from any feature selects the board
// itself: the host learns which occurrence, and nothing on the board is emphasised.
// A body keeps itself as the placement; a child part also names itself.
function selectBoardContext(part = null) {
  const held = system?.bodyKey != null ? system.placements.get(system.bodyKey) ?? null : null;
  const occurrence = state.selectedOccurrence;
  // One event for the host: the board selection, not a clear followed by it.
  const quiet = suppressSelectionChange;
  suppressSelectionChange = true;
  try {
    clearSelection();
  } finally {
    suppressSelectionChange = quiet;
  }
  state.selectedOccurrence = occurrence;
  if (system) {
    system.bodyKey = held && !held.standIn ? held.occurrence.path : null;
    system.boardSelected = !held;
  }
  emitSelectionChange({ kind: "board", sourceContext: "3D" }, part);
}

/** Whether a feature of a placement is copper of a net lit there. */
function litFeatureAt(b, key, featureId) {
  const netId = Number(b.scene.features.get(Number(featureId))?.netId) || 0;
  if (!netId) return false;
  const local = b.renderer.occurrenceKeys.indexOf(key);
  if (local < 0) return false;
  if (b.renderer.occurrenceEmphasis?.[local]?.has(netId)) return true;
  return b === board && local === state.selectedOccurrence && netId === Number(state.activeNetId);
}

function projectPlacementPoint(local, key) {
  const item = system?.placements.get(String(key));
  return item ? projectBoardPoint(local, item.matrix) : null;
}

// ----- layers per placement -----------------------------------------------------

/** Net ids lit on a board: the inspected net and, in a system, the system nets at any placement. */
function litNetIds(b = board) {
  if (!system) return emphasizedNetIds();
  const ids = new Set(b === board ? emphasizedNetIds() : []);
  for (const row of b.renderer?.occurrenceEmphasis || []) {
    if (row) for (const id of row.keys()) ids.add(Number(id));
  }
  return ids;
}

/** Whether a net is lit on any board of the scene, so all of it draws in X-ray. */
function systemXray() {
  return Boolean(system) && systemBoards().some((b) => b.analytic && b.renderer?.stencil && litNetIds(b).size > 0);
}

/** Names what is lit in the scene: it pings when this changes. */
function systemLitKey() {
  return systemBoards().map((b) => `${b.key}:${[...litNetIds(b)].sort((a, c) => a - c).join(",")}`).join("|");
}

/**
 * The layers a system board draws: those some placement shows, and while
 * isolated only the lit nets' layers among them.
 */
function refreshBoardLayers(b) {
  const placements = system.groups.get(b.key) || [];
  const shown = new Set();
  for (const layer of b.scene.copperLayers) {
    const id = Number(layer.id);
    if (placements.some((item) => !(system.hiddenLayers.get(item.key)?.has(id)))) shown.add(id);
  }
  if (state.isolateNet) {
    const lit = new Set();
    for (const netId of litNetIds(b)) for (const id of layersForNet(netId, b)) lit.add(id);
    // Unknown layers cannot narrow the stack: every layer then stays.
    b.visible3dLayers = lit.size ? new Set([...shown].filter((id) => lit.has(id))) : shown;
  } else {
    b.visible3dLayers = shown;
  }
  if (system) system.inputsVersion += 1;
}

/** Show or hide copper layers of placements (`keys`), or of every placement of the selected board. */
function setPlacementLayers(keys, update) {
  const targets = keys ?? (system.groups.get(board.key) || []).map((item) => item.key);
  for (const key of targets) {
    const hidden = new Set(system.hiddenLayers.get(String(key)) || []);
    update(hidden, system.placements.get(String(key))?.board);
    system.hiddenLayers.set(String(key), hidden);
  }
  for (const b of systemBoards()) {
    const list = system.groups.get(b.key) || [];
    for (const item of list) item.hiddenLayers = [...(system.hiddenLayers.get(item.key) || [])];
    b.renderer.setOccurrenceHiddenLayers(list.map((item) => item.hiddenLayers));
    refreshBoardLayers(b);
  }
  refreshControls();
  notifyViewStateChange();
}

/** Net layers on the placement holding the inspected net: only the copper layers it uses stay shown. */
function showPlacementNetLayers() {
  const key = selectedPlacementKey();
  if (key == null || !state.activeNetId) return;
  const used = layersForNet(state.activeNetId, board);
  board.netLayersFor = used.size ? null : state.activeNetId;
  if (!used.size) return;
  if (!system.preNetHiddenLayers.has(key)) system.preNetHiddenLayers.set(key, new Set(system.hiddenLayers.get(key) || []));
  setPlacementLayers([key], (hidden) => {
    hidden.clear();
    for (const layer of board.scene.copperLayers) if (!used.has(Number(layer.id))) hidden.add(Number(layer.id));
  });
}

/** Net layers over: its placements hide what they hid before it. */
function restorePlacementNetLayers() {
  const before = new Map(system.preNetHiddenLayers);
  system.preNetHiddenLayers.clear();
  for (const [key, layers] of before) {
    setPlacementLayers([key], (hidden) => {
      hidden.clear();
      for (const id of layers) hidden.add(id);
    });
  }
}

// ----- separation per placement (SB2-31f) ----------------------------------------

/** Copper layer steps from the board's middle (the 3D tab's offsets for a gap of one). */
function stackupSteps(b) {
  if (b.scene.layerSteps) return b.scene.layerSteps;
  const steps = new Float32Array(256);
  const middle = (b.scene.copperLayers.length - 1) / 2;
  b.scene.copperLayers.forEach((layer, index) => {
    steps[Number(layer.id)] = middle - index;
  });
  b.scene.layerSteps = steps;
  return steps;
}

/** The separation of an analytic board's one placement. */
function placementSeparation(b) {
  const key = (system.groups.get(b.key) || [])[0]?.key;
  return key == null ? 0 : system.separation.get(key) || 0;
}

/** An analytic board's per-layer lifts in metres for `separation`, as `stackupOffsets` makes the one board's. */
function analyticStackupOffsets(b, separation) {
  const gap = explodeFor(b, separation)[0];
  const signature = `${gap}:${b.scene.copperLayers.length}`;
  b.scene.analyticOffsets ??= new Float32Array(256);
  if (b.scene.analyticOffsetSignature === signature) return b.scene.analyticOffsets;
  const steps = stackupSteps(b);
  for (let index = 0; index < steps.length; index += 1) b.scene.analyticOffsets[index] = steps[index] * gap;
  b.scene.analyticOffsetSignature = signature;
  return b.scene.analyticOffsets;
}

/** One placement's separation as its occurrence record carries it: the board 3D tab's rules. */
function explodeFor(b, separation) {
  const bounds = b?.scene.runtimeBounds;
  const diagonal = bounds ? Math.hypot((bounds[3] - bounds[0]) * 1000, (bounds[4] - bounds[1]) * 1000) : 0;
  const gap = separation * separation * clamp(diagonal * 0.12, 8, 25) / 1000;
  return [gap, separation < 0.0999 ? 1 : 0, 1 - separation * 0.72, 1];
}

function boardSeparated(b) {
  return (system.groups.get(b.key) || []).some((item) => (system.separation.get(item.key) || 0) > 0.001);
}

/** Set one placement's separation, or every placement of the selected board's. */
function setPlacementSeparation(value, placementKey) {
  const keys = placementKey != null
    ? [String(placementKey)]
    : (system.groups.get(board.key) || []).map((item) => item.key);
  for (const key of keys) system.separation.set(key, value);
  for (const b of systemBoards()) {
    const list = system.groups.get(b.key) || [];
    b.renderer.setOccurrenceExplode(list.map((item) => explodeFor(b, system.separation.get(item.key) || 0)));
  }
  system.inputsVersion += 1;
  notifyViewStateChange();
}

/** The assembly explode: 0 (assembled) to 1; each occurrence's own `explode` moves it. */
function setAssemblyExplode(amount) {
  if (!system) return;
  const next = clamp(Number(amount) || 0, 0, 1);
  if (next === system.explode) return;
  system.explode = next;
  placeSystem({ relabel: false });
}

/** The gizmo's steps: `{ mm, deg }`, positive; the last usable values stay for anything else. */
function setMoveSnap(snap) {
  if (!system) return;
  system.move.snap = normalizeMoveSnap(snap, system.move.snap);
}

/** The per-board layer sections for a host that renders the controls (D-P2-26). */
function systemBoardViews() {
  return system.placed.map((item) => {
    const hidden = system.hiddenLayers.get(item.occurrence.path) || new Set();
    const b = item.board;
    return {
      key: item.occurrence.path,
      name: item.occurrence.label || item.occurrence.displayPath || item.occurrence.path,
      standIn: item.standIn || null,
      separation: system.separation.get(item.occurrence.path) || 0,
      layers: b
        ? b.scene.copperLayers.map((layer) => ({
          id: Number(layer.id),
          name: String(layer.name),
          color: rgbCss(layerColor(layer, b)),
          visible: !hidden.has(Number(layer.id)),
        }))
        : [],
    };
  });
}

// ----- net emphasis (SB2-31) ----------------------------------------------------

/**
 * Light system nets: `sets` is `[{ key, color?, members: [{ occurrence, net }] }]`,
 * a member being a board placement path and that board's net name. Each set
 * takes its `color` ("#rrggbb" or [r, g, b]) or the next palette colour. As
 * the 3D tab's net probe, the boards' bodies and components hide while any net
 * is lit and unlit copper dims; I isolates the lit copper. Returns the report
 * (also sent to `onEmphasis` whenever boards load): per set, its colour, how
 * many members lit, and those that could not (not drawn, still loading,
 * restricted, or a net the board's 3D model doesn't have).
 */
function setEmphasisSets(sets) {
  if (!system) return null;
  system.emphasisSets = sets;
  return applySystemEmphasis();
}

function applySystemEmphasis() {
  if (!system) return [];
  const rows = new Map();
  for (const [id, list] of system.groups) rows.set(id, list.map(() => null));
  const localIndex = new Map();
  for (const list of system.groups.values()) list.forEach((entry, index) => localIndex.set(entry.key, index));
  system.emphasisBounds = new Map();
  const report = system.emphasisSets.map((set) => {
    const result = { key: set.key, color: set.color, lit: 0, unresolved: [] };
    const boxes = [];
    system.emphasisBounds.set(set.key, boxes);
    for (const member of set.members) {
      const item = system.placements.get(member.occurrence);
      const b = item?.board;
      if (!b) {
        const reason = !item ? "not-drawn"
          : item.standIn === "loading" || item.standIn === "building" ? "loading"
            : item.standIn === "restricted" ? "restricted" : "not-drawn";
        result.unresolved.push({ occurrence: member.occurrence, net: member.net, reason });
        continue;
      }
      const net = findNetByName(b.scene.nets, member.net);
      const netId = Number(net?.id) || 0;
      if (!netId) {
        result.unresolved.push({ occurrence: member.occurrence, net: member.net, reason: "unknown-net" });
        continue;
      }
      const list = rows.get(b.key);
      const index = localIndex.get(member.occurrence);
      if (!list || index == null) continue;
      list[index] = list[index] || new Map();
      // The first set to claim a net keeps its colour.
      if (!list[index].has(netId)) list[index].set(netId, set.mark);
      result.lit += 1;
      const local = runtimeBounds(net.boundsMm);
      if (local) boxes.push({ occurrence: member.occurrence, box: transformBounds(item.matrix, local) });
    }
    return result;
  });
  const lit = system.emphasisSets.length > 0;
  for (const b of systemBoards()) b.renderer.setOccurrenceEmphasis(lit ? rows.get(b.key) || null : null, { dimCopper: lit });
  if (state.isolateNet) for (const b of systemBoards()) refreshBoardLayers(b);
  const changed = JSON.stringify(report) !== JSON.stringify(system.emphasisReport);
  system.emphasisReport = report;
  system.inputsVersion += 1;
  if (changed) system.onEmphasis?.(report);
  return report;
}

/**
 * Frame the copper a lit set covers (by key, or every set), on one placement
 * (by path) or on all, as the 3D tab frames a net: its own box, no padding.
 * False when nothing is lit there.
 */
function frameNetEmphasis(key = null, occurrence = null) {
  const boxes = [];
  for (const [setKey, list] of system?.emphasisBounds || []) {
    if (key != null && setKey !== String(key)) continue;
    for (const lit of list) if (occurrence == null || lit.occurrence === occurrence) boxes.push(lit.box);
  }
  const bounds = mergeBounds(boxes);
  if (!bounds) return false;
  camera.frame(bounds);
  return true;
}

/** Frame every board of the system. */
function frameAll() {
  if (system?.bounds) camera.frame(system.bounds);
}

/** Frame one placement's board; false when it is not placed. */
function frameBoard(key) {
  const item = system?.placements.get(String(key));
  if (item) camera.frame(item.worldBounds);
  return Boolean(item);
}

/**
 * Frame parts on their placements (SB2-32: a hop of a traced net): `[{ occurrence, reference }]`.
 * Parts not drawn are skipped; a part with no reference frames its whole occurrence (SB2-108).
 */
function frameParts(parts) {
  const boxes = [];
  for (const part of Array.isArray(parts) ? parts : []) {
    const item = system?.placements.get(String(part?.occurrence));
    if (item && !part?.reference) {
      if (item.worldBounds) boxes.push(item.worldBounds);
      continue;
    }
    const component = item?.board?.scene.componentFeatures.get(String(part?.reference));
    const bounds = component ? item.board.scene.features.get(Number(component.featureId))?.bounds : null;
    if (bounds) boxes.push(transformBounds(item.matrix, bounds));
  }
  const bounds = mergeBounds(boxes);
  if (!bounds) return false;
  // Gone to: the opening view no longer follows the boards as they load or move.
  system.framed = true;
  camera.frame(bounds);
  return true;
}

// ----- move mode (SB2-29, in this viewer since SB2-31f) ------------------------
//
// Move mode only previews: the gizmo or the host's numeric panel shows a pose
// over the host's descriptor; releasing a handle or Enter sends "commit", and
// the host saves the pose and gives back the re-read scene (or calls
// `cancelMove` when the save fails). The target is the movable occurrence the
// selection names; another board still selects but shows no gizmo.

const MOVE_MM = 0.001; // descriptor millimetres → renderer metres
const GIZMO_PX = 90; // on-screen length of a translate arrow
const AXIS_COLORS = ["#e5484d", "#30a46c", "#3e63dd"];
const AXIS_NAMES = ["X", "Y", "Z"];
const SVG_NS = "http://www.w3.org/2000/svg";

function samePose(a, b) {
  if (!a || !b) return false;
  const x = canonicalPose(a);
  const y = canonicalPose(b);
  const left = [...x.translationMm, ...x.rotation];
  const right = [...y.translationMm, ...y.rotation];
  return left.every((value, index) => Math.abs(value - right[index]) < 1e-6);
}

function initialMove() {
  return {
    allowed: false, enabled: false, space: "world", target: null, preview: null, drag: null,
    snap: { ...DEFAULT_MOVE_SNAP },
  };
}

/** The host's descriptor with the unsaved preview pose applied. */
function shownDescriptor() {
  const base = system.baseDescriptor;
  if (!base || !system.move.target || !system.move.preview) return base;
  return moveDescriptor(base, system.move.target, system.move.preview);
}

/** Re-place everything after the preview changed (pose-only fast path while dragging). */
function refreshPreview() {
  system.move.stale = false;
  // While something is dragged the view draws as lightly as while it turns.
  if (system.move.drag) lastSystemRender.dragged = true;
  if (!system.baseDescriptor) return;
  system.descriptor = shownDescriptor();
  placeSystem({ relabel: false, poseOnly: Boolean(system.move.drag) });
  syncSystemHarnesses();
}

function moveTargetOccurrence() {
  const path = system.move.target;
  return path ? system.baseDescriptor?.occurrences.find((item) => item.path === path) ?? null : null;
}

/** What the host needs to show and save: the target and its pose (the preview when there is one). */
function moveState() {
  const move = system.move;
  const target = moveTargetOccurrence();
  return {
    allowed: move.allowed,
    enabled: move.enabled,
    space: move.space,
    snap: { ...move.snap },
    dragging: Boolean(move.drag),
    target: target ? {
      occurrence: target.path,
      instanceId: target.instanceId,
      displayPath: target.displayPath,
      label: target.label,
      kind: target.kind,
      restricted: Boolean(target.restricted),
      pose: canonicalPose(move.preview ?? target.pose),
      source: move.preview ? "manual" : target.pose?.source ?? "default",
      unsaved: Boolean(move.preview),
    } : null,
  };
}

function emitMove(phase) {
  system.onMove?.({ phase, ...moveState() });
}

/** Whether this reader may move boards; turning it off leaves move mode. */
function setMoveAllowed(allowed) {
  system.move.allowed = Boolean(allowed);
  if (!system.move.allowed) cancelHarnessDrag();
  if (!system.move.allowed && system.move.enabled) setMoveMode(false);
}

function setMoveMode(enabled, { space } = {}) {
  const next = Boolean(enabled) && system.move.allowed;
  if (next === system.move.enabled) return;
  if (!next) dropMoveTarget();
  system.move.enabled = next;
  if (space) system.move.space = space === "local" ? "local" : "world";
  if (next) {
    // A click in move mode picks the board and leaves the camera where it is.
    system.boardSelected = true;
    retargetMove({ quiet: true });
  }
  emitMove("mode");
}

function setMoveSpace(space) {
  system.move.space = space === "local" ? "local" : "world";
  emitMove("mode");
}

/** The placement path the selection is on, a stand-in's included; null without a selection. */
function selectionKey() {
  return system.bodyKey ?? system.standInKey ?? selectedPlacementKey();
}

/** Follow the selection: the moving instance is the selection's movable occurrence. */
function retargetMove({ quiet = false } = {}) {
  if (!system) return;
  // What is selected on a board in a package moves the package.
  const selected = selectionKey();
  const key = placementItem(selected)?.occurrence.path ?? selected;
  const occurrence = system.move.enabled && key != null ? moveTarget(system.baseDescriptor, key) : null;
  // A child part follows its parent and is never a move target of its own.
  const target = occurrence?.movable === true && occurrence.parent == null ? occurrence.path : null;
  if (target === system.move.target) return;
  dropMoveTarget();
  system.move.target = target;
  if (!quiet) emitMove("target");
}

/** Forget the target, throwing away an unsaved preview. */
function dropMoveTarget() {
  const had = Boolean(system.move.preview);
  system.move.drag = null;
  system.move.preview = null;
  system.move.target = null;
  if (had) refreshPreview();
}

/** Show `pose` for the target without saving it (the numeric panel); null shows the saved pose. */
function previewPose(pose) {
  if (!system?.move.target) return;
  system.move.preview = pose ? canonicalPose(pose) : null;
  refreshPreview();
  emitMove("preview");
}

/** Throw away an unsaved preview (Esc, or a save that failed). */
function cancelMove() {
  if (!system || (!system.move.preview && !system.move.drag)) return;
  system.move.drag = null;
  system.move.preview = null;
  refreshPreview();
  emitMove("cancel");
}

/** The target's box centre in world mm: the pivot for rotations and the gizmo's origin. */
function movePivotMm() {
  const prefix = `${system.move.target}/`;
  const bounds = mergeBounds(system.placed
    .filter((item) => item.occurrence.path === system.move.target || item.occurrence.path.startsWith(prefix))
    .map((item) => item.worldBounds));
  if (!bounds) return null;
  return [0, 1, 2].map((k) => (bounds[k] + bounds[k + 3]) / 2 / MOVE_MM);
}

/** Client-space pixel (relative to the canvas) for a world point in mm, or null behind the camera. */
function screenOfMm(pointMm) {
  if (!panel) return null;
  const pixel = projectToViewport(panel.matrix, scale(pointMm, MOVE_MM), panel.viewport);
  if (!pixel) return null;
  const rect = canvasRect();
  return [pixel.x * rect.width / canvas.width, pixel.y * rect.height / canvas.height];
}

/** Lay out the gizmo for this frame, and remember what a drag on each handle means. */
function updateMoveGizmo() {
  const svg = moveGizmoEl;
  if (!svg) return;
  if (!system?.move.enabled) {
    if (lastGizmoSignature === "hidden") return;
    lastGizmoSignature = "hidden";
    svg.toggleAttribute("hidden", true);
    if (system) system.gizmo = null;
    return;
  }
  const target = moveTargetOccurrence();
  const rect = target ? canvasRect() : null;
  const preview = system?.move.preview;
  const gizmoSig = target && panel
    ? `${target.path}|${system.move.space}|${rect?.width || 0}x${rect?.height || 0}|${preview ? preview.translationMm.join(",") + ":" + (preview.rotationDeg || []).join(",") : ""}|${panel.matrix.join(",")}`
    : "hidden";
  if (gizmoSig === lastGizmoSignature) return;
  lastGizmoSignature = gizmoSig;
  // An occurrence may limit its gizmo (SB2-48b): `move: {translate, rotate, rotateSnapDeg, pivot}`, in its own axes.
  const limits = target && typeof target.move === "object" ? target.move : null;
  const limitPose = limits ? system.move.preview ?? target.pose : null;
  const pivot = system?.move.enabled && target && panel
    ? (limits?.pivot === "origin" ? [...limitPose.translationMm] : movePivotMm())
    : null;
  const center = pivot ? screenOfMm(pivot) : null;
  if (!center) {
    svg.toggleAttribute("hidden", true);
    if (system) system.gizmo = null;
    return;
  }
  svg.toggleAttribute("hidden", false);
  if (!svg.firstChild) buildMoveGizmo(svg);
  const { right, back } = camera.basis();
  const step = screenOfMm(add(pivot, right));
  const pxPerMm = step ? Math.hypot(step[0] - center[0], step[1] - center[1]) : 0;
  if (!(pxPerMm > 1e-6)) {
    svg.toggleAttribute("hidden", true);
    return;
  }
  const sizeMm = GIZMO_PX / pxPerMm;
  const pose = target ? system.move.preview ?? target.pose : null;
  const axes = pose && (limits || system.move.space === "local") ? localAxes(pose) : AXES;
  const handles = [];
  axes.forEach((axis, index) => {
    const tip = screenOfMm(add(pivot, scale(axis, sizeMm)));
    const arrow = svg.querySelector(`[data-part="t${index}"]`);
    const shown = tip && Math.hypot(tip[0] - center[0], tip[1] - center[1]) > 12 && (!limits || (limits.translate || []).includes(index));
    arrow.style.display = shown ? "" : "none";
    if (shown) {
      const line = arrow.querySelector("line");
      line.setAttribute("x1", center[0]);
      line.setAttribute("y1", center[1]);
      line.setAttribute("x2", tip[0]);
      line.setAttribute("y2", tip[1]);
      arrow.querySelector("circle").setAttribute("cx", tip[0]);
      arrow.querySelector("circle").setAttribute("cy", tip[1]);
      arrow.querySelector("text").setAttribute("x", tip[0] + 9);
      arrow.querySelector("text").setAttribute("y", tip[1] - 7);
    }
    const u = perpendicular(axis);
    const v = cross(axis, u);
    const points = [];
    for (let i = 0; i <= 64; i += 1) {
      const angle = (i / 64) * Math.PI * 2;
      const point = screenOfMm(add(pivot, scale(add(scale(u, Math.cos(angle)), scale(v, Math.sin(angle))), sizeMm * 0.7)));
      if (point) points.push(`${point[0].toFixed(1)},${point[1].toFixed(1)}`);
    }
    const ring = svg.querySelector(`[data-part="r${index}"]`);
    ring.setAttribute("points", points.join(" "));
    ring.style.display = limits && !(limits.rotate || []).includes(index) ? "none" : "";
    handles.push({ axis, pxPerMm: tip ? [(tip[0] - center[0]) / sizeMm, (tip[1] - center[1]) / sizeMm] : [0, 0] });
  });
  const dot = svg.querySelector('[data-part="pivot"]');
  dot.setAttribute("cx", center[0]);
  dot.setAttribute("cy", center[1]);
  system.gizmo = { center, pivot, handles, back, limits };
}

function buildMoveGizmo(svg) {
  const make = (tag, attributes) => {
    const node = document.createElementNS(SVG_NS, tag);
    for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value);
    return node;
  };
  AXIS_COLORS.forEach((color, index) => {
    const ring = make("polyline", { "data-part": `r${index}`, class: "ring", stroke: color, fill: "none" });
    const title = make("title", {});
    title.textContent = `Rotate about ${AXIS_NAMES[index]}`;
    ring.append(title);
    svg.append(ring);
  });
  AXIS_COLORS.forEach((color, index) => {
    const group = make("g", { "data-part": `t${index}`, class: "arrow", stroke: color, fill: color });
    const title = make("title", {});
    title.textContent = `Move along ${AXIS_NAMES[index]}`;
    const label = make("text", { stroke: "none" });
    label.textContent = AXIS_NAMES[index];
    group.append(title, make("line", {}), make("circle", { r: 6 }), label);
    svg.append(group);
  });
  svg.append(make("circle", { "data-part": "pivot", r: 4, class: "pivot" }));
  svg.append(make("text", { "data-part": "readout", class: "readout" }));
  svg.addEventListener("pointerdown", startGizmoDrag);
  svg.addEventListener("pointermove", moveGizmoDrag);
  svg.addEventListener("pointerup", endGizmoDrag);
  svg.addEventListener("pointercancel", () => abortGizmoDrag());
}

function startGizmoDrag(event) {
  const part = event.target.closest?.("[data-part]")?.dataset.part;
  if (!system || !part || !system.gizmo || !/^[tr][012]$/.test(part)) return;
  const target = moveTargetOccurrence();
  if (!target) return;
  event.preventDefault();
  event.stopPropagation();
  const limits = system.gizmo.limits;
  if (limits && !((part[0] === "t" ? limits.translate : limits.rotate) || []).includes(Number(part[1]))) return;
  const rect = moveGizmoEl.getBoundingClientRect();
  system.move.drag = {
    kind: part[0] === "t" ? "translate" : "rotate",
    snapDeg: limits?.rotateSnapDeg ?? null,
    handle: system.gizmo.handles[Number(part[1])],
    start: [event.clientX - rect.left, event.clientY - rect.top],
    startPose: canonicalPose(system.move.preview ?? target.pose),
    hadPreview: Boolean(system.move.preview),
    center: system.gizmo.center,
    pivot: system.gizmo.pivot,
    back: system.gizmo.back,
    changed: false,
  };
  try {
    moveGizmoEl.setPointerCapture(event.pointerId);
  } catch {
    // A synthetic pointer cannot be captured; the drag still works while over the gizmo.
  }
}

function moveGizmoDrag(event) {
  const drag = system?.move.drag;
  if (!drag) return;
  const rect = moveGizmoEl.getBoundingClientRect();
  const now = [event.clientX - rect.left, event.clientY - rect.top];
  const fine = event.shiftKey;
  const steps = snapSteps(system.move.snap);
  let pose;
  let readout;
  if (drag.kind === "translate") {
    const stepMm = fine ? steps.fineMm : steps.mm;
    const amount = snapTo(axisAmount([now[0] - drag.start[0], now[1] - drag.start[1]], drag.handle.pxPerMm), stepMm);
    pose = translatePose(drag.startPose, drag.handle.axis, amount);
    readout = `${amount >= 0 ? "+" : ""}${amount.toFixed(fine || stepMm < 1 ? 1 : 0)} mm`;
  } else {
    const raw = ringRotation(drag.handle.axis, drag.back, screenAngle(drag.center, drag.start, now)) * 180 / Math.PI;
    const stepDeg = drag.snapDeg ?? (fine ? steps.fineDeg : steps.deg);
    const degrees = snapTo(raw, stepDeg);
    pose = rotatePoseAbout(drag.startPose, drag.handle.axis, degrees * Math.PI / 180, drag.pivot);
    readout = `${degrees >= 0 ? "+" : ""}${degrees.toFixed(0)}°`;
  }
  drag.changed = drag.changed || !samePose(pose, drag.startPose);
  system.move.preview = canonicalPose(pose);
  showReadout(readout, now);
  // Placed once in the next frame, however many times the mouse reports.
  system.move.stale = true;
  emitMove("preview");
}

function showReadout(text, at) {
  const readout = moveGizmoEl.querySelector('[data-part="readout"]');
  readout.textContent = text;
  readout.setAttribute("x", at[0] + 14);
  readout.setAttribute("y", at[1] - 10);
}

/** Releasing a handle saves (D-P2-14): the host stores the pose and re-reads the scene. */
function endGizmoDrag(event) {
  const drag = system?.move.drag;
  if (!drag) return;
  if (moveGizmoEl.hasPointerCapture?.(event.pointerId)) moveGizmoEl.releasePointerCapture(event.pointerId);
  system.move.drag = null;
  moveGizmoEl.querySelector('[data-part="readout"]').textContent = "";
  if (drag.changed) emitMove("commit");
  else if (!drag.hadPreview) cancelMove();
}

/** Esc during a drag: back to where it started. */
function abortGizmoDrag() {
  const drag = system?.move.drag;
  if (!drag) return false;
  system.move.drag = null;
  system.move.preview = drag.hadPreview ? drag.startPose : null;
  moveGizmoEl.querySelector('[data-part="readout"]').textContent = "";
  refreshPreview();
  emitMove("cancel");
  return true;
}

/** The system keys on top of the 3D tab's; true when the key was used. */
function handleSystemKey(event, key) {
  const move = system.move;
  if (key === "escape") {
    if (systemHelpEl && !systemHelpEl.hidden) systemHelpEl.hidden = true;
    else if (cancelHarnessDrag()) { /* the harness drag is undone */ }
    else if (abortGizmoDrag()) { /* the drag is undone */ }
    else if (move.preview) cancelMove();
    else if (move.enabled) setMoveMode(false);
    // else the page closes its trace, or then lets go of the selection.
    return true;
  }
  if (key === "m" && move.allowed) setMoveMode(!move.enabled);
  else if (key === "l" && move.enabled) setMoveSpace(move.space === "world" ? "local" : "world");
  else if (key === "enter" && move.preview && !move.drag) emitMove("commit");
  else if (event.key === "?") setSystemHelpVisible(Boolean(systemHelpEl?.hidden));
  else if (key === "a") camera.frame(system.bounds || sceneRuntimeBounds());
  else return false;
  return true;
}

function setSystemHelpVisible(visible) {
  if (systemHelpEl) systemHelpEl.hidden = !visible;
}

/** Board name labels (on by default). */
function setLabelsVisible(visible) {
  if (!system) return;
  system.showLabels = Boolean(visible);
  if (systemLabelsEl) systemLabelsEl.hidden = !system.showLabels;
}

// ----- harness tubes, handles and the Route tool (4c) ---------------------------
//
// The host sends ready polylines in world mm. Tubes draw on the GPU
// (tube-renderer.js); handles and flags are an SVG overlay projected each
// frame. A click reports a harness selection; in Route mode a drag reports its
// screen-plane movement, and the host turns that into the saved waypoint.

/** Upload the descriptor's harnesses, as far as unsaved moves have taken them, only when they changed. */
function syncSystemHarnesses() {
  if (!system) return;
  const deltas = moveDeltas(system.baseDescriptor, system.descriptor);
  const moved = JSON.stringify([...deltas]);
  // The same harnesses and move deltas as last time: nothing to inspect or upload.
  if (system.signedHarnesses === system.harnesses && system.signedShown === system.showHarnesses && moved === system.harnessMoved) return;
  system.signedHarnesses = system.harnesses;
  system.signedShown = system.showHarnesses;
  system.harnessMoved = moved;
  if (!system.showHarnesses) cancelHarnessDrag();
  const carried = system.showHarnesses ? carryHarnesses(system.harnesses, deltas) : [];
  const prevMap = system.drawnHarnesses;
  const nextMap = new Map();
  const prevOrder = system.harnessOrder || [];
  const nextOrder = [];
  let changed = prevOrder.length !== carried.length;
  let left = STRAND_SAMPLE_BUDGET;
  const nextTubes = [];
  for (let i = 0; i < carried.length; i += 1) {
    const entry = carried[i];
    const key = entry.harness;
    nextOrder.push(key);
    if (!changed && prevOrder[i] !== key) changed = true;
    let drawn = prevMap.get(key);
    const sameRef = drawn?.entry === entry;
    const sig = sameRef ? drawn.sig : harnessEntrySignature(entry);
    const reusable = Boolean(drawn && (sameRef || drawn.sig === sig) && drawn.used <= left && (!drawn.truncated || drawn.budget === left));
    if (reusable) {
      drawn.entry = entry;
    } else {
      drawn = { entry, sig, budget: left, ...drawnTubes(harnessTubes([entry]), left) };
      changed = true;
    }
    nextMap.set(key, drawn);
    left -= drawn.used;
    for (const tube of drawn.tubes) nextTubes.push(tube);
  }
  system.drawnHarnesses = nextMap;
  system.harnessOrder = nextOrder;
  if (!changed) return;
  system.harnessTubes = nextTubes;
  system.scene.setTubes(system.harnessTubes, colorOfTube);
  system.harnessOverlay.signature = "";
  system.harnessOverlayDirty = true;
  buildHarnessOverlay();
  // A new tube set must draw even when nothing else about the frame changed.
  lastSystemRender.key = "";
}

const colorOfTube = (tube) => tubeColor(tube, system.harnessEmphasis);

/** Which wires and bundles (`harness/id`) are selected, and which wires a traced net runs on: null while none is traced. */
function setHarnessEmphasis({ selected = [], lit = null } = {}) {
  if (!system) return;
  system.harnessEmphasis = { selected: new Set(selected), lit: lit && new Set(lit) };
  system.scene.setTubeColors(colorOfTube);
  lastSystemRender.key = "";
}

/** Route mode: a press on a tube or handle drags it (only while moving is allowed). */
function setRouteMode(on) {
  if (!system) return;
  system.routeMode = Boolean(on);
  if (!system.routeMode) {
    cancelHarnessDrag();
    if (canvas?.style.cursor === "grab") canvas.style.cursor = "";
  }
}

/** Screen pixels per mm at a world point (mm), along the view's right axis. */
function pxPerMmAt(point) {
  const { right } = camera.basis();
  const a = screenOfMm(point);
  const b = screenOfMm(add(point, right));
  return a && b ? Math.hypot(b[0] - a[0], b[1] - a[1]) : 0;
}

/** The tube under the pointer: `{tube, pointMm}`, or null. Route mode is forgiving: a thin tube is hard to hit. */
function tubeAt(event) {
  if (!system?.harnessTubes.length || !panel) return null;
  const rect = canvas.getBoundingClientRect();
  const slack = system.routeMode ? 10 : 5;
  const hit = pickTube(system.harnessTubes, [event.clientX - rect.left, event.clientY - rect.top], screenOfMm, pxPerMmAt, slack);
  return hit ? { tube: system.harnessTubes[hit.index], pointMm: hit.pointMm } : null;
}

/** Report a click on a tube or handle; a harness replaces any board selection. */
function emitHarnessSelect(target, shiftKey = false) {
  if (!system) return;
  clearSelection();
  system.onHarness?.({
    type: "select",
    harness: target.harness,
    kind: target.kind,
    id: String(target.id),
    ...(target.pointMm ? { pointMm: [...target.pointMm] } : {}),
    shiftKey: Boolean(shiftKey),
  });
}

function emitHarnessDrag(phase, drag) {
  system?.onHarness?.({ type: "drag", phase, ...settleHarnessDrag(drag) });
}

/** Remember a press; it becomes a drag only after the threshold. */
function beginHarnessPress(event, target) {
  const drag = beginHarnessDrag({
    harness: target.harness,
    target,
    fromMm: target.fromMm,
    startPx: [event.clientX, event.clientY],
    basis: camera.basis(),
    pxPerMm: pxPerMmAt(target.fromMm),
  });
  drag.pointerId = event.pointerId;
  drag.capture = target.capture || "canvas";
  system.harnessDrag = drag;
  return drag;
}

/** Advance a press; true while it owns the pointer (so the camera never orbits). */
function advanceHarnessPointer(event) {
  const drag = system?.harnessDrag;
  if (!drag) return false;
  const next = advanceHarnessDrag(drag, [event.clientX, event.clientY]);
  if (next) system.harnessDrag = { ...next.drag, pointerId: drag.pointerId, capture: drag.capture };
  if (next && system.routeMode && system.move.allowed) emitHarnessDrag(next.phase, system.harnessDrag);
  return true;
}

function releaseHarnessCapture(drag) {
  const capture = drag?.capture === "overlay" ? harnessOverlayEl : canvas;
  try {
    if (drag?.pointerId != null && capture?.hasPointerCapture?.(drag.pointerId)) capture.releasePointerCapture(drag.pointerId);
  } catch {
    // A synthetic pointer cannot be captured; nothing to release.
  }
}

/** Release: a moved drag ends; a press that never moved selects its tube or handle. */
function finishHarnessPress(event) {
  const drag = system?.harnessDrag;
  if (!drag) return false;
  releaseHarnessCapture(drag);
  system.harnessDrag = null;
  if (system.routeMode && system.move.allowed && drag.moved) {
    emitHarnessDrag("end", drag);
    return true;
  }
  const select = drag.target.kind === "segment"
    ? { ...drag.target, harness: drag.harness, pointMm: drag.fromMm }
    : { ...drag.target, harness: drag.harness };
  emitHarnessSelect(select, event.shiftKey);
  return true;
}

/** Escape or pointercancel: a real drag announces its cancellation. */
function cancelHarnessDrag() {
  const drag = system?.harnessDrag;
  if (!drag) return false;
  releaseHarnessCapture(drag);
  system.harnessDrag = null;
  if (drag.moved && system.routeMode && system.move.allowed) emitHarnessDrag("cancel", drag);
  return true;
}

/** Route mode: `grab` over a tube, unchanged elsewhere. */
function updateHarnessCursor(event) {
  if (!system?.routeMode || !canvas) return;
  canvas.style.cursor = tubeAt(event) ? "grab" : "";
}

const SVG_NODE = "http://www.w3.org/2000/svg";

function overlayNode(tag, attributes = {}) {
  const node = document.createElementNS(SVG_NODE, tag);
  for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value);
  return node;
}

/** Rebuild the overlay's elements when the descriptor's handles or flags change. */
function buildHarnessOverlay() {
  const svg = harnessOverlayEl;
  if (!system || !svg) return;
  system.harnessOverlayDirty = false;
  if (!system.showHarnesses) {
    svg.replaceChildren();
    svg.toggleAttribute("hidden", true);
    system.harnessOverlay = { signature: "", items: [] };
    return;
  }
  const signature = JSON.stringify(system.harnesses.map((entry) => [entry.harness, entry.handles ?? null, entry.flags ?? null]));
  if (signature === system.harnessOverlay.signature) return;
  const { handles, flags } = harnessOverlayItems(system.harnesses);
  const nodes = [];
  const items = [];
  for (const flag of flags) {
    const group = overlayNode("g", { class: `harness-flag ${flag.kind}` });
    group.append(overlayNode("circle", { r: 15, class: "flag-ring" }));
    const width = Math.max(26, flag.label.length * 5.6 + 10);
    group.append(overlayNode("rect", { x: 20, y: -9, width: width.toFixed(1), height: 18, rx: 9, class: "flag-pill" }));
    const text = overlayNode("text", { x: 25, y: 4, class: "flag-label" });
    text.textContent = flag.label;
    group.append(text);
    nodes.push(group);
    items.push({ key: `flag:${flag.harness}:${flag.kind}:${flag.id}`, atMm: flag.atMm, node: group });
  }
  for (const handle of handles) {
    const key = `handle:${handle.harness}:${handle.kind}:${handle.id}`;
    const group = overlayNode("g", {
      class: `harness-handle ${handle.kind}${handle.selected ? " selected" : ""}`,
      "data-harness-handle": key,
      role: "button",
    });
    if (handle.selected) group.append(overlayNode("circle", { r: 11, class: "handle-halo" }));
    if (handle.kind === "branch-point") group.append(overlayNode("polygon", { points: "0,-6.5 6.5,0 0,6.5 -6.5,0", class: "handle-body" }));
    else if (handle.kind === "auto") group.append(overlayNode("circle", { r: 6, class: "handle-body auto" }));
    else group.append(overlayNode("circle", { r: 6, class: "handle-body" }), overlayNode("circle", { r: 2, class: "handle-dot" }));
    const title = overlayNode("title");
    title.textContent = handle.kind === "waypoint" ? "Waypoint" : handle.kind === "branch-point" ? "Branch point" : "Automatic breakout";
    group.append(title);
    nodes.push(group);
    items.push({ key, harness: handle.harness, kind: handle.kind, id: handle.id, positionMm: handle.positionMm, atMm: handle.positionMm, node: group });
  }
  svg.replaceChildren(...nodes);
  svg.toggleAttribute("hidden", !items.length);
  system.harnessOverlay = { signature, items };
}

/** Project every handle and flag for this frame. */
function updateHarnessOverlay() {
  const svg = harnessOverlayEl;
  if (!svg || !system) return;
  if (!system.showHarnesses) {
    if (!svg.hidden) svg.toggleAttribute("hidden", true);
    return;
  }
  if (system.harnessOverlayDirty) buildHarnessOverlay();
  const items = system.harnessOverlay.items;
  if (!items.length) {
    if (!svg.hidden) svg.toggleAttribute("hidden", true);
    return;
  }
  if (svg.hidden) svg.toggleAttribute("hidden", false);
  if (!panel) return;
  const rect = canvasRect();
  const overlayKey = `${system.harnessOverlay.signature}|${rect?.width || 0}x${rect?.height || 0}|${panel.matrix.join(",")}`;
  if (overlayKey === lastHarnessOverlayKey) return;
  lastHarnessOverlayKey = overlayKey;
  for (const item of items) {
    const at = screenOfMm(item.atMm);
    item.node.style.display = at ? "" : "none";
    if (at) item.node.setAttribute("transform", `translate(${at[0].toFixed(1)} ${at[1].toFixed(1)})`);
  }
}

/** A press on a handle (the overlay) starts a route drag or a click selection. */
function bindHarnessOverlay() {
  const svg = harnessOverlayEl;
  if (!svg) return;
  svg.addEventListener("pointerdown", (event) => {
    const node = event.target.closest?.("[data-harness-handle]");
    if (!system || !node) return;
    const item = system.harnessOverlay.items.find((entry) => entry.key === node.dataset.harnessHandle);
    if (!item || item.positionMm == null) return;
    event.preventDefault();
    event.stopPropagation();
    beginHarnessPress(event, {
      harness: item.harness, kind: item.kind, id: item.id, fromMm: item.positionMm, capture: "overlay",
    });
    try {
      svg.setPointerCapture(event.pointerId);
    } catch {
      // A synthetic pointer cannot be captured.
    }
  });
  svg.addEventListener("pointermove", (event) => {
    if (advanceHarnessPointer(event)) event.preventDefault();
  });
  svg.addEventListener("pointerup", (event) => {
    if (finishHarnessPress(event)) event.preventDefault();
  });
  svg.addEventListener("pointercancel", () => cancelHarnessDrag());
}

// ----- board labels -------------------------------------------------------------

function renderSystemLabels() {
  if (!systemLabelsEl) return;
  system.labelsDrawn = null; // new label elements start unplaced
  // A child part belongs to its parent's label; it is not labelled itself.
  systemLabelsEl.replaceChildren(...system.placed.filter((item) => !item.child).map((item) => {
    const label = document.createElement("div");
    label.className = `scene-label${item.standIn ? ` stand-in ${item.standIn}` : ""}`;
    const name = document.createElement("strong");
    name.textContent = item.occurrence.label || item.occurrence.displayPath || item.occurrence.path;
    label.append(name);
    const note = item.standIn ? STAND_INS[item.standIn]?.label : "";
    if (note) {
      const span = document.createElement("span");
      span.textContent = note;
      label.append(span);
    }
    item.label = label;
    return label;
  }));
}

function updateSystemLabels() {
  if (!systemLabelsEl || !panel) return;
  systemLabelsEl.hidden = !system.showLabels;
  if (!system.showLabels) {
    system.labelsDrawn = null;
    return;
  }
  const rect = canvas.getBoundingClientRect();
  const selected = selectionKey();
  // R5: labels move only when the view, the selection or the placements change, not on pulse frames.
  const key = `${selected}|${rect.width}x${rect.height}|${Array.prototype.join.call(panel.matrix, ",")}`;
  if (system.labelsDrawn?.placed === system.placed && system.labelsDrawn.key === key) return;
  system.labelsDrawn = { placed: system.placed, key };
  const sx = rect.width / Math.max(1, canvas.width);
  const sy = rect.height / Math.max(1, canvas.height);
  for (const item of system.placed) {
    if (!item.label) continue;
    const [x0, y0, , x1, y1, z1] = item.worldBounds;
    const pixel = projectToViewport(panel.matrix, [(x0 + x1) / 2, (y0 + y1) / 2, z1], panel.viewport);
    const visible = pixel && pixel.x >= 0 && pixel.y >= 0 && pixel.x <= canvas.width && pixel.y <= canvas.height;
    item.label.hidden = !visible;
    if (visible) item.label.style.transform = `translate(${(pixel.x * sx).toFixed(1)}px, ${(pixel.y * sy).toFixed(1)}px) translate(-50%, -100%)`;
    item.label.classList.toggle("selected", selected === item.occurrence.path);
  }
}

// ----- the system frame's idle skip -----------------------------------------------

// SB2-30a: a frame draws only when something it shows changed: the renderers'
// version (placements, moves, components and parts loading all bump it), the
// draw state the per-frame inputs carry, and the camera. Lit nets pulse, at 30 fps (R3).
const lastSystemRender = {
  scene: null,
  key: "",
  sceneVersion: -1,
  inputsVersion: -1,
  tubeVersion: -1,
  width: 0,
  height: 0,
  showBoard: true,
  showComponents: true,
  isolateNet: false,
  activeNetId: 0,
  selectedFeatureId: 0,
  selectedOccurrence: 0,
  realisticColors: true,
  mode: "",
  showLabels: true,
  explode: 0,
  emphasis: false,
  boardKey: "",
  selection: null,
  matrix: new Float32Array(16),
  at: 0,
  movedAt: 0,
  interactive: false,
};

function systemFrameNeedsRender(now, emphasis) {
  const matrix = panel.matrix;
  let moved = false;
  for (let index = 0; index < 16; index += 1) {
    if (matrix[index] !== lastSystemRender.matrix[index]) {
      moved = true;
      break;
    }
  }
  // A new scene (another system, or the same one reloaded) always draws its first frame at full quality.
  let sceneReset = false;
  if (lastSystemRender.scene !== system.scene) {
    lastSystemRender.scene = system.scene;
    sceneReset = true;
    moved = true;
  }
  if (lastSystemRender.dragged) moved = true;
  lastSystemRender.dragged = false;
  const sceneVersion = system.scene.host.sceneVersion;
  const inputsVersion = system.inputsVersion;
  const tubeVersion = system.scene.tubeVersion;
  const sel = selectionKey();
  const stateChanged = sceneReset
    || lastSystemRender.key === ""
    || lastSystemRender.sceneVersion !== sceneVersion
    || lastSystemRender.inputsVersion !== inputsVersion
    || lastSystemRender.tubeVersion !== tubeVersion
    || lastSystemRender.width !== canvas.width
    || lastSystemRender.height !== canvas.height
    || lastSystemRender.showBoard !== state.showBoard
    || lastSystemRender.showComponents !== state.showComponents
    || lastSystemRender.isolateNet !== state.isolateNet
    || lastSystemRender.activeNetId !== state.activeNetId
    || lastSystemRender.selectedFeatureId !== state.selectedFeatureId
    || lastSystemRender.selectedOccurrence !== state.selectedOccurrence
    || lastSystemRender.realisticColors !== state.realisticColors
    || lastSystemRender.mode !== state.mode
    || lastSystemRender.showLabels !== system.showLabels
    || lastSystemRender.explode !== system.explode
    || lastSystemRender.emphasis !== emphasis
    || lastSystemRender.boardKey !== board.key
    || lastSystemRender.selection !== sel;
  const recordState = () => {
    lastSystemRender.key = "ok";
    lastSystemRender.sceneVersion = sceneVersion;
    lastSystemRender.inputsVersion = inputsVersion;
    lastSystemRender.tubeVersion = tubeVersion;
    lastSystemRender.width = canvas.width;
    lastSystemRender.height = canvas.height;
    lastSystemRender.showBoard = state.showBoard;
    lastSystemRender.showComponents = state.showComponents;
    lastSystemRender.isolateNet = state.isolateNet;
    lastSystemRender.activeNetId = state.activeNetId;
    lastSystemRender.selectedFeatureId = state.selectedFeatureId;
    lastSystemRender.selectedOccurrence = state.selectedOccurrence;
    lastSystemRender.realisticColors = state.realisticColors;
    lastSystemRender.mode = state.mode;
    lastSystemRender.showLabels = system.showLabels;
    lastSystemRender.explode = system.explode;
    lastSystemRender.emphasis = emphasis;
    lastSystemRender.boardKey = board.key;
    lastSystemRender.selection = sel;
  };
  if (moved) {
    const interactive = !sceneReset && lastSystemRender.at > 0;
    lastSystemRender.matrix.set(matrix);
    lastSystemRender.at = now;
    if (interactive) lastSystemRender.movedAt = now;
    lastSystemRender.interactive = interactive;
    if (stateChanged) recordState();
    lastSystemRender.key = "";
    return { draw: true, inputsDirty: stateChanged };
  }
  const pingAge = system.cachedXray ? highlightPingAge(now, system.cachedLitKey) : null;
  // X-ray pings once and then holds still.
  const animating = pingAge == null ? Boolean(emphasis || state.activeNetId || state.selectedFeatureId) : pingAge < PING_SECONDS;
  // R3: with the view still, only the highlight pulse moves; a slow sine needs no more than 30 fps.
  const pulse = animating && now - lastSystemRender.at >= PULSE_FRAME_MS;
  const settleDue = lastSystemRender.interactive && now - lastSystemRender.movedAt >= INTERACTIVE_SETTLE_MS;
  const stale = settleDue || stateChanged || pulse || now - lastSystemRender.at > IDLE_REFRESH_MS;
  if (!stale) return { draw: false, inputsDirty: false };
  const keepInteractive = lastSystemRender.interactive && !settleDue && state.dragging;
  lastSystemRender.interactive = keepInteractive;
  recordState();
  lastSystemRender.at = now;
  return { draw: true, inputsDirty: stateChanged };
}


/** Port members both mounts share: selection, lit nets and the view controls. */
function sharedPortMembers(token) {
  return {
    /** Whether this port still drives the page-wide viewer session. */
    isCurrent() {
      return viewerSessionActive(token);
    },
    nets: () => board.scene.nets,
    quietly(apply) {
      suppressSelectionChange = true;
      try {
        apply();
      } finally {
        suppressSelectionChange = false;
      }
    },
    // Whether a host selection is the echo of the viewer's last one (taken once).
    takeEcho(selection) {
      const echo = isSelectionEcho(selection, emittedSelection);
      emittedSelection = null;
      return echo;
    },
    selectNet,
    selectFeature,
    selectComponent: selectComponentReference,
    clearSelection,
    anyEmphasis,
    showNetProbe: applyNetProbeVisibility,
    restoreVisibility: restoreViewVisibilityPrefs,
    isolating: () => state.isolateNet,
    isolateLitNets: applyNetIsolationLayers,
    setNetIsolation,
    setGpuBudget(bytes) {
      state.gpuBudgetBytes = bytes;
      for (const item of system ? system.boards.values() : [board]) item.tiersCheckedAt = 0;
    },
    setStatsOverlay,
    stats: sceneStats,
    // Query the pick target at a client point without changing the selection.
    pickAt(clientX, clientY) {
      return pickHitAt(clientX, clientY);
    },
    getViewState: pcbViewState,
    setLayerVisible,
    applyLayerPreset,
    setShowBoard,
    setShowComponents,
    setShowPlaceholders,
    setShowVias,
    setRealisticColors,
    setBoardAppearance,
    setBoardLayerVisible,
    setSeparation,
    setNavigationSensitivity,
    showNetLayers,
  };
}

function releaseInsets() {
  insetGpu.depth?.destroy();
  Object.assign(insetGpu, { canvas: null, context: null, depth: null, depthView: null, width: 0, height: 0 });
  insetViews.clear();
  insetListeners.clear();
  lastFrameInputs = null;
}

/**
 * The PCB 3D controls a host renders in place of the built-in panel. Coalesced
 * to one callback per task: a single click can touch several of these fields.
 */
function notifyViewStateChange() {
  if (!viewStateChangeCallback || viewStateChangeQueued) return;
  viewStateChangeQueued = true;
  queueMicrotask(() => {
    viewStateChangeQueued = false;
    viewStateChangeCallback?.(pcbViewState());
  });
}

function pcbViewState() {
  const selected = state.mode === "3d" ? board.visible3dLayers : board.desiredCompareLayers;
  return {
    mode: state.mode,
    layers: board.scene.copperLayers.map((layer) => ({
      id: Number(layer.id),
      name: String(layer.name),
      color: rgbCss(layerColor(layer)),
      visible: selected.has(Number(layer.id)),
    })),
    boardLayers: boardLayerViews(),
    showBoard: boardShown(),
    showComponents: state.showComponents,
    showPlaceholders: state.showPlaceholders,
    showVias: state.showVias,
    realisticColors: state.realisticColors,
    appearance: appearanceView(board.stackup, state.appearance),
    separation: system ? system.separation.get(selectedBoardKey()) || 0 : state.separation,
    navigationSensitivity: state.navigationSensitivity,
    isolateNet: state.isolateNet,
    hasNet: Boolean(state.activeNetId) || anyEmphasis(),
    // SB2-31e: a layer section per placed board, and the placement holding the selection.
    ...(system ? { boards: systemBoardViews(), selectedBoard: selectedBoardKey() } : {}),
  };
}

function emitSelectionChange(selection, part = null) {
  // Move mode follows the selection to its top-level instance (SB2-29).
  if (system?.move.enabled) retargetMove();
  if (suppressSelectionChange) return;
  emittedSelection = selection;
  // In a system scene every selection names its occurrence (SB2-24): the board's
  // own, or the body holding it. A picked child part also names itself.
  const occurrence = system?.bodyKey ?? (board.renderer && !board.renderer.identityOnly
    ? board.renderer.occurrenceKeys[state.selectedOccurrence] : null);
  const detail = selection && occurrence != null ? { ...selection, occurrence } : selection;
  selectionChangeCallback?.(detail && part ? { ...detail, part } : detail);
}

function selectOccurrenceByKey(key) {
  const index = board.renderer?.occurrenceKeys.indexOf(String(key)) ?? -1;
  if (index >= 0) state.selectedOccurrence = index;
}

// Board-local runtime bounds placed at the selected occurrence.
function placedBounds(bounds) {
  if (!bounds || !board.renderer || board.renderer.identityOnly) return bounds;
  const model = board.renderer.occurrenceMatrices[state.selectedOccurrence];
  return model ? transformBounds(model, bounds) : bounds;
}

function netSelection(net, feature = null) {
  if (!net) return null;
  return {
    kind: "net",
    sourceContext: "3D",
    netName: String(net.name || ""),
    netUid: String(net.uid || "") || undefined,
    netCode: Number(net.id || 0) || undefined,
    featureId: Number(feature?.id || 0) || undefined,
    uuid: String(feature?.sourceUid || "") || undefined,
  };
}

function featureSelection(feature, b = board) {
  if (!feature) return null;
  const reference = componentReferenceFromFeature(feature);
  const pin = String(feature.padNumber || feature.pin || feature.pinNumber || "");
  const net = b.scene.nets.find((item) => Number(item.id) === Number(feature.netId || 0));
  if (reference && pin) {
    return {
      kind: "terminal",
      sourceContext: "3D",
      reference,
      pin,
      netUid: net?.uid,
      netName: net?.name,
      netCode: net ? Number(net.id) : undefined,
      uuid: String(feature.sourceUid || "") || undefined,
      featureId: Number(feature.id || 0) || undefined,
    };
  }
  if (reference) {
    const component = findTopologyComponent(reference, b);
    return {
      kind: "component",
      sourceContext: "3D",
      reference,
      componentUid: component?.uid,
      uuid: String(feature.sourceUid || "") || undefined,
      featureId: Number(feature.id || 0) || undefined,
    };
  }
  return netSelection(net, feature);
}

function applyComponentProbeVisibility() {
  state.showBoard = true;
  state.showComponents = true;
  syncNetIsolationControls();
  if (typeof refreshControls === "function") refreshControls();
}

/** Whether any net is lit: on this board, or a system net on any board. */
function anyEmphasis() {
  return Boolean(board.highlightedNetIds.size || state.activeNetId || system?.emphasisSets.length);
}

/** Net ids drawn emphasised: the active (inspected) net plus the highlight set. */
function emphasizedNetIds() {
  const ids = new Set(board.highlightedNetIds);
  if (state.activeNetId) ids.add(Number(state.activeNetId));
  return ids;
}

function applyNetProbeVisibility() {
  // An analytic board shows a lit net in X-ray instead (3D; layer mode draws only copper), so the
  // board and parts stay as the user set them. The snapshot is still taken: clearing restores it.
  // A system is in X-ray as a whole, whichever of its boards holds the selection (none, at first).
  if (board.analytic || (system && systemBoards().some((b) => b.analytic))) {
    if (state.showBoard || state.showComponents) {
      state.savedShowBoard = state.showBoard;
      state.savedShowComponents = state.showComponents;
    }
    return;
  }
  applyNetProbePrefs(state);
  syncNetIsolationControls();
  if (typeof refreshControls === "function") refreshControls();
}

function restoreViewVisibilityPrefs() {
  applyRestorePrefs(state);
  restoreNetLayers();
  syncNetIsolationControls();
  if (typeof refreshControls === "function") refreshControls();
}

/**
 * Fetch a board's scene manifest and index it: layers, nets, features, tiles,
 * and the default visible layer sets. False when the session ended meanwhile.
 */
async function indexBoardScene(b, token, performanceTimings = {}) {
  const manifestPath = b.semanticGeometry.assets?.scene_manifest || b.semanticGeometry.semantic_gltf?.path;
  let started = performance.now();
  if (b.semanticGeometry.analytic) {
    // V2a: the scene comes from the bundle's pack header and stackup, not a mesh manifest.
    if (!(await openAnalyticSource(b, token, performanceTimings))) return false;
  } else if (manifestPath) {
    b.scene.manifestUrl = new URL(manifestPath, location.href).toString();
    b.scene.manifest = await fetchJson(b.scene.manifestUrl, b);
    performanceTimings.scene_manifest_fetch_parse_ms = performance.now() - started;
    if (!viewerSessionActive(token)) return false;
    if (b.scene.manifest.schema !== "prism.semantic_gltf_a0") {
      throw new Error(`Unsupported scene schema: ${b.scene.manifest.schema}`);
    }
  } else {
    b.scene.manifest = {
      schema: "prism.semantic_gltf_partial.a0",
      bbox: null,
      layers: [],
      nets: [],
      objectFeatures: [],
      components: [],
      tiles: [],
      barrels: [],
    };
    performanceTimings.scene_manifest_fetch_parse_ms = 0;
  }

  started = performance.now();
  b.scene.layers = b.scene.manifest.layers || [];
  b.scene.copperLayers = b.scene.layers.filter(
    (layer) => layer.role === "copper" || String(layer.name).endsWith(".Cu"),
  );
  b.scene.nets = b.scene.manifest.nets || [];
  for (const feature of b.scene.manifest.objectFeatures || []) {
    b.scene.features.set(Number(feature.id), { ...feature, bounds: runtimeBounds(feature.boundsMm) });
  }
  for (const component of b.scene.manifest.components || []) {
    b.scene.componentFeatures.set(component.designator, component);
    b.scene.features.set(Number(component.featureId), {
      ...component,
      kind: "component",
      sourceUid: component.uid,
      netId: 0,
      // An analytic board's components know their body (analytic-scene.js); mesh ones learn it from the GLB.
      bounds: runtimeBounds(component.boundsMm),
    });
  }
  for (const tile of b.scene.manifest.tiles || []) b.scene.tiles.set(tile.id, tile);
  performanceTimings.scene_manifest_index_ms = performance.now() - started;

  const defaultCompareLayers = defaultPcbCompareLayers(b);
  for (const layerId of defaultCompareLayers) {
    b.compareLayers.add(layerId);
    b.desiredCompareLayers.add(layerId);
  }
  for (const layer of b.scene.copperLayers) b.visible3dLayers.add(Number(layer.id));

  return true;
}

async function boot(token, performanceTimings = {}, onPerformanceEvent = null) {
  const bootStarted = performance.now();
  // Start fetching components.glb in parallel with analytic_pack, WASM compile,
  // and WebGPU pipeline prewarm on machines with >4 GB RAM; on <=4 GB devices,
  // defer the raw GLB fetch until analytic lowering completes to cap peak RAM.
  const componentsAssetPath = board.semanticGeometry.assets?.components_glb;
  const lowRamDevice =
    typeof navigator !== "undefined"
    && typeof navigator.deviceMemory === "number"
    && navigator.deviceMemory <= 4;
  const prefetchedComponents = componentsAssetPath && !board.deferComponents && !lowRamDevice
    ? fetchAssetBytes(componentsAssetPath, board).catch(() => null)
    : null;
  // An analytic board's renderer starts at once and its pipelines compile
  // while the pack is fetched, opened and lowered (V2a), not at the first frame.
  const early = board.semanticGeometry.analytic
    ? Renderer.create(canvas).then((renderer) => {
      void AnalyticRenderer.prewarm(renderer);
      return renderer;
    })
    : null;
  const letGo = () => { if (early) void early.then((renderer) => renderer?.dispose?.()).catch(() => {}); };
  try {
    if (!(await indexBoardScene(board, token, performanceTimings))) {
      letGo();
      return;
    }
  } catch (error) {
    // The board could not be read, so nothing else will free the device.
    letGo();
    throw error;
  }

  let started = performance.now();
  board.renderer = early ? await early : await Renderer.create(canvas);
  performanceTimings.webgpu_renderer_create_ms = performance.now() - started;
  if (!viewerSessionActive(token)) {
    board.renderer?.dispose?.();
    board.renderer = null;
    return;
  }
  board.renderer.setBarrels(barrelsAtCopperFaces(board.scene.manifest.barrels, board.scene.manifest.layers));
  applyCopperColors();
  started = performance.now();
  const boardBounds = await loadAnalyticBoard(token, board, performanceTimings);
  performanceTimings.board_fetch_parse_upload_ms = performance.now() - started;
  if (!viewerSessionActive(token)) return;
  board.scene.runtimeBounds = boardBounds || runtimeBoundsFromGltf(board.scene.manifest.bbox);
  camera = new CameraController(board.scene.runtimeBounds);
  camera.setNavigationSensitivity(state.navigationSensitivity);
  if (legacyWorkspacesEnabled) {
    await loadSchematicWorld(token);
    if (!viewerSessionActive(token)) return;
    await loadBom(token);
    if (!viewerSessionActive(token)) return;
  }
  started = performance.now();
  renderControls();
  bindInteractions();
  if (legacyWorkspacesEnabled) {
    bindSchematicInteractions();
    bindWorkspaceTabs();
  }
  bindPanelTabs();
  bindGizmoInteraction();
  performanceTimings.controls_and_bindings_ms = performance.now() - started;
  const stageLabels = {
    "board-ready": "Board ready · components and semantic layers are still generating",
    "components-ready": "Board and components ready · semantic layers are still generating",
    "semantic-ready": "WebGPU semantic glTF active",
  };
  statusEl.textContent = stageLabels[board.viewerReadiness.stage] || "Loading 3D assets";
  // Progressive reveal: render the analytic PCB immediately on first frame and
  // stream 3D components in asynchronously (decoded off the main thread in a worker).
  scheduleFrame(token);
  if (board.semanticGeometry.assets?.components_glb && !board.deferComponents) {
    const componentsStarted = performance.now();
    const components = loadComponents(token, board, prefetchedComponents);
    void components.then(() => {
      if (!viewerSessionActive(token)) return;
      addFootprintPlaceholders(boardBounds);
      board.renderer?.invalidate?.();
      onPerformanceEvent?.({
        schema: "prism.semantic_viewer_performance.a0",
        milestone: "components-loaded",
        readiness_stage: board.viewerReadiness.stage,
        elapsed_ms: performance.now() - componentsStarted,
        bytes_loaded: board.loadedBytes,
      });
    }).catch(() => {});
  } else {
    addFootprintPlaceholders(boardBounds);
  }
  started = performance.now();
  await new Promise((resolve) => requestAnimationFrame(resolve));
  performanceTimings.first_frame_wait_ms = performance.now() - started;
  performanceTimings.boot_total_ms = performance.now() - bootStarted;
}

async function loadSchematicWorld(token = activeViewerToken) {
  const nativePath = board.semanticGeometry.assets?.schematic_native_manifest
    || board.semanticGeometry.schematic_vector?.path
    || board.semanticGeometry.schematic_scene?.path;
  const fallbackPath = board.semanticGeometry.assets?.schematic_manifest
    || board.semanticGeometry.schematic_world?.path;
  const tab = query("[data-workspace=schematic]");
  if (!nativePath && !fallbackPath) {
    tab.disabled = true;
    tab.title = "No schematic world assets are available";
    return;
  }
  const candidates = [nativePath, fallbackPath].filter(Boolean);
  let lastError = null;
  for (const path of candidates) {
    try {
      schematicScene.manifestUrl = new URL(path, location.href).toString();
      const nextRenderer = await SchematicWorldRenderer.create(schematicCanvas, schematicScene.manifestUrl);
      if (!viewerSessionActive(token)) return;
      schematicRenderer = nextRenderer;
      schematicRenderer.setFlowOverlayCanvas(schematicFlowOverlay);
      break;
    } catch (error) {
      lastError = error;
      schematicRenderer = null;
      if (path === fallbackPath) throw error;
    }
  }
  if (!schematicRenderer) throw lastError || new Error("Failed to load schematic viewer assets");
  schematicScene.manifest = schematicRenderer.manifest;
  schematicScene.pages = schematicRenderer.pages;
  schematicScene.byId = new Map(schematicScene.pages.map((page) => [page.id, page]));
  state.selectedPageId = schematicScene.pages[0]?.id || "";
  schematicRenderer.selectedPageId = state.selectedPageId;
  const svgDomEnabled = !["native", "legacy", "webgpu"].includes(String(schematicScene.rendererMode).toLowerCase());
  if (svgDomEnabled) {
    schematicDomRenderer = SvgDomSchematicRenderer.create(
      schematicDomLayer,
      schematicScene.manifestUrl,
      schematicScene.manifest,
      schematicRenderer.featuresByPage,
      {
        onSelect: selectSchematicDomSelection,
        onBlank: clearSchematicSelection,
        onHighlightNet: highlightSchematicNetByUid,
        onOpenPage: openSchematicDomTarget,
        onFallback: (reason) => {
          schematicScene.domFallbackReason = reason;
          console.warn(reason);
        },
      },
    );
    void schematicDomRenderer.preloadPages(schematicScene.pages);
  }
  void schematicRenderer.preloadOverview();
}

async function loadBom(token = activeViewerToken) {
  const bomPath = board.semanticGeometry.assets?.bom || board.semanticGeometry.bom?.path;
  const tab = query("[data-workspace=bom]");
  if (!bomPath) {
    if (tab) {
      tab.disabled = true;
      tab.title = "No BoM artifact is available";
    }
    return;
  }
  try {
    const nextViewer = await BomViewer.create(bomViewEl, new URL(bomPath, location.href).toString(), {
      onSelectReference: (reference) => selectComponentReference(reference, true),
    });
    if (!viewerSessionActive(token)) return;
    bomViewer = nextViewer;
  } catch (error) {
    if (!viewerSessionActive(token)) return;
    console.warn(error);
    if (tab) {
      tab.disabled = true;
      tab.title = error?.message || "BoM artifact could not be loaded";
    }
  }
}

async function fetchJson(url, b = board) {
  const signal = b?.abort?.signal;
  if (b.assetCache) return b.assetCache.fetchJson(String(url), { signal });
  const response = await fetch(url, { cache: "default", signal });
  if (!response.ok) throw new Error(`Failed to load ${url}: ${response.status}`);
  return response.json();
}

/**
 * SB2-87: GPU uploads per frame are capped, so tiles finishing together upload
 * over a few frames instead of stalling one. A single upload larger than the
 * cap still goes, alone in its frame.
 */
const UPLOAD_BYTES_PER_FRAME = 24 * 1024 * 1024;
const uploadFrame = { bytes: 0, waiting: null };
async function uploadBudget(bytes) {
  for (;;) {
    if (uploadFrame.bytes === 0 || uploadFrame.bytes + bytes <= UPLOAD_BYTES_PER_FRAME) {
      uploadFrame.bytes += bytes;
      uploadFrame.waiting ??= new Promise((resolve) => requestAnimationFrame(() => {
        uploadFrame.bytes = 0;
        uploadFrame.waiting = null;
        resolve();
      }));
      return;
    }
    await uploadFrame.waiting;
  }
}

function estimatePrimitiveGpuBytes(primitive) {
  if (primitive.packed) return primitive.packed.vertices.byteLength + primitive.packed.indices.byteLength;
  return primitiveGpuBytes(primitive.position.length / 3, primitive.indices.length);
}

/**
 * SB2-85 (user, 2026-10-08): an exploded or hidden board (a net probe hides it)
 * shows all inner copper, as before; an opaque board, whose substrate hides it,
 * draws only the lit nets' inner copper, or none while nothing is lit.
 */
function innerCopperMode(revealed, lit) {
  return revealed ? "all" : lit ? "lit" : "none";
}

/** Inner-layer tiles load only when all inner copper shows; otherwise only those with a lit net (SB2-81, SB2-85). */
function innerCopperDeferred(b) {
  return Boolean(b.renderer) && b.renderer.innerCopperMode !== "all";
}

function compareResidencyLayers() {
  if (state.mode !== "layer") return board.compareLayers;
  if (compareTransition.phase === "idle") return board.compareLayers;
  return unionSets(compareTransition.previous, compareTransition.target);
}

function compareRenderLayers() {
  if (state.mode !== "layer") return board.visible3dLayers;
  if (compareTransition.phase === "reveal") return unionSets(compareTransition.previous, compareTransition.target);
  return board.compareLayers;
}

function defaultPcbCompareLayers(b = board) {
  return new Set(b.scene.copperLayers.map((layer) => Number(layer.id)).filter(Number.isFinite));
}

function unionSets(...sets) {
  const output = new Set();
  for (const set of sets) {
    for (const value of set || []) output.add(Number(value));
  }
  return output;
}

function boundsIntersectsClip(bounds, matrix) {
  const corners = [
    [bounds[0], bounds[1], bounds[2]],
    [bounds[3], bounds[1], bounds[2]],
    [bounds[0], bounds[4], bounds[2]],
    [bounds[3], bounds[4], bounds[2]],
    [bounds[0], bounds[1], bounds[5]],
    [bounds[3], bounds[1], bounds[5]],
    [bounds[0], bounds[4], bounds[5]],
    [bounds[3], bounds[4], bounds[5]],
  ].map((point) => clipPoint(matrix, point));
  const planes = [
    (point) => point[0] < -point[3],
    (point) => point[0] > point[3],
    (point) => point[1] < -point[3],
    (point) => point[1] > point[3],
    (point) => point[2] < 0,
    (point) => point[2] > point[3],
  ];
  return !planes.some((outside) => corners.every(outside));
}

function clipPoint(matrix, point) {
  const x = point[0];
  const y = point[1];
  const z = point[2];
  return [
    matrix[0] * x + matrix[4] * y + matrix[8] * z + matrix[12],
    matrix[1] * x + matrix[5] * y + matrix[9] * z + matrix[13],
    matrix[2] * x + matrix[6] * y + matrix[10] * z + matrix[14],
    matrix[3] * x + matrix[7] * y + matrix[11] * z + matrix[15],
  ];
}

function sceneRuntimeBounds(b = board) {
  return b.scene.runtimeBounds || runtimeBoundsFromGltf(b.scene.manifest?.bbox);
}

// Outer copper is the first and last copper layer by height; the rest sit inside the b.
function isInnerCopperLayer(layerId, b = board) {
  return innerCopperLayer(layerId, b.scene.copperLayers);
}

// What the cull pass needs to size occurrences on screen (SB2-25): the eye, and
// pixels per runtime unit at unit distance (perspective) or flat (orthographic).
function cameraLod(viewportHeight, orthographic) {
  const { back } = camera.basis();
  const useOrtho = Boolean(orthographic || camera.orthographic);
  return {
    eye: add(camera.focus, scale(back, camera.distance)),
    orthographic: useOrtho,
    pixelScale: useOrtho
      ? viewportHeight / Math.max(1e-9, camera.orthoScale)
      : viewportHeight / 2 / Math.tan(camera.fov / 2),
  };
}

// Scene numbers for the stats overlay and for measurements through the element.
function sceneStats() {
  if (system) return systemStats();
  const counts = board.renderer?.cullCounts || { full: 0, board: 0, body: 0, box: 0, culled: 0 };
  const single = !board.renderer || board.renderer.identityOnly;
  return {
    occurrences: board.renderer?.occurrenceMatrices.length || 0,
    lod: single ? { full: 1, board: 0, body: 0, box: 0, culled: 0 } : { ...counts },
    triangles: board.renderer?.frameStats.triangles || 0,
    draws: board.renderer?.frameStats.draws || 0,
    highlightDraws: board.renderer?.frameStats.highlightDraws || 0,
    highlightPixels: board.renderer?.frameStats.highlightPixels || 0,
    gpuMemoryBytes: board.renderer?.gpuMemoryBytes() || 0,
    gpuBreakdown: board.renderer?.gpuMemoryBreakdown() || null,
    gpuBudgetBytes: state.gpuBudgetBytes,
    componentTier: board.scene.componentTier,
    componentEvictions: board.scene.componentEvictions,
    tileEvictions: board.tileEvictions,
    visibleTileMisses: board.visibleTileMisses || 0,
    cache: board.assetCache ? board.assetCache.summary() : { enabled: false },
    frameIntervalMs: state.frameIntervalMs,
    frameIntervalP95Ms: state.frameIntervalP95Ms,
    frameCpuMs: state.frameCpuMs,
    frameCpuP95Ms: state.frameCpuP95Ms,
    fps: state.fps,
  };
}

// The same numbers over every board of a system scene.
function systemStats() {
  const boards = systemBoards();
  const tiers = boards.map((b) => b.scene.componentTier);
  return {
    occurrences: system.scene.occurrenceCount || 0,
    lod: system.scene.cullCounts(),
    triangles: system.scene.frameStats.triangles,
    draws: system.scene.frameStats.draws,
    gpuMemoryBytes: system.scene.gpuMemoryBytes(),
    gpuBreakdown: system.scene.gpuMemoryBreakdown(),
    gpuBudgetBytes: state.gpuBudgetBytes,
    componentTier: `${tiers.filter((tier) => tier === "loaded").length}/${boards.length} loaded`,
    componentEvictions: boards.reduce((sum, b) => sum + b.scene.componentEvictions, 0),
    tileEvictions: boards.reduce((sum, b) => sum + b.tileEvictions, 0),
    visibleTileMisses: boards.reduce((sum, b) => sum + (b.visibleTileMisses || 0), 0),
    cache: boards.find((b) => b.assetCache)?.assetCache.summary() || { enabled: false },
    frameIntervalMs: state.frameIntervalMs,
    frameIntervalP95Ms: state.frameIntervalP95Ms,
    frameCpuMs: state.frameCpuMs,
    frameCpuP95Ms: state.frameCpuP95Ms,
    fps: state.fps,
  };
}

function setStatsOverlay(visible) {
  state.showStats = Boolean(visible);
  if (sceneStatsEl) sceneStatsEl.hidden = !state.showStats;
  updateSceneStats();
}

function updateSceneStats() {
  if (!sceneStatsEl || !state.showStats) return;
  const stats = sceneStats();
  const { full, board: boardLod, body, box, culled } = stats.lod;
  const rows = [
    ["Occurrences", `${stats.occurrences} (${full + boardLod + body + box} visible)`],
    ["Detail", `${full} full · ${boardLod} board · ${body} body · ${box} box · ${culled} culled`],
    ["Triangles", stats.triangles.toLocaleString()],
    ["Draws", stats.draws.toLocaleString()],
    ["GPU memory", `${(stats.gpuMemoryBytes / 1048576).toFixed(1)} / ${(stats.gpuBudgetBytes / 1048576).toFixed(0)} MB`],
    ["Components", `${stats.componentTier}${stats.componentEvictions ? ` · ${stats.componentEvictions} evicted` : ""}`],
    ["Cache", stats.cache.enabled ? `${stats.cache.hits} hits · ${stats.cache.misses} misses · ${(stats.cache.bytes / 1048576).toFixed(0)} MB` : "off"],
    ["Frame", `${stats.frameIntervalMs.toFixed(1)} ms · p95 ${stats.frameIntervalP95Ms.toFixed(1)}`],
    ["CPU", `${stats.frameCpuMs.toFixed(2)} ms · p95 ${stats.frameCpuP95Ms.toFixed(2)}`],
    ["FPS", stats.fps.toFixed(0)],
  ];
  sceneStatsEl.innerHTML = rows.map(([key, value]) => `<dt>${key}</dt><dd>${value}</dd>`).join("");
}



function pasteLayerId(primitive, b = board) {
  return pasteLayerIdFor(primitive, b.scene.copperLayers);
}

/** Decode a design's models once for it and the copies of it that are still loading. */
function decodeForCopies(url, b, decode) {
  const decodes = system.componentDecodes;
  let made = decodes.get(url);
  if (!made) {
    made = { decoded: decode(), taken: new Set() };
    decodes.set(url, made);
    // A failed one is tried again by whoever asks next.
    made.decoded.catch(() => { if (decodes.get(url) === made) decodes.delete(url); });
  }
  made.taken.add(b);
  const coming = [...system.boards.values()].some((other) => other.bundleUrl === b.bundleUrl && !made.taken.has(other)
    && (other.loadState === "waiting" || other.loadState === "loading"));
  if (!coming) decodes.delete(url);
  return made.decoded;
}

async function loadComponents(token = activeViewerToken, b = board, prefetchedBytes = null) {
  const path = b.semanticGeometry.assets?.components_glb;
  if (!path || b.scene.componentTier !== "idle") return;
  b.scene.componentTier = "loading";
  let decoded;
  try {
    const url = new URL(path, location.href).toString();
    const signal = b.abort?.signal;
    const decode = async () => {
      const fetchSignal = system ? system.abort?.signal : signal;
      const bytes = (prefetchedBytes ? await prefetchedBytes : null)
        || (await (assetFetcher(b, fetchSignal) ? assetFetcher(b, fetchSignal)(url) : fetch(url, { cache: "no-store", signal: fetchSignal }).then((res) => {
          if (!res.ok) throw new Error(`Failed to load ${url}: ${res.status}`);
          return res.arrayBuffer();
        })));
      if (!viewerSessionActive(token) || fetchSignal?.aborted) return null;
      return decodeComponentGlbBytes(bytes, {
        componentFeatures: b.scene.componentFeatures,
        zOffset: Number(b.scene.manifest?.componentsZOffsetMm || 0) / 1000,
      });
    };
    decoded = await (system ? decodeForCopies(url, b, decode) : decode());
    if (!decoded || signal?.aborted) {
      b.scene.componentTier = "idle";
      return;
    }
  } catch (error) {
    if (b.abort?.signal?.aborted || system?.abort?.signal?.aborted) {
      b.scene.componentTier = "idle";
      return;
    }
    if (viewerSessionActive(token)) {
      const retry = noteComponentFailure(b.scene.componentFailures, performance.now());
      b.scene.componentFailures = retry.failures;
      b.scene.componentRetryAt = retry.retryAt;
      b.scene.componentTier = "failed";
    }
    throw error;
  }
  if (!viewerSessionActive(token) || b.abort?.signal?.aborted) return;
  if (!b.renderer) {
    b.scene.componentTier = "idle";
    return;
  }
  const { draws, byteLength, featureBounds, componentNodeCounts } = decoded;
  // SB2-87: wait for upload budget unless the host arena already holds these shared buffers.
  const owner = b.renderer.shareFrom || b.renderer;
  const shareBase = b.semanticGeometry.assets?.components_glb ? new URL(b.semanticGeometry.assets.components_glb, location.href).toString() : "";
  const alreadyShared = Boolean(shareBase && owner.sharedAllocations?.has(`${shareBase}#inst:0`));
  if (!alreadyShared) {
    await uploadBudget([...draws.instanced.map((draw) => draw.primitive), ...draws.baked]
      .reduce((sum, primitive) => sum + estimatePrimitiveGpuBytes(primitive), 0));
  }
  if (!viewerSessionActive(token)) return;
  if (!b.renderer) {
    b.scene.componentTier = "idle";
    return;
  }
  b.scene.componentTier = "loaded";
  // Only consecutive failures count toward the retry cap.
  b.scene.componentFailures = 0;
  b.scene.componentRetryAt = 0;
  b.loadedBytes += byteLength;
  for (const [designator, bounds] of featureBounds || []) {
    const component = b.scene.componentFeatures.get(designator);
    if (component) mergeFeatureBounds(component.featureId, bounds, b);
  }
  // A reference whose GLB has two top-level model nodes is an
  // alternate-footprint pair; the group builder keeps it visible.
  for (const [designator, count] of componentNodeCounts || []) {
    b.scene.componentModelCounts.set(designator, count);
  }
  // A hidden set that arrived before the models were counted treated
  // alternate-footprint pairs as ordinary references and hid them; redo it now
  // that the pairs are known, so load order never changes what is hidden.
  if (b.hiddenComponentRequest) applyHiddenComponents(b.hiddenComponentRequest, b);
  // An X-ray planned before the models were known is planned again.
  b.xrayKey = null;
  // SB2-86: models placed often draw once per placement from one copy; the rest bake in, merged by material.
  const metadataOf = (primitive, shareKey) => ({ kind: "component", layerId: 0, material: primitive.material, color: primitive.material.baseColor, ...(shareKey ? { shareKey } : {}) });
  b.scene.componentEntries = [
    ...b.renderer.addInstancedPrimitives(draws.instanced.map((model, index) => ({
      primitive: model.primitive,
      placements: model.placements,
      metadata: metadataOf(model.primitive, shareBase ? `${shareBase}#inst:${index}` : null),
    }))),
    ...draws.baked.map((primitive, index) => b.renderer.addPrimitive(primitive, metadataOf(primitive, shareBase ? `${shareBase}#baked:${index}` : null))),
  ];
}

// Bundle assets through the browser cache when this bundle is final (SB2-26).
function assetFetcher(b = board, signal = b?.abort?.signal) {
  return b.assetCache ? (url) => b.assetCache.fetchBytes(url, { signal }) : undefined;
}

/**
 * Tiers and the GPU budget (SB2-26), a few times a second. Components load
 * when an occurrence first needs full detail ("on approach"); over budget, the
 * component tier goes once nothing has needed it for a while, then unneeded
 * copper tiles (least recently used first). A re-approach reloads from the
 * browser cache. The one-board view always wants its components.
 */
function evictComponentTier(b, now, force = false) {
  if (b.scene.componentTier !== "loaded") return false;
  if (!force && now - b.scene.componentsWantedAt <= COMPONENT_IDLE_EVICT_MS) return false;
  b.renderer.removeEntries(b.scene.componentEntries);
  b.scene.componentEntries = [];
  b.scene.componentTier = "idle";
  b.scene.componentEvictions += 1;
  return true;
}

/** Unload a board's GPU analytic slices and renderer to recover GPU budget; reloads from cache on demand. */
function unloadSystemBoard(b, now) {
  if (!system || !b?.renderer || b.loadState !== "loaded") return false;
  b.evictedGpuBytes = b.renderer.gpuMemoryBytes();
  b.evictedAt = now;
  b.abort?.abort();
  releaseAnalytic(b);
  system.scene.removeAsset(b.key);
  b.renderer = null;
  b.scene.componentEntries = [];
  b.scene.componentTier = "idle";
  b.loadState = "evicted";
  if (board === b) unfocusBoard();
  return true;
}

/** Projected radius in CSS pixels of `b`'s largest visible occurrence, or 0 when hidden/off-screen. */
function boardScreenPx(b, planes, lod) {
  if (!b?.renderer?.occurrenceCount || !lod) return 0;
  const localBounds = b.scene.runtimeBounds;
  if (!localBounds) return 0;
  const matrices = b.renderer.occurrenceMatrices || [];
  let best = 0;
  for (let i = 0; i < matrices.length; i += 1) {
    const box = transformBounds(matrices[i], localBounds);
    if (!box || (planes && boxOutside(planes, box))) continue;
    const radius = boundsRadius(box);
    let px;
    if (lod.orthographic) {
      px = radius * lod.pixelScale;
    } else {
      const cx = (box[0] + box[3]) * 0.5 - lod.eye[0];
      const cy = (box[1] + box[4]) * 0.5 - lod.eye[1];
      const cz = (box[2] + box[5]) * 0.5 - lod.eye[2];
      const dist = Math.hypot(cx, cy, cz);
      px = radius * lod.pixelScale / Math.max(0.001, dist);
    }
    if (px > best) best = px;
  }
  return best;
}

function manageSystemTiers(now) {
  if (!system) return;
  if (now - (system.tiersCheckedAt || 0) < 250) return;
  system.tiersCheckedAt = now;
  const boards = systemBoards();
  const budget = state.gpuBudgetBytes;
  let totalGpu = system.scene.gpuMemoryBytes();
  const planes = panel?.matrix ? frustumPlanes(panel.matrix) : null;
  const lod = panel?.lod || null;
  const thresholds = system.scene.lodThresholds || LOD_THRESHOLDS;
  const smallSystem = system.boards.size <= SMALL_SYSTEM_BOARDS;

  let inFlightComponents = 0;
  const candidates = [];
  for (const b of boards) {
    if (!b.renderer) continue;
    const px = boardScreenPx(b, planes, lod);
    b.lastProjectedPx = px;
    if (px > 0 && b.renderer.occurrenceCount > 0) b.lastVisibleAt = now;
    const counts = b.renderer.cullCounts;
    const isFull = counts.full > 0 || px >= thresholds.fullPx * 0.85;
    const isApproaching = !isFull && (counts.board > 0 || px >= thresholds.boardPx * 0.65);
    const smallWanted = smallSystem && b.renderer.occurrenceCount > 0;
    if (isFull || ((isApproaching || smallWanted) && totalGpu < budget)) {
      b.scene.componentsWantedAt = now;
    }
    if (
      b.scene.componentTier === "failed"
      && componentRetryDue(now, b.scene.componentFailures, b.scene.componentRetryAt)
    ) {
      b.scene.componentTier = "idle";
    }
    if (b.scene.componentTier === "loading") inFlightComponents += 1;
    if (b.scene.componentTier === "idle" && b.semanticGeometry.assets?.components_glb) {
      if (isFull) candidates.push({ b, priority: 2, px });
      else if (isApproaching || smallWanted) candidates.push({ b, priority: 1, px });
    }
    b.gpuBytes = b.renderer.gpuMemoryBytes();
  }

  // Load components for nearest / largest-on-screen boards first within GPU budget.
  if (candidates.length && inFlightComponents < MAX_CONCURRENT_COMPONENT_LOADS) {
    candidates.sort((a, c) => (c.priority - a.priority) || (c.px - a.px));
    let projectedGpu = totalGpu;
    for (const { b, priority } of candidates) {
      if (inFlightComponents >= MAX_CONCURRENT_COMPONENT_LOADS) break;
      const estBytes = b.scene.componentEvictedBytes || 4 * 1024 * 1024;
      if (priority < 2 && !componentPrefetchFits(projectedGpu, budget, estBytes)) continue;
      inFlightComponents += 1;
      projectedGpu += estBytes;
      void loadComponents(activeViewerToken, b)
        .catch((error) => console.warn("Failed to load components", error));
    }
  }

  const detailReclaimThreshold = 450 * 1024 * 1024;
  if (totalGpu > detailReclaimThreshold) {
    for (const b of [...boards].sort((a, c) => (a.analytic?.analytic?.lastWallUseAt || 0) - (c.analytic?.analytic?.lastWallUseAt || 0))) {
      if (totalGpu <= detailReclaimThreshold) break;
      const analytic = b.analytic?.analytic;
      if (!analytic || now - (analytic.lastWallUseAt || 0) <= 5000) continue;
      if (analytic.evictDetailBuffers?.()) {
        b.gpuBytes = b.renderer.gpuMemoryBytes();
        totalGpu = system.scene.gpuMemoryBytes();
      }
    }
  }
  if (totalGpu > detailReclaimThreshold) {
    for (const b of [...boards].sort((a, c) => (a.analytic?.analytic?.lastInnerUseAt || 0) - (c.analytic?.analytic?.lastInnerUseAt || 0))) {
      if (totalGpu <= detailReclaimThreshold) break;
      const analytic = b.analytic?.analytic;
      if (!analytic || !analytic.innerLoaded || now - (analytic.lastInnerUseAt || 0) <= 5000) continue;
      if (boardSeparated(b) || !boardShown(b) || systemXray() || b.renderer.innerCopperMode !== "none") continue;
      if (analytic.evictInnerSlices?.()) {
        b.gpuBytes = b.renderer.gpuMemoryBytes();
        totalGpu = system.scene.gpuMemoryBytes();
      }
    }
  }
  if (totalGpu > budget) {
    // Pass 1: evict idle Tier 2 deferred copper walls and conformal steps (oldest first).
    for (const b of [...boards].sort((a, c) => (a.analytic?.analytic?.lastWallUseAt || 0) - (c.analytic?.analytic?.lastWallUseAt || 0))) {
      if (totalGpu <= budget) break;
      const analytic = b.analytic?.analytic;
      if (!analytic || now - (analytic.lastWallUseAt || 0) <= WALL_IDLE_EVICT_MS) continue;
      if (analytic.evictDetailBuffers?.()) {
        b.gpuBytes = b.renderer.gpuMemoryBytes();
        totalGpu = system.scene.gpuMemoryBytes();
      }
    }
  }
  if (totalGpu > budget) {
    // Pass 2: evict idle Tier 1 inner slices on solid unexploded boards (oldest first).
    for (const b of [...boards].sort((a, c) => (a.analytic?.analytic?.lastInnerUseAt || 0) - (c.analytic?.analytic?.lastInnerUseAt || 0))) {
      if (totalGpu <= budget) break;
      const analytic = b.analytic?.analytic;
      if (!analytic || !analytic.innerLoaded || now - (analytic.lastInnerUseAt || 0) <= INNER_IDLE_EVICT_MS) continue;
      if (boardSeparated(b) || !boardShown(b) || systemXray() || b.renderer.innerCopperMode !== "none") continue;
      if (analytic.evictInnerSlices?.()) {
        b.gpuBytes = b.renderer.gpuMemoryBytes();
        totalGpu = system.scene.gpuMemoryBytes();
      }
    }
  }
  if (totalGpu > budget) {
    // Pass 3: evict component tiers — idle first, then forced on non-full / smallest boards if still over budget.
    const byDistance = [...boards].sort((a, c) => (a.renderer.cullCounts.full - c.renderer.cullCounts.full)
      || ((a.lastProjectedPx || 0) - (c.lastProjectedPx || 0))
      || (a.scene.componentsWantedAt - c.scene.componentsWantedAt));
    for (const force of [false, true]) {
      for (const b of byDistance) {
        if (totalGpu <= budget) break;
        if (force && b === board && b.renderer.cullCounts.full > 0) continue;
        if (evictComponentTier(b, now, force)) {
          const before = totalGpu;
          b.gpuBytes = b.renderer.gpuMemoryBytes();
          totalGpu = system.scene.gpuMemoryBytes();
          // A copy sharing its parts with another frees nothing: keep the most they ever took.
          b.scene.componentEvictedBytes = Math.max(b.scene.componentEvictedBytes, before - totalGpu);
        }
      }
    }
  }
  if (totalGpu > budget) {
    // Pass 4: unload whole boards to recover budget — hidden first, then off-screen, then smallest unfocused.
    const unloadOrder = [...boards].filter((b) => b.renderer && b.loadState === "loaded").sort((a, c) => {
      const rank = (x) => (x.renderer.occurrenceCount === 0 ? 0 : (x.lastProjectedPx || 0) === 0 ? 1 : x === board ? 3 : 2);
      return (rank(a) - rank(c))
        || ((a.lastProjectedPx || 0) - (c.lastProjectedPx || 0))
        || ((a.lastVisibleAt || 0) - (c.lastVisibleAt || 0));
    });
    let unloaded = false;
    for (const b of unloadOrder) {
      if (totalGpu <= budget) break;
      if (unloadSystemBoard(b, now)) {
        unloaded = true;
        totalGpu = system.scene.gpuMemoryBytes();
      }
    }
    if (unloaded) placeSystem({ relabel: false });
  }
  // Reload evicted boards that are placed and now fit back within budget.
  if (totalGpu < budget * 0.9 && system.descriptor) {
    const placedAssetIds = new Set((system.descriptor.occurrences || []).map((o) => o.assetId).filter(Boolean));
    const toReload = [...system.boards.values()]
      .filter((b) => b.loadState === "evicted" && placedAssetIds.has(b.key) && assetLoadable(b.asset) && now - (b.evictedAt || 0) > 1000)
      .sort((a, c) => (c.lastProjectedPx || 0) - (a.lastProjectedPx || 0));
    for (const b of toReload) {
      if (totalGpu + (b.evictedGpuBytes || 0) >= budget * 0.9) continue;
      totalGpu += b.evictedGpuBytes || 0;
      void loadSystemBoard(b, activeViewerToken);
    }
  }
}

function manageTiers(now, b = board) {
  if (!b.renderer || now - (b.tiersCheckedAt || 0) < 250) return;
  b.tiersCheckedAt = now;
  // A deferred (system) load waits for a full-detail occurrence, not the brief
  // one-board frames before its occurrences are applied.
  const counts = b.renderer.cullCounts;
  const prefetch = counts.board + counts.body > 0;
  const wanted = (b.renderer.identityOnly && !b.deferComponents) || (!b.renderer.identityOnly && (counts.full > 0 || prefetch));
  if (wanted) b.scene.componentsWantedAt = now;
  // IS-14: a failed load is eligible again only while below the cap and after
  // its backoff; the normal idle path then retries it.
  if (
    b.scene.componentTier === "failed"
    && componentRetryDue(now, b.scene.componentFailures, b.scene.componentRetryAt)
  ) {
    b.scene.componentTier = "idle";
  }
  if (wanted && b.scene.componentTier === "idle" && b.semanticGeometry.assets?.components_glb) {
    void loadComponents(activeViewerToken, b)
      .catch((error) => console.warn("Failed to load components", error));
  }
  const used = () => b.renderer.gpuMemoryBytes();
  b.gpuBytes = used();
  if (b.gpuBytes <= state.gpuBudgetBytes) return;
  const analytic = b.analytic?.analytic;
  if (analytic && now - (analytic.lastWallUseAt || 0) > WALL_IDLE_EVICT_MS && analytic.evictDetailBuffers?.()) {
    b.gpuBytes = used();
    if (b.gpuBytes <= state.gpuBudgetBytes) return;
  }
  if (analytic && analytic.innerLoaded && now - (analytic.lastInnerUseAt || 0) > INNER_IDLE_EVICT_MS
    && boardShown(b) && state.separation <= 0.001 && b.renderer.innerCopperMode === "none" && analytic.evictInnerSlices?.()) {
    b.gpuBytes = used();
    if (b.gpuBytes <= state.gpuBudgetBytes) return;
  }
  if (evictComponentTier(b, now)) b.gpuBytes = used();
}

const PLACEHOLDER_HEIGHT_M = 0.0004;
// Clear of the mask and silkscreen, so the box's base never shares their plane.
const PLACEHOLDER_GAP_M = 0.00005;
const PLACEHOLDER_MATERIAL = { baseColor: [0.62, 0.7, 0.8, 1], metallic: 0, roughness: 0.8, emissive: [0, 0, 0] };

/**
 * Footprints without a 3D model get a faint box over their pad extent, on their
 * board side, tagged with the component's feature id. Picking, cross-probe
 * highlight, framing and hiding then work as for a real model.
 */
function addFootprintPlaceholders(boardBounds, b = board) {
  if (!b.renderer) return;
  const bodies = new Map();
  for (const item of b.topology.physical_objects || []) {
    if (item.kind === "footprint_body" && item.designator && item.bbox_mm?.length === 4) {
      bodies.set(item.designator, item);
    }
  }
  const top = (boardBounds?.[5] ?? 0.0008) + PLACEHOLDER_GAP_M;
  const bottom = (boardBounds?.[2] ?? -0.0008) - PLACEHOLDER_GAP_M;
  const primitives = [];
  for (const component of b.scene.componentFeatures.values()) {
    const featureId = Number(component.featureId);
    const feature = b.scene.features.get(featureId);
    const body = bodies.get(component.designator);
    if (!feature || feature.bounds || !body) continue;
    const [x0, y0, x1, y1] = body.bbox_mm.map(Number);
    const back = String(body.layer || "").startsWith("B.");
    const bounds = [
      x0 / 1000,
      -y1 / 1000,
      back ? bottom - PLACEHOLDER_HEIGHT_M : top,
      x1 / 1000,
      -y0 / 1000,
      back ? bottom : top + PLACEHOLDER_HEIGHT_M,
    ];
    feature.bounds = bounds;
    feature.placeholder = true;
    primitives.push(boxPrimitive(bounds, featureId));
  }
  if (!primitives.length) return;
  for (const primitive of mergePrimitivesByMaterial(primitives)) {
    b.renderer.addPrimitive(primitive, {
      kind: "component",
      layerId: 0,
      material: primitive.material,
      color: primitive.material.baseColor,
      opacityScale: 0.3,
      translucent: true,
      placeholder: true,
    });
  }
}

function boxPrimitive([x0, y0, z0, x1, y1, z1], featureId) {
  const faces = [
    [[0, 0, 1], [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]]],
    [[0, 0, -1], [[x0, y1, z0], [x1, y1, z0], [x1, y0, z0], [x0, y0, z0]]],
    [[1, 0, 0], [[x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]]],
    [[-1, 0, 0], [[x0, y1, z0], [x0, y0, z0], [x0, y0, z1], [x0, y1, z1]]],
    [[0, 1, 0], [[x1, y1, z0], [x0, y1, z0], [x0, y1, z1], [x1, y1, z1]]],
    [[0, -1, 0], [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]]],
  ];
  const position = new Float32Array(24 * 3);
  const normal = new Float32Array(24 * 3);
  const indices = new Uint32Array(36);
  faces.forEach(([faceNormal, corners], face) => {
    corners.forEach((corner, index) => {
      position.set(corner, (face * 4 + index) * 3);
      normal.set(faceNormal, (face * 4 + index) * 3);
    });
    const first = face * 4;
    indices.set([first, first + 1, first + 2, first, first + 2, first + 3], face * 6);
  });
  return {
    position,
    normal,
    netId: new Uint32Array(24),
    objectFeatureId: new Uint32Array(24).fill(featureId),
    indices,
    material: PLACEHOLDER_MATERIAL,
    bounds: [x0, y0, z0, x1, y1, z1],
  };
}



function mergeFeatureBounds(featureId, positions, b = board) {
  const feature = b.scene.features.get(Number(featureId));
  if (!feature || !positions.length) return;
  const incoming = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
  for (let index = 0; index < positions.length; index += 3) {
    incoming[0] = Math.min(incoming[0], positions[index]);
    incoming[1] = Math.min(incoming[1], positions[index + 1]);
    incoming[2] = Math.min(incoming[2], positions[index + 2]);
    incoming[3] = Math.max(incoming[3], positions[index]);
    incoming[4] = Math.max(incoming[4], positions[index + 1]);
    incoming[5] = Math.max(incoming[5], positions[index + 2]);
  }
  feature.bounds = feature.bounds
    ? [
        Math.min(feature.bounds[0], incoming[0]),
        Math.min(feature.bounds[1], incoming[1]),
        Math.min(feature.bounds[2], incoming[2]),
        Math.max(feature.bounds[3], incoming[3]),
        Math.max(feature.bounds[4], incoming[4]),
        Math.max(feature.bounds[5], incoming[5]),
      ]
    : incoming;
}

function layerColor(layer, b = board) {
  return copperLayerColor(layer, b.scene.copperLayers);
}

const DEFAULT_BARREL_COLOR = [0.55, 0.35, 0.16, 0.78];
function finishColor(b = board) {
  return boardFinishColor(b.stackup, state.appearance);
}

function isOuterCopper(layer, b = board) {
  return isOuterCopperLayer(layer, b.scene.copperLayers);
}

// Separation at which copper has fully turned to layer colours.
const LAYER_COLOR_SEPARATION = 0.25;

/**
 * 1 for KiCad-like copper (outer copper in the surface finish, inner copper
 * bare), 0 for KiCad's layer colours. Only the assembled board shows the
 * finish: hiding the substrate shows layer colours at once, and opening the
 * stackup blends to them (fully at LAYER_COLOR_SEPARATION), substrate or not.
 * 2D always uses them.
 */
function copperRealism(b = board) {
  if (!state.realisticColors || state.mode === "layer" || !boardShown(b)) return 0;
  // A system scene's board separates on its own: its colours follow its separation.
  const separation = system && system.boards.get(b.key) === b ? placementSeparation(b) : state.separation;
  return 1 - clamp(separation / LAYER_COLOR_SEPARATION, 0, 1);
}

function copperColor(layer, b = board) {
  const realistic = isOuterCopper(layer, b) ? finishColor(b) : FINISH_COLORS.copper;
  return mixColor(layerColor(layer, b), realistic, copperRealism(b));
}

function mixColor(from, to, amount) {
  return from.map((value, index) => value + (to[index] - value) * amount);
}

function frame(now, token = activeViewerToken) {
  if (token === activeViewerToken && system && camera) {
    frameSystem(now, token);
    return;
  }
  if (token !== activeViewerToken || !board.renderer || !camera) return;
  // Pause WebGPU rendering while the 3D tab is hidden (after the initial frame
  // has populated lastFrameInputs for any inset views) so hidden tabs consume
  // zero GPU and negligible CPU.
  if (!viewerIsActive() && lastFrameInputs) {
    lastFrame = now;
    if (!visibilityObserver) scheduleFrame(token);
    return;
  }
  const frameStarted = performance.now();
  const frameInterval = Math.max(0, now - lastFrame);
  if (state.workspace === "schematic" && schematicRenderer) {
    lastFrame = now;
    const visible = schematicRenderer.visiblePages();
    const domPages = schematicDomRenderer ? schematicDomDetailPages(visible) : [];
    schematicRenderer.setDomDetailPageIds(domPages.map((page) => page.id));
    schematicScene.visiblePages = schematicRenderer.render();
    schematicDomRenderer?.syncWorldPages(domPages, schematicRenderer, { activeNetUid: schematicScene.activeNetUid });
    updateSchematicLabels();
    recordFrameSample(frameInterval, performance.now() - frameStarted);
    updateDiagnostics(now);
    scheduleFrame(token);
    return;
  }
  const dt = Math.min(0.05, (now - lastFrame) / 1000);
  lastFrame = now;
  camera.update(dt);
  board.renderer.resize();
  const layerZOffsets = stackupOffsets();
  if (board.scene.copperRealism !== copperRealism()) applyCopperColors();
  for (const entry of board.renderer.entries) entry.layerOffset = layerZOffsets[entry.layerId] || 0;
  updateCompareTransition(now);
  compareOffsets = updateCompareLayout(now);
  const compareAlphas = compareLayerAlphas(now);
  panel = {
    layerId: 0,
    viewport: { x: 0, y: 0, width: canvas.width, height: canvas.height },
    matrix: camera.matrix(canvas.width, canvas.height, state.mode === "layer"),
    lod: cameraLod(canvas.height, state.mode === "layer"),
  };
  // The copy holding the selection keeps full detail and its emphasis; none without a selection.
  board.renderer.selectedOccurrence = state.selectedFeatureId || state.activeNetId ? state.selectedOccurrence : -1;
  // X-ray (a lit net on an analytic board in 3D): every copper layer faint around the net, the board and parts ghosts.
  const litNets = emphasizedNetIds();
  // X-ray's faint and lit copper are stencil fills: without stencil the lit net keeps the plain highlight.
  const xray = litNets.size > 0 && Boolean(board.analytic) && Boolean(board.renderer.stencil) && state.mode === "3d";
  // The ping belongs to the 3D highlight: a change made in another mode pings on entering 3D.
  const pingAge = state.mode === "3d" ? highlightPingAge(now, [...litNets].sort((a, b) => a - b).join(",")) : Infinity;
  applyXrayParts(xray ? litNets : null);
  // SB2-85: all inner copper once the board is exploded or hidden; on an opaque board only the lit nets'.
  board.renderer.setInnerCopperMode(innerCopperMode(!boardShown() || state.separation > 0.001 || xray, litNets.size > 0));
  const visibleLayers = state.mode === "3d" ? board.visible3dLayers : compareRenderLayers();
  const inputs = {
    panels: [panel],
    activeNetId: state.activeNetId,
    selectedFeatureId: state.selectedFeatureId,
    time: now / 1000,
    layerOffsets: layerZOffsets,
    visibleLayers,
    showBoard: boardShown() && !xray,
    showComponents: state.showComponents,
    // Paste is a fabrication layer: shown on the assembled board only.
    showPaste: state.separation === 0,
    componentOpacity: xray ? XRAY_PART_OPACITY : clamp(1 - state.separation / 0.1, 0, 1),
    // X-ray shows the net among its copper and the parts it connects to: no board body.
    xrayParts: xray ? board.xrayParts : null,
    boardOpacity: xray ? XRAY_BOARD_OPACITY : litNets.size ? 0.34 : 1 - state.separation * 0.72,
    isolateNet: state.isolateNet,
    compareMode: state.mode === "layer",
    compareOffsets,
    layerAlphas: compareAlphas,
    visibleTileIds: state.mode === "3d" ? board.visibleTileIds : null,
    // The highlight pass: outlines, halo and the one-time ping (highlight-pass.js).
    xray,
    highlight: state.mode === "3d" && (xray || Boolean(state.selectedFeatureId)),
    selectionOutline: state.mode === "3d",
    // The selected part's world box (from its placed models), for the highlight's screen box.
    selectedBox: state.selectedFeatureId ? board.scene.features.get(Number(state.selectedFeatureId))?.bounds || null : null,
    pingAge,
  };
  lastFrameInputs = inputs;
  if (frameNeedsRender(now, inputs)) {
    board.renderer.render(inputs);
    board.renderer.prewarmInteractive?.();
    drawGizmo();
    updateLayerLabels();
    // IN-60: what the main view shows changed; insets showing it redraw.
    for (const listener of insetListeners) listener();
  }
  updatePivotMarker(now);
  // Tiers and the GPU budget (SB2-26) are checked whether or not this frame drew.
  manageTiers(now);
  recordFrameSample(frameInterval, performance.now() - frameStarted);
  updateDiagnostics(now);
  scheduleFrame(token);
}

// The picture only changes with its inputs, so an idle view skips the GPU work.
// Highlights pulse, so they keep drawing; a slow refresh covers anything missed.
const IDLE_REFRESH_MS = 1000;
const PULSE_FRAME_MS = 1000 / 30;
const INTERACTIVE_SETTLE_MS = 24;
// X-ray: how much of the board body and the parts stays around a lit net.
const XRAY_BOARD_OPACITY = 0.12;
const XRAY_PART_OPACITY = 0.28;
// The faint copper of each board of a system, whole stack (one board alone: 0.5).
const XRAY_SYSTEM_HAZE = 0.22;

/**
 * X-ray hides every part the lit nets do not connect to (on top of the
 * host's hidden set) and restores the host's set when the nets go out.
 * Redone only when the lit nets change, or the host's hidden set does. The
 * parts come from the pack's pad bindings (netParts), read once per net in
 * the background: until they are known, no part shows.
 */
function applyXrayParts(litNets, b = board) {
  // Nothing lit on a board in X-ray (one of a system) is not the same as no X-ray: its parts go.
  const key = litNets ? `x${[...litNets].sort((a, c) => a - c).join(",")}` : "";
  if (key === b.xrayKey || !b.renderer) return;
  b.xrayKey = key;
  const groups = componentFeatureGroups(b);
  const own = planComponentVisibility(b.hiddenComponentRequest || [], groups).hiddenFeatureIds;
  if (!litNets) {
    b.xrayParts = null;
    b.renderer.setHiddenFeatureIds(own);
    return;
  }
  const show = (references) => {
    const plan = planXrayVisibility(groups, references, own);
    b.xrayParts = plan.shownFeatureIds;
    b.renderer.setHiddenFeatureIds(plan.hiddenFeatureIds);
  };
  show([]);
  const analytic = b.analytic;
  void netParts(b, litNets).then((references) => {
    // A reloaded pack can light the same ids: its parts come from its own bindings.
    if (!b.renderer || b.analytic !== analytic || b.xrayKey !== key) return;
    show(references);
  }).catch(() => {});
}

/**
 * The references of the parts whose pads lie on `nets`: each net's pad
 * operations (analytic netIds) and their bindings' refdes, cached per net.
 */
async function netParts(b, nets) {
  const analytic = b.analytic;
  if (!analytic?.pack || !analytic.netIds) return [];
  // The cache belongs to this pack: releaseAnalytic replaces it, and a late answer lands in the old one.
  const cache = (b.netPartCache ||= new Map());
  const references = new Set();
  await Promise.all([...nets].map(async (net) => {
    let parts = cache.get(net);
    if (!parts) {
      // One in-flight lookup per net, shared by every X-ray that asks meanwhile.
      parts = netPartLookup(analytic, net);
      cache.set(net, parts);
    }
    for (const reference of await parts) references.add(reference);
  }));
  return references;
}

/** The parts with a pad on `net`: its pad operations' bindings, asked all at once; a failed one is skipped. */
async function netPartLookup(analytic, net) {
  const ids = analytic.netIds;
  const asks = [];
  for (let op = 0; op < ids.length; op += 1) {
    if (ids[op] === net) asks.push(Promise.resolve().then(() => analytic.pack.binding(op)).catch(() => null));
  }
  const parts = new Set();
  for (const binding of await Promise.all(asks)) {
    if (binding?.refdes && binding.pad_number !== undefined && binding.pad_number !== "") parts.add(String(binding.refdes));
  }
  return parts;
}
const highlightPing = { key: "", at: -Infinity };

/** Seconds since what is highlighted (lit nets, the selected part) last changed; it pings then. */
function highlightPingAge(now, lit) {
  const key = `${lit}|${state.selectedFeatureId || 0}`;
  if (key !== highlightPing.key) {
    highlightPing.key = key;
    highlightPing.at = key === "|0" ? -Infinity : now;
  }
  return (now - highlightPing.at) / 1000;
}
const lastRender = { key: "", matrix: new Float32Array(16), tiles: null, at: 0, movedAt: 0, interactive: false };

// --- IN-60/IN-61: inset views ------------------------------------------
//
// A host (the Visualizer's insets) draws small views of this board through
// cameras of its own. They share the device, pipelines, render bundles and
// resident geometry; each inset frame is its own submit into a grow-only
// offscreen WebGPU canvas, copied into the host's 2D canvas in the same
// task. The main camera, panel and frame state are never touched.

/** The inputs of the last main frame; an inset draws with the same state. */
let lastFrameInputs = null;
/** Grow-only offscreen colour and depth targets shared by every inset. */
const insetGpu = { canvas: null, context: null, depth: null, depthView: null, width: 0, height: 0 };
/** Matrices of insets drawn recently, so copper they show stays resident. */
const insetViews = new InsetViews(3000);
/** Hosts told when the main frame redrew (tiles arrived, highlights...). */
const insetListeners = new Set();
const insetStats = { frames: 0, cpuMs: 0, gpuMs: 0, lastTriangles: 0 };
/** Switches for A/B measurements. */
const insetSettings = { cullTiles: true };

function ensureInsetTargets(width, height) {
  const renderer = board.renderer;
  if (!insetGpu.canvas) {
    insetGpu.canvas = document.createElement("canvas");
    insetGpu.context = insetGpu.canvas.getContext("webgpu");
  }
  if (insetGpu.width >= width && insetGpu.height >= height && insetGpu.depth) return;
  insetGpu.width = Math.max(insetGpu.width, width);
  insetGpu.height = Math.max(insetGpu.height, height);
  insetGpu.canvas.width = insetGpu.width;
  insetGpu.canvas.height = insetGpu.height;
  insetGpu.context.configure({ device: renderer.device, format: renderer.format, alphaMode: "opaque" });
  insetGpu.depth?.destroy();
  insetGpu.depth = renderer.device.createTexture({
    label: "inset-depth",
    size: [insetGpu.width, insetGpu.height],
    format: renderer.depthFormat,
    sampleCount: renderer.sampleCount,
    usage: GPUTextureUsage.RENDER_ATTACHMENT,
  });
  insetGpu.depthView = insetGpu.depth.createView();
}

/**
 * Draw an inset view into `target` (a 2D canvas, sized by CSS). `key` names
 * the inset for tile residency. Returns false when nothing could be drawn.
 */
function insetViewReady() {
  return Boolean(board.renderer && lastFrameInputs && state.workspace === "pcb");
}

function renderInsetView(target, view, key = "inset") {
  if (!insetViewReady()) return false;
  const cssWidth = target.clientWidth;
  const cssHeight = target.clientHeight;
  if (!cssWidth || !cssHeight) return false;
  const started = performance.now();
  const ratio = Math.min(devicePixelRatio || 1, 2);
  const width = Math.round(cssWidth * ratio);
  const height = Math.round(cssHeight * ratio);
  ensureInsetTargets(width, height);
  const radius = boundsRadius(board.scene.runtimeBounds);
  const matrix = insetMatrix(view, cssWidth, cssHeight, radius, view.focusZ ?? 0);
  insetViews.record(key, matrix, started);
  const insetPanel = { layerId: 0, viewport: { x: 0, y: 0, width, height }, matrix, lod: lastFrameInputs.panels[0].lod };
  const visibleTileIds = lastFrameInputs.visibleTileIds;
  const counted = board.renderer.renderInto(
    {
      colorView: insetGpu.context.getCurrentTexture().createView(),
      depthView: insetGpu.depthView,
      width: insetGpu.width,
      height: insetGpu.height,
    },
    insetPanel,
    { ...lastFrameInputs, panels: [insetPanel], visibleTileIds, interactive: false },
  );
  if (target.width !== width) target.width = width;
  if (target.height !== height) target.height = height;
  const ctx = target.getContext("2d");
  ctx.drawImage(insetGpu.canvas, 0, 0, width, height, 0, 0, width, height);
  insetStats.frames += 1;
  insetStats.cpuMs += performance.now() - started;
  insetStats.lastTriangles = counted.triangles;
  return true;
}

function frameNeedsRender(now, inputs) {
  const matrix = inputs.panels[0].matrix;
  let moved = false;
  for (let index = 0; index < 16; index += 1) {
    if (matrix[index] !== lastRender.matrix[index]) {
      moved = true;
      break;
    }
  }
  if (moved) {
    // Use interactive motion LOD (1x MSAA + barrel/skirt LOD) during active 3D
    // camera motion, never on the initial landing frame.
    const interactive = lastRender.at > 0 && state.mode === "3d" && !inputs.compareMode;
    inputs.interactive = interactive;
    // While the camera moves nothing else needs comparing.
    lastRender.matrix.set(matrix);
    lastRender.key = "";
    lastRender.at = now;
    if (interactive) lastRender.movedAt = now;
    lastRender.interactive = interactive;
    return true;
  }
  const key = [
    canvas.width,
    canvas.height,
    board.renderer.version,
    board.renderer.selectedOccurrence,
    state.workspace,
    state.mode,
    inputs.activeNetId,
    inputs.selectedFeatureId,
    inputs.showBoard,
    inputs.showComponents,
    inputs.showPaste,
    inputs.componentOpacity,
    inputs.boardOpacity,
    inputs.isolateNet,
    board.scene.layerZOffsetSignature,
    [...inputs.visibleLayers].join(","),
    [...inputs.compareOffsets].map(([id, offset]) => `${id}:${offset}`).join(";"),
    inputs.layerAlphas ? [...inputs.layerAlphas].join(";") : "",
  ].join("|");
  // The highlight pass pings once and then holds still; the mesh-only highlight still pulses.
  // Outside X-ray, lit mesh copper keeps its pulse under the pass.
  const meshPulse = Boolean(inputs.activeNetId || board.renderer.emphasizedNetIds.size);
  const animating = inputs.highlight
    ? inputs.pingAge < PING_SECONDS || (!inputs.xray && meshPulse)
    : Boolean(meshPulse || inputs.selectedFeatureId);
  // A highlight only pulses (a 2 s period): 30 frames a second show it smoothly.
  const pulseDue = animating && now - lastRender.at >= PULSE_FRAME_MS;
  const settleDue = lastRender.interactive && now - lastRender.movedAt >= INTERACTIVE_SETTLE_MS;
  const stale = settleDue
    || pulseDue
    || key !== lastRender.key
    || !sameSet(inputs.visibleTileIds, lastRender.tiles)
    || now - lastRender.at > IDLE_REFRESH_MS;
  if (!stale) return false;
  // Once the camera stops moving (even if the pointer is held still), snap
  // back to full 4x MSAA analytical quality immediately on the next frame.
  const keepInteractive = lastRender.interactive && !settleDue && state.dragging && state.mode === "3d" && !inputs.compareMode;
  inputs.interactive = keepInteractive;
  lastRender.interactive = keepInteractive;
  lastRender.key = key;
  // The tile set is replaced, never mutated, so keeping the reference is enough.
  lastRender.tiles = inputs.visibleTileIds;
  lastRender.at = now;
  return true;
}

function sameSet(a, b) {
  if (!a || !b) return a === b;
  if (a.size !== b.size) return false;
  for (const value of a) if (!b.has(value)) return false;
  return true;
}

function schematicPageScreenMetrics(page) {
  if (!schematicRenderer || !page) return { widthPx: 0, heightPx: 0, sourcePxPerMm: 0, area: 0 };
  const widthPx = schematicRenderer.pagePixelWidth(page);
  const heightPx = page.heightMm / Math.max(1e-6, schematicRenderer.scale);
  const sourcePxPerMm = schematicRenderer.pageSourcePixelsPerMm(page);
  return { widthPx, heightPx, sourcePxPerMm, area: widthPx * heightPx };
}

function schematicDomDetailPages(visiblePages) {
  if (!schematicDomRenderer || !schematicRenderer) return [];
  const visible = visiblePages || [];
  const viewportArea = Math.max(1, schematicCanvas.clientWidth * schematicCanvas.clientHeight);
  const detail = visible
    .map((page) => ({ page, ...schematicPageScreenMetrics(page) }))
    .filter((item) =>
      item.widthPx >= 760
      && item.heightPx >= 520
      && item.area >= viewportArea * 0.36
      && item.sourcePxPerMm >= 1.25)
    .sort((a, b) => b.area - a.area);
  const maxMounted = 1;
  return detail.slice(0, maxMounted).map((item) => item.page);
}

function stackupOffsets(b = board) {
  const bounds = sceneRuntimeBounds(b);
  const diagonal = Math.hypot(
    (bounds[3] - bounds[0]) * 1000,
    (bounds[4] - bounds[1]) * 1000,
  );
  const gap = state.separation * state.separation * clamp(diagonal * 0.12, 8, 25) / 1000;
  const signature = `${state.separation}:${gap}:${b.scene.copperLayers.length}`;
  if (b.scene.layerZOffsetSignature === signature) return b.scene.layerZOffsets;
  const output = b.scene.layerZOffsets;
  output.fill(0);
  const middle = (b.scene.copperLayers.length - 1) / 2;
  b.scene.copperLayers.forEach((layer, index) => {
    output[Number(layer.id)] = (middle - index) * gap;
  });
  b.scene.layerZOffsetSignature = signature;
  return output;
}

function updateCompareLayout(now) {
  if (state.mode !== "layer") {
    // A small board's exploded stackup is far taller than the board is wide.
    camera.contentScale = 2.4 * board.scene.layerZOffsets.reduce((most, offset) => Math.max(most, Math.abs(offset)), 0);
    compareAnimation.key = "3d";
    compareAnimation.current.clear();
    return new Map();
  }
  const selected = board.scene.copperLayers.filter((layer) => board.compareLayers.has(Number(layer.id)));
  const aspect = canvas.width / Math.max(1, canvas.height);
  const bounds = sceneRuntimeBounds();
  const { columns, rows, scale: gridScale, pitchX, pitchY } = compareGrid(
    selected.length, aspect, bounds[3] - bounds[0], bounds[4] - bounds[1],
  );
  camera.contentScale = gridScale;
  const targets = selected.map((layer, index) => {
    const column = index % columns;
    const row = Math.floor(index / columns);
    return {
      layer,
      layerId: Number(layer.id),
      column,
      row,
      offset: [
        (column - (columns - 1) / 2) * pitchX,
        ((rows - 1) / 2 - row) * pitchY,
        0,
      ],
    };
  });
  const key = `${columns}x${rows}:${targets.map((item) => item.layerId).join(",")}`;
  if (key !== compareAnimation.key) {
    compareAnimation.key = key;
    compareAnimation.started = now;
    compareAnimation.from = new Map(compareAnimation.current);
    fitCompareGrid(bounds, gridScale, aspect);
  } else if (compareAnimation.fit?.aspect !== aspect) {
    // Resized with the whole grid in view: it stays in view. A view the user moved is kept.
    const { focus, scale: shown } = compareAnimation.fit;
    if (camera.targetOrthoScale === shown && camera.targetFocus.every((value, index) => value === focus[index])) {
      fitCompareGrid(bounds, gridScale, aspect);
    } else compareAnimation.fit = { focus, scale: gridScale, aspect };
  }
  const progress = clamp((now - compareAnimation.started) / 420, 0, 1);
  const eased = 1 - Math.pow(1 - progress, 3);
  const offsets = new Map();
  for (const target of targets) {
    const start = compareAnimation.from.get(target.layerId) || [0, 0, 0];
    const current = target.offset.map(
      (value, index) => start[index] + (value - start[index]) * eased,
    );
    offsets.set(target.layerId, current);
    compareAnimation.current.set(target.layerId, current);
  }
  if (compareTransition.phase === "reveal") {
    for (const layerId of compareTransition.previous) {
      if (!offsets.has(Number(layerId))) {
        offsets.set(Number(layerId), compareTransition.previousOffsets.get(Number(layerId)) || [0, 0, 0]);
      }
    }
  }
  for (const layerId of [...compareAnimation.current.keys()]) {
    if (!targets.some((item) => item.layerId === layerId)) {
      compareAnimation.current.delete(layerId);
    }
  }
  return offsets;
}

/** Show the whole layer grid, which is centred on the board. */
function fitCompareGrid(bounds, gridScale, aspect) {
  const focus = boundsCenter(bounds);
  camera.targetFocus = [...focus];
  camera.targetOrthoScale = gridScale;
  compareAnimation.fit = { focus, scale: gridScale, aspect };
}

/** Fit: every board of a system, the layer grid in 2D, else the board. */
function fitView() {
  if (!camera) return;
  if (state.mode === "layer" && compareAnimation.fit) {
    const { scale: gridScale, aspect } = compareAnimation.fit;
    fitCompareGrid(sceneRuntimeBounds(), gridScale, aspect);
  } else camera.frame(activeBoardBounds());
}

function beginCompareLayerTransition(targetLayers) {
  const target = new Set([...targetLayers].map(Number));
  if (setsEqual(target, board.desiredCompareLayers) && compareTransition.phase !== "idle") return;
  board.desiredCompareLayers = target;
  if (setsEqual(target, board.compareLayers)) {
    compareTransition.phase = "idle";
    compareTransition.previous.clear();
    compareTransition.target.clear();
    return;
  }
  compareTransition.phase = "preload";
  compareTransition.previous = new Set(board.compareLayers);
  compareTransition.target = new Set(target);
  compareTransition.previousOffsets = new Map(compareAnimation.current);
  compareTransition.started = performance.now();
}

function activatePcbLayerMode({ snap = true } = {}) {
  state.mode = "layer";
  // Every layer from the first entry (indexBoardScene), then what the user chose, none included.
  const target = new Set(board.desiredCompareLayers);
  board.compareLayers = target;
  compareTransition.phase = "idle";
  compareTransition.previous.clear();
  compareTransition.target.clear();
  compareAnimation.key = "";
  camera.setAxis("z", false);
  board.renderer?.resize();
  compareOffsets = updateCompareLayout(performance.now());
  if (snap) camera.snap();
}

function updateCompareTransition(now) {
  if (state.mode !== "layer" || compareTransition.phase === "idle") return;
  if (compareTransition.phase === "preload") {
    compareTransition.phase = "reveal";
    compareTransition.started = now;
    compareTransition.previousOffsets = new Map(compareAnimation.current);
    board.compareLayers = new Set(compareTransition.target);
    compareAnimation.key = "";
    return;
  }
  if (compareTransition.phase === "reveal" && now - compareTransition.started >= COMPARE_REVEAL_DURATION_MS) {
    board.compareLayers = new Set(compareTransition.target);
    compareTransition.phase = "idle";
    compareTransition.previous.clear();
    compareTransition.target.clear();
    compareTransition.previousOffsets.clear();
  }
}

function compareLayerAlphas(now) {
  if (state.mode !== "layer" || compareTransition.phase !== "reveal") return null;
  const progress = clamp((now - compareTransition.started) / COMPARE_REVEAL_DURATION_MS, 0, 1);
  const eased = progress * progress * (3 - 2 * progress);
  const alphas = new Map();
  for (const layerId of compareTransition.previous) {
    alphas.set(Number(layerId), compareTransition.target.has(Number(layerId)) ? 1 : 1 - eased);
  }
  for (const layerId of compareTransition.target) {
    alphas.set(Number(layerId), compareTransition.previous.has(Number(layerId)) ? 1 : eased);
  }
  return alphas;
}

function setsEqual(left, right) {
  if (left.size !== right.size) return false;
  for (const value of left) {
    if (!right.has(value)) return false;
  }
  return true;
}

function renderControls() {
  if (state.workspace === "schematic") {
    renderSchematicControls();
    return;
  }
  if (state.workspace === "bom") {
    renderBomControls();
    return;
  }
  if (state.workspace === "stackup") {
    return;
  }
  viewerKindEl.textContent = board.viewerReadiness.stage === "semantic-ready"
    ? "Semantic GLTF A0"
    : "Prism staged 3D";
  primaryHeadingEl.textContent = "Layers";
  primaryDescriptionEl.textContent = "Visibility and compare";
  query('[data-panel="search"] .section-heading span').textContent = "Nets, components and pins";
  query('[data-panel="view"] .section-heading span').textContent = "Camera and stackup";
  const modeToolbar = `
    <div class="mode-toolbar">
      <button data-mode="layer">PCB</button>
      <button data-mode="3d">3D</button>
    </div>`;
  if (modeSwitchEl) modeSwitchEl.innerHTML = modeToolbar;
  layersEl.innerHTML = `
    ${modeSwitchEl ? "" : modeToolbar}
    <div class="layer-presets">
      <button data-preset="all">All</button><button data-preset="none">None</button>
      <button data-preset="outer">Outer</button><button data-preset="inner">Inner</button>
    </div>
    <div class="layer-list"></div>`;
  searchControlsEl.innerHTML = `
    <label class="control-field"><span>Search</span>
      <input id="entity-search" class="layer-select" type="search" placeholder="Net, component or pin">
      <div id="search-results" class="search-results"></div>
    </label>
    <div class="quick-actions">
      <button id="frame-selection">Frame</button>
      <button id="show-net-layers">Net layers</button>
      <button id="isolate-net" aria-keyshortcuts="I" title="Toggle isolated net view (I)">Isolate</button>
      <button id="clear-selection">Clear</button>
    </div>`;
  viewControlsEl.innerHTML = `
    <div class="toggle-list">
      <label class="toggle-row"><input id="show-board" type="checkbox"><span>Board substrate</span></label>
      <label class="toggle-row"><input id="show-components" type="checkbox"><span>Components</span></label>
    </div>
    <label class="control-field range-field"><span>Stackup separation</span>
      <input id="separation" type="range" min="0" max="1" step="0.002">
    </label>
    <label class="control-field range-field"><span>Orbit sensitivity</span>
      <input id="navigation-sensitivity" type="range" min="0.2" max="2" step="0.05">
    </label>`;
  refreshControls();
  bindControlEvents();
}

function renderBomControls() {
  viewerKindEl.textContent = "BoM A0";
  primaryHeadingEl.textContent = "Bill of Materials";
  primaryDescriptionEl.textContent = "Grouped procurement view";
  query('[data-panel="search"] .section-heading span').textContent = "Search inside the BoM table";
  query('[data-panel="view"] .section-heading span').textContent = "BoM actions";
  const counts = bomViewer?.payload?.counts || {};
  layersEl.innerHTML = `
    <div class="selection-properties">
      <div class="selection-property"><small>Rows</small><strong>${counts.rows || 0}</strong></div>
      <div class="selection-property"><small>Components</small><strong>${counts.components || 0}</strong></div>
      <div class="selection-property"><small>DNP</small><strong>${counts.dnpComponents || 0}</strong></div>
    </div>
    <div class="selection-section">
      <span class="selection-section-title">Columns</span>
      <div class="selection-empty">Primary procurement and thermal columns are shown first. Additional symbol and footprint metadata is available in the row detail panel.</div>
    </div>`;
  searchControlsEl.innerHTML = `
    <div class="selection-empty">Use the BoM search box in the main view. Reference chips update the shared PCB and schematic selection without changing workspaces.</div>
    <div class="quick-actions">
      <button id="clear-selection">Clear</button>
    </div>`;
  viewControlsEl.innerHTML = `
    <div class="selection-section">
      <span class="selection-section-title">Cross-probing</span>
      <div class="selection-table">
        <div class="selection-row"><span><strong>PCB/Schematic</strong></span><span>Select component</span><span>Highlights matching BoM row</span></div>
        <div class="selection-row"><span><strong>BoM reference</strong></span><span>Click chip</span><span>Holds component selection for PCB and schematic</span></div>
      </div>
    </div>`;
  searchControlsEl.querySelector("#clear-selection")?.addEventListener("click", clearSelection);
}

function renderSchematicControls() {
  viewerKindEl.textContent = schematicDomRenderer
    ? "Schematic SVG DOM"
    : schematicScene.manifest?.schema === "prism.schematic_vector_a0"
    ? "Schematic Vector A0"
    : "Schematic World A0";
  primaryHeadingEl.textContent = "Pages";
  primaryDescriptionEl.textContent = `${schematicScene.pages.length} hierarchy instances`;
  query('[data-panel="search"] .section-heading span').textContent = "Pages, nets and components";
  query('[data-panel="view"] .section-heading span').textContent = "World navigation";
  layersEl.innerHTML = `
    <div class="layer-presets">
      <button data-page-action="world">Fit world</button>
      <button data-page-action="parent">Parent</button>
      <button data-page-action="previous">Previous</button>
      <button data-page-action="next">Next</button>
    </div>
    <div class="page-list">${schematicScene.pages.map((page) => `
      <button class="page-row ${page.id === state.selectedPageId ? "active" : ""}" data-page="${page.id}">
        <span>${page.sheetNumber}</span>
        <strong>${escapeHtml(page.name)}</strong>
        <small>L${page.depth}</small>
      </button>`).join("")}</div>`;
  searchControlsEl.innerHTML = `
    <label class="control-field"><span>Search</span>
      <input id="entity-search" class="layer-select" type="search" placeholder="Page, net or component">
      <div id="search-results" class="search-results"></div>
    </label>
    <div class="quick-actions">
      <button id="frame-selection">Frame</button>
      <button id="clear-selection">Clear</button>
    </div>`;
  viewControlsEl.innerHTML = `
    <div class="toggle-list">
      <label class="toggle-row"><input id="show-hierarchy" type="checkbox" checked><span>Hierarchy links</span></label>
    </div>
    <div class="selection-section">
      <span class="selection-section-title">Navigation</span>
      <div class="selection-table">
        <div class="selection-row"><span><strong>Home</strong></span><span>World</span><span>Frame every page</span></div>
        <div class="selection-row"><span><strong>[ / ]</strong></span><span>Pages</span><span>Previous or next instance</span></div>
        <div class="selection-row"><span><strong>Alt+Up</strong></span><span>Parent</span><span>Move up hierarchy</span></div>
      </div>
    </div>`;
  layersEl.querySelectorAll("[data-page]").forEach((button) => {
    button.addEventListener("click", () => selectSchematicPage(button.dataset.page, true));
  });
  layersEl.querySelectorAll("[data-page-action]").forEach((button) => {
    button.addEventListener("click", () => navigateSchematic(button.dataset.pageAction));
  });
  searchControlsEl.querySelector("#entity-search").addEventListener("input", (event) => {
    renderSchematicSearch(event.target.value);
  });
  searchControlsEl.querySelector("#frame-selection").addEventListener("click", frameSchematicSelection);
  searchControlsEl.querySelector("#clear-selection").addEventListener("click", clearSchematicSelection);
  viewControlsEl.querySelector("#show-hierarchy").checked = schematicRenderer?.showHierarchy ?? true;
  viewControlsEl.querySelector("#show-hierarchy").addEventListener("change", (event) => {
    schematicRenderer.showHierarchy = event.target.checked;
  });
}

function selectSchematicPage(pageId, shouldFrame) {
  const page = schematicScene.byId.get(pageId);
  if (!page || !schematicRenderer) return;
  state.selectedPageId = page.id;
  state.selectedSchematicFeature = null;
  schematicRenderer.selectedPageId = page.id;
  schematicRenderer.selectedFeatureId = 0;
  selectionEl.textContent = JSON.stringify(page, null, 2);
  if (shouldFrame) schematicRenderer.framePage(page);
  layersEl.querySelectorAll("[data-page]").forEach((button) => {
    button.classList.toggle("active", button.dataset.page === page.id);
  });
}

function navigateSchematic(action) {
  if (!schematicRenderer) return;
  if (action === "world") {
    schematicRenderer.frameWorld();
    return;
  }
  const index = Math.max(0, schematicScene.pages.findIndex((page) => page.id === state.selectedPageId));
  let target = null;
  if (action === "previous") target = schematicScene.pages[(index - 1 + schematicScene.pages.length) % schematicScene.pages.length];
  else if (action === "next") target = schematicScene.pages[(index + 1) % schematicScene.pages.length];
  else if (action === "parent") target = schematicScene.byId.get(schematicScene.pages[index]?.parentId);
  if (target) selectSchematicPage(target.id, true);
}

function openSchematicDomTarget(selection) {
  if (!selection || !schematicRenderer) return;
  clearSchematicSelection();
  if (selection.kind === "page" && selection.pageId) {
    selectSchematicPage(selection.pageId, true);
    return;
  }
  if (selection.kind !== "sheet") return;
  const currentPage = schematicScene.pages.find((page) => page.sheetInstancePath === selection.sheetInstancePath)
    || schematicScene.byId.get(state.selectedPageId);
  const sheetFile = String(selection.sheetFile || selection.feature?.sheet_file || "").replace(/\\/g, "/");
  const sheetName = String(selection.sheetName || selection.feature?.sheet_name || selection.feature?.objectId || "");
  const target = schematicScene.pages.find((page) => {
    if (currentPage && page.parentId && page.parentId !== currentPage.id) return false;
    const sourcePath = String(page.sourcePath || "").replace(/\\/g, "/");
    return (sheetFile && sourcePath.endsWith(sheetFile)) || (sheetName && page.name === sheetName);
  }) || schematicScene.pages.find((page) => {
    const sourcePath = String(page.sourcePath || "").replace(/\\/g, "/");
    return (sheetFile && sourcePath.endsWith(sheetFile)) || (sheetName && page.name === sheetName);
  });
  if (target) selectSchematicPage(target.id, true);
}

function renderSchematicSearch(query) {
  const container = searchControlsEl.querySelector("#search-results");
  const value = query.trim().toLowerCase();
  if (!value) {
    container.innerHTML = "";
    return;
  }
  const pages = schematicScene.pages.filter((page) =>
    `${page.name} ${page.sheetPath}`.toLowerCase().includes(value)).slice(0, 8);
  const nets = board.scene.nets.filter((net) => String(net.name).toLowerCase().includes(value)).slice(0, 8);
  container.innerHTML = [
    ...pages.map((page) => `<button data-page="${page.id}"><b>${escapeHtml(page.name)}</b><span>Page ${page.sheetNumber}</span></button>`),
    ...nets.map((net) => `<button data-schematic-net="${net.id}"><b>${escapeHtml(net.name)}</b><span>${(schematicScene.manifest.netToPages?.[net.uid] || []).length} pages</span></button>`),
  ].join("");
  container.querySelectorAll("[data-page]").forEach((button) => {
    button.addEventListener("click", () => selectSchematicPage(button.dataset.page, true));
  });
  container.querySelectorAll("[data-schematic-net]").forEach((button) => {
    button.addEventListener("click", () => selectSchematicNet(Number(button.dataset.schematicNet), true));
  });
}

function selectSchematicNet(netId, shouldFrame) {
  const net = board.scene.nets.find((item) => Number(item.id) === netId);
  if (!net || !schematicRenderer) return;
  state.activeNetId = netId;
  state.selectedFeatureId = 0;
  state.selectedSchematicFeature = null;
  schematicRenderer.selectedFeatureId = 0;
  schematicRenderer.selectedFeatureKey = "";
  schematicRenderer.selectedSourceId = "";
  schematicScene.activeNetUid = net.uid;
  schematicRenderer.activeNetUid = net.uid;
  schematicDomRenderer?.setHighlightedNet(net.uid);
  selectionEl.textContent = JSON.stringify(net, null, 2);
  updateSelectionCard();
  const pageIds = schematicScene.manifest.netToPages?.[net.uid] || [];
  if (shouldFrame && pageIds.length) selectSchematicPage(pageIds[0], true);
}

function highlightSchematicNetByUid(netUid, selection = null) {
  const net = board.scene.nets.find((item) => item.uid === netUid);
  if (!net) return;
  state.activeNetId = Number(net.id);
  schematicScene.activeNetUid = net.uid;
  if (schematicRenderer) {
    schematicRenderer.activeNetUid = net.uid;
    schematicRenderer.selectedFeatureId = Number(selection?.feature?.id || selection?.featureId || 0);
    schematicRenderer.selectedFeatureKey = selection?.feature?.stableKey || selection?.featureKey || "";
    schematicRenderer.selectedSourceId = selection?.feature?.sourceId || selection?.sourceId || "";
  }
  schematicDomRenderer?.setHighlightedNet(net.uid);
  if (selection) state.selectedSchematicFeature = { ...selection, pageId: state.selectedPageId };
  selectionEl.textContent = JSON.stringify(selection ? { ...selection, net } : net, null, 2);
  updateSelectionCard();
}

function clearSchematicSelection() {
  state.activeNetId = 0;
  state.selectedFeatureId = 0;
  state.selectedSchematicFeature = null;
  schematicScene.activeNetUid = "";
  if (schematicRenderer) {
    schematicRenderer.activeNetUid = "";
    schematicRenderer.selectedFeatureId = 0;
    schematicRenderer.selectedFeatureKey = "";
    schematicRenderer.selectedSourceId = "";
  }
  schematicDomRenderer?.setSelection(null);
  schematicDomRenderer?.setHighlightedNet("");
  selectionEl.textContent = "No object selected";
  updateSelectionCard();
}

function frameSchematicSelection() {
  const page = schematicScene.byId.get(state.selectedPageId);
  if (page) schematicRenderer.framePage(page);
  else schematicRenderer.frameWorld();
}

function selectSchematicDomSelection(selection) {
  state.selectedPageId = selection.sheetInstancePath
    ? (schematicScene.pages.find((page) => page.sheetInstancePath === selection.sheetInstancePath)?.id || state.selectedPageId)
    : state.selectedPageId;
  state.selectedFeatureId = 0;
  state.selectedSchematicFeature = { ...selection, pageId: state.selectedPageId };
  if (selection.anchor) state.selectionAnchor = selection.anchor;
  if (schematicRenderer) {
    schematicRenderer.selectedPageId = state.selectedPageId;
    schematicRenderer.selectedFeatureId = Number(selection.feature?.id || 0);
  }
  const net = selection.netUid ? board.scene.nets.find((item) => item.uid === selection.netUid) : null;
  const component = selection.reference ? board.scene.componentFeatures.get(selection.reference) : null;
  if (component) {
    state.selectedFeatureId = Number(component.featureId || 0);
    bomViewer?.setSelectionByReference(selection.reference, { scroll: state.workspace === "bom" });
  }
  selectionEl.textContent = JSON.stringify({ ...selection, net, component }, null, 2);
  updateSelectionCard();
}

function selectSchematicFeature(hit) {
  const { page, feature } = hit;
  if (!feature) {
    state.selectedSchematicFeature = null;
    schematicRenderer.selectedFeatureId = 0;
    selectSchematicPage(page.id, false);
    updateSelectionCard();
    return;
  }
  const featureId = Number(feature.id || 0);
  state.selectedPageId = page.id;
  schematicRenderer.selectedPageId = page.id;
  schematicRenderer.selectedFeatureId = featureId;
  state.selectedSchematicFeature = { ...feature, pageId: page.id };
  state.selectionAnchor = null;

  if (feature.netUid) {
    const net = board.scene.nets.find((item) => item.uid === feature.netUid);
    if (net) {
      selectSchematicNet(Number(net.id), false);
      state.selectedSchematicFeature = { ...feature, pageId: page.id };
      schematicRenderer.selectedFeatureId = featureId;
      return;
    }
  }
  if (feature.reference) {
    const component = board.scene.componentFeatures.get(feature.reference);
    if (component) {
      selectFeature(Number(component.featureId), false);
      state.selectedSchematicFeature = { ...feature, pageId: page.id };
      schematicRenderer.selectedFeatureId = featureId;
      return;
    }
  }
  state.activeNetId = 0;
  state.selectedFeatureId = 0;
  schematicRenderer.activeNetUid = "";
  selectionEl.textContent = JSON.stringify({ page: page.name, ...feature }, null, 2);
  updateSelectionCard();
}

function syncNetIsolationControls() {
  const isolate = state.isolateNet;
  const panelButton = searchControlsEl?.querySelector?.("#isolate-net");
  panelButton?.classList.toggle("active", isolate);
  panelButton?.setAttribute("aria-pressed", String(isolate));
  const cardButton = selectionCardEl?.querySelector?.("[data-action=isolate]");
  cardButton?.classList.toggle("active", isolate);
  cardButton?.setAttribute("aria-pressed", String(isolate));
  const boardToggle = viewControlsEl?.querySelector?.("#show-board");
  if (boardToggle) boardToggle.checked = boardShown();
  const componentsToggle = viewControlsEl?.querySelector?.("#show-components");
  if (componentsToggle) componentsToggle.checked = state.showComponents;
  notifyViewStateChange();
}

function layersForActiveNet() {
  const layers = new Set();
  for (const netId of emphasizedNetIds()) {
    for (const layerId of layersForNet(netId)) layers.add(layerId);
  }
  return layers;
}

/** The copper layers a net uses; empty when unknown, which must never hide every layer. */
function layersForNet(netId, b = board) {
  // An analytic board's are read from its geometry: its manifest has none.
  const drawn = b.analytic?.analytic.netLayers(netId);
  if (drawn?.size) return new Set(drawn);
  const layers = new Set();
  // The manifest's net record is the source of truth. It is available before
  // tile residency begins, whereas deriving membership only from resident tile
  // state can leave isolation with an empty layer set on its first activation.
  const net = b.scene.nets.find((item) => Number(item.id) === Number(netId));
  const copperLayerIds = new Set(b.scene.copperLayers.map((layer) => Number(layer.id)));
  for (const layerId of Object.keys(net?.layerBoundsMm || {})) {
    const numericId = Number(layerId);
    if (copperLayerIds.has(numericId)) layers.add(numericId);
  }

  // Older manifests may only expose the human-readable layer list.
  if (!layers.size) {
    const idsByName = new Map(b.scene.copperLayers.map((layer) => [layer.name, Number(layer.id)]));
    for (const layerName of net?.metrics?.layers || []) {
      const layerId = idsByName.get(layerName);
      if (layerId != null) layers.add(layerId);
    }
  }

  return layers;
}

function applyNetIsolationLayers() {
  if (system) {
    for (const b of systemBoards()) refreshBoardLayers(b);
    return;
  }
  const layers = layersForActiveNet();
  // Unknown: the layers from before the isolation, not another net's.
  showIsolationLayers(layers.size ? layers : board.preIsolation3dLayers, layers.size ? layers : board.preIsolationCompareLayers);
  refreshControls();
}

function showIsolationLayers(layers3d, compareLayers) {
  if (layers3d) board.visible3dLayers = new Set(layers3d);
  if (compareLayers) showCompareLayers(compareLayers);
}

/** Show `layers` in 2D: revealed when it is on screen. */
function showCompareLayers(layers) {
  if (state.mode === "layer") {
    beginCompareLayerTransition(layers);
    return;
  }
  board.compareLayers = new Set(layers);
  board.desiredCompareLayers = new Set(layers);
}

/** Whether `b`'s body draws: as set, except in a partial view of its copper (visibility-prefs.js). */
function boardShown(b = board) {
  return boardBodyShown(state, b.visible3dLayers.size, b.scene.copperLayers.length);
}

/** A board's inner copper is in, and with it the layers its nets use: what asked for them can go on. */
function innerCopperArrived(b) {
  if (system) touchLoweredLru(b);
  if (state.isolateNet) applyNetIsolationLayers();
  const asked = b.netLayersFor;
  b.netLayersFor = null;
  if (asked && b === board && asked === state.activeNetId) showNetLayers();
  // The relief may belong on a layer that has only now its field.
  if (b === board && b.reliefOptions) applyRelief(false);
}

/** The selection is gone: undo Net layers, unless the user changed the layers since. */
function restoreNetLayers() {
  if (system) {
    restorePlacementNetLayers();
    return;
  }
  const layers3d = takeNetLayers(board, "3d", state.isolateNet);
  const compareLayers = takeNetLayers(board, "layer", state.isolateNet);
  if (layers3d) board.visible3dLayers = layers3d;
  if (compareLayers) showCompareLayers(compareLayers);
  if (layers3d || compareLayers) board.renderer?.invalidate?.();
}

function setNetIsolation(enabled) {
  const next = Boolean(enabled && anyEmphasis());
  const wasIsolating = state.isolateNet;
  if (next && !state.isolateNet && !system) {
    board.preIsolation3dLayers = new Set(board.visible3dLayers);
    board.preIsolationCompareLayers = new Set(board.desiredCompareLayers.size
      ? board.desiredCompareLayers
      : board.compareLayers);
  }
  state.isolateNet = next;
  if (system) {
    // A system board's layers follow its placements and the lit nets (refreshBoardLayers).
    applyNetIsolationLayers();
  } else if (state.isolateNet) {
    applyNetIsolationLayers();
  } else if (board.preIsolation3dLayers || board.preIsolationCompareLayers) {
    showIsolationLayers(board.preIsolation3dLayers, board.preIsolationCompareLayers);
    board.preIsolation3dLayers = null;
    board.preIsolationCompareLayers = null;
  }
  // Couple substrate hide/show to the Isolate transition only.
  // Restore the visibility that was current when Isolate was entered — not
  // savedShowBoard (user prefs for Esc). Net-probe already hides the board;
  // unisolating must not turn the substrate back on.
  applyIsolationPrefs(state, wasIsolating, next);
  syncNetIsolationControls();
  refreshControls();
}

function refreshControls() {
  settleBoardOverPartial(state, (system ? systemBoards() : [board]).every((b) => b.visible3dLayers.size >= b.scene.copperLayers.length));
  (modeSwitchEl || layersEl).querySelectorAll("[data-mode]").forEach((button) => {
    const active = button.dataset.mode === state.mode;
    button.classList.toggle("active", active);
    button.setAttribute("aria-pressed", String(active));
  });
  viewControlsEl.querySelector("#show-board").checked = boardShown();
  viewControlsEl.querySelector("#show-components").checked = state.showComponents;
  viewControlsEl.querySelector("#separation").value = state.separation;
  const navSensInput = viewControlsEl.querySelector("#navigation-sensitivity");
  if (navSensInput) navSensInput.value = state.navigationSensitivity;
  const list = layersEl.querySelector(".layer-list");
  const selected = state.mode === "3d" ? board.visible3dLayers : board.desiredCompareLayers;
  list.innerHTML = board.scene.copperLayers.map((layer, index) => `
    <label class="layer-row">
      <input type="checkbox" data-layer="${layer.id}" ${selected.has(Number(layer.id)) ? "checked" : ""}>
      <span class="swatch" style="background:${rgbCss(layerColor(layer))}"></span>
      <span>${escapeHtml(layer.name)}</span><small>${index + 1}</small>
    </label>`).join("");
  list.querySelectorAll("[data-layer]").forEach((input) => input.addEventListener("change", () => {
    setLayerVisible(Number(input.dataset.layer), input.checked);
  }));
  syncNetIsolationControls();
}

function setViewMode(mode) {
  if (mode === "layer") {
    activatePcbLayerMode();
  } else {
    state.mode = "3d";
    camera.frame(sceneRuntimeBounds());
    camera.snap();
    board.visibleTileIds = new Set();
  }
  refreshControls();
}

function setLayerVisible(layerId, visible, placementKey = null) {
  if (system) {
    const id = Number(layerId);
    keepPlacementLayers(placementKey);
    setPlacementLayers(placementKey == null ? null : [placementKey], (hidden) => (visible ? hidden.delete(id) : hidden.add(id)));
    return;
  }
  forgetNetLayers(board, state.mode, state.isolateNet);
  if (state.mode === "3d") {
    visible ? board.visible3dLayers.add(layerId) : board.visible3dLayers.delete(layerId);
    board.renderer?.invalidate?.();
  } else {
    const target = new Set(board.desiredCompareLayers);
    visible ? target.add(layerId) : target.delete(layerId);
    beginCompareLayerTransition(target);
  }
  refreshControls();
}

/** The user changed a placement's layers (every one's without a key): Net layers no longer restores them. */
function keepPlacementLayers(placementKey) {
  if (placementKey == null) system.preNetHiddenLayers.clear();
  else system.preNetHiddenLayers.delete(String(placementKey));
}

function applyLayerPreset(preset, placementKey = null) {
  if (system) {
    keepPlacementLayers(placementKey);
    if (preset === "inner") {
      const boards = placementKey != null
        ? [system.placements.get(String(placementKey))?.board].filter(Boolean)
        : systemBoards();
      for (const b of boards) b.analytic?.analytic?.ensureInnerSlices?.();
    }
    setPlacementLayers(placementKey == null ? null : [placementKey], (hidden, b) => {
      const layers = b?.scene.copperLayers || [];
      hidden.clear();
      layers.forEach((layer, index) => {
        const shown = preset === "all"
          || (preset === "outer" && (index === 0 || index === layers.length - 1))
          || (preset === "inner" && index > 0 && index < layers.length - 1);
        if (!shown) hidden.add(Number(layer.id));
      });
    });
    return;
  }
  forgetNetLayers(board, state.mode, state.isolateNet);
  const target = state.mode === "3d" ? board.visible3dLayers : new Set();
  target.clear();
  for (const [index, layer] of board.scene.copperLayers.entries()) {
    const include = preset === "all"
      || (preset === "outer" && (index === 0 || index === board.scene.copperLayers.length - 1))
      || (preset === "inner" && index > 0 && index < board.scene.copperLayers.length - 1);
    if (include) target.add(Number(layer.id));
  }
  if (state.mode === "3d") {
    const analytic = board.analytic?.analytic;
    if (analytic?.hasInnerSlices) {
      const outer = analytic.outerLayerIds;
      if (!outer || [...target].some((id) => !outer.has(id))) analytic.ensureInnerSlices();
    }
    board.renderer?.invalidate?.();
  }
  else beginCompareLayerTransition(target);
  refreshControls();
}

function setShowBoard(visible) {
  applyShowBoard(state, visible, () => setNetIsolation(false));
  refreshControls();
}

function setShowComponents(visible) {
  state.showComponents = Boolean(visible);
  state.savedShowComponents = state.showComponents;
  syncNetIsolationControls();
}

function setShowPlaceholders(visible) {
  state.showPlaceholders = Boolean(visible);
  for (const b of system ? systemBoards() : [board]) b.renderer?.setPlaceholdersVisible(state.showPlaceholders);
  notifyViewStateChange();
}

/** Show or hide the vias; a lit net keeps its own. */
function setShowVias(visible) {
  state.showVias = Boolean(visible);
  for (const b of system ? systemBoards() : [board]) applyVias(b);
  notifyViewStateChange();
}

/** Bring an analytic board's vias to the setting. Which holes are vias is read when they are first hidden. */
function applyVias(b) {
  const analytic = b.analytic;
  if (!analytic) return;
  analytic.analytic.setViasHidden(!state.showVias);
  if (state.showVias || analytic.viasRead) return;
  analytic.viasRead = true;
  void viaOperations(analytic).then((operations) => {
    if (b.analytic === analytic) analytic.analytic.markVias(operations);
  });
}

/**
 * Each side's solder mask, silkscreen and paste, as KiCad names them, for
 * the host's layer list: `{ role, side, name, color, visible }`. A layer
 * the board's stackup does not list is left out.
 */
function boardLayerViews() {
  const stackup = new Set((board.scene?.layers || []).map((layer) => String(layer.name)));
  const hidden = new Set(state.hiddenBoardLayers);
  const colorOf = (role) => {
    const entry = (board.renderer?.entries || []).find((item) => item.kind === "board" && item.boardRole === role);
    const color = entry?.color || entry?.material?.baseColor;
    return color ? rgbCss(color) : BOARD_LAYER_COLORS[role];
  };
  return BOARD_LAYERS
    .filter((layer) => !stackup.size || stackup.has(layer.name))
    .map((layer) => ({ ...layer, color: colorOf(layer.role), visible: !hidden.has(`${layer.role}:${layer.side}`) }));
}

/** Show or hide one side's solder mask, silkscreen or paste (`role` as `boardRole` names it). */
function setBoardLayerVisible(role, side, visible) {
  const key = `${role}:${side}`;
  const hidden = new Set(state.hiddenBoardLayers);
  if (visible) hidden.delete(key);
  else hidden.add(key);
  state.hiddenBoardLayers = [...hidden];
  for (const b of system ? systemBoards() : [board]) b.renderer?.setHiddenBoardLayers(state.hiddenBoardLayers);
  notifyViewStateChange();
}

/** KiCad-like copper (surface finish outside, bare copper inside) or per-layer colours. */
function setRealisticColors(enabled) {
  state.realisticColors = Boolean(enabled);
  for (const b of system ? systemBoards() : [board]) applyCopperColors(b);
  notifyViewStateChange();
}

/**
 * Preview another solder mask, silkscreen or finish on every board shown:
 * `{ soldermask, silkscreen, finish }`, each a preset name or null for the
 * board's own. Null resets them all.
 */
function setBoardAppearance(change) {
  state.appearance = applyAppearance(state.appearance, change);
  for (const b of system ? systemBoards() : [board]) {
    if (b.renderer) b.renderer.stackupLooks = analyticBoardLooks(b.stackup, state.appearance);
    applyCopperColors(b);
  }
  notifyViewStateChange();
}

function applyCopperColors(b = board) {
  if (!b.renderer) return;
  const layers = new Map(b.scene.layers.map((layer) => [Number(layer.id), layer]));
  for (const entry of b.renderer.entries) {
    if (entry.kind === "copper") entry.color = copperColor(layers.get(Number(entry.layerId)), b);
  }
  // An analytic board has no mesh copper entries: its copper takes these.
  b.renderer.copperColors = new Map([...layers].map(([id, layer]) => [id, copperColor(layer, b)]));
  b.renderer.invalidate?.();
  b.renderer.setBarrelColor(mixColor(DEFAULT_BARREL_COLOR, [...finishColor(b).slice(0, 3), 0.78], copperRealism(b)));
  b.scene.copperRealism = copperRealism(b);
}

function setSeparation(value, placementKey = null) {
  if (system) {
    setPlacementSeparation(clamp(Number(value) || 0, 0, 1), placementKey);
    return;
  }
  state.separation = clamp(Number(value) || 0, 0, 1);
  notifyViewStateChange();
}

function setNavigationSensitivity(value) {
  const next = clampNavigationSensitivity(value);
  state.navigationSensitivity = next;
  camera?.setNavigationSensitivity(next);
  writeStoredNavigationSensitivity(next);
  const input = viewControlsEl?.querySelector("#navigation-sensitivity");
  if (input) input.value = next;
  notifyViewStateChange();
}

function bindControlEvents() {
  (modeSwitchEl || layersEl).querySelectorAll("[data-mode]").forEach((button) => button.addEventListener("click", () => {
    setViewMode(button.dataset.mode);
  }));
  layersEl.querySelectorAll("[data-preset]").forEach((button) => button.addEventListener("click", () => {
    applyLayerPreset(button.dataset.preset);
  }));
  viewControlsEl.querySelector("#show-board").addEventListener("change", (event) => {
    setShowBoard(event.target.checked);
  });
  viewControlsEl.querySelector("#show-components").addEventListener("change", (event) => {
    setShowComponents(event.target.checked);
  });
  viewControlsEl.querySelector("#separation").addEventListener("input", (event) => {
    setSeparation(event.target.value);
  });
  viewControlsEl.querySelector("#navigation-sensitivity")?.addEventListener("input", (event) => {
    setNavigationSensitivity(event.target.value);
  });
  searchControlsEl.querySelector("#clear-selection").addEventListener("click", clearSelection);
  searchControlsEl.querySelector("#isolate-net").addEventListener("click", () => {
    setNetIsolation(!state.isolateNet);
  });
  searchControlsEl.querySelector("#frame-selection").addEventListener("click", frameSelection);
  searchControlsEl.querySelector("#show-net-layers").addEventListener("click", showNetLayers);
  const search = searchControlsEl.querySelector("#entity-search");
  search.addEventListener("input", () => renderSearch(search.value));
}

function bindPanelTabs() {
  queryAll(".rail-tab").forEach((button) => button.addEventListener("click", () => {
    const tab = button.dataset.tab;
    const closing = state.activeTab === tab && !appEl.classList.contains("panel-collapsed");
    state.activeTab = tab;
    appEl.classList.toggle("panel-collapsed", closing);
    queryAll(".rail-tab").forEach((item) => {
      item.classList.toggle("active", !closing && item.dataset.tab === tab);
    });
    queryAll(".tab-panel").forEach((item) => {
      item.classList.toggle("active", !closing && item.dataset.panel === tab);
    });
  }));
}

function showNetLayers() {
  if (system) {
    showPlacementNetLayers();
    return;
  }
  const target = state.activeNetId ? layersForNet(state.activeNetId) : layersForActiveNet();
  // Not known until the inner copper is in: `innerCopperArrived` asks again.
  board.netLayersFor = target.size ? null : state.activeNetId;
  if (!target.size) return;
  rememberNetLayers(board, state.mode, state.isolateNet, state.mode === "3d" ? board.visible3dLayers : board.desiredCompareLayers);
  if (state.mode === "3d") {
    board.visible3dLayers = target;
    board.renderer?.invalidate?.();
  } else beginCompareLayerTransition(target);
  refreshControls();
}

function renderSearch(query) {
  const container = searchControlsEl.querySelector("#search-results");
  const value = query.trim().toLowerCase();
  if (!value) {
    container.innerHTML = "";
    return;
  }
  const nets = board.scene.nets.filter((net) => String(net.name).toLowerCase().includes(value)).slice(0, 8);
  const components = [...board.scene.componentFeatures.values()].filter((item) =>
    !board.hiddenComponents.has(String(item.designator || ""))
    && `${item.designator} ${item.value} ${item.footprint}`.toLowerCase().includes(value)).slice(0, 6);
  container.innerHTML = [
    ...nets.map((net) => `<button data-net="${net.id}"><b>${escapeHtml(net.name)}</b><span>${escapeHtml(net.netClass || "")}</span></button>`),
    ...components.map((item) => `<button data-feature="${item.featureId}"><b>${escapeHtml(item.designator)}</b><span>${escapeHtml(item.value)}</span></button>`),
  ].join("");
  container.querySelectorAll("[data-net]").forEach((button) => {
    button.addEventListener("click", () => selectNet(Number(button.dataset.net), true));
  });
  container.querySelectorAll("[data-feature]").forEach((button) => {
    button.addEventListener("click", () => selectFeature(Number(button.dataset.feature), true));
  });
}

function selectNet(netId, shouldFrame) {
  if (shouldFrame) state.selectionAnchor = null;
  state.activeNetId = netId;
  state.selectedFeatureId = 0;
  const net = board.scene.nets.find((item) => Number(item.id) === netId);
  if (state.workspace === "schematic" && net && schematicRenderer) {
    schematicScene.activeNetUid = net.uid;
    schematicRenderer.activeNetUid = net.uid;
  }
  applyNetProbeVisibility();
  selectionEl.textContent = JSON.stringify(net || {}, null, 2);
  updateSelectionCard();
  if (state.isolateNet) applyNetIsolationLayers();
  if (shouldFrame && net?.boundsMm) camera.frame(layerViewBounds(placedBounds(runtimeBounds(net.boundsMm))));
  emitSelectionChange(netSelection(net));
}

function selectFeature(featureId, shouldFrame = false) {
  const feature = board.scene.features.get(featureId);
  if (
    feature?.kind === "component"
    && isComponentHidden(componentReferenceFromFeature(feature), board.hiddenComponents)
  ) return;
  if (shouldFrame) state.selectionAnchor = null;
  state.selectedFeatureId = featureId;
  state.activeNetId = Number(feature?.netId || 0);
  const reference = componentReferenceFromFeature(feature);
  if (reference) bomViewer?.setSelectionByReference(reference, { scroll: state.workspace === "bom" });
  const selection = featureSelection(feature);
  // Copper probes its net, a pad's as a trace's; only a part keeps the board.
  if (selection?.kind === "net" || (selection?.kind === "terminal" && state.activeNetId)) applyNetProbeVisibility();
  else applyComponentProbeVisibility();
  selectionEl.textContent = feature ? JSON.stringify(feature, null, 2) : "No object selected";
  updateSelectionCard();
  if (state.isolateNet && state.activeNetId) applyNetIsolationLayers();
  if (shouldFrame && feature?.bounds) framePcbFeature(feature);
  emitSelectionChange(selection);
}

function selectComponentReference(reference, shouldFrame = false) {
  if (isComponentHidden(reference, board.hiddenComponents)) return;
  const component = board.scene.componentFeatures.get(reference);
  bomViewer?.setSelectionByReference(reference, { scroll: state.workspace === "bom" });
  if (!component?.featureId) return;
  applyComponentProbeVisibility();
  selectFeature(Number(component.featureId), false);

  const schematicMatch = findSchematicFeatureByReference(reference);
  if (schematicMatch) {
    const { page, feature } = schematicMatch;
    state.selectedPageId = page.id;
    state.selectedSchematicFeature = { ...feature, pageId: page.id };
    if (schematicRenderer) {
      schematicRenderer.selectedPageId = page.id;
      schematicRenderer.selectedFeatureId = Number(feature.id || 0);
    }
    schematicDomRenderer?.setSelection?.({
      kind: "component",
      featureKey: feature.stableKey || "",
      sheetInstancePath: feature.sheetInstancePath || page.sheetInstancePath || "",
      sourceId: feature.sourceId || feature.uuid || "",
      reference,
      feature,
      pageId: page.id,
    });
    if (shouldFrame && state.workspace === "schematic") {
      selectSchematicPage(page.id, true);
      schematicDomRenderer?.frameSelection?.();
    }
  }

  if (shouldFrame && state.workspace === "pcb") {
    const feature = board.scene.features.get(Number(component.featureId));
    if (feature?.bounds) framePcbFeature(feature, true);
  }
  updateSelectionCard();
}

function componentReferenceFromFeature(feature) {
  return feature?.designator || feature?.reference || feature?.componentDesignator || "";
}

function componentFeatureGroups(b = board) {
  return buildComponentFeatureGroups(
    b.scene.manifest?.components || [],
    b.scene.componentModelCounts,
  );
}

/**
 * Replace the hidden component set (VAR-18). Ambiguous references (alternate
 * footprints) and unknown references are reported and stay visible; hiding the
 * current selection clears it, and search results drop hidden references so
 * nothing can frame an invisible model.
 */
function applyHiddenComponents(references, b = board) {
  // Kept so the plan can be redone once component models are known (see loadComponents).
  b.hiddenComponentRequest = references;
  const plan = planComponentVisibility(references, componentFeatureGroups(b));
  b.hiddenComponents = plan.hiddenReferences;
  b.renderer?.setHiddenFeatureIds(plan.hiddenFeatureIds);
  // An X-ray view in progress lays its own hiding over this set: redo it.
  b.xrayKey = null;
  if (plan.ambiguous.length) {
    console.warn(
      `[prism-semantic-viewer] keeping ambiguous components visible: ${plan.ambiguous.join(", ")}`,
    );
  }
  if (plan.unknown.length) {
    console.warn(
      `[prism-semantic-viewer] ignoring unknown components: ${plan.unknown.join(", ")}`,
    );
  }
  // The selection and the search are of the focused board only.
  if (b !== board) return plan;
  const selectedReference = componentReferenceFromFeature(
    board.scene.features.get(state.selectedFeatureId),
  );
  if (isComponentHidden(selectedReference, board.hiddenComponents)) clearSelection();
  const searchInput = searchControlsEl.querySelector("input");
  if (searchInput?.value) renderSearch(searchInput.value);
  return plan;
}

/**
 * Bounds as the 2D view shows them: moved into the cells of `layerIds` in
 * the layer grid (their union) and laid flat. Unchanged in 3D, or when none
 * of the layers is in the grid.
 */
function layerViewBounds(bounds, layerIds = [...compareOffsets.keys()]) {
  if (state.mode !== "layer" || !bounds) return bounds;
  const cells = [];
  for (const id of layerIds) {
    const offset = compareOffsets.get(Number(id));
    if (offset) cells.push([bounds[0] + offset[0], bounds[1] + offset[1], 0, bounds[3] + offset[0], bounds[4] + offset[1], 0]);
  }
  return cells.length ? mergeBounds(cells) : bounds;
}

function framePcbFeature(feature, forceComponent = false) {
  if (!feature?.bounds) return;
  const bounds = placedBounds(feature.bounds);
  const isComponent = forceComponent || feature.kind === "component" || Boolean(componentReferenceFromFeature(feature));
  if (state.mode === "layer") {
    // 2D: a part on its side's outer copper, anything else on every layer shown; the camera stays top-down.
    const copper = board.scene.copperLayers;
    const side = (bounds[2] + bounds[5]) * 0.5 < 0 ? copper[copper.length - 1] : copper[0];
    camera.frame(layerViewBounds(bounds, isComponent && side ? [Number(side.id)] : undefined));
    return;
  }
  if (isComponent) {
    const centerZ = (bounds[2] + bounds[5]) * 0.5;
    const isBottomComponent = centerZ < 0;
    // Compare against the destination orientation as well as the current
    // interpolated camera. Repeated cross-probes during an in-progress flip
    // must not cancel or reverse the requested board side.
    const isCameraBottom = camera.isBelow();
    if (isBottomComponent !== isCameraBottom) {
      camera.setAxis("z", isBottomComponent);
    }
  }
  camera.frame(bounds);
}

function findSchematicFeatureByReference(reference) {
  if (!reference || !schematicRenderer?.featuresByPage) return null;
  const currentPage = schematicScene.byId.get(state.selectedPageId);
  const orderedPages = [
    ...(currentPage ? [currentPage] : []),
    ...(schematicScene.pages || []).filter((page) => page.id !== currentPage?.id),
  ];
  const priority = (feature) => {
    const kind = String(feature.kind || "").toLowerCase();
    if (kind === "component" || kind === "symbol_body" || kind === "symbol_instance") return 0;
    if (kind === "symbol_reference") return 1;
    if (kind.startsWith("pin")) return 2;
    return 3;
  };
  for (const page of orderedPages) {
    const matches = (schematicRenderer.featuresByPage[page.id] || [])
      .filter((feature) => String(feature.reference || feature.designator || feature.componentDesignator || "") === reference)
      .sort((a, b) => priority(a) - priority(b));
    if (matches.length) return { page, feature: matches[0] };
  }
  return null;
}

/**
 * Drop the inspected object. The highlighted net set is the host's: only
 * `setHighlightedNets` changes it, so an empty click or Esc here reads the
 * same as on the board — the inspected object goes, the nets stay lit.
 */
function clearSelection() {
  state.activeNetId = 0;
  state.selectedFeatureId = 0;
  state.selectedSchematicFeature = null;
  state.selectionAnchor = null;
  const stillEmphasised = anyEmphasis();
  const wasIsolating = state.isolateNet;
  if (!stillEmphasised) {
    // Exit through the same transition that restores the pre-isolation
    // snapshot, then apply the pre-probe preference.
    if (wasIsolating) setNetIsolation(false);
    restoreViewVisibilityPrefs();
  } else {
    restoreNetLayers();
    if (wasIsolating) applyNetIsolationLayers();
    else refreshControls();
  }
  schematicScene.activeNetUid = "";
  if (schematicRenderer) schematicRenderer.activeNetUid = "";
  schematicDomRenderer?.setSelection(null);
  schematicDomRenderer?.setHighlightedNet("");
  selectionEl.textContent = "No object selected";
  bomViewer?.clearSelection?.();
  updateSelectionCard();
  emitSelectionChange(null);
}

function selectionProperties(items) {
  return `<div class="selection-properties">${items.map(([label, value]) => `
    <div class="selection-property">
      <small>${escapeHtml(label)}</small>
      <strong title="${escapeHtml(String(value))}">${escapeHtml(String(value))}</strong>
    </div>`).join("")}</div>`;
}

function selectionHeader(type, title, accent) {
  return `
    <div class="selection-card-head">
      <span class="selection-card-accent" style="background:${accent}"></span>
      <div class="selection-card-drag-handle" title="Drag to move card">
        <svg width="12" height="12" viewBox="0 0 12 12" fill="currentColor">
          <circle cx="2" cy="2" r="1"/>
          <circle cx="6" cy="2" r="1"/>
          <circle cx="10" cy="2" r="1"/>
          <circle cx="2" cy="6" r="1"/>
          <circle cx="6" cy="6" r="1"/>
          <circle cx="10" cy="6" r="1"/>
          <circle cx="2" cy="10" r="1"/>
          <circle cx="6" cy="10" r="1"/>
          <circle cx="10" cy="10" r="1"/>
        </svg>
      </div>
      <div class="selection-card-title"><small>${escapeHtml(type)}</small><strong>${escapeHtml(title)}</strong></div>
      <button class="selection-card-close" type="button" aria-label="Clear selection">&times;</button>
    </div>`;
}

function netSelectionContent(net) {
  const details = board.topology.net_details?.[net.uid] || {};
  const terminals = details.terminals || [];
  const metrics = net.metrics || {};
  const traceLength = Number(metrics.traceLengthMm || 0).toFixed(2);
  const viaCount = metrics.objectCounts?.via || 0;
  const pinCount = terminals.length;

  const isPower = /^(VCC|VDD|GND|3V3|5V|12V|VIN|POWER)/i.test(net.name);
  const accentColor = isPower ? "#10b981" : "#8b5cf6";
  const classBadge = net.netClass || "Default";

  const endpointRows = terminals.length
    ? terminals.map((terminal) => `
      <div class="selection-row pin-row-interactive" data-ref="${escapeHtml(terminal.designator)}" data-pin="${escapeHtml(terminal.pin)}">
        <span class="refdes-col"><strong>${escapeHtml(terminal.designator)}</strong></span>
        <span class="pin-col">Pin ${escapeHtml(terminal.pin)}</span>
        <span class="val-col" title="${escapeHtml(terminal.value || "")}">${escapeHtml(terminal.value || "-")}</span>
      </div>`).join("")
    : `<div class="selection-empty">No connected pin metadata is available.</div>`;

  return `
    ${selectionHeader("Net", net.name, accentColor)}
    <div class="selection-net-dashboard">
      <div class="net-metric-grid">
        <div class="metric-card">
          <small>Length</small>
          <strong>${traceLength} <span class="unit">mm</span></strong>
        </div>
        <div class="metric-card">
          <small>Vias</small>
          <strong>${viaCount}</strong>
        </div>
        <div class="metric-card">
          <small>Pins</small>
          <strong>${pinCount}</strong>
        </div>
        <div class="metric-card">
          <small>Class</small>
          <strong title="${escapeHtml(classBadge)}">${escapeHtml(classBadge)}</strong>
        </div>
      </div>
      
      <div class="selection-section">
        <span class="selection-section-title">Layers</span>
        <div class="net-layers-badges">
          ${(metrics.layers || []).length 
            ? metrics.layers.map(l => `<span class="layer-badge">${escapeHtml(l)}</span>`).join("")
            : `<span class="layer-badge unknown">None</span>`
          }
        </div>
      </div>

      <div class="selection-section">
        <span class="selection-section-title">Connected Pins</span>
        <div class="selection-table compact-scroll" style="max-height: 120px;">
          ${endpointRows}
        </div>
      </div>
    </div>`;
}

function componentSelectionContent(component, selectedPin = null) {
  const topoComp = findTopologyComponent(component.designator);
  const value = topoComp ? topoComp.value : (component.value || "Not specified");
  const footprint = topoComp ? topoComp.footprint : (component.footprint || "Not specified");
  
  const params = topoComp?.parameters || {};
  const mfr = params["Manufacturer"] || params["Mfr"] || "";
  const mpn = params["Manufacturer Part Number"] || params["MPN"] || params["Part Number"] || "";
  const dnp = params["kicad_dnp"] === "true" || params["DNP"] === "true" || params["kicad_in_bom"] === "false";

  let detailsSection = "";
  if (mfr || mpn) {
    detailsSection = `
      <div class="selection-section">
        <span class="selection-section-title">Component details</span>
        <div class="selection-table">
          <div class="selection-row">
            <span><strong>Manufacturer</strong></span>
            <span title="${escapeHtml(mfr)}">${escapeHtml(mfr || "-")}</span>
          </div>
          <div class="selection-row">
            <span><strong>Part Number</strong></span>
            <span title="${escapeHtml(mpn)}">${escapeHtml(mpn || "-")}</span>
          </div>
        </div>
      </div>`;
  }

  let pinSection = "";
  if (selectedPin) {
    pinSection = `
      <div class="selection-section">
        <span class="selection-section-title">Selected Pin</span>
        <div class="selection-table">
          <div class="selection-row">
            <span><strong>Pin</strong></span>
            <span>Pin ${escapeHtml(selectedPin.pinNumber || selectedPin.pin || "")}</span>
            <span title="${escapeHtml(selectedPin.pinName || "")}">${escapeHtml(selectedPin.pinName || "No name")}</span>
          </div>
          <div class="selection-row">
            <span><strong>Net</strong></span>
            <span class="net-ref-interactive" data-net-name="${escapeHtml(selectedPin.netName || "")}">${escapeHtml(selectedPin.netName || "Not connected")}</span>
          </div>
        </div>
      </div>`;
  }

  return `
    ${selectionHeader("Component", component.designator || "Unknown", "#3b82f6")}
    <div class="selection-component-dashboard">
      ${dnp ? `<div class="dnp-banner" style="background:#b45309;color:#fff;font-size:9px;font-weight:750;text-align:center;padding:3px;margin-bottom:8px;border-radius:2px;text-transform:uppercase;letter-spacing:0.05em;">DNP (Do Not Populate)</div>` : ""}
      ${selectionProperties([
        ["Value", value],
        ["Footprint", footprint.split(":").pop() || footprint],
      ])}
      ${detailsSection}
      ${pinSection}
    </div>`;
}

function schematicFeatureSelectionContent(feature, page) {
  const kind = String(feature.kind || "").toLowerCase();
  const isPin = kind.startsWith("pin");
  const isComponent = kind === "component" || kind.includes("symbol");
  if (isComponent) {
    return `
      ${selectionHeader("Component", feature.reference || feature.componentDesignator || "Unknown", "#3b82f6")}
      ${selectionProperties([
        ["Value", feature.value || feature.componentValue || "Not specified"],
        ["Footprint", feature.componentFootprint || feature.footprint || "Not specified"],
        ["Library", feature.libraryRef || "Not specified"],
        ["UID", feature.componentUid || feature.uuid || feature.sourceId || "Not resolved"],
      ])}
      <div class="selection-section">
        <span class="selection-section-title">Schematic placement</span>
        ${selectionProperties([
          ["Page", page?.name || "Unknown"],
          ["Sheet", feature.sheetInstancePath || "/"],
        ])}
      </div>`;
  }
  const pinRows = isPin
    ? [
        ["Symbol", feature.reference || feature.designator || "Unknown"],
        ["Value", feature.value || feature.componentValue || "Not specified"],
        ["Pin", `${feature.pinNumber || "-"}${feature.pinName ? ` ${feature.pinName}` : ""}`],
        ["Net", feature.netName || "Not connected"],
        ["PCB Pad", feature.pcbPadId || "Not resolved"],
        ["Component UID", feature.componentUid || "Not resolved"],
      ]
    : [
        ["Page", page?.name || "Unknown"],
        ["Kind", feature.kind.replaceAll("_", " ")],
        ["Net", feature.netName || "Not connected"],
      ];
  return `
    ${selectionHeader(
      feature.kind.replaceAll("_", " "),
      feature.pinName || feature.reference || feature.designator || feature.text || feature.netName || "Schematic object",
      "#3b82f6",
    )}
    ${selectionProperties(pinRows)}
    <div class="selection-section">
      <span class="selection-section-title">Source identity</span>
      <div class="selection-table">
        <div class="selection-row">
          <span><strong>${isPin ? "Pin UUID" : "UUID"}</strong></span>
          <span title="${escapeHtml(feature.uuid || feature.sourceId || "")}">${escapeHtml(feature.uuid || feature.sourceId || "-")}</span>
          <span title="${escapeHtml(feature.objectId || "")}">${escapeHtml(feature.objectId || "No object ID")}</span>
        </div>
        <div class="selection-row">
          <span><strong>Sheet</strong></span>
          <span>${escapeHtml(page?.name || "Unknown")}</span>
          <span title="${escapeHtml(feature.sheetInstancePath || "")}">${escapeHtml(feature.sheetInstancePath || "/")}</span>
        </div>
      </div>
    </div>`;
}

function updateSelectionCard() {
  notifyViewStateChange();
  if (state.workspace === "bom") {
    selectionCardEl.hidden = true;
    selectionCardEl.innerHTML = "";
    return;
  }

  const feature = board.scene.features.get(state.selectedFeatureId);
  let component = feature?.kind === "component" ? feature : null;
  const schematicFeature = state.workspace === "schematic" ? state.selectedSchematicFeature : null;
  const schematicPage = schematicFeature ? schematicScene.byId.get(schematicFeature.pageId) : null;
  let net = state.activeNetId
    ? board.scene.nets.find((item) => Number(item.id) === state.activeNetId)
    : null;

  // Consolidate schematic selections to Net or Component
  if (!net && schematicFeature) {
    if (schematicFeature.netUid) {
      net = board.scene.nets.find(n => n.uid === schematicFeature.netUid);
    } else if (schematicFeature.netName) {
      net = findNetByName(board.scene.nets, schematicFeature.netName);
    }
  }

  if (!component && schematicFeature) {
    const designator = schematicFeature.reference || schematicFeature.componentDesignator || schematicFeature.designator;
    if (designator) {
      component = board.scene.componentFeatures.get(designator) || { designator };
    }
  }

  if (!component && !net && !schematicFeature) {
    selectionCardEl.hidden = true;
    selectionCardEl.innerHTML = "";
    return;
  }

  let cardHtml = "";
  if (net) {
    cardHtml = netSelectionContent(net);
  } else if (component) {
    const selectedPin = schematicFeature?.kind?.startsWith("pin") ? schematicFeature : null;
    cardHtml = componentSelectionContent(component, selectedPin);
  } else if (schematicFeature) {
    cardHtml = schematicFeatureSelectionContent(schematicFeature, schematicPage);
  }

  selectionCardEl.innerHTML = `
    ${cardHtml}
    <div class="selection-card-actions">
      ${net ? `
        <button type="button" data-action="isolate" aria-keyshortcuts="I" title="Toggle isolated net view (I)" class="${state.isolateNet ? "active" : ""}">Isolate</button>
        <button type="button" data-action="net-layers">Layers</button>
      ` : ""}
      <button type="button" data-action="frame">Frame selection</button>
    </div>`;

  // Dynamic clamping to prevent clipping off screen
  selectionCardEl.hidden = false;
  const activeCanvas = state.workspace === "schematic" ? schematicCanvas : canvas;
  const anchor = state.selectionAnchor;
  
  const cardWidth = selectionCardEl.offsetWidth || 360;
  const cardHeight = selectionCardEl.offsetHeight || 330;

  if (anchor) {
    const maxLeft = Math.max(16, activeCanvas.clientWidth - cardWidth - 24);
    const maxTop = Math.max(16, activeCanvas.clientHeight - cardHeight - 24);
    selectionCardEl.style.left = `${clamp(anchor.x + 18, 16, maxLeft)}px`;
    selectionCardEl.style.top = `${clamp(anchor.y + 18, 16, maxTop)}px`;
  } else {
    selectionCardEl.style.left = "20px";
    selectionCardEl.style.top = "20px";
  }

  selectionCardEl.querySelector(".selection-card-close").addEventListener("click", clearSelection);
  selectionCardEl.querySelector("[data-action=frame]").addEventListener("click", frameSelection);
  
  if (net) {
    const isolateBtn = selectionCardEl.querySelector("[data-action=isolate]");
    if (isolateBtn) {
      isolateBtn.addEventListener("click", () => {
        setNetIsolation(!state.isolateNet);
      });
    }
    const layersBtn = selectionCardEl.querySelector("[data-action=net-layers]");
    if (layersBtn) {
      layersBtn.addEventListener("click", showNetLayers);
    }
    
    // Bind click events on pin rows for cross-probing
    selectionCardEl.querySelectorAll(".pin-row-interactive").forEach((row) => {
      row.addEventListener("click", () => {
        const ref = row.dataset.ref;
        const pin = row.dataset.pin;
        if (!ref) return;
        
        const details = board.topology.net_details?.[net.uid] || {};
        const terminals = details.terminals || [];
        const terminal = terminals.find(t => t.designator === ref && t.pin === pin);
        
        const padFeatureId = findTerminalPadFeatureId(terminal);
        if (padFeatureId) {
          selectFeature(padFeatureId, true);
        } else {
          selectComponentReference(ref, true);
        }
      });
    });
  }

  // Cross-probe for Net link inside Component selected pin section
  const netRef = selectionCardEl.querySelector(".net-ref-interactive");
  if (netRef) {
    netRef.addEventListener("click", () => {
      const netName = netRef.dataset.netName;
      if (!netName) return;
      const targetNet = findNetByName(board.scene.nets, netName);
      if (targetNet) {
        selectNet(Number(targetNet.id), true);
      }
    });
  }
}

function frameSelection() {
  if (state.workspace === "schematic") {
    frameSchematicSelection();
    return;
  }
  const feature = board.scene.features.get(state.selectedFeatureId);
  if (feature?.bounds) {
    framePcbFeature(feature);
  } else {
    const net = board.scene.nets.find((item) => Number(item.id) === state.activeNetId);
    if (net?.boundsMm) camera.frame(layerViewBounds(placedBounds(runtimeBounds(net.boundsMm))));
  }
}

function cursorNdc(event) {
  const rect = canvas.getBoundingClientRect();
  const width = Math.max(1, rect.width || canvas.clientWidth || 1);
  const height = Math.max(1, rect.height || canvas.clientHeight || 1);
  const ndcX = ((event.clientX - rect.left) / width) * 2 - 1;
  const ndcY = 1 - ((event.clientY - rect.top) / height) * 2;
  return { ndcX, ndcY, width, height };
}

function activeBoardBounds() {
  return system ? (system.bounds || sceneRuntimeBounds()) : sceneRuntimeBounds();
}

/** A second finger: the first one keeps the drag. */
function isExtraTouch(event) {
  return event.pointerType === "touch" && !event.isPrimary;
}

/** Mark the camera's pivot around a pan or orbit. 2D has no orbit to mark. */
function showPivotMarker() {
  if (state.mode === "3d") pivotMarker?.show(performance.now(), camera.pivot());
}

function updatePivotMarker(now) {
  pivotMarker?.update(now, state.dragging && state.mode === "3d", (point) => (state.mode === "3d" && panel
    ? projectToViewport(panel.matrix, point ?? camera.focus, { x: 0, y: 0, width: canvas.clientWidth, height: canvas.clientHeight })
    : null));
}

function bindInteractions() {
  query("#fit-view")?.addEventListener("click", fitView);
  canvas.addEventListener("contextmenu", (event) => event.preventDefault());
  canvas.addEventListener("pointerdown", (event) => {
    if (isExtraTouch(event)) return;
    if (system) {
      system.framed = true;
      // Route mode (with moving allowed) owns a press on a tube: no camera orbit.
      const routing = event.button === 0 && system.routeMode && system.move.allowed && !event.shiftKey;
      const hit = routing ? tubeAt(event) : null;
      if (hit) {
        beginHarnessPress(event, { harness: hit.tube.harness, kind: "segment", id: hit.tube.id, fromMm: hit.pointMm });
        canvas.setPointerCapture(event.pointerId);
        return;
      }
    }
    state.dragging = true;
    state.lastX = event.clientX;
    state.lastY = event.clientY;
    state.pointerStartX = event.clientX;
    state.pointerStartY = event.clientY;
    state.dragMode =
      state.mode === "layer"
      || event.shiftKey
      || event.button !== 0
        ? "pan"
        : "orbit";
    if (state.dragMode === "orbit" && camera) {
      const { ndcX, ndcY, width, height } = cursorNdc(event);
      camera.beginOrbitPivot(ndcX, ndcY, width, height, state.mode === "layer", activeBoardBounds());
    } else {
      camera?.clearOrbitPivot?.();
    }
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener("pointermove", (event) => {
    if (isExtraTouch(event)) return;
    if (system?.harnessDrag) {
      if (advanceHarnessPointer(event)) return;
    }
    if (!state.dragging) {
      updateHarnessCursor(event);
      return;
    }
    const dx = event.clientX - state.lastX;
    const dy = event.clientY - state.lastY;
    state.lastX = event.clientX;
    state.lastY = event.clientY;
    if (state.dragMode === "pan") camera.pan(dx, dy, canvas.clientHeight, state.mode === "layer");
    else camera.orbit(dx, dy);
    if (Math.hypot(event.clientX - state.pointerStartX, event.clientY - state.pointerStartY) >= 3) showPivotMarker();
  });
  canvas.addEventListener("pointerup", async (event) => {
    if (isExtraTouch(event)) return;
    if (system?.harnessDrag) {
      finishHarnessPress(event);
      if (canvas.hasPointerCapture?.(event.pointerId)) canvas.releasePointerCapture(event.pointerId);
      return;
    }
    state.dragging = false;
    camera?.clearOrbitPivot?.();
    canvas.releasePointerCapture(event.pointerId);
    if (Math.hypot(event.clientX - state.pointerStartX, event.clientY - state.pointerStartY) >= 3) return;
    // A host tool (a profile line, say) owns clicks while it runs; dragging still moves the camera.
    if (!state.clickSelect) return;
    if (event.button === 0) await pickAt(event);
    else if (event.button === 2) await contextPickAt(event);
  });
  canvas.addEventListener("pointercancel", (event) => {
    if (isExtraTouch(event)) return;
    cancelHarnessDrag();
    state.dragging = false;
    camera?.clearOrbitPivot?.();
  });
  canvas.addEventListener("dblclick", async (event) => {
    if (!state.clickSelect) return;
    // A double-click on a tube is still a harness gesture, never a board pick.
    if (system?.harnessClicked) return;
    await pickAt(event);
    if (state.selectedFeatureId || state.activeNetId) frameSelection();
    else fitView();
  });
  canvas.addEventListener("wheel", (event) => {
    if (!camera) return;
    if (system) system.framed = true;
    event.preventDefault();
    const isOrtho = state.mode === "layer";
    const modeScale = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? Math.max(1, canvas.clientHeight) : 1;
    const dx = event.deltaX * modeScale;
    const dy = event.deltaY * modeScale;
    const { ndcX, ndcY, width, height } = cursorNdc(event);
    const bounds = activeBoardBounds();
    const planeZ = bounds ? (bounds[2] + bounds[5]) * 0.5 : 0;
    // Trackpad pinch-to-zoom arrives with ctrlKey and small deltaY: zoom smoothly toward cursor.
    if (event.ctrlKey) {
      camera.dollyAt(dy * 3.5, ndcX, ndcY, width, height, isOrtho, planeZ);
      return;
    }
    // Shift + wheel or horizontal/diagonal two-finger trackpad swipe pans both axes cleanly.
    if (event.shiftKey || (Math.abs(dx) > 0.5 && Math.abs(dx) > Math.abs(dy) * 0.35)) {
      const panX = event.shiftKey && Math.abs(dx) < 0.5 ? -dy : -dx;
      const panY = event.shiftKey && Math.abs(dx) < 0.5 ? 0 : -dy;
      camera.pan(panX, panY, canvas.clientHeight, isOrtho);
      showPivotMarker();
    } else {
      camera.dollyAt(dy, ndcX, ndcY, width, height, isOrtho, planeZ);
    }
  }, { passive: false });
  window.addEventListener("keydown", handleKey);
  makeCardMovable();
}

function makeCardMovable() {
  let isDragging = false;
  let startX, startY;
  let cardX = 0, cardY = 0;

  selectionCardEl.addEventListener("pointerdown", (event) => {
    const head = event.target.closest(".selection-card-head");
    if (!head || event.target.closest(".selection-card-close")) return;

    isDragging = true;
    selectionCardEl.classList.add("dragging");
    
    const rect = selectionCardEl.getBoundingClientRect();
    cardX = rect.left;
    cardY = rect.top;
    
    startX = event.clientX;
    startY = event.clientY;
    
    selectionCardEl.setPointerCapture(event.pointerId);
    event.stopPropagation();
  });

  selectionCardEl.addEventListener("pointermove", (event) => {
    if (!isDragging) return;
    const dx = event.clientX - startX;
    const dy = event.clientY - startY;
    
    const activeCanvas = state.workspace === "schematic" ? schematicCanvas : canvas;
    const cardWidth = selectionCardEl.offsetWidth || 360;
    const cardHeight = selectionCardEl.offsetHeight || 330;
    
    const maxLeft = Math.max(16, activeCanvas.clientWidth - cardWidth - 24);
    const maxTop = Math.max(16, activeCanvas.clientHeight - cardHeight - 24);
    
    const newLeft = clamp(cardX + dx, 16, maxLeft);
    const newTop = clamp(cardY + dy, 16, maxTop);
    
    selectionCardEl.style.left = `${newLeft}px`;
    selectionCardEl.style.top = `${newTop}px`;
    
    state.selectionAnchor = {
      x: newLeft - 18,
      y: newTop - 18
    };
    event.stopPropagation();
  });

  selectionCardEl.addEventListener("pointerup", (event) => {
    if (!isDragging) return;
    isDragging = false;
    selectionCardEl.classList.remove("dragging");
    selectionCardEl.releasePointerCapture(event.pointerId);
    event.stopPropagation();
  });
}

function bindWorkspaceTabs() {
  queryAll("[data-workspace]").forEach((button) => {
    button.addEventListener("click", () => switchWorkspace(button.dataset.workspace));
  });
}

function switchWorkspace(workspace) {
  if (workspace === "schematic" && !schematicRenderer) return;
  if (workspace === "bom" && !bomViewer) return;
  state.workspace = workspace;
  
  appEl.classList.remove("workspace-pcb", "workspace-schematic", "workspace-bom", "workspace-stackup");
  appEl.classList.add(`workspace-${workspace}`);
  
  if (workspace === "schematic" && (state.activeTab === "view" || state.activeTab === "inspect" || state.activeTab === "stats")) {
    openTab("layers");
  } else if (workspace === "bom" || workspace === "stackup") {
    openTab("layers");
  }

  const layersTabBtn = query('.rail-tab[data-tab="layers"]');
  if (layersTabBtn) {
    if (workspace === "schematic") {
      layersTabBtn.textContent = "Pages";
      layersTabBtn.title = "Schematic pages";
    } else if (workspace === "bom") {
      layersTabBtn.textContent = "Summary";
      layersTabBtn.title = "BoM summary";
    } else {
      layersTabBtn.textContent = "Layers";
      layersTabBtn.title = "Layers and compare";
    }
  }

  const schematic = workspace === "schematic";
  const bom = workspace === "bom";
  const stackup = workspace === "stackup";
  
  canvas.hidden = schematic || bom || stackup;
  if (schematicCanvas) schematicCanvas.hidden = !schematic;
  if (schematicDomLayer) schematicDomLayer.hidden = !schematic || !schematicDomRenderer;
  if (schematicFlowOverlay) schematicFlowOverlay.hidden = !schematic;
  if (bomViewEl) bomViewEl.hidden = !bom;
  if (stackupWorkspaceViewEl) {
    stackupWorkspaceViewEl.hidden = !stackup;
  }
  gizmo.hidden = schematic || bom || stackup;
  if (navGizmoEl) navGizmoEl.hidden = schematic || bom || stackup;
  labelsEl.hidden = schematic || bom || stackup;
  if (schematicLabelsEl) schematicLabelsEl.hidden = !schematic;
  
  queryAll("[data-workspace]").forEach((button) => {
    button.classList.toggle("active", button.dataset.workspace === workspace);
  });
  
  statusEl.textContent = bom
    ? "Semantic BoM active"
    : schematic
      ? schematicDomRenderer ? "SVG DOM + WebGPU schematic world active" : "WebGPU schematic world active"
      : stackup
        ? "Layer Stackup active"
        : "WebGPU semantic glTF active";
        
  if (schematic && !schematicScene.fitted) {
    schematicRenderer.resize();
    schematicRenderer.frameWorld();
    schematicScene.fitted = true;
  }
  if (!schematic && !bom && !stackup) {
    board.renderer?.resize();
    if (state.mode === "layer") {
      activatePcbLayerMode();
    } else {
    }
  }
  
  if (stackup) {
    try {
      renderStackupWorkspace();
    } catch (error) {
      console.error("Failed to render stackup workspace", error);
      if (stackupWorkspaceViewEl) {
        stackupWorkspaceViewEl.innerHTML = `
          <div class="selection-empty" style="padding:40px;text-align:center;">
            Stackup view failed to render. ${escapeHtml(error?.message || String(error))}
          </div>
        `;
      }
    }
  }
  
  renderControls();
  updateSelectionCard();
}

function bindSchematicInteractions() {
  schematicCanvas.addEventListener("pointerdown", (event) => {
    if (schematicDomRenderer?.worldActive || schematicDomRenderer?.active) return;
    state.schematicDragging = true;
    state.schematicLastX = event.clientX;
    state.schematicLastY = event.clientY;
    state.schematicStartX = event.clientX;
    state.schematicStartY = event.clientY;
    schematicCanvas.setPointerCapture(event.pointerId);
  });
  schematicCanvas.addEventListener("pointermove", (event) => {
    if (schematicDomRenderer?.worldActive || schematicDomRenderer?.active) return;
    if (!state.schematicDragging || !schematicRenderer) return;
    const dx = event.clientX - state.schematicLastX;
    const dy = event.clientY - state.schematicLastY;
    state.schematicLastX = event.clientX;
    state.schematicLastY = event.clientY;
    schematicRenderer.pan(dx, dy);
  });
  schematicCanvas.addEventListener("pointerup", async (event) => {
    if (schematicDomRenderer?.worldActive || schematicDomRenderer?.active) return;
    state.schematicDragging = false;
    schematicCanvas.releasePointerCapture(event.pointerId);
    if (Math.hypot(event.clientX - state.schematicStartX, event.clientY - state.schematicStartY) < 3) {
      const hit = await schematicRenderer.pickFeature(event.clientX, event.clientY);
      if (hit) selectSchematicFeature(hit);
      else clearSchematicSelection();
    }
  });
  schematicCanvas.addEventListener("dblclick", (event) => {
    if (schematicDomRenderer?.worldActive || schematicDomRenderer?.active) return;
    const page = schematicRenderer.hitPage(event.clientX, event.clientY);
    if (page) selectSchematicPage(page.id, true);
  });
  schematicCanvas.addEventListener("wheel", (event) => {
    if (schematicDomRenderer?.worldActive || schematicDomRenderer?.active) return;
    event.preventDefault();
    schematicRenderer.zoom(event.deltaY, event.clientX, event.clientY);
  }, { passive: false });
}

/**
 * A ring lying on the copper face at `world` (metres), about `pixels` across
 * on screen, as client points: drawn tilted with the face it marks.
 */
function surfaceMarker(world, pixels = 11, sides = 32) {
  const centre = projectBoardPoint(world, IDENTITY);
  const step = projectBoardPoint([world[0] + 1e-4, world[1], world[2]], IDENTITY);
  const stepY = projectBoardPoint([world[0], world[1] + 1e-4, world[2]], IDENTITY);
  if (!centre || !step || !stepY) return null;
  const perMetre = Math.max(Math.hypot(step.x - centre.x, step.y - centre.y), Math.hypot(stepY.x - centre.x, stepY.y - centre.y)) / 1e-4;
  if (!(perMetre > 0)) return null;
  const radius = pixels / perMetre;
  const ring = [];
  for (let k = 0; k < sides; k++) {
    const angle = (2 * Math.PI * k) / sides;
    const point = projectBoardPoint([world[0] + radius * Math.cos(angle), world[1] + radius * Math.sin(angle), world[2]], IDENTITY);
    if (!point) return null;
    ring.push(point);
  }
  return { centre, ring };
}

/**
 * The world ray under a client point, by inverting the frame's own
 * view-projection: right for the perspective and the orthographic views.
 */
function worldRayAt(clientX, clientY) {
  if (!panel || !canvas) return null;
  const rect = canvas.getBoundingClientRect();
  const x = ((clientX - rect.left) / rect.width) * 2 - 1;
  const y = 1 - ((clientY - rect.top) / rect.height) * 2;
  return matrixRay(panel.matrix, x, y);
}

// Picks resolve out of order (the GPU read is async): only the latest click selects.
let pickSequence = 0;

async function pickAt(event) {
  if (!pickReady()) return;
  const sequence = ++pickSequence;
  const rect = canvas.getBoundingClientRect();
  state.selectionAnchor = {
    x: event.clientX - rect.left,
    y: event.clientY - rect.top,
  };
  const hit = await pickHitAtEvent(event);
  if (sequence !== pickSequence) return;
  if (system) {
    // A thin wire is hard to hit: with nothing under the cursor, one close by will do.
    const tube = hit.kind === "tube" ? hit.tube : hit.occurrenceKey == null && hit.kind !== "analytic" ? tubeAt(event)?.tube : null;
    system.harnessClicked = Boolean(tube);
    if (tube) emitHarnessSelect({ harness: tube.harness, kind: tube.strand ? "wire" : "segment", id: tube.strand ?? tube.id }, event.shiftKey);
    else selectSystemHit(hit);
    return;
  }
  if (hit.kind === "feature" || hit.kind === "board") state.selectedOccurrence = hit.occurrenceIndex;
  if (hit.featureId) selectFeature(hit.featureId, true);
  else clearSelection();
}

/**
 * Right-click without a drag: report what is under the cursor to the host,
 * which owns the menu. The selection is left alone.
 */
async function contextPickAt(event) {
  if (!pickReady() || !contextMenuCallback) return;
  const hit = await pickHitAtEvent(event);
  // In a system scene the part may be on any board, or the thing under the cursor no board at all.
  const placement = system ? system.placements.get(hit.occurrenceKey) : null;
  const hitBoard = system ? placement?.board : board;
  if (!hitBoard && !system) return;
  const feature = hitBoard?.scene.features.get(hit.featureId);
  const reference = componentReferenceFromFeature(feature);
  const component = reference ? findTopologyComponent(reference, hitBoard) : null;
  contextMenuCallback({
    clientX: event.clientX,
    clientY: event.clientY,
    reference: reference || undefined,
    value: String(component?.value || feature?.value || "") || undefined,
    ...(system ? { occurrence: placement?.occurrence.path } : {}),
  });
}

/** Whether a frame has drawn: a pick reads what it showed. */
function pickReady() {
  return Boolean(panel && (system || (board.renderer && lastFrameInputs)));
}

function pickHitAtEvent(event) {
  const rect = canvas.getBoundingClientRect();
  return pickHit((event.clientX - rect.left) * canvas.width / rect.width, (event.clientY - rect.top) * canvas.height / rect.height);
}

// Pick at canvas pixel (x, y): { kind, occurrenceIndex, occurrenceKey, featureId }.
// Analytic copper and barrels name the feature their operation came from, so
// a click selects them as it selects the mesh copper.
async function pickHit(x, y) {
  if (system) {
    const hit = await pickSystem(x, y);
    if (hit?.kind !== "analytic" || !hit.renderer) return hit;
    // The operation names a feature in the pack of the board just picked.
    const picked = systemBoards().find((item) => item.renderer === hit.renderer);
    if (!picked?.analytic) return hit;
    const featureId = (await analyticFeatureId(picked.analytic, hit.operationIndex))
      || (await analyticOperationFeature(picked.analytic, hit.operationIndex, picked.scene));
    return { ...hit, featureId: featureId || null };
  }
  const hit = await pickBoardHit(x, y);
  if (hit?.kind === "analytic" && board.analytic) {
    const featureId = (await analyticFeatureId(board.analytic, hit.operationIndex))
      || (await analyticOperationFeature(board.analytic, hit.operationIndex, board.scene));
    return { ...hit, featureId: featureId || null };
  }
  return hit;
}

/** Pick what the last frame drew, from the inputs it was drawn with. */
function pickBoardHit(x, y) {
  return board.renderer.pick(panel, x, y, lastFrameInputs);
}

async function pickHitAt(clientX, clientY) {
  if (!pickReady()) return null;
  const rect = canvas.getBoundingClientRect();
  const hit = await pickHit((clientX - rect.left) * canvas.width / rect.width, (clientY - rect.top) * canvas.height / rect.height);
  // What a click there would select: the same mapping as selectFeature.
  const hitBoard = system ? system.placements.get(hit.occurrenceKey)?.board : board;
  const selection = hit.featureId && hitBoard ? featureSelection(hitBoard.scene.features.get(hit.featureId), hitBoard) : null;
  return { ...hit, renderer: undefined, selection };
}

// A component's top centre for top-side parts, bottom centre for bottom-side ones: the face a click lands on.
function projectComponentCenter(b, reference, project) {
  const component = b.scene.componentFeatures.get(String(reference));
  const bounds = component ? b.scene.features.get(Number(component.featureId))?.bounds : null;
  if (!bounds) return null;
  const top = (bounds[2] + bounds[5]) >= 0;
  return project([(bounds[0] + bounds[3]) / 2, (bounds[1] + bounds[4]) / 2, top ? bounds[5] : bounds[2]]);
}

/** Client px of a board-local runtime point placed by `model`, or null off screen. */
function projectBoardPoint(local, model) {
  if (!panel) return null;
  const pixel = projectToViewport(panel.matrix, transformPoint(model, local), panel.viewport);
  if (!pixel) return null;
  const rect = canvas.getBoundingClientRect();
  return { x: rect.left + pixel.x * rect.width / canvas.width, y: rect.top + pixel.y * rect.height / canvas.height };
}

/**
 * Where a client point meets a model occurrence marked `pickSurface`:
 * `{occurrence, pointMm, normal, toCamera}` in world millimetres, the normal
 * and the vector to the camera unit length; null on empty space.
 */
function pickSurfaceAt(clientX, clientY) {
  if (!system || !canvas) return null;
  const rect = canvasRect() || canvas.getBoundingClientRect();
  const ndcX = ((clientX - rect.left) / rect.width) * 2 - 1;
  const ndcY = 1 - ((clientY - rect.top) / rect.height) * 2;
  const ray = (panel?.matrix ? matrixRay(panel.matrix, ndcX, ndcY) : null)
    || cameraRay(camera, ndcX, ndcY, rect.width / Math.max(rect.height, 1));
  const models = system.placed
    .filter((item) => item.primitives && item.occurrence.pickSurface)
    .map((item) => ({ key: item.occurrence.path, matrix: item.matrix, primitives: item.primitives }));
  const hit = surfaceHit(models, ray);
  if (!hit) return null;
  return {
    occurrence: hit.key,
    pointMm: hit.point.map((value) => value / MOVE_MM),
    normal: hit.normal,
    toCamera: ray.direction.map((value) => -value),
  };
}

function handleKey(event) {
  if (!viewerIsActive()) return;
  // The listener is on the window: never take keys typed into the host page's
  // fields (#678), or the browser's and OS's own Cmd/Ctrl shortcuts.
  if (isTypingTarget(event)) {
    if (event.key === "Escape" && event.target instanceof HTMLInputElement) event.target.blur();
    return;
  }
  if (hasCommandModifier(event)) return;
  const key = event.key.toLowerCase();
  if (state.workspace === "schematic") {
    if (key === "/") {
      event.preventDefault();
      openTab("search");
      searchControlsEl.querySelector("#entity-search")?.focus();
    } else if (key === "escape") {
      if (schematicScene.activeNetUid) {
        schematicScene.activeNetUid = "";
        state.activeNetId = 0;
        schematicRenderer.activeNetUid = "";
        schematicDomRenderer?.setHighlightedNet("");
        updateSelectionCard();
      } else clearSchematicSelection();
    }
    else if (key === "~" || event.key === "~") {
      event.preventDefault();
      const netUid = state.selectedSchematicFeature?.netUid;
      if (netUid) {
        if (schematicScene.activeNetUid === netUid) {
          schematicScene.activeNetUid = "";
          state.activeNetId = 0;
          schematicRenderer.activeNetUid = "";
          schematicDomRenderer?.setHighlightedNet("");
        } else highlightSchematicNetByUid(netUid, state.selectedSchematicFeature);
      }
    }
    else if (key === "home") {
      schematicRenderer?.frameWorld();
    }
    else if (key === "[") navigateSchematic("previous");
    else if (key === "]") navigateSchematic("next");
    else if (key === "n") {
      event.preventDefault();
      const result = schematicRenderer?.cycleNetIntrasheetLink(event.shiftKey ? -1 : 1);
      if (result?.pageId) {
        state.selectedPageId = result.pageId;
        schematicRenderer.selectedPageId = result.pageId;
        updateSchematicLabels();
      }
    }
    else if (event.altKey && key === "arrowup") navigateSchematic("parent");
    else if (event.key.startsWith("Arrow")) {
      event.preventDefault();
      const dx = event.key === "ArrowRight" ? 32 : event.key === "ArrowLeft" ? -32 : 0;
      const dy = event.key === "ArrowDown" ? 32 : event.key === "ArrowUp" ? -32 : 0;
      schematicRenderer?.pan(dx, dy);
    }
    return;
  }
  if (system && handleSystemKey(event, key)) {
    event.preventDefault();
    return;
  }
  if (key === "/") {
    event.preventDefault();
    openTab("search");
    searchControlsEl.querySelector("#entity-search").focus();
  } else if (key === "escape") clearSelection();
  else if (key === "i" && state.workspace === "pcb" && anyEmphasis()) {
    event.preventDefault();
    setNetIsolation(!state.isolateNet);
  }
  else if (key === "home") fitView();
  else if (key === "`") setStatsOverlay(!state.showStats);
  else if (key === "5" && state.mode === "3d") toggleProjectionMode();
  else if (["x", "y", "z"].includes(key)) camera.setAxis(key, event.shiftKey);
  else if (key === "f" && !system) camera.flip(); // a system's page has F for Fit
  else if (key === "r") camera.rotateZ(event.shiftKey ? -1 : 1);
  else if (key === " ") {
    event.preventDefault();
    const feature = board.scene.features.get(state.selectedFeatureId);
    if (feature?.bounds) {
      camera.setFocus([
        (feature.bounds[0] + feature.bounds[3]) / 2,
        (feature.bounds[1] + feature.bounds[4]) / 2,
        (feature.bounds[2] + feature.bounds[5]) / 2,
      ]);
    }
  } else if (event.key.startsWith("Arrow")) {
    event.preventDefault();
    const dx = event.key === "ArrowRight" ? 32 : event.key === "ArrowLeft" ? -32 : 0;
    const dy = event.key === "ArrowDown" ? 32 : event.key === "ArrowUp" ? -32 : 0;
    camera.pan(dx, dy, canvas.clientHeight, state.mode === "layer");
    showPivotMarker();
  }
}

function openTab(tab) {
  state.activeTab = tab;
  appEl.classList.remove("panel-collapsed");
  queryAll(".rail-tab").forEach((item) => {
    item.classList.toggle("active", item.dataset.tab === tab);
  });
  queryAll(".tab-panel").forEach((item) => {
    item.classList.toggle("active", item.dataset.panel === tab);
  });
}

let lastGizmoAzimuth = NaN;
let lastGizmoPolar = NaN;
let lastGizmoKey = "";
let gizmoHover = null;
let gizmoSphereHover = false;
let gizmoDragging = false;

const GIZMO_CSS_SIZE = 96;
const GIZMO_VIEW_NAMES = {
  "x:1": "Right (+X)",
  "x:-1": "Left (-X)",
  "y:1": "Back (+Y)",
  "y:-1": "Front (-Y)",
  "z:1": "Top (+Z)",
  "z:-1": "Bottom (-Z)",
};

function toggleProjectionMode() {
  if (!camera || state.mode === "layer") return;
  camera.setOrthographic(!camera.orthographic);
}

function drawGizmo() {
  if (!gizmo || !camera) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const backing = Math.round(GIZMO_CSS_SIZE * dpr);
  const hoverKey = gizmoHover ? `${gizmoHover.axis}:${gizmoHover.sign}` : "";
  const key = `${dpr}|${hoverKey}|${gizmoSphereHover ? 1 : 0}|${gizmoDragging ? 1 : 0}`;
  if (
    camera.azimuth === lastGizmoAzimuth
    && camera.polar === lastGizmoPolar
    && gizmo.width === backing
    && gizmo.height === backing
    && key === lastGizmoKey
  ) {
    return;
  }
  if (gizmo.width !== backing || gizmo.height !== backing) {
    gizmo.width = backing;
    gizmo.height = backing;
  }
  lastGizmoAzimuth = camera.azimuth;
  lastGizmoPolar = camera.polar;
  lastGizmoKey = key;

  const ctx = gizmo.getContext("2d");
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, GIZMO_CSS_SIZE, GIZMO_CSS_SIZE);

  const cx = GIZMO_CSS_SIZE / 2;
  const cy = GIZMO_CSS_SIZE / 2;
  const arm = 31;

  // Blender-style translucent orbit sphere backdrop (subtle at rest, emphasized on hover/drag).
  ctx.beginPath();
  ctx.arc(cx, cy, 44, 0, Math.PI * 2);
  ctx.fillStyle = gizmoDragging
    ? "rgba(15, 23, 42, 0.42)"
    : gizmoSphereHover
      ? "rgba(15, 23, 42, 0.28)"
      : "rgba(15, 23, 42, 0.14)";
  ctx.fill();
  ctx.lineWidth = 1;
  ctx.strokeStyle = gizmoDragging || gizmoSphereHover
    ? "rgba(226, 232, 240, 0.34)"
    : "rgba(148, 163, 184, 0.22)";
  ctx.stroke();

  const basis = camera.basis();
  const worldAxes = [
    { axis: "x", label: "X", color: "#ef4444", vector: [1, 0, 0] },
    { axis: "y", label: "Y", color: "#22c55e", vector: [0, 1, 0] },
    { axis: "z", label: "Z", color: "#3b82f6", vector: [0, 0, 1] },
  ];
  const endpoints = [];
  for (const axis of worldAxes) {
    for (const sign of [-1, 1]) {
      const vector = axis.vector.map((value) => value * sign);
      // depth = dot(vector, basis.back): +1 closest to camera, -1 farthest from camera.
      const px = dot3(vector, basis.right);
      const py = -dot3(vector, basis.up);
      const pz = dot3(vector, basis.back);
      endpoints.push({
        ...axis,
        sign,
        depth: pz,
        point: [cx + px * arm, cy + py * arm],
      });
    }
  }

  // True back-to-front painter's order: draw farthest (smallest depth) first, closest last.
  const ordered = endpoints.sort((a, b) => a.depth - b.depth);
  let drewOrigin = false;
  const drawOrigin = () => {
    if (drewOrigin) return;
    drewOrigin = true;
    ctx.beginPath();
    ctx.arc(cx, cy, 2.5, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(226, 232, 240, 0.72)";
    ctx.fill();
  };

  gizmoHits = [];
  for (const ep of ordered) {
    if (ep.depth >= 0) drawOrigin();
    const front = ep.sign === 1;
    const hovered = Boolean(gizmoHover && gizmoHover.axis === ep.axis && gizmoHover.sign === ep.sign);
    const depthMix = clamp((ep.depth + 1) * 0.5, 0, 1); // 0 far .. 1 near
    const radius = (front ? 10.5 : 8.2) + (hovered ? 1.4 : 0);

    // Draw axis stem from origin to knob edge (solid for positive, subtle for negative when facing forward/hovered).
    const dx = ep.point[0] - cx;
    const dy = ep.point[1] - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > radius * 0.5 && (front || hovered || ep.depth > 0.1)) {
      const stop = Math.max(0, dist - radius + 1);
      const ex = cx + (dx / dist) * stop;
      const ey = cy + (dy / dist) * stop;
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(ex, ey);
      ctx.lineCap = "round";
      ctx.strokeStyle = ep.color;
      ctx.lineWidth = front ? (hovered ? 2.8 : 2.3) : 1.4;
      ctx.globalAlpha = front ? 0.55 + depthMix * 0.45 : (hovered ? 0.75 : 0.32 * depthMix);
      ctx.stroke();
      ctx.restore();
    }

    // Draw knob circle.
    ctx.save();
    ctx.beginPath();
    ctx.arc(ep.point[0], ep.point[1], radius, 0, Math.PI * 2);
    if (front) {
      ctx.globalAlpha = 0.62 + depthMix * 0.38;
      ctx.fillStyle = ep.color;
      ctx.fill();
      ctx.lineWidth = hovered ? 2 : 1.25;
      ctx.strokeStyle = hovered ? "#ffffff" : "rgba(15, 23, 42, 0.42)";
      ctx.stroke();
    } else {
      ctx.globalAlpha = hovered ? 0.95 : 0.48 + depthMix * 0.42;
      ctx.fillStyle = hovered ? ep.color : "rgba(15, 23, 42, 0.72)";
      ctx.fill();
      ctx.lineWidth = hovered ? 2 : 1.75;
      ctx.strokeStyle = hovered ? "#ffffff" : ep.color;
      ctx.stroke();
    }
    ctx.restore();

    // Draw axis label: always on positive knobs; on negative knobs when hovered or rotated to the front.
    const showNegativeLabel = !front && (hovered || ep.depth > 0.35);
    if (front || showNegativeLabel) {
      ctx.save();
      ctx.fillStyle = "#ffffff";
      ctx.font = front
        ? "700 11px Inter, system-ui, -apple-system, sans-serif"
        : "700 9px Inter, system-ui, -apple-system, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.globalAlpha = front ? (0.72 + depthMix * 0.28) : (hovered ? 1 : 0.9);
      ctx.fillText(front ? ep.label : `-${ep.label}`, ep.point[0], ep.point[1] + 0.5);
      ctx.restore();
    }

    gizmoHits.push({ ...ep, radius: radius + 4 });
  }
  drawOrigin();
}

function hitGizmoEndpoint(event) {
  const rect = gizmo.getBoundingClientRect();
  const px = event.clientX - rect.left;
  const py = event.clientY - rect.top;
  let best = null;
  for (const item of gizmoHits) {
    const dist = Math.hypot(px - item.point[0], py - item.point[1]);
    if (dist > item.radius) continue;
    // Prefer the closest-to-camera (largest depth) endpoint when axes overlap.
    if (!best || item.depth > best.item.depth + 0.05 || (Math.abs(item.depth - best.item.depth) <= 0.05 && dist < best.dist)) {
      best = { item, dist };
    }
  }
  return best?.item || null;
}

function bindGizmoInteraction() {
  if (!gizmo || gizmo.dataset.bound === "true") return;
  gizmo.dataset.bound = "true";

  let pointerDown = false;
  let moved = false;
  let startX = 0;
  let startY = 0;
  let lastX = 0;
  let lastY = 0;

  gizmo.addEventListener("pointerenter", () => {
    gizmoSphereHover = true;
    drawGizmo();
  });

  gizmo.addEventListener("pointerleave", () => {
    if (pointerDown) return;
    gizmoSphereHover = false;
    gizmoHover = null;
    gizmo.classList.remove("axis-hover");
    gizmo.title = "Click an axis to align · drag to orbit";
    drawGizmo();
  });

  gizmo.addEventListener("pointerdown", (event) => {
    if (event.button !== 0 || !camera) return;
    event.stopPropagation();
    pointerDown = true;
    moved = false;
    startX = lastX = event.clientX;
    startY = lastY = event.clientY;
    gizmoSphereHover = true;
    gizmo.setPointerCapture?.(event.pointerId);
  });

  gizmo.addEventListener("pointermove", (event) => {
    if (pointerDown && camera) {
      const dx = event.clientX - lastX;
      const dy = event.clientY - lastY;
      lastX = event.clientX;
      lastY = event.clientY;
      if (!moved && Math.hypot(event.clientX - startX, event.clientY - startY) >= 3) {
        moved = true;
        gizmoDragging = true;
        gizmoHover = null;
        gizmo.classList.remove("axis-hover");
        gizmo.classList.add("dragging");
        camera.clearOrbitPivot();
        state.dragging = true;
      }
      if (moved) {
        if (system) system.framed = true;
        if (state.mode === "layer") camera.pan(dx, dy, canvas.clientHeight, true);
        else camera.orbit(dx, dy);
        showPivotMarker();
      }
      return;
    }
    const hit = hitGizmoEndpoint(event);
    const changed = (hit?.axis !== gizmoHover?.axis) || (hit?.sign !== gizmoHover?.sign);
    if (changed) {
      gizmoHover = hit ? { axis: hit.axis, sign: hit.sign } : null;
      gizmo.classList.toggle("axis-hover", Boolean(hit));
      gizmo.title = hit
        ? `${GIZMO_VIEW_NAMES[`${hit.axis}:${hit.sign}`]} · click to align, drag to orbit`
        : "Click an axis to align · drag to orbit";
      drawGizmo();
    }
  });

  const endGizmoPointer = (event, cancelled = false) => {
    if (!pointerDown) return;
    pointerDown = false;
    const wasDrag = moved;
    moved = false;
    gizmoDragging = false;
    state.dragging = false;
    gizmo.classList.remove("dragging");
    if (gizmo.hasPointerCapture?.(event.pointerId)) gizmo.releasePointerCapture(event.pointerId);
    const rect = gizmo.getBoundingClientRect();
    const inside = !cancelled
      && event.clientX >= rect.left && event.clientX <= rect.right
      && event.clientY >= rect.top && event.clientY <= rect.bottom;
    gizmoSphereHover = inside;
    if (!inside) {
      gizmoHover = null;
      gizmo.classList.remove("axis-hover");
    }
    if (!cancelled && !wasDrag && camera) {
      const hit = hitGizmoEndpoint(event);
      if (hit) {
        if (system) system.framed = true;
        const wantOpposite = hit.sign < 0;
        const alreadyAligned = camera.isAlignedWith(hit.axis, wantOpposite);
        camera.setAxis(hit.axis, alreadyAligned ? !wantOpposite : wantOpposite);
      }
    }
    drawGizmo();
  };

  gizmo.addEventListener("pointerup", (event) => endGizmoPointer(event, false));
  gizmo.addEventListener("pointercancel", (event) => endGizmoPointer(event, true));
}

function updateLayerLabels() {
  if (state.mode !== "layer" || !panel) {
    if (labelsEl.firstChild) labelsEl.textContent = "";
    return;
  }
  const bounds = sceneRuntimeBounds();
  const visibleLayers = compareRenderLayers();
  labelsEl.innerHTML = board.scene.copperLayers
    .filter((layer) => visibleLayers.has(Number(layer.id)))
    .map((layer) => {
      const offset = compareOffsets.get(Number(layer.id)) || [0, 0, 0];
      const screen = projectPoint(
        [bounds[0] + offset[0], bounds[4] + offset[1], 0],
        panel.matrix,
        canvas.clientWidth,
        canvas.clientHeight,
      );
      if (!screen || screen[0] < -100 || screen[0] > canvas.clientWidth + 100
        || screen[1] < -100 || screen[1] > canvas.clientHeight + 100) return "";
      return `<span style="left:${screen[0]}px;top:${screen[1]}px">${escapeHtml(layer.name)}</span>`;
    }).join("");
}

function updateSchematicLabels() {
  if (state.workspace !== "schematic" || !schematicRenderer) {
    schematicLabelsEl.innerHTML = "";
    return;
  }
  schematicLabelsEl.innerHTML = schematicScene.visiblePages
    .filter((page) => schematicRenderer.pagePixelWidth(page) > 120)
    .map((page) => {
      const [left, top] = schematicRenderer.worldToScreen(
        page.worldX + 8 * schematicRenderer.scale,
        page.worldY - 6 * schematicRenderer.scale,
      );
      const selected = page.id === state.selectedPageId;
      const containsNet = schematicScene.activeNetUid && page.netUids.includes(schematicScene.activeNetUid);
      const accent = containsNet ? "#18ef52" : selected ? "#3b82f6" : "#4b8de8";
      return `<div class="schematic-page-label" style="left:${left}px;top:${top}px;border-left-color:${accent}">
        <strong>${escapeHtml(page.name)}</strong>
        <small>Page ${page.sheetNumber} &middot; ${page.featureCount.toLocaleString()} features</small>
      </div>`;
    }).join("");
}

function projectPoint(point, matrix, width, height) {
  const x = point[0];
  const y = point[1];
  const z = point[2];
  const clipX = matrix[0] * x + matrix[4] * y + matrix[8] * z + matrix[12];
  const clipY = matrix[1] * x + matrix[5] * y + matrix[9] * z + matrix[13];
  const clipW = matrix[3] * x + matrix[7] * y + matrix[11] * z + matrix[15];
  if (Math.abs(clipW) < 1e-8) return null;
  return [
    (clipX / clipW * 0.5 + 0.5) * width,
    (0.5 - clipY / clipW * 0.5) * height,
  ];
}

function dot3(a, b) {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

function darken(color, factor) {
  const clean = color.replace("#", "");
  return `#${[0, 2, 4].map((offset) =>
    Math.round(parseInt(clean.slice(offset, offset + 2), 16) * factor)
      .toString(16).padStart(2, "0")).join("")}`;
}

function recordFrameSample(intervalMs, cpuMs) {
  state.frameSamples.push({ intervalMs, cpuMs });
  if (state.frameSamples.length > 180) state.frameSamples.shift();
}

function percentile(values, fraction) {
  if (!values.length) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.min(sorted.length - 1, Math.floor((sorted.length - 1) * fraction))];
}

function updateDiagnostics(now) {
  if (!diagnosticsEl) return;
  state.frames += 1;
  if (now - state.fpsAt <= 500) return;
  state.fps = state.frames * 1000 / (now - state.fpsAt);
  const samples = state.frameSamples;
  state.frameIntervalMs = samples.length ? samples.reduce((sum, item) => sum + item.intervalMs, 0) / samples.length : 0;
  state.frameCpuMs = samples.length ? samples.reduce((sum, item) => sum + item.cpuMs, 0) / samples.length : 0;
  state.frameIntervalP95Ms = percentile(samples.map((item) => item.intervalMs), 0.95);
  state.frameCpuP95Ms = percentile(samples.map((item) => item.cpuMs), 0.95);
  state.frames = 0;
  state.fpsAt = now;
  updateSceneStats();
  if (state.workspace === "bom") {
    const counts = bomViewer?.payload?.counts || {};
    const rows = [
      ["Renderer", "BoM DOM table"],
      ["Schema", bomViewer?.payload?.schema || "-"],
      ["Grouped rows", counts.rows || 0],
      ["Components", counts.components || 0],
      ["DNP components", counts.dnpComponents || 0],
      ["Extra columns", bomViewer?.payload?.extraColumns?.length || 0],
      ["Frame interval", `${state.frameIntervalMs.toFixed(2)} ms avg / ${state.frameIntervalP95Ms.toFixed(2)} p95`],
      ["CPU frame", `${state.frameCpuMs.toFixed(2)} ms avg / ${state.frameCpuP95Ms.toFixed(2)} p95`],
      ["FPS", state.fps.toFixed(1)],
    ];
    diagnosticsEl.innerHTML = rows.map(([key, value]) => `<dt>${key}</dt><dd>${value}</dd>`).join("");
    return;
  }
  const schematicStats = state.workspace === "schematic" && schematicRenderer ? schematicRenderer.stats() : null;
  const domStats = state.workspace === "schematic" && schematicDomRenderer ? schematicDomRenderer.stats() : null;
  const rows = state.workspace === "schematic" && schematicRenderer
    ? schematicDomRenderer?.active
      ? [
      ["Renderer", "SVG DOM schematic detail"],
      ["Pages", schematicScene.pages.length],
      ["Mounted pages", domStats.mountedPages],
      ["Active page", domStats.activePage],
      ["DOM nodes", domStats.domNodes.toLocaleString()],
      ["Indexed features", domStats.indexedFeatures.toLocaleString()],
      ["Indexed nets", domStats.indexedNets.toLocaleString()],
      ["SVG cache", `${domStats.cachedSvgPages} pages / ${(domStats.cachedSvgBytes / 1048576).toFixed(1)} MB`],
      ["Selection", `${domStats.selectionMs.toFixed(1)} ms`],
      ["Active net", board.scene.nets.find((net) => net.uid === schematicScene.activeNetUid)?.name || "-"],
      ["Tracking links", `${schematicStats.netFlowSegments} total / ${schematicStats.netFlowIntrasheetSegments} local`],
      ["Tracking verts", schematicStats.netFlowVertices.toLocaleString()],
      ["Mount", `${domStats.mountMs.toFixed(1)} ms`],
      ["Highlight", `${domStats.highlightMs.toFixed(1)} ms`],
      ["Fallback", domStats.fallbackReason || "-"],
      ["Frame interval", `${state.frameIntervalMs.toFixed(2)} ms avg / ${state.frameIntervalP95Ms.toFixed(2)} p95`],
      ["CPU frame", `${state.frameCpuMs.toFixed(2)} ms avg / ${state.frameCpuP95Ms.toFixed(2)} p95`],
      ["FPS", state.fps.toFixed(1)],
    ]
      : [
      ["Renderer", schematicDomRenderer ? "SVG DOM + WebGPU world" : "WebGPU schematic world"],
      ["Pages", schematicScene.pages.length],
      ["Visible pages", schematicScene.visiblePages.length],
      ["DOM pages", domStats ? domStats.mountedPages : 0],
      ["DOM nodes", domStats ? domStats.domNodes.toLocaleString() : "0"],
      ["Indexed SVG features", domStats ? domStats.indexedFeatures.toLocaleString() : "0"],
      ["SVG cache", domStats ? `${domStats.cachedSvgPages} pages / ${(domStats.cachedSvgBytes / 1048576).toFixed(1)} MB` : "0 pages"],
      ["JS heap", domStats?.heapMb ? `${domStats.heapMb.toFixed(1)} MB` : "-"],
      ["Hierarchy links", schematicScene.manifest.edges?.length || 0],
      ["Selected page", schematicScene.byId.get(state.selectedPageId)?.name || "-"],
      ["Active net", board.scene.nets.find((net) => net.uid === schematicScene.activeNetUid)?.name || "-"],
      ["Tracking links", `${schematicStats.netFlowSegments} total / ${schematicStats.netFlowIntrasheetSegments} local`],
      ["Downloaded", `${(schematicRenderer.downloadedBytes / 1048576).toFixed(1)} MB`],
      ["Resident vectors", `${(schematicStats.residentVectorBytes / 1048576).toFixed(1)} MB`],
      ["Vector pages", `${schematicStats.vectorChunks} loaded / ${schematicStats.vectorLoads} loading`],
      ["Vector draw", `${schematicStats.vectorVertices.toLocaleString()} verts / ${schematicStats.vectorDrawChunks} chunks`],
      ["Native detail", `${schematicStats.nativeDetailPages} pages @ ${schematicStats.nativePxPerMm} / ${schematicStats.nativeThresholdPxPerMm} px/mm`],
      ["Vector failures", schematicStats.failedVectorChunks],
      ["Truncated", schematicStats.truncatedVectors],
      ["Frame interval", `${state.frameIntervalMs.toFixed(2)} ms avg / ${state.frameIntervalP95Ms.toFixed(2)} p95`],
      ["CPU frame", `${state.frameCpuMs.toFixed(2)} ms avg / ${state.frameCpuP95Ms.toFixed(2)} p95`],
      ["FPS", state.fps.toFixed(1)],
    ]
    : [
    ["Renderer", "WebGPU semantic glTF"],
    ["Mode", state.mode === "3d" ? "3D" : "Layer Compare"],
    ["Visible layers", state.mode === "3d" ? board.visible3dLayers.size : board.compareLayers.size],
    ["Resident tiles", board.scene.loaded.size],
    ["Loading tiles", board.scene.loading.size],
    ["Failed tiles", board.scene.failed.size],
    ["Triangles", Math.round(board.triangles).toLocaleString()],
    ["Downloaded", `${(board.loadedBytes / 1048576).toFixed(1)} MB`],
    ["Resident GLB", `${(board.residentTileBytes / 1048576).toFixed(1)} MB`],
    ["Resident GPU", `${(board.residentTileGpuBytes / 1048576).toFixed(1)} MB`],
    ["Tile loads", board.tileLoads.toLocaleString()],
    ["Tile evictions", board.tileEvictions.toLocaleString()],
    ["Tile scheduler", `${board.tileSchedulerMs.toFixed(2)} ms`],
    ["Active net", board.scene.nets.find((net) => Number(net.id) === state.activeNetId)?.name || "-"],
    ["Frame interval", `${state.frameIntervalMs.toFixed(2)} ms avg / ${state.frameIntervalP95Ms.toFixed(2)} p95`],
    ["CPU frame", `${state.frameCpuMs.toFixed(2)} ms avg / ${state.frameCpuP95Ms.toFixed(2)} p95`],
    ["FPS", state.fps.toFixed(1)],
  ];
  diagnosticsEl.innerHTML = rows.map(([key, value]) => `<dt>${key}</dt><dd>${value}</dd>`).join("");
}

function rgbCss(color) {
  return `rgb(${color.slice(0, 3).map((value) => Math.round(value * 255)).join(" ")})`;
}

function renderStackupWorkspace() {
  if (!stackupWorkspaceViewEl) return;

  const layers = board.scene.layers || [];
  if (!layers.length) {
    stackupWorkspaceViewEl.innerHTML = `<div class="selection-empty" style="padding:40px;text-align:center;">No stackup information available for this board.</div>`;
    return;
  }

  const physicalLayers = layers.filter(
    (l) => ["copper", "dielectric", "paste", "silkscreen", "soldermask"].includes(l.role)
  );
  const stackupMetadata = board.topology.board?.stackup || {};
  const displayFinish = (value) => {
    if (value === undefined || value === null || value === "") return "None";
    const text = String(value);
    return escapeHtml(text.includes(".") ? text.split(".").pop() : text);
  };
  const displayMaterialFloat = (value, digits = 4) => {
    const number = Number(value);
    return Number.isFinite(number) && number > 0 ? number.toFixed(digits) : "-";
  };
  const displayMm = (value, digits = 3) => {
    const number = Number(value);
    return Number.isFinite(number) ? number.toFixed(digits) : "-";
  };
  const displayManufacturingYesNo = (value) => {
    if (value === undefined || value === null || value === "") return "No";
    if (typeof value === "boolean") return value ? "Yes" : "No";
    const text = String(value).trim().toLowerCase();
    const normalized = text.includes(".") ? text.split(".").pop() : text;
    if (["0", "false", "no", "n", "off", "none"].includes(normalized)) return "No";
    if (["1", "true", "yes", "y", "on"].includes(normalized)) return "Yes";
    return "Yes";
  };
  const layerRoleLabel = (role) => ({
    copper: "Copper",
    dielectric: "Dielectric",
    paste: "Paste",
    silkscreen: "Silkscreen",
    soldermask: "Solder mask",
  })[role] || String(role || "Layer");
  const dielectricSubtype = (layer) => {
    if (layer.role !== "dielectric") return "";
    if (layer.type === "core") return "Core";
    if (layer.type === "prepreg") return "Prepreg";
    return (layer.material || "").toLowerCase().includes("prepreg") ? "Prepreg" : "Core";
  };
  const layerThicknessLabel = (layer, digits = 4) => {
    const value = Number(layer.thickness_mm);
    return Number.isFinite(value) && value > 0 ? `${value.toFixed(digits)} mm` : "Not specified";
  };
  const layerGraphicDetails = (layer) => {
    const role = layerRoleLabel(layer.role);
    const material = String(layer.material || "").trim();
    const meaningfulMaterial = material && material.toLowerCase() !== String(layer.role || "").toLowerCase();
    if (layer.role === "dielectric") {
      const secondary = [
        meaningfulMaterial ? material : "",
        displayMaterialFloat(layer.epsilon_r, 3) !== "-" ? `εr ${displayMaterialFloat(layer.epsilon_r, 3)}` : "",
        displayMaterialFloat(layer.loss_tangent, 4) !== "-" ? `tan δ ${displayMaterialFloat(layer.loss_tangent, 4)}` : "",
      ].filter(Boolean).join(" · ");
      return {
        primary: `${layer.name} · ${dielectricSubtype(layer)}`,
        secondary,
      };
    }
    return {
      primary: [layer.name, role, meaningfulMaterial ? material : ""].filter(Boolean).join(" · "),
      secondary: "",
    };
  };

  let signalCount = 0;
  let planeCount = 0;
  let dielectricCount = 0;
  let totalThickness = 0;

  physicalLayers.forEach((l) => {
    totalThickness += l.thickness_mm || 0;
    if (l.role === "copper") {
      if (l.name.toLowerCase().includes("gnd") || l.name.toLowerCase().includes("pwr") || l.name.toLowerCase().includes("plane")) {
        planeCount++;
      } else {
        signalCount++;
      }
    } else if (l.role === "dielectric") {
      dielectricCount++;
    }
  });

  // --- Via classification using copper layer index spans ---
  const copperLayers = board.scene.copperLayers || [];
  let thruCount = 0;
  let blindCount = 0;
  let buriedCount = 0;

  const viaRecords = [
    ...(board.scene.manifest?.barrels || []).filter((barrel) => barrel.kind === "via"),
    ...[...board.scene.features.values()].filter((feature) => feature.kind === "via"),
  ];
  const viaData = collectStackupViaData(copperLayers, viaRecords);
  thruCount = viaData.counts.thru;
  blindCount = viaData.counts.blind;
  buriedCount = viaData.counts.buried;
  const uniqueSpans = viaData.spans;

  // --- SVG cross-section diagram ---
  const svgTopPadding = 30;
  let svgHeight = svgTopPadding;
  const svgLayersData = [];

  const originalOrder = new Map(physicalLayers.map((layer, index) => [layer, index]));
  const fallbackDisplayOrder = fallbackStackupDisplayOrder(physicalLayers);
  const stackOrder = (layer, fallbackIndex) => {
    const fallbackOrder = fallbackDisplayOrder.get(layer.name);
    if (fallbackOrder !== undefined) return fallbackOrder;
    const index = Number(layer.stack_index);
    if (Number.isFinite(index)) return index;
    return fallbackIndex + 100000;
  };
  const sortedLayers = [...physicalLayers].sort((a, b) => {
    const aIndex = stackOrder(a, originalOrder.get(a) || 0);
    const bIndex = stackOrder(b, originalOrder.get(b) || 0);
    if (aIndex !== bIndex) return aIndex - bIndex;
    return (b.z_mm || 0) - (a.z_mm || 0);
  });

  sortedLayers.forEach((layer) => {
    let layerHeight = 12;
    if (layer.role === "dielectric") {
      layerHeight = Math.max(160, Math.min(360, (layer.thickness_mm || 0.1) * 140));
    } else if (layer.role === "copper") {
      layerHeight = 22;
    } else if (layer.role === "soldermask") {
      layerHeight = 14;
    }
    svgLayersData.push({
      ...layer,
      svgY: svgHeight,
      svgHeight: layerHeight
    });
    svgHeight += layerHeight;
  });

  const svgWidth = 800;
  const boardX = 130;
  const boardWidth = 240;
  const dimensionX = boardX + boardWidth + 16;
  const labelX = dimensionX + 84;

  let svgRectsHtml = "";
  svgLayersData.forEach((layer) => {
    let color = layer.color || "#7f7f7f";
    if (layer.role === "copper") color = layer.color || "#f97316";
    else if (layer.role === "dielectric") color = "#a98d5c";
    else if (layer.role === "paste") color = "#cbd5e1";
    else if (layer.role === "soldermask") color = "#1b4332";
    else if (layer.role === "silkscreen") color = "#e2e8f0";

    const copperIdx = copperLayers.findIndex(cl => cl.name === layer.name);
    const details = layerGraphicDetails(layer);
    const centerY = layer.svgY + layer.svgHeight / 2;
    const showSecondary = Boolean(details.secondary) && layer.svgHeight >= 38;
    const primaryY = showSecondary ? centerY - 5 : centerY + 3;
    const layerId = escapeHtml(layer.id);
    const layerName = escapeHtml(layer.name);
    const hasThickness = Number.isFinite(Number(layer.thickness_mm)) && Number(layer.thickness_mm) > 0;
    const thickness = escapeHtml(hasThickness ? layerThicknessLabel(layer) : "—");
    const fullDescription = escapeHtml([
      details.primary,
      details.secondary,
      `Thickness ${layerThicknessLabel(layer)}`,
    ].filter(Boolean).join("; "));

    svgRectsHtml += `
      <g class="stackup-svg-layer" data-layer-id="${layerId}" data-layer-name="${layerName}">
        <title>${fullDescription}</title>
        <rect x="${boardX}" y="${layer.svgY}" width="${boardWidth}" height="${layer.svgHeight}" fill="${color}" opacity="0.85" rx="1"/>
        <text x="${boardX - 8}" y="${layer.svgY + layer.svgHeight / 2 + 3}" fill="var(--muted)" font-size="9px" text-anchor="end" font-weight="700">
          ${layer.role === "copper" ? (copperIdx + 1) : ""}
        </text>
        <path class="stackup-layer-dimension" d="M ${dimensionX + 6} ${layer.svgY + 1} H ${dimensionX} V ${layer.svgY + layer.svgHeight - 1} H ${dimensionX + 6}" />
        <text class="stackup-layer-thickness" x="${dimensionX + 10}" y="${centerY + 3}" fill="var(--muted)" font-size="8.5px" font-weight="650">
          ${thickness}
        </text>
        <text class="stackup-layer-name" x="${labelX}" y="${primaryY}" fill="var(--foreground)" font-size="9px" font-weight="650">
          ${escapeHtml(details.primary)}
        </text>
        ${showSecondary ? `<text class="stackup-layer-metadata" x="${labelX}" y="${centerY + 10}" fill="var(--muted)" font-size="8px">${escapeHtml(details.secondary)}</text>` : ""}
      </g>
    `;
  });

  // Via span lines in SVG
  let svgViasHtml = "";
  const copperSvgLayers = svgLayersData.filter(l => l.role === "copper");

  uniqueSpans.forEach((span, spanIdx) => {
    const topL = svgLayersData.find(l => l.name === span.startName);
    const botL = svgLayersData.find(l => l.name === span.endName);
    if (!topL || !botL) return;

    const yStart = topL.svgY;
    const yEnd = botL.svgY + botL.svgHeight;
    const xPos = boardX + ((spanIdx + 1) * boardWidth) / (uniqueSpans.length + 1);
    const viaLabel = span.type === "thru" ? "Thru" : span.type === "blind" ? "Blind" : "Buried";
    const viaColor = `var(--stackup-via-${span.type})`;

    svgViasHtml += `
      <g class="stackup-svg-via" data-via-type="${span.type}">
        <title>${viaLabel}: ${span.startName} → ${span.endName}</title>
        ${copperSvgLayers.map(cl => {
          if (cl.svgY >= topL.svgY && cl.svgY <= botL.svgY) {
            return `<rect x="${xPos - 5}" y="${cl.svgY}" width="10" height="${cl.svgHeight}" fill="${viaColor}" rx="0.5" />`;
          }
          return "";
        }).join("")}
        <rect x="${xPos - 2}" y="${yStart}" width="4" height="${yEnd - yStart}" fill="${viaColor}" opacity="0.95" />
        <rect x="${xPos - 0.75}" y="${yStart - 1}" width="1.5" height="${yEnd - yStart + 2}" fill="var(--panel)" opacity="0.9" />
      </g>
    `;
  });

  const svgMarkup = `
    <svg class="stackup-visual-svg" viewBox="0 0 ${svgWidth} ${svgHeight + 10}" width="${svgWidth}" height="${svgHeight + 10}">
      <g class="stackup-svg-column-headings" aria-hidden="true">
        <text x="${dimensionX + 10}" y="15">Thickness</text>
        <text x="${labelX}" y="15">Layer / material properties</text>
      </g>
      <g class="stackup-total-dimension" aria-label="Total board thickness ${totalThickness.toFixed(4)} millimetres">
        <path d="M 76 ${svgTopPadding} H 68 V ${svgHeight} H 76" />
        <text x="68" y="15">Total ${totalThickness.toFixed(4)} mm</text>
      </g>
      ${svgRectsHtml}
      ${svgViasHtml}
    </svg>
    <div class="stackup-via-legend" aria-label="Via span legend">
      <span><i data-via-type="thru"></i>Thru</span>
      <span><i data-via-type="blind"></i>Blind</span>
      <span><i data-via-type="buried"></i>Buried</span>
    </div>
  `;

  // --- Layers table ---
  let tableRowsHtml = "";
  sortedLayers.forEach((layer) => {
    let badgeClass = "silk";
    if (layer.role === "copper") badgeClass = "copper";
    else if (layer.role === "dielectric") badgeClass = "dielectric";
    else if (layer.role === "paste") badgeClass = "paste";
    else if (layer.role === "soldermask") badgeClass = "mask";

    const dielectricType = dielectricSubtype(layer);
    const layerId = escapeHtml(layer.id);
    const layerName = escapeHtml(layer.name);
    const graphicDetails = layerGraphicDetails(layer);

    tableRowsHtml += `
      <tr data-layer-id="${layerId}" data-layer-name="${layerName}" tabindex="0" aria-label="${escapeHtml(`${graphicDetails.primary}; thickness ${layerThicknessLabel(layer)}`)}">
        <td><strong>${layerName}</strong></td>
        <td><span class="stackup-badge ${badgeClass}">${layer.role}</span></td>
        <td>${dielectricType || "-"}</td>
        <td>${escapeHtml(layer.material || "-")}</td>
        <td>${layer.role === "dielectric" ? displayMaterialFloat(layer.epsilon_r, 3) : "-"}</td>
        <td>${layer.role === "dielectric" ? displayMaterialFloat(layer.loss_tangent, 4) : "-"}</td>
        <td>${layer.thickness_mm ? layer.thickness_mm.toFixed(4) + " mm" : "-"}</td>
      </tr>
    `;
  });

  // --- Impedance net classes table ---
  let impedanceRowsHtml = "";
  const netClasses = board.topology.board?.net_classes || [];
  const displayRuleMm = (value) => {
    const formatted = displayMm(value);
    return formatted === "-" ? formatted : `${formatted} mm`;
  };

  if (netClasses.length) {
    netClasses.forEach((nc) => {
      impedanceRowsHtml += `
        <tr>
          <td><strong>${nc.name}</strong></td>
          <td>${displayRuleMm(nc.track_width)}</td>
          <td>${displayRuleMm(nc.clearance)}</td>
          <td>${displayRuleMm(nc.diff_pair_width)}</td>
          <td>${displayRuleMm(nc.diff_pair_gap)}</td>
          <td>${Number.isFinite(Number(nc.via_diameter)) ? `${displayMm(nc.via_drill)}/${displayMm(nc.via_diameter)} mm` : "-"}</td>
        </tr>
      `;
    });
  } else {
    impedanceRowsHtml = `
      <tr>
        <td colspan="6" class="selection-empty" style="text-align: center;">No design rules or impedance classes defined.</td>
      </tr>
    `;
  }

  // --- Build full-screen layout ---
  stackupWorkspaceViewEl.innerHTML = `
    <div class="stackup-header">
      <div class="stackup-header-title">
        <h1>Layer Stackup</h1>
        <p>Board cross-section profile, layer properties & design rules</p>
      </div>
    </div>

    <div class="stackup-workspace-body">
      <div class="stackup-diagram-card">
        <span class="stackup-section-title">Cross-Section Profile</span>
        ${svgMarkup}
      </div>
      <aside class="stackup-side-panel">
      <div class="stackup-summary-grid">
        <div class="stackup-summary-card">
          <label>Total Thickness</label>
          <span>${totalThickness.toFixed(4)} mm</span>
        </div>
        <div class="stackup-summary-card">
          <label>Copper Layers</label>
          <span>${copperLayers.length} (${signalCount} Sig / ${planeCount} Plane)</span>
        </div>
        <div class="stackup-summary-card">
          <label>Dielectrics</label>
          <span>${dielectricCount} Layers</span>
        </div>
        <div class="stackup-summary-card">
          <label>Thru Vias</label>
          <span>${thruCount}</span>
        </div>
        <div class="stackup-summary-card">
          <label>Blind Vias</label>
          <span>${blindCount}</span>
        </div>
        <div class="stackup-summary-card">
          <label>Buried Vias</label>
          <span>${buriedCount}</span>
        </div>
      </div>
      <span class="stackup-section-title stackup-section-heading">Fabrication</span>
      <div class="stackup-summary-grid">
        <div class="stackup-summary-card">
          <label>Copper Finish</label>
          <span>${displayFinish(stackupMetadata.copper_finish)}</span>
        </div>
        <div class="stackup-summary-card">
          <label>Edge Connector</label>
          <span>${displayManufacturingYesNo(stackupMetadata.edge_connector)}</span>
        </div>
        <div class="stackup-summary-card">
          <label>Castellated Holes</label>
          <span>${displayManufacturingYesNo(stackupMetadata.castellated_pads)}</span>
        </div>
        <div class="stackup-summary-card">
          <label>Edge Plating</label>
          <span>${displayManufacturingYesNo(stackupMetadata.edge_plating)}</span>
        </div>
      </div>
      <div class="stackup-tables-container">
        <div class="stackup-table-section">
          <div class="stackup-section-title stackup-section-heading">
            <span>Layers Stackup</span>
            <small>Hover or focus a row to locate it</small>
          </div>
          <div class="stackup-table-wrapper">
            <table class="stackup-table">
              <thead>
                <tr>
                  <th>Layer</th>
                  <th>Type</th>
                  <th>Subtype</th>
                  <th>Material</th>
                  <th>εr</th>
                  <th>tan δ</th>
                  <th>Thickness</th>
                </tr>
              </thead>
              <tbody>
                ${tableRowsHtml}
              </tbody>
            </table>
          </div>
        </div>

        <div class="stackup-table-section">
          <span class="stackup-section-title stackup-section-heading">Impedance Net Classes</span>
          <div class="stackup-table-wrapper">
            <table class="stackup-table">
              <thead>
                <tr>
                  <th>Class</th>
                  <th>Width</th>
                  <th>Clearance</th>
                  <th>Diff W</th>
                  <th>Diff Gap</th>
                  <th>Drill/Dia</th>
                </tr>
              </thead>
              <tbody>
                ${impedanceRowsHtml}
              </tbody>
            </table>
          </div>
        </div>
      </div>
      </aside>
    </div>
  `;

  // --- Hover highlight syncing ---
  const syncLayerSelection = (layerId, isActive) => {
    stackupWorkspaceViewEl.querySelectorAll(".stackup-svg-layer").forEach((el) => {
      const match = el.dataset.layerId === layerId;
      el.classList.toggle("active", match && isActive);
    });
    stackupWorkspaceViewEl.querySelectorAll(".stackup-table tbody tr[data-layer-id]").forEach((el) => {
      const match = el.dataset.layerId === layerId;
      el.classList.toggle("active", match && isActive);
    });
  };

  const revealLayerInDiagram = (layerId) => {
    const diagram = stackupWorkspaceViewEl.querySelector(".stackup-diagram-card");
    const target = stackupWorkspaceViewEl.querySelector(`.stackup-svg-layer[data-layer-id="${CSS.escape(layerId)}"]`);
    if (!diagram || !target || diagram.scrollHeight <= diagram.clientHeight) return;
    const diagramRect = diagram.getBoundingClientRect();
    const targetRect = target.getBoundingClientRect();
    const targetTop = diagram.scrollTop + targetRect.top - diagramRect.top - (diagram.clientHeight - targetRect.height) / 2;
    const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
    diagram.scrollTo({ top: Math.max(0, targetTop), behavior: reducedMotion ? "auto" : "smooth" });
  };

  const addLayerListeners = (elements, { revealDiagram = false } = {}) => {
    elements.forEach((el) => {
      const activate = () => {
        const layerId = el.dataset.layerId;
        syncLayerSelection(layerId, true);
        if (revealDiagram) revealLayerInDiagram(layerId);
      };
      const deactivate = () => syncLayerSelection(null, false);

      el.addEventListener("mouseenter", activate);
      el.addEventListener("mouseleave", deactivate);
      if (revealDiagram) {
        el.addEventListener("focus", activate);
        el.addEventListener("blur", deactivate);
      }
    });
  };

  addLayerListeners(stackupWorkspaceViewEl.querySelectorAll(".stackup-svg-layer"));
  addLayerListeners(stackupWorkspaceViewEl.querySelectorAll(".stackup-table tbody tr[data-layer-id]"), { revealDiagram: true });
}

function fallbackStackupDisplayOrder(layers) {
  const dielectricLayers = layers.filter((layer) => layer.role === "dielectric");
  const hasSyntheticBoardOnly = dielectricLayers.length === 1 && dielectricLayers[0]?.name === "Board";
  if (!hasSyntheticBoardOnly) return new Map();

  const order = new Map();
  [
    "F.SilkS",
    "F.Paste",
    "F.Mask",
    "F.Cu",
    "Board",
    "B.Cu",
    "B.Mask",
    "B.Paste",
    "B.SilkS",
  ].forEach((name, index) => order.set(name, index));

  return order;
}
