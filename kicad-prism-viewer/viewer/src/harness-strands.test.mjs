import assert from "node:assert/strict";
import { test } from "node:test";

import { densify, drawnTubes, strandSamples } from "./harness-strands.js";

const straight = [0, 0, 0, 0, 0, 100];
const near = (a, b, eps = 1e-6) => Math.abs(a - b) < eps;

test("a wire strand runs parallel to the centreline at its section offset", () => {
  const [s] = strandSamples(straight, [{ xMm: 1, yMm: 0, radiusMm: 0.4 }]);
  assert.equal(s.length, 6);
  const offset = Math.hypot(s[0], s[1]);
  assert.ok(near(offset, 1));
  assert.ok(near(Math.hypot(s[3], s[4]), 1));
  assert.ok(near(s[5], 100));
});

test("a twisted pair makes one turn per lay, the two wires opposite", () => {
  const strands = [0, Math.PI].map((phase) => ({ xMm: 0, yMm: 0, radiusMm: 0.4, ringMm: 0.4, layMm: 25, phase }));
  const [a, b] = strandSamples(straight, strands);
  assert.equal(a.length / 3, 65);
  // Quarter lay along, the wire has turned 90° about the axis; opposite wires stay opposite.
  const at = (s, i) => [s[i * 3], s[i * 3 + 1]];
  const [a0, a4, a16] = [at(a, 0), at(a, 4), at(a, 16)];
  assert.ok(near(a0[0] * a4[0] + a0[1] * a4[1], 0, 1e-9));
  assert.ok(near(a16[0], a0[0], 1e-9) && near(a16[1], a0[1], 1e-9));
  const b4 = at(b, 4);
  assert.ok(near(a4[0], -b4[0], 1e-9) && near(a4[1], -b4[1], 1e-9));
});

test("densify splits long legs and keeps the ends", () => {
  const out = densify([[0, 0, 0], [0, 0, 10]], 3);
  assert.equal(out.length, 5);
  assert.deepEqual(out[4], [0, 0, 10]);
});

test("strands draw while the budget lasts, then bundles draw whole", () => {
  const tube = (id) => ({ harness: "h", id, samplesMm: straight, radiusMm: 1, color: [1, 1, 1, 1], selected: false,
    strands: [{ xMm: -0.5, yMm: 0, radiusMm: 0.4, color: [1, 0, 0, 1] }, { xMm: 0.5, yMm: 0, radiusMm: 0.4, color: [0, 0, 1, 1] }] });
  const drawn = drawnTubes([tube("b1"), tube("b2")], 4);
  assert.deepEqual(drawn.map((t) => [t.id, t.radiusMm]), [["b1", 0.4], ["b1", 0.4], ["b2", 1]]);
  assert.deepEqual(drawn[1].color, [0, 0, 1, 1]);
});

test("a terminated strand ends on its pin and is back in the section past the fan", () => {
  const [s] = strandSamples(straight, [{ xMm: 1, yMm: 0, radiusMm: 0.4, endsMm: [[0, -3, 0], null] }]);
  const at = (i) => [s[i * 3], s[i * 3 + 1], s[i * 3 + 2]];
  const first = at(0);
  assert.ok(near(first[0], 0) && near(first[1], -3) && near(first[2], 0));
  const last = at(s.length / 3 - 1);
  assert.ok(near(Math.hypot(last[0], last[1]), 1) && near(last[2], 100));
  // 15 mm in, the fan is over.
  const past = s.length / 3 - 1;
  const i = [...Array(past + 1).keys()].find((k) => s[k * 3 + 2] >= 15);
  assert.ok(near(Math.hypot(...at(i).slice(0, 2)), 1, 1e-6));
});
