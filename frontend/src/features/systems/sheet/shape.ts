/** Moving one run of a mate's or link's line by hand. */
import type { Via } from "../api";
import { GRID, PITCH, type Point } from "./geometry";

const same = (a: number, b: number) => Math.abs(a - b) < 1e-6;
const across = (a: Point, b: Point) => same(a.y, b.y);

/** The corners alone: no point half-way along a run. */
export function corners(points: readonly Point[]): Point[] {
  return points.filter((p, i) => i === 0 || i === points.length - 1
    || across(points[i - 1], p) !== across(p, points[i + 1]));
}

/** The run of a line nearest to `at`: the index of its first corner, and whether it goes across. */
export function runAt(points: readonly Point[], at: Point): { index: number; across: boolean } {
  const line = corners(points);
  const away = (i: number) => {
    const [p, q] = [line[i], line[i + 1]];
    const out = (v: number, a: number, b: number) => Math.max(Math.min(a, b) - v, 0, v - Math.max(a, b));
    return Math.hypot(out(at.x, p.x, q.x), out(at.y, p.y, q.y));
  };
  const index = line.slice(1).reduce((best, _, i) => (away(i) < away(best) ? i : best), 0);
  return { index, across: across(line[index], line[index + 1]) };
}

/** The middle of a run, on the grid and never on the corner it starts from. */
function middle(a: Point, b: Point): Via {
  const half = (from: number, to: number) => {
    const [i, j] = [Math.round(from / GRID), Math.round(to / GRID)];
    return (i + Math.sign(j - i) * Math.ceil(Math.abs(j - i) / 2)) * GRID;
  };
  return across(a, b) ? { x: half(a.x, b.x), y: a.y, along: "x" } : { x: a.x, y: half(a.y, b.y), along: "y" };
}

/**
 * What to hold on to once run `index` has moved by `by`: every run between the two pins as it then lies, and,
 * where that cannot be, the moved run alone. A run that ends on a pin leaves the pin's end where it is.
 */
export function moveRun(points: readonly Point[], index: number, by: Point): Via[][] {
  const line = corners(points);
  const flat = across(line[index], line[index + 1]);
  const shift = (p: Point): Point => (flat ? { x: p.x, y: p.y + by.y } : { x: p.x + by.x, y: p.y });
  const toward = (a: Point, b: Point): Point => ({ x: a.x + Math.sign(b.x - a.x) * PITCH, y: a.y });
  const [a, b] = [line[index], line[index + 1]];
  const first = index === 0;
  const last = index === line.length - 2;
  const [from, to] = [first ? toward(a, b) : a, last ? toward(b, a) : b];
  const moved = [...line.slice(0, index), ...(first ? [a, from] : []), shift(from), shift(to), ...(last ? [to, b] : []), ...line.slice(index + 2)];
  const vias = moved.slice(1).flatMap((q, i) => {
    const p = moved[i];
    return i > 0 && i < moved.length - 2 && !(same(p.x, q.x) && same(p.y, q.y)) ? [middle(p, q)] : [];
  });
  return [vias, [middle(shift(from), shift(to))]];
}
