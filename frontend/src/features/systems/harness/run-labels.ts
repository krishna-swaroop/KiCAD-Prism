import type { Point } from "../sheet/geometry";

/** A label written along a run: how long it is, and how far from the middle of the run it is clear of it. */
interface RunLabel { from: Point; to: Point; length: number; clear: number }
/** Where it goes: the middle of its baseline from the run's own middle line, `below` it or above. */
interface LabelSpot extends Point { below: boolean }

const HEIGHT = 12;
const HALF = HEIGHT / 2;
const ALONG = [0.5, 0.36, 0.64, 0.24, 0.76];
const CELL = 48;

interface Circle { x: number; y: number; r: number; owner: number }

const cellKey = (cx: number, cy: number) => (cx + 0x80000) * 0x100000 + (cy + 0x80000);

function insertCircle(grid: Map<number, Circle[]>, c: Circle) {
  const reach = c.r + HALF;
  const x0 = Math.floor((c.x - reach) / CELL);
  const x1 = Math.floor((c.x + reach) / CELL);
  const y0 = Math.floor((c.y - reach) / CELL);
  const y1 = Math.floor((c.y + reach) / CELL);
  for (let cx = x0; cx <= x1; cx += 1) {
    for (let cy = y0; cy <= y1; cy += 1) {
      const k = cellKey(cx, cy);
      let list = grid.get(k);
      if (!list) grid.set(k, (list = []));
      list.push(c);
    }
  }
}

function hitsGrid(grid: Map<number, Circle[]>, p: Point, ignoreOwner: number): boolean {
  const list = grid.get(cellKey(Math.floor(p.x / CELL), Math.floor(p.y / CELL)));
  if (!list) return false;
  for (let k = 0; k < list.length; k += 1) {
    const o = list[k];
    if (o.owner !== ignoreOwner && Math.hypot(o.x - p.x, o.y - p.y) < o.r + HALF) return true;
  }
  return false;
}

/** Points a label covers, close enough together that nothing it would touch falls between them. */
function covers(at: Point, way: Point, length: number): Point[] {
  const steps = Math.max(1, Math.ceil(length / HEIGHT));
  return Array.from({ length: steps + 1 }, (_, i) => { const off = (i / steps - 0.5) * length; return { x: at.x + way.x * off, y: at.y + way.y * off }; });
}

/** Another name under a label makes both unreadable; a run under it only makes it busy. */
const NAME = 4;

/** A place for every label off the others, the other runs and `taken`, or where it touches least. The shortest runs, with the least choice, go first. */
export function seatLabels(labels: readonly RunLabel[], taken: readonly { x: number; y: number; r: number }[]): LabelSpot[] {
  const fullGrid = new Map<number, Circle[]>();
  for (const o of taken) insertCircle(fullGrid, { x: o.x, y: o.y, r: o.r, owner: -1 });
  const bodyGrid = new Map<number, Circle[]>();
  for (let i = 0; i < labels.length; i += 1) {
    const l = labels[i];
    const steps = Math.max(1, Math.ceil(Math.hypot(l.to.x - l.from.x, l.to.y - l.from.y) / HEIGHT));
    const r = Math.max(2, l.clear - 9);
    const dx = l.to.x - l.from.x;
    const dy = l.to.y - l.from.y;
    for (let n = 0; n <= steps; n += 1) {
      insertCircle(bodyGrid, { x: l.from.x + (dx * n) / steps, y: l.from.y + (dy * n) / steps, r, owner: i });
    }
  }
  const spots = new Array<LabelSpot>(labels.length);
  const order = labels.map((l, i) => ({ l, i, size: Math.hypot(l.to.x - l.from.x, l.to.y - l.from.y) })).sort((p, q) => p.size - q.size);
  for (const { l, i, size } of order) {
    const sign = l.to.x < l.from.x ? -1 : 1;
    const way = size ? { x: (sign * (l.to.x - l.from.x)) / size, y: (sign * (l.to.y - l.from.y)) / size } : { x: 1, y: 0 };
    let best: { spot: LabelSpot; points: Point[]; hits: number } | null = null;
    for (const below of [false, true]) {
      for (const t of ALONG) {
        // Off the middle only where the label still lies along its own run.
        if (t !== 0.5 && Math.min(t, 1 - t) * size < l.length / 2) continue;
        const spot = { x: l.from.x + (l.to.x - l.from.x) * t, y: l.from.y + (l.to.y - l.from.y) * t, below };
        const off = (l.clear + HALF) * (below ? -1 : 1);
        const points = covers({ x: spot.x + way.y * off, y: spot.y - way.x * off }, way, l.length);
        let hits = 0;
        for (let k = 0; k < points.length; k += 1) {
          const p = points[k];
          if (hitsGrid(fullGrid, p, -2)) hits += NAME;
          else if (hitsGrid(bodyGrid, p, i)) hits += 1;
        }
        if (!best || hits < best.hits) best = { spot, points, hits };
        if (!hits) break;
      }
      if (best && !best.hits) break;
    }
    spots[i] = best!.spot;
    for (const p of best!.points) insertCircle(fullGrid, { x: p.x, y: p.y, r: HALF, owner: -1 });
  }
  return spots;
}
