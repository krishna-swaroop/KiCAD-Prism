import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { hostedPack, LowerPool, storedPack } from "./analytic-lower-client.js";
import { loadAnalyticWasm, openAnalyticPack, operationCount } from "./analytic-pack.js";

// The pool releases its surplus workers once every cache write has settled,
// so a request that asked to cache must hear back however it ends.

test("a lowering that fails still acknowledges its cache writes", async () => {
  const posted = [];
  globalThis.self = { postMessage: (message) => posted.push(message) };
  try {
    await import("./analytic-lower-worker.js");
    // No pack is open: the request fails before lowering anything.
    await globalThis.self.onmessage({ data: { type: "lower", id: 7, keys: ["copper.front"], toleranceNm: 1000, store: { cacheKey: "k" } } });
    assert.equal(posted.length, 2);
    assert.equal(posted[0].id, 7);
    assert.match(posted[0].error, /no pack is open/);
    assert.deepEqual(posted[1], { id: -7, stored: [] });

    // Without a cache to write there is no second answer.
    posted.length = 0;
    await globalThis.self.onmessage({ data: { type: "barrels", id: 8 } });
    assert.deepEqual(posted.map((message) => message.id), [8]);
  } finally {
    delete globalThis.self;
  }
});

/** A worker that opens the pack and then answers lowering with `answer(id)`'s messages. */
function fakeWorkers(answer) {
  const started = [];
  class FakeWorker {
    constructor() {
      this.terminated = false;
      this.sent = [];
      started.push(this);
    }
    postMessage(message, transfer) {
      if (this.terminated) return;
      const delivered = transfer?.length ? structuredClone(message, { transfer }) : message;
      this.sent.push({ message: delivered, transfer });
      const replies = delivered.type === "open" ? [{ id: 0, header: { chunks: [] } }] : answer(delivered);
      queueMicrotask(() => {
        for (const reply of replies) if (!this.terminated) this.onmessage?.({ data: reply });
      });
    }
    terminate() {
      this.terminated = true;
    }
  }
  return { FakeWorker, started };
}

async function withWorkers(answer, body) {
  const { FakeWorker, started } = fakeWorkers(answer);
  const saved = globalThis.Worker;
  globalThis.Worker = FakeWorker;
  try {
    const pool = LowerPool.start(new Uint8Array(8), "pack.wasm", 3);
    assert.ok(pool, "the pool starts with a Worker");
    await body(pool, started);
  } finally {
    globalThis.Worker = saved;
  }
}

test("surplus workers are released after a lowering that failed", async () => {
  await withWorkers((message) => [{ id: message.id, error: "lowering failed" }, { id: -message.id, stored: [] }], async (pool, started) => {
    const store = { identity: { cacheKey: "k" }, adopt: () => {}, writes: [] };
    assert.equal(await pool.lower(["a", "b", "c"], 1000, new Map(), store), null);
    assert.equal(store.writes.length, 3);
    await Promise.all(store.writes);
    await pool.release();
    assert.deepEqual(started.map((worker) => worker.terminated), [false, true, true]);
  });
});

test("stopping the pool settles every write still waiting on a worker", async () => {
  // These workers answer the lowering but never report their cache writes.
  await withWorkers((message) => [{ id: message.id, lowered: {} }], async (pool, started) => {
    const store = { identity: { cacheKey: "k" }, adopt: () => {}, writes: [] };
    await pool.lower(["a", "b", "c"], 1000, new Map(), store);
    const settled = Promise.all(store.writes).then(() => "settled");
    await pool.release();
    pool.close();
    assert.equal(await Promise.race([settled, new Promise((resolve) => setTimeout(resolve, 50, "hung"))]), "settled");
    assert.ok(started.every((worker) => worker.terminated));
  });
});

test("hostedPack and storedPack send one batched netParts message transferring the ops buffer", async () => {
  await withWorkers((message) => {
    if (message.type === "netParts") return [{ id: message.id, parts: ["U1", "R2"] }];
    throw new Error(`unexpected message ${message.type}`);
  }, async (pool, started) => {
    const hosted = await hostedPack(pool);
    const ops = Uint32Array.from([4, 9, 15]);
    assert.deepEqual(await hosted.netParts(ops), ["U1", "R2"]);
    assert.deepEqual([...ops], [4, 9, 15], "caller-owned Uint32Array is not detached");
    assert.deepEqual(await hosted.netParts([]), []);
    assert.deepEqual(await hosted.netParts(null), []);

    const sent = started[0].sent.filter((entry) => entry.message.type !== "open");
    assert.equal(sent.length, 1, "one netParts message, none for empty/null ops");
    assert.equal(sent[0].message.type, "netParts");
    assert.ok(sent[0].message.ops instanceof Uint32Array);
    assert.deepEqual([...sent[0].message.ops], [4, 9, 15]);
    assert.equal(sent[0].transfer.length, 1);
    assert.notEqual(sent[0].transfer[0], ops.buffer, "transfers a fresh copy, not caller buffer");

    // A subarray view is copied before transfer so the backing buffer is not transferred whole.
    const backing = Uint32Array.from([100, 7, 8, 200]);
    const sub = backing.subarray(1, 3);
    const stored = storedPack({ header: { chunks: [] } }, pool);
    assert.deepEqual(await stored.netParts(sub), ["U1", "R2"]);
    assert.deepEqual([...backing], [100, 7, 8, 200]);
    const second = started[0].sent.filter((entry) => entry.message.type === "netParts")[1];
    assert.deepEqual([...second.message.ops], [7, 8]);
    assert.notEqual(second.transfer[0], backing.buffer);

    await assert.rejects(() => storedPack({ header: { chunks: [] } }, null).netParts([1]), /no worker holds the pack/);
    pool.close();
  });
});

test("worker netParts handler matches per-op bindings on a real WASM pack", async () => {
  const fixture = readFileSync(new URL("../../tests/fixtures/analytic/demo.kmpack", import.meta.url));
  const wasm = readFileSync(new URL("../vendor/prism-kicad-wasm/prism_kicad_analytic_bg.wasm", import.meta.url));
  await loadAnalyticWasm(wasm);
  const direct = await openAnalyticPack(fixture, { wasm });
  const count = operationCount(direct.header);
  const ops = Uint32Array.from({ length: count }, (_, i) => i);
  const expected = new Set();
  for (const op of ops) {
    const b = direct.binding(op);
    if (b?.refdes && b.pad_number !== undefined && b.pad_number !== "") expected.add(String(b.refdes));
  }
  assert.ok(expected.size > 0, "fixture has pad bindings");
  direct.free();

  const posted = [];
  globalThis.self = { postMessage: (message) => posted.push(message) };
  try {
    await import("./analytic-lower-worker.js?netParts");
    await globalThis.self.onmessage({ data: { type: "open", bytes: fixture.buffer.slice(fixture.byteOffset, fixture.byteOffset + fixture.byteLength), wasmUrl: wasm } });
    assert.equal(posted[0].id, 0);
    assert.equal(posted[0].error, undefined);

    posted.length = 0;
    await globalThis.self.onmessage({ data: { type: "netParts", id: 42, ops } });
    assert.equal(posted.length, 1);
    assert.equal(posted[0].id, 42);
    assert.deepEqual(new Set(posted[0].parts), expected);

    posted.length = 0;
    await globalThis.self.onmessage({ data: { type: "netParts", id: 43, ops: new Uint32Array(0) } });
    assert.deepEqual(posted, [{ id: 43, parts: [] }]);

    await globalThis.self.onmessage({ data: { type: "close" } });
  } finally {
    delete globalThis.self;
  }
});
