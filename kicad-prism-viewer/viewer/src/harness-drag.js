// The Route tool's drag state machine (System Builder 4c): a press remembers
// where it started; it becomes a drag only once the pointer moves past the
// click threshold, and then reports `start` once and `move` on every further
// move. Pure, so main.js only projects and dispatches.

import { segmentSamples } from "./harness-descriptor.js";
import { axisAmount, snapTo } from "./move-gizmo.js";
import { dragInViewPlane, isDrag } from "./route-drag.js";
import { EXIT_MM, tubePathMetrics } from "./tube-path.js";

/**
 * A pending press on a tube, handle, or waypoint axis arrow. `target` is `{kind, id}`;
 * `fromMm` is the picked tube point or the handle's position, in world mm; `basis` is
 * the camera's `{right, up}` and `pxPerMm` the scale there. Optional `axis` +
 * `axisPxPerMm` lock the drag along one 3D world axis (X/Y/Z waypoint gizmo).
 */
export function beginHarnessDrag({ harness, target, fromMm, startPx, basis, pxPerMm, axis = null, axisPxPerMm = null }) {
  return {
    harness,
    target: { kind: target.kind, id: target.id },
    fromMm: [...fromMm],
    pointMm: [...fromMm],
    startPx: [...startPx],
    basis: { right: [...basis.right], up: [...basis.up] },
    pxPerMm,
    axis: axis ? [...axis] : null,
    axisPxPerMm: axisPxPerMm ? [...axisPxPerMm] : null,
    moved: false,
  };
}

/**
 * Advance a pending press to `nowPx`: null while it is still a click; otherwise
 * `{drag, phase}` where `phase` is `start` on the move that crosses the
 * threshold and `move` after that.
 * Optional `options`: `{ surfacePointMm, snapMm }` — `surfacePointMm` slides the
 * point onto a 3D surface (`Alt`-drag); `snapMm` snaps axis-locked moves.
 */
export function advanceHarnessDrag(drag, nowPx, thresholdPx = 3, options = {}) {
  if (!drag) return null;
  if (!drag.moved && !isDrag(drag.startPx, nowPx, thresholdPx)) return null;
  let pointMm;
  if (options.surfacePointMm) {
    pointMm = [...options.surfacePointMm];
  } else if (drag.axis && drag.axisPxPerMm) {
    const rawMm = axisAmount([nowPx[0] - drag.startPx[0], nowPx[1] - drag.startPx[1]], drag.axisPxPerMm);
    const amountMm = options.snapMm > 0 ? snapTo(rawMm, options.snapMm) : rawMm;
    pointMm = [
      drag.fromMm[0] + drag.axis[0] * amountMm,
      drag.fromMm[1] + drag.axis[1] * amountMm,
      drag.fromMm[2] + drag.axis[2] * amountMm,
    ];
  } else {
    pointMm = dragInViewPlane(
      drag.fromMm,
      nowPx[0] - drag.startPx[0],
      nowPx[1] - drag.startPx[1],
      drag.pxPerMm,
      drag.basis,
    );
  }
  return {
    drag: { ...drag, moved: true, pointMm },
    phase: drag.moved ? "move" : "start",
  };
}

/** What an `end` or `cancel` reports for the drag's last point. */
export function settleHarnessDrag(drag) {
  return {
    harness: drag.harness,
    target: drag.target,
    fromMm: [...drag.fromMm],
    pointMm: [...drag.pointMm],
  };
}

/**
 * The harnesses as they look mid-drag: the dragged handle at the drag point and
 * its tubes bent towards it like a rope, their far ends held. Also keeps `pathMm`
 * updated so `harnessTubes` renders live red MBR bend-violation arcs mid-drag.
 */
export function previewHarnesses(harnesses, drag) {
  if (!drag?.moved || !Array.isArray(harnesses)) return harnesses;
  const offset = [0, 1, 2].map((k) => drag.pointMm[k] - drag.fromMm[k]);
  const { kind, id } = drag.target;
  const bundle = kind === "waypoint" ? String(id).slice(0, String(id).lastIndexOf(":")) : id;
  return harnesses.map((entry) => {
    if (entry?.harness !== drag.harness) return entry;
    const segments = (entry.segments ?? []).map((segment) => {
      // With the route it was drawn from, update `pathMm` so `harnessTubes` computes
      // both rounded tube samples and live crimson MBR violation overlays.
      const path = draggedPath(segment, kind, id, segment.id === bundle, drag);
      if (path) {
        const normals = segment.normals ?? [null, null];
        const rawExit = segment.exitMm;
        const exitA = Array.isArray(rawExit) ? Number(rawExit[0]) : rawExit != null ? Number(rawExit) : EXIT_MM;
        const exitB = Array.isArray(rawExit) ? Number(rawExit[1]) : rawExit != null ? Number(rawExit) : EXIT_MM;
        const samplesMm = tubePathMetrics(path, { normalA: normals[0], normalB: normals[1], exitA, exitB }).samples.flat();
        return { ...segment, pathMm: path, samplesMm };
      }
      const samples = segmentSamples(segment);
      const pin = pinnedSample(samples, kind, segment.id === bundle, drag.fromMm);
      return pin == null ? segment : { ...segment, samplesMm: bent(samples, pin, offset) };
    });
    const handles = (entry.handles ?? []).map((handle) =>
      handle.id === id && kind !== "segment" ? { ...handle, positionMm: [...drag.pointMm] } : handle);
    return { ...entry, segments, handles };
  });
}

/** Live length and minimum bend radius for the dragged bundle during preview, or null. */
export function dragLiveMetrics(harnesses, drag) {
  if (!drag?.moved || !Array.isArray(harnesses)) return null;
  const entry = harnesses.find((e) => e?.harness === drag.harness);
  if (!entry) return null;
  const { kind, id } = drag.target;
  const bundle = kind === "waypoint" ? String(id).slice(0, String(id).lastIndexOf(":")) : id;
  const segment = (entry.segments ?? []).find((s) => s.id === bundle);
  if (!segment) return null;
  const path = draggedPath(segment, kind, id, true, drag);
  if (!path) return null;
  const normals = segment.normals ?? [null, null];
  const rawExit = segment.exitMm;
  const exitA = Array.isArray(rawExit) ? Number(rawExit[0]) : rawExit != null ? Number(rawExit) : EXIT_MM;
  const exitB = Array.isArray(rawExit) ? Number(rawExit[1]) : rawExit != null ? Number(rawExit) : EXIT_MM;
  const minBendRadiusMm = Number(segment.minBendRadiusMm) > 0 ? Number(segment.minBendRadiusMm) : 0;
  const m = tubePathMetrics(path, { normalA: normals[0], normalB: normals[1], exitA, exitB, minBendRadiusMm });
  return {
    bundle,
    lengthMm: Math.round(m.lengthMm * 10) / 10,
    minBendMm: m.minRadiusMm != null ? Math.round(m.minRadiusMm * 10) / 10 : null,
    violations: m.violations.length,
  };
}

const END_TOLERANCE_MM = 0.5;

const near = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) <= END_TOLERANCE_MM;

function distanceToSegment(p, a, b) {
  const ab = [0, 1, 2].map((k) => b[k] - a[k]);
  const ap = [0, 1, 2].map((k) => p[k] - a[k]);
  const length = ab[0] ** 2 + ab[1] ** 2 + ab[2] ** 2;
  const t = length > 0 ? Math.max(0, Math.min(1, (ap[0] * ab[0] + ap[1] * ab[1] + ap[2] * ab[2]) / length)) : 0;
  return Math.hypot(ap[0] - t * ab[0], ap[1] - t * ab[1], ap[2] - t * ab[2]);
}

function closestOnSegment(p, a, b) {
  const ab = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const ap = [p[0] - a[0], p[1] - a[1], p[2] - a[2]];
  const len2 = ab[0] ** 2 + ab[1] ** 2 + ab[2] ** 2;
  const t = len2 > 1e-12 ? Math.max(0, Math.min(1, (ap[0] * ab[0] + ap[1] * ab[1] + ap[2] * ab[2]) / len2)) : 0;
  const pt = [a[0] + ab[0] * t, a[1] + ab[1] * t, a[2] + ab[2] * t];
  return { pt, d: Math.hypot(p[0] - pt[0], p[1] - pt[1], p[2] - pt[2]) };
}

/**
 * Magnetic snap-to-trunk (default 8 mm): projects `pointMm` onto the nearest point
 * along any pathway or neighboring harness trunk polyline; returns `{pointMm, trunkId, distanceMm}`
 * when within `thresholdMm`, else null.
 */
export function snapToNearestTrunk(pointMm, trunks, thresholdMm = 8) {
  if (!Array.isArray(pointMm) || !Array.isArray(trunks) || !(thresholdMm > 0)) return null;
  let best = null;
  for (const trunk of trunks) {
    const pts = trunk?.points;
    if (!Array.isArray(pts) || pts.length < 2) continue;
    for (let i = 0; i + 1 < pts.length; i += 1) {
      const { pt, d } = closestOnSegment(pointMm, pts[i], pts[i + 1]);
      if (d <= thresholdMm && (!best || d < best.distanceMm)) {
        best = { pointMm: pt, trunkId: String(trunk.id ?? ""), distanceMm: d };
      }
    }
  }
  return best;
}

/**
 * The control path (`segment.pathMm`: anchors and waypoints) as the drop will store it,
 * or null when this drag leaves the segment alone or it has no path. A waypoint moves; a
 * pressed tube gains a waypoint in the leg nearest the press (route-edit.ts
 * insertWaypointOps); a branch point moves the ends that sit on it.
 */
function draggedPath(segment, kind, id, named, drag) {
  const path = Array.isArray(segment.pathMm) && segment.pathMm.length >= 2 ? segment.pathMm.map((p) => [...p]) : null;
  if (!path) return null;
  const to = [...drag.pointMm];
  if (kind === "branch-point") {
    const last = path.length - 1;
    if (!near(path[0], drag.fromMm) && !near(path[last], drag.fromMm)) return null;
    if (near(path[0], drag.fromMm)) path[0] = to;
    if (near(path[last], drag.fromMm)) path[last] = to;
    return path;
  }
  if (!named) return null;
  if (kind === "waypoint") {
    const index = Number(String(id).slice(String(id).lastIndexOf(":") + 1));
    if (!Number.isInteger(index) || index + 1 >= path.length - 1) return null;
    path[index + 1] = to;
    return path;
  }
  let best = 0;
  for (let i = 1; i + 1 < path.length; i += 1) {
    if (distanceToSegment(drag.fromMm, path[i], path[i + 1]) < distanceToSegment(drag.fromMm, path[best], path[best + 1])) best = i;
  }
  path.splice(best + 1, 0, to);
  return path;
}

/** The sample a drag holds on this tube, or null when the drag leaves it alone. */
function pinnedSample(samples, kind, named, fromMm) {
  if (!Array.isArray(samples) || samples.length < 6) return null;
  const count = samples.length / 3;
  const distance = (i) => Math.hypot(samples[3 * i] - fromMm[0], samples[3 * i + 1] - fromMm[1], samples[3 * i + 2] - fromMm[2]);
  if (kind === "branch-point") {
    if (distance(0) <= END_TOLERANCE_MM) return 0;
    return distance(count - 1) <= END_TOLERANCE_MM ? count - 1 : null;
  }
  if (!named) return null;
  let best = 0;
  for (let i = 1; i < count; i += 1) if (distance(i) < distance(best)) best = i;
  return best;
}

/** `samples` displaced by `offset` at sample `pin`, easing to nothing at the far ends (by arc length). */
function bent(samples, pin, offset) {
  const count = samples.length / 3;
  const along = [0];
  for (let i = 1; i < count; i += 1) {
    along.push(along[i - 1] + Math.hypot(samples[3 * i] - samples[3 * i - 3], samples[3 * i + 1] - samples[3 * i - 2],
      samples[3 * i + 2] - samples[3 * i - 1]));
  }
  const total = along[count - 1];
  const at = along[pin];
  const out = [...samples];
  for (let i = 0; i < count; i += 1) {
    const s = along[i];
    const linear = s <= at ? (at > 0 ? s / at : 1) : (total > at ? (total - s) / (total - at) : 1);
    const w = linear * linear * (3 - 2 * linear);
    for (let k = 0; k < 3; k += 1) out[3 * i + k] += offset[k] * w;
  }
  return out;
}
