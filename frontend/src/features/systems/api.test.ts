import { describe, expect, it } from "vitest";

import { freeName, newOccurrenceId, placeOps, snap, usedIds } from "./api";

describe("system ids and placing", () => {
  it("makes an unused id from the name and never reuses a retired one", () => {
    const used = usedIds({
      occurrences: [{ id: "obc", name: "OBC", kind: "board", source: {} }],
      connections: [{ id: "obc-2", kind: "b2b", a: { occ: "obc", conn: "J1" }, b: { occ: "x", conn: "J1" } }],
      retiredIds: ["obc-3"],
    });
    expect(newOccurrenceId("OBC", used)).toBe("obc-4");
    expect(newOccurrenceId("2x Power  Module!", new Set())).toBe("x-power-module");
    expect(newOccurrenceId("123", new Set())).toBe("item");
  });

  it("places on KiCad's 50 mil grid", () => {
    expect(snap(10)).toBe(10.16);
    const ops = placeOps({ kind: "package", name: "P", detail: null, source: { systemId: "s", release: 1 } }, "p",
      { x: 10, y: 0.4 });
    expect(ops).toEqual([
      { op: "add-occurrence", id: "p", name: "P", kind: "package", source: { systemId: "s", release: 1 } },
      { op: "set-layout", items: { p: { x: 10.16, y: 0 } } },
    ]);
  });

  it("numbers a copy's name", () => {
    expect(freeName("OBC", [])).toBe("OBC");
    expect(freeName("OBC", ["OBC", "OBC 2"])).toBe("OBC 3");
    expect(freeName("OBC 2", ["OBC", "OBC 2"])).toBe("OBC 3");
    const [add] = placeOps({ kind: "package", name: "P", detail: null, source: { systemId: "s", release: 1 } }, "p-2",
      { x: 0, y: 0 }, ["P"]);
    expect(add.name).toBe("P 2");
  });
});
