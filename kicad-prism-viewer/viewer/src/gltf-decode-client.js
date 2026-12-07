import { parseGltfModelsBytes } from "./gltf-loader.js";
import { componentDraws } from "./component-models.js";
import { extractComponentBoxes } from "./component-proxy.js";

export const GLTF_DECODE_WORKER_NAME = "prism-semantic-viewer-gltf.js";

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

const DECODE_TIMEOUT_MS = 60_000;

let sharedWorker = null;
let workerFailed = false;
let nextRequestId = 1;
const pending = new Map();

function rejectAllPending(reason) {
  for (const entry of pending.values()) {
    clearTimeout(entry.timer);
    entry.reject(reason);
  }
  pending.clear();
}

/**
 * Terminate the shared GLTF decode worker and release its memory. Safe to call
 * when the 3D viewer unmounts; a future decode spawns a fresh worker on demand.
 */
export function terminateGltfDecodeWorker() {
  if (sharedWorker) {
    try {
      sharedWorker.terminate();
    } catch {
      // ignore
    }
    sharedWorker = null;
  }
  if (pending.size) {
    rejectAllPending(new Error("GLTF decode worker terminated"));
  }
}

function ensureWorker() {
  if (workerFailed) return null;
  if (sharedWorker) return sharedWorker;
  const url = workerUrl();
  if (!url) return null;
  try {
    const worker = new Worker(url, { type: "module", name: "prism-gltf-decode" });
    worker.onmessage = ({ data }) => {
      const entry = pending.get(data.id);
      if (!entry) return;
      pending.delete(data.id);
      clearTimeout(entry.timer);
      if (data.error) entry.reject(new Error(data.error));
      else entry.resolve(data);
    };
    const failWorker = (reason) => {
      workerFailed = true;
      try {
        worker.terminate();
      } catch {
        // ignore
      }
      if (sharedWorker === worker) sharedWorker = null;
      rejectAllPending(reason);
    };
    worker.onerror = () => failWorker(new Error("GLTF decode worker failed"));
    worker.onmessageerror = () => failWorker(new Error("GLTF decode worker message error"));
    sharedWorker = worker;
    return worker;
  } catch {
    workerFailed = true;
    return null;
  }
}

async function decodeOnMainThread(bytes, options) {
  const loaded = await parseGltfModelsBytes(bytes, options);
  const draws = componentDraws(loaded.models);
  const componentBoxes = extractComponentBoxes(loaded.models);
  const featureBounds = [];
  for (const model of loaded.models) {
    for (const placement of model.placements) {
      if (placement.designator && placement.bounds) {
        featureBounds.push([placement.designator, placement.bounds]);
      }
    }
  }
  return {
    byteLength: loaded.byteLength,
    draws,
    componentBoxes,
    featureBounds,
    componentNodeCounts: [...loaded.componentNodeCounts.entries()],
  };
}

/**
 * Decode `components.glb` bytes into instanced + baked draws, off the main
 * thread when a module Worker is available, with in-thread fallback when
 * Workers are unavailable. Transfers the input ArrayBuffer zero-copy so the
 * main thread does not hold a duplicate copy alongside the worker (4-8 GB RAM).
 */
export async function decodeComponentGlbBytes(bytesInput, options = {}) {
  const bytes = bytesInput instanceof Uint8Array ? bytesInput : new Uint8Array(bytesInput);
  const worker = ensureWorker();
  if (!worker) {
    return decodeOnMainThread(bytes, options);
  }
  // Transfer a fresh slice so the caller's buffer stays intact for OPFS writes
  // and automatic main-thread fallback if the worker script fails to boot.
  const transferBuf = bytes.slice().buffer;
  const componentFeatureEntries = [];
  for (const [designator, component] of options.componentFeatures || []) {
    componentFeatureEntries.push([designator, { featureId: component.featureId }]);
  }
  const id = nextRequestId++;
  try {
    return await new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        if (!pending.has(id)) return;
        pending.delete(id);
        terminateGltfDecodeWorker();
        reject(new Error("GLTF decode worker timed out"));
      }, options.timeoutMs ?? DECODE_TIMEOUT_MS);
      pending.set(id, { resolve, reject, timer });
      try {
        worker.postMessage(
          {
            id,
            bytes: transferBuf,
            componentFeatureEntries,
            zOffset: options.zOffset || 0,
            defaultFeatureId: options.defaultFeatureId || 0,
          },
          [transferBuf],
        );
      } catch (error) {
        pending.delete(id);
        clearTimeout(timer);
        reject(error);
      }
    });
  } catch (error) {
    if (workerFailed) return decodeOnMainThread(bytes, options);
    throw error;
  }
}
