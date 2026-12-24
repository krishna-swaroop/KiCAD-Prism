/**
 * Sheet wires as orthogonal paths on the 1.27 mm grid. Two rules are never traded for a shorter
 * path: a wire keeps off bodies, and two wires only ever meet by crossing at a right angle, so
 * no two share a line and none turns where another runs. Wires on one pin meet at that pin.
 */
import type { Via } from "../api";
import type { Point, Port } from "./geometry";

const GRID = 1.27;
const PITCH = 2.54;
/** Room round everything drawn, in cells, for a wire to go round the outside. */
const ROOM = 60;
/** Walls grow by this much: wires may pass one grid step from a body, never on its edge. */
const CLEAR = 0.6;
const BEND = 6;
const CROSS = 3;
/** For each cell right beside another wire: wires keep a pin pitch apart where there is room. */
const NEAR = 4;
/** Cells an end's surroundings must reach before the end counts as open. */
const OPEN = 1500;

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Routed {
  points: Point[];
  /** No path round the bodies: the wire passes through one. */
  blocked?: boolean;
  /** It runs through all the places given for it. */
  held?: boolean;
}

const cell = (v: number) => Math.round(v / GRID);

// Reusable scratch buffers across routeAll calls to avoid allocating tens of MB per drag frame.
let pooledWall = new Uint8Array(0);
let pooledOwner = new Int32Array(0);
let pooledUsed = new Uint8Array(0);
let pooledDist = new Int32Array(0);
let pooledPrev = new Int32Array(0);

/** Where a wire is free to turn: `reach` out of its end, on the grid. */
function outward({ end, side }: Port, reach: number): Point {
  const x = end.x + (side === "right" ? reach : -reach);
  return { x: (side === "right" ? Math.ceil(x / GRID - 1e-6) : Math.floor(x / GRID + 1e-6)) * GRID, y: end.y };
}

/**
 * Routes `pairs` in order, each keeping to the rules against the ones before it. Null: no path at all.
 * Those with `vias` go first, so the rest keep clear of what was placed by hand; one that cannot run
 * through its vias takes its turn as if it had none.
 */
export function routeAll(pairs: [Port, Port][], walls: Box[], vias: (readonly Via[] | undefined)[] = []): (Routed | null)[] {
  if (!pairs.length) return [];
  const ports = pairs.flat();
  const places = [...ports.map((p) => p.end), ...vias.flatMap((v) => v ?? [])];
  const left = Math.min(...places.map((p) => p.x), ...walls.map((b) => b.x));
  const top = Math.min(...places.map((p) => p.y), ...walls.map((b) => b.y));
  const right = Math.max(...places.map((p) => p.x), ...walls.map((b) => b.x + b.w));
  const bottom = Math.max(...places.map((p) => p.y), ...walls.map((b) => b.y + b.h));
  const i0 = cell(left) - ROOM;
  const j0 = cell(top) - ROOM;
  const W = cell(right) + ROOM - i0 + 1;
  const H = cell(bottom) + ROOM - j0 + 1;
  const at = (p: Point) => (cell(p.y) - j0) * W + cell(p.x) - i0;

  const wayOut = (p: Port, turn: Point) => {
    const [from, to] = [at(p.end), at(turn)];
    return Array.from({ length: Math.abs(to - from) + 1 }, (_, i) => Math.min(from, to) + i);
  };
  // One pin pitch out, or half of one where that would meet the way out of a pin facing it.
  const claims = new Map<number, Set<number>>();
  for (const p of ports) {
    for (const c of wayOut(p, outward(p, PITCH))) claims.set(c, (claims.get(c) ?? new Set()).add(at(p.end)));
  }
  const turns = ports.map((p) => {
    const full = outward(p, PITCH);
    return wayOut(p, full).some((c) => claims.get(c)!.size > 1) ? outward(p, GRID) : full;
  });

  const FAR = 0x7fffffff;
  const cells = W * H;
  const states = cells * 4;
  if (pooledWall.length < cells) pooledWall = new Uint8Array(cells);
  if (pooledOwner.length < cells) pooledOwner = new Int32Array(cells);
  if (pooledUsed.length < cells) pooledUsed = new Uint8Array(cells);
  if (pooledDist.length < states) pooledDist = new Int32Array(states).fill(FAR);
  if (pooledPrev.length < states) pooledPrev = new Int32Array(states);
  const wall = pooledWall.subarray(0, cells);
  wall.fill(0);
  for (const box of walls) {
    const lo = [Math.ceil((box.x - CLEAR) / GRID) - i0, Math.ceil((box.y - CLEAR) / GRID) - j0];
    const hi = [Math.floor((box.x + box.w + CLEAR) / GRID) - i0, Math.floor((box.y + box.h + CLEAR) / GRID) - j0];
    for (let j = lo[1]; j <= hi[1]; j += 1) wall.fill(1, j * W + lo[0], j * W + hi[0] + 1);
  }
  // The way out of each end belongs to that end's wires.
  const owner = pooledOwner.subarray(0, cells);
  owner.fill(0);
  const ownerOf = ports.map((p) => at(p.end) + 1);
  ports.forEach((p, n) => {
    for (const c of wayOut(p, turns[n])) owner[c] = ownerOf[n];
  });
  /** What runs through each cell: 1 across, 2 down, 3 a turn or a crossing. */
  const used = pooledUsed.subarray(0, cells);
  used.fill(0);
  const step = [1, W, -1, -W];
  // Out to the border nothing is drawn, so a path that stays off it never wraps round a row.
  const edge = (c: number) => c < W || c >= W * (H - 1) || c % W === 0 || c % W === W - 1;

  /** Whether `from` is shut in: its surroundings run out before they reach far. */
  const shutIn = (from: number, to: number) => {
    const seen = new Set([from]);
    for (const c of seen) {
      if (c === to || seen.size > OPEN) return false;
      for (const s of step) if (!wall[c + s] && !edge(c + s)) seen.add(c + s);
    }
    return true;
  };

  const dist = pooledDist.subarray(0, states);
  const prev = pooledPrev.subarray(0, states);
  /** The states a search reached: only these are put back for the next one, not the whole sheet. */
  const reached: number[] = [];
  const reach = (k: number, cost: number, from: number) => {
    if (dist[k] === FAR) reached.push(k);
    dist[k] = cost;
    prev[k] = from;
  };

  /** What arriving at the end of a pair costs in each direction. */
  const home = (n: number) => {
    const into = ports[n + 1].side === "right" ? 2 : 0;
    return (d: number) => ((d + 2) % 4 === into ? Infinity : d === into ? 0 : BEND);
  };

  /**
   * States (`cell * 4 + direction`) of pair `n` from one state to a cell, cheapest first by A*; null when there is
   * no way. `arrive` prices the direction it ends in.
   */
  const search = (n: number, from: number, goal: number, arrive: (d: number) => number, through: boolean): { path: number[]; cost: number } | null => {
    const start = from >> 2;
    const [mine, theirs] = [ownerOf[n], ownerOf[n + 1]];
    const own = (c: number) => owner[c] === mine || owner[c] === theirs;
    const [gi, gj] = [goal % W, Math.floor(goal / W)];
    const rest = (c: number) => {
      const j = (c / W) | 0;
      return Math.abs(c - j * W - gi) + Math.abs(j - gj);
    };
    for (const k of reached) dist[k] = FAR;
    reached.length = 0;
    // Costs are small whole numbers, so states wait in one bucket per cost.
    const buckets: number[][] = [];
    const push = (f: number, k: number) => { (buckets[f] ??= []).push(k); };
    reach(from, 0, -1);
    push(rest(start), from);
    let best = Infinity;
    let found = -1;
    for (let f = 0; f < buckets.length && f < best; f += 1) {
      const bucket = buckets[f];
      if (!bucket) continue;
      for (let k = bucket.pop(); k !== undefined; k = bucket.pop()) {
        const d = k & 3;
        const c = k >> 2;
        if (dist[k] + rest(c) !== f) continue;
        if (c === goal && arrive(d) < Infinity) {
          const total = dist[k] + arrive(d);
          if (total < best) [best, found] = [total, k];
          continue;
        }
        for (let nd = 0; nd < 4; nd += 1) {
          if ((nd + 2) % 4 === d || (nd !== d && used[c] && !own(c))) continue;
          const next = c + step[nd];
          if (edge(next) || (wall[next] && !through && next !== goal)) continue;
          const shared = own(next);
          if (owner[next] && !shared) continue;
          if (!shared && used[next] & (nd & 1 ? 2 : 1)) continue;
          const cost = dist[k] + 1 + (nd === d ? 0 : BEND) + (used[next] ? CROSS : 0)
            + (!shared && ((used[next + 1] && !own(next + 1)) || (used[next + W] && !own(next + W))
              || (used[next - 1] && !own(next - 1)) || (used[next - W] && !own(next - W))) ? NEAR : 0);
          const nk = next * 4 + nd;
          if (cost < dist[nk]) {
            reach(nk, cost, k);
            push(cost + rest(next), nk);
          }
        }
      }
    }
    if (found < 0) return null;
    const path: number[] = [];
    for (let k = found; k >= 0; k = prev[k]) path.push(k);
    return { path: path.reverse(), cost: best };
  };

  const leaving = (n: number) => at(turns[n]) * 4 + (ports[n].side === "right" ? 0 : 2);

  /** The cheapest way through every via in turn, along each; null when one is out of reach or the wire would meet itself. */
  const throughVias = (n: number, given: readonly Via[]): number[] | null => {
    const mine = new Set([ownerOf[n], ownerOf[n + 1]]);
    let ways = [{ path: [leaving(n)], cost: 0 }];
    const stops = [...given.map((v) => ({ goal: at(v), arrivals: (v.along === "x" ? [0, 2] : [1, 3]).map((want) => (d: number) => (d === want ? 0 : Infinity)) })),
      { goal: at(turns[n + 1]), arrivals: [home(n)] }];
    for (const { goal, arrivals } of stops) {
      if (wall[goal] || (owner[goal] && !mine.has(owner[goal]))) return null;
      ways = arrivals.flatMap((arrive) => {
        const next = ways.flatMap((way) => {
          const leg = search(n, way.path[way.path.length - 1], goal, arrive, false);
          if (!leg) return [];
          const path = [...way.path, ...leg.path.slice(1)];
          return new Set(path.map((k) => k >> 2)).size === path.length ? [{ path, cost: way.cost + leg.cost }] : [];
        });
        return next.sort((p, q) => p.cost - q.cost).slice(0, 1);
      });
    }
    return ways.sort((p, q) => p.cost - q.cost)[0]?.path ?? null;
  };

  /** Keeps the way for this wire, and gives its corners. */
  const lay = (n: number, path: number[]): Point[] => {
    const [a, b] = [ports[n], ports[n + 1]];
    const points: Point[] = [a.end, turns[n]];
    path.forEach((k, m) => {
      const c = k >> 2;
      const turned = m + 1 < path.length && (path[m + 1] & 3) !== (k & 3);
      used[c] |= turned ? 3 : k & 1 ? 2 : 1;
      if (turned) points.push({ x: ((c % W) + i0) * GRID, y: (Math.floor(c / W) + j0) * GRID });
    });
    points.push(turns[n + 1], b.end);
    return orthogonal(points);
  };

  const out: (Routed | null)[] = pairs.map(() => null);
  try {
    vias.forEach((given, pair) => {
      const path = given?.length ? throughVias(pair * 2, given) : null;
      if (path) out[pair] = { points: lay(pair * 2, path), held: true };
    });
    pairs.forEach((_, pair) => {
      if (out[pair]) return;
      const n = pair * 2;
      const [start, goal] = [at(turns[n]), at(turns[n + 1])];
      const open = !shutIn(start, goal) && !shutIn(goal, start);
      const round = open ? search(n, leaving(n), goal, home(n), false) : null;
      const found = round ?? search(n, leaving(n), goal, home(n), true);
      if (found) out[pair] = { points: lay(n, found.path), ...(round ? {} : { blocked: true }) };
    });
  } finally {
    for (const k of reached) dist[k] = FAR;
    reached.length = 0;
  }
  return out;
}

/** Grid maths leaves float dust: make each turn share its neighbours' exact x or y, then drop repeats. */
function orthogonal(points: Point[]): Point[] {
  const out = points.map((p) => ({ ...p }));
  const near = (u: number, v: number) => Math.abs(u - v) < 1e-6;
  // The two ends are exact pin points: only the turns between them move.
  for (let i = 1; i < out.length - 1; i += 1) {
    if (near(out[i].x, out[i - 1].x)) out[i].x = out[i - 1].x;
    if (near(out[i].y, out[i - 1].y)) out[i].y = out[i - 1].y;
  }
  for (let i = out.length - 2; i >= 1; i -= 1) {
    if (near(out[i].x, out[i + 1].x)) out[i].x = out[i + 1].x;
    if (near(out[i].y, out[i + 1].y)) out[i].y = out[i + 1].y;
  }
  return out.filter((p, i) => i === 0 || p.x !== out[i - 1].x || p.y !== out[i - 1].y);
}
