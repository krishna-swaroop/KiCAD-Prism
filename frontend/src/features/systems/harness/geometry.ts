/** Where the wiring view draws each end, part and wire. Pixels at zoom 1. */
import type { SystemDocument, ViewEnd, ViewHarness, ViewNode, WireEnd } from "../api";
import type { Missing } from "./missing";
import { pointKey, SIDES } from "./model";
import { endsOf } from "./stretches";

export const ROW = 22;
export const HEAD = 58;
export const CARD = 372;
/** A card's columns, from its left edge: pin, net, then where its wire goes. */
export const TABLE = { pin: 14, net: 52, to: { x: 212, w: 78 }, cavity: { x: 294, w: 64 } };
export const PART = { w: 76, h: 26 };
const GAP = 36;
const COLUMN = 360;

export interface Point { x: number; y: number }
export interface Port extends Point { /** Which way a wire leaves: 1 right, -1 left, 0 toward its other end. */ dir: number }
interface CardRow { point: WireEnd; y: number }
export interface Card { end: ViewEnd; x: number; y: number; h: number; side: 1 | -1; rows: CardRow[]; /** Pins left out. */ hidden: number; open: boolean }
export interface Part { node: ViewNode; x: number; y: number }
export interface WiringGeometry { cards: Card[]; parts: Part[]; ports: Map<string, Port>; bounds: { x: number; y: number; w: number; h: number } }

/** The pins a card lists: those wired, asked for or proposed, or all when it is open or has none. */
function rowsOf(end: ViewEnd, open: boolean, proposed: ReadonlySet<string>, extra: readonly WireEnd[]): { points: WireEnd[]; hidden: number } {
  if (end.kind === "terminal" || end.kind === "lead") return { points: [{ at: end.id }], hidden: 0 };
  const all = end.pins.map((p) => ({ at: end.id, cavity: p.number }));
  const used = all.filter((e, i) => end.pins[i].wires.length > 0 || proposed.has(pointKey(e)));
  const shown = open || !used.length ? all : used;
  return { points: [...shown, ...extra], hidden: used.length ? all.length - used.length : 0 };
}

/** 0 left, 2 right: a link's ends face each other. */
function columns(document: SystemDocument, h: ViewHarness): Map<string, number> {
  const out = new Map<string, number>();
  for (const s of h.links) {
    const [a, b] = endsOf(document, h, s).map((e) => e?.id);
    if (!a || !b) continue;
    if (!out.has(a)) out.set(a, out.has(b) ? 2 - out.get(b)! : 0);
    if (!out.has(b)) out.set(b, 2 - out.get(a)!);
  }
  for (const e of h.ends) if (!out.has(e.id)) out.set(e.id, 2);
  return out;
}

export function wiringGeometry(document: SystemDocument, h: ViewHarness, open: ReadonlySet<string>, missing: readonly Missing[] = []): WiringGeometry {
  const column = columns(document, h);
  const middle = COLUMN;
  const proposed = new Set<string>();
  for (const p of h.proposed) { proposed.add(pointKey(p.a)); proposed.add(pointKey(p.b)); }
  for (const m of missing) { proposed.add(pointKey(m.a)); proposed.add(pointKey(m.b)); }
  const landsByEnd = new Map<string, Map<string, WireEnd>>();
  const farByAt = new Map<string, string[]>();
  const nearByNode = new Map<string, WireEnd[]>();
  const pushFar = (at: string, other: string) => {
    let list = farByAt.get(at);
    if (!list) farByAt.set(at, (list = []));
    list.push(other);
  };
  for (const w of h.wires) {
    const { a, b } = w;
    if (a.land) {
      let map = landsByEnd.get(a.at);
      if (!map) landsByEnd.set(a.at, (map = new Map()));
      map.set(pointKey(a), a);
    }
    if (b.land) {
      let map = landsByEnd.get(b.at);
      if (!map) landsByEnd.set(b.at, (map = new Map()));
      map.set(pointKey(b), b);
    }
    pushFar(a.at, b.at);
    if (b.at !== a.at) pushFar(b.at, a.at);
    let na = nearByNode.get(a.at);
    if (!na) nearByNode.set(a.at, (na = []));
    na.push(b);
    if (b.at !== a.at) {
      let nb = nearByNode.get(b.at);
      if (!nb) nearByNode.set(b.at, (nb = []));
      nb.push(a);
    }
  }
  for (const p of h.proposed) {
    const { a, b } = p;
    pushFar(a.at, b.at);
    if (b.at !== a.at) pushFar(b.at, a.at);
  }

  const heights = [0, 0, 0];
  const cards = h.ends.map((end): Card => {
    const landMap = landsByEnd.get(end.id);
    const extra = landMap ? [...landMap.values()] : [];
    const { points, hidden } = rowsOf(end, open.has(end.id), proposed, extra);
    const height = HEAD + points.length * ROW + (hidden ? ROW : 0) + 6;
    const c = column.get(end.id)!;
    const own = document.layout?.[`${h.id}/${end.id}`];
    const x = own?.x ?? (c === 0 ? 0 : CARD + middle);
    const y = own?.y ?? heights[c];
    // One that has been moved leaves its place empty, so the others stay where they are.
    heights[c] += height + GAP;
    return { end, x, y, h: height, side: 1, hidden, open: open.has(end.id), rows: points.map((point, i) => ({ point, y: y + HEAD + ROW * (i + 0.5) })) };
  });
  const centre = new Map(cards.map((c) => [c.end.id, c.x + CARD / 2]));
  for (const card of cards) {
    const endId = card.end.id;
    const farIds = farByAt.get(endId);
    let sum = 0;
    let count = 0;
    if (farIds) {
      for (const id of farIds) {
        const cx = centre.get(id);
        if (cx !== undefined) { sum += cx; count += 1; }
      }
    }
    const mine = centre.get(endId)!;
    if (count) card.side = sum / count >= mine ? 1 : -1;
    else card.side = column.get(endId) === 2 ? -1 : 1;
  }
  const ports = new Map<string, Port>();
  for (const c of cards) for (const r of c.rows) ports.set(pointKey(r.point), { x: c.side > 0 ? c.x + CARD : c.x, y: r.y, dir: c.side });

  let spare = Math.max(...heights, 0);
  const parts: Part[] = [];
  for (const node of h.nodes) {
    if (node.kind === "branch") continue;
    const own = document.layout?.[`${h.id}/${node.id}`];
    const nearEnds = nearByNode.get(node.id);
    let sumX = 0, sumY = 0, count = 0;
    if (nearEnds) {
      for (const e of nearEnds) {
        const p = ports.get(pointKey(e));
        if (p) { sumX += p.x; sumY += p.y; count += 1; }
      }
    }
    const x = own?.x ?? (count > 1 ? sumX / count : CARD + middle / 2);
    const y = own?.y ?? (count ? sumY / count : (spare += ROW * 2) - ROW * 2);
    const sides = SIDES[node.kind];
    if (sides) {
      ports.set(`${node.id}/${sides[0]}`, { x: x - PART.w / 2, y, dir: -1 });
      ports.set(`${node.id}/${sides[1]}`, { x: x + PART.w / 2, y, dir: 1 });
    } else ports.set(`${node.id}/`, { x, y, dir: 0 });
    parts.push({ node, x, y });
  }
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const c of cards) {
    if (c.x < minX) minX = c.x;
    if (c.y < minY) minY = c.y;
    if (c.x + CARD > maxX) maxX = c.x + CARD;
    if (c.y + c.h > maxY) maxY = c.y + c.h;
  }
  for (const p of parts) {
    if (p.x - PART.w < minX) minX = p.x - PART.w;
    if (p.y - PART.h < minY) minY = p.y - PART.h;
    if (p.x + PART.w > maxX) maxX = p.x + PART.w;
    if (p.y + PART.h > maxY) maxY = p.y + PART.h;
  }
  const bounds = cards.length + parts.length ? { x: minX - 30, y: minY - 30, w: maxX - minX + 60, h: maxY - minY + 60 } : { x: 0, y: 0, w: 800, h: 500 };
  return { cards, parts, ports, bounds };
}

/** A wire between two ports: its curve's four points. */
export function curve(a: Port, b: Port): [Point, Point, Point, Point] {
  const reach = Math.max(40, Math.abs(b.x - a.x) / 2);
  const out = (p: Port, other: Port) => ({ x: p.x + (p.dir || Math.sign(other.x - p.x) || 1) * reach, y: p.y });
  return [a, out(a, b), out(b, a), b];
}

export const path = ([a, b, c, d]: [Point, Point, Point, Point]) => `M${a.x} ${a.y}C${b.x} ${b.y} ${c.x} ${c.y} ${d.x} ${d.y}`;

export function along([a, b, c, d]: [Point, Point, Point, Point], t: number): Point {
  const u = 1 - t;
  const mix = (k: "x" | "y") => u * u * u * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * c[k] + t * t * t * d[k];
  return { x: mix("x"), y: mix("y") };
}
