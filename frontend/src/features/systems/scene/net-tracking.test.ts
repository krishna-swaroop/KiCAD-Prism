import { describe, expect, it } from "vitest";

import type { SystemView } from "../api";
import { bundlesOn, emphasisSet, hexColor, searchSystemNets, systemNetOf } from "./net-tracking";

const view = {
  nets: [
    { id: "net:fan/P1/1", name: "GND", label: "GND", pins: ["fan/P1/1"],
      nets: [{ occ: "carrier", net: "GND" }, { occ: "som", net: "GND" }] },
    { id: "net:carrier#+5V", name: "+5V", label: "+5V", pins: [], nets: [{ occ: "carrier", net: "+5V" }] },
  ],
  harnesses: [{ id: "h2", wires: [{ id: "w1", net: "net:fan/P1/1" }, { id: "w2", net: "net:carrier#+5V" }],
    bundles: [{ id: "b2", wires: ["w1", "w2"] }, { id: "b3", wires: ["w2"] }] }],
} as unknown as SystemView;

describe("net tracking", () => {
  it("finds the system net a board net is on, across boards", () => {
    expect(systemNetOf(view, "som", "GND")?.id).toBe("net:fan/P1/1");
    expect(systemNetOf(view, "som", "+5V")).toBeNull();
  });

  it("lights the net on every drawn board and the bundles carrying it", () => {
    const net = systemNetOf(view, "som", "GND")!;
    expect(emphasisSet(net, (occ) => (occ === "som" ? null : `${occ}-body`))).toEqual({
      key: "net:fan/P1/1", members: [{ occurrence: "carrier-body", net: "GND" }] });
    expect(emphasisSet(net, (occ) => (occ === "som" ? ["som/a", "som/b"] : ["carrier/main"]))).toEqual({
      key: "net:fan/P1/1",
      members: [
        { occurrence: "carrier/main", net: "GND" },
        { occurrence: "som/a", net: "GND" },
        { occurrence: "som/b", net: "GND" },
      ],
    });
    expect([...bundlesOn(view, net.id)]).toEqual(["h2/b2"]);
    expect([...bundlesOn(view, "net:carrier#+5V")]).toEqual(["h2/b2", "h2/b3"]);
  });

  it("reads a palette colour", () => {
    expect(hexColor("#ff0000")).toEqual([1, 0, 0, 1]);
    expect(hexColor("red")).toBeNull();
  });
});

describe("net search", () => {
  it("finds system nets by any board's name, exact first, with their boards and wires", () => {
    const hits = searchSystemNets(view, "gnd");
    expect(hits.map((h) => h.id)).toEqual(["net:fan/P1/1"]);
    expect(hits[0].subtitle).toBe("carrier · som · 1 wire");
    expect(searchSystemNets(view, "+5").map((h) => h.title)).toEqual(["+5V"]);
    expect(searchSystemNets(view, "  ")).toEqual([]);
  });
});
