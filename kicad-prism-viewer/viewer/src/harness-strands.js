// What a bundle is drawn as: each wire a tube of its own, and round them the
// jackets, braids and sleeves, each over its own stretch.
//
// A strand sits at (xMm, yMm) in the bundle's cross section, carried along the
// centreline's rotation-minimising frame (tube-mesh.js). A twisted one also
// turns about its middle: `ringMm` out, at `phase + 2π·s/layMm` for arc length s.
//
// At a connector a wire leaves its place in the section for its contact
// (`endsMm`). Where bundles meet (`nodes`), the same wire has a different place
// in each: near there it leaves both for the point between them, so that it runs
// on unbroken.
//
// The work is bounded: past STRAND_SAMPLE_BUDGET samples the remaining bundles
// draw as single tubes.

import { cross } from "./math.js";
import { rmfNormals, tangents } from "./tube-mesh.js";

/** The most samples all strands together may take. */
export const STRAND_SAMPLE_BUDGET = 100_000;
/** Vertices round a wire, and round what covers one. */
const WIRE_RING = 10;
const COVER_RING = 24;
const BOX_RING = 16;
/** Samples per turn of a twisted wire. */
const PER_TURN = 12;
/** How far from the back of a connector wires spread to their contacts, mm; more when the contacts are far apart. */
const FAN_MM = 15;
/** How far from a branch a wire leaves its place in the section, mm. */
const JOIN_MM = 10;
const FAN_STEPS = 8;
/** The shortest a covering is drawn, mm. */
const LEAST_MM = 2;

const smooth = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
const apart = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
const turning = (s) => s.ringMm > 0 && s.layMm > 0;

/** The bundle's centreline and what is needed to place its strands. */
function centreline(tube) {
  const raw = [];
  const at = [];
  for (let i = 0; i + 2 < tube.samplesMm.length; i += 3) {
    const p = [tube.samplesMm[i], tube.samplesMm[i + 1], tube.samplesMm[i + 2]];
    const gap = raw.length ? apart(raw[raw.length - 1], p) : 0;
    if (raw.length && gap < 1e-6) continue;
    at.push(raw.length ? at[at.length - 1] + gap : 0);
    raw.push(p);
  }
  if (raw.length < 2) return null;
  const length = at[at.length - 1];
  // A wire keeps to its contact inside the connector.
  const leads = [0, 1].map((end) => Math.min(length / 4, tube.leadMm?.[end] ?? 0));
  const fans = [0, 1].map((end) => {
    const here = end ? raw[raw.length - 1] : raw[0];
    const spread = Math.max(0, ...tube.strands.map((s) => (s.endsMm?.[end] ? apart(s.endsMm[end], here) : 0)));
    return Math.min((length - leads[0] - leads[1]) / 3, spread ? Math.max(FAN_MM, 1.2 * spread) : JOIN_MM);
  });
  // The points every strand has, and between them the ones only a twisted wire needs.
  const marks = at.map((s) => [s, true]);
  for (let k = 1; k <= FAN_STEPS; k += 1) marks.push([leads[0] + (fans[0] * k) / FAN_STEPS, true], [length - leads[1] - (fans[1] * k) / FAN_STEPS, true]);
  leads.forEach((lead, end) => { if (lead) marks.push([end ? length - lead : lead, true]); });
  // Nothing goes round the wires of a connector until they have come together.
  const bare = [0, 1].map((end) => (leads[end] || tube.strands.some((s) => s.endsMm?.[end]) ? leads[end] + fans[end] : 0));
  const lays = tube.strands.filter(turning).map((s) => s.layMm);
  if (lays.length) for (let step = Math.min(...lays) / PER_TURN, s = step; s < length; s += step) marks.push([s, false]);
  marks.sort((a, b) => a[0] - b[0] || Number(b[1]) - Number(a[1]));
  const arc = [];
  const coarse = [];
  for (const [s, wanted] of marks) {
    const last = arc.length - 1;
    if (last >= 0 && s - arc[last] < 1e-3) coarse[last] ||= wanted;
    else { arc.push(s); coarse.push(wanted); }
  }
  let from = 0;
  const points = arc.map((s) => {
    while (from + 2 < raw.length && at[from + 1] < s) from += 1;
    const t = (s - at[from]) / (at[from + 1] - at[from]);
    return raw[from].map((v, k) => v + (raw[from + 1][k] - v) * t);
  });
  const t = tangents(points);
  const n = rmfNormals(points);
  return { points, arc, coarse, length, leads, fans, bare, n, b: points.map((_, i) => cross(t[i], n[i])) };
}

/** Where `s` is in the section at sample `i`, before it leaves for a contact or a branch. */
function placeAt(s, arc) {
  const angle = turning(s) ? (s.phase || 0) + (2 * Math.PI * arc) / s.layMm : 0;
  return turning(s) ? [s.xMm + s.ringMm * Math.cos(angle), s.yMm + s.ringMm * Math.sin(angle)] : [s.xMm, s.yMm];
}

const worldAt = (line, i, [u, v]) => [0, 1, 2].map((k) => line.points[i][k] + u * line.n[i][k] + v * line.b[i][k]);

/** One strand's polyline; `ends` are the points it leaves the section for. */
function strandSamples(line, s, ends) {
  const { points, arc, coarse, length, leads, fans, bare, n, b } = line;
  const last = points.length - 1;
  const targets = ends.map((at, end) => {
    if (!at) return null;
    const i = end ? last : 0;
    const d = at.map((v, k) => v - points[i][k]);
    return [n[i], b[i]].map((axis) => d[0] * axis[0] + d[1] * axis[1] + d[2] * axis[2]);
  });
  const trim = [0, 1].map((end) => Math.max(s.trimMm?.[end] || 0, s.cover ? bare[end] : 0));
  let [from, to] = [trim[0], length - trim[1]];
  // One round a branch reaches as far along the bundle however long that is.
  if (s.reachMm) [from, to] = s.reachMm[1] ? [Math.max(0, length - s.reachMm[1]), length] : [0, Math.min(length, s.reachMm[0])];
  // Too short for its insets, a covering keeps half of the bundle.
  else if (to - from < LEAST_MM) [from, to] = [length / 4, (3 * length) / 4];
  const every = turning(s);
  const out = [];
  const push = (at, i, j, t) => {
    let [u, v] = placeAt(s, at);
    targets.forEach((target, end) => {
      const w = target ? 1 - smooth(((end ? length - at : at) - leads[end]) / fans[end]) : 0;
      if (w) [u, v] = [u + (target[0] - u) * w, v + (target[1] - v) * w];
    });
    const mix = (of, k) => of[i][k] + (of[j][k] - of[i][k]) * t;
    for (let k = 0; k < 3; k += 1) out.push(mix(points, k) + u * mix(n, k) + v * mix(b, k));
  };
  const between = (at) => {
    let i = 0;
    while (i + 1 < last && arc[i + 1] < at) i += 1;
    push(at, i, i + 1, (at - arc[i]) / (arc[i + 1] - arc[i]));
  };
  if (from > 0) between(from);
  // No point twice: a tube has no direction there. The cut ends are their own.
  const [low, high] = [from > 0 ? from + 1e-3 : -1, to < length ? to - 1e-3 : length + 1];
  for (let i = 0; i <= last; i += 1) if ((every || coarse[i]) && arc[i] > low && arc[i] < high) push(arc[i], i, i, 0);
  if (to < length) between(to);
  return out;
}

const cost = (line, strands) => {
  const coarse = line.coarse.filter(Boolean).length;
  return strands.reduce((sum, s) => sum + (turning(s) ? line.arc.length : coarse), 0);
};

/** Where every wire of these bundles goes at each branch: by `node wire`, the middle of its places there. */
function joints(lines) {
  const met = new Map();
  for (const { tube, line } of lines) {
    if (!line) continue;
    [0, line.points.length - 1].forEach((i, end) => {
      const node = tube.nodes?.[end];
      if (node == null) return;
      for (const s of tube.strands) {
        if (s.cover || s.endsMm?.[end]) continue;
        const key = `${node} ${s.id}`;
        met.set(key, [...(met.get(key) ?? []), worldAt(line, i, placeAt(s, line.arc[i]))]);
      }
    });
  }
  const out = new Map();
  for (const [key, places] of met) {
    if (places.length > 1) out.set(key, [0, 1, 2].map((k) => places.reduce((sum, p) => sum + p[k], 0) / places.length));
  }
  return out;
}

/**
 * The tubes to draw for one harness's `tubes` (harness-descriptor.js), within
 * `budget` samples: `{ tubes, used }`. Each names its bundle (`id`) and, for a
 * wire, the wire (`strand`).
 */
export function drawnTubes(tubes, budget = STRAND_SAMPLE_BUDGET) {
  let used = 0;
  let truncated = false;
  const lines = tubes.map((tube) => {
    const line = tube.strands?.length ? centreline(tube) : null;
    const takes = line ? cost(line, tube.strands) : 0;
    if (!line || used + takes > budget) {
      if (line && used + takes > budget) truncated = true;
      return { tube, line: null };
    }
    used += takes;
    return { tube, line };
  });
  const met = joints(lines);
  const out = [];
  for (const { tube, line } of lines) {
    if (!line) {
      out.push({ ...tube, ring: tube.box ? BOX_RING : COVER_RING, cover: Boolean(tube.box), strand: null });
      continue;
    }
    for (const s of tube.strands) {
      const ends = s.cover ? [null, null] : [0, 1].map((end) => s.endsMm?.[end] ?? met.get(`${tube.nodes?.[end]} ${s.id}`) ?? null);
      const samplesMm = strandSamples(line, s, ends);
      if (samplesMm.length < 6) continue;
      out.push({
        harness: tube.harness, id: tube.id, strand: s.cover ? null : s.id, wires: s.wires ?? tube.wires, samplesMm, radiusMm: s.radiusMm, color: s.color,
        ...(s.pattern ? { pattern: s.pattern } : {}), ring: s.cover ? COVER_RING : WIRE_RING, cover: Boolean(s.cover),
        selected: tube.selected, preview: tube.preview,
      });
    }
  }
  return { tubes: out, used, truncated };
}
