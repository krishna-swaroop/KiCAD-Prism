import assert from "node:assert/strict";
import test from "node:test";

import { componentDraws } from "./component-models.js";
import {
  dominantMaterialColor,
  extractComponentBoxes,
  isHeroBounds,
  packProxyBoxes,
} from "./component-proxy.js";

test("isHeroBounds separates tall/large hero components from small SMD passives", () => {
  // 0603 resistor: 1.6mm x 0.8mm x 0.45mm
  assert.equal(isHeroBounds([0, 0, 0, 0.0016, 0.0008, 0.00045]), false);
  // Tall pin header: 2.54mm x 10mm x 8.5mm
  assert.equal(isHeroBounds([0, 0, 0, 0.00254, 0.01, 0.0085]), true);
  // Large flat BGA / QFP IC: 12mm x 12mm x 1.2mm
  assert.equal(isHeroBounds([0, 0, 0, 0.012, 0.012, 0.0012]), true);
});

test("dominantMaterialColor prefers non-metallic body colour over metallic pins", () => {
  const color = dominantMaterialColor([
    { material: { baseColor: [0.85, 0.85, 0.85, 1], metallic: 0.9 }, weight: 120 },
    { material: { baseColor: [0.1, 0.1, 0.12, 1], metallic: 0.05 }, weight: 80 },
  ]);
  assert.deepEqual(color, [0.1, 0.1, 0.12, 1]);
});

test("extractComponentBoxes merges multi-primitive instances and tags hero/passive consistently", () => {
  const smallBounds = [0, 0, 0, 0.0016, 0.0008, 0.0005];
  const tallBounds = [0.02, 0.01, 0, 0.03, 0.02, 0.009];
  const passivePlacements = [0, 1, 2, 3].map((i) => ({
    node: i,
    designator: `R${i + 1}`,
    featureId: 100 + i,
    bounds: [i * 0.003, 0, 0, i * 0.003 + 0.0016, 0.0008, 0.0005],
  }));
  const models = [
    // Instanced (>=4) small resistor: body + metallic end caps
    {
      primitive: { bounds: smallBounds, indices: new Uint16Array(60), material: { baseColor: [0.12, 0.12, 0.14, 1], metallic: 0 } },
      placements: passivePlacements,
    },
    {
      primitive: { bounds: smallBounds, indices: new Uint16Array(90), material: { baseColor: [0.8, 0.8, 0.82, 1], metallic: 0.9 } },
      placements: passivePlacements,
    },
    // Unique baked tall connector (<4)
    {
      primitive: { bounds: tallBounds, indices: new Uint16Array(300), material: { baseColor: [0.9, 0.88, 0.8, 1], metallic: 0 } },
      placements: [{ node: 10, designator: "J1", featureId: 200, bounds: tallBounds }],
    },
  ];
  const boxes = extractComponentBoxes(models, 4);
  assert.equal(boxes.length, 5);
  const passives = boxes.filter((b) => !b.hero);
  const heroes = boxes.filter((b) => b.hero);
  assert.equal(passives.length, 4);
  assert.equal(heroes.length, 1);
  assert.deepEqual(passives[0].color, [0.12, 0.12, 0.14, 1]);
  assert.deepEqual(heroes[0].color, [0.9, 0.88, 0.8, 1]);
  assert.equal(heroes[0].featureId, 200);
});

test("packProxyBoxes orders passive boxes before hero boxes for single-draw slice selection", () => {
  const packed = packProxyBoxes([
    { bounds: [0, 0, 0, 0.01, 0.01, 0.01], color: [0.9, 0.1, 0.1, 1], featureId: 1, hero: true },
    { bounds: [0, 0, 0, 0.001, 0.001, 0.001], color: [0.1, 0.1, 0.1, 1], featureId: 2, hero: false },
    { bounds: [0.002, 0, 0, 0.003, 0.001, 0.001], color: [0.2, 0.2, 0.2, 1], featureId: 3, hero: false },
  ]);
  assert.equal(packed.passiveCount, 2);
  assert.equal(packed.heroCount, 1);
  assert.equal(packed.passiveIndexCount, 72);
  assert.equal(packed.totalIndexCount, 108);
  assert.equal(packed.indexFormat, "uint16");
});

test("multi-material repeated hero part keeps all sub-meshes hero in both componentDraws and extractComponentBoxes", () => {
  const mkPrimitive = (bounds, color) => ({
    position: new Float32Array([bounds[0], bounds[1], bounds[2], bounds[3], bounds[4], bounds[5], bounds[0], bounds[4], bounds[5]]),
    normal: new Float32Array([0, 0, 1, 0, 0, 1, 0, 0, 1]),
    netId: new Uint32Array([0, 0, 0]),
    objectFeatureId: new Uint32Array([0, 0, 0]),
    indices: new Uint16Array([0, 1, 2]),
    material: { baseColor: color, metallic: 0 },
    bounds,
  });
  const placements = [0, 1, 2, 3].map((i) => ({
    node: i,
    designator: `J${i + 1}`,
    featureId: 10 + i,
    rows: [1, 0, 0, i * 0.02, 0, 1, 0, 0, 0, 0, 1, 0],
    bounds: [i * 0.02, 0, 0, i * 0.02 + 0.01, 0.01, 0.008],
  }));
  const smallPinPlacements = placements.map((p) => ({
    ...p,
    bounds: [p.bounds[0], 0, 0, p.bounds[0] + 0.0005, 0.0005, 0.001],
  }));
  const models = [
    // Large plastic connector housing (tall hero)
    { primitive: mkPrimitive([0, 0, 0, 0.01, 0.01, 0.008], [0.1, 0.1, 0.1, 1]), placements },
    // Small metal latch/pin on the exact same component instance (small sub-mesh)
    { primitive: mkPrimitive([0, 0, 0, 0.0005, 0.0005, 0.001], [0.85, 0.85, 0.85, 1]), placements: smallPinPlacements },
  ];
  const draws = componentDraws(models, 4);
  assert.equal(draws.instanced.length, 2);
  assert.ok(draws.instanced.every((d) => d.tier === "hero"), "small sub-mesh of hero part stays hero");
  const boxes = extractComponentBoxes(models, 4);
  assert.equal(boxes.length, 4);
  assert.ok(boxes.every((b) => b.hero === true));
});
