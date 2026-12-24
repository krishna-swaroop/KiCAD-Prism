import { parseGltfModelsBytes, parseModelGlbBytes } from "./gltf-loader.js";
import { componentDraws, featureBounds } from "./component-models.js";
import { packPrimitiveForGpu } from "./vertex-pack.js";

export const GLTF_DECODE_WORKER_NAME = "prism-semantic-viewer-gltf.js";
const MAX_GLTF_WORKERS = 3;
const DECODE_TIMEOUT_MS = 60_000;

function workerUrl() {
  if (typeof Worker === "undefined") return null;
  try {
    const element = new URL(import.meta.url);
    const key = element.searchParams.get("v");
    return new URL(`${GLTF_DECODE_WORKER_NAME}${key ? `?v=${key}` : ""}`, element);
  } catch {
    return null;
  }
}

function desiredWorkerCount() {
  const cores = globalThis.navigator?.hardwareConcurrency || 4;
  return Math.max(1, Math.min(MAX_GLTF_WORKERS, Math.max(1, cores - 1)));
}

const pool = [];
let workerFailed = false;
let nextRequestId = 1;

function rejectMemberPending(member, reason) {
  for (const entry of member.pending.values()) {
    clearTimeout(entry.timer);
    entry.reject(reason);
  }
  member.pending.clear();
}

/**
 * Terminate all pooled GLTF decode workers and release their memory. Safe to
 * call when the 3D viewer unmounts; future decodes respawn workers on demand.
 */
export function terminateGltfDecodeWorker() {
  while (pool.length) {
    const member = pool.pop();
    try {
      member.worker.terminate();
    } catch {
      // ignore
    }
    if (member.pending.size) rejectMemberPending(member, new Error("GLTF decode worker terminated"));
  }
}

/** Stop `member`, take it out of the pool and fail what it still held. */
function dropMember(member, reason) {
  member.alive = false;
  try {
    member.worker.terminate();
  } catch {
    // ignore
  }
  const idx = pool.indexOf(member);
  if (idx >= 0) pool.splice(idx, 1);
  rejectMemberPending(member, reason);
}

function spawnMember(url) {
  const worker = new Worker(url, { type: "module", name: `prism-gltf-decode-${pool.length}` });
  const member = { worker, pending: new Map(), alive: true };
  worker.onmessage = ({ data }) => {
    const entry = member.pending.get(data.id);
    if (!entry) return;
    member.pending.delete(data.id);
    clearTimeout(entry.timer);
    if (data.error) entry.reject(new Error(data.error));
    else entry.resolve(data);
  };
  const failWorker = (reason) => {
    dropMember(member, reason);
    if (!pool.length) workerFailed = true;
  };
  worker.onerror = () => failWorker(new Error("GLTF decode worker failed"));
  worker.onmessageerror = () => failWorker(new Error("GLTF decode worker message error"));
  pool.push(member);
  return member;
}

function pickWorker() {
  if (workerFailed) return null;
  const url = workerUrl();
  if (!url) return null;
  const target = desiredWorkerCount();
  while (pool.length < target) {
    try {
      spawnMember(url);
    } catch {
      if (!pool.length) {
        workerFailed = true;
        return null;
      }
      break;
    }
  }
  const live = pool.filter((m) => m.alive);
  if (!live.length) return null;
  return live.reduce((best, m) => (m.pending.size < best.pending.size ? m : best), live[0]);
}

function dispatch(member, payload, transfer) {
  const id = nextRequestId++;
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      if (!member.pending.has(id)) return;
      // Still busy or hung: out of the pool, or it would be given the next decode too.
      dropMember(member, new Error("GLTF decode worker timed out"));
    }, DECODE_TIMEOUT_MS);
    member.pending.set(id, { resolve, reject, timer });
    member.worker.postMessage({ ...payload, id }, transfer);
  });
}

async function decodeComponentsOnMainThread(bytes, options) {
  const loaded = await parseGltfModelsBytes(bytes, options);
  const draws = componentDraws(loaded.models);
  const pack = (primitive) => ({
    material: primitive.material,
    bounds: primitive.bounds,
    packed: packPrimitiveForGpu(primitive),
  });
  return {
    byteLength: loaded.byteLength,
    draws: {
      instanced: draws.instanced.map((item) => ({ primitive: pack(item.primitive), placements: item.placements })),
      baked: draws.baked.map(pack),
    },
    featureBounds: featureBounds(loaded.models),
    componentNodeCounts: [...loaded.componentNodeCounts.entries()],
  };
}

async function decodeModelOnMainThread(bytes, options) {
  const loaded = await parseModelGlbBytes(bytes, options);
  return {
    byteLength: loaded.byteLength,
    bounds: loaded.bounds,
    primitives: loaded.primitives.map((primitive) => ({
      material: primitive.material,
      bounds: primitive.bounds,
      position: primitive.position,
      indices: primitive.indices,
      packed: packPrimitiveForGpu(primitive),
    })),
  };
}

/**
 * Decode `components.glb` bytes into instanced + baked GPU-ready draws on a
 * pooled Web Worker, falling back to the main thread when Workers are unavailable.
 */
export async function decodeComponentGlbBytes(bytesInput, options = {}) {
  const bytes = bytesInput instanceof Uint8Array ? bytesInput : new Uint8Array(bytesInput);
  const member = pickWorker();
  if (!member) return decodeComponentsOnMainThread(bytes, options);
  const transferBuf = bytes.slice().buffer;
  const componentFeatureEntries = [];
  for (const [designator, component] of options.componentFeatures || []) {
    componentFeatureEntries.push([designator, { featureId: component.featureId }]);
  }
  try {
    return await dispatch(
      member,
      { mode: "components", bytes: transferBuf, componentFeatureEntries, zOffset: options.zOffset, defaultFeatureId: options.defaultFeatureId },
      [transferBuf],
    );
  } catch (error) {
    if (error?.message === "GLTF decode worker timed out") throw error;
    return decodeComponentsOnMainThread(bytes, options);
  }
}

/**
 * Decode and material-merge a bought-out device/body GLB on a pooled Web Worker,
 * returning quantized GPU buffers plus `position` + `indices` for surface picks.
 */
export async function decodeModelGlbBytes(bytesInput, options = {}) {
  const bytes = bytesInput instanceof Uint8Array ? bytesInput : new Uint8Array(bytesInput);
  const member = pickWorker();
  if (!member) return decodeModelOnMainThread(bytes, options);
  const transferBuf = bytes.slice().buffer;
  try {
    return await dispatch(
      member,
      { mode: "model", bytes: transferBuf, defaultFeatureId: options.defaultFeatureId },
      [transferBuf],
    );
  } catch (error) {
    if (error?.message === "GLTF decode worker timed out") throw error;
    return decodeModelOnMainThread(bytes, options);
  }
}
