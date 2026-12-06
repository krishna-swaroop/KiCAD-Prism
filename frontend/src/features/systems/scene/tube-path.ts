/**
 * A bundle's drawn tube (display only, D54): the engine's polyline with an exit leg at each
 * harness end and each corner drawn as an arc.
 *
 * **Exit legs (R1).** A cable leaves its connector straight along the mating normal before it
 * bends. Each end's anchor gains a point `EXIT_MM` out along its datum normal, never more
 * than half the way to the next point. A node has no normal, so it gets no leg. The engine's
 * length and bend check do not see the legs.
 *
 * **Arcs (R2).** Each interior corner is drawn as the arc the engine's bend check reads
 * (`derive/route.rs`): tangent length `L = min(a, b) / 2`, radius `r = L / tan(θ / 2)`. The
 * drawn bend is then the radius the check measured, and neighbouring arcs never overlap.
 */

type Vec3 = [number, number, number];

/** How far a cable runs straight out of its connector before it may bend, mm (display only). */
export const EXIT_MM = 10;
/** Most degrees one arc sample may turn through. */
const STEP_DEG = 10;

const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a: Vec3, b: Vec3): Vec3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const scale = (a: Vec3, k: number): Vec3 => [a[0] * k, a[1] * k, a[2] * k];
const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const len = (a: Vec3) => Math.hypot(a[0], a[1], a[2]);
const unit = (a: Vec3): Vec3 | null => {
  const n = len(a);
  return n > 1e-9 ? scale(a, 1 / n) : null;
};

function withLegs(points: Vec3[], normalA: Vec3 | null, normalB: Vec3 | null): Vec3[] {
  if (points.length < 2) return points;
  const leg = (anchor: Vec3, next: Vec3, normal: Vec3 | null): Vec3 | null => {
    const n = normal && unit(normal);
    if (!n) return null;
    const room = len(sub(next, anchor)) / 2;
    return room > 1e-6 ? add(anchor, scale(n, Math.min(EXIT_MM, room))) : null;
  };
  const first = leg(points[0], points[1], normalA);
  const last = leg(points[points.length - 1], points[points.length - 2], normalB);
  return [points[0], ...(first ? [first] : []), ...points.slice(1, -1), ...(last ? [last] : []), points[points.length - 1]];
}

function rounded(points: Vec3[]): Vec3[] {
  if (points.length < 3) return points;
  const out: Vec3[] = [points[0]];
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
    if (theta < 1e-6 || Math.PI - theta < 1e-6) {
      out.push(at);
      continue;
    }
    const L = Math.min(a, b) / 2;
    const r = L / Math.tan(theta / 2);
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
    for (let k = 0; k <= steps; k += 1) {
      const t = k / steps;
      out.push(add(centre, add(scale(v1, Math.sin((1 - t) * theta) / s), scale(v2, Math.sin(t * theta) / s))));
    }
  }
  out.push(points[points.length - 1]);
  return out;
}

/** The drawn tube's samples: exit legs out of each end's normal, then every corner as an arc. */
export function tubeSamples(points: Vec3[], normalA: Vec3 | null = null, normalB: Vec3 | null = null): Vec3[] {
  return rounded(withLegs(points, normalA, normalB));
}
