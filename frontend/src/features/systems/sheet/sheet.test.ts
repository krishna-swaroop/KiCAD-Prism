import { describe, expect, it } from "vitest";

import type { SystemDocument, SystemView, ViewConnector, ViewOccurrence } from "../api";
import { fitView } from "../use-system";
import { FRAME, TITLE, dragSheetGeometry, entryAt, itemAt, nameAt, sheetGeometry, sheetItems, sourceAt, textWidth, wireText, type Point, type Port } from "./geometry";
import { routeAll, type Box } from "./router";
import { buildRuleIndex, clearSpot, connectorOf, refusal } from "./rules";
import { corners, moveRun } from "./shape";

const connector = (name: string, mount: string | null = null) =>
  ({ name, mpn: null, part: null, mount, hasDatum: false, pinCount: 2, pins: [] }) as unknown as ViewConnector;
const board = (id: string, ...connectors: ViewConnector[]) =>
  ({ id, kind: "board", name: id.toUpperCase(), source: {}, status: "ready", connectors }) as unknown as ViewOccurrence;

const occurrences = [
  board("a", connector("J1"), connector("J2"), connector("J3"), connector("J4", "cable")),
  board("b", connector("J1"), connector("J2"), connector("J3")),
];
const doc = (connections: object[] = []) => ({
  occurrences: occurrences.map(({ id, name, kind, source }) => ({ id, name, kind, source })), connections,
  subports: [{ id: "sp1", occ: "b", conn: "J3", name: "CAN", pins: ["1"] }],
  layout: { a: { x: 0, y: 0 }, b: { x: 101.6, y: 0 } },
}) as unknown as SystemDocument;
const mate = { id: "m1", kind: "mate", a: { occ: "a", conn: "J1" }, b: { occ: "b", conn: "J1" } };
const link = { id: "l1", kind: "link", a: { occ: "a", conn: "J2" }, b: { occ: "b", conn: "J3", subport: "sp1" } };
const rules = { document: doc([mate, link]), occurrences };

describe("refusal", () => {
  it.each([
    ["link", { occ: "a", conn: "J1" }, null, "J1 is mated to B J1"],
    ["mate", { occ: "a", conn: "J1" }, null, "J1 is mated to B J1 and is not stack-through"],
    ["mate", { occ: "a", conn: "J2" }, null, "J2 is used by L1"],
    ["mate", { occ: "a", conn: "J4" }, null, "J4 takes a cable"],
    ["mate", { occ: "b", conn: "J3", subport: "sp1" }, null, "Mate whole connectors"],
    ["link", { occ: "a", conn: "J3" }, { occ: "a", conn: "J3" }, "Same connector"],
    ["mate", { occ: "b", conn: "J2" }, { occ: "b", conn: "J3" }, "Same board"],
    ["link", { occ: "b", conn: "J3", subport: "sp1" }, { occ: "a", conn: "J2" }, "L1 already joins these"],
    ["link", { occ: "a", conn: "J3" }, { occ: "a", conn: "J2" }, null],
    ["link", { occ: "b", conn: "J2" }, { occ: "a", conn: "J2" }, null],
  ] as const)("%s to %o from %o: %s", (kind, end, from, why) => {
    expect(refusal(kind, end, from, rules)).toBe(why);
  });
});

describe("a stack-through connector", () => {
  const bus = connector("J1", "stack-through");
  const cards = [board("a", bus), board("b", bus), board("c", bus)];
  const m1 = { id: "m1", kind: "mate", a: { occ: "a", conn: "J1" }, b: { occ: "b", conn: "J1" }, faces: { a: "top", b: "bottom" } };
  const m2 = { id: "m2", kind: "mate", a: { occ: "b", conn: "J1" }, b: { occ: "c", conn: "J1" }, faces: { a: "top", b: "bottom" } };
  const stack = (connections: object[], at = 203.2) => ({ occurrences: cards, connections, layout: { a: { x: 0, y: 0 }, b: { x: 101.6, y: 0 }, c: { x: at, y: 0 } } }) as unknown as SystemDocument;

  it("takes a mate on each side, and no more", () => {
    const end = { occ: "b", conn: "J1" };
    expect(refusal("mate", end, null, { document: stack([m1]), occurrences: cards })).toBeNull();
    expect(refusal("link", end, null, { document: stack([m1]), occurrences: cards })).toBeNull();
    expect(refusal("mate", end, null, { document: stack([m1, m2]), occurrences: cards })).toBe("Both sides of J1 are mated");
    const wired = { id: "l1", kind: "link", a: end, b: { occ: "c", conn: "J1" } };
    expect(refusal("mate", end, null, { document: stack([wired]), occurrences: cards })).toBeNull();
    expect(refusal("mate", end, null, { document: stack([m1, wired]), occurrences: cards })).toBe("J1 is used by L1");
  });

  it.each([["either side of", 203.2, ["left", "right"]], ["the same side of", 20.32, ["left", "left"]]] as const)("is drawn once for each side, with partners on %s it", (_, at, sides) => {
    const document = stack([m1, m2], at);
    const geometry = sheetGeometry(document, { occurrences: cards, connections: [m1, m2].map((m) => ({ ...m, pins: [], status: "mapped" })), suggestions: [], findings: [] } as unknown as SystemView);
    const pins = geometry.items[1].pins;
    expect(pins.map((p) => [p.name, p.side]).sort()).toEqual([["J1 bottom", sides[0]], ["J1 top", sides[1]]]);
    expect(new Set(pins.map((p) => `${p.end.x},${p.end.y}`)).size).toBe(2);
    // Each mate ends on its own side.
    const on = (name: string) => pins.find((p) => p.name === name)!.end;
    expect(geometry.wires[0].points.at(-1)).toEqual(on("J1 bottom"));
    expect(geometry.wires[1].points[0]).toEqual(on("J1 top"));
  });
});

it("draws a link on the side of a stack-through connector no mate takes", () => {
  const bus = connector("J1", "stack-through");
  const cards = [board("a", bus), board("b", bus), board("c", connector("J1"))];
  const mated = { ...mate, b: { occ: "b", conn: "J1" }, faces: { a: "top", b: "bottom" } };
  const wired = { id: "l1", kind: "link", a: { occ: "b", conn: "J1" }, b: { occ: "c", conn: "J1" } };
  const document = { occurrences: cards, connections: [mated, wired], layout: { a: { x: 0, y: 0 }, b: { x: 101.6, y: 0 }, c: { x: 203.2, y: 0 } } } as unknown as SystemDocument;
  const geometry = sheetGeometry(document, { occurrences: cards, connections: [mated, wired].map((m) => ({ ...m, pins: [], status: "mapped" })), suggestions: [], findings: [] } as unknown as SystemView);
  const on = (name: string) => geometry.items[1].pins.find((p) => p.name === name)!.end;
  expect(geometry.wires[0].points.at(-1)).toEqual(on("J1 bottom"));
  expect(geometry.wires[1].points[0]).toEqual(on("J1 top"));
  // Each row faces its own partner, whichever was there first.
  const turned = sheetGeometry(document, { occurrences: cards, connections: [wired, mated].map((m) => ({ ...m, pins: [], status: "mapped" })), suggestions: [], findings: [] } as unknown as SystemView);
  expect(Object.fromEntries(turned.items[1].pins.map((p) => [p.name, p.side]))).toEqual({ "J1 bottom": "left", "J1 top": "right" });
  // An export offers the free side too, and the mate keeps off its label.
  const out = { ...document, connections: [mated], exports: [{ id: "x1", name: "Bus", end: { occ: "b", conn: "J1" } }] } as unknown as SystemDocument;
  const offered = sheetGeometry(out, { occurrences: cards, connections: [{ ...mated, pins: [], status: "mapped" }], suggestions: [], findings: [] } as unknown as SystemView);
  const row = (name: string) => offered.items[1].pins.find((p) => p.name === name)!.end;
  expect(offered.labels[0].at).toEqual(row("J1 top"));
  expect(offered.wires[0].points.at(-1)).toEqual(row("J1 bottom"));
});

describe("sheetGeometry", () => {
  const sides = (connections: object[], shown: object[] = occurrences) => {
    const document = doc(connections);
    const view = fitView({ occurrences: shown, connections: [], suggestions: [], subportSuggestions: [] } as unknown as SystemView, document);
    return Object.fromEntries(sheetGeometry(document, view).items[0].pins.map((p) => [p.conn, p.side]));
  };

  it("keeps the other connectors where they are when one is connected", () => {
    const before = sides([]);
    const after = sides([{ ...link, a: { occ: "a", conn: "J2" }, b: { occ: "b", conn: "J2" } }]);
    expect(before.J2).toBe("left");
    expect(after).toEqual({ ...before, J2: "right" });
  });

  it("keeps the other connectors where they are when one is added before them", () => {
    const [first, ...rest] = occurrences;
    const added = { ...first.connectors[0], name: "BOOT1" };
    const after = sides([], [{ ...first, connectors: [added, ...first.connectors] }, ...rest]);
    expect(after).toEqual({ ...sides([]), BOOT1: "right" });
  });

  it("keeps parallel links separated without overlapping segments", () => {
    const document = doc([
      { id: "l1", kind: "link", a: { occ: "a", conn: "J1" }, b: { occ: "b", conn: "J1" } },
      { id: "l2", kind: "link", a: { occ: "a", conn: "J2" }, b: { occ: "b", conn: "J2" } },
      { id: "l3", kind: "link", a: { occ: "a", conn: "J3" }, b: { occ: "b", conn: "J3" } },
    ]);
    const shifted = { ...document, layout: { a: { x: 0, y: 0 }, b: { x: 101.6, y: 20.32 } } } as unknown as SystemDocument;
    const view = fitView({ occurrences, connections: [], suggestions: [], subportSuggestions: [] } as unknown as SystemView, shifted);
    const wires = sheetGeometry(shifted, view).wires.map((w) => w.points);
    expect(wires).toHaveLength(3);
    expect(meetings(wires)).toEqual([]);
  });
});

/** Pairs of wires that share a line, or where one turns on the other. */
function meetings(wires: Point[][]): string[] {
  const seen = new Map<string, { n: number; axes: number }[]>();
  const found = new Set<string>();
  wires.forEach((points, n) => {
    const own = new Map<string, number>();
    points.slice(1).forEach((q, i) => {
      const p = points[i];
      const [x0, x1, y0, y1] = [p.x, q.x, p.y, q.y].map((v) => Math.round(v / 1.27));
      for (let x = Math.min(x0, x1); x <= Math.max(x0, x1); x += 1) {
        for (let y = Math.min(y0, y1); y <= Math.max(y0, y1); y += 1) own.set(`${x},${y}`, (own.get(`${x},${y}`) ?? 0) | (p.y === q.y ? 1 : 2));
      }
    });
    for (const [at, axes] of own) {
      const here = seen.get(at) ?? [];
      for (const other of here) if (other.axes & axes || other.axes === 3 || axes === 3) found.add(`${other.n}/${n}`);
      seen.set(at, [...here, { n, axes }]);
    }
  });
  return [...found];
}

describe("routing", () => {
  const G = 1.27;
  const port = (x: number, y: number, side: "left" | "right"): Port => ({ end: { x: x * G, y: y * G }, side });
  const box = (x: number, y: number, w: number, h: number): Box => ({ x: x * G, y: y * G, w: w * G, h: h * G });

  it.each<[string, [Port, Port][], Box[]]>([
    ["crossed pairs in one gap", [[port(20, 4, "right"), port(60, 8, "left")], [port(20, 8, "right"), port(60, 4, "left")]],
      [box(0, 0, 18, 12), box(62, 0, 18, 12)]],
    ["many wires through one gap", Array.from({ length: 8 }, (_, i) => [port(20, 2 + 2 * i, "right"), port(60, 16 - 2 * i, "left")]),
      [box(0, 0, 18, 20), box(62, 0, 18, 20)]],
    ["pins facing each other", [[port(20, 4, "right"), port(60, 12, "left")], [port(20, 12, "right"), port(24, 4, "left")]],
      [box(0, 0, 18, 16), box(26, 0, 10, 8), box(62, 0, 18, 16)]],
    ["pins on the far sides", [[port(-2, 4, "left"), port(82, 4, "right")], [port(-2, 8, "left"), port(82, 8, "right")]],
      [box(0, 0, 18, 12), box(62, 0, 18, 12)]],
  ])("keeps wires apart: %s", (_, pairs, walls) => {
    const routes = routeAll(pairs, walls);
    expect(routes.map((r) => r?.blocked)).toEqual(pairs.map(() => undefined));
    expect(meetings(routes.map((r) => r!.points))).toEqual([]);
  });

  it("draws a wire to a covered pin through the body, apart from the others", () => {
    const routes = routeAll([[port(20, 4, "right"), port(60, 6, "left")], [port(20, 8, "right"), port(60, 2, "left")]],
      [box(0, 0, 18, 12), box(62, 0, 18, 12), box(10, 6, 30, 20)]);
    expect(routes.map((r) => r?.blocked)).toEqual([undefined, true]);
    expect(meetings(routes.map((r) => r!.points))).toEqual([]);
  });
});

describe("placing", () => {
  it("moves a new block clear of the ones there", () => {
    const taken = [{ x: 0, y: 0, w: 30, h: 20 }, { x: 0, y: 30, w: 30, h: 20 }];
    const spot = clearSpot({ x: 5, y: 5 }, { w: 30, h: 20 }, taken);
    expect(spot.x).toBe(5);
    expect(spot.y).toBeGreaterThanOrEqual(57.62);
  });

  it("tells a connector's id from other ids", () => {
    expect(connectorOf("a/J1")).toEqual({ occ: "a", conn: "J1" });
    expect(connectorOf("sug:a/J1:b/J1")).toBeNull();
    expect(connectorOf("m1")).toBeNull();
  });
});

describe("the paper", () => {
  const around = (y: number) => ({ ...doc([mate]), layout: { a: { x: 0, y: 0 }, b: { x: 101.6, y: 0 }, m1: { route: [{ x: 40, y }, { x: 60, y }] } } }) as unknown as SystemDocument;
  const sheet = (document: SystemDocument, findings: object[] = []) => sheetGeometry(document, fitView({ occurrences, connections: [], suggestions: [], subportSuggestions: [], findings } as unknown as SystemView, document));
  const inside = ({ page, items, wires }: ReturnType<typeof sheet>) => [...wires.flatMap((w) => w.points), ...items.flatMap((i) => [{ x: i.x, y: i.y }, { x: i.x + i.w, y: i.y + i.h }])]
    .every((p) => p.x > page.x + 10 && p.x < page.x + page.w - 10 && p.y > page.y + 10 && p.y < page.y + page.h - 10);

  it("holds what is drawn up and left of the origin", () => {
    expect(inside(sheet(around(-60)))).toBe(true);
  });

  it("closes round a small drawing, on its side, clear of the title block", () => {
    const { page, items } = sheet(doc([mate]));
    expect(page.w).toBeLessThan(200);
    expect(page.w / page.h).toBeGreaterThan(1.29);
    expect(page.w / page.h).toBeLessThan(1.56);
    expect(Math.max(...items.map((i) => i.y + i.h))).toBeLessThan(page.y + page.h - FRAME - TITLE.h);
  });

  it("stays as it is while a block is dragged, even off it", () => {
    const base = sheet(doc([mate]));
    const to = { ...doc([mate]), layout: { a: { x: 0, y: 254 }, b: { x: 101.6, y: 0 } } } as unknown as SystemDocument;
    const view = fitView({ occurrences, connections: [], suggestions: [], subportSuggestions: [], findings: [] } as unknown as SystemView, to);
    expect(dragSheetGeometry(base, to, view, new Set(["a"])).page).toEqual(base.page);
  });

  it("holds the suggestions too", () => {
    const document = { ...doc([]), layout: { a: { x: 0, y: 0 }, b: { x: 254, y: 0 } } } as unknown as SystemDocument;
    const suggestions = [{ key: "sug:1", a: { occ: "b", conn: "J1" }, b: { occ: "a", conn: "J2" }, ambiguous: false }, { key: "sug:2", a: { occ: "b", conn: "J2" }, b: { occ: "a", conn: "J1" }, ambiguous: false }];
    const { page, ghosts } = sheetGeometry(document, fitView({ occurrences, connections: [], suggestions, subportSuggestions: [], findings: [] } as unknown as SystemView, document));
    expect(ghosts).toHaveLength(2);
    expect(ghosts.flatMap((g) => g.points).every((p) => p.x > page.x + 10 && p.x < page.x + page.w - 10 && p.y > page.y + 10 && p.y < page.y + page.h - 10)).toBe(true);
  });

  it("keeps a mate's name and triangle off the wire one row up", () => {
    const document = doc([mate]);
    const { wires: [wire], markers: [marker] } = sheet(document, [{ key: "k", code: "c", severity: "error", message: "m1: no", items: ["m1"], accepted: null }]);
    const above = wire.mark.y - 2.54 + 0.23;
    expect(wire.mark.y - wireText(wire).lift - 1.02).toBeGreaterThan(above);
    expect(marker.at.y - 0.775).toBeGreaterThan(above);
  });

  it("gives wide letters and scripts their room", () => {
    expect(textWidth("电源管理控制板", 1)).toBeGreaterThanOrEqual(7);
    expect(textWidth("WWWW", 1)).toBeGreaterThan(textWidth("aaaa", 1));
  });

  it("has the triangle of a wire's problem clear of a block beside its mark", () => {
    const document = { ...doc([mate]), layout: { a: { x: 0, y: 0 }, b: { x: 27.94, y: 0 } } } as unknown as SystemDocument;
    const { markers: [marker], items } = sheet(document, [{ key: "k", code: "c", severity: "error", message: "m1: no", items: ["m1"], accepted: null }]);
    expect(items.some((i) => marker.at.x + 0.75 > i.x && marker.at.x - 0.75 < i.x + i.w && marker.at.y + 0.65 > i.y && marker.at.y - 0.65 < i.y + i.h)).toBe(false);
  });
});

describe("a connector the board no longer has", () => {
  const gone = { id: "l2", kind: "link", a: { occ: "a", conn: "J9" }, b: { occ: "b", conn: "J2" } };
  const document = doc([gone]);
  const view = fitView({ occurrences, connections: [], suggestions: [], subportSuggestions: [],
    findings: [{ key: "k", code: "c", severity: "error", message: "l2: J9 is missing", items: ["l2"], accepted: null }] } as unknown as SystemView, document);
  const geometry = sheetGeometry(document, view);

  it("keeps its link on the sheet, with the connector named on the block", () => {
    expect(geometry.wires.map((w) => w.id)).toEqual(["l2"]);
    expect(geometry.missing).toMatchObject([{ occ: "a", conn: "J9" }]);
  });

  it("is what a press on its triangle takes", () => {
    const [marker] = geometry.markers;
    expect(marker.about).toEqual(["L2: J9 is missing"]);
    expect(itemAt(geometry, marker.at)).toBe("l2");
  });

  it("takes a connector by its name inside the block", () => {
    const { pins: [pin], x, w } = geometry.items[0];
    expect(nameAt(geometry, { x: (pin.side === "right" ? x + w - 1 : x + 1), y: pin.end.y })?.conn).toBe(pin.conn);
    expect(nameAt(geometry, { x: x + w / 2, y: geometry.items[0].y + 0.2 })).toBeNull();
  });
});

describe("indexed rules, layout boxes, hit tests, and incremental routing", () => {
  it("matches unindexed refusal for every kind and end", () => {
    const index = buildRuleIndex(rules.document, rules.occurrences);
    const indexed = { ...rules, index };
    const ends = [
      { occ: "a", conn: "J1" },
      { occ: "a", conn: "J2" },
      { occ: "a", conn: "J3" },
      { occ: "a", conn: "J4" },
      { occ: "b", conn: "J1" },
      { occ: "b", conn: "J2" },
      { occ: "b", conn: "J3" },
      { occ: "b", conn: "J3", subport: "sp1" },
    ];
    for (const kind of ["link", "mate"] as const) {
      for (const from of [null, ...ends]) {
        for (const end of ends) {
          expect(refusal(kind, end, from, indexed)).toBe(refusal(kind, end, from, rules));
        }
      }
    }
  });

  it("sheetItems returns the exact same boxes and pins as sheetGeometry", () => {
    const pin = (n: number) => ({ number: String(n), name: `P${n}`, net: `N${n}` });
    const cWithPins = (name: string, count: number) =>
      ({ name, mpn: null, part: null, mount: null, hasDatum: false, pinCount: count, pins: Array.from({ length: count }, (_, i) => pin(i + 1)) }) as unknown as ViewConnector;
    const boards = [board("a", cWithPins("J1", 6), cWithPins("J2", 4)), board("b", cWithPins("J1", 6))];
    const document = {
      occurrences: boards.map(({ id, name, kind, source }) => ({ id, name, kind, source })),
      connections: [{ id: "l1", kind: "link", a: { occ: "a", conn: "J1", subport: "sp1" }, b: { occ: "b", conn: "J1" } }],
      subports: [{ id: "sp1", occ: "a", conn: "J1", name: "SPI", pins: ["1", "2"] }],
      layout: { a: { x: 0, y: 0, unfolded: ["J1"] }, b: { x: 152.4, y: 25.4 } },
    } as unknown as SystemDocument;
    const view = fitView({ occurrences: boards, connections: [], suggestions: [], subportSuggestions: [], findings: [] } as unknown as SystemView, document);
    expect(sheetItems(document, view)).toEqual(sheetGeometry(document, view).items);
  });

  it("finds bus entries, pins, items, and wires through the spatial index", () => {
    const pin = (n: number) => ({ number: String(n), name: `P${n}`, net: `N${n}` });
    const c12 = { name: "J1", mpn: null, part: null, mount: null, hasDatum: false, pinCount: 12, pins: Array.from({ length: 12 }, (_, i) => pin(i + 1)) } as unknown as ViewConnector;
    const boards = [board("a", c12, connector("J2")), board("b", connector("J1"), connector("J2"))];
    const document = {
      occurrences: boards.map(({ id, name, kind, source }) => ({ id, name, kind, source })),
      connections: [{ id: "l1", kind: "link", a: { occ: "a", conn: "J2" }, b: { occ: "b", conn: "J2" } }],
      layout: { a: { x: 0, y: 0, unfolded: ["J1"] }, b: { x: 127, y: 0 } },
    } as unknown as SystemDocument;
    const view = fitView({ occurrences: boards, connections: [], suggestions: [], subportSuggestions: [], findings: [] } as unknown as SystemView, document);
    const geometry = sheetGeometry(document, view);
    const bus = geometry.buses[0];
    for (const e of bus.entries) {
      expect(entryAt(geometry, { x: (bus.trunk[1].x + e.outer) / 2, y: e.y })?.pin).toBe(e.pin);
    }
    const p = geometry.items[0].pins[0];
    expect(sourceAt(geometry, p.end)?.conn).toBe(p.conn);
    expect(itemAt(geometry, geometry.wires[0].mark)).toBe("l1");
  });

  it("keeps cached incremental drag and run-drag routes identical to a cold routeAll pass", () => {
    const tall = board("t", ...Array.from({ length: 24 }, (_, i) => connector(`J${i + 1}`)));
    const other = board("u", connector("J1"), connector("J2"), connector("J3"), connector("J4"));
    const third = board("v", connector("J1"), connector("J2"), connector("J3"), connector("J4"));
    const all = [tall, other, third];
    const baseDoc = {
      occurrences: all.map(({ id, name, kind, source }) => ({ id, name, kind, source })),
      connections: [
        { id: "l1", kind: "link", a: { occ: "t", conn: "J1" }, b: { occ: "u", conn: "J1" } },
        { id: "l2", kind: "link", a: { occ: "t", conn: "J12" }, b: { occ: "v", conn: "J2" } },
        { id: "l3", kind: "link", a: { occ: "t", conn: "J24" }, b: { occ: "u", conn: "J3" } },
        { id: "l4", kind: "link", a: { occ: "u", conn: "J2" }, b: { occ: "v", conn: "J1" } },
      ],
      layout: { t: { x: 0, y: 0 }, u: { x: 101.6, y: 0 }, v: { x: 203.2, y: 25.4 } },
    } as unknown as SystemDocument;
    const view = fitView({ occurrences: all, connections: [], suggestions: [], subportSuggestions: [], findings: [] } as unknown as SystemView, baseDoc);
    const emptyDoc = { occurrences: [], connections: [], layout: {} } as unknown as SystemDocument;
    const emptyView = { occurrences: [], connections: [], suggestions: [], subportSuggestions: [], findings: [] } as unknown as SystemView;

    // Prime cache then step block `u` across facing-pin proximity and check cold equivalence.
    const initial = sheetGeometry(baseDoc, view);
    let movedDoc = baseDoc;
    for (let step = 1; step <= 4; step += 1) {
      movedDoc = { ...baseDoc, layout: { ...baseDoc.layout, u: { x: 101.6 - 1.27 * step * 10, y: 2.54 * step } } } as unknown as SystemDocument;
      const cached = sheetGeometry(movedDoc, view);
      sheetGeometry(emptyDoc, emptyView);
      const cold = sheetGeometry(movedDoc, view);
      expect(cached).toEqual(cold);
      expect(meetings(cached.wires.map((w) => w.points))).toEqual([]);
    }

    // Wire run drag through vias: cached vs cold equivalence.
    sheetGeometry(baseDoc, view);
    const wire = initial.wires[0];
    const [vias] = moveRun(wire.points, Math.min(1, corners(wire.points).length - 2), { x: 5.08, y: 5.08 });
    const runDoc = { ...baseDoc, layout: { ...baseDoc.layout, [wire.id]: { route: vias } } } as unknown as SystemDocument;
    const cachedRun = sheetGeometry(runDoc, view);
    sheetGeometry(emptyDoc, emptyView);
    const coldRun = sheetGeometry(runDoc, view);
    expect(cachedRun).toEqual(coldRun);
  });

  it("aggregates repeated findings on one item with worst severity and all messages", () => {
    const document = doc([link]);
    const findings = [
      ...Array.from({ length: 20 }, (_, i) => ({ key: `w${i}`, code: "c", severity: "warning" as const, message: `warn ${i}`, items: ["a", "ignored-net"], accepted: null })),
      { key: "e1", code: "c", severity: "error" as const, message: "err 1", items: ["a", "l1"], accepted: null },
    ];
    const view = fitView({ occurrences, connections: [], suggestions: [], subportSuggestions: [], findings } as unknown as SystemView, document);
    const geometry = sheetGeometry(document, view);
    const markerA = geometry.markers.find((m) => m.item === "a");
    expect(markerA?.severity).toBe("error");
    expect(markerA?.about).toHaveLength(21);
  });

  it("routes wires round blocks and apart from each other while a block is dragged", () => {
    const js = ["J1", "J2", "J3", "J4"].map((name) => connector(name));
    const boards = ["a", "b", "c"].map((id) => board(id, ...js));
    const at = { a: { x: 0, y: 0 }, b: { x: 203.2, y: 0 }, c: { x: 101.6, y: 101.6 } };
    const document = {
      occurrences: boards.map(({ id, name, kind, source }) => ({ id, name, kind, source })), layout: at,
      connections: [...js.slice(0, 3).map(({ name }) => ["a", "b", name]), ["a", "c", "J4"]].map(([a, b, conn], i) => ({ id: `l${i}`, kind: "link", a: { occ: a, conn }, b: { occ: b, conn } })),
    } as unknown as SystemDocument;
    const view = fitView({ occurrences: boards, connections: [], suggestions: [], subportSuggestions: [], findings: [] } as unknown as SystemView, document);
    const base = sheetGeometry(document, view);
    const through = ({ items, wires }: typeof base) => wires.flatMap((w) => items.filter((b) => w.points.slice(1).some((q, i) => {
      const p = w.points[i];
      return Math.max(p.x, q.x) > b.x && Math.min(p.x, q.x) < b.x + b.w && Math.max(p.y, q.y) > b.y && Math.min(p.y, q.y) < b.y + b.h;
    })).map((b) => `${w.id} ${b.id}`));
    for (const [id, x, y] of [["a", 20.32, 50.8], ["a", 203.2, 101.6], ["c", 101.6, 0], ["b", 101.6, -50.8]] as const) {
      const moved = { ...document, layout: { ...at, [id]: { x, y } } } as unknown as SystemDocument;
      const live = dragSheetGeometry(base, moved, view, new Set([id]));
      expect([id, x, y, through(live), meetings(live.wires.map((w) => w.points))]).toEqual([id, x, y, [], []]);
      for (const w of live.wires) expect(w.blocked).toBeFalsy();
    }
  });

  it("keeps wires and suggestions clear of the pins of a block dragged over them", () => {
    const boards = [board("a", connector("J1"), connector("J2")), board("b", connector("J1"), connector("J2")), board("c", connector("J1"), connector("J2"), connector("J3"))];
    const layout = { a: { x: 0, y: 0 }, b: { x: 203.2, y: 101.6 }, c: { x: 101.6, y: 203.2 } };
    const document = {
      occurrences: boards.map(({ id, name, kind, source }) => ({ id, name, kind, source })), layout,
      connections: [{ id: "l1", kind: "link", a: { occ: "a", conn: "J1" }, b: { occ: "b", conn: "J1" } }],
    } as unknown as SystemDocument;
    const suggestions = [{ key: "s", a: { occ: "a", conn: "J2" }, b: { occ: "b", conn: "J2" }, ambiguous: false }];
    const view = fitView({ occurrences: boards, connections: [], suggestions, subportSuggestions: [], findings: [] } as unknown as SystemView, document);
    const base = sheetGeometry(document, view);
    const on: string[] = [];
    for (let x = 60.96; x <= 142.24; x += 2.54) {
      const live = dragSheetGeometry(base, { ...document, layout: { ...layout, c: { x, y: 45.72 } } } as unknown as SystemDocument, view, new Set(["c"]));
      const pins = live.items.find((i) => i.id === "c")!.pins;
      for (const [name, { points }] of [["l1", live.wires[0]], ["s", live.ghosts[0]]] as const) {
        for (const { end, side } of pins) {
          const [from, to] = side === "right" ? [end.x - 2.54, end.x] : [end.x, end.x + 2.54];
          if (points.slice(1).some((q, i) => Math.max(points[i].x, q.x) >= from && Math.min(points[i].x, q.x) <= to && Math.max(points[i].y, q.y) >= end.y && Math.min(points[i].y, q.y) <= end.y)) on.push(`${name} at ${x}`);
        }
      }
    }
    expect(on).toEqual([]);
  });

  it("keeps unattached wires in place during live drag and matches a cold sheetGeometry on drop", () => {
    const boards = [
      board("a", connector("J1"), connector("J2")),
      board("b", connector("J1"), connector("J2")),
      board("c", connector("J1"), connector("J2")),
      board("d", connector("J1"), connector("J2")),
    ];
    const baseDoc = {
      occurrences: boards.map(({ id, name, kind, source }) => ({ id, name, kind, source })),
      connections: [
        { id: "l_ab", kind: "link", a: { occ: "a", conn: "J1" }, b: { occ: "b", conn: "J1" } },
        { id: "l_bc", kind: "link", a: { occ: "b", conn: "J2" }, b: { occ: "c", conn: "J1" } },
        { id: "l_cd", kind: "link", a: { occ: "c", conn: "J2" }, b: { occ: "d", conn: "J1" } },
      ],
      layout: { a: { x: 0, y: 0 }, b: { x: 76.2, y: 0 }, c: { x: 152.4, y: 0 }, d: { x: 228.6, y: 25.4 } },
    } as unknown as SystemDocument;
    const findings = [
      { key: "fa", code: "c", severity: "warning" as const, message: "on a", items: ["a", "l_ab"], accepted: null },
      { key: "fd", code: "c", severity: "error" as const, message: "on d", items: ["d", "l_cd"], accepted: null },
    ];
    const view = fitView({ occurrences: boards, connections: [], suggestions: [], subportSuggestions: [], findings } as unknown as SystemView, baseDoc);
    const base = sheetGeometry(baseDoc, view);

    // 1. Single-block drag: move `a` by (+12.7, +25.4).
    const movedOneDoc = { ...baseDoc, layout: { ...baseDoc.layout, a: { x: 12.7, y: 25.4 } } } as unknown as SystemDocument;
    const dragOne = dragSheetGeometry(base, movedOneDoc, view, new Set(["a"]));
    expect(dragOne.wires.find((w) => w.id === "l_bc")).toBe(base.wires.find((w) => w.id === "l_bc"));
    expect(dragOne.wires.find((w) => w.id === "l_cd")).toBe(base.wires.find((w) => w.id === "l_cd"));
    const draggedAB = dragOne.wires.find((w) => w.id === "l_ab")!;
    const movedPinA = dragOne.items.find((i) => i.id === "a")!.pins.find((p) => p.conn === "J1")!;
    const pinB = dragOne.items.find((i) => i.id === "b")!.pins.find((p) => p.conn === "J1")!;
    expect(draggedAB.points[0]).toEqual(movedPinA.end);
    expect(draggedAB.points[draggedAB.points.length - 1]).toEqual(pinB.end);
    for (let i = 1; i < draggedAB.points.length; i += 1) {
      const p = draggedAB.points[i - 1], q = draggedAB.points[i];
      expect(p.x === q.x || p.y === q.y).toBe(true);
    }
    expect(dragOne.markers.find((m) => m.item === "d")).toBe(base.markers.find((m) => m.item === "d"));
    expect(dragOne.markers.find((m) => m.item === "l_cd")).toBe(base.markers.find((m) => m.item === "l_cd"));
    expect(dragOne.markers.find((m) => m.item === "a")?.at).not.toEqual(base.markers.find((m) => m.item === "a")?.at);

    // 2. Multi-block drag: move `a` and `b` together by (+12.7, +12.7).
    const movedTwoDoc = {
      ...baseDoc,
      layout: { ...baseDoc.layout, a: { x: 12.7, y: 12.7 }, b: { x: 88.9, y: 12.7 } },
    } as unknown as SystemDocument;
    const dragTwo = dragSheetGeometry(base, movedTwoDoc, view, new Set(["a", "b"]));
    expect(dragTwo.wires.find((w) => w.id === "l_cd")).toBe(base.wires.find((w) => w.id === "l_cd"));
    const baseAB = base.wires.find((w) => w.id === "l_ab")!;
    const shiftedAB = dragTwo.wires.find((w) => w.id === "l_ab")!;
    expect(shiftedAB.points).toHaveLength(baseAB.points.length);
    shiftedAB.points.forEach((p, i) => {
      expect(p.x).toBeCloseTo(baseAB.points[i].x + 12.7, 6);
      expect(p.y).toBeCloseTo(baseAB.points[i].y + 12.7, 6);
    });
    expect(shiftedAB.mark.x).toBeCloseTo(baseAB.mark.x + 12.7, 6);
    expect(shiftedAB.mark.y).toBeCloseTo(baseAB.mark.y + 12.7, 6);

    // 3. On drop, normal sheetGeometry matches a cold uncached sheetGeometry bit-for-bit.
    const drop = sheetGeometry(movedOneDoc, view);
    const emptyDoc = { occurrences: [], connections: [], layout: {} } as unknown as SystemDocument;
    const emptyView = { occurrences: [], connections: [], suggestions: [], subportSuggestions: [], findings: [] } as unknown as SystemView;
    sheetGeometry(emptyDoc, emptyView);
    const cold = sheetGeometry(movedOneDoc, view);
    expect(drop).toEqual(cold);
    expect(meetings(drop.wires.map((w) => w.points))).toEqual([]);
  });

  it("prefix cache matches cold routeAll on unchanged, appended, and stub-colliding calls", () => {
    const walls: Box[] = [{ x: 0, y: 0, w: 12.7, h: 25.4 }, { x: 50.8, y: 0, w: 12.7, h: 25.4 }];
    const p1: [Port, Port] = [{ end: { x: 15.24, y: 5.08 }, side: "right" }, { end: { x: 48.26, y: 5.08 }, side: "left" }];
    const p2: [Port, Port] = [{ end: { x: 15.24, y: 10.16 }, side: "right" }, { end: { x: 48.26, y: 10.16 }, side: "left" }];
    // Third wire whose right-facing pin stub sits directly on p1's horizontal path (x=30.48..33.02, y=5.08).
    const p3: [Port, Port] = [{ end: { x: 30.48, y: 5.08 }, side: "right" }, { end: { x: 48.26, y: 15.24 }, side: "left" }];

    // Cold baseline for [p1, p2]
    routeAll([], []);
    const first = routeAll([p1, p2], walls);
    // Unchanged call hits prefix cache
    expect(routeAll([p1, p2], walls)).toEqual(first);
    // Appending p3 whose stub collides with p1's cached path must trim prefix and match cold
    const cachedWithP3 = routeAll([p1, p2, p3], walls);
    routeAll([], []);
    const coldWithP3 = routeAll([p1, p2, p3], walls);
    expect(cachedWithP3).toEqual(coldWithP3);

    // Mutating returned Routed/Point objects must not corrupt the cached answer.
    const a = routeAll([p1, p2], walls);
    const snapshot = structuredClone(a);
    a[0]!.points[0].x = -999;
    a[0]!.points.push({ x: 999, y: 999 });
    a[0] = null;
    expect(routeAll([p1, p2], walls)).toEqual(snapshot);
  });

  it("restores starting wires when dragged back to origin and reflects mid-drag document updates", () => {
    const pin = (n: number) => ({ number: String(n), name: `P${n}`, net: `N${n}` });
    const c4 = (name: string) => ({ name, mpn: null, part: null, mount: null, hasDatum: false, pinCount: 4, pins: [pin(1), pin(2), pin(3), pin(4)] }) as unknown as ViewConnector;
    const boards = [
      board("a", c4("J1"), c4("J2")),
      board("b", c4("J1"), c4("J2")),
      board("c", c4("J1")),
    ];
    const baseDoc = {
      occurrences: boards.map(({ id, name, kind, source }) => ({ id, name, kind, source })),
      connections: [
        { id: "l1", kind: "link", a: { occ: "a", conn: "J1" }, b: { occ: "b", conn: "J1" } },
        { id: "l2", kind: "link", a: { occ: "b", conn: "J2", subport: "sp1" }, b: { occ: "c", conn: "J1" } },
      ],
      subports: [{ id: "sp1", occ: "b", conn: "J2", name: "OLD_SP", pins: ["1", "2"] }],
      layout: { a: { x: 0, y: 0 }, b: { x: 76.2, y: 0 }, c: { x: 152.4, y: 0 }, l1: { route: [{ x: 38.1, y: 15.24, along: "x" as const }] } },
    } as unknown as SystemDocument;
    const findings = [
      { key: "fa", code: "c", severity: "warning" as const, message: "on a", items: ["a"], accepted: null },
      { key: "fc", code: "c", severity: "error" as const, message: "on c", items: ["c"], accepted: null },
    ];
    const baseView = fitView({ occurrences: boards, connections: [], suggestions: [], subportSuggestions: [], findings } as unknown as SystemView, baseDoc);
    const base = sheetGeometry(baseDoc, baseView);
    expect(base.wires.find((w) => w.id === "l1")?.held).toBe(true);

    // Dragged back to origin (zero offset): attached wire returns to its exact base wire (including held state).
    const backAtOrigin = dragSheetGeometry(base, baseDoc, baseView, new Set(["a"]));
    expect(backAtOrigin.wires.find((w) => w.id === "l1")).toBe(base.wires.find((w) => w.id === "l1"));

    // Mid-drag save by someone else: renames `b` and `sp1`, deletes `c` (and `l2`), and keeps `a` moving.
    const nextBoards = [
      board("a", c4("J1"), c4("J2")),
      { ...board("b", c4("J1"), c4("J2")), name: "RENAMED_B" },
    ];
    const nextDoc = {
      occurrences: nextBoards.map(({ id, name, kind, source }) => ({ id, name, kind, source })),
      connections: [{ id: "l1", kind: "link", a: { occ: "a", conn: "J1" }, b: { occ: "b", conn: "J1" } }],
      subports: [{ id: "sp1", occ: "b", conn: "J2", name: "NEW_SP", pins: ["1", "2"] }],
      layout: { a: { x: 12.7, y: 12.7 }, b: { x: 76.2, y: 0 } },
    } as unknown as SystemDocument;
    const nextView = fitView({ occurrences: nextBoards, connections: [], suggestions: [], subportSuggestions: [], findings } as unknown as SystemView, nextDoc);
    const midDrag = dragSheetGeometry(base, nextDoc, nextView, new Set(["a"]));
    expect(midDrag.items.find((i) => i.id === "b")?.name).toBe("RENAMED_B");
    expect(midDrag.groups.find((g) => g.id === "sp1")?.name).toBe("NEW_SP");
    expect(midDrag.items.find((i) => i.id === "c")).toBeUndefined();
    expect(midDrag.markers.find((m) => m.item === "c")).toBeUndefined();
    expect(midDrag.markers.find((m) => m.item === "a")).toBeDefined();
  });

  it("matches cold sheetGeometry across seeded random edit chains (add, remove, 0.1 mm move, rename, dismiss)", () => {
    let seed = 0x51a7c0de;
    const next = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
    const ri = (n: number) => Math.floor(next() * n);
    const emptyDoc = { occurrences: [], connections: [], layout: {} } as unknown as SystemDocument;
    const emptyView = { occurrences: [], connections: [], suggestions: [], subportSuggestions: [], findings: [] } as unknown as SystemView;

    const assertColdEqual = (d: SystemDocument, v: SystemView, label: string) => {
      const warm = sheetGeometry(d, v);
      sheetGeometry(emptyDoc, emptyView);
      const cold = sheetGeometry(d, v);
      expect(warm, label).toEqual(cold);
    };

    for (let s = 0; s < 200; s += 1) {
      const nBoards = 3 + ri(3);
      const boards: ViewOccurrence[] = [];
      const layout: Record<string, { x: number; y: number }> = {};
      for (let b = 0; b < nBoards; b += 1) {
        const id = `b${b}`;
        const nConns = 2 + ri(3);
        boards.push(board(id, ...Array.from({ length: nConns }, (_, c) => connector(`J${c + 1}`))));
        layout[id] = { x: (ri(10) * 6 + b * 2) * 1.27, y: (ri(8) * 5) * 1.27 };
      }
      const conns: { id: string; kind: "link"; a: { occ: string; conn: string }; b: { occ: string; conn: string } }[] = [];
      const pickPair = () => {
        const i = ri(nBoards);
        const j = (i + 1 + ri(nBoards - 1)) % nBoards;
        const a = { occ: boards[i].id, conn: boards[i].connectors[ri(boards[i].connectors.length)].name };
        const b = { occ: boards[j].id, conn: boards[j].connectors[ri(boards[j].connectors.length)].name };
        return { a, b };
      };
      const initCount = 2 + ri(4);
      for (let k = 0; k < initCount; k += 1) conns.push({ id: `l${k}`, kind: "link", ...pickPair() });
      const suggestions = [
        { key: "sug:0", ...pickPair(), ambiguous: false },
      ];

      let curBoards = boards;
      let curConns = conns;
      let curSugs = suggestions;
      let curLayout = layout;
      let curExports: { id: string; name: string; end: { occ: string; conn: string } }[] = [
        { id: "ex0", name: "OUT", end: { occ: boards[0].id, conn: boards[0].connectors[0].name } },
      ];
      const build = () => {
        const d = {
          occurrences: curBoards.map(({ id, name, kind, source }) => ({ id, name, kind, source })),
          connections: curConns,
          exports: curExports,
          layout: curLayout,
        } as unknown as SystemDocument;
        const v = fitView({ occurrences: curBoards, connections: [], suggestions: curSugs, subportSuggestions: [], findings: [] } as unknown as SystemView, d);
        return { d, v };
      };

      // Prime cache with initial sheet
      let { d, v } = build();
      sheetGeometry(d, v);
      // 1. Unchanged call
      assertColdEqual(d, v, `s${s}:unchanged`);

      // 2. Dismiss suggestions (shrinks pairs -> full reroute)
      curSugs = [];
      ({ d, v } = build());
      assertColdEqual(d, v, `s${s}:dismiss`);

      // 3. Append a new link at the end (no suggestions -> exercises append-only reuse)
      curConns = [...curConns, { id: `l_add_${s}`, kind: "link", ...pickPair() }];
      ({ d, v } = build());
      assertColdEqual(d, v, `s${s}:add`);

      // 4. Remove a link (alternate last vs interior)
      if (curConns.length > 1) {
        const drop = s % 2 === 0 ? curConns.length - 1 : ri(curConns.length);
        curConns = curConns.filter((_, idx) => idx !== drop);
        ({ d, v } = build());
        assertColdEqual(d, v, `s${s}:remove`);
      }

      // 5. Sub-grid move by 0.1 mm (x or y)
      const moveId = curBoards[ri(curBoards.length)].id;
      curLayout = {
        ...curLayout,
        [moveId]: s % 2 === 0
          ? { x: curLayout[moveId].x + 0.1, y: curLayout[moveId].y }
          : { x: curLayout[moveId].x, y: curLayout[moveId].y + 0.1 },
      };
      ({ d, v } = build());
      assertColdEqual(d, v, `s${s}:move0.1`);

      // 6. Rename a block and an export
      curBoards = curBoards.map((b, idx) => (idx === 0 ? { ...b, name: `LONG_RENAMED_${s}` } : b));
      curExports = [{ ...curExports[0], name: `RENAMED_EXPORT_${s}` }];
      ({ d, v } = build());
      assertColdEqual(d, v, `s${s}:rename`);
    }
  });
});
