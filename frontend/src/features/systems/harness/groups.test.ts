import { describe, expect, it } from "vitest";

import { GROUP_HEAD, GROUP_PAD, groupAt, groupsOf } from "./groups";
import type { SchNode } from "./schematic";

const card = (end: string, occ: string, side: "left" | "right", x: number, y: number, unbound = false): SchNode => ({
  end, occ, occurrence: occ.toUpperCase(), title: end, subport: null, side, housing: null, unbound, x, y, w: 200, h: 60, rows: [],
});

describe("device groups", () => {
  const nodes = [card("e1", "obc", "left", 100, 100), card("e2", "eps", "right", 600, 100),
    card("e3", "obc", "left", 100, 200), card("e4", "obc", "right", 600, 300), card("e5", "obc", "left", 0, 0, true)];

  it("frames each occurrence's bound cards per side", () => {
    const groups = groupsOf(nodes);
    expect(groups.map((g) => [g.key, g.ends])).toEqual([["obc:left", ["e1", "e3"]], ["eps:right", ["e2"]], ["obc:right", ["e4"]]]);
    expect(groups[0]).toMatchObject({
      name: "OBC", x: 100 - GROUP_PAD, y: 100 - GROUP_PAD - GROUP_HEAD, w: 200 + 2 * GROUP_PAD, h: 160 + 2 * GROUP_PAD + GROUP_HEAD,
    });
  });

  it("takes hold only by the header band", () => {
    const groups = groupsOf(nodes);
    expect(groupAt(groups, { x: 120, y: 100 - GROUP_PAD - 5 })?.key).toBe("obc:left");
    expect(groupAt(groups, { x: 120, y: 150 })).toBeNull();
  });
});
