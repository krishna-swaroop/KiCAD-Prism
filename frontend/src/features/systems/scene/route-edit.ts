/**
 * Route gestures in the 3D tab (D54, D59) as ops: a waypoint dragged, a tube
 * dragged (a new waypoint where it was pressed), a waypoint removed, a breakout
 * moved. Routes are waypoints only; the anchors at both ends come from the engine.
 */
import type { DocumentHarness, DocumentPathway, Point3, ViewHarness } from "../api";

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

export interface OptimisticRouteEntry {
  revision: number;
  route: Point3[];
}

/** Extract `(harness, bundle, route)` from a single `set-bundle-route` op batch, if present. */
export function extractBundleRouteOp(ops: readonly Op[]): { harness: string; bundle: string; route: Point3[] } | null {
  if (ops.length !== 1) return null;
  const op = ops[0];
  if (op?.op !== "set-bundle-route" || typeof op.harness !== "string" || typeof op.bundle !== "string" || !Array.isArray(op.route)) {
    return null;
  }
  return { harness: op.harness, bundle: op.bundle, route: op.route as Point3[] };
}

/**
 * Overlay pending local bundle-route edits onto the server's view & document harnesses so 3D tubes,
 * waypoint handles, and rapid click-to-route gestures update on the very next frame (<16 ms) while
 * `POST /ops` persists in the background. Entries whose server view revision has already advanced
 * past `entry.revision` are automatically ignored.
 */
export function applyOptimisticRoutes(
  viewHarnesses: ViewHarness[],
  docHarnesses: DocumentHarness[],
  viewRevision: number | undefined,
  optimistic: Readonly<Record<string, OptimisticRouteEntry>>,
): { viewHarnesses: ViewHarness[]; docHarnesses: DocumentHarness[] } {
  const active = new Map<string, Point3[]>();
  for (const [key, entry] of Object.entries(optimistic)) {
    if (viewRevision == null || viewRevision <= entry.revision) active.set(key, entry.route);
  }
  if (active.size === 0) return { viewHarnesses, docHarnesses };

  const nextView = viewHarnesses.map((h) => {
    let changed = false;
    const bundles = h.bundles.map((b) => {
      const route = active.get(`${h.id}/${b.id}`);
      if (!route || !b.pointsMm || b.pointsMm.length < 2) return b;
      changed = true;
      const start = b.pointsMm[0];
      const end = b.pointsMm[b.pointsMm.length - 1];
      const pointsMm: Vec[] = [start, ...route.map((p): Vec => [p.x, p.y, p.z]), end];
      let routedMm = 0;
      for (let i = 1; i < pointsMm.length; i += 1) {
        const [ax, ay, az] = pointsMm[i - 1];
        const [bx, by, bz] = pointsMm[i];
        routedMm += Math.hypot(bx - ax, by - ay, bz - az);
      }
      return { ...b, pointsMm, suggestedMm: null, routedMm: Math.round(routedMm * 10) / 10, usedMm: Math.round(routedMm * 10) / 10 };
    });
    return changed ? { ...h, bundles } : h;
  });

  const nextDoc = docHarnesses.map((h) => {
    let changed = false;
    const bundles = h.bundles.map((b) => {
      const route = active.get(`${h.id}/${b.id}`);
      if (!route) return b;
      changed = true;
      return { ...b, route };
    });
    return changed ? { ...h, bundles } : h;
  });

  return { viewHarnesses: nextView, docHarnesses: nextDoc };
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

function nextInnerId(prefix: string, used: Set<string>): string {
  for (let i = 1; ; i += 1) {
    const candidate = `${prefix}${i}`;
    if (!used.has(candidate)) {
      used.add(candidate);
      return candidate;
    }
  }
}

/** Collect every live and retired id inside a harness so newly generated ids never collide. */
function harnessUsedIds(harness: DocumentHarness): Set<string> {
  const ids = new Set<string>(harness.retiredIds ?? []);
  for (const e of harness.ends) ids.add(e.id);
  for (const n of harness.nodes) ids.add(n.id);
  for (const b of harness.bundles) ids.add(b.id);
  for (const w of harness.wires) ids.add(w.id);
  for (const c of harness.cables ?? []) ids.add(c.id);
  return ids;
}

/** Convert a unit 3D bundle tangent vector into an Euler orientation `{rx, ry, rz}` in degrees. */
function tangentToEulerDeg(tangent: Vec): { rx: number; ry: number; rz: number } {
  const len = Math.hypot(tangent[0], tangent[1], tangent[2]);
  if (len < 1e-6) return { rx: 0, ry: 0, rz: 0 };
  const [tx, ty, tz] = [tangent[0] / len, tangent[1] / len, tangent[2] / len];
  const rz = (Math.atan2(ty, tx) * 180) / Math.PI;
  const ry = (-Math.asin(Math.max(-1, Math.min(1, tz))) * 180) / Math.PI;
  return { rx: 0, ry: round(ry), rz: round(rz) };
}

export interface SplitBundle3dParams {
  harness: DocumentHarness;
  bundleId: string;
  polyline: readonly Vec[];
  pointMm: Vec;
  tangent: Vec;
  stationT: number;
  kind: "patch" | "breakout" | "splice";
  name: string;
  ways?: number;
  plug?: string;
  receptacle?: string;
  mpn?: string;
}

/**
 * Build an atomic route-preserving `split-bundle` op for 3D inline patch connector,
 * breakout, or splice injection. Partitions authored interior waypoints cleanly around
 * `pointMm` without losing route geometry.
 */
export function splitBundle3dOp(params: SplitBundle3dParams): { ops: Op[]; nodeId: string; bundleIds: [string, string] } {
  const { harness, bundleId, polyline, pointMm, tangent, stationT, kind, name, ways, plug, receptacle, mpn } = params;
  const used = harnessUsedIds(harness);
  const nodeId = nextInnerId(kind === "patch" ? "p" : kind === "breakout" ? "n" : "sp", used);
  const firstId = nextInnerId("b", used);
  const secondId = nextInnerId("b", used);
  const stored = routeOf(harness, bundleId);

  let routes: [Point3[], Point3[]] | undefined;
  if (stored.length > 0) {
    const anchors = polyline.length >= 2
      ? [polyline[0], ...stored.map((p): Vec => [p.x, p.y, p.z]), polyline[polyline.length - 1]]
      : stored.map((p): Vec => [p.x, p.y, p.z]);
    const seg = nearestSegment(anchors, pointMm);
    const splitIdx = polyline.length >= 2 ? Math.max(0, Math.min(stored.length, seg)) : Math.max(0, Math.min(stored.length, seg + 1));
    const nearSplit = (p: Point3) => Math.hypot(p.x - pointMm[0], p.y - pointMm[1], p.z - pointMm[2]) < 0.05;
    routes = [
      stored.slice(0, splitIdx).filter((p) => !nearSplit(p)),
      stored.slice(splitIdx).filter((p) => !nearSplit(p)),
    ];
  } else {
    routes = [[], []];
  }

  const rot = tangentToEulerDeg(tangent);
  const pose = { x: round(pointMm[0]), y: round(pointMm[1]), z: round(pointMm[2]), ...rot };
  const node: Record<string, unknown> = { id: nodeId, kind, name: name.trim() || nodeId };
  if (kind === "patch") {
    if (ways && ways > 0) node.ways = ways;
    if (plug?.trim()) node.plug = plug.trim();
    if (receptacle?.trim()) node.receptacle = receptacle.trim();
  } else if (kind === "splice" && mpn?.trim()) {
    node.mpn = mpn.trim();
  }

  const op: Op = {
    op: "split-bundle",
    harness: harness.id,
    bundle: bundleId,
    ids: [firstId, secondId],
    node,
    pose,
    routes,
  };
  if (Number.isFinite(stationT) && stationT > 0.01 && stationT < 0.99) {
    op.splitFraction = Math.round(stationT * 1000) / 1000;
  }
  return { ops: [op], nodeId, bundleIds: [firstId, secondId] };
}
