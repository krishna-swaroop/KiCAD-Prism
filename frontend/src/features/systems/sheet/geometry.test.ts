import { describe, expect, it } from "vitest";

import type { SystemView, ViewConnection, ViewOccurrence } from "../api";
import { itemAt, pinAt, route, sheetGeometry } from "./geometry";

function occurrence(id: string, connectors: string[], kind: ViewOccurrence["kind"] = "board"): ViewOccurrence {
  return {
    id, name: id.toUpperCase(), kind, status: "ready",
    source: kind === "package" ? { systemId: "s", release: 2 } : { projectId: id, commit: "0123456789abcdef" },
    connectors: connectors.map((name) => ({ name, mpn: null, mount: name.startsWith("C") ? "cable" : "board", pinCount: 4, part: null, pins: [] })),
  };
}

function mate(id: string, a: [string, string], b: [string, string], status = "mapped"): ViewConnection {
  return { id, kind: "b2b", a: { occ: a[0], conn: a[1] }, b: { occ: b[0], conn: b[1] }, status, basis: "catalog-pair", pair: null, pins: [], unpaired: [] };
}

function view(occurrences: ViewOccurrence[], connections: ViewConnection[] = [], findings: SystemView["findings"] = []): SystemView {
  return { systemId: "s", revision: 1, status: "ready", retryAfterSeconds: null, occurrences, connections, findings, counts: {} };
}

const layout = { obc: { x: 25.4, y: 50.8 }, eps: { x: 127, y: 76.2 } };

describe("sheetGeometry", () => {
  it("puts a mated connector on the side facing its partner and alternates the rest", () => {
    const g = sheetGeometry({ layout }, view([occurrence("obc", ["J1", "J2", "J3"]), occurrence("eps", ["J1"])],
      [mate("m1", ["eps", "J1"], ["obc", "J3"])]));
    const sides = Object.fromEntries(g.items[0].pins.map((p) => [p.conn, p.side]));
    expect(sides).toEqual({ J1: "right", J2: "left", J3: "right" });
    expect(g.items[1].pins[0].side).toBe("left");
    const obc = g.items[0];
    expect(obc.kind).toBe("symbol");
    expect(obc.value).toBe("obc @ 0123456");
    expect(obc.pins.find((p) => p.conn === "J3")?.end.x).toBeCloseTo(obc.x + obc.w + 2.54);
  });

  it("draws a package as a sheet whose pins sit on its edge", () => {
    const g = sheetGeometry({ layout: { pkg: { x: 10, y: 10 } } }, view([occurrence("pkg", ["PWR"], "package")]));
    expect(g.items[0].kind).toBe("sheet");
    expect(g.items[0].value).toBe("release 2");
    expect(g.items[0].pins[0].end.x).toBe(g.items[0].x + g.items[0].w);
  });

  it("routes a mate orthogonally with its mark on the longest run", () => {
    const g = sheetGeometry({ layout }, view([occurrence("obc", ["J1"]), occurrence("eps", ["J1"])], [mate("m1", ["obc", "J1"], ["eps", "J1"])]));
    const wire = g.wires[0];
    for (let i = 1; i < wire.points.length; i += 1) {
      const [p, q] = [wire.points[i - 1], wire.points[i]];
      expect(p.x === q.x || p.y === q.y).toBe(true);
    }
    expect(wire.points[0]).toEqual(g.items[0].pins[0].end);
    expect(wire.points.at(-1)).toEqual(g.items[1].pins[0].end);
    expect([wire.points[0].y, wire.points.at(-1)!.y]).toContain(wire.mark.y);
  });

  it("marks the worst unaccepted error or warning per item, never info", () => {
    const finding = (key: string, severity: "error" | "warning" | "info", items: string[], accepted: unknown = null) =>
      ({ key, code: key, severity, message: key, items, accepted });
    const g = sheetGeometry({ layout }, view([occurrence("obc", ["J1"]), occurrence("eps", ["J1"])], [mate("m1", ["obc", "J1"], ["eps", "J1"], "unmapped")], [
      finding("a", "warning", ["obc"]), finding("b", "error", ["obc"]), finding("c", "info", ["eps"]),
      finding("d", "error", ["m1"], { note: "ok" }), finding("e", "warning", ["m1"]),
    ]));
    expect(g.markers.map((m) => [m.item, m.severity])).toEqual([["obc", "error"], ["m1", "warning"]]);
  });

  it("places unplaced occurrences on a grid and grows the page to hold everything", () => {
    const g = sheetGeometry({}, view([occurrence("a", []), occurrence("b", [])]));
    expect(g.items[0].x).not.toBe(g.items[1].x);
    expect(g.page).toEqual({ w: 420, h: 297 });
    const far = sheetGeometry({ layout: { a: { x: 600, y: 400 } } }, view([occurrence("a", [])]));
    expect(far.page.w).toBeGreaterThan(600);
    expect(far.page.h).toBeGreaterThan(400);
  });
});

describe("hit tests", () => {
  const g = sheetGeometry({ layout }, view([occurrence("obc", ["J1", "C2"]), occurrence("eps", ["J1"])], [mate("m1", ["obc", "J1"], ["eps", "J1"])]));

  it("finds the pin under a point and the item or wire under it", () => {
    const pin = g.items[0].pins[0];
    expect(pinAt(g, { x: pin.end.x + 0.5, y: pin.end.y })?.conn).toBe("J1");
    expect(pinAt(g, { x: pin.end.x + 5, y: pin.end.y })).toBeNull();
    expect(itemAt(g, { x: g.items[0].x + 1, y: g.items[0].y + 1 })).toBe("obc");
    expect(itemAt(g, g.wires[0].mark)).toBe("m1");
    expect(itemAt(g, { x: 400, y: 280 })).toBeNull();
  });

  it("carries the mount so the Mate tool can refuse a cable connector", () => {
    expect(g.items[0].pins.find((p) => p.conn === "C2")?.mount).toBe("cable");
  });

  it("routes a wire in progress to the cursor", () => {
    const points = route({ end: { x: 0, y: 0 }, side: "right" }, { end: { x: 20, y: 10 }, side: "left" });
    expect(points[0]).toEqual({ x: 0, y: 0 });
    expect(points.at(-1)).toEqual({ x: 20, y: 10 });
  });
});
