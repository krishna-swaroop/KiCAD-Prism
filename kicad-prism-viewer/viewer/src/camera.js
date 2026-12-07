import {
  add,
  boundsCenter,
  boundsRadius,
  clamp,
  cross,
  dot,
  lookAt,
  mat4Multiply,
  mix,
  normalize,
  orthographic,
  perspective,
  scale,
  sub,
} from "./math.js";

export const DEFAULT_NAVIGATION_SENSITIVITY = 0.65;
export const MIN_NAVIGATION_SENSITIVITY = 0.2;
export const MAX_NAVIGATION_SENSITIVITY = 2.0;

export function clampNavigationSensitivity(value) {
  const num = Number(value);
  if (!Number.isFinite(num) || num <= 0) return DEFAULT_NAVIGATION_SENSITIVITY;
  return clamp(num, MIN_NAVIGATION_SENSITIVITY, MAX_NAVIGATION_SENSITIVITY);
}

export class CameraController {
  constructor(bounds) {
    const center = boundsCenter(bounds);
    const radius = boundsRadius(bounds);
    this.focus = [...center];
    this.targetFocus = [...center];
    this.azimuth = -0.62;
    this.targetAzimuth = this.azimuth;
    this.polar = 0.72;
    this.targetPolar = this.polar;
    this.distance = radius * 2.8;
    this.targetDistance = this.distance;
    this.fov = Math.PI / 4;
    this.orthoScale = 2 * this.distance * Math.tan(this.fov / 2);
    this.targetOrthoScale = this.orthoScale;
    this.sceneRadius = radius;
    this.orthographic = false;
    this.navigationSensitivity = DEFAULT_NAVIGATION_SENSITIVITY;
    this._orbitPivot = null;
  }

  setNavigationSensitivity(value) {
    this.navigationSensitivity = clampNavigationSensitivity(value);
    return this.navigationSensitivity;
  }

  update(dt) {
    const amount = 1 - Math.exp(-dt * 14);
    this.focus = this.focus.map((value, index) => mix(value, this.targetFocus[index], amount));
    this.azimuth = mixAngle(this.azimuth, this.targetAzimuth, amount);
    this.polar = mixAngle(this.polar, this.targetPolar, amount);
    this.distance = mix(this.distance, this.targetDistance, amount);
    this.orthoScale = mix(this.orthoScale, this.targetOrthoScale, amount);
    // Within a hair of the target (far below a pixel) the easing lands, so
    // a still view stops redrawing instead of creeping on for seconds.
    if (this.settled()) this.snap();
  }

  settled() {
    const scale = Math.max(this.distance, 1e-9);
    const near = (a, b, tolerance) => Math.abs(a - b) <= tolerance;
    return this.focus.every((value, index) => near(value, this.targetFocus[index], 1e-5 * scale))
      && Math.abs(Math.atan2(Math.sin(this.targetAzimuth - this.azimuth), Math.cos(this.targetAzimuth - this.azimuth))) <= 1e-5
      && Math.abs(Math.atan2(Math.sin(this.targetPolar - this.polar), Math.cos(this.targetPolar - this.polar))) <= 1e-5
      && near(this.distance, this.targetDistance, 1e-5 * scale)
      && near(this.orthoScale, this.targetOrthoScale, 1e-5 * Math.max(this.orthoScale, 1e-9));
  }

  /**
   * True while the camera is still visibly moving toward its target (excludes
   * the long sub-pixel easing tail so detail settles before a dead stop).
   */
  inActiveMotion() {
    const scale = Math.max(this.distance, 1e-9);
    const far = (a, b, tolerance) => Math.abs(a - b) > tolerance;
    return this.focus.some((value, index) => far(value, this.targetFocus[index], 2.5e-3 * scale))
      || Math.abs(Math.atan2(Math.sin(this.targetAzimuth - this.azimuth), Math.cos(this.targetAzimuth - this.azimuth))) > 2.5e-3
      || Math.abs(Math.atan2(Math.sin(this.targetPolar - this.polar), Math.cos(this.targetPolar - this.polar))) > 2.5e-3
      || far(this.distance, this.targetDistance, 2.5e-3 * scale)
      || far(this.orthoScale, this.targetOrthoScale, 2.5e-3 * Math.max(this.orthoScale, 1e-9));
  }

  snap() {
    this.focus = [...this.targetFocus];
    this.azimuth = this.targetAzimuth;
    this.polar = this.targetPolar;
    this.distance = this.targetDistance;
    this.orthoScale = this.targetOrthoScale;
  }

  basis() {
    return basisOf(this.azimuth, this.polar);
  }

  targetBasis() {
    return basisOf(this.targetAzimuth, this.targetPolar);
  }

  matrix(width, height, orthographicMode = false, scaleMultiplier = 1) {
    const aspect = Math.max(0.01, width / Math.max(1, height));
    const useOrtho = Boolean(orthographicMode || this.orthographic);
    const { up, back } = this.basis();
    // In orthographic mode, keep the eye strictly outside the scene sphere so
    // close-zoomed boards and tall components never cross z_view > 0 (z_ndc > 1).
    const eyeDistance = useOrtho ? Math.max(this.distance, this.sceneRadius * 4) : this.distance;
    const eye = add(this.focus, scale(back, eyeDistance));
    const view = lookAt(eye, this.focus, up);
    // Reversed-Z float depth maintains precision over wide near/far ratios; keep
    // near tight so tall stacked boards close to the camera do not clip early.
    const near = Math.max(
      this.sceneRadius * 0.00005,
      Math.min(this.distance * 0.005, Math.max(this.distance * 0.001, this.distance - this.sceneRadius * 3.5)),
    );
    const projection = useOrtho
      ? orthographic(
          this.orthoScale * scaleMultiplier * aspect,
          this.orthoScale * scaleMultiplier,
          -this.sceneRadius * 40,
          this.sceneRadius * 40,
        )
      : perspective(
          this.fov,
          aspect,
          near,
          this.distance + this.sceneRadius * 4.5,
        );
    return mat4Multiply(projection, view);
  }

  /** Toggle perspective vs. orthographic projection without a zoom jump. */
  setOrthographic(enabled) {
    const next = Boolean(enabled);
    if (this.orthographic === next) return;
    const tanHalf = Math.tan(this.fov / 2);
    if (next) {
      this.targetOrthoScale = clamp(
        2 * this.targetDistance * tanHalf,
        this.sceneRadius * 0.004,
        this.sceneRadius * 24,
      );
      this.orthoScale = this.targetOrthoScale;
    } else {
      this.targetDistance = clamp(
        this.targetOrthoScale / (2 * tanHalf),
        this.sceneRadius * 0.004,
        this.sceneRadius * 48,
      );
      this.distance = this.targetDistance;
    }
    this.orthographic = next;
    this._orbitPivot = null;
  }

  /**
   * World-space ray for normalized screen coordinates `ndcX` (-1 left..+1 right)
   * and `ndcY` (-1 bottom..+1 top) using the camera's target pose.
   */
  screenRay(ndcX, ndcY, width, height, orthographicMode = false) {
    const aspect = Math.max(0.01, width / Math.max(1, height));
    const useOrtho = Boolean(orthographicMode || this.orthographic);
    const { right, up, back } = this.targetBasis();
    if (useOrtho) {
      const halfH = this.targetOrthoScale * 0.5;
      const orthoEyeDist = Math.max(this.targetDistance, this.sceneRadius * 4);
      const origin = add(
        add(this.targetFocus, add(scale(right, ndcX * halfH * aspect), scale(up, ndcY * halfH))),
        scale(back, orthoEyeDist),
      );
      return { origin, direction: scale(back, -1) };
    }
    const tanHalf = Math.tan(this.fov / 2);
    const origin = add(this.targetFocus, scale(back, this.targetDistance));
    const direction = normalize(
      add(
        add(scale(right, ndcX * tanHalf * aspect), scale(up, ndcY * tanHalf)),
        scale(back, -1),
      ),
    );
    return { origin, direction };
  }

  /**
   * World point under `(ndcX, ndcY)` on the horizontal plane `z = planeZ`,
   * falling back to the camera-facing focus plane at grazing angles or sky.
   */
  planePoint(ndcX, ndcY, width, height, orthographicMode = false, planeZ = null, maxExtent = null) {
    const useOrtho = Boolean(orthographicMode || this.orthographic);
    const zTarget = planeZ ?? this.targetFocus[2];
    const { origin, direction } = this.screenRay(ndcX, ndcY, width, height, useOrtho);
    if (Math.abs(direction[2]) > 0.08) {
      const t = (zTarget - origin[2]) / direction[2];
      const maxT = Math.max(this.targetDistance * 4, this.sceneRadius * 8);
      if (t > 0 && t < maxT) {
        const hit = add(origin, scale(direction, t));
        if (!maxExtent || (
          hit[0] >= maxExtent[0] && hit[0] <= maxExtent[3]
          && hit[1] >= maxExtent[1] && hit[1] <= maxExtent[4]
        )) {
          return hit;
        }
      }
    }
    if (maxExtent) return null;
    const aspect = Math.max(0.01, width / Math.max(1, height));
    const { right, up } = this.targetBasis();
    const halfH = useOrtho ? this.targetOrthoScale * 0.5 : this.targetDistance * Math.tan(this.fov / 2);
    return add(this.targetFocus, add(scale(right, ndcX * halfH * aspect), scale(up, ndcY * halfH)));
  }

  /**
   * Lock an off-center 3D orbit pivot under the cursor without jumping the view:
   * subsequent `orbit()` calls rotate the camera rig rigidly around that point.
   */
  beginOrbitPivot(ndcX, ndcY, width, height, orthographicMode = false, bounds = null) {
    this._orbitPivot = null;
    if (!bounds) return null;
    const pad = this.sceneRadius * 0.35;
    const padded = [
      bounds[0] - pad, bounds[1] - pad, bounds[2] - pad,
      bounds[3] + pad, bounds[4] + pad, bounds[5] + pad,
    ];
    const planeZ = (bounds[2] + bounds[5]) * 0.5;
    const hit = this.planePoint(ndcX, ndcY, width, height, orthographicMode, planeZ, padded);
    if (!hit) return null;
    const { right, up, back } = this.targetBasis();
    const offset = sub(this.targetFocus, hit);
    this._orbitPivot = {
      point: hit,
      local: [dot(offset, right), dot(offset, up), dot(offset, back)],
    };
    return hit;
  }

  /**
   * Where the cursor's ray first enters one of `boxes` ([minX, minY, minZ, maxX, maxY, maxZ]),
   * or null. A system's bodies stand at many heights, so its pivot, zoom anchor and pan depth
   * come from what is under the cursor, not from one plane through the middle of the scene.
   */
  surfacePoint(ndcX, ndcY, width, height, orthographicMode = false, boxes = []) {
    const { origin, direction } = this.screenRay(ndcX, ndcY, width, height, orthographicMode);
    let best = Infinity;
    for (const box of boxes) {
      const t = rayBoxEntry(origin, direction, box);
      if (t !== null && t < best) best = t;
    }
    return best < Infinity ? add(origin, scale(direction, best)) : null;
  }

  /** How far in front of the eye `point` is, along the view; null for none or behind. */
  depthOf(point) {
    if (!point) return null;
    const { back } = this.targetBasis();
    const depth = -dot(sub(point, add(this.targetFocus, scale(back, this.targetDistance))), back);
    return depth > 0 ? depth : null;
  }

  /** Orbit about `point` (world units), as beginOrbitPivot does for a plane point. */
  beginOrbitPivotAt(point) {
    const { right, up, back } = this.targetBasis();
    const offset = sub(this.targetFocus, point);
    this._orbitPivot = { point: [...point], local: [dot(offset, right), dot(offset, up), dot(offset, back)] };
    return this._orbitPivot.point;
  }

  clearOrbitPivot() {
    this._orbitPivot = null;
  }

  /**
   * Where the camera is heading (SB2-87): the view at its targets, and a lead
   * view one more step along the same move (`lead` = 1 doubles the remaining
   * offset). Loading for these as well keeps a move's destination resident
   * before the camera gets there.
   */
  targetMatrix(width, height, orthographicMode = false, lead = 0) {
    const ahead = (value, target) => target + (target - value) * lead;
    const saved = [this.focus, this.azimuth, this.polar, this.distance, this.orthoScale];
    this.focus = this.focus.map((value, index) => ahead(value, this.targetFocus[index]));
    const turn = (value, target) => target + Math.atan2(Math.sin(target - value), Math.cos(target - value)) * lead;
    this.azimuth = turn(this.azimuth, this.targetAzimuth);
    this.polar = turn(this.polar, this.targetPolar);
    this.distance = Math.max(this.sceneRadius * 0.001, ahead(this.distance, this.targetDistance));
    this.orthoScale = Math.max(this.sceneRadius * 0.001, ahead(this.orthoScale, this.targetOrthoScale));
    const matrix = this.matrix(width, height, orthographicMode);
    [this.focus, this.azimuth, this.polar, this.distance, this.orthoScale] = saved;
    return matrix;
  }

  /** True while the camera is still easing towards its targets. */
  moving() {
    const near = (a, b) => Math.abs(a - b) <= Math.max(1e-9, Math.abs(b) * 1e-4);
    return !(this.focus.every((value, index) => near(value, this.targetFocus[index]))
      && near(this.azimuth, this.targetAzimuth) && near(this.polar, this.targetPolar)
      && near(this.distance, this.targetDistance) && near(this.orthoScale, this.targetOrthoScale));
  }

  /**
   * Free orbit: the polar angle wraps instead of stopping at straight above or
   * below, so a drag rolls over either pole (the view turns upside down, as in
   * KiCad). The up vector stays perpendicular to the view at any angle.
   */
  orbit(dx, dy) {
    // Upside down, turning about the board normal reads mirrored; follow the mouse.
    const sign = Math.sin(this.targetPolar) < 0 ? -1 : 1;
    const step = 0.006 * this.navigationSensitivity;
    this.targetAzimuth -= sign * dx * step;
    this.targetPolar = wrapAngle(this.targetPolar - dy * step);
    if (this._orbitPivot) {
      const { right, up, back } = this.targetBasis();
      const [lx, ly, lz] = this._orbitPivot.local;
      this.targetFocus = add(
        this._orbitPivot.point,
        add(add(scale(right, lx), scale(up, ly)), scale(back, lz)),
      );
    }
  }

  /** True while the camera looks at the board from below. */
  isBelow() {
    return Math.cos(this.targetPolar) < 0;
  }

  /** Pan; with `depth` (perspective), a point that far in front of the eye follows the cursor exactly. */
  pan(dx, dy, viewportHeight, orthographicMode = false, depth = null, applySensitivity = false) {
    this._orbitPivot = null;
    const useOrtho = Boolean(orthographicMode || this.orthographic);
    const { right, up } = this.targetBasis();
    // A grabbed pointer drag stays 1:1 under the cursor; wheel pans & ungrabbed drags scale with sensitivity.
    const grabbed = !useOrtho && depth > 0;
    const worldPerPixel = grabbed
      ? ((2 * depth * Math.tan(this.fov / 2)) / Math.max(1, viewportHeight))
        * (applySensitivity ? this.navigationSensitivity : 1)
      : (useOrtho
        ? this.targetOrthoScale / Math.max(1, viewportHeight)
        : (2 * this.targetDistance * Math.tan(this.fov / 2)) / Math.max(1, viewportHeight))
        * this.navigationSensitivity;
    const movement = add(scale(right, -dx * worldPerPixel), scale(up, dy * worldPerPixel));
    this.targetFocus = add(this.targetFocus, movement);
  }

  dolly(delta, orthographicMode = false) {
    this._orbitPivot = null;
    const useOrtho = Boolean(orthographicMode || this.orthographic);
    const factor = Math.exp(delta * 0.0028);
    const tanHalf = Math.tan(this.fov / 2);
    if (useOrtho) {
      this.targetOrthoScale = clamp(
        this.targetOrthoScale * factor,
        this.sceneRadius * 0.004,
        this.sceneRadius * 24,
      );
      this.targetDistance = clamp(
        this.targetOrthoScale / (2 * tanHalf),
        this.sceneRadius * 0.004,
        this.sceneRadius * 48,
      );
    } else {
      this.targetDistance = clamp(
        this.targetDistance * factor,
        this.sceneRadius * 0.004,
        this.sceneRadius * 48,
      );
      this.targetOrthoScale = clamp(
        2 * this.targetDistance * tanHalf,
        this.sceneRadius * 0.004,
        this.sceneRadius * 24,
      );
    }
  }

  /** Zoom toward the world point under normalized cursor coordinates `(ndcX, ndcY)`. */
  dollyAt(delta, ndcX, ndcY, width, height, orthographicMode = false, planeZ = null, at = null) {
    const useOrtho = Boolean(orthographicMode || this.orthographic);
    const oldScale = useOrtho ? this.targetOrthoScale : this.targetDistance;
    const anchor = at ?? this.planePoint(ndcX, ndcY, width, height, useOrtho, planeZ);
    this.dolly(delta, useOrtho);
    const newScale = useOrtho ? this.targetOrthoScale : this.targetDistance;
    if (!anchor || !(oldScale > 1e-12) || newScale === oldScale) return;
    const ratio = newScale / oldScale;
    this.targetFocus = add(anchor, scale(sub(this.targetFocus, anchor), ratio));
  }

  frame(bounds) {
    if (!bounds) return;
    this._orbitPivot = null;
    const radius = boundsRadius(bounds);
    this.targetFocus = boundsCenter(bounds);
    this.targetDistance = Math.max(radius * 2.8, this.sceneRadius * 0.02);
    this.targetOrthoScale = Math.max(2 * this.targetDistance * Math.tan(this.fov / 2), this.sceneRadius * 0.02);
  }

  setFocus(point) {
    this._orbitPivot = null;
    this.targetFocus = [...point];
  }

  /** True when the camera's target view direction is already aligned with `(axis, opposite)`. */
  isAlignedWith(axis, opposite = false, tolerance = 0.04) {
    const { back } = this.targetBasis();
    const sign = opposite ? -1 : 1;
    const vec = axis === "x" ? [sign, 0, 0] : axis === "y" ? [0, sign, 0] : [0, 0, sign];
    return dot(back, vec) >= 1 - tolerance;
  }

  setAxis(axis, opposite = false) {
    this._orbitPivot = null;
    if (axis === "z") {
      this.targetAzimuth = 0;
      this.targetPolar = opposite ? Math.PI : 0;
    } else if (axis === "x") {
      this.targetAzimuth = opposite ? -Math.PI / 2 : Math.PI / 2;
      this.targetPolar = Math.PI / 2;
    } else {
      this.targetAzimuth = opposite ? 0 : Math.PI;
      this.targetPolar = Math.PI / 2;
    }
  }

  rotateZ(direction = 1) {
    this._orbitPivot = null;
    this.targetAzimuth += direction * Math.PI / 2;
  }

  flip() {
    this._orbitPivot = null;
    this.targetPolar = wrapAngle(Math.PI - this.targetPolar);
  }
}

function basisOf(azimuth, polar) {
  const sine = Math.sin(polar);
  const cosine = Math.cos(polar);
  const back = normalize([
    sine * Math.sin(azimuth),
    -sine * Math.cos(azimuth),
    cosine,
  ]);
  const right = normalize([Math.cos(azimuth), Math.sin(azimuth), 0]);
  const up = normalize(cross(back, right));
  return { right, up, back };
}

function wrapAngle(angle) {
  return Math.atan2(Math.sin(angle), Math.cos(angle));
}

function mixAngle(current, target, amount) {
  const delta = Math.atan2(Math.sin(target - current), Math.cos(target - current));
  return current + delta * amount;
}

/** The ray parameter where `origin + t·direction` enters `box`, or null (a miss, or the eye inside it). */
export function rayBoxEntry(origin, direction, box) {
  let near = -Infinity;
  let far = Infinity;
  for (let k = 0; k < 3; k += 1) {
    const [lo, hi] = [box[k], box[k + 3]];
    if (Math.abs(direction[k]) < 1e-12) {
      if (origin[k] < lo || origin[k] > hi) return null;
      continue;
    }
    const a = (lo - origin[k]) / direction[k];
    const b = (hi - origin[k]) / direction[k];
    near = Math.max(near, Math.min(a, b));
    far = Math.min(far, Math.max(a, b));
  }
  return near <= far && near > 0 ? near : null;
}
