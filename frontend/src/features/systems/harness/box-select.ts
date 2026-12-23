/** Which wires a box drawn over the wiring takes. */
import type { ViewHarness } from "../api";
import { CARD, ROW, along, curve, type Point, type WiringGeometry } from "./geometry";
import { pointKey } from "./model";
import { sizeOf, type RunLine, type WiringModel } from "./system-wiring-geometry";

/** As in KiCad: drawn to the right it takes what is wholly inside, drawn to the left whatever it touches. */
export interface SelectBox { x: number; y: number; w: number; h: number; touching: boolean }
type Curve = [Point, Point, Point, Point];

export const boxOf = (a: Point, b: Point): SelectBox => ({ touching: b.x < a.x, x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), w: Math.abs(a.x - b.x), h: Math.abs(a.y - b.y) });

/** Whether any of the line between two points is in the box. */
function cuts(a: Point, b: Point, box: SelectBox): boolean {
  let [from, to] = [0, 1];
  for (const [start, by, low, high] of [[a.x, b.x - a.x, box.x, box.x + box.w], [a.y, b.y - a.y, box.y, box.y + box.h]]) {
    if (!by) {
      if (start < low || start > high) return false;
      continue;
    }
    const [p, q] = [(low - start) / by, (high - start) / by];
    from = Math.max(from, Math.min(p, q));
    to = Math.min(to, Math.max(p, q));
  }
  return from <= to;
}

const STEPS = 32;
export function takes(box: SelectBox, line: Curve): boolean {
  if (!box.touching) {
    return Array.from({ length: STEPS + 1 }, (_, i) => along(line, i / STEPS)).every((p) => p.x >= box.x && p.x <= box.x + box.w && p.y >= box.y && p.y <= box.y + box.h);
  }
  // The curve never leaves the hull of its four points.
  for (const [k, low, high] of [["x", box.x, box.x + box.w], ["y", box.y, box.y + box.h]] as const) {
    if (line.every((p) => p[k] < low) || line.every((p) => p[k] > high)) return false;
  }
  let last = line[0];
  for (let i = 1; i <= STEPS; i += 1) {
    const next = along(line, i / STEPS);
    if (cuts(last, next, box)) return true;
    last = next;
  }
  return false;
}

/** The wires the box takes. It touches one by its line or by the row of a pin it is on. */
export function wiresIn(harness: ViewHarness, g: WiringGeometry, box: SelectBox): string[] {
  const rows = new Set(!box.touching ? [] : g.cards.flatMap((c) => (c.x > box.x + box.w || c.x + CARD < box.x ? [] : c.rows.filter((r) => r.y + ROW / 2 > box.y && r.y - ROW / 2 < box.y + box.h).map((r) => pointKey(r.point)))));
  return harness.wires.filter((w) => {
    if (rows.has(pointKey(w.a)) || rows.has(pointKey(w.b))) return true;
    const [a, b] = [g.ports.get(pointKey(w.a)), g.ports.get(pointKey(w.b))];
    return !!a && !!b && takes(box, curve(a, b));
  }).map((w) => w.id);
}

/** The links the box takes, whichever harness carries them there. */
export function linksIn(model: WiringModel, lines: ReadonlyMap<string, RunLine>, box: SelectBox): string[] {
  // A run counts by its middle line, so the box shrinks or grows by half its width.
  const by = box.touching ? 1 : -1;
  const inside = (run: WiringModel["runs"][number]) => {
    const { x1, y1, x2, y2, d } = lines.get(run.key)!;
    const reach = Math.max(50, Math.abs(x2 - x1) / 2) * d;
    const half = sizeOf(run.strands.length) / 2;
    return takes({ ...box, y: box.y - by * half, h: box.h + 2 * by * half }, [{ x: x1, y: y1 }, { x: x1 + reach, y: y1 }, { x: x2 - reach, y: y2 }, { x: x2, y: y2 }]);
  };
  const [some, left] = [new Set<string>(), new Set<string>()];
  for (const run of model.runs) (inside(run) ? some : left).add(run.link);
  // One that goes through a patch connector is held whole only with every part of it.
  return [...some].filter((link) => box.touching || !left.has(link));
}
