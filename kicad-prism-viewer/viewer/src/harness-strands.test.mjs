import assert from "node:assert/strict";
import test from "node:test";

import { carryHarnesses, moveDeltas } from "./harness-carry.js";
import { harnessTubes, tubeColor } from "./harness-descriptor.js";
import { drawnTubes } from "./harness-strands.js";
import { cross } from "./math.js";
import { boxTurn, perpendicularTo } from "./tube-mesh.js";

const wire = (id, xMm, more = {}) => ({ id, xMm, yMm: 0, radiusMm: 0.5, color: [1, 0, 0, 1], ringMm: 0, layMm: 0, phase: 0, cover: false, ...more });
const bundle = (id, samplesMm, nodes, strands) => ({ harness: "h1", id, samplesMm, radiusMm: 2, color: [1, 1, 1, 1], nodes, strands, wires: strands.map((s) => s.id) });
const first = (t) => t.samplesMm.slice(0, 3);
const last = (t) => t.samplesMm.slice(-3);
const gap = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));
const middle = (t, x) => {
  for (let i = 0; i < t.samplesMm.length; i += 3) if (Math.abs(t.samplesMm[i] - x) < 1e-6) return t.samplesMm.slice(i, i + 3);
  return null;
};

test("a wire starts at its contact, runs at its place in the section, and is unbroken over a branch", () => {
  const { tubes } = drawnTubes([
    bundle("b1", [0, 0, 0, 50, 0, 0, 100, 0, 0], ["c1", "bp1"], [wire("w1", 2, { endsMm: [[0, 8, 3], null] }), wire("w2", -2)]),
    bundle("b2", [100, 0, 0, 100, 60, 0], ["bp1", "c2"], [wire("w1", 0)]),
  ]);
  const [w1, w2, on] = tubes;
  assert.deepEqual([w1.strand, w2.strand, on.id], ["w1", "w2", "b2"]);
  assert.ok(gap(first(w1), [0, 8, 3]) < 1e-9);
  assert.ok(Math.abs(gap(middle(w1, 50), [50, 0, 0]) - 2) < 1e-9);
  assert.ok(gap(last(w1), first(on)) < 1e-9);
  // It ends here, so it keeps its place.
  assert.ok(Math.abs(gap(last(w2), [100, 0, 0]) - 2) < 1e-9);
});

test("a twisted pair turns about its middle, its wires opposite each other", () => {
  const pair = [0, Math.PI].map((phase, i) => wire(`w${i}`, 0, { ringMm: 0.6, layMm: 20, phase }));
  const { tubes: [a, b] } = drawnTubes([bundle("b1", [0, 0, 0, 200, 0, 0], ["bp1", "bp2"], pair)]);
  assert.ok(a.samplesMm.length / 3 >= 12 * 10);
  for (let i = 0; i < a.samplesMm.length; i += 3) {
    assert.ok(Math.abs(gap(a.samplesMm.slice(i, i + 3), b.samplesMm.slice(i, i + 3)) - 1.2) < 1e-6);
  }
});

test("a covering is over its own stretch, and one with no room keeps the middle half", () => {
  const cover = (trimMm) => wire("", 0, { cover: true, pattern: "braid", radiusMm: 3, trimMm });
  const drawn = (trimMm) => drawnTubes([bundle("b1", [0, 0, 0, 40, 0, 0], ["c1", "c2"], [cover(trimMm)])]).tubes[0];
  assert.deepEqual([first(drawn([12, 5]))[0], last(drawn([12, 5]))[0]].map(Math.round), [12, 35]);
  assert.deepEqual([first(drawn([30, 30]))[0], last(drawn([30, 30]))[0]].map(Math.round), [10, 30]);
  assert.equal(drawn([12, 5]).strand, null);
});

test("past the budget a bundle draws whole", () => {
  const one = bundle("b1", [0, 0, 0, 40, 0, 0], ["c1", "c2"], [wire("w1", 0), wire("w2", 1)]);
  const { used } = drawnTubes([one]);
  const { tubes, used: spent } = drawnTubes([one, { ...one, id: "b2" }], used);
  assert.deepEqual(tubes.map((t) => [t.id, t.strand]), [["b1", "w1"], ["b1", "w2"], ["b2", null]]);
  assert.equal(spent, used);
});

test("a traced net lights its wires and fades the rest, and a covering lets a selected wire through", () => {
  const tube = { harness: "h1", id: "b1", strand: "w1", color: [1, 0, 0, 1] };
  const cover = { ...tube, strand: null, cover: true, wires: ["w1"] };
  const lit = new Set(["h1/w1"]);
  assert.equal(tubeColor(tube, { lit })[3], 1);
  assert.ok(tubeColor({ ...tube, strand: "w2" }, { lit })[3] < 0.3);
  assert.equal(tubeColor({ ...tube, strand: null, wires: ["w1"] }, { lit })[3], 1);
  assert.ok(tubeColor(cover, { selected: lit })[3] < 0.3);
  assert.equal(tubeColor(cover, { selected: new Set() })[3], 1);
  // Before anything was ever selected.
  assert.equal(tubeColor(cover, null)[3], 1);
});

test("a covering round a branch reaches as far along a bundle that is drawn out", () => {
  const collar = { ...wire("", 0), cover: true, reachMm: [0, 14] };
  const span = (long) => first(drawnTubes([bundle("b1", [0, 0, 0, long, 0, 0], ["c1", "bp1"], [collar])]).tubes[0])[0];
  assert.deepEqual([span(100), span(250)], [86, 236]);
});

test("a wire keeps to its contact inside the connector, and nothing covers it until it is back in the bundle", () => {
  const { tubes } = drawnTubes([{ ...bundle("b1", [0, 0, 0, 100, 0, 0], ["c1", "bp1"], [
    wire("w1", 0, { endsMm: [[0, 10, 0], null] }), { ...wire("", 0), cover: true, trimMm: [14, 6] },
  ]), leadMm: [8, 0] }]);
  const [w, cover] = tubes;
  for (let i = 3; i < cover.samplesMm.length; i += 3) assert.ok(gap(cover.samplesMm.slice(i - 3, i), cover.samplesMm.slice(i, i + 3)) > 1e-4, `${i}`);
  assert.deepEqual(middle(w, 8).map(Math.round), [8, 10, 0]);
  const start = first(cover)[0];
  assert.ok(start >= 8 + 15, `${start}`);
  assert.ok(Math.hypot(middle(w, start)[1], middle(w, start)[2]) < 1e-6);
});

test("a connector's body is a box, turned so its width runs along its rows, and moves with what it is on", () => {
  const box = { harness: "h1", id: "c1", samplesMm: [0, 0, 0, 0, 10, 0], radiusMm: 8, box: { halfMm: 3, acrossMm: [0, 0, 1] } };
  const r = perpendicularTo([0, 1, 0]);
  const turn = boxTurn(box);
  const b = cross([0, 1, 0], r);
  assert.ok(gap(r.map((v, k) => v * Math.cos(turn) + b[k] * Math.sin(turn)), [0, 0, 1]) < 1e-9);
  const [drawn] = drawnTubes(harnessTubes([{ harness: "h1", segments: [box] }])).tubes;
  assert.deepEqual([drawn.ring, drawn.cover, drawn.box.halfMm], [16, true, 3]);
  const quarter = [0, 1, 0, 0, -1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
  const [moved] = carryHarnesses([{ harness: "h1", segments: [{ ...box, ends: ["a", "a"], box: { halfMm: 3, acrossMm: [1, 0, 0] } }] }], new Map([["a", quarter]]));
  assert.deepEqual(moved.segments[0].box.acrossMm, [0, 1, 0]);
});

test("a moved body takes its end of the bundle and its contacts along; one on both ends takes all of it", () => {
  const at = (x) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, 0, 0, 1];
  const base = { occurrences: [{ path: "a", worldMatrix: at(5), harnessMatrix: at(0) }, { path: "b", worldMatrix: at(0) }] };
  const deltas = moveDeltas(base, base);
  assert.deepEqual([...deltas.keys()], ["a"]);
  const segment = (ends) => [{ harness: "h1", segments: [{ id: "b1", ends, samplesMm: [0, 0, 0, 50, 0, 0, 100, 0, 0], strands: [{ endsMm: [[0, 1, 0], [100, 1, 0]] }] }] }];
  const [one] = carryHarnesses(segment(["a", "b"]), deltas);
  assert.deepEqual(one.segments[0].samplesMm, [5, 0, 0, 52.5, 0, 0, 100, 0, 0]);
  assert.deepEqual(one.segments[0].strands[0].endsMm, [[5, 1, 0], [100, 1, 0]]);
  const [all] = carryHarnesses(segment(["a", "a"]), deltas);
  assert.deepEqual(all.segments[0].samplesMm, [5, 0, 0, 55, 0, 0, 105, 0, 0]);
  const still = segment(["b", null]);
  assert.equal(carryHarnesses(still, deltas)[0], still[0]);
});
