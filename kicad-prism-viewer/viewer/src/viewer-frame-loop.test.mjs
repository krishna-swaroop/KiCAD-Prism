import assert from "node:assert/strict";
import test from "node:test";

import { createViewerFrameLoop } from "./viewer-frame-loop.js";

function makeFakeRaf() {
  let nextId = 1;
  const queued = new Map();
  const canceled = [];
  let requested = 0;

  return {
    get pendingCount() {
      return queued.size;
    },
    get requested() {
      return requested;
    },
    canceled,
    requestFrame(callback) {
      requested += 1;
      const id = nextId++;
      queued.set(id, callback);
      return id;
    },
    cancelFrame(id) {
      canceled.push(id);
      queued.delete(id);
    },
    flushNext(timestamp) {
      const first = queued.entries().next();
      if (first.done) return false;
      const [id, callback] = first.value;
      queued.delete(id);
      callback(timestamp);
      return true;
    },
  };
}

test("hidden viewer stops scheduling rAF after initial frame and wakes cleanly with invalidation", () => {
  const raf = makeFakeRaf();
  let currentToken = 1;
  let active = true;
  let hasInitialFrame = false;
  let invalidated = [];
  let rendered = 0;
  let clock = 100;

  const loop = createViewerFrameLoop({
    isCurrent: (token) => token === currentToken,
    isActive: () => active,
    invalidate: (ts) => invalidated.push(ts),
    requestFrame: raf.requestFrame,
    cancelFrame: raf.cancelFrame,
    now: () => clock,
    onFrame(_ts, token) {
      if (loop.shouldPause(hasInitialFrame)) return;
      hasInitialFrame = true;
      rendered += 1;
      loop.schedule(token);
    },
  });

  // Active: schedules continuously with at most one queued callback.
  assert.equal(loop.schedule(1), true);
  assert.equal(loop.schedule(1), false);
  assert.equal(raf.pendingCount, 1);
  assert.equal(raf.flushNext(116), true);
  assert.equal(rendered, 1);
  assert.equal(raf.pendingCount, 1);

  // Hide: next frame sees !active && hasInitialFrame and stops scheduling.
  active = false;
  assert.equal(raf.flushNext(132), true);
  assert.equal(rendered, 1);
  assert.equal(raf.pendingCount, 0);
  assert.equal(loop.pending, false);

  // Calling wake while still hidden does nothing.
  assert.equal(loop.wake(1), false);
  assert.equal(raf.pendingCount, 0);
  assert.equal(invalidated.length, 0);

  // Become active again: wakes once, invalidates with current clock, and resumes rendering.
  clock = 2500;
  active = true;
  assert.equal(loop.wake(1), true);
  assert.deepEqual(invalidated, [2500]);
  assert.equal(raf.pendingCount, 1);
  assert.equal(loop.pending, true);

  // Duplicate wake while already queued still only keeps one rAF pending.
  assert.equal(loop.wake(1), true);
  assert.equal(raf.pendingCount, 1);

  assert.equal(raf.flushNext(2516), true);
  assert.equal(rendered, 2);
  assert.equal(raf.pendingCount, 1);

  // Stale token cannot wake or schedule.
  currentToken = 2;
  loop.cancel();
  assert.equal(loop.pending, false);
  assert.equal(loop.wake(1), false);
  assert.equal(loop.schedule(1), false);
  assert.equal(raf.pendingCount, 0);
});

test("initial frame still runs when mounted hidden, then stops scheduling", () => {
  const raf = makeFakeRaf();
  let hasInitialFrame = false;
  let rendered = 0;

  const loop = createViewerFrameLoop({
    isCurrent: () => true,
    isActive: () => false,
    requestFrame: raf.requestFrame,
    cancelFrame: raf.cancelFrame,
    onFrame(_ts, token) {
      if (loop.shouldPause(hasInitialFrame)) return;
      hasInitialFrame = true;
      rendered += 1;
      loop.schedule(token);
    },
  });

  loop.schedule(1);
  raf.flushNext(16);
  assert.equal(rendered, 1, "initial frame renders once even when hidden");
  assert.equal(raf.pendingCount, 1);

  raf.flushNext(32);
  assert.equal(rendered, 1, "subsequent frame pauses while still hidden");
  assert.equal(raf.pendingCount, 0);
});
