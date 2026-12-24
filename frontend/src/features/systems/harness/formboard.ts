/**
 * The layout to scale: the harness laid flat at its true lengths. Every bundle is a straight run from the back of a housing to a branch
 * or another housing, turned to an angle someone set or else the way it runs in the layout. Bundles are a tree, so
 * angles and lengths say it all. `harness_formboard.py` prints the same; `formboard.json` keeps the two alike.
 */
import type { SystemDocument, ViewBundle, ViewHarness } from "../api";
import type { Point } from "./geometry";
import { places, type Place } from "./layout-model";

/** Millimetres between assemblies, which lie one under another. */
const APART = 60;
export type Turns = Record<string, number>;
type Leg = Pick<ViewBundle, "id" | "a" | "b">;

export const degrees = (dx: number, dy: number) => (Math.atan2(dy, dx) * 180) / Math.PI;
export const tidy = (turn: number) => Math.round((((turn % 360) + 540) % 360 - 180) * 10) / 10;

/** Each bundle's angle from its `a` to its `b`, clockwise from right. */
export function turnsOf(document: SystemDocument, h: ViewHarness): Turns {
  const at = new Map(places(document, h).map((p) => [p.id, p]));
  return Object.fromEntries(h.bundles.map((b) => {
    const [p, q] = [at.get(b.a)!, at.get(b.b)!];
    return [b.id, document.layout?.[`${h.id}/${b.id}`]?.turn ?? degrees(q.x - p.x, q.y - p.y)];
  }));
}

/** Where everything lies, in millimetres. */
export function lay(ids: string[], bundles: Leg[], length: (id: string) => number, turns: Turns): Map<string, Point> {
  const legs = new Map(ids.map((id) => [id, bundles.filter((b) => b.a === id || b.b === id)]));
  const out = new Map<string, Point>();
  let top = 0;
  for (const start of ids) {
    if (out.has(start)) continue;
    const mine = new Map<string, Point>([[start, { x: 0, y: 0 }]]);
    for (const [here, p] of mine) {
      for (const b of legs.get(here)!) {
        const [far, way] = b.a === here ? [b.b, 1] : [b.a, -1];
        if (mine.has(far)) continue;
        const [turn, mm] = [(turns[b.id] * Math.PI) / 180, length(b.id) * way];
        mine.set(far, { x: p.x + Math.cos(turn) * mm, y: p.y + Math.sin(turn) * mm });
      }
    }
    const [xs, ys] = [[...mine.values()].map((p) => p.x), [...mine.values()].map((p) => p.y)];
    const [x, y] = [Math.min(...xs), Math.min(...ys)];
    for (const [id, p] of mine) out.set(id, { x: p.x - x, y: p.y - y + top });
    top += Math.max(...ys) - y + APART;
  }
  return out;
}

export interface Board { places: Place[]; turns: Turns; /** Drawing units per millimetre. */ scale: number; /** Bundles drawn at a length nobody gave. */ unknown: ViewBundle[] }

/** A length in the middle of the harness's own. */
export function middlingOf(h: ViewHarness): number {
  const known = h.bundles.flatMap((b) => b.lengthMm || []).sort((p, q) => p - q);
  return known[Math.floor(known.length / 2)] ?? 100;
}

/** The board as drawn: a `middling` bundle takes the same room whatever the harness's size. */
export function board(document: SystemDocument, h: ViewHarness, turns: Turns = turnsOf(document, h), middling = middlingOf(h)): Board {
  const lengths = new Map(h.bundles.map((b) => [b.id, b.lengthMm ?? middling]));
  const all = places(document, h);
  const at = lay(all.map((p) => p.id), h.bundles, (id) => lengths.get(id)!, turns);
  const scale = 200 / middling;
  return {
    turns, scale, unknown: h.bundles.filter((b) => b.lengthMm === undefined),
    places: all.map((p) => ({ ...p, x: at.get(p.id)!.x * scale, y: at.get(p.id)!.y * scale })),
  };
}

/** How far `now` is to be moved so that what stood in `was` stays: `pivot`, or as many places as can. */
export function steady(was: Place[], now: Place[], pivot?: string | null): Point {
  const before = new Map(was.map((p) => [p.id, p]));
  const moves = now.flatMap((p) => { const from = before.get(p.id); return from ? [{ id: p.id, x: from.x - p.x, y: from.y - p.y }] : []; });
  const held = moves.find((m) => m.id === pivot);
  if (held) return { x: held.x, y: held.y };
  const alike = (m: Point) => moves.filter((o) => Math.hypot(o.x - m.x, o.y - m.y) < 1).length;
  const best = moves.map((m) => ({ m, n: alike(m) })).sort((p, q) => q.n - p.n)[0]?.m;
  return best ? { x: best.x, y: best.y } : { x: 0, y: 0 };
}

export const shifted = (all: Place[], by: Point): Place[] => all.map((p) => ({ ...p, x: p.x + by.x, y: p.y + by.y }));

export interface Hinge { /** What stays put. */ pivot: string; /** The bundle that turns about it. */ bundle: string; /** It and every bundle beyond it. */ swings: string[] }

/** What turns when `item`, a place or a bundle, is pulled: its side of the joint with the most beyond it. */
export function hinge(bundles: Leg[], item: string): Hinge | null {
  const beyond = (b: Leg, from: string) => {
    const seen = new Set([b.id]);
    const queue = [b.a === from ? b.b : b.a];
    for (const id of queue) for (const x of bundles) if (!seen.has(x.id) && (x.a === id || x.b === id)) { seen.add(x.id); queue.push(x.a === id ? x.b : x.a); }
    return [...seen];
  };
  const leg = bundles.find((b) => b.id === item);
  if (leg) {
    const [toA, toB] = [beyond(leg, leg.b), beyond(leg, leg.a)];
    return toB.length <= toA.length ? { pivot: leg.a, bundle: leg.id, swings: toB } : { pivot: leg.b, bundle: leg.id, swings: toA };
  }
  const mine = bundles.filter((b) => b.a === item || b.b === item).map((b) => ({ b, size: beyond(b, item).length })).sort((p, q) => q.size - p.size)[0];
  if (!mine) return null;
  const pivot = mine.b.a === item ? mine.b.b : mine.b.a;
  return { pivot, bundle: mine.b.id, swings: beyond(mine.b, pivot) };
}

/** Every bundle's angle after `by` degrees. The bundle at the joint settles on each 15 degrees it comes near. */
export function swung(turns: Turns, { bundle, swings }: Hinge, by: number): Turns {
  const to = turns[bundle] + by;
  const near = Math.round(to / 15) * 15;
  const turn = (Math.abs(near - to) <= 2.5 ? near : to) - turns[bundle];
  return Object.fromEntries(Object.entries(turns).map(([id, was]) => [id, tidy(swings.includes(id) ? was + turn : was)]));
}

/** A round length: the longest of 1, 2 or 5 times a power of ten that fits `most` millimetres. */
function barLength(most: number): number {
  const ten = 10 ** Math.floor(Math.log10(most));
  return [5, 2, 1].map((n) => n * ten).find((mm) => mm <= most) ?? ten;
}

/** Millimetres between the grid's labelled lines and between all its lines, for `pixels` to a millimetre. */
export function gridSteps(pixels: number): [number, number] {
  const major = barLength(120 / pixels);
  return [major, major / (String(major).replace(/[0.]/g, "") === "2" ? 4 : 5)];
}

/** Every multiple of `step` in a range. */
export function ticks([from, to]: [number, number], step: number): number[] {
  const first = Math.ceil(from / step);
  // Counted, not summed, so that a fraction of a millimetre prints as one.
  return Array.from({ length: Math.max(0, Math.floor(to / step) - first + 1) }, (_, i) => Number(((first + i) * step).toFixed(3)));
}
