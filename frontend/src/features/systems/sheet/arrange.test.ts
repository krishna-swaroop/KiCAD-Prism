import { describe, expect, it } from "vitest";

import type { ItemLayout, SystemDocument, SystemView, ViewConnection, ViewOccurrence } from "../api";
import { arrangeOps, exportedPorts, portOrder } from "./arrange";
import { sheetGeometry } from "./geometry";

function occurrence(id: string, connectors: string[]): ViewOccurrence {
  return {
    id, name: id.toUpperCase(), kind: "board", status: "ready", source: { projectId: id, commit: "0123456789abcdef" },
    connectors: connectors.map((name) => ({ name, mpn: null, mount: "board", pinCount: 4, part: null, pins: [] })),
  };
}

function mate(id: string, a: [string, string], b: [string, string]): ViewConnection {
  return { id, kind: "b2b", a: { occ: a[0], conn: a[1] }, b: { occ: b[0], conn: b[1] }, status: "mapped", basis: "catalog-pair", pair: null, pins: [], unpaired: [] };
}

const occurrences = [occurrence("obc", ["J1", "J2"]), occurrence("eps", ["J1", "J2"]), occurrence("com", ["J1"]), occurrence("pay", ["P1"])];
const logicalLink: ViewConnection = {
  id: "link1", kind: "logical", a: { occ: "eps", conn: "J2" }, b: { occ: "pay", conn: "P1" },
  status: "mapped", basis: "net-match", pair: null, pins: [], unpaired: [],
};
const connections = [mate("m1", ["obc", "J1"], ["eps", "J1"]), mate("m2", ["obc", "J2"], ["com", "J1"]), logicalLink];
const view: SystemView = { systemId: "s", revision: 1, status: "ready", retryAfterSeconds: null, occurrences, connections, findings: [], counts: {} };
// Everything piled at one spot, one wire with a dragged shape.
const piled: Record<string, ItemLayout> = Object.fromEntries(["obc", "eps", "com", "pay"].map((id) => [id, { x: 50.8, y: 50.8 }]));
const document: SystemDocument = {
  occurrences: occurrences.map((o) => ({ id: o.id, name: o.name, kind: o.kind, source: o.source })) as SystemDocument["occurrences"],
  connections: connections.map(({ id, kind, a, b }) => ({ id, kind, a, b })),
  harnesses: [{ id: "h1", name: "H1", ends: [{ id: "e1", occ: "eps", conn: "J2" }, { id: "e2", occ: "pay", conn: "P1" }], nodes: [], bundles: [], wires: [] }],
  layout: { ...piled, m1: { turnX: 300, mark: { x: 300, y: 0 } }, obc: { x: 50.8, y: 50.8, unfolded: ["J1"] } },
} as SystemDocument;

async function arranged() {
  const ops = await arrangeOps(document, view);
  const items = ops[0].items as Record<string, ItemLayout | null>;
  const layout = { ...document.layout };
  for (const [id, at] of Object.entries(items)) {
    if (at) layout[id] = at;
    else delete layout[id];
  }
  return { ops, items, geometry: sheetGeometry({ ...document, layout }, view) };
}

describe("arrangeOps", () => {
  it("writes one undoable batch: snapped corners for every occurrence, dragged shapes cleared, other layout kept", async () => {
    const { ops, items } = await arranged();
    expect(ops).toHaveLength(1);
    expect(ops[0].op).toBe("set-layout");
    expect(Object.keys(items).sort()).toEqual(["com", "eps", "m1", "obc", "pay"]);
    expect(items.m1).toBeNull();
    expect(items.obc?.unfolded).toEqual(["J1"]);
    for (const id of ["obc", "eps", "com", "pay"]) {
      const at = items[id]!;
      expect(Math.abs(at.x! / 1.27 - Math.round(at.x! / 1.27))).toBeLessThan(1e-6);
      expect(Math.abs(at.y! / 1.27 - Math.round(at.y! / 1.27))).toBeLessThan(1e-6);
    }
  });

  it("lays the sheet out left to right with nothing overlapping and every wire routed round the bodies", async () => {
    const { geometry } = await arranged();
    const boxes = geometry.items;
    expect(geometry.blocks).toEqual([]);
    for (let i = 0; i < boxes.length; i += 1) {
      for (let j = i + 1; j < boxes.length; j += 1) {
        const [a, b] = [boxes[i], boxes[j]];
        const apart = a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y;
        expect(apart, `${a.id} / ${b.id}`).toBe(true);
      }
    }
    // Every connection's pins face each other: the pin drawn on the right has its partner to its right.
    const pin = (occ: string, conn: string) => geometry.items.flatMap((i) => i.pins).find((p) => p.occ === occ && p.conn === conn)!;
    for (const c of connections) {
      const [a, b] = [pin(c.a.occ, c.a.conn), pin(c.b.occ, c.b.conn)];
      const [left, right] = a.side === "right" ? [a, b] : [b, a];
      expect(left.side, c.id).toBe("right");
      expect(right.side, c.id).toBe("left");
      expect(left.end.x, c.id).toBeLessThan(right.end.x);
    }
    expect(geometry.wires.filter((w) => w.blocked)).toEqual([]);
  });

  it("does nothing on an empty sheet", async () => {
    expect(await arrangeOps({}, undefined)).toEqual([]);
  });

  it("orders a package sheet's pins as their partners lie, so the wires do not cross", async () => {
    // P1 mates the board drawn lower, P2 the one higher: Arrange keeps P2 above P1.
    const pkg = { ...occurrence("pkg", ["P1", "P2"]), kind: "package" as const, source: { systemId: "s", release: 1 } };
    const occs = [pkg, occurrence("hi", ["J1"]), occurrence("lo", ["J1"])];
    const mates = [mate("m1", ["pkg", "P1"], ["lo", "J1"]), mate("m2", ["pkg", "P2"], ["hi", "J1"])];
    const v: SystemView = { ...view, occurrences: occs, connections: mates };
    const doc = {
      occurrences: occs.map((o) => ({ id: o.id, name: o.name, kind: o.kind, source: o.source })),
      connections: mates.map(({ id, kind, a, b }) => ({ id, kind, a, b })),
      layout: { pkg: { x: 25.4, y: 50.8 }, hi: { x: 127, y: 25.4 }, lo: { x: 127, y: 101.6 } },
    } as SystemDocument;
    const items = (await arrangeOps(doc, v))[0].items as Record<string, ItemLayout>;
    const order = items.pkg.ports!;
    expect([...order.left, ...order.right].sort()).toEqual(["P1", "P2"]);
    const g = sheetGeometry({ ...doc, layout: items as SystemDocument["layout"] }, v);
    const y = (occ: string, conn: string) => g.items.flatMap((i) => i.pins).find((p) => p.occ === occ && p.conn === conn)!.end.y;
    expect(y("pkg", "P2") < y("pkg", "P1")).toBe(y("hi", "J1") < y("lo", "J1"));
    expect(items.hi.ports).toBeUndefined();
  });

  it("reads a laid node's ports by side, top to bottom", () => {
    const node = { id: "pkg", width: 20, ports: [
      { id: "pkg|B", x: 20, y: 5 }, { id: "pkg|A", x: 0, y: 7.5 }, { id: "pkg|C", x: 0, y: 2.5 }, { id: "pkg|D", x: 20, y: 1 },
    ] };
    expect(portOrder(node)).toEqual({ left: ["C", "A"], right: ["D", "B"] });
  });

  it("puts each export's label on the side and in the order the parent sheet draws its pins", async () => {
    // Three free connectors, exported as A, B and C; the parent draws B and A on its left, C on its right.
    const occs = [occurrence("obc", ["J1", "J2"]), occurrence("eps", ["J1"])];
    const v: SystemView = { ...view, occurrences: occs, connections: [] };
    const doc = {
      occurrences: occs.map((o) => ({ id: o.id, name: o.name, kind: o.kind, source: o.source })),
      connections: [],
      exports: [
        { id: "x1", name: "A", end: { occ: "obc", conn: "J1" } },
        { id: "x2", name: "B", end: { occ: "eps", conn: "J1" } },
        { id: "x3", name: "C", end: { occ: "obc", conn: "J2" } },
      ],
      layout: { obc: { x: 25.4, y: 25.4 }, eps: { x: 25.4, y: 76.2 } },
    } as unknown as SystemDocument;
    const parent = { left: ["B", "A"], right: ["C"] };
    expect(exportedPorts(doc, parent)).toEqual(new Map([["eps", { left: ["J1"], right: [] }], ["obc", { left: ["J1"], right: ["J2"] }]]));
    const items = (await arrangeOps(doc, v, parent))[0].items as Record<string, ItemLayout>;
    expect(Object.keys(items).some((id) => id.startsWith("@"))).toBe(false);
    const g = sheetGeometry({ ...doc, layout: items as SystemDocument["layout"] }, v);
    const label = (name: string) => g.labels.find((l) => l.name === name)!;
    expect([label("A").side, label("B").side, label("C").side]).toEqual(["left", "left", "right"]);
    expect(label("B").at.y).toBeLessThan(label("A").at.y);
    // With no parent order, a symbol stores no pin order.
    const plain = (await arrangeOps(doc, v))[0].items as Record<string, ItemLayout>;
    expect(plain.obc.ports).toBeUndefined();
  });
});
