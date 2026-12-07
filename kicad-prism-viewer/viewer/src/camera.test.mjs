import assert from "node:assert/strict";
import test from "node:test";
import { CameraController, DEFAULT_NAVIGATION_SENSITIVITY, rayBoxEntry } from "./camera.js";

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

test("navigationSensitivity defaults below 1, clamps bounds, and scales orbit and pan proportionally", () => {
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
  const focus0 = [...panHalf.targetFocus];
  panHalf.pan(80, -30, 800, false);
  panFull.pan(80, -30, 800, false);
  for (let i = 0; i < 3; i += 1) {
    assert.ok(Math.abs((panHalf.targetFocus[i] - focus0[i]) - 0.5 * (panFull.targetFocus[i] - focus0[i])) < 1e-9);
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

test("surfacePoint finds the nearest box the cursor's ray enters, past one the eye is inside", () => {
  const bounds = [-0.1, -0.08, -0.001, 0.1, 0.08, 0.06];
  const camera = new CameraController(bounds);
  camera.snap();
  const low = [-0.1, -0.08, -0.001, 0.1, 0.08, 0.001];
  const tall = [-0.02, -0.02, 0, 0.02, 0.02, 0.06];
  const hit = camera.surfacePoint(0, 0, 1200, 800, false, [low, tall]);
  const ray = camera.screenRay(0, 0, 1200, 800);
  const t = rayBoxEntry(ray.origin, ray.direction, tall);
  assert.ok(t !== null && hit && Math.hypot(...hit.map((v, k) => v - (ray.origin[k] + t * ray.direction[k]))) < 1e-12);
  assert.equal(camera.surfacePoint(0.99, 0.99, 1200, 800, false, [tall]), null);
  // An eye inside a box looks past it.
  assert.equal(rayBoxEntry([0, 0, 0], [0, 0, -1], [-1, -1, -1, 1, 1, 1]), null);
});

test("an orbit about a surface point keeps that point fixed on screen", () => {
  const bounds = [-0.1, -0.08, -0.001, 0.1, 0.08, 0.06];
  const camera = new CameraController(bounds);
  camera.snap();
  const point = [0.03, -0.01, 0.05];
  const screen = () => {
    const { right, up, back } = camera.targetBasis();
    const eye = camera.targetFocus.map((v, k) => v + back[k] * camera.targetDistance);
    const d = point.map((v, k) => v - eye[k]);
    const z = -(d[0] * back[0] + d[1] * back[1] + d[2] * back[2]);
    return [0, 1].map((i) => { const a = i ? up : right; return (d[0] * a[0] + d[1] * a[1] + d[2] * a[2]) / z; });
  };
  const before = screen();
  camera.beginOrbitPivotAt(point);
  camera.orbit(80, -30);
  const after = screen();
  assert.ok(Math.hypot(after[0] - before[0], after[1] - before[1]) < 1e-9);
});

test("a pan at a depth moves a point that deep with the cursor", () => {
  const camera = new CameraController([-0.1, -0.08, -0.001, 0.1, 0.08, 0.001]);
  camera.snap();
  const focus = [...camera.targetFocus];
  const depth = camera.targetDistance * 0.5;
  camera.pan(100, 0, 800, false, depth);
  const moved = Math.hypot(...camera.targetFocus.map((v, k) => v - focus[k]));
  const perPixel = (2 * depth * Math.tan(camera.fov / 2)) / 800;
  assert.ok(Math.abs(moved - 100 * perPixel) < 1e-12);
});

test("wheel pan at a depth scales by navigationSensitivity when requested", () => {
  const camera = new CameraController([-0.1, -0.08, -0.001, 0.1, 0.08, 0.001]);
  camera.setNavigationSensitivity(0.5);
  camera.snap();
  const focus = [...camera.targetFocus];
  const depth = camera.targetDistance * 0.5;
  camera.pan(100, 0, 800, false, depth, true);
  const moved = Math.hypot(...camera.targetFocus.map((v, k) => v - focus[k]));
  const perPixel = (2 * depth * Math.tan(camera.fov / 2)) / 800;
  assert.ok(Math.abs(moved - 50 * perPixel) < 1e-12);
});

test("inActiveMotion clears before the long sub-pixel easing tail finishes", () => {
  const camera = new CameraController([-0.1, -0.08, -0.001, 0.1, 0.08, 0.001]);
  camera.snap();
  assert.equal(camera.inActiveMotion(), false);
  camera.orbit(40, 0);
  assert.equal(camera.inActiveMotion(), true);
  // Step ~330 ms: visually settled (inActiveMotion false) while still gently easing toward snap (~700 ms).
  for (let i = 0; i < 20; i += 1) camera.update(1 / 60);
  assert.equal(camera.inActiveMotion(), false);
  assert.equal(camera.settled(), false);
});

test("perspective near plane stays tight enough not to clip close foreground geometry in stacked scenes", () => {
  const camera = new CameraController([-0.3, -0.3, 0, 0.3, 0.3, 0.3]);
  camera.targetFocus = [0, 0, 0];
  camera.targetDistance = 0.5;
  camera.targetPolar = 0.85;
  camera.snap();
  const { back } = camera.basis();
  const eye = camera.focus.map((v, i) => v + back[i] * camera.distance);
  // Point 0.008 * distance (4 mm) in front of the eye — previously clipped when near was 0.01 * distance.
  const pt = eye.map((v, i) => v - back[i] * (camera.distance * 0.008));
  const m = camera.matrix(1200, 800, false);
  const clipZ = m[2] * pt[0] + m[6] * pt[1] + m[10] * pt[2] + m[14];
  const clipW = m[3] * pt[0] + m[7] * pt[1] + m[11] * pt[2] + m[15];
  const ndcZ = clipZ / clipW;
  assert.ok(clipW > 0 && ndcZ > 0 && ndcZ < 1, `foreground point clipped: clipW=${clipW} ndcZ=${ndcZ}`);
});
