import { componentRetryDue } from "./component-retry.js";
import { boundsRadius } from "./math.js";
import { boxOutside, transformBounds } from "./occurrences.js";
import { assetOccurrenceMatrix, drawnOccurrences, explodedWorldMatrix } from "./system-placement.js";

// The GPU budget is a target, not a hard ceiling: what is on screen stays
// drawn (and full-detail boards keep their parts) even when all visible boards
// together exceed the budget. Prefetch stops at 85% and eviction starts above
// 100%, with full-detail protection down to 70% of fullPx, so a still camera
// cannot oscillate.
export const FULL_LOAD_RATIO = 0.85;
export const FULL_KEEP_RATIO = 0.70;
export const APPROACH_LOAD_RATIO = 0.65;
export const PREFETCH_HIGH_WATER = 0.85;
export const DETAIL_RECLAIM_THRESHOLD = 450 * 1024 * 1024;
export const DEFAULT_COMPONENT_EST_BYTES = 4 * 1024 * 1024;

/** Projected radius in CSS pixels of one world-space bounding box, or 0 if culled. */
export function projectWorldBoxPx(box, planes, lod) {
  if (!box || !lod || (planes && boxOutside(planes, box))) return 0;
  const radius = boundsRadius(box);
  if (lod.orthographic) return radius * lod.pixelScale;
  const dist = Math.hypot((box[0] + box[3]) * 0.5 - lod.eye[0], (box[1] + box[4]) * 0.5 - lod.eye[1], (box[2] + box[5]) * 0.5 - lod.eye[2]);
  return (radius * lod.pixelScale) / Math.max(0.001, dist);
}

/** Projected radius in CSS pixels of `b`'s largest visible occurrence, or 0 when hidden/off-screen. */
export function boardScreenPx(b, { placed = [], descriptor = null, explode = 0, planes = null, lod = null } = {}) {
  if (!b || !lod) return 0;
  let best = 0;
  const localBounds = b.scene?.runtimeBounds;
  if (b.renderer?.occurrenceCount && localBounds) {
    for (const matrix of b.renderer.occurrenceMatrices || []) {
      best = Math.max(best, projectWorldBoxPx(transformBounds(matrix, localBounds), planes, lod));
    }
    return best;
  }
  const bundleToBoard = b.asset?.bundleToBoard ?? b.bundleToBoard;
  let sawPlaced = false;
  for (const item of placed) {
    if (item.occurrence?.assetId !== b.key) continue;
    sawPlaced = true;
    // Measure an unloaded board by the real bounds kept from when it was loaded
    // so loaded and unloaded visibility agree; use the stand-in box only if never loaded.
    const box = (localBounds && bundleToBoard && item.world)
      ? transformBounds(assetOccurrenceMatrix(item.world, bundleToBoard), localBounds)
      : item.worldBounds;
    best = Math.max(best, projectWorldBoxPx(box, planes, lod));
  }
  if (!sawPlaced && localBounds && bundleToBoard && descriptor) {
    for (const occ of drawnOccurrences(descriptor)) {
      if (occ.assetId !== b.key) continue;
      const world = explodedWorldMatrix(occ.worldMatrix, occ.explode, explode);
      best = Math.max(best, projectWorldBoxPx(transformBounds(assetOccurrenceMatrix(world, bundleToBoard), localBounds), planes, lod));
    }
  }
  return best;
}

/** Unique GPU bytes referenced by a board's component entries (works even on shared copies). */
export function componentEntryBytes(entries) {
  if (!entries?.length) return 0;
  const seen = new Set();
  let bytes = 0;
  for (const entry of entries) {
    const key = entry.sharedKey || entry.id;
    if (key != null && (seen.has(key) || !seen.add(key))) continue;
    bytes += (entry.vertexAllocation?.size || 0) + (entry.indexAllocation?.size || 0);
  }
  return bytes;
}

/**
 * One system-scene tier/budget tick:
 *  1. Sort boards by size on screen.
 *  2. Largest first: reload boards in view, load parts at full detail, and
 *     prefetch other parts within 85% of budget (counting loads under way).
 *  3. Over budget, smallest first: reclaim idle walls/inner slices, drop parts
 *     not near full detail, then unload boards out of view.
 */
export function stepSystemTiers({
  now, boards, budget, thresholds, smallSystem, hasLod = true, maxConcurrentComponents = 3,
  getTotalGpu, getBoardPx, isBoardPlaced, canReload, canEvictInner,
  getComponentBytes = (b) => componentEntryBytes(b.scene?.componentEntries),
  loadComponents, evictDetail, evictInner, evictComponents, unloadBoard, reloadBoard, onBoardsUnloaded,
}) {
  let inFlightComponents = 0;
  let inFlightBytes = 0;
  const loaded = [];
  const items = boards.map((b) => {
    const placed = Boolean(isBoardPlaced(b));
    const px = placed ? Math.max(0, Number(getBoardPx(b)) || 0) : 0;
    b.lastProjectedPx = px;
    const c = b.renderer?.cullCounts;
    const onScreen = placed && (hasLod ? px > 0 : Boolean(c && c.full + c.board + c.body + c.box > 0));
    if (onScreen) b.lastVisibleAt = now;
    const needsParts = placed && (Boolean(c?.full) || px >= thresholds.fullPx * FULL_LOAD_RATIO);
    const keepParts = needsParts || (placed && px >= thresholds.fullPx * FULL_KEEP_RATIO);
    const prefetch = !needsParts && placed && (Boolean(c?.board) || px >= thresholds.boardPx * APPROACH_LOAD_RATIO || smallSystem);
    if (b.loadState === "loading") inFlightBytes += b.evictedGpuBytes || 0;
    if (b.renderer && b.loadState === "loaded") {
      loaded.push(b);
      if (b.scene.componentTier === "failed" && componentRetryDue(now, b.scene.componentFailures, b.scene.componentRetryAt)) b.scene.componentTier = "idle";
      if (b.scene.componentTier === "loading") { inFlightComponents += 1; inFlightBytes += b.scene.componentEvictedBytes || DEFAULT_COMPONENT_EST_BYTES; }
    }
    return { b, placed, px, onScreen, needsParts, keepParts, prefetch };
  });

  // 1. Sort boards by size on screen (largest/nearest first; reverse order is hidden, oldest off-screen, smallest on-screen).
  items.sort((a, c) => (c.placed - a.placed) || (c.onScreen - a.onScreen) || (c.needsParts - a.needsParts) || (c.px - a.px) || ((c.b.lastVisibleAt || 0) - (a.b.lastVisibleAt || 0)));

  // 2. Largest first: reload boards in view, load full-detail parts, prefetch other parts within 85% of budget.
  let projected = getTotalGpu() + inFlightBytes;
  for (const { b, placed, onScreen, needsParts, prefetch } of items) {
    if (b.loadState === "evicted" && onScreen && placed && canReload(b)) {
      reloadBoard(b);
      projected += b.evictedGpuBytes || 0;
    } else if (b.renderer && b.loadState === "loaded" && b.scene.componentTier === "idle" && b.semanticGeometry?.assets?.components_glb && inFlightComponents < maxConcurrentComponents) {
      const est = b.scene.componentEvictedBytes || DEFAULT_COMPONENT_EST_BYTES;
      if (needsParts || (prefetch && projected + est <= budget * PREFETCH_HIGH_WATER)) {
        inFlightComponents += 1;
        projected += est;
        loadComponents(b);
      }
    }
  }

  // Idle wall and inner-layer passes (5 s idle above 450 MB or budget).
  let totalGpu = getTotalGpu();
  const detailCap = Math.min(DETAIL_RECLAIM_THRESHOLD, budget);
  if (totalGpu > detailCap) {
    for (const b of [...loaded].sort((a, c) => (a.analytic?.analytic?.lastWallUseAt || 0) - (c.analytic?.analytic?.lastWallUseAt || 0))) {
      if (totalGpu <= detailCap) break;
      if (b.analytic?.analytic && now - (b.analytic.analytic.lastWallUseAt || 0) > 5000 && evictDetail(b)) totalGpu = getTotalGpu();
    }
  }
  if (totalGpu > detailCap) {
    for (const b of [...loaded].sort((a, c) => (a.analytic?.analytic?.lastInnerUseAt || 0) - (c.analytic?.analytic?.lastInnerUseAt || 0))) {
      if (totalGpu <= detailCap) break;
      const a = b.analytic?.analytic;
      if (a?.innerLoaded && now - (a.lastInnerUseAt || 0) > 5000 && canEvictInner(b) && evictInner(b)) totalGpu = getTotalGpu();
    }
  }

  // 3. Over budget, smallest first: drop parts not near full detail, then unload boards out of view.
  for (let i = items.length - 1; i >= 0 && totalGpu > budget; i -= 1) {
    const { b, keepParts } = items[i];
    if (!b.renderer || b.loadState !== "loaded" || keepParts || b.scene.componentTier !== "loaded") continue;
    const entryBytes = getComponentBytes(b) || 0;
    if (evictComponents(b, true)) {
      const before = totalGpu;
      totalGpu = getTotalGpu();
      b.scene.componentEvictedBytes = Math.max(b.scene.componentEvictedBytes || 0, entryBytes, Math.max(0, before - totalGpu));
    }
  }
  let unloaded = false;
  for (let i = items.length - 1; i >= 0 && totalGpu > budget; i -= 1) {
    const { b, onScreen } = items[i];
    if (b.renderer && b.loadState === "loaded" && !onScreen && unloadBoard(b)) {
      unloaded = true;
      totalGpu = getTotalGpu();
    }
  }
  if (unloaded) onBoardsUnloaded?.();
}
