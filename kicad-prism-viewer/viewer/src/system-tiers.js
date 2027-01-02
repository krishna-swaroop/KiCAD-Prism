import { componentRetryDue } from "./component-retry.js";
import { boundsRadius } from "./math.js";
import { boxOutside } from "./occurrences.js";

// Hysteresis thresholds for system-scene GPU tier and budget management.
// Load and evict use the same screen-size metric with explicit deadbands in
// both screen size (`FULL_KEEP_RATIO` < `FULL_LOAD_RATIO`) and GPU memory
// (`PREFETCH_HIGH_WATER` < 1.0, `OFFSCREEN_RELOAD_HIGH_WATER` < 1.0) so a
// settled or slowly moving camera cannot oscillate.
export const FULL_LOAD_RATIO = 0.85;
export const FULL_KEEP_RATIO = 0.70;
export const APPROACH_LOAD_RATIO = 0.65;
export const PREFETCH_HIGH_WATER = 0.85;
export const OFFSCREEN_RELOAD_HIGH_WATER = 0.80;
export const DETAIL_RECLAIM_THRESHOLD = 450 * 1024 * 1024;
export const DEFAULT_COMPONENT_EST_BYTES = 4 * 1024 * 1024;

const ZERO_COUNTS = Object.freeze({ full: 0, board: 0, body: 0, box: 0, culled: 0 });

/** Projected radius in CSS pixels of one world-space bounding box, or 0 if culled. */
export function projectWorldBoxPx(box, planes, lod) {
  if (!box || !lod) return 0;
  if (planes && boxOutside(planes, box)) return 0;
  const radius = boundsRadius(box);
  if (lod.orthographic) return radius * lod.pixelScale;
  const cx = (box[0] + box[3]) * 0.5 - lod.eye[0];
  const cy = (box[1] + box[4]) * 0.5 - lod.eye[1];
  const cz = (box[2] + box[5]) * 0.5 - lod.eye[2];
  const dist = Math.hypot(cx, cy, cz);
  return (radius * lod.pixelScale) / Math.max(0.001, dist);
}

/** Unique GPU bytes referenced by a board's component entries (works even on shared copies). */
export function componentEntryBytes(entries) {
  if (!entries?.length) return 0;
  const seen = new Set();
  let bytes = 0;
  for (const entry of entries) {
    const key = entry.sharedKey || entry.id;
    if (key != null) {
      if (seen.has(key)) continue;
      seen.add(key);
    }
    bytes += (entry.vertexAllocation?.size || 0) + (entry.indexAllocation?.size || 0);
  }
  return bytes;
}

/**
 * Run one tier/budget management tick across all boards in a system scene.
 *
 * Invariants:
 *  - Boards on screen at full detail (`counts.full > 0 || px >= fullPx * 0.85`)
 *    always load their components and are protected from eviction down to
 *    `fullPx * 0.70`.
 *  - Prefetching components ahead of full detail runs only while projected GPU
 *    memory stays within `PREFETCH_HIGH_WATER * budget` (85%); eviction runs
 *    only above `budget` (100%) and never touches full-detail boards.
 *  - Whole-board unloading never touches boards that are on screen; if all
 *    on-screen boards together exceed `budget`, they stay drawn.
 *  - Evicted boards update their projected screen size from their placements.
 *    Any evicted board that enters the view reloads immediately (unloading
 *    hidden/off-screen boards first when room is needed) so nothing stays on
 *    "Loading…".
 */
export function stepSystemTiers({
  now,
  boards,
  budget,
  thresholds,
  smallSystem,
  hasLod = true,
  maxConcurrentComponents = 3,
  wallIdleEvictMs = 10_000,
  innerIdleEvictMs = 15_000,
  componentIdleEvictMs = 12_000,
  getTotalGpu,
  getBoardPx,
  isBoardPlaced,
  canReload,
  canEvictInner,
  getComponentBytes = (b) => componentEntryBytes(b.scene?.componentEntries),
  loadComponents,
  evictDetail,
  evictInner,
  evictComponents,
  unloadBoard,
  reloadBoard,
  onBoardsUnloaded,
}) {
  const placedMap = new Map();
  const screenMap = new Map();
  const keepPartsMap = new Map();
  let totalGpu = getTotalGpu();
  let inFlightComponents = 0;
  let reservedReloadBytes = 0;
  const candidates = [];
  const loadedBoards = [];
  const evictedBoards = [];

  for (const b of boards) {
    const placed = Boolean(isBoardPlaced(b));
    placedMap.set(b, placed);
    const px = placed ? Math.max(0, Number(getBoardPx(b)) || 0) : 0;
    b.lastProjectedPx = px;
    const counts = b.renderer?.cullCounts || ZERO_COUNTS;
    const gpuVisible = (counts.full || 0) + (counts.board || 0) + (counts.body || 0) + (counts.box || 0) > 0;
    const onScreen = placed && (hasLod ? px > 0 : gpuVisible);
    screenMap.set(b, onScreen);
    if (onScreen) b.lastVisibleAt = now;

    if (b.loadState === "evicted") {
      evictedBoards.push(b);
      continue;
    }
    if (b.loadState === "loading") {
      if (b.evictedGpuBytes) reservedReloadBytes += b.evictedGpuBytes;
      continue;
    }
    if (!b.renderer || b.loadState !== "loaded") continue;
    loadedBoards.push(b);

    const needsParts = placed && ((counts.full || 0) > 0 || px >= thresholds.fullPx * FULL_LOAD_RATIO);
    const keepParts = needsParts || (placed && px >= thresholds.fullPx * FULL_KEEP_RATIO);
    const isApproaching = !needsParts && placed && ((counts.board || 0) > 0 || px >= thresholds.boardPx * APPROACH_LOAD_RATIO);
    const smallWanted = !needsParts && smallSystem && placed;
    keepPartsMap.set(b, keepParts);

    if (keepParts || ((isApproaching || smallWanted) && totalGpu <= budget * PREFETCH_HIGH_WATER)) {
      b.scene.componentsWantedAt = now;
    }
    if (
      b.scene.componentTier === "failed"
      && componentRetryDue(now, b.scene.componentFailures, b.scene.componentRetryAt)
    ) {
      b.scene.componentTier = "idle";
    }
    if (b.scene.componentTier === "loading") inFlightComponents += 1;
    if (b.scene.componentTier === "idle" && b.semanticGeometry?.assets?.components_glb) {
      if (needsParts) candidates.push({ b, priority: 2, px });
      else if (isApproaching || smallWanted) candidates.push({ b, priority: 1, px });
    }
    if (typeof b.renderer.gpuMemoryBytes === "function") b.gpuBytes = b.renderer.gpuMemoryBytes();
  }

  // Load components for nearest / largest-on-screen boards first within budget.
  if (candidates.length && inFlightComponents < maxConcurrentComponents) {
    candidates.sort((a, c) => (c.priority - a.priority) || (c.px - a.px));
    let projectedGpu = totalGpu + reservedReloadBytes;
    for (const { b, priority } of candidates) {
      if (inFlightComponents >= maxConcurrentComponents) break;
      const estBytes = b.scene.componentEvictedBytes || DEFAULT_COMPONENT_EST_BYTES;
      if (priority < 2 && projectedGpu + estBytes > budget * PREFETCH_HIGH_WATER) continue;
      inFlightComponents += 1;
      const beforeLoad = totalGpu;
      loadComponents(b);
      totalGpu = getTotalGpu();
      const immediateDelta = Math.max(0, totalGpu - beforeLoad);
      projectedGpu = Math.max(projectedGpu + estBytes, totalGpu + reservedReloadBytes);
      if (immediateDelta > 0) projectedGpu = totalGpu + reservedReloadBytes;
    }
  }

  const reclaimDetail = (threshold, minIdleMs) => {
    if (totalGpu <= threshold) return;
    for (const b of [...loadedBoards].sort((a, c) => (a.analytic?.analytic?.lastWallUseAt || 0) - (c.analytic?.analytic?.lastWallUseAt || 0))) {
      if (totalGpu <= threshold) break;
      const analytic = b.analytic?.analytic;
      if (!analytic || now - (analytic.lastWallUseAt || 0) <= minIdleMs) continue;
      if (evictDetail(b)) {
        if (typeof b.renderer?.gpuMemoryBytes === "function") b.gpuBytes = b.renderer.gpuMemoryBytes();
        totalGpu = getTotalGpu();
      }
    }
  };

  const reclaimInner = (threshold, minIdleMs) => {
    if (totalGpu <= threshold) return;
    for (const b of [...loadedBoards].sort((a, c) => (a.analytic?.analytic?.lastInnerUseAt || 0) - (c.analytic?.analytic?.lastInnerUseAt || 0))) {
      if (totalGpu <= threshold) break;
      const analytic = b.analytic?.analytic;
      if (!analytic || !analytic.innerLoaded || now - (analytic.lastInnerUseAt || 0) <= minIdleMs) continue;
      if (!canEvictInner(b)) continue;
      if (evictInner(b)) {
        if (typeof b.renderer?.gpuMemoryBytes === "function") b.gpuBytes = b.renderer.gpuMemoryBytes();
        totalGpu = getTotalGpu();
      }
    }
  };

  const reclaimComponents = (targetBytes, { offScreenOnly = false } = {}) => {
    if (totalGpu <= targetBytes) return;
    const eligible = loadedBoards.filter((b) => (
      b.renderer
      && b.loadState === "loaded"
      && !keepPartsMap.get(b)
      && (!offScreenOnly || !screenMap.get(b))
    ));
    eligible.sort((a, c) => {
      const rank = (x) => (!placedMap.get(x) ? 0 : !screenMap.get(x) ? 1 : 2);
      return (rank(a) - rank(c))
        || ((a.lastProjectedPx || 0) - (c.lastProjectedPx || 0))
        || ((a.scene.componentsWantedAt || 0) - (c.scene.componentsWantedAt || 0));
    });
    for (const force of [false, true]) {
      for (const b of eligible) {
        if (totalGpu <= targetBytes) break;
        if (!force && now - (b.scene.componentsWantedAt || 0) <= componentIdleEvictMs) continue;
        const entryBytes = getComponentBytes(b) || 0;
        if (evictComponents(b, force)) {
          const before = totalGpu;
          if (typeof b.renderer?.gpuMemoryBytes === "function") b.gpuBytes = b.renderer.gpuMemoryBytes();
          totalGpu = getTotalGpu();
          b.scene.componentEvictedBytes = Math.max(
            b.scene.componentEvictedBytes || 0,
            entryBytes,
            Math.max(0, before - totalGpu),
          );
        }
      }
    }
  };

  let unloadedAny = false;
  const reclaimOffScreenBoards = (targetBytes) => {
    if (totalGpu <= targetBytes) return;
    // Never unload a board that is currently on screen.
    const eligible = loadedBoards.filter((b) => b.renderer && b.loadState === "loaded" && !screenMap.get(b));
    eligible.sort((a, c) => {
      const rank = (x) => (!placedMap.get(x) ? 0 : 1);
      return (rank(a) - rank(c)) || ((a.lastVisibleAt || 0) - (c.lastVisibleAt || 0));
    });
    for (const b of eligible) {
      if (totalGpu <= targetBytes) break;
      if (unloadBoard(b)) {
        unloadedAny = true;
        totalGpu = getTotalGpu();
      }
    }
  };

  // Opportunistic idle detail reclaim above 450 MB.
  reclaimDetail(DETAIL_RECLAIM_THRESHOLD, 5000);
  reclaimInner(DETAIL_RECLAIM_THRESHOLD, 5000);

  // Over-budget passes: idle walls/steps -> idle inner -> non-full components -> hidden/off-screen boards.
  if (totalGpu > budget) reclaimDetail(budget, wallIdleEvictMs);
  if (totalGpu > budget) reclaimInner(budget, innerIdleEvictMs);
  if (totalGpu > budget) reclaimComponents(budget);
  if (totalGpu > budget) reclaimOffScreenBoards(budget);

  // Reload evicted boards:
  //  1) Any evicted board that is now on screen reloads immediately (making room
  //     from hidden/off-screen boards first when needed, never stuck on "Loading…").
  //  2) Off-screen evicted boards reload only when comfortably below budget.
  const reloadable = evictedBoards.filter((b) => placedMap.get(b) && canReload(b));
  const inViewReload = reloadable
    .filter((b) => screenMap.get(b))
    .sort((a, c) => (c.lastProjectedPx || 0) - (a.lastProjectedPx || 0));
  for (const b of inViewReload) {
    const est = b.evictedGpuBytes || 0;
    if (totalGpu + reservedReloadBytes + est > budget) {
      const target = Math.max(0, budget - reservedReloadBytes - est);
      reclaimComponents(target, { offScreenOnly: true });
      reclaimOffScreenBoards(target);
    }
    const beforeReload = totalGpu;
    reloadBoard(b);
    totalGpu = getTotalGpu();
    const immediateDelta = Math.max(0, totalGpu - beforeReload);
    reservedReloadBytes += Math.max(0, est - immediateDelta);
  }

  const offScreenReload = reloadable
    .filter((b) => !screenMap.get(b) && now - (b.evictedAt || 0) > 1000)
    .sort((a, c) => (c.lastVisibleAt || 0) - (a.lastVisibleAt || 0));
  for (const b of offScreenReload) {
    const est = b.evictedGpuBytes || 0;
    if (totalGpu + reservedReloadBytes + est > budget * OFFSCREEN_RELOAD_HIGH_WATER) continue;
    const beforeReload = totalGpu;
    reloadBoard(b);
    totalGpu = getTotalGpu();
    const immediateDelta = Math.max(0, totalGpu - beforeReload);
    reservedReloadBytes += Math.max(0, est - immediateDelta);
  }

  if (unloadedAny) onBoardsUnloaded?.();
}
