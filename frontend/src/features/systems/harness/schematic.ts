/**
 * The harness designer's Schematic view (HB-4, D-H5): one card per port, a header with the
 * connector and its mate mark over numbered cavity rows, and the wires between cavity handles
 * in their insulation colour with rounded corners. Pure, in canvas pixels; the canvas and the
 * hit tests share it.
 */
import type { DocumentHarness, SystemDocument, ViewHarness, ViewHarnessEnd, ViewHarnessWireEnd, WireTermination } from "../api";
import { insulation, layoutKey } from "./geometry";
import { termKey } from "./ops";
import { pinout, type Pinout, type PinoutSide } from "./pinout";
import { groupsOf, type SchGroup } from "./groups";
import { throughWaypoints, waypointsOf } from "./waypoints";

const TERMS: [WireTermination, string][] = [["backshell", "Backshell"], ["open", "Open"]];

/** A wire end's row key on its card: the cavity, or the termination row's. */
function rowKey(end: Pick<ViewHarnessWireEnd, "cavity" | "termination">): string {
  return end.termination ? termKey(end.termination) : end.cavity;
}

export const NODE_W = 210;
export const HEAD = 30;
export const ROW = 26;
export const DEST_W = 250;
/** The wiring columns a card gains with the Wiring toggle (F14). */
export const WIRING_W = 230;
const GAP = 40;
const LANE = 9;

export interface Point {
  x: number;
  y: number;
}

export interface SchRow {
  cavity: string;
  signal: string;
  dnc: boolean;
  /** Top of the row. */
  y: number;
  /** Where wires attach, on the card edge facing the other side. */
  handle: Point;
  wire: string | null;
  /** A row for wires landing without a cavity; any number of wires may meet there. */
  term?: WireTermination;
  /** A termination row some wire lands on. */
  held?: boolean;
}

export interface SchNode {
  end: string;
  /** The occurrence id and name, for device groups (F20). */
  occ: string;
  occurrence: string;
  /** A nested package's port: the inner occurrences it comes from, outermost first. */
  path?: string[];
  title: string;
  /** The connector ref, drawn apart from the occurrence name so it never truncates; null when unbound. */
  conn: string | null;
  subport: string | null;
  side: "left" | "right";
  housing: string | null;
  unbound: boolean;
  x: number;
  y: number;
  w: number;
  h: number;
  rows: SchRow[];
}

export interface SchWire {
  id: string;
  a: string;
  b: string;
  points: Point[];
  /** Insulation and stripe, as CSS colours; `colourName` is the raw IEC name for contrast checks. */
  colour: string;
  colourName: string | null;
  stripe: string | null;
  black: boolean;
  /** The unjacketed cable it is twisted in. */
  twist: string | null;
  /** The cable it is a core of. */
  cable: string | null;
  routed: boolean;
  /** At a splice, the wire merges into it along the trunk: its first or last leg is an S-curve, not a corner. */
  merge?: "start" | "end";
  /** The stored bend points, and their indices in `points`. */
  waypoints: Point[];
  waypointAt: number[];
}

export interface SchTwist {
  id: string;
  x: number;
  y1: number;
  y2: number;
  colours: [string, string];
  wires: [string, string];
}

/** A splice (F8): a dot the wires meeting there run to. */
export interface SchSplice {
  id: string;
  name: string;
  x: number;
  y: number;
}

export const SPLICE_R = 6;
/** Half the side of a waypoint handle. */
export const BEND_R = 4;

export interface Schematic {
  nodes: SchNode[];
  splices: SchSplice[];
  wires: SchWire[];
  twists: SchTwist[];
  /** The ports' connector faces, when shown (F13). */
  pinouts: Pinout[];
  /** Device frames, when shown (F20). */
  groups: SchGroup[];
  bounds: { x: number; y: number; w: number; h: number };
}

function shortNet(net: string | null): string | null {
  return net ? net.slice(net.lastIndexOf("/") + 1) || net : null;
}

/** A card's stored place on the schematic: `sch` inside the item's layout. */
export function schematicPlace(document: SystemDocument, harness: string, end: string): Point | null {
  const sch = (document.layout?.[layoutKey(harness, end)] as { sch?: Point } | undefined)?.sch;
  return sch && typeof sch.x === "number" && typeof sch.y === "number" ? sch : null;
}

/** The `set-layout` that moves a card, keeping what else the item's layout holds. */
export function placeOp(document: SystemDocument, harness: string, end: string, at: Point): Record<string, unknown> {
  const key = layoutKey(harness, end);
  const kept = (document.layout?.[key] ?? {}) as Record<string, unknown>;
  return { op: "set-layout", items: { [key]: { ...kept, sch: { x: Math.round(at.x), y: Math.round(at.y) } } } };
}

function titleOf(end: ViewHarnessEnd): string {
  return end.status === "unbound" ? end.id.toUpperCase() : `${end.occurrence} ${end.conn}`;
}

/** Rounded orthogonal path through `points`: harness.design's 15 px corners. */
export function roundedPath(points: Point[], r = 15): string {
  let d = `M${points[0].x},${points[0].y}`;
  for (let i = 1; i < points.length - 1; i += 1) {
    const [a, b, c] = [points[i - 1], points[i], points[i + 1]];
    const r1 = Math.min(r, Math.hypot(b.x - a.x, b.y - a.y) / 2, Math.hypot(c.x - b.x, c.y - b.y) / 2);
    const u = { x: Math.sign(b.x - a.x), y: Math.sign(b.y - a.y) };
    const v = { x: Math.sign(c.x - b.x), y: Math.sign(c.y - b.y) };
    d += ` L${b.x - u.x * r1},${b.y - u.y * r1} Q${b.x},${b.y} ${b.x + v.x * r1},${b.y + v.y * r1}`;
  }
  const z = points[points.length - 1];
  return `${d} L${z.x},${z.y}`;
}

/** A wire's SVG path: rounded corners, and the S-curve of a leg that merges into a splice. */
export function wirePath(wire: Pick<SchWire, "points" | "merge">): string {
  const p = wire.points;
  if (!wire.merge || p.length !== 3) return roundedPath(p);
  // [splice, turn, pin] for "start", [pin, turn, splice] for "end": the curve runs between splice and turn.
  const [s, t, far] = wire.merge === "start" ? [p[0], p[1], p[2]] : [p[2], p[1], p[0]];
  const h = (t.x - s.x) / 2;
  const curve = `C${s.x + h},${s.y} ${t.x - h},${t.y}`;
  return wire.merge === "start"
    ? `M${s.x},${s.y} ${curve} ${t.x},${t.y} L${far.x},${far.y}`
    : `M${far.x},${far.y} L${t.x},${t.y} C${t.x - h},${t.y} ${s.x + h},${s.y} ${s.x},${s.y}`;
}

/** Where a wire from `pin` starts its merge into the splice at `at`: on the pin's row, far enough back for a gentle S.
 * None for a pin less than a row off the splice: that is the trunk on a card dragged slightly askew, run straight
 * to the dot so the trunk has no kink at the splice. */
function mergeTurn(pin: Point, at: Point): Point | null {
  const dx = pin.x - at.x;
  const dy = Math.abs(pin.y - at.y);
  const length = Math.min(Math.max(dy * 1.5, 30), Math.abs(dx));
  return dy < ROW || length < 8 ? null : { x: at.x + Math.sign(dx) * length, y: pin.y };
}

export function schematic(document: SystemDocument, harness: DocumentHarness, shown: ViewHarness,
  options: {
    destinations?: boolean; moved?: Record<string, Point> | null; bent?: { wire: string; points: Point[] } | null;
    pinouts?: PinoutSide | null; groups?: boolean; wiring?: boolean;
  } = {}): Schematic {
  const extra = options.destinations ? DEST_W : options.wiring ? WIRING_W : 0;
  const w = NODE_W + extra;
  const next = { left: 140, right: 140 };
  const typed = new Map(shown.wires.flatMap((w) => (w.signalTyped ? [[w.id, w.signal] as const] : [])));
  const nodes: SchNode[] = shown.ends.map((end) => {
    const lands = (t: WireTermination) => shown.wires.some((w) => [w.a, w.b].some((e) => e.end === end.id && e.termination === t));
    const terms = TERMS.filter(([t]) => (t === "backshell" && end.accessories?.some((a) => a.kind === "backshell")) || lands(t));
    const rows = Math.max(1, end.cavities.length + terms.length);
    const h = HEAD + rows * ROW;
    const fallback = { x: end.side === "left" ? 120 : 760 + extra, y: next[end.side] };
    next[end.side] += h + GAP;
    const at = options.moved?.[end.id] ?? schematicPlace(document, harness.id, end.id) ?? fallback;
    const edge = end.side === "left" ? at.x + w : at.x;
    return {
      end: end.id, occ: end.occ, occurrence: end.occurrence, path: end.path ?? [], title: titleOf(end), conn: end.status === "unbound" ? null : end.conn, subport: end.subport, side: end.side, housing: end.housing,
      unbound: end.status === "unbound", x: at.x, y: at.y, w, h,
      rows: end.cavities.map((c, i) => {
        const signal = (c.wire && typed.get(c.wire)) ?? shortNet(c.net) ?? c.name ?? "";
        return {
          cavity: c.number, signal, dnc: /^(DNC|NC)$/i.test(c.name ?? signal), y: at.y + HEAD + i * ROW,
          handle: { x: edge, y: at.y + HEAD + i * ROW + ROW / 2 }, wire: c.wire,
        };
      }).concat(terms.map(([term, label], j) => {
        const y = at.y + HEAD + (end.cavities.length + j) * ROW;
        return { cavity: termKey(term), signal: label, dnc: false, y, handle: { x: edge, y: y + ROW / 2 }, wire: null, term, held: lands(term) };
      })),
    };
  });

  const byEnd = new Map(nodes.map((n) => [n.end, n]));
  const handleOf = (end: string, cavity: string) => byEnd.get(end)?.rows.find((r) => r.cavity === cavity)?.handle;
  // A splice sits where it was dragged, else on its trunk (harness.design): the row a left and a right
  // cavity of its wires share, else its first wire's row, between the cards.
  let [leftEdge, rightEdge] = [-Infinity, Infinity];
  for (const n of nodes) {
    if (n.side === "left") leftEdge = Math.max(leftEdge, n.x + n.w);
    else rightEdge = Math.min(rightEdge, n.x);
  }
  const between = Number.isFinite(leftEdge) && Number.isFinite(rightEdge) ? (leftEdge + rightEdge) / 2 : 520;
  let free = 0;
  const splices: SchSplice[] = shown.nodes.flatMap((n) => {
    if (n.kind !== "splice") return [];
    const far = shown.wires.flatMap((w) => {
      const other = w.a.end === n.id ? w.b : w.b.end === n.id ? w.a : null;
      const at = other ? handleOf(other.end, rowKey(other)) : undefined;
      return at ? [{ at, side: byEnd.get(other!.end)?.side }] : [];
    });
    const trunk = far.find((f) => f.side === "left" && far.some((g) => g.side === "right" && g.at.y === f.at.y)) ?? far[0];
    const fallback = trunk
      ? { x: between + free++ * 2 * SPLICE_R * 3, y: trunk.at.y }
      : { x: between, y: 140 + free++ * 40 };
    const at = options.moved?.[n.id] ?? schematicPlace(document, harness.id, n.id) ?? fallback;
    // A splice dragged near one of its wires' rows snaps onto it, so that row runs dead straight through it.
    const row = far.map((f) => f.at.y).find((y) => Math.abs(y - at.y) < ROW / 2);
    return [{ id: n.id, name: n.name, x: at.x, y: row ?? at.y }];
  });
  const bySplice = new Map(splices.map((s) => [s.id, s]));
  const pointOf = (end: ViewHarnessWireEnd): Point | undefined => {
    const splice = bySplice.get(end.end);
    return splice ? { x: splice.x, y: splice.y } : handleOf(end.end, rowKey(end));
  };
  const sideOf = (end: string) => byEnd.get(end)?.side ?? "splice";
  const pairs = shown.wires.flatMap((wire) => {
    const a = pointOf(wire.a);
    const b = pointOf(wire.b);
    return a && b ? [{ wire, a, b, sa: sideOf(wire.a.end), sb: sideOf(wire.b.end) }] : [];
  });
  // Each wire's vertical run on its own lane, so every wire stays traceable end to end.
  const wires: SchWire[] = pairs.map(({ wire, a, b, sa, sb }, i) => {
    const offset = (i - (pairs.length - 1) / 2) * LANE;
    const lane = sa !== sb
      ? (a.x + b.x) / 2 + offset
      : (sa === "left" ? Math.max(a.x, b.x) + 60 : Math.min(a.x, b.x) - 60) + (sa === "left" ? 1 : -1) * i * LANE;
    const base = wire.colour?.base ?? null;
    const waypoints = options.bent?.wire === wire.id ? options.bent.points : waypointsOf(document, harness.id, wire.id);
    // A wire into a splice runs along its cavity's row, then curves to meet the dot level with the trunk.
    const merge: SchWire["merge"] = waypoints.length ? undefined : sb === "splice" ? "end" : sa === "splice" ? "start" : undefined;
    const turn = merge === "end" ? mergeTurn(a, b) : merge === "start" ? mergeTurn(b, a) : null;
    const path = waypoints.length
      ? throughWaypoints(a, waypoints, b)
      : merge
        ? { points: turn ? [a, turn, b] : [a, b], at: [] }
        : { points: [a, { x: lane, y: a.y }, { x: lane, y: b.y }, b], at: [] };
    return {
      id: wire.id, a: wire.a.end, b: wire.b.end,
      points: path.points, merge: merge && path.points.length === 3 ? merge : undefined, waypoints, waypointAt: path.at,
      colour: insulation(base), colourName: base, stripe: wire.colour?.stripe ? insulation(wire.colour.stripe) : null,
      black: base?.toLowerCase() === "black", twist: wire.cable && !wire.cable.jacket ? wire.cable.id : null, cable: wire.cable?.id ?? null, routed: wire.route !== null && wire.route.length > 0,
    };
  });

  // A twist mark where both wires of a pair leave one card from neighbouring rows.
  const twists: SchTwist[] = [];
  const twisted = new Map<string, SchWire[]>();
  for (const wire of wires) if (wire.twist) twisted.set(wire.twist, [...(twisted.get(wire.twist) ?? []), wire]);
  for (const [id, [p, q]] of twisted) {
    if (!p || !q || p.points[0].x !== q.points[0].x) continue;
    const [y1, y2] = [Math.min(p.points[0].y, q.points[0].y), Math.max(p.points[0].y, q.points[0].y)];
    if (y2 - y1 > ROW + 1) continue;
    const dir = Math.sign(p.points[1].x - p.points[0].x) || 1;
    twists.push({ id, x: p.points[0].x + dir * 24 - (dir < 0 ? 40 : 0), y1, y2, colours: [p.colour, q.colour], wires: [p.id, q.id] });
  }

  const side = options.pinouts;
  const pinouts = side
    ? shown.ends.flatMap((end) => {
      const card = byEnd.get(end.id);
      const face = card ? pinout(end, card, side) : null;
      return face ? [face] : [];
    })
    : [];

  const groups = options.groups ? groupsOf(nodes) : [];
  const xs = [...groups.flatMap((g) => [g.x, g.x + g.w]), ...nodes.flatMap((n) => [n.x, n.x + n.w]), ...splices.map((s) => s.x), ...pinouts.flatMap((p) => [p.x, p.x + p.w])];
  const ys = [...groups.flatMap((g) => [g.y, g.y + g.h]), ...nodes.flatMap((n) => [n.y, n.y + n.h]), ...splices.map((s) => s.y), ...pinouts.flatMap((p) => [p.y, p.y + p.h])];
  const [x0, x1, y0, y1] = xs.length ? [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)] : [0, 800, 0, 600];
  return { nodes, splices, wires, twists, pinouts, groups, bounds: { x: x0 - 60, y: y0 - 80, w: x1 - x0 + 120, h: y1 - y0 + 160 } };
}

/** The ids the selection lights: a card or splice lights its wires and their far ends; a wire lights itself, its cable's other cores, its cards and, through splices, the wires it joins; a bundle lights the wires it carries and their ends (F11). */
export function related(sch: Schematic, item: string | null, bundles: { id: string; wires: string[] }[] = []): Set<string> | null {
  if (!item) return null;
  const lit = new Set<string>([item]);
  const bundle = bundles.find((b) => b.id === item);
  if (bundle) {
    const carried = new Set(bundle.wires);
    for (const w of sch.wires) if (carried.has(w.id)) [w.id, w.a, w.b].forEach((id) => lit.add(id));
    return lit;
  }
  const wire = sch.wires.find((w) => w.id === item);
  if (wire) {
    lit.add(wire.a);
    lit.add(wire.b);
    for (const twin of sch.wires) if (wire.cable && twin.cable === wire.cable) lit.add(twin.id);
    throughSplices(sch, lit, [wire.a, wire.b]);
    return lit;
  }
  if (!sch.nodes.some((n) => n.end === item) && !sch.splices.some((s) => s.id === item)) return null;
  const reached: string[] = [item];
  for (const w of sch.wires) {
    if (w.a === item || w.b === item) {
      [w.id, w.a, w.b].forEach((id) => lit.add(id));
      reached.push(w.a, w.b);
    }
  }
  throughSplices(sch, lit, reached);
  return lit;
}

/** A connection goes on through a splice: light every wire it joins, and theirs, out to the cards. */
function throughSplices(sch: Schematic, lit: Set<string>, ends: string[]): void {
  const splices = new Set(sch.splices.map((sp) => sp.id));
  const queue = ends.filter((end) => splices.has(end));
  const seen = new Set(queue);
  while (queue.length) {
    const at = queue.pop()!;
    for (const w of sch.wires) {
      if (w.a !== at && w.b !== at) continue;
      [w.id, w.a, w.b].forEach((id) => lit.add(id));
      for (const end of [w.a, w.b]) if (splices.has(end) && !seen.has(end)) { seen.add(end); queue.push(end); }
    }
  }
}

/** The card under `at`, and the cavity row when `at` is on one. */
export function nodeAt(sch: Schematic, at: Point): { node: SchNode; row: SchRow | null } | null {
  for (const node of [...sch.nodes].reverse()) {
    if (at.x < node.x || at.x > node.x + node.w || at.y < node.y || at.y > node.y + node.h) continue;
    return { node, row: node.rows.find((r) => at.y >= r.y && at.y < r.y + ROW) ?? null };
  }
  return null;
}

/** The splice under `at`. */
export function spliceAt(sch: Schematic, at: Point): SchSplice | null {
  return sch.splices.find((s) => Math.hypot(s.x - at.x, s.y - at.y) <= SPLICE_R + 4) ?? null;
}

/** The cavity handle within `radius` of `at`. */
export function handleAt(sch: Schematic, at: Point, radius = 8): { node: SchNode; row: SchRow } | null {
  for (const node of sch.nodes) {
    for (const row of node.rows) if (Math.hypot(row.handle.x - at.x, row.handle.y - at.y) <= radius) return { node, row };
  }
  return null;
}

/** The points a wire is drawn through: its corners, and its merge S-curve sampled. */
export function tracePoints(wire: Pick<SchWire, "points" | "merge">): Point[] {
  const p = wire.points;
  if (!wire.merge || p.length !== 3) return p;
  const [s, t, far] = wire.merge === "start" ? [p[0], p[1], p[2]] : [p[2], p[1], p[0]];
  const m = (s.x + t.x) / 2;
  const curve = Array.from({ length: 17 }, (_, i) => {
    const u = i / 16;
    const [a, b, c, d] = [(1 - u) ** 3, 3 * (1 - u) ** 2 * u, 3 * (1 - u) * u ** 2, u ** 3];
    return { x: a * s.x + (b + c) * m + d * t.x, y: (a + b) * s.y + (c + d) * t.y };
  });
  return wire.merge === "start" ? [...curve, far] : [far, ...curve.reverse()];
}

function segmentDistance(at: Point, p: Point, q: Point): number {
  const [dx, dy] = [q.x - p.x, q.y - p.y];
  const len = dx * dx + dy * dy;
  const u = len ? Math.max(0, Math.min(1, ((at.x - p.x) * dx + (at.y - p.y) * dy) / len)) : 0;
  return Math.hypot(at.x - (p.x + u * dx), at.y - (p.y + u * dy));
}

/** The wire whose drawn path passes nearest `at`, within 5 px. */
export function wireAt(sch: Schematic, at: Point): SchWire | null {
  let best: SchWire | null = null;
  let bestDistance = 5;
  for (const wire of sch.wires) {
    const trace = tracePoints(wire);
    for (let i = 1; i < trace.length; i += 1) {
      const distance = segmentDistance(at, trace[i - 1], trace[i]);
      if (distance <= bestDistance) [best, bestDistance] = [wire, distance];
    }
  }
  return best;
}

/** The waypoint of the selected wire under `at`. */
export function waypointAt(sch: Schematic, wire: string | null, at: Point): { wire: SchWire; index: number } | null {
  const w = sch.wires.find((x) => x.id === wire);
  const index = w ? w.waypoints.findIndex((p) => Math.abs(p.x - at.x) <= BEND_R + 3 && Math.abs(p.y - at.y) <= BEND_R + 3) : -1;
  return w && index >= 0 ? { wire: w, index } : null;
}
