import { parseGltfModelsBytes } from "./gltf-loader.js";
import { componentDraws } from "./component-models.js";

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

let sharedWorker = null;
let workerFailed = false;
let nextRequestId = 1;
const pending = new Map();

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
      if (data.error) entry.reject(new Error(data.error));
      else entry.resolve(data);
    };
    worker.onerror = () => {
      workerFailed = true;
      sharedWorker = null;
      for (const entry of pending.values()) entry.reject(new Error("GLTF decode worker failed"));
      pending.clear();
    };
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
    featureBounds,
    componentNodeCounts: [...loaded.componentNodeCounts.entries()],
  };
}

/**
 * Decode `components.glb` bytes into instanced + baked draws, off the main
 * thread when a module Worker is available, with seamless in-thread fallback.
 */
export async function decodeComponentGlbBytes(bytesInput, options = {}) {
  const bytes = bytesInput instanceof Uint8Array ? bytesInput : new Uint8Array(bytesInput);
  const worker = ensureWorker();
  if (!worker) {
    return decodeOnMainThread(bytes, options);
  }
  // Keep a copy only if we need fallback; transfer a dedicated ArrayBuffer zero-copy.
  const copy = bytes.byteOffset === 0 && bytes.byteLength === bytes.buffer.byteLength
    ? bytes.buffer.slice(0)
    : bytes.slice().buffer;
  const componentFeatureEntries = [];
  for (const [designator, component] of options.componentFeatures || []) {
    componentFeatureEntries.push([designator, { featureId: component.featureId }]);
  }
  const id = nextRequestId++;
  try {
    return await new Promise((resolve, reject) => {
      pending.set(id, { resolve, reject });
      worker.postMessage(
        {
          id,
          bytes: copy,
          componentFeatureEntries,
          zOffset: options.zOffset || 0,
          defaultFeatureId: options.defaultFeatureId || 0,
        },
        [copy],
      );
    });
  } catch {
    return decodeOnMainThread(bytes, options);
  }
}
