import assert from "node:assert/strict";
import test from "node:test";

import { lookAt, mat4Multiply, perspective } from "./math.js";
import { screenRect } from "./renderer.js";

const viewport = { x: 0, y: 0, width: 800, height: 600 };
const matrix = mat4Multiply(perspective(0.8, 800 / 600, 0.01, 10), lookAt([0, 0, 1], [0, 0, 0], [0, 1, 0]));

test("screenRect covers a box in front of the eye, grown by the margin", () => {
  const rect = screenRect([-0.01, -0.01, 0, 0.01, 0.01, 0], matrix, viewport, 0);
  assert.ok(rect.width > 0 && rect.width < 100, JSON.stringify(rect));
  assert.ok(Math.abs(rect.x + rect.width / 2 - 400) <= 1);
  const grown = screenRect([-0.01, -0.01, 0, 0.01, 0.01, 0], matrix, viewport, 10);
  assert.equal(grown.width, rect.width + 20);
});

test("screenRect is null off screen and the whole viewport behind the eye", () => {
  assert.equal(screenRect([5, 5, 0, 6, 6, 0], matrix, viewport, 0), null);
  assert.deepEqual(screenRect([-0.01, -0.01, 0.5, 0.01, 0.01, 2], matrix, viewport, 0), viewport);
});
