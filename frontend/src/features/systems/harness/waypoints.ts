/**
 * Wire waypoints on the Schematic view (F23): bend points a wire runs through, kept in the
 * wire's layout entry (`harness/wire` → `sch.points`). The wire runs across to each point's x,
 * then up or down to it, and from the last one across into its far handle.
 */
import type { SystemDocument } from "../api";
import { layoutKey } from "./geometry";

interface Point {
  x: number;
  y: number;
}

/** The snap grid, in canvas pixels; the dots on the canvas are twice this. */
export const GRID = 10;

export function snap(at: Point): Point {
  return { x: Math.round(at.x / GRID) * GRID, y: Math.round(at.y / GRID) * GRID };
}

/** The wire's stored waypoints, in order. */
export function waypointsOf(document: SystemDocument, harness: string, wire: string): Point[] {
  const sch = (document.layout?.[layoutKey(harness, wire)] as { sch?: { points?: unknown } } | undefined)?.sch;
  const points = Array.isArray(sch?.points) ? sch.points : [];
  return points.flatMap((p: unknown) => {
    const q = p as Partial<Point> | null;
    return q && typeof q.x === "number" && typeof q.y === "number" ? [{ x: q.x, y: q.y }] : [];
  });
}

/** The orthogonal path from `a` through each waypoint to `b`, and the indices of the waypoints in it. */
export function throughWaypoints(a: Point, waypoints: Point[], b: Point): { points: Point[]; at: number[] } {
  const points: Point[] = [a];
  const at: number[] = [];
  for (const w of waypoints) {
    const last = points[points.length - 1];
    if (last.x !== w.x && last.y !== w.y) points.push({ x: w.x, y: last.y });
    at.push(points.length);
    points.push(w);
  }
  const last = points[points.length - 1];
  if (last.x !== b.x && last.y !== b.y) points.push({ x: last.x, y: b.y });
  points.push(b);
  return { points, at };
}

/** Where a new waypoint goes among the existing ones: after those that come before path segment `segment`. */
export function insertIndex(at: number[], segment: number): number {
  return at.filter((i) => i < segment).length;
}

/** The path segment (1-based end index) nearest `p`. */
export function nearestSegment(points: Point[], p: Point): number {
  let best = 1;
  let distance = Infinity;
  for (let i = 1; i < points.length; i += 1) {
    const [s, e] = [points[i - 1], points[i]];
    const t = Math.max(0, Math.min(1, ((p.x - s.x) * (e.x - s.x) + (p.y - s.y) * (e.y - s.y)) / (((e.x - s.x) ** 2 + (e.y - s.y) ** 2) || 1)));
    const d = Math.hypot(p.x - (s.x + t * (e.x - s.x)), p.y - (s.y + t * (e.y - s.y)));
    if (d < distance) [best, distance] = [i, d];
  }
  return best;
}

/** The `set-layout` that stores a wire's waypoints, keeping what else its layout holds; none clears them. */
export function waypointsOp(document: SystemDocument, harness: string, wire: string, points: Point[]): Record<string, unknown> {
  const key = layoutKey(harness, wire);
  const kept = { ...((document.layout?.[key] ?? {}) as Record<string, unknown>) };
  const sch = { ...((kept.sch ?? {}) as Record<string, unknown>) };
  if (points.length) sch.points = points.map((p) => ({ x: Math.round(p.x), y: Math.round(p.y) }));
  else delete sch.points;
  if (Object.keys(sch).length) kept.sch = sch;
  else delete kept.sch;
  return { op: "set-layout", items: { [key]: Object.keys(kept).length ? kept : null } };
}
