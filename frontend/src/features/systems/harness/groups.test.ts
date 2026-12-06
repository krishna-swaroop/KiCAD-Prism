import { describe, expect, it } from "vitest";

import { GROUP_HEAD, GROUP_PAD, groupAt, groupsOf } from "./groups";
import type { SchNode } from "./schematic";

const card = (end: string, occ: string, side: "left" | "right", x: number, y: number, unbound = false, path: string[] = []): SchNode => ({
  end, occ, occurrence: occ.toUpperCase(), path, title: end, conn: null, subport: null, side, housing: null, unbound, x, y, w: 200, h: 60, rows: [],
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

  it("nests a package's frames by where its ports come from", () => {
    const groups = groupsOf([card("p1", "eps", "right", 600, 100, false, ["PCU"]), card("p2", "eps", "right", 600, 200, false, ["PCU", "SOM"]),
      card("p3", "eps", "right", 600, 400, false, ["BAT"])]);
    expect(groups.map((g) => [g.key, g.depth, g.ends])).toEqual([
      ["eps:right", 0, ["p1", "p2", "p3"]], ["eps:right/PCU", 1, ["p1", "p2"]], ["eps:right/BAT", 1, ["p3"]], ["eps:right/PCU/SOM", 2, ["p2"]],
    ]);
    const [eps, pcu, , som] = groups;
    expect(som).toMatchObject({ y: 200 - GROUP_PAD - GROUP_HEAD });
    expect(pcu).toMatchObject({ y: 100 - GROUP_PAD - GROUP_HEAD, h: 160 + 2 * GROUP_PAD + GROUP_HEAD + GROUP_PAD });
    expect(eps.x).toBe(pcu.x - GROUP_PAD);
    expect(eps.y).toBe(pcu.y - GROUP_PAD - GROUP_HEAD);
    expect(groupAt(groups, { x: 620, y: som.y + 2 })?.key).toBe("eps:right/PCU/SOM");
  });
});
