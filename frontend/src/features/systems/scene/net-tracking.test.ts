import { describe, expect, it } from "vitest";

import type { SystemView } from "../api";
import { bundlesOn, emphasisSet, hexColor, systemNetOf } from "./net-tracking";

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
    expect([...bundlesOn(view, net.id)]).toEqual(["h2/b2"]);
    expect([...bundlesOn(view, "net:carrier#+5V")]).toEqual(["h2/b2", "h2/b3"]);
  });

  it("reads a palette colour", () => {
    expect(hexColor("#ff0000")).toEqual([1, 0, 0, 1]);
    expect(hexColor("red")).toBeNull();
  });
});
