import assert from "node:assert/strict";
import test from "node:test";

import { farthestFirst, lastHit, movingFaces } from "./scene-renderer.js";

test("a click takes the last pass that left something: passes share a depth buffer, so it is the nearest", () => {
  assert.equal(lastHit([[7, 0], [0, 0], [3, 1], [0, 0]]), 2);
  assert.equal(lastHit([[0, 0], [0, 0]]), -1);
  assert.equal(lastHit([]), -1);
});

test("seen-through boards draw from the farthest to the nearest", () => {
  // Looking down +z from the origin: depth is z.
  const matrix = new Float32Array(16);
  matrix[11] = 1;
  const at = (name, z) => ({ name, occurrenceMatrices: [Object.assign(new Float32Array(16), { 14: z })] });
  assert.deepEqual(farthestFirst([at("near", 1), at("far", 9), at("middle", 4)], matrix).map((r) => r.name), ["far", "middle", "near"]);
  assert.deepEqual(farthestFirst([{ name: "empty" }, at("far", 9)], matrix).map((r) => r.name), ["far", "empty"]);
});

test("faint layers drawn while moving are shared out, and every board keeps one", () => {
  assert.ok(movingFaces(1) > movingFaces(4));
  assert.ok(movingFaces(4) * 4 <= movingFaces(1));
  assert.equal(movingFaces(500), 1);
});
