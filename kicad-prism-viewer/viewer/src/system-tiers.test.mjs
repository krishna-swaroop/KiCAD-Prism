import assert from "node:assert/strict";
import test from "node:test";

import { componentEntryBytes, stepSystemTiers } from "./system-tiers.js";

const MB = 1024 * 1024;
const THRESHOLDS = { fullPx: 220, boardPx: 65 };

/**
 * Minimal stub scene with realistic GPU accounting (including deduplicated
 * shared component geometry) to drive `stepSystemTiers` over hundreds of ticks.
 */
function makeStubScene({ count, analyticBytes, componentBytes, budget, sharedGroups = null }) {
  const sharedRefs = new Map();
  const events = [];
  const boards = Array.from({ length: count }, (_, i) => {
    const shareKey = sharedGroups ? sharedGroups[i] : `comp-${i}`;
    return {
      key: `b${i}`,
      loadState: "loaded",
      asset: { status: "ready", bundleUrl: `/b${i}` },
      evictedGpuBytes: 0,
      evictedAt: 0,
      lastVisibleAt: 0,
      lastProjectedPx: 0,
      gpuBytes: 0,
      analyticBytes,
      componentBytes,
      shareKey,
      placed: true,
      px: 300,
      renderer: {
        occurrenceCount: 1,
        cullCounts: { full: 1, board: 0, body: 0, box: 0, culled: 0 },
        innerCopperMode: "none",
        gpuMemoryBytes() { return analyticBytes; },
      },
      semanticGeometry: { assets: { components_glb: `/b${i}.glb` } },
      analytic: { analytic: { lastWallUseAt: 0, lastInnerUseAt: 0, innerLoaded: false } },
      scene: {
        componentTier: "loaded",
        componentEntries: [{ id: i + 1, sharedKey: shareKey, vertexAllocation: { size: componentBytes }, indexAllocation: { size: 0 } }],
        componentEvictedBytes: 0,
        componentsWantedAt: 0,
        componentFailures: 0,
        componentRetryAt: 0,
      },
    };
  });

  // Seed initial shared component allocations for boards starting with loaded components.
  for (const b of boards) {
    if (b.scene.componentTier === "loaded") {
      const entry = sharedRefs.get(b.shareKey) || { refs: 0, bytes: b.componentBytes };
      entry.refs += 1;
      sharedRefs.set(b.shareKey, entry);
    }
  }

  const getTotalGpu = () => {
    let total = 0;
    for (const b of boards) {
      if (b.loadState === "loaded" && b.renderer) total += b.analyticBytes;
    }
    for (const { refs, bytes } of sharedRefs.values()) {
      if (refs > 0) total += bytes;
    }
    return total;
  };

  const addComp = (b) => {
    const entry = sharedRefs.get(b.shareKey) || { refs: 0, bytes: b.componentBytes };
    entry.refs += 1;
    sharedRefs.set(b.shareKey, entry);
    b.scene.componentTier = "loaded";
    b.scene.componentEntries = [{ id: 1, sharedKey: b.shareKey, vertexAllocation: { size: b.componentBytes }, indexAllocation: { size: 0 } }];
  };

  const removeComp = (b) => {
    if (b.scene.componentTier !== "loaded") return false;
    const entry = sharedRefs.get(b.shareKey);
    if (entry) {
      entry.refs = Math.max(0, entry.refs - 1);
      if (entry.refs === 0) sharedRefs.delete(b.shareKey);
    }
    b.scene.componentTier = "idle";
    b.scene.componentEntries = [];
    return true;
  };

  const setView = (spec) => {
    for (const [i, view] of spec.entries()) {
      const b = boards[i];
      b.placed = view.placed ?? true;
      b.px = view.px ?? 0;
      if (b.renderer) {
        b.renderer.occurrenceCount = b.placed ? 1 : 0;
        b.renderer.cullCounts = {
          full: view.full ?? (b.px >= THRESHOLDS.fullPx ? 1 : 0),
          board: view.board ?? (b.px >= THRESHOLDS.boardPx && b.px < THRESHOLDS.fullPx ? 1 : 0),
          body: 0,
          box: 0,
          culled: b.px === 0 ? 1 : 0,
        };
      }
    }
  };

  const tick = (now) => {
    stepSystemTiers({
      now,
      boards,
      budget,
      thresholds: THRESHOLDS,
      smallSystem: boards.length <= 6,
      hasLod: true,
      maxConcurrentComponents: 3,
      getTotalGpu,
      getBoardPx: (b) => (b.placed ? b.px : 0),
      isBoardPlaced: (b) => b.placed,
      canReload: () => true,
      canEvictInner: () => true,
      loadComponents: (b) => {
        events.push({ now, type: "loadComp", key: b.key });
        addComp(b);
      },
      evictDetail: () => false,
      evictInner: () => false,
      evictComponents: (b, force) => {
        if (b.scene.componentTier !== "loaded") return false;
        if (!force && now - b.scene.componentsWantedAt <= 12_000) return false;
        events.push({ now, type: "evictComp", key: b.key, force });
        return removeComp(b);
      },
      unloadBoard: (b) => {
        if (b.loadState !== "loaded" || !b.renderer) return false;
        const compBytes = componentEntryBytes(b.scene.componentEntries);
        if (b.scene.componentTier === "loaded" && compBytes > 0) {
          b.scene.componentEvictedBytes = Math.max(b.scene.componentEvictedBytes, compBytes);
        }
        const before = getTotalGpu();
        removeComp(b);
        b.renderer = null;
        b.loadState = "evicted";
        b.evictedAt = now;
        const freed = Math.max(0, before - getTotalGpu());
        b.evictedGpuBytes = Math.max(freed, b.analyticBytes);
        events.push({ now, type: "unloadBoard", key: b.key });
        return true;
      },
      reloadBoard: (b) => {
        events.push({ now, type: "reloadBoard", key: b.key });
        b.loadState = "loaded";
        b.renderer = {
          occurrenceCount: b.placed ? 1 : 0,
          cullCounts: {
            full: b.px >= THRESHOLDS.fullPx ? 1 : 0,
            board: b.px >= THRESHOLDS.boardPx && b.px < THRESHOLDS.fullPx ? 1 : 0,
            body: 0,
            box: 0,
            culled: b.px === 0 ? 1 : 0,
          },
          innerCopperMode: "none",
          gpuMemoryBytes: () => b.analyticBytes,
        };
      },
      onBoardsUnloaded: () => {},
    });
  };

  return { boards, events, getTotalGpu, setView, tick };
}

test("8 boards on screen at full detail over budget stay drawn with all parts across 200 frames", () => {
  // 8 * (200 MB analytic + 50 MB components) = 2.0 GB > 1.5 GB budget.
  const scene = makeStubScene({
    count: 8,
    analyticBytes: 200 * MB,
    componentBytes: 50 * MB,
    budget: 1500 * MB,
  });
  for (let frame = 0; frame < 200; frame += 1) {
    scene.tick(1000 + frame * 300);
  }
  assert.equal(scene.events.length, 0, "must not evict parts or unload any on-screen full-detail board");
  assert.ok(scene.boards.every((b) => b.loadState === "loaded" && b.scene.componentTier === "loaded"));
});

test("zooming out and zooming in across 200 frames stabilizes with zero load/evict loop", () => {
  // 8 * (170 MB analytic + 50 MB components) = 1.76 GB > 1.5 GB budget.
  const scene = makeStubScene({
    count: 8,
    analyticBytes: 170 * MB,
    componentBytes: 50 * MB,
    budget: 1500 * MB,
  });
  let t = 1000;
  // Phase 1: zoom out so all 8 are on screen at board LOD (px = 80, below full keep threshold).
  scene.setView(scene.boards.map(() => ({ px: 80, full: 0, board: 1 })));
  for (let frame = 0; frame < 200; frame += 1) {
    scene.tick(t);
    t += 300;
  }
  // All 8 boards stay loaded (they are still on screen!); some parts evicted to get <= budget.
  assert.ok(scene.boards.every((b) => b.loadState === "loaded"), "on-screen boards must never be unloaded");
  assert.ok(scene.getTotalGpu() <= 1500 * MB, "non-full component eviction brings total within budget");
  // No oscillation: every event happened on tick 0; ticks 1..199 had zero events.
  const afterInitialZoomOut = scene.events.filter((e) => e.now > 1000);
  assert.deepEqual(afterInitialZoomOut, [], "must not oscillate load/evict while zoomed out");

  // Phase 2: zoom in on board 0 (px = 300, full = 1) while boards 1..7 move off-screen (px = 0).
  const phase2Start = t;
  scene.setView(scene.boards.map((_, i) => (i === 0 ? { px: 300, full: 1, board: 0 } : { px: 0, full: 0, board: 0 })));
  for (let frame = 0; frame < 200; frame += 1) {
    scene.tick(t);
    t += 300;
  }
  assert.equal(scene.boards[0].loadState, "loaded");
  assert.equal(scene.boards[0].scene.componentTier, "loaded", "zoomed-in board gets its parts");
  const latePhase2 = scene.events.filter((e) => e.now > phase2Start + 600);
  assert.deepEqual(latePhase2, [], "must not oscillate after zooming in");
});

test("evicted board moving back into view updates projected size, makes room from off-screen boards, and never stays on Loading", () => {
  // 8 * (250 MB analytic + 50 MB components) = 2.4 GB > 1.5 GB budget.
  const scene = makeStubScene({
    count: 8,
    analyticBytes: 250 * MB,
    componentBytes: 50 * MB,
    budget: 1500 * MB,
  });
  let t = 1000;
  // Boards 0..3 on screen at full detail (1.2 GB); boards 4..7 off-screen (1.2 GB).
  scene.setView(scene.boards.map((_, i) => (i < 4 ? { px: 300, full: 1 } : { px: 0, full: 0 })));
  scene.tick(t);
  t += 300;
  // Off-screen boards were unloaded down to budget; on-screen 0..3 stayed loaded with parts.
  const evicted = scene.boards.filter((b) => b.loadState === "evicted");
  assert.ok(evicted.length >= 3, `expected off-screen boards to unload, got ${evicted.length}`);
  assert.ok(scene.boards.slice(0, 4).every((b) => b.loadState === "loaded" && b.scene.componentTier === "loaded"));

  // Now pan camera so evicted board 4 comes on screen (px = 280), while boards 0..3 move off screen.
  const target = evicted[0];
  const targetIdx = scene.boards.indexOf(target);
  scene.setView(scene.boards.map((_, i) => (i === targetIdx ? { px: 280, full: 1 } : { px: 0, full: 0 })));
  const panStart = t;
  for (let frame = 0; frame < 200; frame += 1) {
    scene.tick(t);
    t += 300;
  }
  assert.equal(target.lastProjectedPx, 280, "evicted board projected size updated from placement");
  assert.equal(target.loadState, "loaded", "in-view evicted board must reload immediately and not stay on Loading");
  assert.equal(target.scene.componentTier, "loaded", "reloaded full-detail board loads its parts");
  assert.ok(scene.getTotalGpu() <= 1500 * MB, "off-screen boards unloaded to keep total within budget");
  const latePan = scene.events.filter((e) => e.now > panStart + 600);
  assert.deepEqual(latePan, [], "zero oscillation after pan reload");

  // Now bring ANOTHER evicted board on screen while ALL loaded boards are ALSO on screen (and over budget):
  // it must still reload (never stay on Loading) and stay loaded.
  const otherEvicted = scene.boards.find((b) => b.loadState === "evicted");
  assert.ok(otherEvicted, "expected another evicted board");
  scene.setView(scene.boards.map((b) => (b.loadState === "loaded" || b === otherEvicted ? { px: 260, full: 1 } : { px: 0, full: 0 })));
  const allOnScreenStart = t;
  for (let frame = 0; frame < 50; frame += 1) {
    scene.tick(t);
    t += 300;
  }
  assert.equal(otherEvicted.loadState, "loaded", "evicted board entering view reloads even if all on-screen boards exceed budget");
  const lateAll = scene.events.filter((e) => e.now > allOnScreenStart + 600);
  assert.deepEqual(lateAll, [], "no oscillation when all on-screen boards exceed budget");
});

test("copies sharing large component geometry do not oscillate after eviction", () => {
  // 2 copies sharing 400 MB of component geometry + 1150 MB analytic across 2 boards = 1.55 GB > 1.5 GB.
  // Evicting both drops total to 1.15 GB (< 85% of 1.5 GB = 1.275 GB), yet neither copy may prefetch
  // because re-uploading the shared 400 MB would exceed 85% (and 100%)!
  const scene = makeStubScene({
    count: 2,
    analyticBytes: 575 * MB,
    componentBytes: 400 * MB,
    budget: 1500 * MB,
    sharedGroups: ["shared-parts", "shared-parts"],
  });
  scene.setView([{ px: 80, full: 0, board: 1 }, { px: 80, full: 0, board: 1 }]);
  let t = 1000;
  for (let frame = 0; frame < 200; frame += 1) {
    scene.tick(t);
    t += 300;
  }
  assert.equal(scene.getTotalGpu(), 1150 * MB);
  assert.equal(scene.events.filter((e) => e.type === "loadComp").length, 0, "neither copy may reload shared geometry into a loop");
  assert.equal(scene.events.filter((e) => e.now > 1000).length, 0, "zero events after initial eviction");
});

test("small system (<= 6 boards) within budget loads all components at once", () => {
  const scene = makeStubScene({
    count: 6,
    analyticBytes: 30 * MB,
    componentBytes: 10 * MB,
    budget: 1500 * MB,
  });
  // Start with idle components and zoomed out (px = 40 < boardPx).
  for (const b of scene.boards) {
    b.scene.componentTier = "idle";
    b.scene.componentEntries = [];
  }
  scene.setView(scene.boards.map(() => ({ px: 40, full: 0, board: 0 })));
  // With maxConcurrentComponents = 3, 2 ticks load all 6 boards.
  scene.tick(1000);
  scene.tick(1300);
  assert.ok(scene.boards.every((b) => b.scene.componentTier === "loaded"));
});
