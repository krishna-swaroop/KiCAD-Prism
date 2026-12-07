/**
 * Route gestures in the 3D tab (D54, D59) as ops: a waypoint dragged, a tube
 * dragged (a new waypoint where it was pressed), a waypoint removed, a breakout
 * moved. Routes are waypoints only; the anchors at both ends come from the engine.
 */
import type { DocumentHarness, DocumentPathway, Point3 } from "../api";

type Vec = [number, number, number];
type Op = Record<string, unknown>;

const round = (v: number) => Math.round(v * 1000) / 1000 + 0;
const point = ([x, y, z]: Vec): Point3 => ({ x: round(x), y: round(y), z: round(z) });

function distanceToSegment(p: Vec, a: Vec, b: Vec): number {
  const ab = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const ap = [p[0] - a[0], p[1] - a[1], p[2] - a[2]];
  const length = ab[0] ** 2 + ab[1] ** 2 + ab[2] ** 2;
  const t = length > 0 ? Math.max(0, Math.min(1, (ap[0] * ab[0] + ap[1] * ab[1] + ap[2] * ab[2]) / length)) : 0;
  return Math.hypot(ap[0] - t * ab[0], ap[1] - t * ab[1], ap[2] - t * ab[2]);
}

/** The polyline segment nearest `at`: segment `i` runs from point `i` to point `i + 1`. */
export function nearestSegment(polyline: readonly Vec[], at: Vec): number {
  let best = 0;
  let bestDistance = Infinity;
  for (let i = 0; i + 1 < polyline.length; i += 1) {
    const distance = distanceToSegment(at, polyline[i], polyline[i + 1]);
    if (distance < bestDistance) {
      best = i;
      bestDistance = distance;
    }
  }
  return best;
}

function routeOf(harness: DocumentHarness | undefined, bundle: string): Point3[] {
  return [...(harness?.bundles.find((b) => b.id === bundle)?.route ?? [])];
}

function setRoute(harness: string, bundle: string, route: Point3[]): Op[] {
  return [{ op: "set-bundle-route", harness, bundle, route }];
}

/** Waypoint `index` moved to `to`. */
export function moveWaypointOps(harness: DocumentHarness | undefined, harnessId: string, bundle: string,
  index: number, to: Vec): Op[] {
  const route = routeOf(harness, bundle);
  if (index < 0 || index >= route.length) return [];
  route[index] = point(to);
  return setRoute(harnessId, bundle, route);
}

/**
 * A tube pressed at `from` and released at `to`: a new waypoint at `to`, in the
 * route where the press was (between the polyline points around it).
 */
export function insertWaypointOps(harness: DocumentHarness | undefined, harnessId: string, bundle: string,
  polyline: readonly Vec[], from: Vec, to: Vec, suggested?: readonly Vec[] | null): Op[] {
  if (polyline.length < 2) return [];
  // An unrouted bundle starts from the route it draws along: the drag edits the suggestion, not a straight line.
  const stored = routeOf(harness, bundle);
  const adopt = stored.length === 0 && suggested?.length ? suggested : null;
  const route = adopt ? adopt.map((at) => point(at)) : stored;
  const drawn = adopt ? [polyline[0], ...adopt, polyline[polyline.length - 1]] : polyline;
  route.splice(nearestSegment(drawn, from), 0, point(to));
  return setRoute(harnessId, bundle, route);
}

/**
 * NX-style surface-offset click-to-route: places a new waypoint at `to` on `bundle`.
 * Starts a clean route on the first click if the bundle is unrouted, or inserts into
 * the geometrically nearest segment of the current polyline. Returns the op batch and
 * the index of the newly inserted waypoint so the 3D X/Y/Z gizmo can focus it.
 */
export function appendSurfaceWaypointOps(
  harness: DocumentHarness | undefined,
  harnessId: string,
  bundle: string,
  polyline: readonly Vec[],
  to: Vec,
): { ops: Op[]; index: number } {
  const stored = routeOf(harness, bundle);
  const pt = point(to);
  if (stored.length === 0) {
    return { ops: setRoute(harnessId, bundle, [pt]), index: 0 };
  }
  const anchors = polyline.length >= 2
    ? [polyline[0], ...stored.map((p): Vec => [p.x, p.y, p.z]), polyline[polyline.length - 1]]
    : stored.map((p): Vec => [p.x, p.y, p.z]);
  const seg = nearestSegment(anchors, to);
  const insertAt = Math.max(0, Math.min(stored.length, seg));
  const next = [...stored];
  next.splice(insertAt, 0, pt);
  return { ops: setRoute(harnessId, bundle, next), index: insertAt };
}

/** Waypoint `index` taken out of the route. */
export function removeWaypointOps(harness: DocumentHarness | undefined, harnessId: string, bundle: string,
  index: number): Op[] {
  const route = routeOf(harness, bundle);
  if (index < 0 || index >= route.length) return [];
  route.splice(index, 1);
  return setRoute(harnessId, bundle, route);
}

/** A breakout or patch node moved to `to`, keeping its rotation. */
export function moveNodeOps(harness: DocumentHarness | undefined, harnessId: string, node: string, to: Vec): Op[] {
  const pose = harness?.nodes.find((n) => n.id === node)?.pose;
  const [x, y, z] = to.map(round);
  return [{ op: "set-node-pose", harness: harnessId, node,
    pose: { x, y, z, rx: pose?.rx ?? 0, ry: pose?.ry ?? 0, rz: pose?.rz ?? 0 } }];
}

/** Move one vertex of an authored 3D pathway (`set-pathway`). */
export function movePathwayVertexOps(pathways: readonly DocumentPathway[] | undefined, pathwayId: string, index: number, to: Vec): Op[] {
  const pathway = pathways?.find((p) => p.id === pathwayId);
  if (!pathway || index < 0 || index >= pathway.points.length) return [];
  const points = pathway.points.map((p, i) => (i === index ? point(to) : p));
  return [{ op: "set-pathway", id: pathwayId, points }];
}

/** Remove one vertex of an authored 3D pathway (only when at least 2 points remain). */
export function removePathwayVertexOps(pathways: readonly DocumentPathway[] | undefined, pathwayId: string, index: number): Op[] {
  const pathway = pathways?.find((p) => p.id === pathwayId);
  if (!pathway || pathway.points.length <= 2 || index < 0 || index >= pathway.points.length) return [];
  const points = pathway.points.filter((_, i) => i !== index);
  return [{ op: "set-pathway", id: pathwayId, points }];
}
