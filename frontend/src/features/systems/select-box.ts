/** The box drawn to select, on any of the drawings. */
export interface Point { x: number; y: number }

/** As in KiCad: drawn to the right it takes what is wholly inside, drawn to the left whatever it touches. */
export interface SelectBox { x: number; y: number; w: number; h: number; touching: boolean }

export const boxOf = (a: Point, b: Point): SelectBox => ({ touching: b.x < a.x, x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), w: Math.abs(a.x - b.x), h: Math.abs(a.y - b.y) });

/** Whether a press adds to what is selected. */
export const adds = (event: { shiftKey: boolean; metaKey: boolean; ctrlKey: boolean }) => event.shiftKey || event.metaKey || event.ctrlKey;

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

/** Whether the box takes a line through these points. */
export function takesLine(box: SelectBox, points: readonly Point[]): boolean {
  if (box.touching) return points.some((p, i) => i > 0 && cuts(points[i - 1], p, box));
  return points.length > 0 && points.every((p) => p.x >= box.x && p.x <= box.x + box.w && p.y >= box.y && p.y <= box.y + box.h);
}

/** Whether the box takes a body. */
export function takesBody(box: SelectBox, { x, y, w, h }: { x: number; y: number; w: number; h: number }): boolean {
  if (box.touching) return x <= box.x + box.w && x + w >= box.x && y <= box.y + box.h && y + h >= box.y;
  return x >= box.x && x + w <= box.x + box.w && y >= box.y && y + h <= box.y + box.h;
}
