import assert from "node:assert/strict";
import test from "node:test";

import { advanceHarnessDrag, beginHarnessDrag, previewHarnesses, settleHarnessDrag } from "./harness-drag.js";
import { tubeSamples } from "./tube-path.js";

const basis = { right: [1, 0, 0], up: [0, 0, 1] };
const press = () => beginHarnessDrag({
  harness: "H1",
  target: { kind: "segment", id: "s1" },
  fromMm: [10, 0, 0],
  startPx: [100, 100],
  basis,
  pxPerMm: 2,
});

test("a press is a click until it moves past three pixels", () => {
  const drag = press();
  assert.equal(advanceHarnessDrag(drag, [102, 102]), null);
  assert.equal(drag.moved, false);
});

test("crossing the threshold reports start, later moves report move", () => {
  const drag = press();
  const started = advanceHarnessDrag(drag, [103, 100]);
  assert.equal(started.phase, "start");
  assert.equal(started.drag.moved, true);
  // 3 px right at 2 px/mm is 1.5 mm across the view's right axis.
  assert.deepEqual(started.drag.pointMm, [11.5, 0, 0]);
  const moved = advanceHarnessDrag(started.drag, [100, 96]);
  assert.equal(moved.phase, "move");
  assert.deepEqual(moved.drag.pointMm, [10, 0, 2]);
});

test("settling reports the start point, target and last point", () => {
  const shown = advanceHarnessDrag(press(), [120, 140]);
  assert.deepEqual(settleHarnessDrag(shown.drag), {
    harness: "H1",
    target: { kind: "segment", id: "s1" },
    fromMm: [10, 0, 0],
    pointMm: [20, 0, -20],
  });
});

test("a drag bends its tube towards the pointer and holds the far ends", () => {
  const harnesses = [{ harness: "H1", segments: [{ id: "s1", samplesMm: [0, 0, 0, 10, 0, 0, 20, 0, 0], radiusMm: 1 }],
    handles: [{ id: "n1", kind: "branch-point", positionMm: [20, 0, 0] }] }];
  const { drag } = advanceHarnessDrag(press(), [110, 100]);
  const [bent] = previewHarnesses(harnesses, drag)[0].segments;
  assert.deepEqual(bent.samplesMm.slice(0, 3), [0, 0, 0]);
  assert.deepEqual(bent.samplesMm.slice(-3), [20, 0, 0]);
  assert.deepEqual(bent.samplesMm.slice(3, 6), drag.pointMm);
  assert.equal(harnesses[0].segments[0].samplesMm[3], 10, "the descriptor is left alone");
});

test("a branch point drag moves its handle and pulls the tube ends that meet there", () => {
  const harnesses = [{ harness: "H1", segments: [{ id: "s1", samplesMm: [0, 0, 0, 10, 0, 0, 20, 0, 0], radiusMm: 1 }],
    handles: [{ id: "n1", kind: "branch-point", positionMm: [20, 0, 0] }] }];
  const start = beginHarnessDrag({ harness: "H1", target: { kind: "branch-point", id: "n1" }, fromMm: [20, 0, 0],
    startPx: [100, 100], basis, pxPerMm: 1 });
  const { drag } = advanceHarnessDrag(start, [100, 90]);
  const [entry] = previewHarnesses(harnesses, drag);
  assert.deepEqual(entry.handles[0].positionMm, drag.pointMm);
  assert.deepEqual(entry.segments[0].samplesMm.slice(-3), drag.pointMm);
  assert.deepEqual(entry.segments[0].samplesMm.slice(0, 3), [0, 0, 0]);
});

test("with its route, a waypoint drag redraws the tube as the drop will store it", () => {
  const pathMm = [[0, 0, 0], [50, 0, 0], [100, 0, 0]];
  const normals = [[0, 0, 1], null];
  const segment = { id: "b1", samplesMm: tubeSamples(pathMm, ...normals).flat(), pathMm, normals };
  const harnesses = [{ harness: "h1", segments: [segment], handles: [] }];
  const drag = { harness: "h1", target: { kind: "waypoint", id: "b1:0" }, fromMm: [50, 0, 0], pointMm: [50, 30, 0], moved: true };
  const [moved] = previewHarnesses(harnesses, drag)[0].segments;
  assert.deepEqual(moved.samplesMm, tubeSamples([[0, 0, 0], [50, 30, 0], [100, 0, 0]], ...normals).flat());
  const still = { ...drag, pointMm: [50, 0, 0] };
  assert.deepEqual(previewHarnesses(harnesses, still)[0].segments[0].samplesMm, segment.samplesMm);
});

test("with its route, a tube drag adds a waypoint in the leg it was pressed on", () => {
  const pathMm = [[0, 0, 0], [50, 0, 0], [100, 0, 0]];
  const segment = { id: "b1", samplesMm: tubeSamples(pathMm).flat(), pathMm, normals: [null, null] };
  const drag = { harness: "h1", target: { kind: "segment", id: "b1" }, fromMm: [75, 0, 0], pointMm: [75, 20, 0], moved: true };
  const [moved] = previewHarnesses([{ harness: "h1", segments: [segment], handles: [] }], drag)[0].segments;
  assert.deepEqual(moved.samplesMm, tubeSamples([[0, 0, 0], [50, 0, 0], [75, 20, 0], [100, 0, 0]]).flat());
});
