import type { Point } from "../sheet/geometry";

/** A label written along a run: how long it is, and how far from the middle of the run it is clear of it. */
export interface RunLabel { from: Point; to: Point; length: number; clear: number }
/** Where it goes: the middle of its baseline from the run's own middle line, `below` it or above. */
export interface LabelSpot extends Point { below: boolean }

const HEIGHT = 12;
const ALONG = [0.5, 0.36, 0.64, 0.24, 0.76];

/** Points a label covers, close enough together that nothing it would touch falls between them. */
function covers(at: Point, way: Point, length: number): Point[] {
  const steps = Math.max(1, Math.ceil(length / HEIGHT));
  return Array.from({ length: steps + 1 }, (_, i) => { const off = (i / steps - 0.5) * length; return { x: at.x + way.x * off, y: at.y + way.y * off }; });
}

/** The other runs a label could lie on, as points along them. */
const bodies = (labels: readonly RunLabel[], own: number) => labels.flatMap((l, i) => {
  if (i === own) return [];
  const steps = Math.max(1, Math.ceil(Math.hypot(l.to.x - l.from.x, l.to.y - l.from.y) / HEIGHT));
  return Array.from({ length: steps + 1 }, (_, n) => ({ x: l.from.x + ((l.to.x - l.from.x) * n) / steps, y: l.from.y + ((l.to.y - l.from.y) * n) / steps, r: Math.max(2, l.clear - 9) }));
});

/** Another name under a label makes both unreadable; a run under it only makes it busy. */
const NAME = 4;

/** A place for every label off the others, the other runs and `taken`, or where it touches least. The shortest runs, with the least choice, go first. */
export function seatLabels(labels: readonly RunLabel[], taken: readonly { x: number; y: number; r: number }[]): LabelSpot[] {
  const full: { x: number; y: number; r: number }[] = [...taken];
  const spots = new Array<LabelSpot>(labels.length);
  const order = labels.map((l, i) => ({ l, i, size: Math.hypot(l.to.x - l.from.x, l.to.y - l.from.y) })).sort((p, q) => p.size - q.size);
  for (const { l, i, size } of order) {
    const sign = l.to.x < l.from.x ? -1 : 1;
    const way = size ? { x: (sign * (l.to.x - l.from.x)) / size, y: (sign * (l.to.y - l.from.y)) / size } : { x: 1, y: 0 };
    const others = bodies(labels, i);
    const on = (p: Point, list: readonly { x: number; y: number; r: number }[]) => list.some((o) => Math.hypot(o.x - p.x, o.y - p.y) < o.r + HEIGHT / 2);
    let best: { spot: LabelSpot; points: Point[]; hits: number } | null = null;
    for (const below of [false, true]) {
      for (const t of ALONG) {
        // Off the middle only where the label still lies along its own run.
        if (t !== 0.5 && Math.min(t, 1 - t) * size < l.length / 2) continue;
        const spot = { x: l.from.x + (l.to.x - l.from.x) * t, y: l.from.y + (l.to.y - l.from.y) * t, below };
        const off = (l.clear + HEIGHT / 2) * (below ? -1 : 1);
        const points = covers({ x: spot.x + way.y * off, y: spot.y - way.x * off }, way, l.length);
        const hits = points.reduce((sum, p) => sum + (on(p, full) ? NAME : on(p, others) ? 1 : 0), 0);
        if (!best || hits < best.hits) best = { spot, points, hits };
        if (!hits) break;
      }
      if (best && !best.hits) break;
    }
    spots[i] = best!.spot;
    full.push(...best!.points.map((p) => ({ ...p, r: HEIGHT / 2 })));
  }
  return spots;
}
