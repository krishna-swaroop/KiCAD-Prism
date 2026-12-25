import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { viaOperations } from "./analytic-board.js";
import { BARREL_FLAGS, BARREL_FLOATS, BARREL_WORDS, loadAnalyticWasm, openAnalyticPack, planBarrels } from "./analytic-pack.js";
import { ANALYTIC_OPERATION_FEATURES, analyticSceneManifest } from "./analytic-scene.js";
import { BARREL_INSTANCE_BYTES, BARREL_VIA } from "./analytic-shaders.js";
import { analyticBarrelViaRecords, collectStackupViaData } from "./stackup-vias.js";

const layers = [
  { id: 0, name: "F.Cu" },
  { id: 1, name: "In1.Cu" },
  { id: 2, name: "In2.Cu" },
  { id: 31, name: "B.Cu" },
];

test("classifies through, blind, and buried via spans", () => {
  const result = collectStackupViaData(layers, [
    { id: 1, layerIds: [0, 1, 2, 31] },
    { id: 2, layerIds: [0, 1] },
    { id: 3, layerIds: [1, 2] },
  ]);

  assert.deepEqual(result.counts, { thru: 1, blind: 1, buried: 1 });
  assert.deepEqual(
    result.spans.map(({ startName, endName, type }) => ({ startName, endName, type })),
    [
      { startName: "F.Cu", endName: "B.Cu", type: "thru" },
      { startName: "F.Cu", endName: "In1.Cu", type: "blind" },
      { startName: "In1.Cu", endName: "In2.Cu", type: "buried" },
    ],
  );
});

test("accepts endpoint-only and layer-mask via records including layer id zero", () => {
  const result = collectStackupViaData(layers, [
    { id: 1, startLayerId: 0, endLayerId: 1 },
    { id: 2, layerMask: String((1n << 1n) | (1n << 2n)) },
  ]);

  assert.deepEqual(result.counts, { thru: 0, blind: 1, buried: 1 });
});

test("deduplicates manifest barrels and semantic features by feature id", () => {
  const result = collectStackupViaData(layers, [
    { objectFeatureId: 42, layerIds: [0, 31] },
    { id: 42, layerIds: [0, 31] },
    { id: 43, layerIds: [0, 31] },
  ]);

  assert.deepEqual(result.counts, { thru: 2, blind: 0, buried: 0 });
  assert.equal(result.spans[0].count, 2);
});

test("layerless feature entries do not mask later valid barrel records with the same id", () => {
  const opFeatureId = ANALYTIC_OPERATION_FEATURES + 7;
  const result = collectStackupViaData(layers, [
    { id: opFeatureId, kind: "via", netId: 1, bounds: null },
    { objectFeatureId: opFeatureId, kind: "via", startLayerId: 0, endLayerId: 31, layerIds: [0, 1, 2, 31] },
  ]);

  assert.deepEqual(result.counts, { thru: 1, blind: 0, buried: 0 });
});

test("classifies analytic pack barrel words into thru, blind, and buried vias while skipping pads and unplated holes", () => {
  const header = {
    stack: {
      slices: [
        { key: "mask.front", kicad_layer: "F.Mask", order: 0, role: "solder_mask", side: "front" },
        { key: "copper.front", kicad_layer: "F.Cu", order: 1, role: "conductor" },
        { key: "dielectric.1", kicad_layer: "dielectric 1", order: 2, role: "dielectric" },
        { key: "copper.in1", kicad_layer: "In1.Cu", order: 3, role: "conductor" },
        { key: "dielectric.2", kicad_layer: "dielectric 2", order: 4, role: "dielectric" },
        { key: "copper.in2", kicad_layer: "In2.Cu", order: 5, role: "conductor" },
        { key: "dielectric.3", kicad_layer: "dielectric 3", order: 6, role: "dielectric" },
        { key: "copper.back", kicad_layer: "B.Cu", order: 7, role: "conductor" },
      ],
    },
  };
  const analyticCopper = [
    { id: 2, name: "F.Cu", sliceKey: "copper.front" },
    { id: 4, name: "In1.Cu", sliceKey: "copper.in1" },
    { id: 6, name: "In2.Cu", sliceKey: "copper.in2" },
    { id: 8, name: "B.Cu", sliceKey: "copper.back" },
  ];
  const NONE = 0xffffffff;
  const entries = [
    // Thru via (F.Cu -> B.Cu)
    [10, 1, 7, NONE, NONE, 0, 0, 0],
    // Reversed & backdrilled thru via (B.Cu -> F.Cu, backdrilled through In2.Cu)
    [11, 7, 1, NONE, 5, 0, 0, 0],
    // Blind via from top (F.Cu -> In1.Cu)
    [12, 1, 3, NONE, NONE, 0, 0, 0],
    // Blind via from bottom (In2.Cu -> B.Cu)
    [13, 5, 7, NONE, NONE, 0, 0, 0],
    // Buried via (In1.Cu -> In2.Cu)
    [14, 3, 5, NONE, NONE, 0, 0, 0],
    // Plated THT pad (not in viaOperationIds)
    [15, 1, 7, NONE, NONE, 0, 0, 0],
    // Unplated mounting hole (even if accidentally listed)
    [16, 1, 7, NONE, NONE, BARREL_FLAGS.unplated, 0, 0],
  ];
  const barrelWords = new Uint32Array(entries.flat());
  const viaOperationIds = new Set([10, 11, 12, 13, 14, 16]);

  const records = analyticBarrelViaRecords(
    { pack: { header }, barrelWords, viaOperationIds },
    analyticCopper,
  );
  const result = collectStackupViaData(analyticCopper, records);

  assert.deepEqual(result.counts, { thru: 2, blind: 2, buried: 1 });
  assert.deepEqual(
    result.spans.map(({ startName, endName, type, count }) => ({ startName, endName, type, count })),
    [
      { startName: "F.Cu", endName: "B.Cu", type: "thru", count: 2 },
      { startName: "F.Cu", endName: "In1.Cu", type: "blind", count: 1 },
      { startName: "In2.Cu", endName: "B.Cu", type: "blind", count: 1 },
      { startName: "In1.Cu", endName: "In2.Cu", type: "buried", count: 1 },
    ],
  );
});

test("classifies planned GPU barrel instances flagged with BARREL_VIA", () => {
  const header = {
    stack: {
      slices: [
        { key: "copper.front", kicad_layer: "F.Cu", order: 0, role: "conductor", thickness_nm: 35000 },
        { key: "copper.in1", kicad_layer: "In1.Cu", order: 2, role: "conductor", thickness_nm: 15000 },
        { key: "copper.in2", kicad_layer: "In2.Cu", order: 4, role: "conductor", thickness_nm: 15000 },
        { key: "copper.back", kicad_layer: "B.Cu", order: 6, role: "conductor", thickness_nm: 35000 },
      ],
    },
  };
  const slices = [
    { key: "copper.front", layerId: 10, z: 0.0016, bottom: false },
    { key: "copper.in1", layerId: 20, z: 0.0011, bottom: false },
    { key: "copper.in2", layerId: 30, z: 0.0005, bottom: false },
    { key: "copper.back", layerId: 40, z: 0, bottom: true },
  ];
  const copper = [
    { id: 10, name: "F.Cu" },
    { id: 20, name: "In1.Cu" },
    { id: 30, name: "In2.Cu" },
    { id: 40, name: "B.Cu" },
  ];
  const NONE = 0xffffffff;
  const floats = new Float32Array(4 * BARREL_FLOATS);
  const words = new Uint32Array(4 * BARREL_WORDS);
  // Op 1: thru via, Op 2: blind via, Op 3: buried via, Op 4: pad (not marked BARREL_VIA)
  words.set([1, 0, 6, NONE, NONE, 0, 0, 0], 0);
  words.set([2, 0, 2, NONE, NONE, 0, 0, 0], BARREL_WORDS);
  words.set([3, 2, 4, NONE, NONE, 0, 0, 0], 2 * BARREL_WORDS);
  words.set([4, 0, 6, NONE, NONE, 0, 0, 0], 3 * BARREL_WORDS);

  const planned = planBarrels(header, { floats, words }, slices);
  const instWords = new Uint32Array(planned.data);
  const stride = BARREL_INSTANCE_BYTES / 4;
  for (let i = 0; i < planned.count; i += 1) {
    const op = instWords[i * stride + 8];
    if (op <= 3) instWords[i * stride + 11] |= BARREL_VIA;
  }

  const records = analyticBarrelViaRecords({ analytic: { barrels: planned } }, copper);
  const result = collectStackupViaData(copper, records);

  assert.deepEqual(result.counts, { thru: 1, blind: 1, buried: 1 });
  assert.deepEqual(
    result.spans.map(({ startName, endName, type }) => ({ startName, endName, type })),
    [
      { startName: "F.Cu", endName: "B.Cu", type: "thru" },
      { startName: "F.Cu", endName: "In1.Cu", type: "blind" },
      { startName: "In1.Cu", endName: "In2.Cu", type: "buried" },
    ],
  );
});

test("classifies real demo.kmpack vias without counting its plated pad", async () => {
  const vendor = new URL("../vendor/prism-kicad-wasm/", import.meta.url);
  await loadAnalyticWasm(readFileSync(new URL("prism_kicad_analytic_bg.wasm", vendor)));
  const fixture = readFileSync(new URL("../../tests/fixtures/analytic/demo.kmpack", import.meta.url));
  const pack = await openAnalyticPack(fixture);
  try {
    const manifest = analyticSceneManifest(pack.header);
    const copper = manifest.layers.filter((layer) => layer.role === "copper");
    const barrels = pack.barrels();
    const barrelOperations = new Set();
    for (let i = 0; i < barrels.words.length; i += BARREL_WORDS) barrelOperations.add(barrels.words[i]);
    const viaOperationIds = await viaOperations({ pack, barrelOperations });

    const records = analyticBarrelViaRecords(
      { pack, barrelWords: barrels.words, viaOperationIds },
      copper,
    );
    const result = collectStackupViaData(copper, records);

    assert.deepEqual(result.counts, { thru: 1, blind: 0, buried: 0 });
    assert.deepEqual(
      result.spans.map(({ startName, endName, type, count }) => ({ startName, endName, type, count })),
      [{ startName: "F.Cu", endName: "B.Cu", type: "thru", count: 1 }],
    );
  } finally {
    pack.free();
  }
});
