import type { DocumentHarness, SystemDocument, ViewHarness, ViewHarnessEnd } from "../api";

/** The formboard's units: millimetres of an imaginary sheet. */
export interface Point {
  x: number;
  y: number;
}

export const ROW = 5;
export const HEADER = 8;
export const END_W = 64;
const NODE_R = 2.2;
const PATCH_W = 34;
const STEP_X = 110;
const STEP_Y = 60;

export interface BoardCavity {
  number: string;
  name: string;
  net: string | null;
  wire: string | null;
  /** Centre of the row. */
  at: Point;
}

export interface BoardEnd {
  id: string;
  kind: "end";
  x: number;
  y: number;
  w: number;
  h: number;
  title: string;
  parts: string;
  cavities: BoardCavity[];
  /** Cavities not drawn (unwired, outside the Wire tool). */
  hidden: number;
}

export interface BoardNode {
  id: string;
  kind: "breakout" | "patch";
  x: number;
  y: number;
  w: number;
  h: number;
  title: string;
  parts: string;
}

export type BoardPoint = BoardEnd | BoardNode;

export interface BoardBundle {
  id: string;
  path: string;
  /** Mid-curve, for the label and hit-testing. */
  mid: Point;
  samples: Point[];
  label: string;
  wires: number;
}

export interface Board {
  points: BoardPoint[];
  bundles: BoardBundle[];
  bounds: { x: number; y: number; w: number; h: number };
}

export function layoutKey(harness: string, item: string): string {
  return `${harness}/${item}`;
}

/** Each end and node's (depth, row) in the bundle tree, from the first end; points outside it come last. */
export function treePlaces(harness: Pick<DocumentHarness, "ends" | "nodes" | "bundles">): Map<string, Point> {
  const points = [...harness.ends.map((e) => e.id), ...harness.nodes.map((n) => n.id)];
  const near = new Map(points.map((p) => [p, [] as string[]]));
  for (const b of harness.bundles) {
    near.get(b.a)?.push(b.b);
    near.get(b.b)?.push(b.a);
  }
  const placed = new Map<string, Point>();
  let row = 0;
  const visit = (point: string, depth: number) => {
    placed.set(point, { x: depth, y: row });
    const children = (near.get(point) ?? []).filter((c) => !placed.has(c));
    if (!children.length) row += 1;
    for (const child of children) visit(child, depth + 1);
  };
  for (const p of points) if (!placed.has(p)) visit(p, 0);
  return placed;
}

function centre(p: BoardPoint): Point {
  return { x: p.x + p.w / 2, y: p.y + p.h / 2 };
}

/** Where a bundle leaves a point towards `toward`: an end's facing side, a node's centre. */
function anchor(p: BoardPoint, toward: Point): Point {
  if (p.kind === "breakout") return centre(p);
  const c = centre(p);
  return { x: toward.x >= c.x ? p.x + p.w : p.x, y: c.y };
}

function curve(a: Point, b: Point): { path: string; samples: Point[]; mid: Point } {
  const dx = Math.max(Math.abs(b.x - a.x) / 2, 12) * Math.sign(b.x - a.x || 1);
  const c1 = { x: a.x + dx, y: a.y };
  const c2 = { x: b.x - dx, y: b.y };
  const at = (t: number): Point => {
    const u = 1 - t;
    return {
      x: u * u * u * a.x + 3 * u * u * t * c1.x + 3 * u * t * t * c2.x + t * t * t * b.x,
      y: u * u * u * a.y + 3 * u * u * t * c1.y + 3 * u * t * t * c2.y + t * t * t * b.y,
    };
  };
  const samples = Array.from({ length: 17 }, (_, i) => at(i / 16));
  return { path: `M${a.x} ${a.y} C${c1.x} ${c1.y} ${c2.x} ${c2.y} ${b.x} ${b.y}`, samples, mid: at(0.5) };
}

function endBox(end: ViewHarnessEnd | undefined, doc: DocumentHarness["ends"][number], at: Point, all: boolean, wired: Set<string>): BoardEnd {
  const cavities = (end?.cavities ?? []).filter((c) => all || c.wire || wired.has(c.number));
  const h = HEADER + Math.max(cavities.length, 1) * ROW;
  return {
    id: doc.id, kind: "end", x: at.x, y: at.y, w: END_W, h,
    title: `${doc.id.toUpperCase()} · ${end?.occurrence ?? doc.occ} ${doc.conn}`,
    parts: [doc.housing, doc.contact].filter(Boolean).join(" · "),
    cavities: cavities.map((c, i) => ({
      number: c.number, name: c.name ?? "", net: c.net, wire: c.wire, at: { x: at.x + END_W / 2, y: at.y + HEADER + (i + 0.5) * ROW },
    })),
    hidden: (end?.cavities.length ?? 0) - cavities.length,
  };
}

/**
 * The formboard: ends as connector tables, breakouts as dots, patches as boxes, bundles as curves.
 * Places come from the system layout (`harness/item`), else from the bundle tree.
 */
export function boardGeometry(document: SystemDocument, harness: DocumentHarness, view: ViewHarness | undefined,
  options: { allCavities: boolean; moved?: { id: string; at: Point } | null }): Board {
  const tree = treePlaces(harness);
  const placeOf = (id: string): Point => {
    if (options.moved?.id === id) return options.moved.at;
    const stored = document.layout?.[layoutKey(harness.id, id)];
    if (stored?.x !== undefined && stored.y !== undefined) return { x: stored.x, y: stored.y };
    const t = tree.get(id) ?? { x: 0, y: 0 };
    return { x: t.x * STEP_X, y: t.y * STEP_Y };
  };
  const viewEnds = new Map((view?.ends ?? []).map((e) => [e.id, e]));
  const points: BoardPoint[] = [
    ...harness.ends.map((e) => {
      const wired = new Set<string>();
      for (const w of harness.wires) {
        if (w.a.end === e.id) wired.add(w.a.cavity);
        if (w.b.end === e.id) wired.add(w.b.cavity);
      }
      return endBox(viewEnds.get(e.id), e, placeOf(e.id), options.allCavities, wired);
    }),
    ...harness.nodes.map((n): BoardNode => {
      const at = placeOf(n.id);
      return n.kind === "patch"
        ? { id: n.id, kind: "patch", x: at.x, y: at.y, w: PATCH_W, h: 12, title: n.name,
          parts: [n.plug, n.receptacle].filter(Boolean).join(" / ") }
        : { id: n.id, kind: "breakout", x: at.x - NODE_R, y: at.y - NODE_R, w: 2 * NODE_R, h: 2 * NODE_R, title: n.name, parts: "" };
    }),
  ];
  const byId = new Map(points.map((p) => [p.id, p]));
  const counts = new Map((view?.bundles ?? []).map((b) => [b.id, b.wires.length]));
  const bundles: BoardBundle[] = [];
  for (const b of harness.bundles) {
    const [pa, pb] = [byId.get(b.a), byId.get(b.b)];
    if (!pa || !pb) continue;
    const a = anchor(pa, centre(pb));
    const z = anchor(pb, centre(pa));
    const c = curve(a, z);
    const length = b.lengthMm === undefined ? "—" : `${b.lengthMm} mm`;
    bundles.push({ id: b.id, ...c, label: `${b.id} · ${length}`, wires: counts.get(b.id) ?? 0 });
  }
  const xs = points.flatMap((p) => [p.x, p.x + p.w]);
  const ys = points.flatMap((p) => [p.y, p.y + p.h]);
  const [x0, x1, y0, y1] = xs.length ? [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)] : [0, 100, 0, 60];
  return { points, bundles, bounds: { x: x0 - 20, y: y0 - 20, w: x1 - x0 + 40, h: y1 - y0 + 40 } };
}

/** The point under `at`, topmost first. */
export function pointAt(board: Board, at: Point): BoardPoint | null {
  for (const p of [...board.points].reverse()) {
    const pad = p.kind === "breakout" ? 2 : 0;
    if (at.x >= p.x - pad && at.x <= p.x + p.w + pad && at.y >= p.y - pad && at.y <= p.y + p.h + pad) return p;
  }
  return null;
}

/** The end cavity row under `at`. */
export function cavityAt(board: Board, at: Point): { end: string; cavity: BoardCavity } | null {
  for (const p of board.points) {
    if (p.kind !== "end" || at.x < p.x || at.x > p.x + p.w) continue;
    const hit = p.cavities.find((c) => Math.abs(c.at.y - at.y) <= ROW / 2);
    if (hit) return { end: p.id, cavity: hit };
  }
  return null;
}

/** The bundle whose curve passes within `radius` of `at`. */
export function bundleAt(board: Board, at: Point, radius = 2.5): BoardBundle | null {
  for (const b of board.bundles) {
    for (let i = 1; i < b.samples.length; i += 1) {
      const [p, q] = [b.samples[i - 1], b.samples[i]];
      const [dx, dy] = [q.x - p.x, q.y - p.y];
      const t = Math.max(0, Math.min(1, ((at.x - p.x) * dx + (at.y - p.y) * dy) / (dx * dx + dy * dy || 1)));
      if (Math.hypot(at.x - (p.x + t * dx), at.y - (p.y + t * dy)) <= radius) return b;
    }
  }
  return null;
}

/** CSS colour names for wire insulation; unknown names fall back to grey. */
const COLOURS: Record<string, string> = {
  black: "#111827", red: "#dc2626", white: "#f8fafc", grey: "#9ca3af", gray: "#9ca3af", yellow: "#facc15",
  orange: "#f97316", green: "#16a34a", blue: "#2563eb", violet: "#7c3aed", purple: "#7c3aed", brown: "#92400e",
  pink: "#ec4899",
};

/** The colour names the inspector offers, in the IEC 60757 order. */
export const WIRE_COLOURS = ["black", "brown", "red", "orange", "yellow", "green", "blue", "violet", "grey", "white", "pink"];

export function insulation(name: string | undefined | null): string {
  return (name && COLOURS[name.toLowerCase()]) || COLOURS.grey;
}
