import { operationCount } from "./analytic-pack.js";

// Runs analytic-lower-worker.js for one load: a pool of workers, each lowering
// a share of the slices (ADR amendment V2 §7: a large board's lowering is
// seconds of WASM on one thread). The worker bundle is served beside the
// element bundle with the element's own cache key; where no worker can start
// (Node tests, the standalone IIFE build, a missing file), callers lower on
// the main thread instead.

/** File name the served worker bundle has next to the element bundle. */
export const ANALYTIC_LOWER_WORKER_NAME = "prism-semantic-viewer-lower.js";
/** At most this many lowering workers; each holds its own copy of the pack. */
// Three is fastest on EDA-04903 (an M2 Pro, 6 performance cores): each worker
// opens its own copy of the pack (about 0.16 s), and more workers than three
// spend longer opening than they save lowering (0.5 s of WASM in all).
export const MAX_LOWER_WORKERS = 3;
/** Global cap on persistent shared lowering workers across all boards in a system. */
export const MAX_GLOBAL_WORKERS = 4;
const GLOBAL_IDLE_RETIRE_MS = 15_000;

function workerUrl() {
  if (typeof Worker === "undefined") return null;
  try {
    const element = new URL(import.meta.url);
    const key = element.searchParams.get("v");
    return new URL(`${ANALYTIC_LOWER_WORKER_NAME}${key ? `?v=${key}` : ""}`, element);
  } catch {
    return null;
  }
}

/** How many workers to start for `count` slices on this machine. */
export function workerCount(count, cores = globalThis.navigator?.hardwareConcurrency || 4) {
  return Math.max(1, Math.min(MAX_LOWER_WORKERS, Math.max(1, cores - 1), count));
}

/**
 * Split `keys` into `n` groups of about equal work, heaviest first
 * (longest-processing-time): `weights` maps a slice key to its operation
 * count. Keys with no weight count as one. Groups keep `keys`' order inside.
 */
export function shareSlices(keys, weights, n) {
  const groups = Array.from({ length: Math.max(1, n) }, () => ({ keys: [], load: 0 }));
  const position = new Map(keys.map((key, index) => [key, index]));
  const heavy = [...keys].sort((a, b) => (weights.get(b) || 1) - (weights.get(a) || 1) || position.get(a) - position.get(b));
  for (const key of heavy) {
    const lightest = groups.reduce((best, group) => (group.load < best.load ? group : best), groups[0]);
    lightest.keys.push(key);
    lightest.load += weights.get(key) || 1;
  }
  return groups.filter((group) => group.keys.length)
    .map((group) => group.keys.sort((a, b) => position.get(a) - position.get(b)));
}

/** Operations per slice key, from a pack header's chunk directory. */
export function sliceWeights(header) {
  const weights = new Map();
  for (const chunk of header?.chunks || []) {
    weights.set(chunk.slice_key, (weights.get(chunk.slice_key) || 0) + Number(chunk.operation_count || 0));
  }
  return weights;
}

const compiled = new Map();

/**
 * The analytic WASM compiled once per page (off the main thread, as it
 * streams in) and shared with every worker of every board, or null where it
 * cannot be: each worker then compiles it from the URL itself.
 */
export function compiledWasm(wasmUrl) {
  if (!compiled.has(wasmUrl)) {
    const compile = typeof WebAssembly?.compileStreaming === "function" && typeof fetch === "function"
      ? WebAssembly.compileStreaming(fetch(wasmUrl)).catch(() => null)
      : Promise.resolve(null);
    compiled.set(wasmUrl, compile);
  }
  return compiled.get(wasmUrl);
}

/**
 * A pool of lowering workers over one pack, started as soon as the pack's
 * bytes arrive. One of them stays as the board's pack host (`release`).
 * `start` returns null where no worker can start.
 */
export class LowerPool {
  static start(bytes, wasmUrl, count = workerCount(MAX_LOWER_WORKERS)) {
    const url = workerUrl();
    if (!url || typeof wasmUrl !== "string") return null;
    const members = [];
    const module = compiledWasm(wasmUrl);
    for (let index = 0; index < count; index += 1) {
      let worker;
      try {
        worker = new Worker(url, { type: "module", name: `analytic-lower-${index}` });
      } catch {
        break;
      }
      const member = { worker, pending: new Map(), alive: true };
      worker.onmessage = ({ data }) => {
        const settle = member.pending.get(data.id);
        member.pending.delete(data.id);
        settle?.(data);
      };
      worker.onerror = (event) => {
        event.preventDefault?.();
        stop(member, "worker failed");
      };
      // Resolves to the pack's header, or null when the worker could not open it.
      member.opened = new Promise((resolve) => member.pending.set(0, (data) => resolve(data.error ? null : data.header)));
      const copy = (bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes)).slice();
      void module.then((wasmModule) => worker.postMessage({ type: "open", bytes: copy.buffer, wasmUrl, wasmModule }, [copy.buffer]));
      members.push(member);
    }
    return members.length ? new LowerPool(members) : null;
  }

  constructor(members) {
    this.members = members;
    this.nextId = 1;
  }

  /** The pack's header, from the first worker that opened it; null when none could. */
  async header() {
    for (const member of this.members) {
      const header = await member.opened;
      if (header && member.alive) return header;
    }
    return null;
  }

  /** The worker that answers questions about the pack: the first that opened it. */
  async host() {
    for (const member of this.members) if ((await member.opened) && member.alive) return member;
    return null;
  }

  /** Ask `member` (by default the host) one message; resolves to its answer, or rejects with its error. */
  async ask(type, payload = {}, transfer = [], member = null) {
    const target = member || await this.host();
    if (!target) throw new Error("no lowering worker has the pack open");
    return new Promise((resolve, reject) => {
      const id = this.nextId++;
      target.pending.set(id, (data) => (data.error ? reject(new Error(data.error)) : resolve(data)));
      target.worker.postMessage({ type, id, ...payload }, transfer);
    });
  }

  /**
   * Plan mask steps (see `planOpenings`) across the workers: `pairs` of
   * `[copper, mask]` lowered slices, copied to the workers. Resolves to the
   * steps' bytes in order (as `lower` gives slices), or null for any a worker
   * could not plan. With `store` and `keys` (each step's cache key), the
   * workers cache them as `lower` does.
   */
  async steps(pairs, store = null, keys = []) {
    const live = [];
    for (const member of this.members) if ((await member.opened) && member.alive) live.push(member);
    // Copies of just the arrays planning reads: a view would clone its whole buffer.
    const fields = (lowered, names) => Object.fromEntries(names.map((name) => [name, ArrayBuffer.isView(lowered[name]) ? lowered[name].slice() : lowered[name]]));
    const copperFields = ["shapes", "subtractShapes", "contourEdges", "contourEdgeOperations", "outlineEdges", "outlineShapes"];
    return Promise.all(pairs.map(([copper, mask], index) => {
      if (!live.length) return null;
      const payload = { key: keys[index], store: store?.identity ?? null, copper: fields(copper, copperFields), mask: fields(mask, ["shapes", "subtractShapes"]) };
      const member = live[index % live.length];
      if (store) store.writes.push(this.stored(member, this.nextId, store));
      return this.ask("step", payload, [], member).then((data) => data.step, () => null);
    }));
  }

  /**
   * The keys `member` stored in the cache for its answer `id` (its second
   * answer, `-id`), adopted through `store`, with their sizes as stored.
   */
  stored(member, id, store) {
    return new Promise((resolve) => member.pending.set(-id, (data) => {
      for (const [key, bytes] of data.stored || []) store.adopt(key, bytes);
      resolve();
    }));
  }

  /** Stop every worker but the host, which keeps the pack open for later questions. */
  async release() {
    const host = await this.host();
    for (const member of this.members) if (member !== host) stop(member, "worker released");
    this.members = host ? [host] : [];
  }

  /**
   * Lower `keys` across the workers that opened the pack: a Map of each slice's
   * bytes (`encodeLowered`'s; `decodeLowered` reads them), or null when none could.
   * Given `store` (`{ identity, adopt(key, bytes), writes }`), the workers then
   * write each slice into the asset cache themselves; `adopt` hears of each
   * they wrote, and `writes` gets a promise per worker that settles when its
   * writes are done.
   */
  async lower(keys, toleranceNm, weights = new Map(), store = null, edgeKeys = null) {
    if (!keys.length) return new Map();
    const opened = await Promise.all(this.members.map((member) => member.opened));
    const live = this.members.filter((member, index) => opened[index] && member.alive);
    if (!live.length) return null;
    const groups = shareSlices(keys, weights, live.length);
    const results = await Promise.all(groups.map((group, index) => new Promise((resolve) => {
      const member = live[index];
      const id = this.nextId++;
      if (store) store.writes.push(this.stored(member, id, store));
      member.pending.set(id, (data) => resolve(data.error ? null : new Map(Object.entries(data.lowered))));
      const groupEdges = edgeKeys ? group.filter((k) => edgeKeys.has(k)) : undefined;
      member.worker.postMessage({ type: "lower", id, keys: group, toleranceNm, store: store?.identity ?? null, ...(groupEdges ? { edgeKeys: groupEdges } : {}) });
    })));
    if (results.every((result) => result === null)) return null;
    const lowered = new Map();
    for (const result of results) for (const [key, value] of result || []) lowered.set(key, value);
    return lowered;
  }

  close() {
    for (const member of this.members) stop(member, "worker closed");
    this.members = [];
  }
}

/** Terminate `member`'s worker and settle everything still waiting on it, cache writes included. */
function stop(member, reason) {
  member.alive = false;
  member.worker.terminate();
  if (member.highQueue?.length || member.normalQueue?.length) {
    const queued = [...(member.highQueue || []), ...(member.normalQueue || [])];
    if (member.highQueue) member.highQueue.length = 0;
    if (member.normalQueue) member.normalQueue.length = 0;
    member.depth = 0;
    const err = new Error(reason);
    for (const task of queued) task.reject(err);
  }
  const waiting = [...member.pending.values()];
  member.pending.clear();
  for (const settle of waiting) settle({ error: reason });
}

/**
 * The board's pack as the main thread uses it, held by `pool`'s host worker
 * (V2a: the main thread never opens the pack): the header, and the barrels,
 * every operation's net and one operation's binding, each a promise. `free`
 * stops the pool. Null when no worker could open the pack.
 */
export async function hostedPack(pool) {
  const header = await pool.header();
  if (!header) return null;
  const count = operationCount(header);
  return {
    header,
    hosted: true,
    async barrels() {
      return (await pool.ask("barrels")).barrels;
    },
    async netIndices() {
      return (await pool.ask("netIndices", { count })).indices;
    },
    async binding(index) {
      return (await pool.ask("binding", { index })).binding;
    },
    free() {
      pool.close();
    },
  };
}

/**
 * The board's pack from its cached record (`boardRecord`): header, barrels
 * and nets at once, with no pack opened anywhere; one operation's binding
 * (a click) comes from `pool`'s host worker, which opens the pack meanwhile.
 */
export function storedPack(record, pool) {
  return {
    header: record.header,
    hosted: true,
    async barrels() {
      return { floats: record.barrelFloats, words: record.barrelWords, skipped: record.barrelSkipped };
    },
    async netIndices() {
      return record.netIndices;
    },
    async binding(index) {
      if (!pool) throw new Error("no worker holds the pack");
      return (await pool.ask("binding", { index })).binding;
    },
    free() {
      pool?.close();
    },
  };
}

/**
 * Lower `keys` of the pack `bytes` in a pool of workers for this call only,
 * `weights` (slice key to operation count) balancing them. Resolves to a Map
 * of key to each slice's bytes (see `LowerPool.lower`) with whatever the workers gave, or null when no
 * worker could start (the caller then lowers on the main thread).
 */
export async function lowerSlicesInWorkers(bytes, keys, toleranceNm, wasmUrl, { weights = new Map(), workers, edgeKeys = null } = {}) {
  if (!keys.length) return new Map();
  const pool = LowerPool.start(bytes, wasmUrl, workers ?? workerCount(keys.length));
  if (!pool) return null;
  try {
    return await pool.lower(keys, toleranceNm, weights, null, edgeKeys);
  } finally {
    pool.close();
  }
}

/**
 * A lazy pack backed by its cached `.board` record: header, barrels, and nets
 * resolve immediately with zero network fetch and zero worker spawned. Only a
 * click (`binding(index)`) fetches/opens `board.kmpack` via `openPack()`.
 */
export function lazyStoredPack(record, openPack) {
  let pending = null;
  let opened = null;
  const ensure = () => {
    if (opened) return Promise.resolve(opened);
    if (!pending) {
      pending = Promise.resolve(openPack()).then((pack) => {
        opened = pack;
        return pack;
      }).finally(() => { pending = null; });
    }
    return pending;
  };
  return {
    header: record.header,
    hosted: true,
    lazy: true,
    async barrels() {
      return { floats: record.barrelFloats, words: record.barrelWords, skipped: record.barrelSkipped };
    },
    async netIndices() {
      return record.netIndices;
    },
    async binding(index) {
      const pack = await ensure();
      return pack.binding(index);
    },
    free() {
      opened?.free?.();
      opened = null;
    },
  };
}

let globalPoolInstance = null;

/**
 * Shared bounded worker pool across all boards in the viewer (max 4 workers
 * total, eliminating 25-30 permanent workers on large multi-board systems).
 * Workers switch packs on demand by `packKey` and retire automatically when idle.
 */
const MAX_OPEN_PACKS_PER_WORKER = 6;

export class GlobalLowerPool {
  static shared(count = Math.max(1, Math.min(MAX_GLOBAL_WORKERS, (globalThis.navigator?.hardwareConcurrency || 4) - 1))) {
    if (globalPoolInstance && !globalPoolInstance.closed) return globalPoolInstance;
    const url = workerUrl();
    if (!url) return null;
    globalPoolInstance = new GlobalLowerPool(url, count);
    return globalPoolInstance;
  }

  /** Retire any active shared workers immediately (e.g. when unmounting the viewer). */
  static retireShared() {
    if (!globalPoolInstance) return;
    const pool = globalPoolInstance;
    globalPoolInstance = null;
    pool.closed = true;
    pool.retire();
  }

  constructor(url, maxWorkers) {
    this.url = url;
    this.maxWorkers = maxWorkers;
    this.members = [];
    this.nextId = 1;
    this.closed = false;
    this.retireTimer = null;
    this.inFlight = 0;
  }

  ensureWorkers(needed, wasmUrl) {
    if (this.closed) return [];
    const target = Math.min(this.maxWorkers, Math.max(1, needed));
    const module = compiledWasm(wasmUrl);
    while (this.members.length < target) {
      let worker;
      try {
        worker = new Worker(this.url, { type: "module", name: `analytic-global-${this.members.length}` });
      } catch {
        break;
      }
      const member = {
        worker,
        pending: new Map(),
        alive: true,
        openPacks: new Map(), // packKey -> opening Promise<header | null> (LRU order)
        highQueue: [],
        normalQueue: [],
        running: false,
        depth: 0,
      };
      worker.onmessage = ({ data }) => {
        const settle = member.pending.get(data.id);
        member.pending.delete(data.id);
        settle?.(data);
      };
      worker.onerror = (event) => {
        event.preventDefault?.();
        stop(member, "worker failed");
        this.members = this.members.filter((m) => m !== member);
      };
      this.members.push(member);
      void module;
    }
    return this.members.filter((m) => m.alive);
  }

  bumpIdle() {
    if (this.retireTimer) clearTimeout(this.retireTimer);
    this.retireTimer = null;
    if (this.closed || this.inFlight > 0 || !this.members.length) return;
    this.retireTimer = setTimeout(() => {
      if (this.inFlight === 0) this.retire();
    }, GLOBAL_IDLE_RETIRE_MS);
  }

  runOn(member, fn, { highPriority = false } = {}) {
    member.depth += 1;
    return new Promise((resolve, reject) => {
      const task = { fn, resolve, reject };
      if (highPriority) member.highQueue.push(task);
      else member.normalQueue.push(task);
      this._drain(member);
    });
  }

  _drain(member) {
    if (member.running) return;
    const task = member.highQueue.shift() || member.normalQueue.shift();
    if (!task) return;
    member.running = true;
    Promise.resolve().then(task.fn).then(
      (value) => task.resolve(value),
      (error) => task.reject(error),
    ).finally(() => {
      member.depth = Math.max(0, member.depth - 1);
      member.running = false;
      this._drain(member);
    });
  }

  pickMember(live, packKey = null) {
    if (packKey) {
      const holders = live.filter((m) => m.openPacks.has(packKey));
      if (holders.length) {
        return holders.reduce((best, m) => (m.depth < best.depth ? m : best), holders[0]);
      }
    }
    return live.reduce((best, m) => (m.depth < best.depth ? m : best), live[0]);
  }

  async ensureOpen(member, packKey, bytesOrLoader, wasmUrl) {
    if (!member.alive) throw new Error("worker retired");
    const key = packKey || "default";
    const existing = member.openPacks.get(key);
    if (existing && member.alive) {
      member.openPacks.delete(key);
      member.openPacks.set(key, existing);
      const cachedHeader = await existing;
      if (!member.alive) throw new Error("worker retired");
      if (cachedHeader) return cachedHeader;
      member.openPacks.delete(key);
    }
    const bytes = typeof bytesOrLoader === "function" ? await bytesOrLoader() : bytesOrLoader;
    if (!member.alive) throw new Error("worker retired");
    if (!bytes) throw new Error("pack bytes missing for global worker");
    const module = await compiledWasm(wasmUrl);
    if (!member.alive) throw new Error("worker retired");
    const copy = (bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes)).slice();
    const opening = new Promise((resolve) => {
      member.pending.set(0, (data) => resolve(data.error ? null : data.header));
      member.worker.postMessage({ type: "open", packKey: key, bytes: copy.buffer, wasmUrl, wasmModule: module }, [copy.buffer]);
    });
    member.openPacks.set(key, opening);
    while (member.openPacks.size > MAX_OPEN_PACKS_PER_WORKER) {
      const oldest = member.openPacks.keys().next().value;
      member.openPacks.delete(oldest);
    }
    const header = await opening;
    if (!header) member.openPacks.delete(key);
    return header;
  }

  async header(packKey, bytes, wasmUrl) {
    if (this.closed) throw new Error("worker pool closed");
    const live = this.ensureWorkers(this.maxWorkers, wasmUrl);
    if (!live.length) return null;
    const member = this.pickMember(live, packKey);
    this.inFlight += 1;
    try {
      return await this.runOn(member, () => this.ensureOpen(member, packKey, bytes, wasmUrl), { highPriority: true });
    } finally {
      this.inFlight -= 1;
      this.bumpIdle();
    }
  }

  async ask(packKey, bytes, wasmUrl, type, payload = {}, transfer = []) {
    if (this.closed) throw new Error("worker pool closed");
    const needAll = type === "clip" || type === "step";
    const live = this.ensureWorkers(needAll ? this.maxWorkers : 1, wasmUrl);
    if (!live.length) throw new Error("no global lowering worker available");
    const member = needAll
      ? this.pickMember(live, null)
      : this.pickMember(live, packKey);
    const key = packKey || "default";
    const highPriority = type === "binding" || type === "barrels" || type === "netIndices";
    this.inFlight += 1;
    try {
      return await this.runOn(member, async () => {
        for (let attempt = 0; attempt < 2; attempt += 1) {
          if (!needAll) {
            const hdr = await this.ensureOpen(member, key, bytes, wasmUrl);
            if (!hdr) throw new Error("could not open pack in global worker");
          }
          try {
            if (!member.alive) throw new Error("worker retired");
            return await new Promise((resolve, reject) => {
              const id = this.nextId++;
              member.pending.set(id, (data) => (data.error ? reject(new Error(data.error)) : resolve(data)));
              member.worker.postMessage({ type, id, ...(!needAll ? { packKey: key } : {}), ...payload }, transfer);
            });
          } catch (error) {
            if (!needAll && attempt === 0 && bytes && error?.message === "no pack is open") {
              member.openPacks.delete(key);
              continue;
            }
            throw error;
          }
        }
        throw new Error("no pack is open");
      }, { highPriority });
    } finally {
      this.inFlight -= 1;
      this.bumpIdle();
    }
  }

  async lower(packKey, bytes, wasmUrl, keys, toleranceNm, weights = new Map(), store = null, edgeKeys = null) {
    if (this.closed) throw new Error("worker pool closed");
    if (!keys.length) return new Map();
    const live = this.ensureWorkers(Math.min(this.maxWorkers, keys.length), wasmUrl);
    if (!live.length) return null;
    const key = packKey || "default";
    const sticky = live.find((m) => m.openPacks.has(key));
    // Keep a board's slices on its already-open worker when other workers are busy, avoiding pack thrash.
    const workers = sticky && live.some((m) => m !== sticky && m.depth > 0) ? [sticky] : live;
    const groups = shareSlices(keys, weights, workers.length);
    this.inFlight += 1;
    try {
      const results = await Promise.all(groups.map((group, index) => {
        const member = workers[index % workers.length];
        return this.runOn(member, async () => {
          for (let attempt = 0; attempt < 2; attempt += 1) {
            const hdr = await this.ensureOpen(member, key, bytes, wasmUrl);
            if (!hdr || !member.alive) return null;
            const reply = await new Promise((resolve) => {
              const id = this.nextId++;
              if (store) {
                store.writes.push(new Promise((done) => member.pending.set(-id, (data) => {
                  for (const [k, size] of data.stored || []) store.adopt(k, size);
                  done();
                })));
              }
              member.pending.set(id, (data) => resolve(data));
              const groupEdges = edgeKeys ? group.filter((k) => edgeKeys.has(k)) : undefined;
              member.worker.postMessage({ type: "lower", id, packKey: key, keys: group, toleranceNm, store: store?.identity ?? null, ...(groupEdges ? { edgeKeys: groupEdges } : {}) });
            });
            if (!reply.error) return new Map(Object.entries(reply.lowered));
            if (attempt === 0 && bytes && reply.error === "no pack is open") {
              member.openPacks.delete(key);
              continue;
            }
            return null;
          }
          return null;
        });
      }));
      if (results.every((r) => r === null)) return null;
      const lowered = new Map();
      for (const res of results) for (const [k, v] of res || []) lowered.set(k, v);
      return lowered;
    } finally {
      this.inFlight -= 1;
      this.bumpIdle();
    }
  }

  retire() {
    if (this.retireTimer) clearTimeout(this.retireTimer);
    this.retireTimer = null;
    for (const member of this.members) stop(member, "worker retired");
    this.members = [];
  }
}

/** Pack proxy bound to the shared `GlobalLowerPool` (holds no permanent worker per board). */
export function globalHostedPack(pool, packKey, bytesOrLoader, header, wasmUrl) {
  const count = operationCount(header);
  return {
    header,
    hosted: true,
    async barrels() {
      return (await pool.ask(packKey, bytesOrLoader, wasmUrl, "barrels")).barrels;
    },
    async netIndices() {
      return (await pool.ask(packKey, bytesOrLoader, wasmUrl, "netIndices", { count })).indices;
    },
    async binding(index) {
      return (await pool.ask(packKey, bytesOrLoader, wasmUrl, "binding", { index })).binding;
    },
    free() {},
  };
}
