import assert from "node:assert/strict";
import test from "node:test";
import { CameraController, DEFAULT_NAVIGATION_SENSITIVITY } from "./camera.js";
import { projectToViewport } from "./occurrences.js";

test("the camera's easing lands on its target instead of creeping on", () => {
  const camera = new CameraController([-0.05, -0.04, -0.001, 0.05, 0.04, 0.001]);
  camera.targetAzimuth += 0.8;
  camera.targetDistance *= 0.5;
  camera.targetFocus = [0.01, 0.002, 0];
  let frames = 0;
  while (frames < 10000 && (camera.azimuth !== camera.targetAzimuth || camera.distance !== camera.targetDistance || camera.focus.some((v, i) => v !== camera.targetFocus[i]))) {
    camera.update(1 / 120);
    frames += 1;
  }
  // At 120 frames a second it is there in about a second.
  assert.ok(frames < 150, `${frames} frames`);
});

test("the camera snaps across the angle wrap", () => {
  const camera = new CameraController([-1, -1, -1, 1, 1, 1]);
  camera.azimuth = Math.PI - 1e-7;
  camera.targetAzimuth = -Math.PI + 1e-7;
  camera.update(1 / 60);
  assert.equal(camera.azimuth, camera.targetAzimuth);
});

test("dollyAt keeps the cursor world anchor pinned in both perspective and orthographic modes", () => {
  const bounds = [-0.1, -0.08, -0.001, 0.1, 0.08, 0.001];
  for (const ortho of [false, true]) {
    const camera = new CameraController(bounds);
    camera.setOrthographic(ortho);
    camera.snap();
    const ndcX = 0.45;
    const ndcY = -0.3;
    const before = camera.planePoint(ndcX, ndcY, 1200, 800, false, 0);
    camera.dollyAt(-250, ndcX, ndcY, 1200, 800, false, 0);
    camera.snap();
    const after = camera.planePoint(ndcX, ndcY, 1200, 800, false, 0);
    assert.ok(Math.hypot(after[0] - before[0], after[1] - before[1], after[2] - before[2]) < 1e-6);
  }
});

test("beginOrbitPivot rotates around an off-center board point without jumping on press", () => {
  const bounds = [-0.1, -0.08, -0.001, 0.1, 0.08, 0.001];
  const camera = new CameraController(bounds);
  camera.snap();
  const focusBefore = [...camera.targetFocus];
  const pivot = camera.beginOrbitPivot(0.4, 0.25, 1200, 800, false, bounds);
  assert.ok(pivot !== null);
  // Zero jump on mousedown before any drag delta.
  assert.deepEqual(camera.targetFocus, focusBefore);
  camera.orbit(0, 0);
  assert.ok(Math.hypot(
    camera.targetFocus[0] - focusBefore[0],
    camera.targetFocus[1] - focusBefore[1],
    camera.targetFocus[2] - focusBefore[2],
  ) < 1e-9);
  // After orbiting, the pivot stays at the same screen-space offset from focus.
  const { right: r0, up: u0, back: b0 } = camera.targetBasis();
  const localBefore = [0, 1, 2].map((i) => focusBefore[i] - pivot[i]);
  const d0 = [
    localBefore[0] * r0[0] + localBefore[1] * r0[1] + localBefore[2] * r0[2],
    localBefore[0] * u0[0] + localBefore[1] * u0[1] + localBefore[2] * u0[2],
    localBefore[0] * b0[0] + localBefore[1] * b0[1] + localBefore[2] * b0[2],
  ];
  camera.orbit(60, -25);
  const { right: r1, up: u1, back: b1 } = camera.targetBasis();
  const localAfter = [0, 1, 2].map((i) => camera.targetFocus[i] - pivot[i]);
  const d1 = [
    localAfter[0] * r1[0] + localAfter[1] * r1[1] + localAfter[2] * r1[2],
    localAfter[0] * u1[0] + localAfter[1] * u1[1] + localAfter[2] * u1[2],
    localAfter[0] * b1[0] + localAfter[1] * b1[1] + localAfter[2] * b1[2],
  ];
  for (let i = 0; i < 3; i += 1) assert.ok(Math.abs(d1[i] - d0[i]) < 1e-6);
});

test("setAxis aligns exact 0/180 degree top and bottom views and isAlignedWith detects opposite toggle", () => {
  const camera = new CameraController([-0.1, -0.08, -0.001, 0.1, 0.08, 0.001]);
  camera.setAxis("z", false);
  assert.equal(camera.targetPolar, 0);
  assert.equal(camera.isAlignedWith("z", false), true);
  assert.equal(camera.isAlignedWith("z", true), false);
  camera.snap();
  const topMatrix = camera.matrix(1000, 800, false);
  assert.ok(topMatrix.every(Number.isFinite));

  camera.setAxis("z", true);
  assert.equal(camera.targetPolar, Math.PI);
  assert.equal(camera.isAlignedWith("z", true), true);
  camera.snap();
  const bottomMatrix = camera.matrix(1000, 800, false);
  assert.ok(bottomMatrix.every(Number.isFinite));
});

test("setOrthographic preserves apparent scale across projection toggles", () => {
  const camera = new CameraController([-0.1, -0.08, -0.001, 0.1, 0.08, 0.001]);
  camera.snap();
  const d0 = camera.distance;
  camera.setOrthographic(true);
  assert.equal(camera.orthographic, true);
  assert.ok(Math.abs(camera.orthoScale - 2 * d0 * Math.tan(camera.fov / 2)) < 1e-9);
  camera.setOrthographic(false);
  assert.equal(camera.orthographic, false);
  assert.ok(Math.abs(camera.distance - d0) < 1e-9);
});

test("navigationSensitivity defaults below 1, clamps bounds, and scales orbit only", () => {
  const bounds = [-0.1, -0.08, -0.001, 0.1, 0.08, 0.001];
  const camDefault = new CameraController(bounds);
  const camFull = new CameraController(bounds);
  assert.equal(camDefault.navigationSensitivity, DEFAULT_NAVIGATION_SENSITIVITY);
  assert.ok(DEFAULT_NAVIGATION_SENSITIVITY < 1);
  assert.equal(camDefault.setNavigationSensitivity(0.01), 0.2);
  assert.equal(camDefault.setNavigationSensitivity(5), 2.0);
  assert.equal(camDefault.setNavigationSensitivity(Number.NaN), DEFAULT_NAVIGATION_SENSITIVITY);

  camDefault.setNavigationSensitivity(0.5);
  camFull.setNavigationSensitivity(1.0);
  const az0 = camDefault.targetAzimuth;
  const pol0 = camDefault.targetPolar;
  camDefault.orbit(100, -40);
  camFull.orbit(100, -40);
  assert.ok(Math.abs((camDefault.targetAzimuth - az0) - 0.5 * (camFull.targetAzimuth - az0)) < 1e-9);
  assert.ok(Math.abs((camDefault.targetPolar - pol0) - 0.5 * (camFull.targetPolar - pol0)) < 1e-9);

  const panHalf = new CameraController(bounds);
  const panFull = new CameraController(bounds);
  panHalf.setNavigationSensitivity(0.5);
  panFull.setNavigationSensitivity(1.0);
  panHalf.pan(80, -30, 800, false);
  panFull.pan(80, -30, 800, false);
  for (let i = 0; i < 3; i += 1) {
    assert.equal(panHalf.targetFocus[i], panFull.targetFocus[i]);
  }
});

test("orthographic close-zoom never clips near board corners behind the eye plane", () => {
  const bounds = [-0.1, -0.08, -0.005, 0.1, 0.08, 0.015];
  const camera = new CameraController(bounds);
  camera.targetAzimuth = 0.7;
  camera.targetPolar = 1.05;
  camera.setOrthographic(true);
  // Zoom in tightly so targetDistance << sceneRadius.
  camera.dolly(-1600, false);
  camera.snap();
  assert.ok(camera.distance < camera.sceneRadius * 0.25);
  const m = camera.matrix(1200, 800, false);
  for (const x of [bounds[0], bounds[3]]) {
    for (const y of [bounds[1], bounds[4]]) {
      for (const z of [bounds[2], bounds[5]]) {
        const clipZ = m[2] * x + m[6] * y + m[10] * z + m[14];
        const clipW = m[3] * x + m[7] * y + m[11] * z + m[15];
        const ndcZ = clipZ / clipW;
        assert.ok(ndcZ > 0 && ndcZ < 1, `corner (${x},${y},${z}) clipped with ndcZ=${ndcZ}`);
      }
    }
  }
});

/** CSS pixel of `point`, y down, in a viewport of `width` by `height`. */
function pixelOf(camera, point, width, height, ratio = 1) {
  const m = camera.matrix(width * ratio, height * ratio, false);
  const at = (row) => m[row] * point[0] + m[row + 4] * point[1] + m[row + 8] * point[2] + m[row + 12];
  return [(at(0) / at(3) * 0.5 + 0.5) * width, (0.5 - at(1) / at(3) * 0.5) * height];
}

test("a pan moves the pivot by the pointer's pixels, at any zoom, projection, sensitivity and pixel ratio", () => {
  for (const ortho of [false, true]) {
    for (const zoom of [0, -900, -2000]) {
      for (const ratio of [1, 1.25, 2]) {
        const camera = new CameraController([-0.1, -0.08, -0.001, 0.1, 0.08, 0.001]);
        camera.setNavigationSensitivity(0.3);
        camera.setOrthographic(ortho);
        camera.dolly(zoom);
        camera.snap();
        const point = [...camera.focus];
        camera.pan(100, -37, 800);
        camera.snap();
        const [x, y] = pixelOf(camera, point, 1200, 800, ratio);
        assert.ok(Math.abs(x - 700) < 1e-3 && Math.abs(y - 363) < 1e-3, `ortho ${ortho}, zoom ${zoom}: ${x}, ${y}`);
      }
    }
  }
});

test("zooming out stops at four fits, in both projections", () => {
  for (const ortho of [false, true]) {
    const camera = new CameraController([-0.1, -0.08, -0.001, 0.1, 0.08, 0.001]);
    camera.setOrthographic(ortho);
    const fit = camera.targetDistance;
    for (let i = 0; i < 100; i += 1) camera.dolly(120);
    assert.ok(Math.abs(camera.targetDistance / fit - 4) < 1e-9);
    assert.ok(Math.abs(camera.targetOrthoScale - 2 * camera.targetDistance * Math.tan(camera.fov / 2)) < 1e-9);
    const { targetFocus } = camera;
    camera.dollyAt(120, 0.8, 0.5, 1200, 800);
    assert.deepEqual(camera.targetFocus, targetFocus, "at the limit the view does not slide");
  }
});

test("the zoom limit leaves room for the content and follows a growing scene", () => {
  const camera = new CameraController([-0.1, -0.08, -0.001, 0.1, 0.08, 0.001]);
  camera.contentScale = 5;
  camera.targetOrthoScale = 1;
  for (let i = 0; i < 100; i += 1) camera.dolly(120, true);
  assert.ok(Math.abs(camera.targetOrthoScale - 5) < 1e-9);
  camera.contentScale = 0;
  camera.sceneRadius = 10;
  for (let i = 0; i < 100; i += 1) camera.dolly(120);
  assert.ok(Math.abs(camera.targetDistance - 112) < 1e-9);
});

test("a camera already past the limit neither jumps nor sticks", () => {
  for (const ortho of [false, true]) {
    const camera = new CameraController([-0.1, -0.08, -0.001, 0.1, 0.08, 0.001]);
    camera.orthographic = ortho;
    camera.targetDistance = 50;
    camera.targetOrthoScale = 50;
    const value = () => (ortho ? camera.targetOrthoScale : camera.targetDistance);
    camera.dolly(120);
    assert.equal(value(), 50);
    camera.dolly(-120);
    assert.ok(value() < 50 && value() > 30, `${value()}`);
  }
});

test("an orbit's pivot stays put on screen while the camera eases, held or let go", () => {
  const bounds = [-0.1, -0.08, -0.001, 0.1, 0.08, 0.001];
  const camera = new CameraController(bounds);
  const pivot = camera.beginOrbitPivot(0.5, -0.3, 1200, 700, false, bounds);
  const at = () => projectToViewport(camera.matrix(1200, 700), pivot, { x: 0, y: 0, width: 1200, height: 700 });
  const start = at();
  for (let frame = 0; frame < 60; frame += 1) {
    if (frame < 20) camera.orbit(50, 20);
    if (frame === 20) camera.clearOrbitPivot();
    camera.update(1 / 60);
    assert.ok(Math.hypot(at().x - start.x, at().y - start.y) < 0.5, `frame ${frame}`);
  }
  // A pan after the orbit still lands on its target.
  camera.pan(80, 30, 700);
  for (let frame = 0; frame < 200; frame += 1) camera.update(1 / 60);
  assert.deepEqual(camera.focus, camera.targetFocus);
});

test("the pivot is the pressed point while orbiting, else none (the focus)", () => {
  const bounds = [-0.1, -0.08, -0.001, 0.1, 0.08, 0.001];
  const camera = new CameraController(bounds);
  assert.equal(camera.pivot(), null);
  const hit = camera.beginOrbitPivot(0.2, 0.1, 1200, 800, false, bounds);
  camera.orbit(40, 10);
  assert.deepEqual(camera.pivot(), hit);
  camera.pan(5, 5, 800);
  assert.equal(camera.pivot(), null);
});
