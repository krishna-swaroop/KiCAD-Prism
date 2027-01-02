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

test("pause holds queued designs until resume, and cancel drops waiting loads", async () => {
  const queue = new LoadQueue(2);
  const started = [];
  queue.pause();
  const p1 = queue.run("a", async () => { started.push("a"); });
  const p2 = queue.run("b", async () => { started.push("b"); });
  await tick();
  assert.deepEqual(started, []);
  queue.resume();
  await Promise.all([p1, p2]);
  assert.deepEqual(started, ["a", "b"]);

  const gate1 = later();
  const gate2 = later();
  const r1 = queue.run("c", async () => { started.push("c"); await gate1.promise; });
  const r2 = queue.run("d", async () => { started.push("d"); await gate2.promise; });
  const p3 = queue.run("e", async () => { started.push("e"); });
  await tick();
  queue.cancel();
  gate1.open();
  gate2.open();
  await Promise.all([r1, r2, p3]);
  assert.ok(!started.includes("e"), "cancelled queued work must not start");
});
