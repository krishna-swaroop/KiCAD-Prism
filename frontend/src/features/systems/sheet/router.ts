/**
 * Sheet wires around bodies: an orthogonal A* on the 1.27 mm grid inside a window round the two
 * ends. Symbol bodies, harness blocks and buses are walls; a bend costs extra, and a run along a
 * line another wire already uses costs a lot, so wires stay traceable. Pure and bounded: the
 * window keeps each search small enough to rerun while a block is dragged.
 */
import type { Point, Side } from "./geometry";

const GRID = 1.27;
const PITCH = 2.54;
/** How far round the ends the search may wander at first, in millimetres; a failed search retries wider. */
export const MARGIN = 38.1;
/** Grid states one search may expand before it gives up: bounds the cost on a big page. */
const BUDGET = 400_000;
/** Walls grow by this much: wires may pass one grid step from a body, never on its edge. */
const CLEAR = 0.6;
const BEND = 6;
const ALONG = 40;
const CROSS = 3;

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Grid cells other wires already run through, by cell key, with the run's axis (0 across, 1 down). */
export type Used = Map<string, number>;

const DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1]] as const;

class Heap {
  private items: [number, number][] = [];
  get size() {
    return this.items.length;
  }
  push(f: number, k: number) {
    const a = this.items;
    a.push([f, k]);
    let i = a.length - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (a[p][0] <= a[i][0]) break;
      [a[p], a[i]] = [a[i], a[p]];
      i = p;
    }
  }
  pop(): number {
    const a = this.items;
    const top = a[0][1];
    const last = a.pop()!;
    if (a.length) {
      a[0] = last;
      let i = 0;
      for (;;) {
        const l = 2 * i + 1;
        const r = l + 1;
        let m = i;
        if (l < a.length && a[l][0] < a[m][0]) m = l;
        if (r < a.length && a[r][0] < a[m][0]) m = r;
        if (m === i) break;
        [a[m], a[i]] = [a[i], a[m]];
        i = m;
      }
    }
    return top;
  }
}

/**
 * The route from `a` to `b` round `walls` inside a window `margin` round the ends, or null when
 * the window has none or the search runs past its budget. Marks its cells in `used`.
 */
export function routeAround(a: { end: Point; side: Side }, b: { end: Point; side: Side }, walls: Box[], used: Used,
  margin = MARGIN): Point[] | null {
  const cell = (v: number) => Math.round(v / GRID);
  const outward = (p: { end: Point; side: Side }) => {
    const x = p.end.x + (p.side === "right" ? PITCH : -PITCH);
    return { x: (p.side === "right" ? Math.ceil(x / GRID - 1e-6) : Math.floor(x / GRID + 1e-6)) * GRID, y: p.end.y };
  };
  const s1 = outward(a);
  const s2 = outward(b);
  const i0 = cell(Math.min(s1.x, s2.x) - margin);
  const j0 = cell(Math.min(s1.y, s2.y) - margin);
  const W = cell(Math.max(s1.x, s2.x) + margin) - i0 + 1;
  const H = cell(Math.max(s1.y, s2.y) + margin) - j0 + 1;
  const blocked = new Uint8Array(W * H);
  for (const box of walls) {
    const lo = [Math.ceil((box.x - CLEAR) / GRID) - i0, Math.ceil((box.y - CLEAR) / GRID) - j0];
    const hi = [Math.floor((box.x + box.w + CLEAR) / GRID) - i0, Math.floor((box.y + box.h + CLEAR) / GRID) - j0];
    for (let j = Math.max(0, lo[1]); j <= Math.min(H - 1, hi[1]); j += 1) {
      for (let i = Math.max(0, lo[0]); i <= Math.min(W - 1, hi[0]); i += 1) blocked[j * W + i] = 1;
    }
  }
  const start = [cell(s1.x) - i0, cell(s1.y) - j0];
  const goal = [cell(s2.x) - i0, cell(s2.y) - j0];
  blocked[start[1] * W + start[0]] = 0;
  blocked[goal[1] * W + goal[0]] = 0;
  // Leave the first end heading out of its pin; arrive at the second heading into it.
  const d0 = a.side === "right" ? 0 : 2;
  const dEnd = b.side === "right" ? 2 : 0;
  const dist = new Float32Array(W * H * 4).fill(Infinity);
  const prev = new Int32Array(W * H * 4).fill(-1);
  const heap = new Heap();
  const h = (i: number, j: number) => Math.abs(i - goal[0]) + Math.abs(j - goal[1]);
  const k0 = (start[1] * W + start[0]) * 4 + d0;
  dist[k0] = 0;
  heap.push(h(start[0], start[1]), k0);
  let found = -1;
  let expanded = 0;
  while (heap.size) {
    expanded += 1;
    if (expanded > BUDGET) return null;
    const k = heap.pop();
    const d = k % 4;
    const c = (k - d) / 4;
    const i = c % W;
    const j = (c - i) / W;
    if (i === goal[0] && j === goal[1] && d === dEnd) {
      found = k;
      break;
    }
    for (let nd = 0; nd < 4; nd += 1) {
      if ((nd + 2) % 4 === d) continue;
      const ni = i + DIRS[nd][0];
      const nj = j + DIRS[nd][1];
      if (ni < 0 || nj < 0 || ni >= W || nj >= H || blocked[nj * W + ni]) continue;
      const other = used.get(`${ni + i0},${nj + j0}`);
      const cost = 1 + (nd !== d ? BEND : 0) + (other === undefined ? 0 : other === nd % 2 ? ALONG : CROSS);
      const nk = (nj * W + ni) * 4 + nd;
      const nc = dist[k] + cost;
      if (nc < dist[nk]) {
        dist[nk] = nc;
        prev[nk] = k;
        heap.push(nc + h(ni, nj), nk);
      }
    }
  }
  if (found < 0) return null;
  const cells: [number, number, number][] = [];
  for (let k = found; k >= 0; k = prev[k]) {
    const d = k % 4;
    const c = (k - d) / 4;
    cells.push([c % W, (c - (c % W)) / W, d]);
  }
  cells.reverse();
  for (const [i, j, d] of cells) used.set(`${i + i0},${j + j0}`, d % 2);
  const points: Point[] = [a.end, s1];
  for (let n = 1; n < cells.length - 1; n += 1) {
    if (cells[n][2] !== cells[n + 1][2]) points.push({ x: (cells[n][0] + i0) * GRID, y: (cells[n][1] + j0) * GRID });
  }
  points.push(s2, b.end);
  return orthogonal(points);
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

/** Mark the cells of an orthogonal route as used, so later routes keep off its lines. */
export function markUsed(points: Point[], used: Used) {
  for (let n = 1; n < points.length; n += 1) {
    const [p, q] = [points[n - 1], points[n]];
    const axis = p.y === q.y ? 0 : 1;
    const [i0, j0, i1, j1] = [Math.round(p.x / GRID), Math.round(p.y / GRID), Math.round(q.x / GRID), Math.round(q.y / GRID)];
    for (let i = Math.min(i0, i1); i <= Math.max(i0, i1); i += 1) {
      for (let j = Math.min(j0, j1); j <= Math.max(j0, j1); j += 1) used.set(`${i},${j}`, axis);
    }
  }
}

/** The x of a route's longest vertical run: the run a drag moves sideways. */
export function longestVertical(points: Point[]): number {
  let best = { length: -1, x: points[0]?.x ?? 0 };
  for (let i = 1; i < points.length; i += 1) {
    const [p, q] = [points[i - 1], points[i]];
    if (p.x === q.x && Math.abs(q.y - p.y) > best.length) best = { length: Math.abs(q.y - p.y), x: p.x };
  }
  return best.x;
}
