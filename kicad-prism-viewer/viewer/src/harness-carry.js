// Harnesses carried along while what they are on moves. Until the host has the
// new places, each bundle end on a moving body goes with it and the bundle gives
// way evenly up to its other end, so that a harness never lags the gizmo.

import { rigidInverse } from "./move-gizmo.js";

const sameMatrix = (a, b) => a.length === b.length && a.every((value, i) => Math.abs(value - b[i]) < 1e-4);

function multiply(a, b) {
  const out = new Array(16);
  for (let c = 0; c < 4; c += 1) {
    for (let r = 0; r < 4; r += 1) out[c * 4 + r] = [0, 1, 2, 3].reduce((sum, k) => sum + a[k * 4 + r] * b[c * 4 + k], 0);
  }
  return out;
}

/**
 * How far each occurrence in `shown` is from where the harnesses in `base` have it: path → matrix. That is its
 * `harnessMatrix` when the host has moved it since, else its place in `base`.
 */
export function moveDeltas(base, shown) {
  const deltas = new Map();
  const before = new Map((base?.occurrences ?? []).map((item) => [item.path, item.harnessMatrix ?? item.worldMatrix]));
  for (const item of shown?.occurrences ?? []) {
    const was = before.get(item.path);
    if (was && item.worldMatrix && !sameMatrix(was, item.worldMatrix)) deltas.set(item.path, multiply(item.worldMatrix, rigidInverse(was)));
  }
  return deltas;
}

/** Where matrix `m` takes the sample at `i` in `samples`, less where it was. */
function shift(m, samples, i) {
  const [x, y, z] = [samples[3 * i], samples[3 * i + 1], samples[3 * i + 2]];
  return [0, 1, 2].map((k) => m[k] * x + m[4 + k] * y + m[8 + k] * z + m[12 + k] - samples[3 * i + k]);
}

const ease = (t) => t * t * (3 - 2 * t);

/** `samples` with its first end carried by matrix `ma` and its last by `mb`, either null. Both by one: all of it. */
function carried(samples, ma, mb) {
  const count = samples.length / 3;
  const along = [0];
  for (let i = 1; i < count; i += 1) {
    along.push(along[i - 1] + Math.hypot(...[0, 1, 2].map((k) => samples[3 * i + k] - samples[3 * i - 3 + k])));
  }
  const total = along[count - 1] || 1;
  const out = [...samples];
  for (let i = 0; i < count; i += 1) {
    const share = ease(along[i] / total);
    for (const [m, w] of [[ma, 1 - share], [mb, share]]) {
      if (m && w) shift(m, samples, i).forEach((d, k) => { out[3 * i + k] += w * d; });
    }
  }
  return out;
}

/** The harnesses with every bundle end on a moved body (`segment.ends`, paths) carried by its move in `deltas`. */
export function carryHarnesses(harnesses, deltas) {
  if (!deltas?.size || !Array.isArray(harnesses)) return harnesses;
  return harnesses.map((entry) => {
    let changed = false;
    const segments = (entry.segments ?? []).map((segment) => {
      const [ma, mb] = [0, 1].map((end) => deltas.get(segment.ends?.[end]) ?? null);
      if (!ma && !mb) return segment;
      changed = true;
      const move = (m, at) => (m && at ? at.map((v, k) => v + shift(m, at, 0)[k]) : at);
      return {
        ...segment, samplesMm: carried(segment.samplesMm, ma, mb),
        ...(segment.box ? { box: { ...segment.box, acrossMm: move(ma, segment.box.acrossMm) } } : {}),
        strands: segment.strands?.map((s) => (s.endsMm ? { ...s, endsMm: [move(ma, s.endsMm[0]), move(mb, s.endsMm[1])] } : s)),
      };
    });
    return changed ? { ...entry, segments } : entry;
  });
}
