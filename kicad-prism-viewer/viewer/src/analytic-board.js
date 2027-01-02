import {
  analyticWasmKey,
  analyticWasmUrl,
  BARREL_FLOATS,
  BARREL_WORDS,
  composeFieldRasters,
  DEFAULT_TOLERANCE_NM,
  gridFieldRasters,
  isTier0Slice,
  denseOperationValues,
  openAnalyticPack,
  operationCount,
  operationNetIds,
  planBarrels,
  planBoardSlices,
  planWalls,
  valueRange,
} from "./analytic-pack.js";
import { lowerSlicesInWorkers, sliceWeights } from "./analytic-lower-client.js";
import { BOARD_RECORD_KEY, CLIP_RECORD_KEY, boardRecord, decodeLowered, loweredSliceKey, markLoweringCached, markTier0Cached, readLowered, writeLowered } from "./analytic-lower-cache.js";
import { rasterizeBoardClip } from "./analytic-clip.js";
import { maskSteps, prepareStepOpenings, stepKey } from "./analytic-prepare.js";
import { ANALYTIC_OPERATION_FEATURES } from "./analytic-scene.js";
import { AnalyticRenderer } from "./analytic-renderer.js";
import { holeCentres } from "./net-layers.js";

/**
 * Height of the loaded copper geometry above the manifest's centred stackup
 * frame, in world metres, from a resident copper mesh's middle height. A
 * flat mesh has a degenerate z extent, which `quantisationOf` stores as size
 * 1; its plane is then `quantMin`. Zero when no copper is resident.
 */
export function copperZOffset(entries, layers, boardZOffsetMm = 0) {
  const byId = new Map((layers || []).map((layer) => [Number(layer.id), layer]));
  for (const entry of entries || []) {
    const layer = byId.get(Number(entry.layerId));
    if (entry.kind !== "copper" || !layer || !entry.quantMin || !entry.quantSize) continue;
    const flat = entry.quantSize[2] === 1;
    const middle = entry.quantMin[2] + (flat ? 0 : entry.quantSize[2] / 2);
    return middle - Number(layer.z_mm || 0) / 1000;
  }
  // No mesh copper (a bundle built for the analytic board has none): the
  // manifest states the same shift, from the stackup the compiler used.
  return Number(boardZOffsetMm || 0) / 1000;
}

/**
 * The world height of the face a layer's mesh copper shows, before the
 * layer's exploded offset, or null when none of its copper is resident. A
 * flat mesh lies on `quantMin`; an extruded one shows its top face, or its
 * underside on the bottom layer. Analytic copper drawn there replaces the
 * mesh face exactly, so it meets the substrate, mask and barrels as it does.
 */
export function copperPlane(entries, layerId, bottom = false) {
  for (const entry of entries || []) {
    if (entry.kind !== "copper" || Number(entry.layerId) !== Number(layerId)) continue;
    if (!entry.quantMin || !entry.quantSize) continue;
    if (entry.quantSize[2] === 1 || bottom) return entry.quantMin[2];
    return entry.quantMin[2] + entry.quantSize[2];
  }
  return null;
}

/**
 * Open `bytes` (a kicad_monkey materialization pack) and draw the board from
 * it on `renderer`: dielectrics with their walls, copper, barrels and drill
 * walls, solder mask, paste and silkscreen, in place of the mesh layers they
 * replace. `colorFor(layer)` gives each copper layer's linear RGBA.
 */
// The caller attaches the result (`renderer.setAnalytic(state.analytic)`) once it knows the load is
// still current: lowering is asynchronous, and attaching a stale board would destroy the current one.
export async function attachAnalyticPack({
  renderer, layers, colorFor, bytes, wasm, toleranceNm, nets = [], features = [], boardZOffsetMm = 0,
  pack: openPack = null, cache = null, pool = null, globalPool = null, packKey = "", ensureBytes = null, cachedClip = null,
  netIds: knownNetIds = null, copyOf = null,
}) {
  // Milliseconds per phase, reported in the stats: where a large board's load goes.
  const timings = {};
  let mark = performance.now();
  const lap = (name) => {
    const now = performance.now();
    timings[name] = Math.round(now - mark);
    mark = now;
  };
  let packBytes = bytes || null;
  let pendingPackBytes = null;
  const loadPackBytes = () => {
    if (packBytes) return Promise.resolve(packBytes);
    if (!ensureBytes) return Promise.resolve(null);
    if (!pendingPackBytes) {
      pendingPackBytes = Promise.resolve(ensureBytes()).then((loaded) => {
        packBytes = loaded;
        return loaded;
      }).finally(() => { pendingPackBytes = null; });
    }
    return pendingPackBytes;
  };
  // The caller may have opened the pack already (`pack`): in the bundle viewer it is
  // either cached (`lazyStoredPack`) or hosted by the shared pool (`globalHostedPack`).
  const pack = openPack || await openAnalyticPack(await loadPackBytes(), { wasm });
  // Whatever no worker gave is lowered on this thread, from a pack opened here only then.
  let local = pack.lowerSlice ? pack : null;
  const localPack = async () => (local ??= await openAnalyticPack(await loadPackBytes(), { wasm }));
  lap("open");
  const zOffset = copperZOffset(renderer.entries, layers, boardZOffsetMm);
  const { planned, unmatched } = planBoardSlices(pack.header, layers, zOffset);
  planned.forEach((slice, index) => { slice.planIndex = index; });
  const tier0Planned = planned.filter(isTier0Slice);
  const tier1Planned = planned.filter((slice) => !isTier0Slice(slice));
  const byId = new Map(layers.map((layer) => [Number(layer.id), layer]));
  const started = performance.now();
  // The WASM lowering runs in a worker so a large board does not freeze the page;
  // whatever the worker cannot give is lowered here, as before.
  const keys = [...new Set(tier0Planned.map((slice) => slice.key))];
  const tolerance = toleranceNm ?? DEFAULT_TOLERANCE_NM;
  const lowered = copyOf?.lowered?.size ? copyOf.lowered : new Map();
  const geoKeys = copyOf?.geoKeys || new Map();
  const wallOutlines = copyOf?.wallOutlines || new Map();
  const cacheIdentity = cache ? { cacheKey: cache.cacheKey, wasmKey: analyticWasmKey(), toleranceNm: tolerance } : null;
  if (cacheIdentity) {
    const pending = keys.filter((key) => !lowered.has(key));
    for (const [key, value] of await readLowered(cache.store, cacheIdentity, pending)) lowered.set(key, value);
    timings.cached = keys.filter((key) => lowered.has(key)).length;
  }
  const missing = keys.filter((key) => !lowered.has(key));
  const weights = sliceWeights(pack.header);
  const adopted = new Set();
  const store = makeSliceStore(cache, cacheIdentity, adopted);
  const loaderStore = makeSliceStore(cache, cacheIdentity, null);
  const edgeKeys = new Set(tier0Planned.filter((slice) => slice.role === undefined || slice.role === "copper").map((slice) => slice.key));
  const wasmUrl = wasm ?? analyticWasmUrl();
  if (renderer.disposed) {
    if (local && local !== pack) local.free();
    throw new Error("renderer disposed during analytic attach");
  }
  const fromWorkers = !missing.length ? new Map()
    : globalPool ? await globalPool.lower(packKey || cacheIdentity?.cacheKey || "", loadPackBytes, wasmUrl, missing, tolerance, weights, store, edgeKeys)
    : pool ? await pool.lower(missing, tolerance, weights, store, edgeKeys)
    : await lowerSlicesInWorkers(await loadPackBytes(), missing, tolerance, wasmUrl, { weights, edgeKeys });
  if (renderer.disposed) {
    if (local && local !== pack) local.free();
    throw new Error("renderer disposed during analytic attach");
  }
  timings.lowerIn = !missing.length ? "none" : fromWorkers ? "workers" : "main";
  // Workers send each slice's cache bytes: views over them draw, and the same bytes are stored.
  const fresh = new Map();
  for (const key of missing) {
    if (renderer.disposed) {
      if (local && local !== pack) local.free();
      throw new Error("renderer disposed during analytic attach");
    }
    const sent = fromWorkers?.get(key);
    fresh.set(key, sent || (await localPack()).lowerSlice(key, toleranceNm));
    lowered.set(key, sent ? decodeLowered(sent) : fresh.get(key));
  }
  const slices = tier0Planned.map((slice) => ({
    ...slice,
    geoKey: geoKeyFor(geoKeys, slice.key),
    plainGeoKey: slice.role === "dielectric" ? plainGeoKeyFor(geoKeys, slice.key) : undefined,
    color: slice.role === "copper" ? colorFor(byId.get(slice.layerId)) : slice.color || [1, 1, 1, 1],
    lowered: lowered.get(slice.key),
  }));
  // The conformal masks' steps, planned lazily when zoomed in (avoiding >100 MB VRAM at overview).
  const deferWalls = true;
  const steps = maskSteps(slices);
  const stepKeys = steps.map(([mask, copper]) => stepKey(mask, copper));
  const storedSteps = new Map(copyOf?.steps);
  if (cacheIdentity && !deferWalls) for (const [key, value] of await readLowered(cache.store, cacheIdentity, stepKeys.filter((key) => !storedSteps.has(key)))) storedSteps.set(key, value);
  const unplanned = deferWalls ? [] : steps.filter((_, index) => !storedSteps.has(stepKeys[index]));
  const fromPool = unplanned.length && pool
    ? await pool.steps(unplanned.map(([mask, copper]) => [copper.lowered, mask.lowered]), store, unplanned.map(([mask, copper]) => stepKey(mask, copper)))
    : [];
  const freshSteps = new Map();
  unplanned.forEach(([mask, copper], index) => { if (fromPool[index]) freshSteps.set(stepKey(mask, copper), fromPool[index]); });
  steps.forEach(([mask], index) => {
    const sent = freshSteps.get(stepKeys[index]);
    mask.step = storedSteps.get(stepKeys[index]) || (sent && decodeLowered(sent)) || null;
  });
  timings.steps = deferWalls ? "deferred" : `${storedSteps.size} cached, ${freshSteps.size} in workers, ${steps.length - storedSteps.size - freshSteps.size} here`;
  // With a store the workers cache what they lowered and planned; this thread, what it lowered itself.
  const fromWorker = (key) => Boolean(fromWorkers?.get(key)) || freshSteps.has(key);
  const toWrite = new Map([...fresh, ...freshSteps].filter(([key]) => !(store && fromWorker(key))));
  const written = cacheIdentity && toWrite.size ? writeLowered(cache.store, cacheIdentity, toWrite) : Promise.resolve();
  const lowerMs = performance.now() - started;
  lap("lower");
  // Compiled off the frame since boot (main.js); a no-op once they are cached.
  await AnalyticRenderer.prewarm(renderer);
  if (renderer.disposed) {
    if (local && local !== pack) local.free();
    throw new Error("renderer disposed during analytic attach");
  }
  const sharedSteps = copyOf?.steps || new Map();
  const analytic = new AnalyticRenderer(renderer);
  try {
    analytic.deferBindGroups = true;
    analytic.deferWalls = deferWalls;
    analytic.planned = planned;
    analytic.hasInnerSlices = tier1Planned.length > 0;
    analytic.innerLoaded = tier1Planned.length === 0;
    analytic.outerLayerIds = new Set(tier0Planned.filter((slice) => slice.role === undefined || slice.role === "copper").map((slice) => slice.layerId));
    const { onRequestWalls, onRequestStep, loadInner, releaseLowered, stepGeoKeyFor: getStepGeoKey } = createAnalyticLoaders({
      analytic, lowered, sharedSteps, geoKeys, wallOutlines, planned, tier1Planned, byId, layers, zOffset, colorFor,
      cache, cacheIdentity, pool, globalPool, packKey, wasm, wasmUrl, tolerance, toleranceNm, weights, store: loaderStore,
      getPackBytes: ensureBytes ? ensureBytes : () => Promise.resolve(packBytes),
    });
    analytic.onRequestWalls = onRequestWalls;
    analytic.onRequestStep = onRequestStep;
    analytic.stepGeoKeyFor = getStepGeoKey;
    analytic.onRequestInnerSlices = tier1Planned.length ? loadInner : null;
    await analytic.setSlicesSliced(slices, 8);
    if (renderer.disposed) throw new Error("renderer disposed during analytic attach");
    lap("slices");
    // Barrels and drill walls from the pack's holes replace the bundle's mesh barrels.
    // Castellated holes are cut by the board's outline (any dielectric's).
    const outline = slices.find((slice) => slice.role === "dielectric" && slice.lowered?.contourEdges?.length)?.lowered.contourEdges;
    // The board clip, pre-rasterized and pre-dilated in a worker and cached in OPFS.
    let clipMask = cachedClip || copyOf?.clipMask || null;
    let wroteClip = Promise.resolve();
    if (!clipMask && outline?.length) {
      if (cacheIdentity) {
        clipMask = (await readLowered(cache.store, cacheIdentity, [CLIP_RECORD_KEY])).get(CLIP_RECORD_KEY) || null;
      }
      if (!clipMask) {
        if (globalPool) {
          try {
            clipMask = (await globalPool.ask(packKey || cacheIdentity?.cacheKey || "", null, wasmUrl, "clip", { outline })).clip;
          } catch {
            clipMask = null;
          }
        }
        if (!clipMask) clipMask = rasterizeBoardClip(outline);
        if (clipMask && cacheIdentity) {
          wroteClip = writeLowered(cache.store, cacheIdentity, new Map([[CLIP_RECORD_KEY, clipMask]]));
        }
      }
    }
    const barrels = await pack.barrels();
    if (renderer.disposed) throw new Error("renderer disposed during analytic attach");
    // Pass all planned slices (Tier 0 + Tier 1) so blind/buried/through barrels stay exact.
    analytic.setBarrels(planBarrels(pack.header, barrels, planned, outline));
    analytic.holeCentres = holeCentres(barrels.floats, BARREL_FLOATS);
    analytic.setBoardClipMask(clipMask);
    lap("barrels");
    // A hit is a barrel only if the pack has one for that operation; overlays also carry plane values.
    const barrelOperations = new Set();
    for (let index = 0; index < barrels.words.length; index += BARREL_WORDS) barrelOperations.add(barrels.words[index]);
    analytic.edgePlated = Boolean(pack.header.stack?.edge_plating);
    for (const slice of slices) {
      if (slice.role === "dielectric" && slice.lowered?.contourEdges?.length && !wallOutlines.has(slice.key)) {
        wallOutlines.set(slice.key, { contourEdges: slice.lowered.contourEdges.slice() });
      }
    }
    analytic.setWalls(planWalls(planned, wallOutlines, layers, zOffset));
    lap("walls");
    // Net glow and isolation read each operation's viewer net.
    // Per pack, not per slice: a later phase passes the first one's.
    const netIndices = knownNetIds ? null : await pack.netIndices?.();
    if (renderer.disposed) throw new Error("renderer disposed during analytic attach");
    const netIds = knownNetIds || operationNetIds(netIndices ? { header: pack.header, netIndices: () => netIndices } : pack, nets);
    analytic.setOperationNets(netIds);
    analytic.deferBindGroups = false;
    analytic.rebind();
    lap("nets");
    // With the board's record, every Tier 0 slice and clip stored: mark `.tier0` for pack-less reloads.
    let cacheWrites = Promise.resolve();
    if (cacheIdentity && !copyOf) {
      const record = netIndices ? writeLowered(cache.store, cacheIdentity, new Map([[BOARD_RECORD_KEY, boardRecord(pack.header, barrels, netIndices)]])) : Promise.resolve();
      const workerKeys = store ? [...fresh.keys(), ...freshSteps.keys()].filter(fromWorker) : [];
      const tier0Ok = workerKeys.every((key) => adopted.has(key));
      const allComplete = tier1Planned.length === 0 || tier1Planned.every((slice) => lowered.has(slice.key));
      cacheWrites = Promise.all([written, record, wroteClip, ...(store?.writes || [])]).then(async () => {
        if (tier0Ok && netIndices) await markTier0Cached(cache.store, cacheIdentity);
        if (allComplete && tier0Ok) return markLoweringCached(cache.store, cacheIdentity);
        return undefined;
      });
    }
    const featuresBySource = new Map();
    for (const feature of features || []) {
      if (!feature?.sourceUid) continue;
      if (!featuresBySource.has(feature.sourceUid)) featuresBySource.set(feature.sourceUid, []);
      featuresBySource.get(feature.sourceUid).push(feature);
    }
    lap("features");
    if (local && local !== pack) local.free();
    steps.forEach(([mask], index) => {
      if (mask.step) sharedSteps.set(stepKeys[index], mask.step);
    });
    // Release raw pack bytes once initial Tier 0 attach is done; on-demand callers re-fetch via ensureBytes.
    if (ensureBytes) packBytes = null;
    // `cacheWrites` settles once the cache holds this board (the workers' writes included).
    return { cacheWrites, pack, analytic, unmatched, lowerMs, timings, zOffset, operations: operationCount(pack.header), overlay: null, netIds, featuresBySource, barrelOperations, lowered, geoKeys, wallOutlines, loadInner, releaseLowered, clipMask, steps: sharedSteps };
  } catch (error) {
    analytic.destroy();
    if (local && local !== pack) local.free();
    throw error;
  }
}

function makeSliceStore(cache, cacheIdentity, adopted) {
  if (!cacheIdentity || typeof cache?.store?.adopt !== "function" || cache.store.enabled === false) return null;
  const storeObj = cache.store;
  const { cacheKey, wasmKey, toleranceNm } = cacheIdentity;
  return {
    identity: cacheIdentity,
    writes: [],
    adopt(key, size) {
      storeObj.adopt(loweredSliceKey(cacheKey, wasmKey, toleranceNm, key), size);
      adopted?.add(key);
    },
  };
}

function geoKeyFor(geoKeys, key) {
  let token = geoKeys.get(key);
  if (!token) geoKeys.set(key, (token = { sliceKey: key }));
  return token;
}

function plainGeoKeyFor(geoKeys, key) {
  const pKey = `plain:${key}`;
  let token = geoKeys.get(pKey);
  if (!token) geoKeys.set(pKey, (token = { sliceKey: pKey }));
  return token;
}

function stepGeoKeyFor(geoKeys, copperKey, maskKey) {
  const sKey = `step:${copperKey}:${maskKey}`;
  let token = geoKeys.get(sKey);
  if (!token) geoKeys.set(sKey, (token = { kind: "step", key: `${copperKey}:${maskKey}` }));
  return token;
}

/**
 * Isolated closure scope for long-lived analytic callbacks so none of
 * `attachAnalyticPack`'s temporary buffers (`bytes`, `fresh`, `fromWorkers`,
 * `slices`) are retained in V8's shared function context.
 */
function createAnalyticLoaders({
  analytic, lowered, sharedSteps, geoKeys, wallOutlines, planned, tier1Planned, byId, layers, zOffset, colorFor,
  cache, cacheIdentity, pool, globalPool, packKey, wasm, wasmUrl, tolerance, toleranceNm, weights, store,
  getPackBytes,
}) {
  const fetchLoweredSlices = async (sliceKeys, slicePlans) => {
    const out = new Map();
    if (analytic.destroyed || analytic.renderer?.disposed) return out;
    const pending = [];
    for (const key of sliceKeys) {
      if (lowered.has(key)) out.set(key, lowered.get(key));
      else pending.push(key);
    }
    if (cacheIdentity && pending.length) {
      for (const [key, value] of await readLowered(cache.store, cacheIdentity, pending)) out.set(key, value);
    }
    if (analytic.destroyed || analytic.renderer?.disposed) return out;
    const needLower = pending.filter((key) => !out.has(key));
    if (needLower.length) {
      const reqEdgeKeys = new Set(slicePlans.filter((s) => s.role === undefined || s.role === "copper").map((s) => s.key));
      let workerOut = null;
      if (globalPool) {
        try {
          workerOut = await globalPool.lower(packKey || cacheIdentity?.cacheKey || "", getPackBytes, wasmUrl, needLower, tolerance, weights, store, reqEdgeKeys);
        } catch {
          workerOut = null;
        }
      } else if (pool?.members?.length) {
        workerOut = await pool.lower(needLower, tolerance, weights, store, reqEdgeKeys);
      }
      if (analytic.destroyed || analytic.renderer?.disposed) return out;
      let reqBytes = null;
      const missingAfterPool = needLower.some((key) => !workerOut?.get(key));
      if (missingAfterPool) {
        reqBytes = await getPackBytes();
        if (analytic.destroyed || analytic.renderer?.disposed) return out;
        if (!workerOut && !globalPool && !pool?.members?.length && reqBytes) {
          workerOut = await lowerSlicesInWorkers(reqBytes, needLower, tolerance, wasmUrl, { weights, edgeKeys: reqEdgeKeys });
        }
      }
      if (analytic.destroyed || analytic.renderer?.disposed) return out;
      const freshReq = new Map();
      for (const key of needLower) {
        if (analytic.destroyed || analytic.renderer?.disposed) return out;
        const sent = workerOut?.get(key);
        if (sent) {
          freshReq.set(key, sent);
          out.set(key, decodeLowered(sent));
        } else if (reqBytes) {
          const opened = await openAnalyticPack(reqBytes, { wasm });
          try {
            const raw = opened.lowerSlice(key, toleranceNm);
            freshReq.set(key, raw);
            out.set(key, raw);
          } finally {
            opened.free();
          }
        }
      }
      const reqToWrite = new Map([...freshReq].filter(([key]) => !(store && workerOut?.get(key))));
      if (cacheIdentity && reqToWrite.size) await writeLowered(cache.store, cacheIdentity, reqToWrite);
    }
    return out;
  };
  const onRequestWalls = async (slice) => {
    const loaded = await fetchLoweredSlices([slice.key], [slice]);
    return loaded.get(slice.key) || null;
  };
  const onRequestStep = async (mask, copper) => {
    const key = stepKey(mask, copper);
    const known = sharedSteps.get(key);
    if (known) return known;
    if (cacheIdentity) {
      const hit = (await readLowered(cache.store, cacheIdentity, [key])).get(key);
      if (hit) {
        sharedSteps.set(key, hit);
        return hit;
      }
    }
    let copperLowered = copper.lowered;
    let maskLowered = mask.lowered;
    if (!copperLowered || !maskLowered) {
      const need = [];
      if (!copperLowered) need.push(copper.key);
      if (!maskLowered) need.push(mask.key);
      const reloaded = await fetchLoweredSlices(need, [copper, mask]);
      copperLowered ||= reloaded.get(copper.key) || null;
      maskLowered ||= reloaded.get(mask.key) || null;
      if (!copperLowered || !maskLowered) return null;
    }
    let plannedStep = null;
    if (globalPool) {
      try {
        const fields = (loweredSlice, names) => Object.fromEntries(names.map((name) => [name, ArrayBuffer.isView(loweredSlice[name]) ? loweredSlice[name].slice() : loweredSlice[name]]));
        const copperFields = ["shapes", "subtractShapes", "contourEdges", "contourEdgeOperations", "outlineEdges", "outlineShapes"];
        const res = await globalPool.ask(packKey || cacheIdentity?.cacheKey || "", null, wasmUrl, "step", {
          key,
          store: null,
          copper: fields(copperLowered, copperFields),
          mask: fields(maskLowered, ["shapes", "subtractShapes"]),
        });
        if (res?.step) {
          plannedStep = decodeLowered(res.step);
          if (cacheIdentity) void writeLowered(cache.store, cacheIdentity, new Map([[key, res.step]]));
        }
      } catch {
        plannedStep = null;
      }
    } else if (pool?.members?.length) {
      try {
        const [sent] = await pool.steps([[copperLowered, maskLowered]], null, [key]);
        if (sent) {
          plannedStep = decodeLowered(sent);
          if (cacheIdentity) void writeLowered(cache.store, cacheIdentity, new Map([[key, sent]]));
        }
      } catch {
        plannedStep = null;
      }
    }
    if (!plannedStep) {
      plannedStep = prepareStepOpenings(copperLowered, maskLowered);
      if (cacheIdentity) void writeLowered(cache.store, cacheIdentity, new Map([[key, plannedStep]]));
    }
    sharedSteps.set(key, plannedStep);
    return plannedStep;
  };
  let innerPromise = null;
  const loadInner = () => {
    if (innerPromise) return innerPromise;
    innerPromise = (async () => {
      const innerKeys = [...new Set(tier1Planned.map((slice) => slice.key))];
      const loadedInner = await fetchLoweredSlices(innerKeys, tier1Planned);
      for (const slice of tier1Planned) {
        if (slice.role === "dielectric") {
          const edges = loadedInner.get(slice.key)?.contourEdges;
          if (edges?.length && !wallOutlines.has(slice.key)) wallOutlines.set(slice.key, { contourEdges: edges.slice() });
        }
      }
      const built = tier1Planned.filter((slice) => loadedInner.has(slice.key)).map((slice) => ({
        ...slice,
        geoKey: geoKeyFor(geoKeys, slice.key),
        plainGeoKey: slice.role === "dielectric" ? plainGeoKeyFor(geoKeys, slice.key) : undefined,
        color: slice.role === "copper" ? colorFor(byId.get(slice.layerId)) : slice.color || [1, 1, 1, 1],
        lowered: loadedInner.get(slice.key),
      }));
      return { slices: built, walls: planWalls(planned, wallOutlines, layers, zOffset) };
    })().finally(() => { innerPromise = null; });
    return innerPromise;
  };
  const releaseLowered = () => {
    lowered.clear();
    sharedSteps.clear();
    analytic.releaseLoweredData();
  };
  const getStepGeoKey = (copper, mask) => stepGeoKeyFor(geoKeys, copper.key, mask.key);
  return { onRequestWalls, onRequestStep, loadInner, releaseLowered, stepGeoKeyFor: getStepGeoKey };
}

function cachedBinding(state, operationIndex) {
  const cache = (state.bindingCache ||= new Map());
  if (!cache.has(operationIndex)) {
    const pending = Promise.resolve().then(() => state.pack.binding(operationIndex)).catch((error) => {
      cache.delete(operationIndex);
      throw error;
    });
    cache.set(operationIndex, pending);
  }
  return cache.get(operationIndex);
}

/**
 * The viewer feature an operation came from (by its binding's source uid,
 * preferring one on the operation's net), or 0: what a click on it selects.
 */
export async function analyticFeatureId(state, operationIndex) {
  const source = (await cachedBinding(state, operationIndex))?.source_uid;
  const candidates = source ? state.featuresBySource?.get(source) || [] : [];
  const net = state.netIds?.[operationIndex] || 0;
  const feature = candidates.find((item) => Number(item.netId) === net) || candidates[0];
  return feature ? Number(feature.id) : 0;
}

/**
 * What a click on pack operation `operationIndex` selects, as a scene
 * feature id, from the operation's binding (V2a): a footprint's own graphics
 * select its component (its feature in `scene.componentFeatures`); a pad
 * selects its terminal (reference, pad and net); any other copper (a track,
 * a via, a zone) its net. The terminal or net feature is made here, once, as
 * `ANALYTIC_OPERATION_FEATURES` plus the index. 0 when the operation names
 * nothing a selection can hold.
 */
export async function analyticOperationFeature(state, operationIndex, scene) {
  const id = ANALYTIC_OPERATION_FEATURES + operationIndex;
  if (scene.features.has(id)) return id;
  const binding = await cachedBinding(state, operationIndex);
  if (!binding) return 0;
  const reference = String(binding.refdes || "");
  const pad = String(binding.pad_number || "");
  if (reference && !pad) return Number(scene.componentFeatures.get(reference)?.featureId || 0);
  const netId = Number(state.netIds?.[operationIndex] || 0);
  if (!pad && !netId) return 0;
  scene.features.set(id, {
    id,
    kind: String(binding.source_kind || "copper"),
    ...(reference ? { designator: reference } : {}),
    ...(pad ? { padNumber: pad } : {}),
    netId,
    sourceUid: String(binding.source_uid || ""),
    bounds: null,
  });
  return id;
}

/**
 * Apply a synthetic or engine result to an attached pack:
 *   { kind: "operation_values", quantity, units, values, range? }
 *     `values` per operation index (array) or { index: value };
 *   { kind: "field_tiles", quantity, units, tiles, range? }
 *     tiles on the materialization's tile grid (see composeFieldRasters);
 *   { kind: "field_grid", quantity, units, grid, range? }
 *     a prism.sim.field grid document with float32 `values` per slice
 *     (see gridFieldRasters), and optional per-operation `values` that
 *     colour what a slice raster cannot (the via barrels);
 *   null clears it.
 */
export function applyAnalyticOverlay(state, overlay) {
  if (!overlay) {
    state.analytic.clearOverlay();
    state.overlay = null;
    return null;
  }
  if (overlay.kind === "operation_values") {
    const values = denseOperationValues(overlay.values, state.operations);
    const range = overlay.range || valueRange(values);
    state.analytic.setOperationValues(values, range);
    state.overlay = { ...overlay, values, range };
  } else if (overlay.kind === "field_tiles") {
    const rasters = composeFieldRasters(overlay.tiles);
    const range = overlay.range || valueRange([...rasters.values()].flatMap((raster) => [...valueRange(raster.values)]));
    state.analytic.setFieldRasters(rasters, range);
    state.overlay = { ...overlay, range, slices: [...rasters.keys()] };
  } else if (overlay.kind === "field_grid") {
    const rasters = gridFieldRasters(overlay.grid);
    const range = overlay.range || valueRange([...rasters.values()].flatMap((raster) => [...valueRange(raster.values)]));
    const values = overlay.values ? denseOperationValues(overlay.values, state.operations) : null;
    state.analytic.setFieldRasters(rasters, range, values);
    state.overlay = { kind: overlay.kind, quantity: overlay.quantity, units: overlay.units, range, slices: [...rasters.keys()], barrels: values, net: overlay.grid?.net ?? null };
  } else {
    throw new TypeError(`unknown analytic overlay kind ${overlay.kind}`);
  }
  return { kind: overlay.kind, range: state.overlay.range };
}

/**
 * A field raster's value at a board point in millimetres, as the fragment
 * shader samples it: bilinear inside the raster, nearest where a neighbour
 * holds no value (NaN there when `strict`). NaN off the raster.
 */
export function sampleFieldRaster(field, boardMm, strict = false) {
  const [pitchX, pitchY] = Array.isArray(field.pitchMm) ? field.pitchMm : [field.pitchMm, field.pitchMm];
  const u = (boardMm[0] - field.originMm[0]) / pitchX - 0.5;
  const v = (boardMm[1] - field.originMm[1]) / pitchY - 0.5;
  const at = (i, j) => (i < 0 || j < 0 || i >= field.width || j >= field.height ? NaN : field.values[j * field.width + i]);
  const [i, j] = [Math.floor(u), Math.floor(v)];
  const [fx, fy] = [u - i, v - j];
  const s00 = at(i, j), s10 = at(i + 1, j), s01 = at(i, j + 1), s11 = at(i + 1, j + 1);
  if ([s00, s10, s01, s11].every(Number.isFinite)) {
    return (s00 * (1 - fx) + s10 * fx) * (1 - fy) + (s01 * (1 - fx) + s11 * fx) * fy;
  }
  return strict ? NaN : at(Math.floor(u + 0.5), Math.floor(v + 0.5));
}

/** The value of the texel nearest a board point (mm) within `reach` texels, or NaN. */
export function nearestFieldValue(field, boardMm, reach) {
  const [pitchX, pitchY] = Array.isArray(field.pitchMm) ? field.pitchMm : [field.pitchMm, field.pitchMm];
  const u = (boardMm[0] - field.originMm[0]) / pitchX - 0.5;
  const v = (boardMm[1] - field.originMm[1]) / pitchY - 0.5;
  let best = NaN;
  let bestDistance = Infinity;
  for (let j = Math.floor(v) - reach + 1; j <= Math.floor(v) + reach; j += 1) {
    for (let i = Math.floor(u) - reach + 1; i <= Math.floor(u) + reach; i += 1) {
      if (i < 0 || j < 0 || i >= field.width || j >= field.height) continue;
      const value = field.values[j * field.width + i];
      const distance = (i - u) ** 2 + (j - v) ** 2;
      if (Number.isFinite(value) && distance < bestDistance) [best, bestDistance] = [value, distance];
    }
  }
  return best;
}

/**
 * The copper slices a field relief can raise: those with a raster, one per
 * layer (its top face), with how many raster cells hold a value.
 */
export function reliefSlices(state) {
  const byLayer = new Map();
  for (const slice of state.analytic.slices) {
    if (!slice.field || !(slice.role === undefined || slice.role === "copper")) continue;
    const held = byLayer.get(slice.layerId);
    if (!held || slice.z > held.z) byLayer.set(slice.layerId, slice);
  }
  return [...byLayer.values()].map((slice) => ({
    slice,
    key: slice.key,
    layerId: slice.layerId,
    cells: slice.field.values.reduce((count, value) => count + (Number.isFinite(value) ? 1 : 0), 0),
  }));
}

/** A viewer net id by name or alias, as `operationNetIds` matches them; 0 when unknown. */
export function netIdByName(nets, name) {
  if (!name) return 0;
  const net = (nets || []).find((item) => item?.name === name) || (nets || []).find((item) => (item?.aliases || []).includes(name));
  return net ? Number(net.id) || 0 : 0;
}

/** Bytes per arrow (see ANALYTIC_ARROW_SHADER). */
const ARROW_BYTES = 48;
/** Arrows across the board's longer side. */
export const ARROWS_ACROSS = 70;
/** Arrows lie this far off their copper face (m), toward the eye side. */
const ARROW_LIFT_M = 2e-6;

/** Arrows are sized and coloured against this quantile of the field's size. */
export const ARROW_REFERENCE_QUANTILE = 0.95;

/**
 * Arrows for a vector field on the copper faces: `rastersX` and `rastersY`
 * map slice keys to rasters (as `gridFieldRasters` gives) of the field's
 * board-frame components. On a lattice `spacingMm` apart (the board's longer
 * side over ARROWS_ACROSS by default), each copper face gets an arrow where
 * the field has a value, pointing along it. Its size is read against
 * `reference`, the ARROW_REFERENCE_QUANTILE of the sampled sizes, so a few
 * hot spots at pad edges do not shrink every other arrow: the length grows
 * with the square root of size / reference from ARROW_MIN_LENGTH to full at
 * the reference (`minLength` its share at zero, `width` the half width's
 * share of the spacing, `density` arrows across the board's longer side),
 * and the colour (the instance's `dir.w`, clamped to 1) is
 * size / reference. Sizes below `floor` of the reference (copper carrying no
 * current) get none. World frame: metres, board Y flipped.
 */
export function planArrows(slices, rastersX, rastersY, { spacingMm = null, floor = 1e-3, density = ARROWS_ACROSS, width = 0.07, minLength = 0.3 } = {}) {
  const faces = slices.filter((slice) => slice.role === "copper" && rastersX.has(slice.key) && rastersY.has(slice.key)
    && slice.face === (slice.bottom ? "bottom" : "top"));
  if (!faces.length) return { data: new ArrayBuffer(0), count: 0, spacingMm: 0, max: 0, reference: 0 };
  const bounds = faces.reduce((b, f) => [Math.min(b[0], f.bounds[0]), Math.min(b[1], f.bounds[1]), Math.max(b[2], f.bounds[2]), Math.max(b[3], f.bounds[3])],
    [Infinity, Infinity, -Infinity, -Infinity]);
  const spacing = spacingMm || Math.max(bounds[2] - bounds[0], bounds[3] - bounds[1]) / density;
  const samples = [];
  for (const face of faces) {
    const [fx, fy] = [rastersX.get(face.key), rastersY.get(face.key)];
    const [x0, y0, x1, y1] = face.bounds;
    // On the board's lattice, so arrows of different layers line up.
    for (let x = bounds[0] + Math.ceil((x0 - bounds[0]) / spacing) * spacing + spacing / 2; x <= x1; x += spacing) {
      for (let y = bounds[1] + Math.ceil((y0 - bounds[1]) / spacing) * spacing + spacing / 2; y <= y1; y += spacing) {
        // Only where copper surrounds the point: never off an edge.
        const jx = sampleFieldRaster(fx, [x, y], true);
        const jy = sampleFieldRaster(fy, [x, y], true);
        const size = Math.hypot(jx, jy);
        if (size > 0) samples.push({ face, x, y, jx, jy, size });
      }
    }
  }
  const sizes = samples.map((s) => s.size).sort((a, b) => a - b);
  const max = sizes.length ? sizes[sizes.length - 1] : 0;
  const reference = sizes.length ? sizes[Math.min(sizes.length - 1, Math.floor(ARROW_REFERENCE_QUANTILE * sizes.length))] : 0;
  const kept = samples.filter((s) => s.size >= floor * reference);
  const data = new ArrayBuffer(kept.length * ARROW_BYTES);
  const floats = new Float32Array(data);
  const words = new Uint32Array(data);
  kept.forEach((s, i) => {
    const at = i * (ARROW_BYTES / 4);
    const [a, b] = s.face.offsetLayers || [s.face.layerId, s.face.layerId];
    const lift = s.face.bottom ? -ARROW_LIFT_M : ARROW_LIFT_M;
    const share = Math.min(1, s.size / reference);
    const length = 0.9 * spacing * (minLength + (1 - minLength) * Math.sqrt(share)) / 1000;
    // Board Y runs down; the world's runs up.
    floats.set([s.x / 1000, -s.y / 1000, s.face.z + lift, width * spacing / 1000, s.jx / s.size, -s.jy / s.size, length, share], at);
    words.set([a, b, 0, 0], at + 8);
  });
  return { data, count: kept.length, spacingMm: spacing, max, reference };
}

/**
 * Show a vector result as arrows on the copper: `{ quantity, units, x, y }`
 * with `x` and `y` `prism.sim.field` grid documents of its components (see
 * `gridFieldRasters`); null clears them.
 */
export function applyAnalyticVectors(state, vectors) {
  if (!vectors) {
    state.analytic.setArrows(null);
    state.vectors = null;
    state.vectorInput = null;
    return null;
  }
  const style = state.analytic.style;
  // On every planned slice: inner copper may still be loading.
  const arrows = planArrows(state.analytic.planned || state.analytic.slices, gridFieldRasters(vectors.x), gridFieldRasters(vectors.y),
    { density: style.arrowDensity, width: style.arrowWidth, minLength: style.arrowMinLength });
  state.analytic.setArrows(arrows);
  state.vectorInput = vectors;
  state.vectors = { quantity: vectors.quantity, units: vectors.units, max: arrows.max, reference: arrows.reference, spacingMm: arrows.spacingMm };
  return { count: arrows.count, max: arrows.max, reference: arrows.reference, spacingMm: arrows.spacingMm };
}

/**
 * Change how result overlays look (see DEFAULT_ANALYTIC_STYLE): colour ramps
 * apply at once; arrows are re-laid when their density, width or shortest
 * length changes. Returns the style in force.
 */
export function applyAnalyticStyle(state, style) {
  const before = state.analytic.style;
  const after = state.analytic.setStyle(style);
  const relaid = ["arrowDensity", "arrowWidth", "arrowMinLength"].some((key) => before[key] !== after[key]);
  if (relaid && state.vectorInput) applyAnalyticVectors(state, state.vectorInput);
  return after;
}

/** The stack slice an operation was materialized on (its chunk's), or null. */
export function operationSliceKey(header, operationIndex) {
  for (const chunk of header?.chunks || []) {
    const first = Number(chunk.first_operation_index);
    if (operationIndex >= first && operationIndex < first + Number(chunk.operation_count || 0)) return chunk.slice_key;
  }
  return null;
}

/**
 * Where a world ray meets a copper slice that carries a field raster with a
 * value there: `{ value, sliceKey, boardMm, world }`, or null. World units
 * are metres with board Y flipped, as the analytic shaders place copper.
 * Given `sliceKey` (the slice the GPU pick hit), only that slice is read, at
 * its face nearest the eye; otherwise the first slice along the ray. Given
 * `layers` (a set of layer ids), slices on other layers are skipped. With
 * `reach` (texels), a slice with no value at the point takes its nearest
 * value within that many texels: copper smaller than a texel (a BGA pad)
 * still stops the ray.
 */
export function fieldAlongRay(state, ray, layerOffsets, sliceKey = null, layers = null, reach = 0) {
  let best = null;
  for (const slice of state.analytic.slices) {
    if (!slice.field || Math.abs(ray.direction[2]) < 1e-12) continue;
    if (sliceKey && slice.key !== sliceKey) continue;
    if (layers && !layers.has(Number(slice.layerId))) continue;
    const [a, b] = slice.offsetLayers || [slice.layerId, slice.layerId];
    const z = slice.z + 0.5 * ((layerOffsets?.[a] || 0) + (layerOffsets?.[b] || 0));
    const t = (z - ray.origin[2]) / ray.direction[2];
    if ((!sliceKey && !(t > 0)) || (best && t >= best.t)) continue;
    const world = [ray.origin[0] + t * ray.direction[0], ray.origin[1] + t * ray.direction[1], z];
    const boardMm = [world[0] * 1000, -world[1] * 1000];
    let value = sampleFieldRaster(slice.field, boardMm);
    if (!Number.isFinite(value) && reach > 0) value = nearestFieldValue(slice.field, boardMm, reach);
    if (Number.isFinite(value)) best = { t, value, sliceKey: slice.key, boardMm, world };
  }
  return best && { value: best.value, sliceKey: best.sliceKey, boardMm: best.boardMm, world: best.world };
}

/**
 * What lies under an analytic pick: the operation, its binding, and its
 * value: the operation's own for per-operation overlays, or the field at
 * `field` (from `fieldAlongRay`) for raster overlays.
 */
export async function describeAnalyticHit(state, operationIndex, field = null) {
  const overlay = state.overlay;
  // A via barrel has its own value; the copper reads the raster.
  const own = overlay?.kind === "operation_values" ? overlay.values[operationIndex] : overlay?.barrels?.[operationIndex];
  const barrel = !(overlay?.kind === "operation_values") && Number.isFinite(own)
    && (!state.barrelOperations || state.barrelOperations.has(operationIndex));
  const value = overlay?.kind === "operation_values" || barrel ? own : field?.value;
  if (barrel) field = { ...field, sliceKey: "via barrel" };
  return {
    operationIndex,
    featureId: (await analyticFeatureId(state, operationIndex)) || null,
    binding: await state.pack.binding(operationIndex),
    ...(Number.isFinite(value) ? { value, quantity: overlay.quantity, units: overlay.units } : {}),
    ...(field ? { sliceKey: field.sliceKey, boardMm: field.boardMm, world: field.world } : {}),
  };
}

/** The barrel operations that are vias, not pads' plated holes, by their bindings; an unreadable one is left out. */
export async function viaOperations({ pack, barrelOperations }) {
  const operations = [...barrelOperations];
  const bindings = await Promise.all(operations.map((op) => Promise.resolve().then(() => pack.binding(op)).catch(() => null)));
  return new Set(operations.filter((_, index) => bindings[index]?.source_kind === "via"));
}
