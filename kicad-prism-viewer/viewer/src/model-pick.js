// Surface picks on catalog models (System Builder SB2-48b): where a click meets a
// model and which way that surface faces. The GPU pick (an rg32uint id texture)
// says only what was hit, so this casts the camera ray against the model's
// triangles on the CPU. Kept free of the DOM and WebGPU so it can be tested on
// its own.

import { cross, dot, normalize, scale, add } from "./math.js";

/** The camera ray through a viewport point (NDC, y up), in the renderer's space: perspective only. */
export function cameraRay(camera, ndcX, ndcY, aspect) {
  const { right, up, back } = camera.basis();
  const half = Math.tan(camera.fov / 2);
  const origin = add(camera.focus, scale(back, camera.distance));
  const direction = normalize(add(add(scale(back, -1), scale(right, ndcX * half * aspect)), scale(up, ndcY * half)));
  return { origin, direction };
}

/**
 * The view ray through normalized device point (ndcX, ndcY) of a
 * view-projection `matrix`, from the camera into the scene. The projections
 * use reversed depth (math.js: near -> 1, far -> 0), so the near plane is
 * unprojected at depth 1. Null when the matrix is singular.
 */
export function matrixRay(matrix, ndcX, ndcY) {
  const inverse = invert4(Array.from(matrix, Number));
  if (!inverse) return null;
  const unproject = (depth) => {
    const out = [0, 1, 2, 3].map((row) => inverse[row] * ndcX + inverse[4 + row] * ndcY + inverse[8 + row] * depth + inverse[12 + row]);
    return out.slice(0, 3).map((value) => value / out[3]);
  };
  const near = unproject(1);
  const far = unproject(0);
  const direction = far.map((value, k) => value - near[k]);
  const length = Math.hypot(...direction);
  return length > 0 ? { origin: near, direction: direction.map((value) => value / length) } : null;
}

/** A general 4×4 inverse (column-major); null when singular. */
export function invert4(m) {
  const inv = new Array(16);
  inv[0] = m[5] * m[10] * m[15] - m[5] * m[11] * m[14] - m[9] * m[6] * m[15] + m[9] * m[7] * m[14] + m[13] * m[6] * m[11] - m[13] * m[7] * m[10];
  inv[4] = -m[4] * m[10] * m[15] + m[4] * m[11] * m[14] + m[8] * m[6] * m[15] - m[8] * m[7] * m[14] - m[12] * m[6] * m[11] + m[12] * m[7] * m[10];
  inv[8] = m[4] * m[9] * m[15] - m[4] * m[11] * m[13] - m[8] * m[5] * m[15] + m[8] * m[7] * m[13] + m[12] * m[5] * m[11] - m[12] * m[7] * m[9];
  inv[12] = -m[4] * m[9] * m[14] + m[4] * m[10] * m[13] + m[8] * m[5] * m[14] - m[8] * m[6] * m[13] - m[12] * m[5] * m[10] + m[12] * m[6] * m[9];
  inv[1] = -m[1] * m[10] * m[15] + m[1] * m[11] * m[14] + m[9] * m[2] * m[15] - m[9] * m[3] * m[14] - m[13] * m[2] * m[11] + m[13] * m[3] * m[10];
  inv[5] = m[0] * m[10] * m[15] - m[0] * m[11] * m[14] - m[8] * m[2] * m[15] + m[8] * m[3] * m[14] + m[12] * m[2] * m[11] - m[12] * m[3] * m[10];
  inv[9] = -m[0] * m[9] * m[15] + m[0] * m[11] * m[13] + m[8] * m[1] * m[15] - m[8] * m[3] * m[13] - m[12] * m[1] * m[11] + m[12] * m[3] * m[9];
  inv[13] = m[0] * m[9] * m[14] - m[0] * m[10] * m[13] - m[8] * m[1] * m[14] + m[8] * m[2] * m[13] + m[12] * m[1] * m[10] - m[12] * m[2] * m[9];
  inv[2] = m[1] * m[6] * m[15] - m[1] * m[7] * m[14] - m[5] * m[2] * m[15] + m[5] * m[3] * m[14] + m[13] * m[2] * m[7] - m[13] * m[3] * m[6];
  inv[6] = -m[0] * m[6] * m[15] + m[0] * m[7] * m[14] + m[4] * m[2] * m[15] - m[4] * m[3] * m[14] - m[12] * m[2] * m[7] + m[12] * m[3] * m[6];
  inv[10] = m[0] * m[5] * m[15] - m[0] * m[7] * m[13] - m[4] * m[1] * m[15] + m[4] * m[3] * m[13] + m[12] * m[1] * m[7] - m[12] * m[3] * m[5];
  inv[14] = -m[0] * m[5] * m[14] + m[0] * m[6] * m[13] + m[4] * m[1] * m[14] - m[4] * m[2] * m[13] - m[12] * m[1] * m[6] + m[12] * m[2] * m[5];
  inv[3] = -m[1] * m[6] * m[11] + m[1] * m[7] * m[10] + m[5] * m[2] * m[11] - m[5] * m[3] * m[10] - m[9] * m[2] * m[7] + m[9] * m[3] * m[6];
  inv[7] = m[0] * m[6] * m[11] - m[0] * m[7] * m[10] - m[4] * m[2] * m[11] + m[4] * m[3] * m[10] + m[8] * m[2] * m[7] - m[8] * m[3] * m[6];
  inv[11] = -m[0] * m[5] * m[11] + m[0] * m[7] * m[9] + m[4] * m[1] * m[11] - m[4] * m[3] * m[9] - m[8] * m[1] * m[7] + m[8] * m[3] * m[5];
  inv[15] = m[0] * m[5] * m[10] - m[0] * m[6] * m[9] - m[4] * m[1] * m[10] + m[4] * m[2] * m[9] + m[8] * m[1] * m[6] - m[8] * m[2] * m[5];
  const det = m[0] * inv[0] + m[1] * inv[4] + m[2] * inv[8] + m[3] * inv[12];
  if (Math.abs(det) < 1e-30) return null;
  return inv.map((value) => value / det);
}

function point(m, p) {
  return [0, 1, 2].map((r) => m[r] * p[0] + m[4 + r] * p[1] + m[8 + r] * p[2] + m[12 + r]);
}

function direction(m, d) {
  return [0, 1, 2].map((r) => m[r] * d[0] + m[4 + r] * d[1] + m[8 + r] * d[2]);
}

function hitsBoxDistance(origin, dir, b) {
  let near = -Infinity;
  let far = Infinity;
  for (let k = 0; k < 3; k += 1) {
    if (Math.abs(dir[k]) < 1e-15) {
      if (origin[k] < b[k] || origin[k] > b[k + 3]) return null;
      continue;
    }
    const a = (b[k] - origin[k]) / dir[k];
    const c = (b[k + 3] - origin[k]) / dir[k];
    near = Math.max(near, Math.min(a, c));
    far = Math.min(far, Math.max(a, c));
  }
  if (far < Math.max(near, 0)) return null;
  return near > 0 ? near : 0;
}

function hitsBox(origin, dir, b) {
  return hitsBoxDistance(origin, dir, b) !== null;
}

const BVH_THRESHOLD = 48;
const BVH_LEAF = 8;
const bvhCache = new WeakMap();

/** Build a lightweight midpoint-split AABB-BVH over a primitive's triangles for 60 FPS hover picking. */
function primitiveBvh(primitive) {
  if (bvhCache.has(primitive)) return bvhCache.get(primitive);
  const p = primitive.position;
  const indices = primitive.indices;
  const triCount = Math.floor((indices ? indices.length : p.length / 3) / 3);
  if (triCount <= BVH_THRESHOLD) {
    bvhCache.set(primitive, null);
    return null;
  }
  const order = new Uint32Array(triCount);
  const centroids = new Float32Array(triCount * 3);
  const triBounds = new Float32Array(triCount * 6);
  for (let t = 0; t < triCount; t += 1) {
    order[t] = t;
    const i0 = (indices ? indices[t * 3] : t * 3) * 3;
    const i1 = (indices ? indices[t * 3 + 1] : t * 3 + 1) * 3;
    const i2 = (indices ? indices[t * 3 + 2] : t * 3 + 2) * 3;
    for (let k = 0; k < 3; k += 1) {
      const a = p[i0 + k];
      const b = p[i1 + k];
      const c = p[i2 + k];
      triBounds[t * 6 + k] = Math.min(a, b, c);
      triBounds[t * 6 + k + 3] = Math.max(a, b, c);
      centroids[t * 3 + k] = (a + b + c) / 3;
    }
  }
  const build = (start, end) => {
    const box = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
    const cMin = [Infinity, Infinity, Infinity];
    const cMax = [-Infinity, -Infinity, -Infinity];
    for (let i = start; i < end; i += 1) {
      const t = order[i];
      for (let k = 0; k < 3; k += 1) {
        if (triBounds[t * 6 + k] < box[k]) box[k] = triBounds[t * 6 + k];
        if (triBounds[t * 6 + k + 3] > box[k + 3]) box[k + 3] = triBounds[t * 6 + k + 3];
        const c = centroids[t * 3 + k];
        if (c < cMin[k]) cMin[k] = c;
        if (c > cMax[k]) cMax[k] = c;
      }
    }
    if (end - start <= BVH_LEAF) return { box, start, end };
    let axis = 0;
    let span = cMax[0] - cMin[0];
    if (cMax[1] - cMin[1] > span) { axis = 1; span = cMax[1] - cMin[1]; }
    if (cMax[2] - cMin[2] > span) { axis = 2; span = cMax[2] - cMin[2]; }
    if (span < 1e-12) return { box, start, end };
    const midVal = (cMin[axis] + cMax[axis]) * 0.5;
    let left = start;
    let right = end - 1;
    while (left <= right) {
      if (centroids[order[left] * 3 + axis] < midVal) left += 1;
      else {
        const tmp = order[left];
        order[left] = order[right];
        order[right] = tmp;
        right -= 1;
      }
    }
    if (left === start || left === end) left = (start + end) >> 1;
    return { box, left: build(start, left), right: build(left, end) };
  };
  const bvh = { order, root: build(0, triCount) };
  bvhCache.set(primitive, bvh);
  return bvh;
}

function testTriangle(p, indices, triIndex, origin, dir, best) {
  const base = triIndex * 3;
  const a = (indices ? indices[base] : base) * 3;
  const b = (indices ? indices[base + 1] : base + 1) * 3;
  const c = (indices ? indices[base + 2] : base + 2) * 3;
  const e1 = [p[b] - p[a], p[b + 1] - p[a + 1], p[b + 2] - p[a + 2]];
  const e2 = [p[c] - p[a], p[c + 1] - p[a + 1], p[c + 2] - p[a + 2]];
  const h = cross(dir, e2);
  const det = dot(e1, h);
  if (Math.abs(det) < 1e-18) return best;
  const s = [origin[0] - p[a], origin[1] - p[a + 1], origin[2] - p[a + 2]];
  const u = dot(s, h) / det;
  if (u < 0 || u > 1) return best;
  const q = cross(s, e1);
  const v = dot(dir, q) / det;
  if (v < 0 || u + v > 1) return best;
  const t = dot(e2, q) / det;
  if (t > 1e-12 && (!best || t < best.t)) return { t, normal: cross(e1, e2) };
  return best;
}

/**
 * The nearest triangle a local-space ray meets (Möller–Trumbore), as the ray parameter and the
 * triangle's geometric normal; null without a hit. Primitives are `loadGltf`'s: `position`, `indices`
 * (or none: a triangle list), `bounds`. Large primitives automatically use a cached AABB-BVH.
 */
export function rayTriangles(primitives, origin, dir) {
  let best = null;
  for (const primitive of primitives) {
    if (primitive.bounds) {
      const boxT = hitsBoxDistance(origin, dir, primitive.bounds);
      if (boxT === null || (best && boxT >= best.t)) continue;
    }
    const p = primitive.position;
    const indices = primitive.indices;
    const bvh = primitiveBvh(primitive);
    if (bvh) {
      const stack = [bvh.root];
      while (stack.length) {
        const node = stack.pop();
        const boxT = hitsBoxDistance(origin, dir, node.box);
        if (boxT === null || (best && boxT >= best.t)) continue;
        if (node.left) {
          const tL = hitsBoxDistance(origin, dir, node.left.box);
          const tR = hitsBoxDistance(origin, dir, node.right.box);
          if (tL !== null && tR !== null) {
            if (tL < tR) { stack.push(node.right, node.left); }
            else { stack.push(node.left, node.right); }
          } else if (tL !== null) stack.push(node.left);
          else if (tR !== null) stack.push(node.right);
        } else {
          for (let i = node.start; i < node.end; i += 1) {
            best = testTriangle(p, indices, bvh.order[i], origin, dir, best);
          }
        }
      }
      continue;
    }
    const count = Math.floor((indices ? indices.length : p.length / 3) / 3);
    for (let t = 0; t < count; t += 1) {
      best = testTriangle(p, indices, t, origin, dir, best);
    }
  }
  return best;
}

function rayBoxFace(origin, dir, b) {
  let near = -Infinity;
  let far = Infinity;
  let nearAxis = 0;
  let nearSign = 1;
  let farAxis = 0;
  let farSign = 1;
  for (let k = 0; k < 3; k += 1) {
    if (Math.abs(dir[k]) < 1e-15) {
      if (origin[k] < b[k] || origin[k] > b[k + 3]) return null;
      continue;
    }
    const t0 = (b[k] - origin[k]) / dir[k];
    const t1 = (b[k + 3] - origin[k]) / dir[k];
    const lo = t0 <= t1 ? t0 : t1;
    const hi = t0 <= t1 ? t1 : t0;
    const loSign = t0 <= t1 ? -1 : 1;
    const hiSign = t0 <= t1 ? 1 : -1;
    if (lo > near) { near = lo; nearAxis = k; nearSign = loSign; }
    if (hi < far) { far = hi; farAxis = k; farSign = hiSign; }
  }
  if (far < Math.max(near, 1e-12)) return null;
  const hitT = near > 1e-12 ? near : far;
  const axis = near > 1e-12 ? nearAxis : farAxis;
  const sign = near > 1e-12 ? nearSign : farSign;
  const normal = [0, 0, 0];
  normal[axis] = sign;
  return { t: hitT, normal };
}

/**
 * Where a world ray meets the nearest oriented bounding box (`{key, matrix, bounds}`,
 * matrix: local space → world, column-major): `{key, point, normal}` in world space,
 * with unit normal facing the camera; null when nothing is hit.
 */
export function boxSurfaceHit(boxes, ray) {
  let best = null;
  for (const box of boxes) {
    if (!box?.bounds || box.bounds.length < 6) continue;
    const inverse = invert4(box.matrix);
    if (!inverse) continue;
    const origin = point(inverse, ray.origin);
    const dir = direction(inverse, ray.direction);
    const hit = rayBoxFace(origin, dir, box.bounds);
    if (!hit) continue;
    const world = point(box.matrix, add(origin, scale(dir, hit.t)));
    const distance = Math.hypot(world[0] - ray.origin[0], world[1] - ray.origin[1], world[2] - ray.origin[2]);
    if (best && distance >= best.distance) continue;
    const transposed = [inverse[0], inverse[4], inverse[8], 0, inverse[1], inverse[5], inverse[9], 0,
      inverse[2], inverse[6], inverse[10], 0, 0, 0, 0, 1];
    let normal = normalize(direction(transposed, hit.normal));
    if (dot(normal, ray.direction) > 0) normal = scale(normal, -1);
    best = { key: box.key, point: world, normal, distance };
  }
  return best ? { key: best.key, point: best.point, normal: best.normal } : null;
}

/**
 * Nearest surface hit across both GLB triangle models and oriented board boxes.
 */
export function anySurfaceHit(models, boxes, ray) {
  const mHit = models.length ? surfaceHit(models, ray) : null;
  const bHit = boxes.length ? boxSurfaceHit(boxes, ray) : null;
  if (!mHit) return bHit;
  if (!bHit) return mHit;
  const dM = Math.hypot(mHit.point[0] - ray.origin[0], mHit.point[1] - ray.origin[1], mHit.point[2] - ray.origin[2]);
  const dB = Math.hypot(bHit.point[0] - ray.origin[0], bHit.point[1] - ray.origin[1], bHit.point[2] - ray.origin[2]);
  return dM <= dB ? mHit : bHit;
}

/**
 * Where a world ray meets the nearest of `models` (`{key, matrix, primitives}`, matrix: model space →
 * world, column-major): `{key, point, normal}` in world space, the normal unit length and facing the
 * ray's origin; null when nothing is hit.
 */
export function surfaceHit(models, ray) {
  let best = null;
  for (const model of models) {
    const inverse = invert4(model.matrix);
    if (!inverse) continue;
    const origin = point(inverse, ray.origin);
    const dir = direction(inverse, ray.direction);
    const hit = rayTriangles(model.primitives, origin, dir);
    if (!hit) continue;
    const world = point(model.matrix, add(origin, scale(dir, hit.t)));
    const distance = Math.hypot(...world.map((value, index) => value - ray.origin[index]));
    if (best && distance >= best.distance) continue;
    // Normals take the inverse transpose; for the rigid, uniformly scaled models here that is the
    // matrix itself up to length, which normalising removes.
    const transposed = [inverse[0], inverse[4], inverse[8], 0, inverse[1], inverse[5], inverse[9], 0,
      inverse[2], inverse[6], inverse[10], 0, 0, 0, 0, 1];
    let normal = normalize(direction(transposed, hit.normal));
    if (dot(normal, ray.direction) > 0) normal = scale(normal, -1);
    best = { key: model.key, point: world, normal, distance };
  }
  if (!best) return null;
  return { key: best.key, point: best.point, normal: best.normal };
}

function aabbOverlap(a, b) {
  return a[0] <= b[3] && a[3] >= b[0]
    && a[1] <= b[4] && a[4] >= b[1]
    && a[2] <= b[5] && a[5] >= b[2];
}

/** Squared distance from point `pt` to triangle `(a, b, c)` (Ericson, Real-Time Collision Detection). */
function pointTriangleDistSq(pt, a, b, c) {
  const ab = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const ac = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
  const ap = [pt[0] - a[0], pt[1] - a[1], pt[2] - a[2]];
  const d1 = dot(ab, ap);
  const d2 = dot(ac, ap);
  if (d1 <= 0 && d2 <= 0) return dot(ap, ap);

  const bp = [pt[0] - b[0], pt[1] - b[1], pt[2] - b[2]];
  const d3 = dot(ab, bp);
  const d4 = dot(ac, bp);
  if (d3 >= 0 && d4 <= d3) return dot(bp, bp);

  const vc = d1 * d4 - d3 * d2;
  if (vc <= 0 && d1 >= 0 && d3 <= 0) {
    const v = d1 / (d1 - d3);
    const q = [a[0] + v * ab[0] - pt[0], a[1] + v * ab[1] - pt[1], a[2] + v * ab[2] - pt[2]];
    return dot(q, q);
  }

  const cp = [pt[0] - c[0], pt[1] - c[1], pt[2] - c[2]];
  const d5 = dot(ab, cp);
  const d6 = dot(ac, cp);
  if (d6 >= 0 && d5 <= d6) return dot(cp, cp);

  const vb = d5 * d2 - d1 * d6;
  if (vb <= 0 && d2 >= 0 && d6 <= 0) {
    const w = d2 / (d2 - d6);
    const q = [a[0] + w * ac[0] - pt[0], a[1] + w * ac[1] - pt[1], a[2] + w * ac[2] - pt[2]];
    return dot(q, q);
  }

  const va = d3 * d6 - d5 * d4;
  if (va <= 0 && (d4 - d3) >= 0 && (d5 - d6) >= 0) {
    const w = (d4 - d3) / ((d4 - d3) + (d5 - d6));
    const q = [b[0] + w * (c[0] - b[0]) - pt[0], b[1] + w * (c[1] - b[1]) - pt[1], b[2] + w * (c[2] - b[2]) - pt[2]];
    return dot(q, q);
  }

  const denom = 1 / (va + vb + vc);
  const v = vb * denom;
  const w = vc * denom;
  const q = [a[0] + ab[0] * v + ac[0] * w - pt[0], a[1] + ab[1] * v + ac[1] * w - pt[1], a[2] + ab[2] * v + ac[2] * w - pt[2]];
  return dot(q, q);
}

/**
 * Closest squared distance between segment `s0..s1` and triangle `(a, b, c)` in local coordinates.
 * Tests exact segment-vs-triangle piercing first (returns 0), then samples endpoints & midpoint.
 */
function segmentTriangleDistSq(s0, s1, a, b, c) {
  const seg = [s1[0] - s0[0], s1[1] - s0[1], s1[2] - s0[2]];
  const len = Math.hypot(seg[0], seg[1], seg[2]);
  if (len > 1e-12) {
    const dir = [seg[0] / len, seg[1] / len, seg[2] / len];
    const e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const e2 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const h = cross(dir, e2);
    const det = dot(e1, h);
    if (Math.abs(det) > 1e-15) {
      const sv = [s0[0] - a[0], s0[1] - a[1], s0[2] - a[2]];
      const u = dot(sv, h) / det;
      if (u >= 0 && u <= 1) {
        const q = cross(sv, e1);
        const v = dot(dir, q) / det;
        if (v >= 0 && u + v <= 1) {
          const t = dot(e2, q) / det;
          if (t >= 0 && t <= len) return 0;
        }
      }
    }
  }
  const mid = [(s0[0] + s1[0]) * 0.5, (s0[1] + s1[1]) * 0.5, (s0[2] + s1[2]) * 0.5];
  return Math.min(
    pointTriangleDistSq(s0, a, b, c),
    pointTriangleDistSq(s1, a, b, c),
    pointTriangleDistSq(mid, a, b, c),
  );
}

function minSegmentPrimitiveDistSq(primitive, s0, s1, queryBox, rSq) {
  if (primitive.bounds && !aabbOverlap(primitive.bounds, queryBox)) return Infinity;
  const p = primitive.position;
  const indices = primitive.indices;
  let best = rSq;
  const checkTri = (triIndex) => {
    const base = triIndex * 3;
    const i0 = (indices ? indices[base] : base) * 3;
    const i1 = (indices ? indices[base + 1] : base + 1) * 3;
    const i2 = (indices ? indices[base + 2] : base + 2) * 3;
    const a = [p[i0], p[i0 + 1], p[i0 + 2]];
    const b = [p[i1], p[i1 + 1], p[i1 + 2]];
    const c = [p[i2], p[i2 + 1], p[i2 + 2]];
    const d2 = segmentTriangleDistSq(s0, s1, a, b, c);
    if (d2 < best) best = d2;
  };
  const bvh = primitiveBvh(primitive);
  if (bvh) {
    const stack = [bvh.root];
    while (stack.length > 0 && best > 0) {
      const node = stack.pop();
      if (!aabbOverlap(node.box, queryBox)) continue;
      if (node.left) {
        stack.push(node.left, node.right);
      } else {
        for (let i = node.start; i < node.end; i += 1) {
          checkTri(bvh.order[i]);
          if (best === 0) break;
        }
      }
    }
    return best;
  }
  const triCount = Math.floor((indices ? indices.length : p.length / 3) / 3);
  for (let t = 0; t < triCount; t += 1) {
    checkTri(t);
    if (best === 0) break;
  }
  return best;
}

/**
 * BVH-accelerated 3D tube-vs-structure triangle clash detector (Phase 5).
 * `tubes`: `{harness, id, samplesMm, radiusMm}[]` in world mm.
 * `models`: `{key, matrix, primitives}[]` where `matrix` maps model local space -> world units
 * (`unitScale` converts mm to world units, default `0.001` for metres).
 * Returns one deepest clash per `(harness, bundle, occurrence)`:
 * `{harness, bundle, occurrence, atMm, penetrationMm}`.
 */
export function tubeMeshClashes(tubes, models, { clearanceMm = 0, unitScale = 0.001 } = {}) {
  if (!tubes?.length || !models?.length) return [];
  const prepared = [];
  for (const model of models) {
    if (!model?.primitives?.length || !model.matrix) continue;
    const inverse = invert4(model.matrix);
    if (!inverse) continue;
    // Max column length of `inverse` bounds how much a world radius stretches in model-local space.
    const colScale = Math.max(
      Math.hypot(inverse[0], inverse[1], inverse[2]),
      Math.hypot(inverse[4], inverse[5], inverse[6]),
      Math.hypot(inverse[8], inverse[9], inverse[10]),
    );
    const invScale = colScale > 1e-12 ? colScale : 1;
    prepared.push({ key: model.key, inverse, invScale, primitives: model.primitives });
  }
  if (!prepared.length) return [];

  const clashes = [];
  for (const tube of tubes) {
    if (!tube || tube.violation || tube.harness === "@pathways" || tube.harness === "@airwires") continue;
    if (String(tube.id).includes(":")) continue;
    const s = tube.samplesMm;
    const count = Math.floor((s?.length ?? 0) / 3);
    if (count < 2) continue;
    const radiusMm = (Number(tube.radiusMm) || 1.5) + Math.max(0, Number(clearanceMm) || 0);
    const radiusWorld = radiusMm * unitScale;

    for (const model of prepared) {
      const rLocal = radiusWorld * model.invScale;
      const rLocalSq = rLocal * rLocal;
      let deepest = null;
      // Skip the very first and last connector-entry spans so board-mating connectors don't false-positive.
      const startSpan = count > 4 ? 1 : 0;
      const endSpan = count > 4 ? count - 2 : count - 1;
      for (let i = startSpan; i < endSpan; i += 1) {
        const w0 = [s[i * 3] * unitScale, s[i * 3 + 1] * unitScale, s[i * 3 + 2] * unitScale];
        const w1 = [s[i * 3 + 3] * unitScale, s[i * 3 + 4] * unitScale, s[i * 3 + 5] * unitScale];
        const l0 = point(model.inverse, w0);
        const l1 = point(model.inverse, w1);
        const queryBox = [
          Math.min(l0[0], l1[0]) - rLocal,
          Math.min(l0[1], l1[1]) - rLocal,
          Math.min(l0[2], l1[2]) - rLocal,
          Math.max(l0[0], l1[0]) + rLocal,
          Math.max(l0[1], l1[1]) + rLocal,
          Math.max(l0[2], l1[2]) + rLocal,
        ];
        for (const primitive of model.primitives) {
          const d2 = minSegmentPrimitiveDistSq(primitive, l0, l1, queryBox, rLocalSq);
          if (d2 < rLocalSq) {
            const distMm = Math.sqrt(d2) / (model.invScale * unitScale);
            const penetrationMm = Math.max(0.01, Math.round((radiusMm - distMm) * 100) / 100);
            if (!deepest || penetrationMm > deepest.penetrationMm) {
              deepest = {
                harness: tube.harness,
                bundle: String(tube.id),
                occurrence: model.key,
                atMm: [
                  Math.round(((s[i * 3] + s[i * 3 + 3]) * 0.5) * 100) / 100,
                  Math.round(((s[i * 3 + 1] + s[i * 3 + 4]) * 0.5) * 100) / 100,
                  Math.round(((s[i * 3 + 2] + s[i * 3 + 5]) * 0.5) * 100) / 100,
                ],
                penetrationMm,
              };
            }
          }
        }
      }
      if (deepest) clashes.push(deepest);
    }
  }
  return clashes;
}
