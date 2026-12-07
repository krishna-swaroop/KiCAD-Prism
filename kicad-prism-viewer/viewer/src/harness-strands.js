// Per-wire harness drawing (System Builder F21): a bundle whose descriptor
// lists `strands` draws each wire as its own tube instead of one bundle tube.
//
// A strand sits at (xMm, yMm) in the bundle's cross section, carried along the
// centreline's rotation-minimising frame (tube-mesh.js). A twisted strand also
// turns about its member's centre: `ringMm` out, at angle `phase + 2π·s/layMm`
// for arc length s, so a pair draws as a helix. Picking and route editing keep
// using the bundle tube; only the drawn set changes.
//
// A strand with `endsMm` terminates: over the last FAN_MM at that end it
// leaves its place in the section for its pin (the cavity's pad on the
// connector's mating face, where the bundle starts), so each wire lands in
// its own cavity.
//
// The expansion is bounded: past STRAND_SAMPLE_BUDGET samples in all, the
// remaining bundles draw as single tubes, so a system of hundreds of bundles
// stays within a fixed vertex budget.

import { cross } from "./math.js";
import { rmfNormals, tangents } from "./tube-mesh.js";

/** The most samples all strand tubes together may take (×24 ring vertices each). */
export const STRAND_SAMPLE_BUDGET = 120_000;
/** Samples per lay length on a twisted strand. */
const PER_TURN = 16;
/** How far from the connector the wires fan out to their pins, mm (at most a third of a short bundle). */
const FAN_MM = 15;
/** Samples along each fan. */
const FAN_STEPS = 10;

const smooth = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));

function pointsOf(samplesMm) {
  const out = [];
  for (let i = 0; i + 2 < samplesMm.length; i += 3) out.push([samplesMm[i], samplesMm[i + 1], samplesMm[i + 2]]);
  return out;
}

/** `points` with every leg split so no piece is longer than `step` mm. */
export function densify(points, step) {
  if (!(step > 0)) return points;
  const out = [points[0]];
  for (let i = 1; i < points.length; i += 1) {
    const [a, b] = [points[i - 1], points[i]];
    const pieces = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / step));
    for (let k = 1; k <= pieces; k += 1) out.push([0, 1, 2].map((j) => a[j] + ((b[j] - a[j]) * k) / pieces));
  }
  return out;
}

/** The shortest lay among twisted strands, or 0 with none. */
function shortestLay(strands) {
  let lay = 0;
  for (const s of strands) if (s.ringMm > 0 && s.layMm > 0 && (!lay || s.layMm < lay)) lay = s.layMm;
  return lay;
}

/** Each strand's polyline (flat mm) along the bundle centreline `samplesMm`. */
export function strandSamples(samplesMm, strands) {
  const lay = shortestLay(strands);
  const raw = pointsOf(samplesMm);
  const total = raw.slice(1).reduce((sum, q, i) => sum + Math.hypot(q[0] - raw[i][0], q[1] - raw[i][1], q[2] - raw[i][2]), 0);
  const fan = strands.some((s) => s.endsMm) ? Math.min(FAN_MM, total / 3) : 0;
  const steps = [lay / PER_TURN, fan / FAN_STEPS].filter((v) => v > 0);
  const points = densify(raw, steps.length ? Math.min(...steps) : 0);
  if (points.length < 2) return strands.map(() => []);
  const t = tangents(points);
  const n = rmfNormals(points);
  const b = points.map((_, i) => cross(t[i], n[i]));
  const arc = [0];
  for (let i = 1; i < points.length; i += 1) {
    const [p, q] = [points[i - 1], points[i]];
    arc.push(arc[i - 1] + Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]));
  }
  const last = points.length - 1;
  const length = arc[last];
  // A pin in the cross-section frame at the end it sits at.
  const local = (pin, i) => {
    const d = [0, 1, 2].map((k) => pin[k] - points[i][k]);
    return [0, 1, 2].reduce((uv, k) => [uv[0] + d[k] * n[i][k], uv[1] + d[k] * b[i][k]], [0, 0]);
  };
  return strands.map((s) => {
    const out = new Array(points.length * 3);
    const turning = s.ringMm > 0 && s.layMm > 0;
    const [pa, pb] = s.endsMm ?? [null, null];
    const [ua, ub] = [pa ? local(pa, 0) : null, pb ? local(pb, last) : null];
    for (let i = 0; i < points.length; i += 1) {
      const angle = turning ? (s.phase || 0) + (2 * Math.PI * arc[i]) / s.layMm : 0;
      let u = (s.xMm || 0) + (turning ? s.ringMm * Math.cos(angle) : 0);
      let v = (s.yMm || 0) + (turning ? s.ringMm * Math.sin(angle) : 0);
      // Fan out to the pins: all the way at the end, none `fan` mm in.
      const wa = ua && fan ? 1 - smooth(arc[i] / fan) : 0;
      const wb = ub && fan ? 1 - smooth((length - arc[i]) / fan) : 0;
      if (wa) [u, v] = [u + (ua[0] - u) * wa, v + (ua[1] - v) * wa];
      if (wb) [u, v] = [u + (ub[0] - u) * wb, v + (ub[1] - v) * wb];
      for (let k = 0; k < 3; k += 1) out[i * 3 + k] = points[i][k] + u * n[i][k] + v * b[i][k];
    }
    return out;
  });
}

/** How many samples a tube's strands would take. */
function strandCost(tube) {
  const lay = shortestLay(tube.strands);
  const points = Math.floor(tube.samplesMm.length / 3);
  const fan = tube.strands.some((st) => st.endsMm) ? 2 * FAN_STEPS : 0;
  if (!lay) return (points + fan) * tube.strands.length;
  let length = 0;
  for (let i = 3; i + 2 < tube.samplesMm.length; i += 3) {
    length += Math.hypot(tube.samplesMm[i] - tube.samplesMm[i - 3], tube.samplesMm[i + 1] - tube.samplesMm[i - 2],
      tube.samplesMm[i + 2] - tube.samplesMm[i - 1]);
  }
  return (points + fan + Math.ceil((length * PER_TURN) / lay)) * tube.strands.length;
}

/**
 * The tubes to draw for `tubes` (from harnessTubes): a tube with strands becomes
 * one tube per strand, in the strand's colour, while the budget lasts.
 */
export function drawnTubes(tubes, budget = STRAND_SAMPLE_BUDGET) {
  const out = [];
  let left = budget;
  tubes.forEach((tube, sourceIndex) => {
    const cost = tube.strands?.length ? strandCost(tube) : 0;
    if (!cost || cost > left) {
      out.push({ ...tube, sourceIndex, strandIndex: -1 });
      return;
    }
    left -= cost;
    strandSamples(tube.samplesMm, tube.strands).forEach((samplesMm, strandIndex) => {
      const s = tube.strands[strandIndex];
      out.push({ harness: tube.harness, id: tube.id, samplesMm, radiusMm: s.radiusMm, color: s.color,
        selected: tube.selected, preview: tube.preview, sourceIndex, strandIndex });
    });
  });
  return out;
}
