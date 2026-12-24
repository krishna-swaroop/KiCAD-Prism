import assert from "node:assert/strict";
import test from "node:test";
import { PivotMarker, pivotMarkerOpacity } from "./pivot-marker.js";

function fakeElement() {
  return {
    hidden: false,
    style: {},
    writes: 0,
    toggleAttribute(name, on) {
      this[name] = on;
      this.writes += 1;
    },
  };
}

test("the mark holds, fades and ends", () => {
  assert.equal(pivotMarkerOpacity(0), 1);
  assert.equal(pivotMarkerOpacity(300), 1);
  assert.ok(pivotMarkerOpacity(500) > 0 && pivotMarkerOpacity(500) < 1);
  assert.equal(pivotMarkerOpacity(700), 0);
  assert.equal(pivotMarkerOpacity(Infinity), 0);
});

test("the mark shows only around a move and then costs nothing", () => {
  const element = fakeElement();
  const marker = new PivotMarker(element);
  let projected = 0;
  const project = () => {
    projected += 1;
    return { x: 40, y: 30 };
  };
  marker.update(10, true, project);
  assert.equal(element.hidden, true, "a press alone does not show it");
  assert.equal(projected, 0);

  marker.show(100);
  marker.update(100, true, project);
  assert.equal(element.hidden, false);
  assert.equal(element.style.transform, "translate(40px, 30px)");
  marker.update(5000, true, project);
  assert.equal(element.style.opacity, "1", "held still, it stays");
  marker.update(5500, false, project);
  assert.ok(Number(element.style.opacity) < 1);
  marker.update(6000, false, project);
  assert.equal(element.hidden, true);

  const { writes } = element;
  const asked = projected;
  for (let now = 6000; now < 7000; now += 16) marker.update(now, false, project);
  assert.equal(element.writes, writes);
  assert.equal(projected, asked);
});

test("the mark fades where the orbit turned, after the camera has let go of it", () => {
  const marker = new PivotMarker(fakeElement());
  const asked = [];
  const project = (point) => {
    asked.push(point);
    return { x: 0, y: 0 };
  };
  marker.show(0, [1, 2, 3]);
  marker.update(0, true, project);
  marker.update(400, false, project);
  marker.show(500, null);
  marker.update(500, true, project);
  assert.deepEqual(asked, [[1, 2, 3], [1, 2, 3], null]);
});

test("a pivot out of view hides the mark", () => {
  const element = fakeElement();
  const marker = new PivotMarker(element);
  marker.show(0);
  marker.update(0, false, () => null);
  assert.equal(element.hidden, true);
});
