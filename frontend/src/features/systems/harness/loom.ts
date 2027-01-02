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

const move = (p: Point, u: Point, along: number, across = 0): Point => ({ x: p.x + u.x * along + u.y * across, y: p.y + u.y * along - u.x * across });
const at = (x: number, y: number) => `${x.toFixed(1)} ${y.toFixed(1)}`;
const atPt = (p: Point) => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
const bend = (c1x: number, c1y: number, c2x: number, c2y: number, tx: number, ty: number) => `C${at(c1x, c1y)} ${at(c2x, c2y)} ${at(tx, ty)}`;

/** A bundle as seen from one of its places: `way` points away from the place. */
interface Tail {
  bundle: ViewBundle; place: string; placeObj: Place; way: Point; length: number; trim: number; width: number;
  opposite: Tail; onward: Map<string, Tail>; order: string[]; orderIndex: Map<string, number> | null;
}

export function loom(all: Place[], h: ViewHarness): Loom {
  const place = new Map<string, Place>();
  const stackCache = new Map<string, Fitted[]>();
  const footSpan = new Map<string, number>();
  for (const p of all) place.set(p.id, p);
  const stackOf = (p: Place) => {
    let s = stackCache.get(p.id);
    if (!s) stackCache.set(p.id, (s = stack(p)));
    return s;
  };
  const tailsByBundle = new Map<string, [Tail, Tail]>();
  const meeting = new Map<string, Tail[]>();
  for (const b of h.bundles) {
    const [p, q] = [place.get(b.a), place.get(b.b)];
    if (!p || !q || b.a === b.b) continue;
    const length = Math.hypot(q.x - p.x, q.y - p.y) || 1;
    const w = girth(b);
    const ux = (q.x - p.x) / length;
    const uy = (q.y - p.y) / length;
    const ta: Tail = { bundle: b, place: p.id, placeObj: p, way: { x: ux, y: uy }, length, trim: 0, width: w, opposite: null!, onward: new Map(), order: [], orderIndex: null };
    const tb: Tail = { bundle: b, place: q.id, placeObj: q, way: { x: -ux, y: -uy }, length, trim: 0, width: w, opposite: ta, onward: new Map(), order: [], orderIndex: null };
    ta.opposite = tb;
    tailsByBundle.set(b.id, [ta, tb]);
    let ma = meeting.get(p.id);
    if (!ma) meeting.set(p.id, (ma = []));
    ma.push(ta);
    let mb = meeting.get(q.id);
    if (!mb) meeting.set(q.id, (mb = []));
    mb.push(tb);
  }
  for (const [id, here] of meeting) {
    const p = place.get(id)!;
    let room: number;
    if (p.end) {
      const fitted = stackOf(p);
      room = Math.max(FAN, fitted.at(-1)?.to ?? 0);
      footSpan.set(id, halfOf(p) * 1.6);
    } else {
      let maxW = 0;
      for (const t of here) if (t.width > maxW) maxW = t.width;
      room = 12 + maxW * 1.1;
    }
    for (const t of here) t.trim = Math.min(room, t.length * 0.42);
  }

  // The tails each wire passes, in order: out of a place, into the next, out of it again.
  const paths = new Map<string, Tail[]>();
  for (const w of h.wires) {
    let here = w.a.at;
    const path: Tail[] = [];
    for (let i = 0; i < w.route.length; i += 1) {
      const pair = tailsByBundle.get(w.route[i]);
      if (!pair) break;
      const out = pair[0].place === here ? pair[0] : pair[1].place === here ? pair[1] : undefined;
      if (!out) break;
      const into = out.opposite;
      const before = path.length ? path[path.length - 1] : undefined;
      if (before) {
        before.onward.set(w.id, out);
        out.onward.set(w.id, before);
      }
      path.push(out, into);
      here = into.place;
    }
    if (path.length) paths.set(w.id, path);
  }

  // Wires across each tail, left to right looking away from its place. What lies left on one side of a branch
  // or bundle lies right on the other, so an order is carried on by reversing it.
  const rank = new Map<string, number>();
  for (let i = 0; i < h.wires.length; i += 1) rank.set(h.wires[i].id, i);
  const decide = (t: Tail) => {
    const farIdx = t.opposite.orderIndex;
    const items: { w: string; turn: number; tie: number }[] = [];
    const twx = t.way.x;
    const twy = t.way.y;
    for (let i = 0; i < t.bundle.wires.length; i += 1) {
      const w = t.bundle.wires[i];
      if (!paths.has(w)) continue;
      const next = t.onward.get(w);
      let turn = 0;
      if (next) {
        const way = next.way;
        // How far the way on lies to the right, looking away from the place.
        turn = Math.atan2(twx * way.y - twy * way.x, -twx * way.x - twy * way.y);
      }
      const beforeIdx = (next && next.orderIndex) || farIdx;
      items.push({ w, turn, tie: beforeIdx ? -(beforeIdx.get(w) ?? -1) : rank.get(w)! });
    }
    items.sort((p, q) => (Math.abs(p.turn - q.turn) > 1e-6 ? p.turn - q.turn : p.tie - q.tie));
    const list = new Array<string>(items.length);
    const idx = new Map<string, number>();
    for (let i = 0; i < items.length; i += 1) {
      list[i] = items[i].w;
      idx.set(items[i].w, i);
    }
    t.order = list;
    t.orderIndex = idx;
  };
  const queue: string[] = [];
  const seen = new Set<string>();
  for (const [start] of [...meeting].sort((p, q) => q[1].length - p[1].length)) {
    let head = 0;
    queue.length = 0;
    queue.push(start);
    while (head < queue.length) {
      const id = queue[head++];
      if (seen.has(id)) continue;
      seen.add(id);
      const here = meeting.get(id)!;
      const sorted = here.length > 1 ? [...here].sort((p, q) => Number(seen.has(q.opposite.place)) - Number(seen.has(p.opposite.place))) : here;
      for (const t of sorted) decide(t);
      for (const t of here) queue.push(t.opposite.place);
    }
  }

  const across = (t: Tail, wire: string, width = t.width - STRAND) => {
    const len = t.order.length;
    if (len < 2) return 0;
    const idx = t.orderIndex!.get(wire) ?? -1;
    return width / 2 - (idx * width) / (len - 1);
  };
  const turnCurve = (from: Tail, to: Tail, a: number, b: number) => {
    const p = from.placeObj;
    const fu = from.way;
    const tu = to.way;
    const f35 = from.trim * 0.35;
    const t35 = to.trim * 0.35;
    return bend(
      p.x + fu.x * f35 + fu.y * a, p.y + fu.y * f35 - fu.x * a,
      p.x + tu.x * t35 + tu.y * b, p.y + tu.y * t35 - tu.x * b,
      p.x + tu.x * to.trim + tu.y * b, p.y + tu.y * to.trim - tu.x * b,
    );
  };

  const strands = new Map<string, string>();
  for (const [wire, path] of paths) {
    const first = path[0];
    const last = path[path.length - 1];
    // Into the housing at its own height, gathered when something is fitted behind it; or to the middle of a part.
    const footOff = (t: Tail) => {
      const p = t.placeObj;
      if (!p.end) return 0;
      const span = footSpan.get(p.id)!;
      return across(t, wire, stackOf(p).length ? Math.min(t.width - STRAND, span) : span);
    };
    const half = (t: Tail, out: boolean, fOff: number, tOff: number) => {
      const p = t.placeObj;
      const u = t.way;
      const hTrim = t.trim * 0.5;
      const lx = p.x + u.y * fOff + u.x * hTrim;
      const ly = p.y - u.x * fOff + u.y * hTrim;
      const hx = p.x + u.x * hTrim + u.y * tOff;
      const hy = p.y + u.y * hTrim - u.x * tOff;
      return out
        ? bend(lx, ly, hx, hy, p.x + u.x * t.trim + u.y * tOff, p.y + u.y * t.trim - u.x * tOff)
        : bend(hx, hy, lx, ly, p.x + u.y * fOff, p.y - u.x * fOff);
    };
    const f0 = footOff(first);
    const a0 = across(first, wire);
    const fp = first.placeObj;
    const parts: string[] = [`M${at(fp.x + first.way.y * f0, fp.y - first.way.x * f0)}`, half(first, true, f0, a0)];
    let prevAcross = a0;
    for (let i = 0; i < path.length; i += 2) {
      const out = path[i];
      const into = path[i + 1];
      const p = out.placeObj;
      const q = into.placeObj;
      const aOut = i === 0 ? prevAcross : across(out, wire);
      const aInto = across(into, wire);
      const reach = (out.length - out.trim - into.trim) * 0.4;
      const d1 = out.trim + reach;
      const d2 = into.trim + reach;
      parts.push(bend(
        p.x + out.way.x * d1 + out.way.y * aOut, p.y + out.way.y * d1 - out.way.x * aOut,
        q.x + into.way.x * d2 + into.way.y * aInto, q.y + into.way.y * d2 - into.way.x * aInto,
        q.x + into.way.x * into.trim + into.way.y * aInto, q.y + into.way.y * into.trim - into.way.x * aInto,
      ));
      const next = path[i + 2];
      if (next) {
        const aNext = across(next, wire);
        parts.push(turnCurve(into, next, aInto, aNext));
        prevAcross = aNext;
      } else {
        parts.push(half(last, false, footOff(last), aInto));
      }
    }
    strands.set(wire, parts.join(""));
  }

  const joins: Join[] = [];
  for (const [node, here] of meeting) {
    for (let i = 0; i < here.length; i += 1) {
      const t = here[i];
      const sharedByDest = new Map<Tail, string[]>();
      for (let k = 0; k < t.order.length; k += 1) {
        const w = t.order[k];
        const dest = t.onward.get(w);
        if (!dest) continue;
        let list = sharedByDest.get(dest);
        if (!list) sharedByDest.set(dest, (list = []));
        list.push(w);
      }
      for (let j = i + 1; j < here.length; j += 1) {
        const u = here[j];
        const shared = sharedByDest.get(u);
        if (!shared?.length) continue;
        let aLo = Infinity, aHi = -Infinity, bLo = Infinity, bHi = -Infinity;
        for (let k = 0; k < shared.length; k += 1) {
          const w = shared[k];
          const va = across(t, w);
          if (va < aLo) aLo = va;
          if (va > aHi) aHi = va;
          const vb = across(u, w);
          if (vb < bLo) bLo = vb;
          if (vb > bHi) bHi = vb;
        }
        const aMid = (aLo + aHi) / 2;
        const bMid = (bLo + bHi) / 2;
        const start = move(t.placeObj, t.way, t.trim, aMid);
        joins.push({ node, d: `M${atPt(start)}${turnCurve(t, u, aMid, bMid)}`, width: Math.max(aHi - aLo, bHi - bLo) + STRAND });
      }
    }
  }
  const runs = h.bundles.flatMap((bundle): Run[] => {
    const pair = tailsByBundle.get(bundle.id);
    if (!pair) return [];
    const [p, q] = pair;
    const bare = !bundle.wires.length;
    return [{ bundle, way: p.way, width: p.width, from: move(p.placeObj, p.way, bare ? 0 : p.trim), to: move(q.placeObj, q.way, bare ? 0 : q.trim) }];
  });
  return { runs, joins, strands };
}
