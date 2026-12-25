import assert from "node:assert/strict";
import test from "node:test";

import { AssetCache, CACHE_MAX_AGE_MS, CACHE_UNLISTED_GRACE_MS, assetCacheKey, fileNameFor, mergeEntries, planPrune, planUnlisted } from "./asset-cache.js";

const ASSET = "http://localhost:5191/api/projects/prj_0cf4/webgpu-3d/assets/c8c3abc7/kicad-build_3181d3fa";

test("only bundle assets have cache keys, named by bundle fingerprints and file", () => {
  assert.equal(assetCacheKey(`${ASSET}/tiles/f-cu/0_0.glb`), "prj_0cf4/c8c3abc7/kicad-build_3181d3fa/tiles/f-cu/0_0.glb");
  assert.equal(assetCacheKey(`${ASSET}/bundle.json?viewer=v7`), "prj_0cf4/c8c3abc7/kicad-build_3181d3fa/bundle.json?viewer=v7");
  assert.equal(assetCacheKey("/api/projects/prj_0cf4/webgpu-3d/assets/a/b/board.glb"), "prj_0cf4/a/b/board.glb");
  assert.equal(assetCacheKey("http://localhost/api/projects/prj_0cf4/webgpu-3d/status"), null);
  assert.equal(assetCacheKey("http://localhost/api/jobs/job_1/artifact"), null);
  assert.equal(assetCacheKey(`${ASSET}/../escape.glb`), null, "URL parsing resolves dot segments out of the asset path");
  assert.equal(assetCacheKey("not a url \u0000"), null);
});

test("file names are flat and safe", () => {
  const name = fileNameFor("prj_0cf4/c8c3/build/tiles/f-cu/0_0.glb?viewer=v7");
  assert.doesNotMatch(name, /[/\\]/);
  assert.notEqual(name, ".");
  assert.notEqual(name, "..");
});

test("pruning drops entries unused for 30 days, then the least recently used over the cap", () => {
  const now = 1_800_000_000_000;
  const day = 24 * 60 * 60 * 1000;
  const entries = {
    stale: { bytes: 10, lastUsed: now - CACHE_MAX_AGE_MS - 1 },
    old: { bytes: 40, lastUsed: now - 20 * day },
    mid: { bytes: 40, lastUsed: now - 2 * day },
    fresh: { bytes: 40, lastUsed: now },
    undated: { bytes: 1 },
  };
  assert.deepEqual(planPrune(entries, now, { maxBytes: 1000 }).sort(), ["stale", "undated"]);
  assert.deepEqual(planPrune(entries, now, { maxBytes: 85 }).sort(), ["old", "stale", "undated"]);
  assert.deepEqual(planPrune({}, now), []);
});

test("the manifest merge keeps both tabs' entries, the most recently used entry winning", () => {
  const local = { a: { bytes: 1, lastUsed: 200 }, b: { bytes: 2, lastUsed: 50 } };
  const disk = { b: { bytes: 2, lastUsed: 100 }, c: { bytes: 3, lastUsed: 10 } };
  assert.deepEqual(mergeEntries(local, disk), {
    a: { bytes: 1, lastUsed: 200 },
    b: { bytes: 2, lastUsed: 100 },
    c: { bytes: 3, lastUsed: 10 },
  });
  assert.deepEqual(mergeEntries({}, disk), disk);
  assert.deepEqual(mergeEntries(local, {}), local);
  assert.deepEqual(
    mergeEntries({ a: { bytes: 1, lastUsed: 100 } }, { a: { bytes: 9, lastUsed: 100 } }),
    { a: { bytes: 1, lastUsed: 100 } },
    "a tie keeps this tab's entry",
  );
});

test("a key this tab pruned stays pruned when the disk manifest still lists it", () => {
  const removed = { pruned: 1_800_000_000_000 };
  const disk = { pruned: { bytes: 4, lastUsed: removed.pruned - 1 } };
  assert.deepEqual(mergeEntries({}, disk, removed), {});
  assert.deepEqual(
    mergeEntries({}, { pruned: { bytes: 4, lastUsed: removed.pruned } }, removed),
    {},
    "an entry used at the moment of removal is not newer than it",
  );
  assert.deepEqual(
    mergeEntries({}, { kept: { bytes: 2, lastUsed: removed.pruned - 1 } }, removed),
    { kept: { bytes: 2, lastUsed: removed.pruned - 1 } },
    "other keys are untouched",
  );
});

test("a disk entry newer than this tab's removal survives the tombstone", () => {
  const removed = { refetched: 1_800_000_000_000 };
  const disk = { refetched: { bytes: 4, lastUsed: removed.refetched + 1 } };
  assert.deepEqual(mergeEntries({}, disk, removed), disk);
  // A flush merges the same way, so the newer entry is written, not dropped.
  assert.deepEqual(mergeEntries({}, { refetched: { bytes: 9, lastUsed: removed.refetched + 2 } }, removed).refetched.bytes, 9);
});

test("prune spares unlisted files inside the grace period and removes older ones", () => {
  const now = 1_800_000_000_000;
  const minute = 60 * 1000;
  const listed = new Set(["a_kept"]);
  const files = [
    { name: "a_kept", lastModified: now - 60 * minute },
    { name: "a_fresh", lastModified: now - minute },
    { name: "a_old", lastModified: now - CACHE_UNLISTED_GRACE_MS - 1 },
    { name: "a_undated" },
  ];
  assert.deepEqual(planUnlisted(files, listed, now).sort(), ["a_old", "a_undated"]);
  assert.deepEqual(planUnlisted(files, listed, now, 0).sort(), ["a_fresh", "a_old", "a_undated"]);
});

test("without OPFS the cache passes through to the network with default HTTP caching", async () => {
  const realFetch = globalThis.fetch;
  let calls = 0;
  let lastInit = null;
  globalThis.fetch = async (_url, init) => {
    calls += 1;
    lastInit = init;
    return new Response(JSON.stringify({ schema: "x" }), { status: 200 });
  };
  try {
    const cache = new AssetCache();
    assert.equal(await cache.ready, null);
    assert.equal(cache.enabled, false);
    assert.deepEqual(await cache.fetchJson(`${ASSET}/bundle.json`), { schema: "x" });
    assert.equal(lastInit?.cache, "default");
    assert.equal(await cache.peekJson(`${ASSET}/bundle.json`), null);
    assert.equal(calls, 1);
    assert.equal(cache.summary().misses + cache.summary().bypassed, 1);
  } finally {
    globalThis.fetch = realFetch;
  }
});

function createMemoryOpfs() {
  const files = new Map();
  const pendingWrites = [];
  const makeFileHandle = (name) => ({
    async getFile() {
      const entry = files.get(name);
      if (!entry) throw new Error(`missing file: ${name}`);
      return {
        size: entry.data.byteLength,
        lastModified: entry.lastModified,
        async text() {
          return new TextDecoder().decode(entry.data);
        },
        async arrayBuffer() {
          return entry.data.slice(0).buffer;
        },
      };
    },
    async createWritable() {
      const chunks = [];
      let resolveWrite;
      const done = new Promise((resolve) => {
        resolveWrite = resolve;
      });
      pendingWrites.push(done);
      return {
        async write(data) {
          if (typeof data === "string") chunks.push(new TextEncoder().encode(data));
          else if (data instanceof ArrayBuffer) chunks.push(new Uint8Array(data.slice(0)));
          else chunks.push(new Uint8Array(data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength)));
        },
        async close() {
          const total = chunks.reduce((sum, part) => sum + part.byteLength, 0);
          const merged = new Uint8Array(total);
          let offset = 0;
          for (const part of chunks) {
            merged.set(part, offset);
            offset += part.byteLength;
          }
          files.set(name, { data: merged, lastModified: Date.now() });
          resolveWrite();
        },
      };
    },
  });

  const directory = {
    async getFileHandle(name, { create = false } = {}) {
      if (!files.has(name) && !create) throw new Error(`missing file: ${name}`);
      if (!files.has(name)) files.set(name, { data: new Uint8Array(0), lastModified: Date.now() });
      return makeFileHandle(name);
    },
    async removeEntry(name) {
      files.delete(name);
    },
    async *keys() {
      yield* files.keys();
    },
  };

  const root = {
    async getDirectoryHandle() {
      return directory;
    },
  };

  return {
    files,
    storage: { getDirectory: async () => root },
    async drain() {
      await new Promise((resolve) => setImmediate(resolve));
      while (pendingWrites.length) {
        const batch = pendingWrites.splice(0, pendingWrites.length);
        await Promise.all(batch);
        await new Promise((resolve) => setImmediate(resolve));
      }
    },
  };
}

function withFakeOpfs(fn) {
  const realFetch = globalThis.fetch;
  const realNavigator = Object.getOwnPropertyDescriptor(globalThis, "navigator");
  const realRequestIdleCallback = globalThis.requestIdleCallback;
  const opfs = createMemoryOpfs();
  Object.defineProperty(globalThis, "navigator", {
    configurable: true,
    value: { storage: opfs.storage },
  });
  globalThis.requestIdleCallback = () => 0;
  return Promise.resolve()
    .then(() => fn(opfs))
    .finally(() => {
      globalThis.fetch = realFetch;
      globalThis.requestIdleCallback = realRequestIdleCallback;
      if (realNavigator) Object.defineProperty(globalThis, "navigator", realNavigator);
      else delete globalThis.navigator;
    });
}

test("gzip-encoded response with compressed Content-Length is stored in OPFS and served on cache hit", () =>
  withFakeOpfs(async (opfs) => {
    const decoded = new Uint8Array(2000).map((_, idx) => idx % 251);
    let calls = 0;
    globalThis.fetch = async () => {
      calls += 1;
      return new Response(decoded, {
        status: 200,
        headers: {
          "content-encoding": "gzip",
          "content-length": "400",
          "x-prism-decoded-length": "2000",
        },
      });
    };

    const cache = new AssetCache();
    try {
      await cache.ready;
      assert.equal(cache.enabled, true);

      const url = `${ASSET}/design-bundle/viewer/models/components.glb`;
      const first = new Uint8Array(await cache.fetchBytes(url));
      await opfs.drain();
      assert.equal(calls, 1);
      assert.equal(first.byteLength, 2000);
      assert.deepEqual(first, decoded);
      assert.equal(cache.summary().files, 1);
      assert.equal(cache.summary().bytes, 2000);

      const second = new Uint8Array(await cache.fetchBytes(url));
      assert.equal(calls, 1, "subsequent fetchBytes must hit OPFS without calling fetch again");
      assert.deepEqual(second, decoded);
      assert.equal(cache.summary().hits, 1);
      assert.equal(cache.summary().misses, 1);
    } finally {
      clearTimeout(cache.flushTimer);
    }
  }));

test("other content encodings (br, zstd, deflate, uppercase, comma-separated) are cached while budget and empty checks use decoded bytes", () =>
  withFakeOpfs(async (opfs) => {
    const payload = new Uint8Array(500).fill(7);
    const encodings = ["br", "zstd", "deflate", " GZIP ", "identity, gzip", "gzip, br"];
    let calls = 0;
    globalThis.fetch = async (url) => {
      calls += 1;
      if (url.endsWith("/oversized.glb")) {
        return new Response(new Uint8Array(600), {
          status: 200,
          headers: { "content-encoding": "gzip", "content-length": "100", "x-prism-decoded-length": "600" },
        });
      }
      if (url.endsWith("/empty.glb")) {
        return new Response(new Uint8Array(0), {
          status: 200,
          headers: { "content-encoding": "gzip", "content-length": "20" },
        });
      }
      const enc = encodings[(calls - 1) % encodings.length];
      return new Response(payload, {
        status: 200,
        headers: { "content-encoding": enc, "content-length": "120", "x-prism-decoded-length": "500" },
      });
    };

    const cache = new AssetCache({ maxBytes: 550 });
    try {
      await cache.ready;
      for (const [idx, enc] of encodings.entries()) {
        await cache.fetchBytes(`${ASSET}/enc-${idx}-${enc.replace(/[^a-z0-9]/gi, "").toLowerCase()}.glb`);
      }
      await opfs.drain();
      assert.equal(cache.summary().files, encodings.length);

      await cache.fetchBytes(`${ASSET}/oversized.glb`);
      await cache.fetchBytes(`${ASSET}/empty.glb`);
      await opfs.drain();
      assert.equal(cache.summary().files, encodings.length, "oversized and empty decoded bodies must not be cached");
    } finally {
      clearTimeout(cache.flushTimer);
    }
  }));

test("truncated unencoded response is still rejected and not cached in OPFS", () =>
  withFakeOpfs(async (opfs) => {
    const truncated = new Uint8Array(1000).fill(42);
    let calls = 0;
    globalThis.fetch = async (url) => {
      calls += 1;
      const headers = url.endsWith("/identity-list.glb")
        ? { "content-encoding": "identity, identity", "content-length": "2000" }
        : url.endsWith("/identity.glb")
          ? { "content-encoding": "identity", "content-length": "2000" }
          : { "content-length": "2000" };
      return new Response(truncated, { status: 200, headers });
    };

    const cache = new AssetCache();
    try {
      await cache.ready;

      const urlPlain = `${ASSET}/design-bundle/viewer/models/plain.glb`;
      const first = new Uint8Array(await cache.fetchBytes(urlPlain));
      await opfs.drain();
      assert.equal(first.byteLength, 1000);
      assert.equal(cache.summary().files, 0, "truncated response without Content-Encoding must not be cached");

      await cache.fetchBytes(urlPlain);
      assert.equal(calls, 2, "truncated unencoded response must miss OPFS and re-fetch");

      const urlIdentity = `${ASSET}/design-bundle/viewer/models/identity.glb`;
      await cache.fetchBytes(urlIdentity);
      await opfs.drain();
      assert.equal(cache.summary().files, 0, "truncated response with Content-Encoding: identity must not be cached");

      const urlIdentityList = `${ASSET}/design-bundle/viewer/models/identity-list.glb`;
      await cache.fetchBytes(urlIdentityList);
      await opfs.drain();
      assert.equal(cache.summary().files, 0, "truncated response with Content-Encoding: identity, identity must not be cached");
    } finally {
      clearTimeout(cache.flushTimer);
    }
  }));

test("an encoded response that decodes short, or states no decoded size, is not cached in OPFS", () =>
  withFakeOpfs(async (opfs) => {
    let calls = 0;
    globalThis.fetch = async (url) => {
      calls += 1;
      const stated = url.endsWith("/short.glb") ? { "x-prism-decoded-length": "2000" } : {};
      return new Response(new Uint8Array(1000).fill(42), {
        status: 200,
        headers: { "content-encoding": "gzip", "content-length": "400", ...stated },
      });
    };

    const cache = new AssetCache();
    try {
      await cache.ready;
      for (const name of ["short", "unstated"]) {
        const url = `${ASSET}/design-bundle/viewer/models/${name}.glb`;
        await cache.fetchBytes(url);
        await opfs.drain();
        assert.equal(cache.summary().files, 0, name);
        await cache.fetchBytes(url);
      }
      assert.equal(calls, 4, "neither may be served from OPFS");
    } finally {
      clearTimeout(cache.flushTimer);
    }
  }));
