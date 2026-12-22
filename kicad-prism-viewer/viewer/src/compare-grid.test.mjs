import assert from "node:assert/strict";
import test from "node:test";
import { compareGrid } from "./compare-grid.js";

const WIDE = 16 / 9;
const shape = (...args) => {
  const { columns, rows } = compareGrid(...args);
  return `${columns}x${rows}`;
};

test("six square layers on a wide screen are 3 + 3, four stay 2 + 2", () => {
  assert.equal(shape(6, WIDE, 0.1, 0.1), "3x2");
  assert.equal(shape(4, WIDE, 0.1, 0.1), "2x2");
});

test("the grid follows the board's shape and the viewport's", () => {
  assert.equal(shape(1, WIDE, 0.1, 0.1), "1x1");
  assert.equal(shape(0, WIDE, 0.1, 0.1), "1x1");
  assert.equal(shape(2, WIDE, 0.1, 0.1), "2x1");
  assert.equal(shape(2, 0.5, 0.1, 0.1), "1x2");
  assert.equal(shape(4, WIDE, 0.3, 0.02), "1x4", "a strip stacks");
  assert.equal(shape(4, WIDE, 0.02, 0.3), "4x1", "a tall board goes side by side");
  assert.equal(shape(6, 0.5, 0.1, 0.1), "2x3", "a narrow viewport");
});

test("no other column count shows the layers larger, and every layer fits", () => {
  for (const count of [1, 2, 3, 5, 6, 7, 8, 10, 12, 16, 32]) {
    for (const aspect of [0.3, 0.6, 1, WIDE, 3.5]) {
      for (const [width, height] of [[0.1, 0.1], [0.3, 0.02], [0.02, 0.3]]) {
        const grid = compareGrid(count, aspect, width, height);
        assert.ok(grid.columns * grid.rows >= count);
        const extent = (columns) => {
          const rows = Math.ceil(count / columns);
          return Math.max((rows - 1) * grid.pitchY + height, ((columns - 1) * grid.pitchX + width) / aspect);
        };
        assert.ok(grid.scale >= extent(grid.columns), "the whole grid is in view");
        for (let columns = 1; columns <= count; columns += 1) {
          assert.ok(extent(grid.columns) <= extent(columns) * (1 + 1e-5), `${count} layers, ${columns} columns`);
        }
      }
    }
  }
});

test("equal previews take the fuller grid", () => {
  // Two rows of a square board fill a very wide screen's height with 3 or 4 columns alike.
  assert.equal(shape(6, 2.05, 0.1, 0.1), "3x2");
  assert.equal(shape(4, 1.9, 0.1, 0.1), "2x2");
});
