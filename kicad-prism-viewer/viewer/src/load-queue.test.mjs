import assert from "node:assert/strict";
import test from "node:test";

import { LoadQueue } from "./load-queue.js";

const tick = () => new Promise((resolve) => setImmediate(resolve));
const later = () => { let open; const promise = new Promise((resolve) => { open = resolve; }); return { promise, open }; };

test("designs load a few at a time, and a copy after its design", async () => {
  const queue = new LoadQueue(2);
  const started = [];
  const gates = {};
  const load = (name, design) => queue.run(design, async () => { started.push(name); gates[name] = later(); await gates[name].promise; });
  void load("a1", "a");
  void load("a2", "a");
  void load("b", "b");
  void load("c", "c");
  await tick();
  assert.deepEqual(started, ["a1", "b"], "the copy lets another design past");
  gates.a1.open();
  await tick();
  assert.deepEqual(started, ["a1", "b", "a2"], "its copy is next in line");
  gates.b.open();
  await tick();
  assert.deepEqual(started, ["a1", "b", "a2", "c"]);
});

test("a load that fails says so and holds nothing up", async () => {
  const queue = new LoadQueue(1);
  await assert.rejects(queue.run("a", async () => { throw new Error("gone"); }), /gone/);
  let ran = false;
  await queue.run("a", async () => { ran = true; });
  assert.ok(ran);
});
