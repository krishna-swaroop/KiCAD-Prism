/** What a box drawn over the wiring takes. */
import type { ViewHarness } from "../api";
import { takesLine, type SelectBox } from "../select-box";
import { CARD, ROW, along, curve, type Point, type WiringGeometry } from "./geometry";
import type { Strand } from "./trunks";
import { pointKey } from "./model";
import { sizeOf, type RunLine, type WiringModel } from "./system-wiring-geometry";

const STEPS = 32;
const takes = (box: SelectBox, line: [Point, Point, Point, Point]) => takesLine(box, Array.from({ length: STEPS + 1 }, (_, i) => along(line, i / STEPS)));

/** The wires the box takes. It touches one by its line or by the row of a pin it is on. */
export function wiresIn(harness: ViewHarness, g: WiringGeometry, strands: ReadonlyMap<string, Strand>, box: SelectBox): string[] {
  const rows = new Set(!box.touching ? [] : g.cards.flatMap((c) => (c.x > box.x + box.w || c.x + CARD < box.x ? [] : c.rows.filter((r) => r.y + ROW / 2 > box.y && r.y - ROW / 2 < box.y + box.h).map((r) => pointKey(r.point)))));
  return harness.wires.filter((w) => {
    if (rows.has(pointKey(w.a)) || rows.has(pointKey(w.b))) return true;
    const strand = strands.get(w.id);
    if (strand) return takesLine(box, strand.points);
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
