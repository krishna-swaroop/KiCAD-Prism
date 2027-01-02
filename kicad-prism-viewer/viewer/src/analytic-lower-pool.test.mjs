import assert from "node:assert/strict";
import test from "node:test";

import { decodeLowered, encodeLowered, loweredSliceKey, readLowered, writeLowered } from "./analytic-lower-cache.js";
import { globalHostedPack, GlobalLowerPool, lowerSlicesInWorkers, MAX_LOWER_WORKERS, shareSlices, sliceWeights, workerCount } from "./analytic-lower-client.js";

test("slices are shared by weight, heaviest first, each group in load order", () => {
  const weights = new Map([["copper.front", 26100], ["copper.back", 10618], ["mask.front", 6040], ["mask.back", 5000], ["silk", 10]]);
  const groups = shareSlices(["mask.front", "copper.front", "copper.back", "mask.back", "silk"], weights, 3);
  assert.deepEqual(groups, [["copper.front"], ["copper.back", "silk"], ["mask.front", "mask.back"]]);
  assert.deepEqual(shareSlices(["a", "b"], new Map(), 4), [["a"], ["b"]]);
});

test("the pool is bounded by cores, slices and the cap", () => {
  assert.equal(workerCount(29, 10), MAX_LOWER_WORKERS);
  assert.equal(workerCount(2, 10), 2);
  assert.equal(workerCount(29, 4), 3);
  assert.equal(workerCount(5, 1), 1);
});

test("weights add up the chunk directory per slice", () => {
  const weights = sliceWeights({ chunks: [
    { slice_key: "copper.front", operation_count: 4 },
    { slice_key: "copper.front", operation_count: 6 },
    { slice_key: "mask.front", operation_count: 1 },
  ] });
  assert.deepEqual([...weights], [["copper.front", 10], ["mask.front", 1]]);
});

test("without a worker (Node), the pool hands lowering back to the caller", async () => {
  assert.equal(await lowerSlicesInWorkers(new Uint8Array(4), ["copper.front"], 1000, "x.wasm"), null);
});

const SLICE = {
  shapes: new Uint32Array([1, 2, 3]),
  subtractShapes: 1,
  fanVertices: new Float32Array([0.5, -1.25, 3]),
  covers: new Uint32Array([]),
  contourEdges: new Float32Array([1, 2]),
  stats: { operations: 3, degraded: false },
};

test("a lowered slice round-trips through its cache bytes", () => {
  const bytes = encodeLowered(SLICE);
  assert.equal(bytes.length % 4, 0);
  const back = decodeLowered(bytes);
  assert.deepEqual(back, SLICE);
  assert.ok(back.shapes instanceof Uint32Array && back.fanVertices instanceof Float32Array);
  assert.equal(decodeLowered(new Uint8Array(16)), null, "foreign bytes are a miss");
});

test("cached slices are read back by bundle key, WASM and tolerance", async () => {
  const files = new Map();
  const store = { read: async (key) => files.get(key) ?? null, write: async (key, bytes) => void files.set(key, bytes) };
  const identity = { cacheKey: "bundle1", wasmKey: "abcd", toleranceNm: 1000 };
  await writeLowered(store, identity, new Map([["copper.front", SLICE]]));
  assert.deepEqual([...files.keys()], [loweredSliceKey("bundle1", "abcd", 1000, "copper.front")]);
  const hits = await readLowered(store, identity, ["copper.front", "copper.back"]);
  assert.deepEqual([...hits.keys()], ["copper.front"]);
  assert.equal((await readLowered(store, { ...identity, wasmKey: "ffff" }, ["copper.front"])).size, 0, "another WASM misses");
  assert.equal((await readLowered(null, identity, ["copper.front"])).size, 0, "no cache, no hits");
});

test("globalHostedPack forwards a lazy byte loader without pinning pack bytes", async () => {
  const calls = [];
  const fakePool = {
    async ask(packKey, bytesOrLoader, wasmUrl, type, payload) {
      calls.push({ packKey, isFn: typeof bytesOrLoader === "function", wasmUrl, type, payload });
      if (type === "barrels") return { barrels: { floats: new Float32Array(), words: new Uint32Array(), skipped: 0 } };
      if (type === "binding") return { binding: { refdes: "U1" } };
      return { indices: new Uint32Array(0) };
    },
  };
  const loader = async () => new Uint8Array([1, 2, 3]);
  const pack = globalHostedPack(fakePool, "k1", loader, { chunks: [] }, "x.wasm");
  await pack.barrels();
  assert.deepEqual(await pack.binding(0), { refdes: "U1" });
  assert.equal(calls.length, 2);
  assert.ok(calls.every((c) => c.isFn), "loader callback passed rather than retained bytes");
  GlobalLowerPool.retireShared();
});

test("GlobalLowerPool settles requests interrupted by retireShared and still retires idle workers later", async () => {
  const prevWorker = globalThis.Worker;
  let workerCountMade = 0;
  let terminatedCount = 0;
  class FakeWorker {
    constructor() {
      workerCountMade += 1;
      this.terminated = false;
      this.onmessage = null;
      this.onerror = null;
    }
    postMessage(msg) {
      if (this.terminated) return;
      queueMicrotask(() => {
        if (this.terminated) return;
        if (msg.type === "open") this.onmessage?.({ data: { id: 0, header: { chunks: [] } } });
        else if (msg.type === "barrels") this.onmessage?.({ data: { id: msg.id, barrels: { floats: new Float32Array(), words: new Uint32Array(), skipped: 0 } } });
      });
    }
    terminate() {
      if (!this.terminated) {
        this.terminated = true;
        terminatedCount += 1;
      }
    }
  }
  globalThis.Worker = FakeWorker;
  GlobalLowerPool.retireShared();
  try {
    const pool1 = GlobalLowerPool.shared(1);
    let releaseBytes;
    const slowBytes = new Promise((resolve) => { releaseBytes = resolve; });
    const interrupted = pool1.ask("pack-a", () => slowBytes, "x.wasm", "barrels");
    // Wait a tick so ensureOpen is awaiting slowBytes.
    await new Promise((r) => setTimeout(r, 10));
    GlobalLowerPool.retireShared();
    releaseBytes(new Uint8Array([1, 2, 3, 4]));
    const outcome = await Promise.race([
      interrupted.then(() => "resolved", (err) => `rejected:${err.message}`),
      new Promise((resolve) => setTimeout(() => resolve("hung"), 150)),
    ]);
    assert.ok(outcome.startsWith("rejected:"), `expected interrupted request to reject, got ${outcome}`);
    assert.equal(pool1.inFlight, 0, "inFlight must return to 0 after interrupted request settles");

    // Next use must get a working pool that sets its idle-retire timer once done.
    const pool2 = GlobalLowerPool.shared(1);
    const res = await pool2.ask("pack-b", () => Promise.resolve(new Uint8Array([5, 6, 7, 8])), "x.wasm", "barrels");
    assert.ok(res?.barrels);
    assert.equal(pool2.inFlight, 0);
    assert.ok(pool2.retireTimer !== null, "idle-retire timer must be scheduled after subsequent use");
    assert.ok(workerCountMade >= 2 && terminatedCount >= 1);
  } finally {
    GlobalLowerPool.retireShared();
    if (prevWorker === undefined) delete globalThis.Worker;
    else globalThis.Worker = prevWorker;
  }
});

test("closed GlobalLowerPool throws on lower, ask and header without starting workers", async () => {
  const prevWorker = globalThis.Worker;
  let started = 0;
  class CountingWorker {
    constructor() {
      started += 1;
      this.onmessage = null;
      this.onerror = null;
    }
    postMessage(msg) {
      queueMicrotask(() => {
        if (msg.type === "open") this.onmessage?.({ data: { id: 0, header: { chunks: [] } } });
        else this.onmessage?.({ data: { id: msg.id, lowered: {}, barrels: { floats: new Float32Array(), words: new Uint32Array(), skipped: 0 } } });
      });
    }
    terminate() {}
  }
  globalThis.Worker = CountingWorker;
  GlobalLowerPool.retireShared();
  try {
    const pool = GlobalLowerPool.shared(4);
    GlobalLowerPool.retireShared();
    started = 0;
    await assert.rejects(() => pool.lower("pack-c", new Uint8Array([1, 2]), "x.wasm", ["copper.front"], 1000));
    await assert.rejects(() => pool.ask("pack-c", new Uint8Array([1, 2]), "x.wasm", "barrels"));
    await assert.rejects(() => pool.header("pack-c", new Uint8Array([1, 2]), "x.wasm"));
    assert.equal(started, 0, "a closed pool must never start new workers");
    assert.equal(pool.members.length, 0);
  } finally {
    GlobalLowerPool.retireShared();
    if (prevWorker === undefined) delete globalThis.Worker;
    else globalThis.Worker = prevWorker;
  }
});
