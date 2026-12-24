/**
 * The layout drawn wire by wire. Every wire has a lane in each bundle it runs through, and its lanes are
 * ordered so that the wires for one way out of a branch lie together on that side. A strand is one curve
 * from end to end, so a branch is simply where strands part.
 */
import type { ViewBundle, ViewHarness } from "../api";
import type { Point } from "./geometry";
import type { Place } from "./layout-model";

export const STRAND = 2.6;
/** How far wires spread between a bundle and the back of a housing. */
const FAN = 30;

/** Fitted parts in the order they sit behind a housing, with the length each takes. */
const STACK: Record<string, number> = { backshell: 22, boot: 26, "strain relief": 16, label: 26 };
export interface Fitted { kind: string; from: number; to: number }
export function stack(place: Place): Fitted[] {
  const kinds = new Set(place.end?.accessories?.map((a) => a.kind));
  let at = 0;
  return Object.entries(STACK).filter(([kind]) => kinds.has(kind)).map(([kind, size]) => {
    const from = at + (kind === "label" ? 5 : 0);
    at = from + size;
    return { kind, from, to: at };
  });
}

/** Half the height of a connector, by its cavities. */
export const halfOf = (place: Place) => Math.min(42, Math.max(13, Math.ceil((place.end?.pins.length ?? 0) / 2) * 2.6 + 4));

/** How thick a bundle is drawn: by its diameter, or by its wires while that is unknown. */
export function girth(b: Pick<ViewBundle, "diameterMm" | "wires">): number {
  if (!b.wires.length) return 8;
  return Math.min(56, Math.max(6, (b.diameterMm ?? 1.7 * Math.sqrt(b.wires.length)) * 4));
}

export interface Run { bundle: ViewBundle; from: Point; to: Point; way: Point; width: number }
export interface Join { node: string; d: string; width: number }
export interface Loom { runs: Run[]; joins: Join[]; strands: Map<string, string> }

const left = (u: Point): Point => ({ x: u.y, y: -u.x });
const move = (p: Point, u: Point, along: number, across = 0): Point => ({ x: p.x + u.x * along + left(u).x * across, y: p.y + u.y * along + left(u).y * across });
const at = (p: Point) => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
const bend = (c1: Point, c2: Point, to: Point) => `C${at(c1)} ${at(c2)} ${at(to)}`;

/** A bundle as seen from one of its places: `way` points away from the place. */
interface Tail { bundle: ViewBundle; place: string; way: Point; length: number; trim: number; width: number }

export function loom(all: Place[], h: ViewHarness): Loom {
  const place = new Map(all.map((p) => [p.id, p]));
  const tails = new Map<string, Tail>();
  const key = (bundle: string, id: string) => `${bundle} ${id}`;
  const meeting = new Map<string, Tail[]>();
  for (const b of h.bundles) {
    const [p, q] = [place.get(b.a), place.get(b.b)];
    if (!p || !q || b.a === b.b) continue;
    const length = Math.hypot(q.x - p.x, q.y - p.y) || 1;
    for (const [here, far] of [[p, q], [q, p]]) {
      const tail = { bundle: b, place: here.id, way: { x: (far.x - here.x) / length, y: (far.y - here.y) / length }, length, trim: 0, width: girth(b) };
      tails.set(key(b.id, here.id), tail);
      meeting.set(here.id, [...(meeting.get(here.id) ?? []), tail]);
    }
  }
  for (const [id, here] of meeting) {
    const p = place.get(id)!;
    const room = p.end ? Math.max(FAN, stack(p).at(-1)?.to ?? 0) : 12 + Math.max(...here.map((t) => t.width)) * 1.1;
    for (const t of here) t.trim = Math.min(room, t.length * 0.42);
  }

  // The tails each wire passes, in order: out of a place, into the next, out of it again.
  const paths = new Map<string, Tail[]>();
  const onward = new Map<string, string>();
  for (const w of h.wires) {
    let here = w.a.at;
    const path: Tail[] = [];
    for (const id of w.route) {
      const out = tails.get(key(id, here));
      if (!out) break;
      const far = out.bundle.a === here ? out.bundle.b : out.bundle.a;
      const before = path.at(-1);
      if (before) {
        onward.set(`${w.id} ${key(before.bundle.id, here)}`, id);
        onward.set(`${w.id} ${key(id, here)}`, before.bundle.id);
      }
      path.push(out, tails.get(key(id, far))!);
      here = far;
    }
    if (path.length) paths.set(w.id, path);
  }

  // Wires across each tail, left to right looking away from its place. What lies left on one side of a branch
  // or bundle lies right on the other, so an order is carried on by reversing it.
  const order = new Map<string, string[]>();
  const orderIndex = new Map<string, Map<string, number>>();
  const rank = new Map(h.wires.map((w, i) => [w.id, i]));
  const decide = (t: Tail) => {
    const farKey = key(t.bundle.id, t.bundle.a === t.place ? t.bundle.b : t.bundle.a);
    const farIdx = orderIndex.get(farKey);
    const sorted = t.bundle.wires.filter((w) => paths.has(w)).map((w) => {
      const next = onward.get(`${w} ${key(t.bundle.id, t.place)}`);
      const way = next && tails.get(key(next, t.place))!.way;
      // How far the way on lies to the right, looking away from the place.
      const turn = way ? Math.atan2(t.way.x * way.y - t.way.y * way.x, -t.way.x * way.x - t.way.y * way.y) : 0;
      const beforeIdx = (next && orderIndex.get(key(next, t.place))) || farIdx;
      return { w, turn, tie: beforeIdx ? -(beforeIdx.get(w) ?? -1) : rank.get(w)! };
    }).sort((p, q) => (Math.abs(p.turn - q.turn) > 1e-6 ? p.turn - q.turn : p.tie - q.tie));
    const list = sorted.map((s) => s.w);
    const tKey = key(t.bundle.id, t.place);
    order.set(tKey, list);
    orderIndex.set(tKey, new Map(list.map((w, i) => [w, i])));
  };
  const queue: string[] = [];
  const seen = new Set<string>();
  for (const [start] of [...meeting].sort((p, q) => q[1].length - p[1].length)) {
    queue.push(start);
    while (queue.length) {
      const id = queue.shift()!;
      if (seen.has(id)) continue;
      seen.add(id);
      const here = meeting.get(id)!;
      const other = (t: Tail) => (t.bundle.a === id ? t.bundle.b : t.bundle.a);
      for (const t of [...here].sort((p, q) => Number(seen.has(other(q))) - Number(seen.has(other(p))))) decide(t);
      queue.push(...here.map(other));
    }
  }

  const across = (t: Tail, wire: string, width = t.width - STRAND) => {
    const tKey = key(t.bundle.id, t.place);
    const lanes = order.get(tKey)!;
    const idx = orderIndex.get(tKey)?.get(wire) ?? -1;
    return lanes.length < 2 ? 0 : width / 2 - (idx * width) / (lanes.length - 1);
  };
  const turnOf = (from: Tail, to: Tail, a: number, b: number) => {
    const p = place.get(from.place)!;
    return { start: move(p, from.way, from.trim, a), curve: bend(move(p, from.way, from.trim * 0.35, a), move(p, to.way, to.trim * 0.35, b), move(p, to.way, to.trim, b)) };
  };

  const strands = new Map<string, string>();
  for (const [wire, path] of paths) {
    const [first, last] = [path[0], path.at(-1)!];
    // Into the housing at its own height, gathered when something is fitted behind it; or to the middle of a part.
    const foot = (t: Tail) => { const p = place.get(t.place)!; return move(p, t.way, 0, p.end ? across(t, wire, stack(p).length ? Math.min(t.width - STRAND, halfOf(p) * 1.6) : halfOf(p) * 1.6) : 0); };
    const half = (t: Tail, out: boolean) => {
      const [low, high] = [move(foot(t), t.way, t.trim * 0.5), move(place.get(t.place)!, t.way, t.trim * 0.5, across(t, wire))];
      return out ? bend(low, high, move(place.get(t.place)!, t.way, t.trim, across(t, wire))) : bend(high, low, foot(t));
    };
    let d = `M${at(foot(first))}${half(first, true)}`;
    for (let i = 0; i < path.length; i += 2) {
      const [out, into] = [path[i], path[i + 1]];
      const [p, q] = [place.get(out.place)!, place.get(into.place)!];
      const reach = (out.length - out.trim - into.trim) * 0.4;
      d += bend(move(p, out.way, out.trim + reach, across(out, wire)), move(q, into.way, into.trim + reach, across(into, wire)), move(q, into.way, into.trim, across(into, wire)));
      if (path[i + 2]) d += turnOf(into, path[i + 2], across(into, wire), across(path[i + 2], wire)).curve;
    }
    strands.set(wire, d + half(last, false));
  }

  const joins: Join[] = [];
  for (const [node, here] of meeting) {
    const byNextBundle = new Map<string, Tail[]>();
    for (const u of here) {
      let list = byNextBundle.get(u.bundle.id);
      if (!list) byNextBundle.set(u.bundle.id, (list = []));
      list.push(u);
    }
    for (let i = 0; i < here.length; i += 1) {
      const t = here[i];
      const tKey = key(t.bundle.id, node);
      const tOrder = order.get(tKey) ?? [];
      const sharedByDest = new Map<string, string[]>();
      for (const w of tOrder) {
        const dest = onward.get(`${w} ${tKey}`);
        if (!dest) continue;
        let list = sharedByDest.get(dest);
        if (!list) sharedByDest.set(dest, (list = []));
        list.push(w);
      }
      for (let j = i + 1; j < here.length; j += 1) {
        const u = here[j];
        const shared = sharedByDest.get(u.bundle.id);
        if (!shared?.length) continue;
        const span = (tail: Tail) => {
          let lo = Infinity, hi = -Infinity;
          for (const w of shared) {
            const v = across(tail, w);
            if (v < lo) lo = v;
            if (v > hi) hi = v;
          }
          return [lo, hi];
        };
        const [a, b] = [span(t), span(u)];
        const { start, curve } = turnOf(t, u, (a[0] + a[1]) / 2, (b[0] + b[1]) / 2);
        joins.push({ node, d: `M${at(start)}${curve}`, width: Math.max(a[1] - a[0], b[1] - b[0]) + STRAND });
      }
    }
  }
  const runs = h.bundles.flatMap((bundle): Run[] => {
    const [p, q] = [tails.get(key(bundle.id, bundle.a)), tails.get(key(bundle.id, bundle.b))];
    if (!p || !q) return [];
    const bare = !bundle.wires.length;
    return [{ bundle, way: p.way, width: p.width, from: move(place.get(p.place)!, p.way, bare ? 0 : p.trim), to: move(place.get(q.place)!, q.way, bare ? 0 : q.trim) }];
  });
  return { runs, joins, strands };
}
