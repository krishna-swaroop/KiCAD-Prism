/** Device groups (F20): a frame per occurrence and side around its connector cards. */
import type { Point, SchNode } from "./schematic";

export const GROUP_PAD = 12;
export const GROUP_HEAD = 20;

export interface SchGroup {
  key: string;
  name: string;
  ends: string[];
  x: number;
  y: number;
  w: number;
  h: number;
}

/** One frame per occurrence and side, in first-card order. */
export function groupsOf(nodes: SchNode[]): SchGroup[] {
  const members = new Map<string, SchNode[]>();
  for (const node of nodes) {
    if (node.unbound) continue;
    const key = `${node.occ}:${node.side}`;
    members.set(key, [...(members.get(key) ?? []), node]);
  }
  return [...members].map(([key, cards]) => {
    const x0 = Math.min(...cards.map((c) => c.x)) - GROUP_PAD;
    const y0 = Math.min(...cards.map((c) => c.y)) - GROUP_PAD - GROUP_HEAD;
    const x1 = Math.max(...cards.map((c) => c.x + c.w)) + GROUP_PAD;
    const y1 = Math.max(...cards.map((c) => c.y + c.h)) + GROUP_PAD;
    return { key, name: cards[0].occurrence, ends: cards.map((c) => c.end), x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
  });
}

/** The group whose header band is under `at`; the last drawn wins. */
export function groupAt(groups: SchGroup[], at: Point): SchGroup | null {
  return [...groups].reverse().find((g) => at.x >= g.x && at.x <= g.x + g.w && at.y >= g.y && at.y <= g.y + GROUP_HEAD) ?? null;
}
