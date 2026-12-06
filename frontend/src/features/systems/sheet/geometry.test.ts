import { describe, expect, it } from "vitest";

import { resizeOps, type SystemView, type ViewConnection, type ViewOccurrence } from "../api";
import { annotationAt, entryAt, itemAt, laneRoutes, pinAt, resizeAt, route, sheetGeometry, wireHandleAt } from "./geometry";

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

  it("keeps a mate's turn and mark where the author dragged them, and finds both handles", () => {
    const shaped = { ...layout, m1: { turnX: 101.6, mark: { x: 40, y: 0 } } };
    const g = sheetGeometry({ layout: shaped }, view([occurrence("obc", ["J1"]), occurrence("eps", ["J1"])], [mate("m1", ["obc", "J1"], ["eps", "J1"])]));
    const wire = g.wires[0];
    expect(wire.turnX).toBe(101.6);
    expect(wire.points.filter((p) => p.x === 101.6)).toHaveLength(2);
    // The mark snaps onto the wire nearest where it was dropped.
    expect(wire.points[1].y).toBe(wire.mark.y);
    expect(wireHandleAt(g, wire.mark)).toEqual({ id: "m1", part: "mark" });
    const [p, q] = wire.points.filter((pt) => pt.x === 101.6);
    expect(wireHandleAt(g, { x: 101.6, y: (p.y + q.y) / 2 })).toEqual({ id: "m1", part: "turn" });
  });

  it("routes other mates clear of a turn the author placed", () => {
    const pair = (y1: number, y2: number) => [
      { end: { x: 0, y: y1 }, side: "right" as const }, { end: { x: 100, y: y2 }, side: "left" as const },
    ] as [{ end: { x: number; y: number }; side: "right" }, { end: { x: number; y: number }; side: "left" }];
    const [placed, other] = laneRoutes([pair(80, 20), pair(82.54, 22.54)], [53.34, undefined]);
    expect(placed.turnX).toBe(53.34);
    expect(Math.abs(other.turnX - 53.34)).toBeGreaterThanOrEqual(2.54 - 1e-9);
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

  it("marks a harness block for its ports' findings (an unbound port)", () => {
    const harnesses = [{ id: "h1", name: "H1", ends: [{ id: "e1" }, { id: "e2" }], nodes: [], bundles: [], wires: [] }];
    const g = sheetGeometry({ layout: { ...layout, h1: { x: 76.2, y: 50.8 } }, harnesses },
      view([occurrence("obc", ["J1"])], [], [
        { key: "u", code: "harness.end-unbound", severity: "warning", message: "u", items: ["h1/e1"], accepted: null },
      ]));
    expect(g.markers.map((m) => [m.item, m.severity])).toEqual([["h1", "warning"]]);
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

  it("gives parallel mates their own vertical runs, never one shared line", () => {
    const pair = (y1: number, y2: number) => [
      { end: { x: 0, y: y1 }, side: "right" as const }, { end: { x: 100, y: y2 }, side: "left" as const },
    ] as [{ end: { x: number; y: number }; side: "right" }, { end: { x: number; y: number }; side: "left" }];
    const routes = laneRoutes([pair(80, 20), pair(82.54, 22.54), pair(85.08, 25.08)]).map((r) => r.points);
    const verticals = routes.map((points) => {
      const i = points.findIndex((p, k) => k > 0 && p.x === points[k - 1].x && p.y !== points[k - 1].y);
      return { x: points[i].x, lo: Math.min(points[i].y, points[i - 1].y), hi: Math.max(points[i].y, points[i - 1].y) };
    });
    expect(new Set(verticals.map((v) => v.x)).size).toBe(3);
    for (const [i, u] of verticals.entries()) {
      for (const v of verticals.slice(i + 1)) expect(Math.abs(u.x - v.x)).toBeGreaterThanOrEqual(2.54 - 1e-9);
    }
    expect(routes.every((points) => points[0].x === 0 && points.at(-1)!.x === 100)).toBe(true);
  });
});

describe("unfold, groups and hierarchical labels", () => {
  const pins = ["1", "2", "3", "10"].map((number) => ({ number, name: null, type: null, net: `/Power/N${number}` }));
  const board: ViewOccurrence = {
    id: "obc", name: "OBC", kind: "board", status: "ready", source: { projectId: "obc", commit: "0123456789abcdef" },
    connectors: [{ name: "J1", mpn: null, mount: "board", pinCount: 4, part: null, pins }],
  };
  const document = {
    layout: { obc: { x: 25.4, y: 50.8, unfolded: ["J1"] } },
    subports: [{ id: "sp1", occ: "obc", conn: "J1", name: "PWR", pins: ["2", "3"] }],
    exports: [{ id: "x1", name: "POWER", end: { occ: "obc", conn: "J1", subport: "sp1" } }],
  };

  it("draws an unfolded connector as a bus with one entry per pin in the view's pin order with short net labels", () => {
    const folded = sheetGeometry({ layout: { obc: { x: 25.4, y: 50.8 } } }, view([board]));
    const g = sheetGeometry(document, view([board]));
    expect(folded.buses).toEqual([]);
    expect(g.items[0].h).toBeGreaterThan(folded.items[0].h);
    const bus = g.buses[0];
    expect(bus.entries.map((e) => e.pin)).toEqual(["1", "2", "3", "10"]);
    expect(bus.entries.map((e) => e.label)).toEqual(["N1", "N2", "N3", "N10"]);
    expect(bus.trunk[0]).toEqual(g.items[0].pins[0].end);
    expect(bus.trunk.at(-1)!.x).toBe(bus.trunk[1].x);
  });

  it("hangs each sub-port in its own column beside the labels, ticked only on its members", () => {
    const g = sheetGeometry({ ...document, subports: [...document.subports, { id: "sp2", occ: "obc", conn: "J1", name: "RET", pins: ["1", "10"] }] },
      view([board]));
    const rows = Object.fromEntries(g.buses[0].entries.map((e) => [e.pin, e]));
    const pwr = g.groups.find((x) => x.id === "sp1")!;
    const ret = g.groups.find((x) => x.id === "sp2")!;
    expect(pwr.column!.ticks.map((t) => t.y)).toEqual([rows["2"].y, rows["3"].y]);
    expect(ret.column!.ticks.map((t) => t.y)).toEqual([rows["1"].y, rows["10"].y]);
    expect(rows["2"].subport).toBe("sp1");
    expect(rows["2"].colour).toBe(pwr.colour);
    // The shorter span sits nearer the labels, so the interleaved one never crosses it.
    expect(pwr.column!.x).toBeLessThan(ret.column!.x);
    expect(pwr.column!.x).toBeGreaterThan(Math.max(...g.buses[0].entries.map((e) => e.outer)));
    expect(pwr.at.y).toBe(rows["2"].y);
    expect(pwr.at.x).toBe(ret.at.x);
    expect(g.labels[0].at).toEqual(pwr.tip);
  });

  it("folds a sub-port to one tag at its first pin and keeps every ungrouped pin", () => {
    const g = sheetGeometry({ ...document, layout: { obc: { x: 25.4, y: 50.8 } } }, view([board]));
    const [bus] = g.buses;
    expect(bus.open).toBe(false);
    expect(bus.entries.map((e) => e.pin)).toEqual(["1", "10"]);
    const [pwr] = g.groups;
    expect(pwr.column).toBeNull();
    expect(pwr.count).toBe(2);
    // Pin order: 1, then PWR in pin 2's place, then 10.
    expect(bus.entries[0].y).toBeLessThan(pwr.at.y);
    expect(pwr.at.y).toBeLessThan(bus.entries[1].y);
    expect(pwr.tip.x).toBeGreaterThan(pwr.at.x);
  });

  it("opens a connector named in the options without touching the layout", () => {
    const g = sheetGeometry({ ...document, layout: { obc: { x: 25.4, y: 50.8 } } }, view([board]), { open: new Set(["obc/J1"]) });
    expect(g.buses[0].open).toBe(true);
    expect(g.buses[0].entries.map((e) => e.pin)).toEqual(["1", "2", "3", "10"]);
  });

  it("puts a connector's export on its pin end when it is folded", () => {
    const g = sheetGeometry({ layout: { obc: { x: 25.4, y: 50.8 } }, exports: [{ id: "x1", name: "J1", end: { occ: "obc", conn: "J1" } }] }, view([board]));
    expect(g.labels[0].at).toEqual(g.items[0].pins[0].end);
  });

  it("finds the entry, the sub-port and the label under a point", () => {
    const g = sheetGeometry(document, view([board]));
    const entry = g.buses[0].entries[2];
    expect(entryAt(g, { x: entry.labelAt.x, y: entry.y })).toEqual({ occ: "obc", conn: "J1", pin: "3", subport: "sp1" });
    const group = g.groups[0];
    expect(annotationAt(g, { x: group.at.x + 0.5, y: group.at.y })).toBe("sp1");
    expect(annotationAt(g, { x: group.column!.x, y: group.column!.bottom })).toBe("sp1");
    const label = g.labels[0];
    expect(annotationAt(g, { x: label.at.x + 1, y: label.at.y })).toBe("x1");
    expect(entryAt(g, { x: 0, y: 0 })).toBeNull();
  });
});

describe("routing round bodies", () => {
  it("takes a mate round a symbol that sits between its ends", () => {
    const g = sheetGeometry({ layout: { obc: { x: 25.4, y: 50.8 }, mid: { x: 76.2, y: 45.72 }, eps: { x: 127, y: 50.8 } } },
      view([occurrence("obc", ["J1"]), occurrence("mid", []), occurrence("eps", ["J1"])], [mate("m1", ["obc", "J1"], ["eps", "J1"])]));
    const mid = g.items.find((i) => i.id === "mid")!;
    const [wire] = g.wires;
    const inside = (p: { x: number; y: number }) => p.x > mid.x && p.x < mid.x + mid.w && p.y > mid.y && p.y < mid.y + mid.h;
    for (let k = 1; k < wire.points.length; k += 1) {
      const [p, q] = [wire.points[k - 1], wire.points[k]];
      for (let t = 0; t <= 1; t += 0.05) expect(inside({ x: p.x + (q.x - p.x) * t, y: p.y + (q.y - p.y) * t })).toBe(false);
    }
    expect(wire.points[0]).toEqual(g.items[0].pins[0].end);
    expect(wire.points.at(-1)).toEqual(g.items[2].pins[0].end);
  });
});

describe("far ends", () => {
  it("routes round a body taller than the first search window", () => {
    const g = sheetGeometry({ layout: { obc: { x: 25.4, y: 50.8 }, mid: { x: 76.2, y: 0 }, eps: { x: 152.4, y: 50.8 } } },
      view([occurrence("obc", ["J1"]), occurrence("mid", Array.from({ length: 96 }, (_, i) => `P${i + 1}`)), occurrence("eps", ["J1"])],
        [mate("m1", ["obc", "J1"], ["eps", "J1"])]));
    const [wire] = g.wires;
    expect(wire.blocked).toBeFalsy();
    const mid = g.items.find((i) => i.id === "mid")!;
    const inside = (p: { x: number; y: number }) => p.x > mid.x && p.x < mid.x + mid.w && p.y > mid.y && p.y < mid.y + mid.h;
    for (let k = 1; k < wire.points.length; k += 1) {
      const [p, q] = [wire.points[k - 1], wire.points[k]];
      for (let t = 0; t <= 1; t += 0.02) expect(inside({ x: p.x + (q.x - p.x) * t, y: p.y + (q.y - p.y) * t })).toBe(false);
    }
  });
});

describe("suggested mates", () => {
  it("draws a suggestion as a ghost wire between the pin ends and hit-tests it by key", () => {
    const suggestion = { key: "sug:eps/J1~obc/J1", a: { occ: "eps", conn: "J1" }, b: { occ: "obc", conn: "J1" },
      basis: "catalog-pair" as const, group: 1, ambiguous: false, complete: true };
    const g = sheetGeometry({ layout }, { ...view([occurrence("obc", ["J1"]), occurrence("eps", ["J1"])]), suggestions: [suggestion] });
    const [ghost] = g.ghosts;
    expect(ghost.key).toBe(suggestion.key);
    expect(ghost.points[0]).toEqual(g.items[1].pins[0].end);
    expect(ghost.points.at(-1)).toEqual(g.items[0].pins[0].end);
    expect(g.wires).toEqual([]);
    expect(itemAt(g, ghost.mark)).toBe(suggestion.key);
  });
});

describe("harness blocks", () => {
  const harness = (ends: { id: string; occ?: string; conn?: string; subport?: string; side?: "left" | "right" }[]) => ({
    id: "h1", name: "H1", ends, nodes: [], bundles: [], wires: [],
  });
  const boards = [occurrence("obc", ["J1"]), occurrence("eps", ["J1"])];

  it("draws a block with its ports on the stored or default side and a plus under each side", () => {
    const g = sheetGeometry({ layout: { ...layout, h1: { x: 76.2, y: 25.4 } }, harnesses: [harness([{ id: "e1" }, { id: "e2" }, { id: "e3", side: "left" }])] },
      view(boards));
    const block = g.blocks[0];
    expect(block.ports.map((p) => [p.end, p.side, p.bound])).toEqual([["e1", "left", false], ["e3", "left", false], ["e2", "right", false]]);
    expect(block.ports[0].at).toEqual({ x: 76.2, y: 25.4 + 2.54 });
    expect(block.plus.map((p) => p.at.y)).toEqual([25.4 + 3 * 2.54, 25.4 + 2 * 2.54]);
    expect(itemAt(g, { x: 80, y: 28 })).toBe("h1");
    expect(g.links).toHaveLength(0);
  });

  it("links a bound port from its pin and follows the block when it moves", () => {
    const doc = (x: number) => ({
      layout: { ...layout, h1: { x, y: 25.4 } },
      harnesses: [harness([{ id: "e1", occ: "obc", conn: "J1" }, { id: "e2", occ: "eps", conn: "J1" }])],
    });
    const before = sheetGeometry(doc(76.2), view(boards));
    const pin = before.items[0].pins[0];
    expect(before.links.map((l) => l.id)).toEqual(["h1/e1", "h1/e2"]);
    expect(before.links[0].points[0]).toEqual(pin.end);
    expect(before.links[0].points.at(-1)).toEqual(before.blocks[0].ports[0].at);
    const after = sheetGeometry(doc(101.6), view(boards));
    expect(after.links[0].points.at(-1)).toEqual(after.blocks[0].ports[0].at);
    expect(after.links[0].points[0]).toEqual(pin.end);
    for (const link of after.links) {
      for (let i = 1; i < link.points.length; i += 1) {
        const [p, q] = [link.points[i - 1], link.points[i]];
        expect(p.x === q.x || p.y === q.y).toBe(true);
      }
    }
  });

  it("faces each port with no stored side towards what it binds, and seats an unplaced block between its ends", () => {
    // eps's pin sits left of obc's: the default (first left) would wrap e1 round the block.
    const g = sheetGeometry({
      layout: { obc: { x: 127, y: 50.8 }, eps: { x: 25.4, y: 50.8 } },
      harnesses: [harness([{ id: "e1", occ: "obc", conn: "J1" }, { id: "e2", occ: "eps", conn: "J1" }])],
    }, view(boards));
    const block = g.blocks[0];
    expect(Object.fromEntries(block.ports.map((p) => [p.end, p.side]))).toEqual({ e1: "right", e2: "left" });
    const [obc, eps] = g.items;
    const ends = [obc, eps].map((i) => i.pins[0].end.x);
    expect(block.x).toBeGreaterThan(Math.min(...ends));
    expect(block.x + block.w).toBeLessThan(Math.max(...ends));
    for (const item of g.items) {
      const apart = block.x + block.w <= item.x || item.x + item.w <= block.x || block.y + block.h <= item.y || item.y + item.h <= block.y;
      expect(apart).toBe(true);
    }
    expect(g.links.every((l) => !l.blocked)).toBe(true);
  });

  it("keeps a block the author placed where it is", () => {
    const g = sheetGeometry({
      layout: { obc: { x: 127, y: 50.8 }, eps: { x: 25.4, y: 50.8 }, h1: { x: 200, y: 100 } },
      harnesses: [harness([{ id: "e1", occ: "obc", conn: "J1" }, { id: "e2", occ: "eps", conn: "J1" }])],
    }, view(boards));
    expect([g.blocks[0].x, g.blocks[0].y]).toEqual([200, 100]);
    expect(g.blocks[0].ports.every((p) => p.side === "left")).toBe(true);
  });

  it("keeps a link's dragged turn and starts it at the export label when the binding is exported", () => {
    const g = sheetGeometry({
      layout: { ...layout, h1: { x: 76.2, y: 25.4 }, "h1/e1": { turnX: 63.5 } },
      exports: [{ id: "x1", name: "BUS", end: { occ: "obc", conn: "J1" } }],
      harnesses: [harness([{ id: "e1", occ: "obc", conn: "J1" }])],
    }, view(boards));
    const label = g.labels[0];
    expect(g.links[0].points[0]).toEqual({ x: label.at.x + label.w, y: label.at.y });
    expect(g.links[0].turnX).toBe(63.5);
    expect(wireHandleAt(g, { x: 63.5, y: (g.links[0].points[0].y + g.links[0].points.at(-1)!.y) / 2 })?.id).toBe("h1/e1");
  });

  it("draws a resized block at its stored size, never smaller than its ports need, and finds its corner", () => {
    const at = { x: 76.2, y: 25.4 };
    const ends = [{ id: "e1", occ: "obc", conn: "J1" }, { id: "e2", occ: "eps", conn: "J1" }];
    const auto = sheetGeometry({ layout: { ...layout, h1: at }, harnesses: [harness(ends)] }, view(boards)).blocks[0];
    const big = sheetGeometry({ layout: { ...layout, h1: { ...at, w: 50.8, h: 30.48 } }, harnesses: [harness(ends)] }, view(boards)).blocks[0];
    expect([big.w, big.h]).toEqual([50.8, 30.48]);
    expect(big.ports.filter((p) => p.side === "right").every((p) => p.at.x === big.x + 50.8)).toBe(true);
    const small = sheetGeometry({ layout: { ...layout, h1: { ...at, w: 1.27, h: 1.27 } }, harnesses: [harness(ends)] }, view(boards)).blocks[0];
    expect([small.w, small.h]).toEqual([auto.w, auto.h]);
    const g = sheetGeometry({ layout: { ...layout, h1: { ...at, w: 50.8, h: 30.48 } }, harnesses: [harness(ends)] }, view(boards));
    expect(resizeAt(g, { x: big.x + big.w + 0.5, y: big.y + big.h - 0.5 })?.id).toBe("h1");
    expect(resizeAt(g, { x: big.x + big.w / 2, y: big.y + big.h })).toBeNull();
  });
});

describe("package sheet pins", () => {
  it("keeps the sides and order Arrange stored and puts pins it did not list after them", () => {
    const pkg = occurrence("pkg", ["A", "B", "C", "D"], "package");
    const g = sheetGeometry({ layout: { pkg: { x: 10, y: 10, ports: { left: ["C"], right: ["B", "A"] } } } }, view([pkg]));
    const by = (side: string) => g.items[0].pins.filter((p) => p.side === side).sort((p, q) => p.end.y - q.end.y).map((p) => p.conn);
    expect(by("left")[0]).toBe("C");
    expect(by("right").slice(0, 2)).toEqual(["B", "A"]);
    expect([...by("left"), ...by("right")].sort()).toEqual(["A", "B", "C", "D"]);
  });
});

describe("package sheet size", () => {
  it("grows to its stored size with its pins on the moved edge; a symbol never resizes", () => {
    const pkg = occurrence("pkg", ["PWR"], "package");
    const sym = occurrence("obc", ["J1"]);
    const g = sheetGeometry({ layout: { pkg: { x: 10, y: 10, w: 40.64, h: 25.4 }, obc: { x: 100, y: 10, w: 40.64, h: 25.4 } } }, view([pkg, sym]));
    const [sheet, symbol] = g.items;
    expect([sheet.w, sheet.h]).toEqual([40.64, 25.4]);
    expect(sheet.pins[0].end.x === sheet.x || sheet.pins[0].end.x === sheet.x + 40.64).toBe(true);
    expect(symbol.w).toBeLessThan(40.64);
    expect(resizeAt(g, { x: sheet.x + sheet.w, y: sheet.y + sheet.h })?.id).toBe("pkg");
    expect(resizeAt(g, { x: symbol.x + symbol.w, y: symbol.y + symbol.h })).toBeNull();
  });

  it("stores a snapped size beside the rest of the layout, and a reset drops only the size", () => {
    const document = { layout: { pkg: { x: 10, y: 10, unfolded: ["PWR"], w: 40, h: 20 } } };
    expect(resizeOps(document, "pkg", { w: 40.7, h: 25.3 })).toEqual([{ op: "set-layout", items: { pkg: { x: 10, y: 10, unfolded: ["PWR"], w: 40.64, h: 25.4 } } }]);
    expect(resizeOps(document, "pkg", null)).toEqual([{ op: "set-layout", items: { pkg: { x: 10, y: 10, unfolded: ["PWR"] } } }]);
  });
});
