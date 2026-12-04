/**
 * Poses between the viewer and the engine (PHASE3-DESIGN §8). The viewer moves
 * bodies as `{translationMm, rotation}` (unit quaternion x, y, z, w); the engine
 * stores a free pose `{x, y, z, rx, ry, rz}`, mm and degrees with
 * `R = Rz(rz) · Ry(ry) · Rx(rx)`. Matrices are column-major 4×4.
 */
import type { FreePose } from "../api";

export interface QuatPose {
  translationMm: [number, number, number];
  rotation: [number, number, number, number];
}

const DEG = 180 / Math.PI;

function clean(value: number, digits = 6): number {
  const scale = 10 ** digits;
  return Math.round(value * scale) / scale + 0;
}

/** Row `r`, column `c` of a column-major 4×4. */
const at = (m: readonly number[], r: number, c: number) => m[c * 4 + r];

/** The free pose of a rigid column-major matrix. */
export function matrixToFree(m: readonly number[]): FreePose {
  const sy = -at(m, 2, 0);
  const ry = Math.asin(Math.max(-1, Math.min(1, sy)));
  let rx: number;
  let rz: number;
  if (Math.abs(sy) < 1 - 1e-9) {
    rx = Math.atan2(at(m, 2, 1), at(m, 2, 2));
    rz = Math.atan2(at(m, 1, 0), at(m, 0, 0));
  } else {
    // Gimbal lock: only rx ± rz is known; put it all in rx.
    rz = 0;
    rx = Math.atan2(-at(m, 1, 2), at(m, 1, 1));
  }
  return {
    x: clean(m[12]), y: clean(m[13]), z: clean(m[14]),
    rx: clean(rx * DEG), ry: clean(ry * DEG), rz: clean(rz * DEG),
  };
}

/** Column-major 4×4 of a quaternion pose (the viewer's `poseMatrix`). */
export function quatToMatrix(pose: QuatPose): number[] {
  const [x, y, z, w] = pose.rotation;
  const [tx, ty, tz] = pose.translationMm;
  return [
    1 - 2 * (y * y + z * z), 2 * (x * y + z * w), 2 * (x * z - y * w), 0,
    2 * (x * y - z * w), 1 - 2 * (x * x + z * z), 2 * (y * z + x * w), 0,
    2 * (x * z + y * w), 2 * (y * z - x * w), 1 - 2 * (x * x + y * y), 0,
    tx, ty, tz, 1,
  ];
}

/** The quaternion pose of a rigid column-major matrix, `w ≥ 0`. */
export function matrixToQuat(m: readonly number[]): QuatPose {
  const m00 = at(m, 0, 0), m11 = at(m, 1, 1), m22 = at(m, 2, 2);
  const trace = m00 + m11 + m22;
  let q: [number, number, number, number];
  if (trace > 0) {
    const s = Math.sqrt(trace + 1) * 2;
    q = [(at(m, 2, 1) - at(m, 1, 2)) / s, (at(m, 0, 2) - at(m, 2, 0)) / s, (at(m, 1, 0) - at(m, 0, 1)) / s, s / 4];
  } else if (m00 > m11 && m00 > m22) {
    const s = Math.sqrt(1 + m00 - m11 - m22) * 2;
    q = [s / 4, (at(m, 0, 1) + at(m, 1, 0)) / s, (at(m, 0, 2) + at(m, 2, 0)) / s, (at(m, 2, 1) - at(m, 1, 2)) / s];
  } else if (m11 > m22) {
    const s = Math.sqrt(1 + m11 - m00 - m22) * 2;
    q = [(at(m, 0, 1) + at(m, 1, 0)) / s, s / 4, (at(m, 1, 2) + at(m, 2, 1)) / s, (at(m, 0, 2) - at(m, 2, 0)) / s];
  } else {
    const s = Math.sqrt(1 + m22 - m00 - m11) * 2;
    q = [(at(m, 0, 2) + at(m, 2, 0)) / s, (at(m, 1, 2) + at(m, 2, 1)) / s, s / 4, (at(m, 1, 0) - at(m, 0, 1)) / s];
  }
  const size = Math.hypot(...q) || 1;
  const sign = q[3] < 0 ? -1 : 1;
  return {
    translationMm: [m[12], m[13], m[14]],
    rotation: q.map((v) => (sign * v) / size) as [number, number, number, number],
  };
}

/** The free pose the engine stores for a viewer pose. */
export function quatToFree(pose: QuatPose): FreePose {
  return matrixToFree(quatToMatrix(pose));
}

/** `child` in `parent`'s frame: parent⁻¹ × child, both rigid column-major 4×4. */
export function relativeMatrix(parent: readonly number[], child: readonly number[]): number[] {
  const inv = new Array<number>(16).fill(0);
  for (let r = 0; r < 3; r += 1) {
    for (let c = 0; c < 3; c += 1) inv[c * 4 + r] = parent[r * 4 + c];
    inv[12 + r] = -(parent[r * 4] * parent[12] + parent[r * 4 + 1] * parent[13] + parent[r * 4 + 2] * parent[14]);
  }
  inv[15] = 1;
  const out = new Array<number>(16).fill(0);
  for (let c = 0; c < 4; c += 1) {
    for (let r = 0; r < 4; r += 1) {
      let sum = 0;
      for (let k = 0; k < 4; k += 1) sum += inv[k * 4 + r] * child[c * 4 + k];
      out[c * 4 + r] = sum;
    }
  }
  return out;
}
