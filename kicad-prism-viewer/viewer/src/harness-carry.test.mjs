import assert from "node:assert/strict";
import test from "node:test";

import { carryHarnesses, moveDeltas } from "./harness-carry.js";

const I = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
const at = (x, y, z) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1];
const base = { occurrences: [{ path: "fan", worldMatrix: at(20, 0, 0) }, { path: "board", worldMatrix: I }] };
const harnesses = [{ harness: "H", segments: [{ id: "b1", samplesMm: [0, 0, 0, 10, 0, 0, 20, 0, 0], ends: ["board", "fan"] }],
  handles: [] }];

test("only the occurrences that moved have a delta", () => {
  const shown = { occurrences: [{ path: "fan", worldMatrix: at(20, 0, 10) }, { path: "board", worldMatrix: I }] };
  const deltas = moveDeltas(base, shown);
  assert.deepEqual([...deltas.keys()], ["fan"]);
  assert.deepEqual(deltas.get("fan").slice(12, 15), [0, 0, 10]);
  assert.equal(moveDeltas(base, base).size, 0);
});

test("a moved body carries its tube end and the tube eases back to the fixed end", () => {
  const [entry] = carryHarnesses(harnesses, new Map([["fan", at(0, 0, 10)]]));
  const samples = entry.segments[0].samplesMm;
  assert.deepEqual(samples.slice(6), [20, 0, 10]);
  assert.deepEqual(samples.slice(0, 3), [0, 0, 0]);
  assert.ok(samples[5] > 0 && samples[5] < 10);
});

test("both ends on one moving group move the tube rigidly; waypoints hold the run between them", () => {
  const both = carryHarnesses(harnesses, new Map([["fan", at(0, 5, 0)], ["board", at(0, 5, 0)]]));
  assert.deepEqual(both[0].segments[0].samplesMm, [0, 5, 0, 10, 5, 0, 20, 5, 0]);
  const pinned = [{ ...harnesses[0], handles: [{ id: "b1:0", kind: "waypoint", positionMm: [10, 0, 0] }] }];
  const [entry] = carryHarnesses(pinned, new Map([["fan", at(0, 0, 10)]]));
  assert.deepEqual(entry.segments[0].samplesMm.slice(0, 6), [0, 0, 0, 10, 0, 0]);
  assert.equal(carryHarnesses(harnesses, new Map()), harnesses);
});
