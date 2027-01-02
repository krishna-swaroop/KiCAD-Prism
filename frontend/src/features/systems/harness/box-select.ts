/** What a box drawn over the wiring takes. */
import type { ViewHarness } from "../api";
import { takesLine, type SelectBox } from "../select-box";
import { CARD, ROW, along, curve, type Point, type WiringGeometry } from "./geometry";
import type { Strand } from "./trunks";
import { pointKey } from "./model";
import { sizeOf, type RunLine, type WiringModel } from "./system-wiring-geometry";

const STEPS = 32;
const sampleCurve = (line: [Point, Point, Point, Point]): Point[] => Array.from({ length: STEPS + 1 }, (_, i) => along(line, i / STEPS));

// Cached per geometry/line identity; any layout move creates new geometry and line objects.
const wirePointsCache = new WeakMap<WiringGeometry, Map<string, Point[]>>();
const runPointsCache = new WeakMap<RunLine, Point[]>();

function wirePoints(g: WiringGeometry, id: string, a: Point & { dir: number }, b: Point & { dir: number }): Point[] {
  let map = wirePointsCache.get(g);
  if (!map) wirePointsCache.set(g, (map = new Map()));
  let pts = map.get(id);
  if (!pts) map.set(id, (pts = sampleCurve(curve(a, b))));
  return pts;
}

function runPoints(line: RunLine): Point[] {
  let pts = runPointsCache.get(line);
  if (!pts) {
    const reach = Math.max(50, Math.abs(line.x2 - line.x1) / 2) * line.d;
    pts = sampleCurve([{ x: line.x1, y: line.y1 }, { x: line.x1 + reach, y: line.y1 }, { x: line.x2 - reach, y: line.y2 }, { x: line.x2, y: line.y2 }]);
    runPointsCache.set(line, pts);
  }
  return pts;
}

/** The wires the box takes. It touches one by its line or by the row of a pin it is on. */
export function wiresIn(harness: ViewHarness, g: WiringGeometry, strands: ReadonlyMap<string, Strand>, box: SelectBox): string[] {
  const rows = new Set(!box.touching ? [] : g.cards.flatMap((c) => (c.x > box.x + box.w || c.x + CARD < box.x ? [] : c.rows.filter((r) => r.y + ROW / 2 > box.y && r.y - ROW / 2 < box.y + box.h).map((r) => pointKey(r.point)))));
  return harness.wires.filter((w) => {
    if (rows.has(pointKey(w.a)) || rows.has(pointKey(w.b))) return true;
    const strand = strands.get(w.id);
    if (strand) return takesLine(box, strand.points);
    const [a, b] = [g.ports.get(pointKey(w.a)), g.ports.get(pointKey(w.b))];
    return !!a && !!b && takesLine(box, wirePoints(g, w.id, a, b));
  }).map((w) => w.id);
}

/** The links the box takes, whichever harness carries them there. */
export function linksIn(model: WiringModel, lines: ReadonlyMap<string, RunLine>, box: SelectBox): string[] {
  // A run counts by its middle line, so the box shrinks or grows by half its width.
  const by = box.touching ? 1 : -1;
  const inside = (run: WiringModel["runs"][number]) => {
    const line = lines.get(run.key)!;
    const half = sizeOf(run.strands.length) / 2;
    return takesLine({ ...box, y: box.y - by * half, h: box.h + 2 * by * half }, runPoints(line));
  };
  const [some, left] = [new Set<string>(), new Set<string>()];
  for (const run of model.runs) (inside(run) ? some : left).add(run.link);
  // One that goes through a patch connector is held whole only with every part of it.
  return [...some].filter((link) => box.touching || !left.has(link));
}
