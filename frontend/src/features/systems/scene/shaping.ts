/** Shaping where a bundle runs by hand: the few points someone drags, and the run through them as the engine draws it
 *  (`shaped` in the engine's `runs.rs`), so that it follows the pointer. */
import type { HarnessCad, HarnessNode, Op, Point3, Seat, ViewBundle, ViewHarness } from "../api";
import { setItems } from "../harness/model";

/** How far a bundle runs straight out of a connector, and how far out its wires come together, at least. */
const EXIT_MM = 20;
const FAN_MM = 15;
/** Steps along the curve between two points. */
const STEPS = 24;
/** How near the run through the points found for a path keeps to it, and the most of them. */
const FIT_MM = 1.5;
const MOST_FITTED = 12;
/** The most points a bundle takes. */
export const MOST_POINTS = 100;

type Out = Point3 | null;
/** An end of a bundle: where it is, and which way it leaves when it is a connector. */
export type Side = [Point3, Out];

const plus = (p: Point3, q: Point3, by = 1): Point3 => [p[0] + q[0] * by, p[1] + q[1] * by, p[2] + q[2] * by];
export const minus = (p: Point3, q: Point3): Point3 => plus(p, q, -1);
const size = (p: Point3) => Math.hypot(...p);
export const apart = (p: Point3, q: Point3) => size(minus(p, q));
const unit = (p: Point3): Out => { const n = size(p); return n > 1e-9 ? p.map((v) => v / n) as Point3 : null; };
/** To a hundredth of a millimetre, as it is saved. */
export const tidy = (p: Point3) => p.map((v) => Math.round(v * 100) / 100 + 0) as Point3;
export const lengthOf = (points: readonly Point3[]) => points.slice(1).reduce((sum, p, i) => sum + apart(p, points[i]), 0);

/** The run from `a` to `b` through `by`, straight out of each connector for up to `straight`. */
export function shapedRun([a, outA]: Side, [b, outB]: Side, straight: [number, number], by: readonly Point3[]): Point3[] {
  const leave = (at: Point3, out: Out, far: number, next: Point3 | undefined, other: Point3) =>
    out && plus(at, out, Math.min(far, next ? apart(next, at) / 3 : Infinity, apart(other, at) / 3));
  const [exitA, exitB] = [leave(a, outA, straight[0], by[0], b), leave(b, outB, straight[1], by.at(-1), a)];
  const knots = [exitA ?? a, ...by, exitB ?? b];
  const last = knots.length - 2;
  const way = (i: number): Out => (i === 0 ? outA : i > last ? outB && plus([0, 0, 0], outB, -1) : unit(minus(knots[i + 1], knots[i - 1])));
  const curve: Point3[] = [];
  for (let i = 0; i <= last; i += 1) {
    const [p, q] = [knots[i], knots[i + 1]];
    const across = minus(q, p);
    const pull = by.length ? size(across) : Math.max(size(across), EXIT_MM);
    const [from, to] = [i, i + 1].map((j) => { const n = way(j); return n ? n.map((c) => c * pull) : across; });
    for (let step = i ? 1 : 0; step <= STEPS; step += 1) {
      const t = step / STEPS;
      const [t2, t3] = [t * t, t * t * t];
      curve.push([0, 1, 2].map((k) => (2 * t3 - 3 * t2 + 1) * p[k] + (t3 - 2 * t2 + t) * from[k] + (3 * t2 - 2 * t3) * q[k] + (t3 - t2) * to[k]) as Point3);
    }
  }
  return [...(exitA ? [a] : []), ...curve, ...(exitB ? [b] : [])];
}

/** How far a bundle runs straight out of the connector at `seat`. */
function straightOut(seat: Seat | null | undefined): number {
  if (!seat) return 0;
  const spread = Math.max(0, ...Object.values(seat.pins ?? {}).map((p) => apart(p, seat.pointMm)));
  return Math.max((seat.housing?.sizeMm[2] ?? 0) + Math.max(FAN_MM, 1.2 * spread), EXIT_MM);
}

/** What is being dragged, before it is saved. */
export interface Draft { harness: string; points: ReadonlyMap<string, readonly Point3[]>; nodes: ReadonlyMap<string, Point3> }

/** Where each branch is: where it is being dragged to, else where its bundles have it, or someone has put it since. */
export function branchPlaces(h: ViewHarness, draft?: Draft | null): Map<string, Point3> {
  const at = new Map<string, Point3>();
  const fixed = new Set<string>();
  for (const b of h.bundles) {
    if (!b.run) continue;
    for (const [id, p] of [[b.a, b.run.points[0]], [b.b, b.run.points.at(-1)!]] as const) {
      if (b.run.source === "cad" && !b.points) { at.set(id, p); fixed.add(id); } else if (!at.has(id)) at.set(id, p);
    }
  }
  const nodes = h.nodes as readonly HarnessNode[];
  for (const n of nodes) if (n.at && !fixed.has(n.id)) at.set(n.id, n.at);
  for (const n of nodes) { const p = draft?.nodes.get(n.id); if (p) at.set(n.id, p); }
  return at;
}

/** One end of a bundle and how far it runs straight out of it, or null while nothing says where it is. */
function sideOf(h: ViewHarness, id: string, places: ReadonlyMap<string, Point3>): { side: Side; straight: number } | null {
  const end = h.ends.find((e) => e.id === id);
  if (end?.at) return { side: [end.at.pointMm, end.at.normal], straight: straightOut(end.at) };
  const at = places.get(id);
  return at ? { side: [at, null], straight: 0 } : null;
}

/** Where `bundle` runs through `points`. */
export function runThrough(h: ViewHarness, bundle: ViewBundle, points: readonly Point3[], places: ReadonlyMap<string, Point3>): Point3[] | null {
  const [a, b] = [sideOf(h, bundle.a, places), sideOf(h, bundle.b, places)];
  return a && b && shapedRun(a.side, b.side, [a.straight, b.straight], points);
}

/** How far `p` is from the line through `points`, and how far along it that is. */
export function nearest(points: readonly Point3[], p: Point3): { mm: number; along: number } {
  let best = { mm: Infinity, along: 0 };
  let along = 0;
  for (let i = 1; i < points.length; i += 1) {
    const [q, r] = [points[i - 1], points[i]];
    const way = minus(r, q);
    const long = size(way);
    const t = long ? Math.min(1, Math.max(0, minus(p, q).reduce((sum, v, k) => sum + v * way[k], 0) / long ** 2)) : 0;
    const mm = apart(p, plus(q, way, t));
    if (mm < best.mm) best = { mm, along: along + t * long };
    along += long;
  }
  return best;
}

/** Few points that have a bundle run as it does now: what there is to drag before anyone has shaped it. */
export function fitted(h: ViewHarness, bundle: ViewBundle, places: ReadonlyMap<string, Point3>): Point3[] {
  if (bundle.points) return bundle.points;
  const was = bundle.run?.points ?? [];
  if (was.length < 2) return [];
  const along = [0];
  for (let i = 1; i < was.length; i += 1) along.push(along[i - 1] + apart(was[i], was[i - 1]));
  const whole = along.at(-1)!;
  const picked: { at: number; p: Point3 }[] = [];
  while (picked.length < MOST_FITTED) {
    const run = runThrough(h, bundle, picked.map((k) => k.p), places);
    if (!run) return [];
    const worst = was.reduce((best, p, i) => { const { mm } = nearest(run, p); return mm > best.mm ? { mm, i } : best; }, { mm: FIT_MM, i: -1 });
    if (worst.i < 0 || picked.some((k) => Math.abs(k.at - along[worst.i]) < 1)) break;
    picked.push({ at: along[worst.i], p: tidy(was[worst.i]) });
    picked.sort((x, y) => x.at - y.at);
  }
  if (!picked.length) {
    const i = along.findIndex((mm) => mm >= whole / 2);
    const t = (whole / 2 - along[i - 1]) / (along[i] - along[i - 1] || 1);
    picked.push({ at: whole / 2, p: tidy(plus(was[i - 1], minus(was[i], was[i - 1]), t)) });
  }
  return picked.map((k) => k.p);
}

/** `points` with one more where the run was pressed, and which it is. */
export function withPoint(run: readonly Point3[], points: readonly Point3[], p: Point3): { points: Point3[]; index: number } {
  const at = nearest(run, p).along;
  const before = points.findIndex((q) => nearest(run, q).along > at);
  const index = before < 0 ? points.length : before;
  return { points: [...points.slice(0, index), tidy(p), ...points.slice(index)], index };
}

/** The tightest bend of a run, as a radius over `reach` mm of it either side; null for a straight one. */
export function tightest(run: readonly Point3[], reach: number): number | null {
  let least = Infinity;
  const along = [0];
  for (let i = 1; i < run.length; i += 1) along.push(along[i - 1] + apart(run[i], run[i - 1]));
  for (let i = 1; i < run.length - 1; i += 1) {
    let [p, q] = [i, i];
    while (p > 0 && along[i] - along[p] < reach) p -= 1;
    while (q < run.length - 1 && along[q] - along[i] < reach) q += 1;
    if (along[i] - along[p] < reach || along[q] - along[i] < reach) continue;
    const [x, y, z] = [apart(run[p], run[i]), apart(run[i], run[q]), apart(run[p], run[q])];
    const s = (x + y + z) / 2;
    const area = Math.sqrt(Math.max(0, s * (s - x) * (s - y) * (s - z)));
    if (area > 1e-6) least = Math.min(least, (x * y * z) / (4 * area));
  }
  return least === Infinity ? null : least;
}

/** The harness with what someone shaped, or is shaping, run through its points: the engine's own answer comes a moment later. */
export function asShaped(h: ViewHarness, draft?: Draft | null): ViewHarness {
  const own = draft?.harness === h.id ? draft : null;
  if (!own && !h.bundles.some((b) => b.points) && !(h.nodes as readonly HarnessNode[]).some((n) => n.at)) return h;
  const places = branchPlaces(h, own);
  const away = (b: ViewBundle) => [[b.a, b.run!.points[0]], [b.b, b.run!.points.at(-1)!]].some(([id, p]) => { const at = places.get(id as string); return at && apart(at, p as Point3) > 0.02; });
  return { ...h, bundles: h.bundles.map((b) => {
    if (!b.run) return b;
    const points = own?.points.get(b.id) ?? b.points;
    if (!points && !away(b)) return b;
    const run = runThrough(h, b, points ?? [], places);
    return run ? { ...b, run: { ...b.run, points: run, source: points ? "shaped" : b.run.source } } : b;
  }) };
}

/** Someone has shaped it in the open design too, since Prism last had it from there. */
export const clashing = (cad: HarnessCad | null | undefined, id: string) =>
  (cad?.link?.live && cad.clashes?.includes(id) ? cad.bundles.find((c) => c.bundle === id) ?? null : null);

/** The other bundles that have to go for this one to: those on a branch someone has put somewhere, and on from there. */
export function waitsOn(h: ViewHarness, bundle: ViewBundle): ViewBundle[] {
  const put = new Set((h.nodes as readonly HarnessNode[]).flatMap((n) => (n.at ? [n.id] : [])));
  const found = new Set([bundle]);
  for (const b of found) for (const other of h.bundles) if ([b.a, b.b].some((id) => put.has(id) && (other.a === id || other.b === id)) && other.id !== bundle.id) found.add(other);
  found.delete(bundle);
  return [...found];
}

/** What the handles are of: a bundle with its points, or a branch. */
export type Shaping = { bundle: ViewBundle; node?: undefined } | { node: string; bundle?: undefined };

/** What of the harness there is to shape when `id` is selected. */
export function shapingOf(h: ViewHarness | undefined, id: string | null): Shaping | null {
  const bundle = h?.bundles.find((b) => b.id === id && b.run);
  if (bundle) return { bundle };
  return id && h?.nodes.some((n) => n.id === id) && branchPlaces(h).has(id) ? { node: id } : null;
}

/** As the viewer takes one. */
export interface Handle { id: string; kind: "waypoint" | "branch-point" | "end"; positionMm: Point3; selected: boolean }

export function handlesOf(h: ViewHarness, { bundle, node }: Shaping, draft: Draft | null, chosen: string | null): Handle[] {
  const own = draft?.harness === h.id ? draft : null;
  const places = branchPlaces(h, own);
  const branch = (id: string, on: boolean): Handle[] => { const at = places.get(id); return at ? [{ id, kind: "branch-point", positionMm: at, selected: on }] : []; };
  if (node) return branch(node, true);
  const points = own?.points.get(bundle!.id) ?? fitted(h, bundle!, places);
  return [
    ...[bundle!.a, bundle!.b].flatMap((id): Handle[] => {
      const seat = h.ends.find((e) => e.id === id);
      return seat ? (seat.at ? [{ id, kind: "end", positionMm: seat.at.pointMm, selected: false }] : []) : branch(id, chosen === id);
    }),
    ...points.map((positionMm, i): Handle => ({ id: `${bundle!.id}:${i}`, kind: "waypoint", positionMm: [...positionMm], selected: chosen === `${bundle!.id}:${i}` })),
  ];
}

/** What a drag that begins on `target` changes: `at` gives the draft for where it is now, `chosen` the handle it has. */
export function beginDrag(h: ViewHarness, bundle: ViewBundle | undefined, target: { kind: string; id: string }, fromMm: Point3): { chosen: string; at: (p: Point3) => Draft } | null {
  const places = branchPlaces(h);
  if (target.kind === "branch-point") {
    // What CAD shaped ends where CAD had the branch, so it goes on as points of its own.
    const points = new Map(h.bundles.flatMap((b) => (b.run?.source === "cad" && (b.a === target.id || b.b === target.id) ? [[b.id, fitted(h, b, places)] as const] : [])));
    return { chosen: target.id, at: (p) => ({ harness: h.id, points, nodes: new Map([[target.id, tidy(p)]]) }) };
  }
  if (!bundle?.run) return null;
  let points: readonly Point3[] = fitted(h, bundle, places);
  let index = Number(target.id.split(":")[1]);
  if (target.kind === "segment") {
    if (points.length >= MOST_POINTS) return null;
    ({ points, index } = withPoint(runThrough(h, bundle, points, places) ?? bundle.run.points, points, fromMm));
  }
  if (!points[index]) return null;
  return { chosen: `${bundle.id}:${index}`, at: (p) => ({ harness: h.id, points: new Map([[bundle.id, points.map((q, i) => (i === index ? tidy(p) : q))]]), nodes: new Map() }) };
}

/** What gives a bundle these points. The first time on a path from CAD they say which, so that the design draws over that one unasked:
 *  a state that is undone to does not say so, and someone is asked. */
const through = ({ run }: ViewBundle, points: readonly Point3[]) =>
  ({ points, ...(run?.source === "cad" && run.points.length ? { replaces: run.points[Math.floor(run.points.length / 2)] } : {}) });

/** The ops that save a draft. */
export const saveDraft = (h: ViewHarness, { points, nodes }: Draft): Op[] => [
  ...[...nodes].map(([id, at]) => setItems(h, "nodes", [id], { at })),
  ...[...points].map(([id, by]) => setItems(h, "bundles", [id], through(h.bundles.find((b) => b.id === id)!, by))),
];

/** What takes the `chosen` point of a bundle away, and the one to have selected then. Null where that is no point of it. */
export function withoutPoint(h: ViewHarness, bundle: ViewBundle, chosen: string): { ops: Op[]; chosen: string } | null {
  const [of, at] = chosen.split(":");
  const points = of === bundle.id ? fitted(h, bundle, branchPlaces(h)) : [];
  const index = Number(at);
  if (!points[index]) return null;
  return { ops: [setItems(h, "bundles", [bundle.id], through(bundle, points.filter((_, i) => i !== index)))], chosen: `${bundle.id}:${Math.min(index, points.length - 2)}` };
}
