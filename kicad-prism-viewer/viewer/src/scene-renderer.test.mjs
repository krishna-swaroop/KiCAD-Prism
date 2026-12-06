import assert from "node:assert/strict";
import test from "node:test";

import { copperBoards, haloRuns } from "./scene-renderer.js";

test("copper goes to the largest boards on screen while it fits the budget", () => {
  const boards = [
    { key: "small", size: 80, weight: 3 },
    { key: "big", size: 400, weight: 5 },
    { key: "mid", size: 200, weight: 4 },
    { key: "tiny", size: 20, weight: 1 },
  ];
  // big (5) fits, mid (5 + 4) does not, small (5 + 3) fits, tiny would make 9.
  assert.deepEqual([...copperBoards(boards, 8)].sort(), ["big", "small"]);
  assert.deepEqual([...copperBoards(boards, 100)].sort(), ["big", "mid", "small", "tiny"]);
});

test("the largest board keeps its copper even over the budget", () => {
  assert.deepEqual([...copperBoards([{ key: "a", size: 10, weight: 50 }, { key: "b", size: 300, weight: 90 }], 10)], ["b"]);
  assert.equal(copperBoards([], 10).size, 0);
});

test("a board's halo runs only in X-ray, on a drawn single-copy analytic board", () => {
  const board = { analytic: {}, stencil: true, occurrenceMatrices: [[1]] };
  const on = { highlight: true, xray: true };
  assert.equal(haloRuns(board, on), true);
  assert.equal(haloRuns(board, { ...on, xray: false }), false);
  assert.equal(haloRuns(board, { ...on, bodyOnly: true }), false);
  assert.equal(haloRuns({ ...board, analytic: null }, on), false);
  assert.equal(haloRuns({ ...board, occurrenceMatrices: [[1], [2]] }, on), false);
  assert.equal(haloRuns(board, undefined), false);
});
