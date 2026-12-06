/** Device groups (F20): a frame per occurrence and side around its connector cards, nested by the system hierarchy. */
import type { Point, SchNode } from "./schematic";

export const GROUP_PAD = 12;
export const GROUP_HEAD = 20;

export interface SchGroup {
  key: string;
  name: string;
  /** Every card inside, nested frames' included: they move together. */
  ends: string[];
  /** 0 for an occurrence's frame, 1… for the packages' inner occurrences. */
  depth: number;
  x: number;
  y: number;
  w: number;
  h: number;
}

interface Box { x0: number; y0: number; x1: number; y1: number }

/**
 * One frame per occurrence and side, then one inside it per inner occurrence a nested
 * package's ports come from, in first-card order; outer frames first, so inner ones draw on top.
 */
export function groupsOf(nodes: SchNode[]): SchGroup[] {
  const frames = new Map<string, { name: string; depth: number; ends: string[]; cards: SchNode[]; parent: string | null }>();
  for (const node of nodes) {
    if (node.unbound) continue;
    let parent: string | null = null;
    const names = [node.occurrence, ...(node.path ?? [])];
    names.forEach((name, depth) => {
      const key = depth ? `${parent}/${name}` : `${node.occ}:${node.side}`;
      const frame = frames.get(key) ?? { name, depth, ends: [], cards: [], parent };
      frame.ends.push(node.end);
      if (depth === names.length - 1) frame.cards.push(node);
      frames.set(key, frame);
      parent = key;
    });
  }
  // Inner frames first, so each outer box wraps its finished children.
  const boxes = new Map<string, Box>();
  const order = [...frames.keys()];
  for (const key of [...order].sort((a, b) => frames.get(b)!.depth - frames.get(a)!.depth)) {
    const frame = frames.get(key)!;
    const parts: Box[] = [
      ...frame.cards.map((c) => ({ x0: c.x, y0: c.y, x1: c.x + c.w, y1: c.y + c.h })),
      ...order.flatMap((k) => (frames.get(k)?.parent === key ? [boxes.get(k)!] : [])),
    ];
    boxes.set(key, {
      x0: Math.min(...parts.map((b) => b.x0)) - GROUP_PAD,
      y0: Math.min(...parts.map((b) => b.y0)) - GROUP_PAD - GROUP_HEAD,
      x1: Math.max(...parts.map((b) => b.x1)) + GROUP_PAD,
      y1: Math.max(...parts.map((b) => b.y1)) + GROUP_PAD,
    });
  }
  return order
    .map((key) => {
      const { name, depth, ends } = frames.get(key)!;
      const b = boxes.get(key)!;
      return { key, name, ends, depth, x: b.x0, y: b.y0, w: b.x1 - b.x0, h: b.y1 - b.y0 };
    })
    .sort((a, b) => a.depth - b.depth);
}

/** The group whose header band is under `at`; the last drawn (innermost) wins. */
export function groupAt(groups: SchGroup[], at: Point): SchGroup | null {
  return [...groups].reverse().find((g) => at.x >= g.x && at.x <= g.x + g.w && at.y >= g.y && at.y <= g.y + GROUP_HEAD) ?? null;
}
