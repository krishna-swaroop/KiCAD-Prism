import assert from "node:assert/strict";
import test from "node:test";

import { LoadQueue } from "./load-queue.js";

const tick = () => new Promise((resolve) => setImmediate(resolve));
const later = () => { let open; const promise = new Promise((resolve) => { open = resolve; }); return { promise, open }; };

test("designs load a few at a time, and a copy once its design is in the cache", async () => {
  const queue = new LoadQueue(2);
  const started = [];
  const gates = {};
  const load = (name, design, stored) => queue.run(design, async () => { started.push(name); gates[name] = later(); await gates[name].promise; return { stored }; });
  const stored = later();
  void load("a1", "a", stored.promise);
  void load("a2", "a");
  void load("b", "b");
  void load("c", "c");
  await tick();
  assert.deepEqual(started, ["a1", "b"], "the copy lets another design past");
  gates.a1.open();
  await tick();
  assert.deepEqual(started, ["a1", "b", "c"], "loaded, but not stored yet");
  gates.b.open();
  await tick();
  assert.equal(started.length, 3);
  stored.open();
  await tick();
  assert.deepEqual(started, ["a1", "b", "c", "a2"]);
});

test("a load that fails says so and holds nothing up", async () => {
  const queue = new LoadQueue(1);
  await assert.rejects(queue.run("a", async () => { throw new Error("gone"); }), /gone/);
  let ran = false;
  await queue.run("a", async () => { ran = true; return { stored: Promise.reject(new Error("not stored")) }; });
  assert.ok(ran);
  await tick();
  await queue.run("a", async () => undefined);
});
