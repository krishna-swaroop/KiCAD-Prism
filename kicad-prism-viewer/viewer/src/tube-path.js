// A bundle's drawn tube (display only, D54): exit legs along connector normals,
// then rounded circular arcs at corners. Used both when rendering descriptors
// and during live Route drag previews so the drag matches the settled route.

import { add, dot, length as len, scale, sub } from "./math.js";

/** Default length a cable runs straight out of its connector before bending, mm. */
export const EXIT_MM = 10;
/** Most degrees one arc sample may turn through. */
const STEP_DEG = 10;

const unit = (a) => {
  const n = len(a);
  return n > 1e-9 ? scale(a, 1 / n) : null;
};

function withLegs(points, normalA, normalB, exitA = EXIT_MM, exitB = EXIT_MM) {
  if (points.length < 2) return points;
  const leg = (anchor, next, normal, exitLen) => {
    const n = normal && exitLen > 0 ? unit(normal) : null;
    if (!n) return null;
    const room = len(sub(next, anchor)) / 2;
    return room > 1e-6 ? add(anchor, scale(n, Math.min(exitLen, room))) : null;
  };
  const first = leg(points[0], points[1], normalA, exitA);
  const last = leg(points[points.length - 1], points[points.length - 2], normalB, exitB);
  return [points[0], ...(first ? [first] : []), ...points.slice(1, -1), ...(last ? [last] : []), points[points.length - 1]];
}

function polylineLength(samples) {
  let total = 0;
  for (let i = 1; i < samples.length; i += 1) {
    total += len(sub(samples[i], samples[i - 1]));
  }
  return total;
}

function roundedWithCorners(points, minBendRadiusMm = 0) {
  if (points.length < 3) {
    return { samples: [...points], lengthMm: polylineLength(points), minRadiusMm: null, violations: [] };
  }
  const out = [points[0]];
  let minRadiusMm = null;
  const violations = [];
  for (let i = 1; i < points.length - 1; i += 1) {
    const [prev, at, next] = [points[i - 1], points[i], points[i + 1]];
    const a = len(sub(at, prev));
    const b = len(sub(next, at));
    const uin = unit(sub(at, prev));
    const uout = unit(sub(next, at));
    if (!uin || !uout) {
      out.push(at);
      continue;
    }
    const theta = Math.acos(Math.max(-1, Math.min(1, dot(uin, uout))));
    // Straight on: no corner; a full reversal has radius 0 and stays a point.
    if (theta < 1e-6) {
      out.push(at);
      continue;
    }
    if (Math.PI - theta < 1e-6) {
      out.push(at);
      minRadiusMm = 0;
      if (minBendRadiusMm > 0) {
        const stub = Math.min(a, b) * 0.25;
        const p0 = sub(at, scale(uin, stub));
        const p1 = add(at, scale(uout, stub));
        violations.push({ atMm: at, radiusMm: 0, arcSamplesMm: [...p0, ...at, ...p1] });
      }
      continue;
    }
    const L = Math.min(a, b) / 2;
    const r = L / Math.tan(theta / 2);
    if (minRadiusMm === null || r < minRadiusMm) minRadiusMm = r;
    const t1 = sub(at, scale(uin, L));
    const t2 = add(at, scale(uout, L));
    const bisector = unit(sub(uout, uin));
    if (!bisector) {
      out.push(at);
      continue;
    }
    const centre = add(at, scale(bisector, Math.hypot(L, r)));
    const v1 = sub(t1, centre);
    const v2 = sub(t2, centre);
    const steps = Math.max(2, Math.ceil((theta * 180) / Math.PI / STEP_DEG));
    const s = Math.sin(theta);
    const arc = [];
    for (let k = 0; k <= steps; k += 1) {
      const t = k / steps;
      const pt = add(centre, add(scale(v1, Math.sin((1 - t) * theta) / s), scale(v2, Math.sin(t * theta) / s)));
      out.push(pt);
      arc.push(pt);
    }
    if (minBendRadiusMm > 0 && r < minBendRadiusMm) {
      violations.push({ atMm: arc[Math.floor(arc.length / 2)], radiusMm: r, arcSamplesMm: arc.flat() });
    }
  }
  out.push(points[points.length - 1]);
  return { samples: out, lengthMm: polylineLength(out), minRadiusMm, violations };
}

/** The drawn tube's samples: exit legs out of each end's normal, then every corner as an arc. */
export function tubeSamples(points, normalA = null, normalB = null, exitA = EXIT_MM, exitB = EXIT_MM) {
  return roundedWithCorners(withLegs(points, normalA, normalB, exitA, exitB), 0).samples;
}

/** Full geometry + live bend-radius metrics and MBR violation arcs for a routed tube path. */
export function tubePathMetrics(points, { normalA = null, normalB = null, exitA = EXIT_MM, exitB = EXIT_MM, minBendRadiusMm = 0 } = {}) {
  return roundedWithCorners(withLegs(points, normalA, normalB, exitA, exitB), minBendRadiusMm);
}
