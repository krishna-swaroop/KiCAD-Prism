/** Where the wiring view draws each end, part and wire. Pixels at zoom 1. */
import type { SystemDocument, ViewEnd, ViewHarness, ViewNode, WireEnd } from "../api";
import { pointKey, SIDES } from "./model";

export const ROW = 22;
export const HEAD = 58;
export const CARD = 372;
/** A card's columns, from its left edge: pin, net, then where its wire goes. */
export const TABLE = { pin: 14, net: 52, to: { x: 206, w: 84 }, cavity: { x: 294, w: 64 } };
export const PART = { w: 76, h: 26 };
const GAP = 36;
const COLUMN = 360;

export interface Point { x: number; y: number }
export interface Port extends Point { /** Which way a wire leaves: 1 right, -1 left, 0 toward its other end. */ dir: number }
export interface CardRow { point: WireEnd; y: number }
export interface Card { end: ViewEnd; x: number; y: number; h: number; side: 1 | -1; rows: CardRow[]; /** Pins left out. */ hidden: number; open: boolean }
export interface Part { node: ViewNode; x: number; y: number }
export interface WiringGeometry { cards: Card[]; parts: Part[]; ports: Map<string, Port>; bounds: { x: number; y: number; w: number; h: number } }

/** The pins a card lists: those wired or proposed, or all when it is open or has none. */
function rowsOf(h: ViewHarness, end: ViewEnd, open: boolean): { points: WireEnd[]; hidden: number } {
  const lands = h.wires.flatMap((w) => [w.a, w.b]).filter((e) => e.at === end.id && e.land);
  const extra = [...new Map(lands.map((e) => [pointKey(e), e])).values()];
  if (end.kind === "terminal" || end.kind === "lead") return { points: [{ at: end.id }], hidden: 0 };
  const proposed = new Set(h.proposed.flatMap((p) => [pointKey(p.a), pointKey(p.b)]));
  const all = end.pins.map((p) => ({ at: end.id, cavity: p.number }));
  const used = all.filter((e, i) => end.pins[i].wires.length > 0 || proposed.has(pointKey(e)));
  const shown = open || !used.length ? all : used;
  return { points: [...shown, ...extra], hidden: all.length - used.length };
}

/** 0 left, 1 middle, 2 right: a link's ends face each other. */
function columns(document: SystemDocument, h: ViewHarness): Map<string, number> {
  const out = new Map<string, number>();
  const at = (e: { occ: string; conn: string }) => h.ends.find((x) => x.occ === e.occ && x.conn === e.conn)?.id;
  for (const id of h.links) {
    const link = document.connections?.find((c) => c.id === id);
    const [a, b] = link ? [at(link.a), at(link.b)] : [];
    if (!a || !b) continue;
    if (!out.has(a)) out.set(a, out.has(b) ? 2 - out.get(b)! : 0);
    if (!out.has(b)) out.set(b, 2 - out.get(a)!);
  }
  for (const e of h.ends) if (!out.has(e.id)) out.set(e.id, e.kind === "inline" ? 1 : 2);
  return out;
}

export function wiringGeometry(document: SystemDocument, h: ViewHarness, open: ReadonlySet<string>): WiringGeometry {
  const column = columns(document, h);
  const middle = h.ends.some((e) => e.kind === "inline") ? CARD * 2 + 40 + COLUMN : COLUMN;
  const heights = [0, 0, 0];
  /** How far right the connectors are that an end's wires go to. */
  const lean = (id: string) => {
    const far = h.wires.flatMap((w) => (w.a.at === id ? [w.b.at] : w.b.at === id ? [w.a.at] : [])).flatMap((at) => column.get(at) ?? []);
    return far.length ? far.reduce((a, b) => a + b, 0) / far.length : 1;
  };
  const cards = h.ends.map((end): Card => {
    const { points, hidden } = rowsOf(h, end, open.has(end.id));
    const height = HEAD + points.length * ROW + (hidden ? ROW : 0) + 6;
    const c = column.get(end.id)!;
    const second = end.kind === "inline" && end.mate !== undefined && Number(end.mate.slice(1)) < Number(end.id.slice(1));
    // Each half of a pair is on the side of what it is wired to.
    const over = end.mate ? lean(end.id) - lean(end.mate) : 0;
    const right = over ? over > 0 : second;
    const own = document.layout?.[`${h.id}/${end.id}`];
    const x = own?.x ?? (c === 0 ? 0 : c === 2 ? CARD + middle : CARD + COLUMN / 2 + (right ? CARD + 40 : 0));
    const y = own?.y ?? heights[c] - (second ? height + GAP : 0);
    if (own?.y === undefined && !second) heights[c] += height + GAP;
    return { end, x, y, h: height, side: 1, hidden, open: open.has(end.id), rows: points.map((point, i) => ({ point, y: y + HEAD + ROW * (i + 0.5) })) };
  });
  const centre = new Map(cards.map((c) => [c.end.id, c.x + CARD / 2]));
  const pairs = [...h.wires, ...h.proposed];
  for (const card of cards) {
    const far = pairs.flatMap((w) => (w.a.at === card.end.id ? [w.b.at] : w.b.at === card.end.id ? [w.a.at] : [])).flatMap((id) => centre.get(id) ?? []);
    const mine = centre.get(card.end.id)!;
    const mate = card.end.mate ? centre.get(card.end.mate) : undefined;
    if (mate !== undefined) card.side = mate > mine ? -1 : 1;
    else if (far.length) card.side = far.reduce((a, b) => a + b, 0) / far.length >= mine ? 1 : -1;
    else card.side = column.get(card.end.id) === 2 ? -1 : 1;
  }
  const ports = new Map<string, Port>();
  for (const c of cards) for (const r of c.rows) ports.set(pointKey(r.point), { x: c.side > 0 ? c.x + CARD : c.x, y: r.y, dir: c.side });

  let spare = Math.max(...heights, 0);
  const parts = h.nodes.filter((n) => n.kind !== "branch").map((node): Part => {
    const own = document.layout?.[`${h.id}/${node.id}`];
    const near = h.wires.flatMap((w) => (w.a.at === node.id ? [w.b] : w.b.at === node.id ? [w.a] : [])).flatMap((e) => ports.get(pointKey(e)) ?? []);
    const mean = (pick: (p: Port) => number) => near.reduce((sum, p) => sum + pick(p), 0) / near.length;
    const x = own?.x ?? (near.length > 1 ? mean((p) => p.x) : CARD + middle / 2);
    const y = own?.y ?? (near.length ? mean((p) => p.y) : (spare += ROW * 2) - ROW * 2);
    const sides = SIDES[node.kind];
    if (sides) {
      ports.set(`${node.id}/${sides[0]}`, { x: x - PART.w / 2, y, dir: -1 });
      ports.set(`${node.id}/${sides[1]}`, { x: x + PART.w / 2, y, dir: 1 });
    } else ports.set(`${node.id}/`, { x, y, dir: 0 });
    return { node, x, y };
  });
  const boxes = [
    ...cards.map((c) => [c.x, c.y, c.x + CARD, c.y + c.h]), ...parts.map((p) => [p.x - PART.w, p.y - PART.h, p.x + PART.w, p.y + PART.h]),
  ];
  const least = (i: number) => Math.min(...boxes.map((b) => b[i]), Infinity);
  const most = (i: number) => Math.max(...boxes.map((b) => b[i]), -Infinity);
  const bounds = boxes.length ? { x: least(0) - 30, y: least(1) - 30, w: most(2) - least(0) + 60, h: most(3) - least(1) + 60 } : { x: 0, y: 0, w: 800, h: 500 };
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

/** Where each cable and twisted group is marked: a capsule across its wires, side by side when several overlap. */
export function groupMarks(h: ViewHarness, g: WiringGeometry): { id: string; x: number; top: number; bottom: number }[] {
  const placed: { x: number; top: number; bottom: number }[] = [];
  return h.cables.flatMap((cable) => {
    const curves = h.wires.filter((w) => cable.wires.includes(w.id)).flatMap((w) => {
      const [a, b] = [g.ports.get(pointKey(w.a)), g.ports.get(pointKey(w.b))];
      return a && b ? [curve(a, b)] : [];
    });
    if (!curves.length) return [];
    const base = cable.kind === "cable" ? 0.3 : 0.7;
    let best = { x: 0, top: 0, bottom: 0 };
    for (let i = 0; i < 12; i += 1) {
      const points = curves.map((c) => along(c, base + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.05));
      best = {
        x: points.reduce((sum, p) => sum + p.x, 0) / points.length,
        top: Math.min(...points.map((p) => p.y)) - 8, bottom: Math.max(...points.map((p) => p.y)) + 8,
      };
      if (!placed.some((p) => Math.abs(p.x - best.x) < 26 && p.top < best.bottom + 14 && p.bottom > best.top - 14)) break;
    }
    placed.push(best);
    return [{ id: cable.id, ...best }];
  });
}
