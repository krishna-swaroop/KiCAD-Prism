// Harness tubes carried along while a body moves (System Builder 4c). The host
// routes properly once the move is saved; until then each tube end fixed to a
// moving body goes with it, and the tube bends like a rope from there to its
// first waypoint (or its far end), so the harness never lags the gizmo.

import { rigidInverse } from "./move-gizmo.js";

/** `a · b`, column-major 4×4. */
function multiply(a, b) {
  const out = new Array(16).fill(0);
  for (let c = 0; c < 4; c += 1) {
    for (let r = 0; r < 4; r += 1) {
      for (let k = 0; k < 4; k += 1) out[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k];
    }
  }
  return out;
}

const sameMatrix = (a, b) => a.length === b.length && a.every((value, i) => Math.abs(value - b[i]) < 1e-9);

/** Each occurrence `shown` moves away from `base`, as the move from where it was: path → matrix. */
export function moveDeltas(base, shown) {
  const deltas = new Map();
  if (!base || !shown || base === shown) return deltas;
  const before = new Map((base.occurrences ?? []).map((item) => [item.path, item.worldMatrix]));
  for (const item of shown.occurrences ?? []) {
    const was = before.get(item.path);
    if (was && item.worldMatrix && !sameMatrix(was, item.worldMatrix)) {
      deltas.set(item.path, multiply(item.worldMatrix, rigidInverse(was)));
    }
  }
  return deltas;
}

/** Where matrix `m` takes the sample at `i` in `samples`, less where it was. */
function shift(m, samples, i) {
  const [x, y, z] = [samples[3 * i], samples[3 * i + 1], samples[3 * i + 2]];
  return [m[0] * x + m[4] * y + m[8] * z + m[12] - x, m[1] * x + m[5] * y + m[9] * z + m[13] - y,
    m[2] * x + m[6] * y + m[10] * z + m[14] - z];
}

/** The sample nearest each of `points`, in order along the tube. */
function nearestSamples(samples, points) {
  const count = samples.length / 3;
  return points.map((p) => {
    let best = 0;
    let bestDistance = Infinity;
    for (let i = 0; i < count; i += 1) {
      const d = Math.hypot(samples[3 * i] - p[0], samples[3 * i + 1] - p[1], samples[3 * i + 2] - p[2]);
      if (d < bestDistance) [best, bestDistance] = [i, d];
    }
    return best;
  }).sort((a, b) => a - b);
}

const ease = (t) => t * t * (3 - 2 * t);

/** `samples` with end `a` carried by matrix `ma` and end `b` by `mb` (either null), easing out by the pins. */
function carried(samples, ma, mb, pins) {
  const count = samples.length / 3;
  const along = [0];
  for (let i = 1; i < count; i += 1) {
    along.push(along[i - 1] + Math.hypot(samples[3 * i] - samples[3 * i - 3], samples[3 * i + 1] - samples[3 * i - 2],
      samples[3 * i + 2] - samples[3 * i - 1]));
  }
  // Waypoints stay where the route put them: a moving end only drags the run up to the nearest one.
  const stopA = along[pins.length ? pins[0] : count - 1];
  const stopB = along[pins.length ? pins[pins.length - 1] : 0];
  const total = along[count - 1];
  const out = [...samples];
  for (let i = 0; i < count; i += 1) {
    const s = along[i];
    const wa = ma && stopA > 0 ? ease(Math.max(0, 1 - s / stopA)) : 0;
    const wb = mb && total - stopB > 0 ? ease(Math.max(0, (s - stopB) / (total - stopB))) : 0;
    const da = wa ? shift(ma, samples, i) : [0, 0, 0];
    const db = wb ? shift(mb, samples, i) : [0, 0, 0];
    for (let k = 0; k < 3; k += 1) out[3 * i + k] += wa * da[k] + wb * db[k];
  }
  return out;
}

/**
 * The harnesses with every tube end on a moved body (`segment.ends`, body paths) carried by that body's
 * move (`deltas`, from `moveDeltas`). Unchanged when nothing they hang on moved.
 */
export function carryHarnesses(harnesses, deltas) {
  if (!deltas?.size || !Array.isArray(harnesses)) return harnesses;
  return harnesses.map((entry) => {
    let changed = false;
    const segments = (entry.segments ?? []).map((segment) => {
      const [a, b] = Array.isArray(segment.ends) ? segment.ends : [];
      const ma = (a != null && deltas.get(a)) || null;
      const mb = (b != null && deltas.get(b)) || null;
      if ((!ma && !mb) || !Array.isArray(segment.samplesMm) || segment.samplesMm.length < 6) return segment;
      changed = true;
      const prefix = `${segment.id}:`;
      const waypoints = (entry.handles ?? []).filter((h) => h.kind === "waypoint" && String(h.id).startsWith(prefix));
      const pins = nearestSamples(segment.samplesMm, waypoints.map((h) => h.positionMm));
      // Wires terminate in pins on the moving bodies: the pins go with them.
      const move = (m, at) => (m && at ? at.map((_, k) => at[k] + shift(m, at, 0)[k]) : at);
      const strands = Array.isArray(segment.strands)
        ? segment.strands.map((s) => (s.endsMm ? { ...s, endsMm: [move(ma, s.endsMm[0]), move(mb, s.endsMm[1])] } : s))
        : segment.strands;
      return { ...segment, samplesMm: carried(segment.samplesMm, ma, mb, pins), ...(strands ? { strands } : {}) };
    });
    return changed ? { ...entry, segments } : entry;
  });
}
