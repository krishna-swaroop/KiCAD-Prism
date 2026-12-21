import { describe, expect, it } from "vitest";

import type { SystemDocument, SystemView, ViewConnector, ViewOccurrence } from "../api";
import { fitView } from "../use-system";
import { sheetGeometry } from "./geometry";
import { clearSpot, connectorOf, refusal } from "./rules";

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
