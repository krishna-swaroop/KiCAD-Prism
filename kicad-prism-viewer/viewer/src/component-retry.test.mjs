// IS-14: a failed components GLB is retried with bounded backoff, never every
// tier check, and stays failed after the cap.
import assert from "node:assert/strict";
import { describe, it, mock } from "node:test";

import {
    COMPONENT_MAX_FAILURES,
    componentPrefetchFits,
    componentRetryDelayMs,
    componentRetryDue,
    noteComponentFailure,
    runComponentLoad,
} from "./component-retry.js";

describe("componentRetryDelayMs", () => {
    it("backs off 2 s, 8 s, 32 s", () => {
        assert.equal(componentRetryDelayMs(1), 2000);
        assert.equal(componentRetryDelayMs(2), 8000);
        assert.equal(componentRetryDelayMs(3), 32000);
    });
});

describe("noteComponentFailure", () => {
    it("counts a first failure and schedules the first retry", () => {
        assert.deepEqual(noteComponentFailure(0, 1000), {
            failures: 1,
            retryAt: 3000,
        });
    });

    it("counts successive failures with growing backoff", () => {
        assert.deepEqual(noteComponentFailure(1, 1000), {
            failures: 2,
            retryAt: 9000,
        });
        assert.deepEqual(noteComponentFailure(2, 1000), {
            failures: 3,
            retryAt: 33000,
        });
    });
});

describe("componentRetryDue", () => {
    it("waits for the backoff to elapse", () => {
        assert.equal(componentRetryDue(2999, 1, 3000), false);
        assert.equal(componentRetryDue(3000, 1, 3000), true);
    });

    it("stays ineligible at and beyond the failure cap", () => {
        assert.equal(
            componentRetryDue(100000, COMPONENT_MAX_FAILURES, 33000),
            false,
        );
    });

    it("contains no retry before the first failure is recorded", () => {
        assert.equal(componentRetryDue(1000, 0, 0), true);
    });
});

describe("componentPrefetchFits", () => {
    it("settles: components evicted over budget are not loaded again into the room they left", () => {
        const budget = 1000;
        const others = 700;
        const parts = 400;
        assert.equal(componentPrefetchFits(others, budget, 0), true);
        // Loaded they were over budget; evicted, their room alone must not bring them back.
        assert.ok(others + parts > budget);
        assert.equal(componentPrefetchFits(others, budget, parts), false);
        assert.equal(componentPrefetchFits(400, budget, parts), true);
    });
});

describe("the GLTF decode pool", () => {
    it("drops a worker that timed out, so the retry gets another", async () => {
        const workers = [];
        globalThis.Worker = class {
            constructor() { workers.push(this); }
            postMessage(message) { if (this !== workers[0]) this.onmessage({ data: { id: message.id, draws: "ok" } }); }
            terminate() { this.terminated = true; }
        };
        mock.timers.enable({ apis: ["setTimeout"] });
        try {
            const { decodeComponentGlbBytes, terminateGltfDecodeWorker } = await import("./gltf-decode-client.js");
            const hung = decodeComponentGlbBytes(new Uint8Array(4));
            mock.timers.tick(60_000);
            await assert.rejects(hung, /timed out/);
            assert.equal(workers[0].terminated, true);
            assert.equal((await decodeComponentGlbBytes(new Uint8Array(4))).draws, "ok");
            terminateGltfDecodeWorker();
        } finally {
            mock.timers.reset();
            delete globalThis.Worker;
        }
    });
});

describe("runComponentLoad cancellation across board unload/reload (Finding C)", () => {
    const makeBoard = () => ({
        abort: new AbortController(),
        renderer: { id: 1, disposed: false, entries: [] },
        scene: { componentTier: "idle", componentFailures: 0, componentRetryAt: 0, componentEntries: [] },
    });

    it("does not clobber a reloaded board's tier or draw parts twice when an older decode or upload finishes late", async () => {
        // Order 1: old load aborted during decode, board reloads with a new renderer and starts a second load.
        const b = makeBoard();
        let resolveFirstDecode;
        let resolveSecondDecode;
        const firstLoad = runComponentLoad({
            b,
            path: "/parts.glb",
            isSessionActive: () => true,
            decode: () => new Promise((r) => { resolveFirstDecode = r; }),
            awaitUploadBudget: async () => {},
            applyDecoded: (d, r) => { r.entries.push(d); b.scene.componentEntries = [d]; },
        });
        // Unload board (abort old signal, drop renderer, reset tier) then reload with new renderer & signal.
        b.abort.abort();
        b.renderer.disposed = true;
        b.renderer = null;
        b.scene.componentTier = "idle";
        b.abort = new AbortController();
        const r2 = { id: 2, disposed: false, entries: [] };
        b.renderer = r2;
        const secondLoad = runComponentLoad({
            b,
            path: "/parts.glb",
            isSessionActive: () => true,
            decode: () => new Promise((r) => { resolveSecondDecode = r; }),
            awaitUploadBudget: async () => {},
            applyDecoded: (d, r) => { r.entries.push(d); b.scene.componentEntries = [d]; },
        });
        assert.equal(b.scene.componentTier, "loading");
        // First (stale) decode finishes while second load is in flight: must NOT reset tier to "idle"!
        resolveFirstDecode("stale-parts");
        await firstLoad;
        assert.equal(b.scene.componentTier, "loading", "stale aborted load must not clobber new load's tier");
        assert.equal(r2.entries.length, 0, "stale load must not draw onto new renderer");
        resolveSecondDecode("fresh-parts");
        await secondLoad;
        assert.equal(b.scene.componentTier, "loaded");
        assert.deepEqual(r2.entries, ["fresh-parts"]);

        // Order 2: old load already passed decode and is waiting in uploadBudget when board unloads & reloads.
        const b2 = makeBoard();
        let releaseFirstBudget;
        const staleBudgetLoad = runComponentLoad({
            b: b2,
            path: "/parts.glb",
            isSessionActive: () => true,
            decode: async () => "stale-budget-parts",
            awaitUploadBudget: () => new Promise((r) => { releaseFirstBudget = r; }),
            applyDecoded: (d, r) => { r.entries.push(d); b2.scene.componentEntries = [d]; },
        });
        await new Promise((r) => setTimeout(r, 5));
        b2.abort.abort();
        b2.renderer.disposed = true;
        b2.renderer = null;
        b2.scene.componentTier = "idle";
        b2.abort = new AbortController();
        const r3 = { id: 3, disposed: false, entries: [] };
        b2.renderer = r3;
        await runComponentLoad({
            b: b2,
            path: "/parts.glb",
            isSessionActive: () => true,
            decode: async () => "fresh-parts-2",
            awaitUploadBudget: async () => {},
            applyDecoded: (d, r) => { r.entries.push(d); b2.scene.componentEntries = [d]; },
        });
        releaseFirstBudget();
        await staleBudgetLoad;
        assert.deepEqual(r3.entries, ["fresh-parts-2"], "stale uploadBudget load must not draw parts twice on new renderer");
    });
});
