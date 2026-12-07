import assert from "node:assert/strict";
import test from "node:test";

import { advanceHarnessDrag, beginHarnessDrag, dragLiveMetrics, previewHarnesses, settleHarnessDrag, snapToNearestTrunk } from "./harness-drag.js";
import { tubePathMetrics, tubeSamples } from "./tube-path.js";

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

test("axis-locked waypoint drag translates cleanly along a single world axis with snap", () => {
  const drag = beginHarnessDrag({
    harness: "h1",
    target: { kind: "waypoint", id: "b1:0" },
    fromMm: [10, 20, 5],
    startPx: [100, 100],
    basis,
    pxPerMm: 2,
    axis: [0, 0, 1],
    axisPxPerMm: [0, -2], // up on screen is +Z at 2 px/mm
  });
  const res = advanceHarnessDrag(drag, [130, 89], 3, { snapMm: 0.5 });
  // dy = -11 -> raw = 5.5 mm -> snapped 5.5 mm along +Z (X and Y untouched despite dx=30)
  assert.deepEqual(res.drag.pointMm, [10, 20, 10.5]);
});

test("surface slide overrides pointer projection when Alt surfacePointMm is supplied", () => {
  const drag = press();
  const res = advanceHarnessDrag(drag, [120, 100], 3, { surfacePointMm: [42, 18, 4.5] });
  assert.deepEqual(res.drag.pointMm, [42, 18, 4.5]);
});

test("tubePathMetrics and dragLiveMetrics detect tight MBR bend violations", () => {
  // Tight 90-degree bend with 10mm legs -> L=5mm -> r=5mm, violates minBendRadiusMm=12.
  const tight = tubePathMetrics([[0, 0, 0], [10, 0, 0], [10, 10, 0]], { exitA: 0, exitB: 0, minBendRadiusMm: 12 });
  assert.ok(tight.minRadiusMm < 12);
  assert.equal(tight.violations.length, 1);
  assert.ok(tight.violations[0].arcSamplesMm.length >= 6);

  const harnesses = [{ harness: "h1", segments: [{ id: "b1", pathMm: [[0, 0, 0], [10, 0, 0], [10, 10, 0]], normals: [null, null], exitMm: 0, minBendRadiusMm: 12 }] }];
  const live = dragLiveMetrics(harnesses, { harness: "h1", target: { kind: "waypoint", id: "b1:0" }, fromMm: [10, 0, 0], pointMm: [10, 0, 0], moved: true });
  assert.equal(live.violations, 1);
  assert.ok(live.lengthMm > 15);
});

test("snapToNearestTrunk magnetically snaps points within 8mm onto the closest trunk segment", () => {
  const trunks = [
    { id: "p-spine", points: [[0, 20, 10], [100, 20, 10]] },
    { id: "h2/b1", points: [[0, 60, 10], [100, 60, 10]] },
  ];
  const hit = snapToNearestTrunk([45, 25, 10], trunks, 8);
  assert.ok(hit);
  assert.equal(hit.trunkId, "p-spine");
  assert.deepEqual(hit.pointMm, [45, 20, 10]);
  assert.ok(Math.abs(hit.distanceMm - 5) < 1e-9);
  assert.equal(snapToNearestTrunk([45, 35, 10], trunks, 8), null);
});
