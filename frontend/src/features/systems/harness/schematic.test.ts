import { describe, expect, it } from "vitest";

import type { DocumentHarness, SystemDocument, ViewHarness, ViewHarnessEnd } from "../api";
import { destOf, destOps, pasteOps, pinOptions } from "./destinations";
import { DEST_W, HEAD, NODE_W, ROW, placeOp, related, schematic, wireAt, wirePath } from "./schematic";

function end(id: string, side: "left" | "right", nets: [string, string | null, string | null][]): ViewHarnessEnd {
  return {
    id, occ: id === "e1" ? "obc" : "eps", occurrence: id === "e1" ? "OBC" : "EPS", conn: "J1", subport: null, side, status: "ok",
    mpn: null, mount: "board", housing: null, contact: null, backshell: null, proposals: { housing: [], contact: [] }, assembly: "a1",
    cavities: nets.map(([number, net, wire]) => ({ number, name: net === null ? "DNC" : null, type: null, net, wire })),
  };
}

const wire = (id: string, a: [string, string], b: [string, string], extra: Partial<ViewHarness["wires"][number]> = {}) => ({
  id, a: { end: a[0], occ: "", conn: "J1", cavity: a[1], pin: null }, b: { end: b[0], occ: "", conn: "J1", cavity: b[1], pin: null },
  signal: "", net: null, awg: 24, colour: null, type: null, cable: null, route: null, segments: [], lengthMm: null, ...extra,
});

const shown: ViewHarness = {
  id: "h1", name: "W1", nodes: [], bundles: [], assemblies: [], cables: [], bom: [],
  ends: [
    end("e1", "left", [["1", "/P/CAN_H", "w1"], ["2", "/P/CAN_L", "w2"], ["3", "/P/GND", null], ["4", null, null]]),
    end("e2", "right", [["1", "/Q/GND", null], ["2", "/Q/CAN_H", "w1"], ["3", "/Q/CAN_L", "w2"]]),
  ],
  wires: [
    wire("w1", ["e1", "1"], ["e2", "2"], { colour: { base: "yellow" }, cable: { id: "t1", name: "TP1", core: "1", label: "TP1.1", jacket: false } }),
    wire("w2", ["e1", "2"], ["e2", "3"], { colour: { base: "black" }, cable: { id: "t1", name: "TP1", core: "1", label: "TP1.1", jacket: false } }),
  ],
};
const harness = { id: "h1", name: "W1", ends: [{ id: "e1" }, { id: "e2" }], nodes: [], bundles: [], wires: [{ id: "w1" }, { id: "w2" }] } as unknown as DocumentHarness;

describe("harness schematic", () => {
  it("draws a card per port with a row per cavity and handles facing the other side", () => {
    const sch = schematic({}, harness, shown);
    const [left, right] = sch.nodes;
    expect(left.rows.map((r) => r.signal)).toEqual(["CAN_H", "CAN_L", "GND", "DNC"]);
    expect(left.rows[3].dnc).toBe(true);
    expect(left.rows[0].handle).toEqual({ x: left.x + NODE_W, y: left.y + HEAD + ROW / 2 });
    expect(right.rows[0].handle.x).toBe(right.x);
    expect(left.h).toBe(HEAD + 4 * ROW);
  });

  it("routes each wire on its own lane, black as an outlined core, and marks a twisted pair", () => {
    const sch = schematic({}, harness, shown);
    const lanes = sch.wires.map((w) => w.points[1].x);
    expect(new Set(lanes).size).toBe(2);
    expect(sch.wires[1].black).toBe(true);
    expect(sch.twists).toEqual([expect.objectContaining({ id: "t1", wires: ["w1", "w2"] })]);
  });

  it("widens cards for destinations and keeps a stored place beside the item's other layout", () => {
    const document = { layout: { "h1/e1": { x: 5, y: 6, turnX: 40, sch: { x: 300, y: 200 } } } };
    const sch = schematic(document, harness, shown, { destinations: true });
    expect(sch.nodes[0]).toMatchObject({ x: 300, y: 200, w: NODE_W + DEST_W });
    expect(placeOp(document, "h1", "e1", { x: 410.4, y: 90 })).toEqual({
      op: "set-layout", items: { "h1/e1": { x: 5, y: 6, turnX: 40, sch: { x: 410, y: 90 } } },
    });
  });

  it("lights a card's wires and their far cards, and a wire's twin", () => {
    const sch = schematic({}, harness, shown);
    expect([...related(sch, "w1")!].sort()).toEqual(["e1", "e2", "w1", "w2"]);
    expect(related(sch, null)).toBeNull();
    expect([...related(sch, "b1", [{ id: "b1", wires: ["w1"] }])!].sort()).toEqual(["b1", "e1", "e2", "w1"]);
  });
});

describe("destinations", () => {
  it("names a row's far end and ranks free net matches first, taken and DNC pins disabled", () => {
    expect(destOf(shown, { end: "e1", cavity: "1" })).toEqual({ end: "e2", cavity: "2", wire: "w1" });
    const options = pinOptions(shown, { end: "e1", cavity: "3" }, "e2");
    expect(options[0]).toEqual({ cavity: "1", label: "1 GND", disabled: false });
    expect(options.filter((o) => o.disabled).map((o) => o.cavity)).toEqual(["2", "3"]);
  });

  it("writes add-wire, set-wire or remove-wire", () => {
    expect(destOps(harness, shown, { end: "e1", cavity: "3" }, { end: "e2", cavity: "1" }))
      .toEqual([{ op: "add-wire", harness: "h1", id: "w3", a: { end: "e1", cavity: "3" }, b: { end: "e2", cavity: "1" } }]);
    expect(destOps(harness, shown, { end: "e1", cavity: "1" }, { end: "e2", cavity: "1" }))
      .toEqual([{ op: "set-wire", harness: "h1", id: "w1", a: { end: "e1", cavity: "1" }, b: { end: "e2", cavity: "1" } }]);
    expect(destOps(harness, shown, { end: "e1", cavity: "1" }, null)).toEqual([{ op: "remove-wire", harness: "h1", id: "w1" }]);
  });

  it("fills rows from pasted spreadsheet lines with fresh wire ids", () => {
    const ops = pasteOps(harness, shown, "e1", "3", "EPS J1\t1\ne2\t1\n");
    expect(ops.map((o) => [o.op, o.id])).toEqual([["add-wire", "w3"], ["add-wire", "w4"]]);
  });
});

describe("harness schematic splices", () => {
  const spliced: ViewHarness = {
    ...shown,
    nodes: [{ id: "sp1", kind: "splice", name: "SP1" } as ViewHarness["nodes"][number]],
    wires: [wire("w1", ["e1", "1"], ["sp1", ""]), wire("w2", ["sp1", ""], ["e2", "2"])],
  };

  it("puts a splice on its first wire's row between the cards, the other wire merging into it", () => {
    const sch = schematic({}, harness, spliced);
    const [left, right] = sch.nodes;
    const [a, b] = [left.rows[0].handle, right.rows[1].handle];
    const at = { x: (left.x + left.w + right.x) / 2, y: a.y };
    expect(sch.splices).toEqual([{ id: "sp1", name: "SP1", ...at }]);
    // The trunk row runs straight in; the other row leaves the splice level with it and curves onto its own row.
    const turn = { x: at.x + Math.min(Math.max((b.y - a.y) * 1.5, 30), b.x - at.x), y: b.y };
    expect(sch.wires.map((w) => [w.points, w.merge])).toEqual([[[a, at], undefined], [[at, turn, b], "start"]]);
    expect(wirePath(sch.wires[1])).toMatch(new RegExp(`^M${at.x},${at.y} C[^L]+ ${turn.x},${turn.y} L${b.x},${b.y}$`));
    expect([...(related(sch, "sp1") ?? [])].sort()).toEqual(["e1", "e2", "sp1", "w1", "w2"]);
  });

  it("sits on the row a left and a right wire share, the extra wire merging into it", () => {
    const trunk: ViewHarness = {
      ...spliced,
      wires: [wire("w1", ["e1", "2"], ["sp1", ""]), wire("w2", ["sp1", ""], ["e2", "1"]), wire("w3", ["e1", "1"], ["sp1", ""])],
    };
    const sch = schematic({}, harness, trunk);
    const [left, right] = sch.nodes;
    const row = left.rows[0].handle.y;
    expect(right.rows[0].handle.y).toBe(row);
    expect(sch.splices[0].y).toBe(row);
    const extra = sch.wires.find((w) => w.id === "w1")!;
    const pin = left.rows[1].handle;
    const length = Math.min(Math.max((pin.y - row) * 1.5, 30), sch.splices[0].x - pin.x);
    expect(extra.points).toEqual([pin, { x: sch.splices[0].x - length, y: pin.y }, { x: sch.splices[0].x, y: row }]);
    expect(extra.merge).toBe("end");
  });

  it("finds a merging wire on its curve, and a wire lights the connection through the splice", () => {
    const sch = schematic({}, harness, spliced);
    const [w1, w2] = sch.wires;
    const [s, t] = [w2.points[0], w2.points[1]];
    expect(wireAt(sch, { x: (s.x + t.x) / 2, y: (s.y + t.y) / 2 })?.id).toBe("w2");
    expect(wireAt(sch, { x: (w1.points[0].x + w1.points[1].x) / 2, y: w1.points[0].y + 3 })?.id).toBe("w1");
    expect([...(related(sch, "w1") ?? [])].sort()).toEqual(["e1", "e2", "sp1", "w1", "w2"]);
  });

  it("snaps a splice dragged near a row onto it", () => {
    const sch = schematic({}, harness, spliced, { moved: { sp1: { x: 400, y: 0 } } });
    const row = sch.nodes[0].rows[0].handle.y;
    expect(schematic({}, harness, spliced, { moved: { sp1: { x: 400, y: row - 3 } } }).splices[0].y).toBe(row);
    expect(sch.splices[0].y).toBe(0);
  });

  it("keeps a trunk on a slightly askew card straight, with no kink at the splice", () => {
    const trunk: ViewHarness = { ...spliced, wires: [wire("w1", ["e1", "1"], ["sp1", ""]), wire("w2", ["sp1", ""], ["e2", "1"])] };
    const plain = schematic({}, harness, trunk);
    const card = plain.nodes.find((n) => n.end === "e2")!;
    const doc = { layout: { [`${harness.id}/e2`]: { sch: { x: card.x, y: card.y + 6 } } } } as unknown as SystemDocument;
    const askew = schematic(doc, harness, trunk);
    const right = askew.nodes.find((n) => n.end === "e2")!.rows[0].handle;
    expect(right.y).not.toBe(plain.nodes.find((n) => n.end === "e2")!.rows[0].handle.y);
    const w2 = askew.wires.find((w) => w.id === "w2")!;
    expect([w2.points, w2.merge]).toEqual([[{ x: askew.splices[0].x, y: askew.splices[0].y }, right], undefined]);
  });
  it("splits one wire into two: the shared row runs straight, the other branch curves away from the dot", () => {
    const split: ViewHarness = {
      ...spliced,
      wires: [wire("w1", ["e1", "1"], ["sp1", ""]), wire("w2", ["sp1", ""], ["e2", "2"]), wire("w3", ["sp1", ""], ["e2", "3"])],
    };
    const sch = schematic({}, harness, split);
    const [left, right] = sch.nodes;
    const dot = sch.splices[0];
    expect(dot.y).toBe(left.rows[0].handle.y);
    const branches = sch.wires.filter((w) => w.a === "sp1");
    expect(branches.map((w) => w.merge)).toEqual(["start", "start"]);
    expect(branches.map((w) => w.points.at(-1))).toEqual([right.rows[1].handle, right.rows[2].handle]);
    expect(branches.every((w) => w.points[0].x === dot.x && w.points[0].y === dot.y)).toBe(true);
    expect([...(related(sch, "w3") ?? [])].sort()).toEqual(["e1", "e2", "sp1", "w1", "w2", "w3"]);
  });

  it("lights a card's connections on past its splices", () => {
    const sch = schematic({}, harness, spliced);
    expect([...(related(sch, "e1") ?? [])].sort()).toEqual(["e1", "e2", "sp1", "w1", "w2"]);
    expect([...(related(sch, "e2") ?? [])].sort()).toEqual(["e1", "e2", "sp1", "w1", "w2"]);
  });
});
