// Lowers an analytic pack's slices off the main thread: the WASM work that
// otherwise blocks the page for seconds on a large board. Each worker of the
// pool (analytic-lower-client.js) opens its own copy of the pack once, then
// lowers the slices it is asked for, as often as asked, packs what the
// renderer uploads (analytic-prepare.js), and transfers each slice's cache bytes
// back. One worker stays as the board's pack host: the main thread never
// opens the pack (V2a), and asks the host for what it reads from it.
//
// Messages in: { type: "open", bytes, wasmUrl, wasmModule } once (answered
// with id 0 and the pack's header; `wasmModule`, compiled once by the page,
// spares the worker compiling from `wasmUrl`), then any of
//   { type: "lower", id, keys, toleranceNm, store } -> { id, lowered }, each
//     slice's bytes as `encodeLowered` writes them: the host decodes them as views
//   { type: "step", id, key, copper, mask, store } -> { id, step } (see
//     planOpenings), encoded the same way
// Given `store` (the cache identity of `analytic-lower-cache.js`), a worker then
// writes copies of those bytes into the page's asset cache itself, after
// answering, and lists the keys it wrote in a second answer { id: -id, stored },
// so the page only adopts them (`AssetCache.adopt`).
//   { type: "barrels", id } -> { id, barrels: { floats, words, skipped } }
//   { type: "netIndices", id, count } -> { id, indices }
//   { type: "binding", id, index } -> { id, binding }
// and { type: "close" }, which frees the pack. A failure answers { id, error }.
import init, { AnalyticPack } from "../vendor/prism-kicad-wasm/prism_kicad_analytic.js";

import { lowerPackSlice } from "./analytic-pack.js";
import { rasterizeBoardClip } from "./analytic-clip.js";
import { ASSET_CACHE_DIRECTORY, fileNameFor } from "./asset-cache.js";
import { encodeLowered, loweredSliceKey } from "./analytic-lower-cache.js";
import { bucketLoweredSlice, dilateClip, prepareStepOpenings } from "./analytic-prepare.js";

const MAX_OPEN_PACKS = 6;
const MAX_OPEN_PACK_BYTES = 64 * 1024 * 1024;

let ready = null;
const packs = new Map(); // packKey -> { pack, header, byteLength }
let totalPackBytes = 0;
let opened = Promise.resolve();

function getPackEntry(packKey = "default") {
  const key = packKey || "default";
  const entry = packs.get(key);
  if (!entry) return null;
  packs.delete(key);
  packs.set(key, entry);
  return entry;
}

function clearPacks() {
  for (const entry of packs.values()) entry.pack.free();
  packs.clear();
  totalPackBytes = 0;
}

function evictPacks() {
  for (const [key, entry] of packs) {
    if (packs.size <= MAX_OPEN_PACKS && (totalPackBytes <= MAX_OPEN_PACK_BYTES || packs.size <= 1)) break;
    entry.pack.free();
    totalPackBytes -= entry.byteLength;
    packs.delete(key);
  }
}

async function open(bytes, wasmUrl, wasmModule, packKey = "default") {
  const key = packKey || "default";
  const existing = getPackEntry(key);
  if (existing) return existing.header;
  ready ??= init({ module_or_path: wasmModule || wasmUrl });
  await ready;
  const view = new Uint8Array(bytes);
  const pack = new AnalyticPack(view);
  const header = JSON.parse(pack.headerJson());
  packs.set(key, { pack, header, byteLength: view.byteLength });
  totalPackBytes += view.byteLength;
  evictPacks();
  return header;
}

let cacheDirectory = null;

/** Write `bytes` as cache entry `key` of `store`; whether the whole file was written. */
async function storeInCache(store, key, bytes) {
  if (!store || typeof navigator === "undefined" || !navigator.storage?.getDirectory) return false;
  try {
    cacheDirectory ??= navigator.storage.getDirectory().then((root) => root.getDirectoryHandle(ASSET_CACHE_DIRECTORY, { create: true }));
    const name = fileNameFor(loweredSliceKey(store.cacheKey, store.wasmKey, store.toleranceNm, key));
    const handle = await (await cacheDirectory).getFileHandle(name, { create: true });
    const access = await handle.createSyncAccessHandle();
    try {
      access.truncate(0);
      const written = access.write(bytes, { at: 0 });
      access.flush();
      return written === bytes.byteLength;
    } finally {
      access.close();
    }
  } catch {
    return false;
  }
}

/** Store `[key, bytes]` pairs in the cache; `[key, size]` of each file written whole. */
async function storeAll(store, copies) {
  const stored = [];
  for (const [key, bytes] of copies) if (await storeInCache(store, key, bytes)) stored.push([key, bytes.byteLength]);
  return stored;
}

const ANSWERS = {
  lower({ keys, toleranceNm, store, edgeKeys }, pack) {
    const wantEdges = Array.isArray(edgeKeys) ? new Set(edgeKeys) : null;
    const lowered = {};
    const transfer = [];
    for (const key of keys) {
      const slice = lowerPackSlice(pack, key, toleranceNm);
      const packed = bucketLoweredSlice(slice, !wantEdges || wantEdges.has(key));
      lowered[key] = encodeLowered(packed);
      transfer.push(lowered[key].buffer);
    }
    // Copies to store once the answer is sent (sending moves the originals).
    const copies = store ? keys.map((key) => [key, lowered[key].slice()]) : [];
    return [{ lowered }, transfer, () => storeAll(store, copies)];
  },
  step({ key, copper, mask, store }) {
    const step = encodeLowered(prepareStepOpenings(copper, mask));
    const copies = store ? [[key, step.slice()]] : [];
    return [{ step }, [step.buffer], () => storeAll(store, copies)];
  },
  clip({ outline }) {
    const raw = rasterizeBoardClip(outline);
    if (!raw) return [{ clip: null }, []];
    const dilated = dilateClip(raw);
    const clip = {
      data: dilated.data,
      width: dilated.width,
      height: dilated.height,
      originMm: [raw.originMm[0] - raw.pitchMm, raw.originMm[1] - raw.pitchMm],
      pitchMm: raw.pitchMm,
      dilated: true,
    };
    return [{ clip }, [clip.data.buffer]];
  },
  barrels(_data, pack) {
    const records = pack.barrelRecords();
    try {
      const barrels = { floats: new Float32Array(records.floats()), words: new Uint32Array(records.words()), skipped: records.skipped() };
      return [{ barrels }, [barrels.floats.buffer, barrels.words.buffer]];
    } finally {
      records.free();
    }
  },
  netIndices({ count }, pack) {
    const indices = new Uint32Array(pack.operationNetIndices(count));
    return [{ indices }, [indices.buffer]];
  },
  binding({ index }, pack) {
    return [{ binding: JSON.parse(pack.bindingJson(index)) }, []];
  },
};

self.onmessage = async ({ data }) => {
  if (data.type === "open") {
    opened = open(data.bytes, data.wasmUrl, data.wasmModule, data.packKey);
    try {
      self.postMessage({ id: 0, header: await opened });
    } catch (error) {
      self.postMessage({ id: 0, error: error instanceof Error ? error.message : String(error) });
    }
    return;
  }
  if (data.type === "close") {
    clearPacks();
    return;
  }
  const { id } = data;
  let answered = false;
  let stored = [];
  try {
    // Planning a step or rasterizing a clip needs no pack.
    let pack = null;
    if (data.type !== "step" && data.type !== "clip") {
      await opened;
      const entry = getPackEntry(data.packKey);
      if (!entry) throw new Error("no pack is open");
      pack = entry.pack;
    }
    const answer = ANSWERS[data.type];
    if (!answer) throw new Error(`unknown message ${data.type}`);
    const [body, transfer, after] = await answer(data, pack);
    self.postMessage({ id, ...body }, transfer);
    answered = true;
    if (after) stored = await after();
  } catch (error) {
    if (!answered) self.postMessage({ id, error: error instanceof Error ? error.message : String(error) });
  } finally {
    // A request that asked to cache always hears back, even when it failed:
    // the page releases its surplus workers once every write has settled.
    if (data.store) self.postMessage({ id: -id, stored });
  }
};
