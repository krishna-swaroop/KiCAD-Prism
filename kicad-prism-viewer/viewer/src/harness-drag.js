// The Route tool's drag state machine (System Builder 4c): a press remembers
// where it started; it becomes a drag only once the pointer moves past the
// click threshold, and then reports `start` once and `move` on every further
// move. Pure, so main.js only projects and dispatches.

import { dragInViewPlane, isDrag } from "./route-drag.js";

/**
 * A pending press on a tube or handle. `target` is `{kind, id}`; `fromMm` is
 * the picked tube point or the handle's position, in world mm; `basis` is the
 * camera's `{right, up}` and `pxPerMm` the scale there.
 */
export function beginHarnessDrag({ harness, target, fromMm, startPx, basis, pxPerMm }) {
  return {
    harness,
    target: { kind: target.kind, id: target.id },
    fromMm: [...fromMm],
    pointMm: [...fromMm],
    startPx: [...startPx],
    basis: { right: [...basis.right], up: [...basis.up] },
    pxPerMm,
    moved: false,
  };
}

/**
 * Advance a pending press to `nowPx`: null while it is still a click; otherwise
 * `{drag, phase}` where `phase` is `start` on the move that crosses the
 * threshold and `move` after that.
 */
export function advanceHarnessDrag(drag, nowPx, thresholdPx = 3) {
  if (!drag) return null;
  if (!drag.moved && !isDrag(drag.startPx, nowPx, thresholdPx)) return null;
  const pointMm = dragInViewPlane(
    drag.fromMm,
    nowPx[0] - drag.startPx[0],
    nowPx[1] - drag.startPx[1],
    drag.pxPerMm,
    drag.basis,
  );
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
 * its tubes bent towards it like a rope, their far ends held. A press on a tube
 * bends it from the pressed sample; a waypoint bends its bundle; a branch point
 * pulls the ends of the tubes that meet there.
 */
export function previewHarnesses(harnesses, drag) {
  if (!drag?.moved || !Array.isArray(harnesses)) return harnesses;
  const offset = [0, 1, 2].map((k) => drag.pointMm[k] - drag.fromMm[k]);
  const { kind, id } = drag.target;
  const bundle = kind === "waypoint" ? String(id).slice(0, String(id).lastIndexOf(":")) : id;
  return harnesses.map((entry) => {
    if (entry?.harness !== drag.harness) return entry;
    const segments = (entry.segments ?? []).map((segment) => {
      const pin = pinnedSample(segment.samplesMm, kind, segment.id === bundle, drag.fromMm);
      return pin == null ? segment : { ...segment, samplesMm: bent(segment.samplesMm, pin, offset) };
    });
    const handles = (entry.handles ?? []).map((handle) =>
      handle.id === id && kind !== "segment" ? { ...handle, positionMm: [...drag.pointMm] } : handle);
    return { ...entry, segments, handles };
  });
}

const END_TOLERANCE_MM = 0.5;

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
