import assert from "node:assert/strict";
import test from "node:test";
import { BATCH_WORDS, COVER_WORDS, SHAPE_WORDS } from "./analytic-shaders.js";
import { holeCentres, netLayerIndex } from "./net-layers.js";

// Operation index -> net id.
const NETS = [0, 1, 2, 3, 4];
const HOLES = holeCentres(new Float32Array([10, 10, 0, 20, 20, 0]), 3);

/** A lowered slice of shapes `[operation, x, y]` (the first `subtractShapes` drill) and regions `[operation, subtract]`. */
function lowered(shapes, { subtractShapes = 0, regions = [] } = {}) {
  const words = new Uint32Array(shapes.length * SHAPE_WORDS);
  const floats = new Float32Array(words.buffer);
  shapes.forEach(([operation, x, y], index) => {
    words[index * SHAPE_WORDS + 1] = operation;
    floats.set([x, y], index * SHAPE_WORDS + 8);
  });
  const covers = new Uint32Array(regions.length * COVER_WORDS);
  const batches = new Uint32Array(regions.length * BATCH_WORDS);
  regions.forEach(([operation, subtract], index) => {
    covers[index * COVER_WORDS] = operation;
    batches.set([subtract ? 1 : 0, 0, 0, index, 1], index * BATCH_WORDS);
  });
  return { shapes: words, covers, batches, subtractShapes };
}

const layersOf = (index, net) => [...(index.get(net) || [])].sort((a, b) => a - b);

test("a net's layers are those it runs on, not every layer its vias cross", () => {
  const via = [1, 10, 10];
  const index = netLayerIndex([
    { role: "copper", layerId: 1, lowered: lowered([via, via, [1, 5, 5]], { subtractShapes: 1 }) },
    { role: "copper", layerId: 2, lowered: lowered([via, via], { subtractShapes: 1 }) },
    { role: "copper", layerId: 3, lowered: lowered([via, via], { subtractShapes: 1, regions: [[1, false]] }) },
    { role: "mask", layerId: 9, lowered: lowered([[1, 5, 5]]) },
  ], NETS, HOLES);
  assert.deepEqual(layersOf(index, 1), [1, 3]);
});

test("a net of nothing but plated holes keeps the layers with their lands", () => {
  const index = netLayerIndex([
    { role: "copper", layerId: 1, lowered: lowered([[2, 20, 20], [2, 20, 20]], { subtractShapes: 1 }) },
    // Its unused land is removed here: only the drill is left.
    { role: "copper", layerId: 2, lowered: lowered([[2, 20, 20]], { subtractShapes: 1 }) },
    { role: "copper", layerId: 3, lowered: lowered([[2, 20, 20]]) },
  ], NETS, HOLES);
  assert.deepEqual(layersOf(index, 2), [1, 3]);
});

test("a cut-out is not copper, and an unknown net has no layers", () => {
  const index = netLayerIndex([{ role: "copper", layerId: 1, lowered: lowered([[0, 1, 1]], { regions: [[3, true]] }) }], NETS, HOLES);
  assert.deepEqual(layersOf(index, 3), []);
  assert.deepEqual(layersOf(index, 4), []);
  assert.equal(index.size, 0);
});
