import { describe, expect, it } from "vitest";

import type { ViewHarness, ViewHarnessBomLine } from "../api";
import { bomGroups, connRows, sortRows, wiringOf } from "./connections";

const pin = (number: string, net: string | null) => ({ number, name: null, type: null, net });
const at = (end: string, conn: string, cavity: string, net: string | null) => ({ end, occ: end, conn, cavity, pin: pin(cavity, net) });
const wire = (id: string, a: ReturnType<typeof at>, b: ReturnType<typeof at>, extra: Partial<ViewHarness["wires"][number]> = {}) => ({
  id, a, b, signal: "", net: null, awg: 24, colour: null, type: null, cable: null, route: null, segments: [], lengthMm: null, ...extra,
});

const shown = {
  id: "h1", name: "W1", nodes: [], bundles: [], bom: [],
  ends: [{ id: "e1", occurrence: "OBC" }, { id: "e2", occurrence: "EPS" }],
  assemblies: [{ id: "a1", name: "Assembly 1", ends: [], nodes: [], segments: [] }, { id: "a2", name: "Assembly 2", ends: [], nodes: [], segments: [] }],
  wires: [
    wire("w10", at("e1", "J1", "1", "/P/CAN_H"), at("e2", "J4", "2", "/Q/CAN_H"),
      { cable: { id: "t1", name: "TP1", core: "1", label: "TP1.1", jacket: false }, colour: { base: "yellow" }, lengthMm: 410, segments: [{ id: "s1", assembly: "a1", lengthMm: 200 }, { id: "s2", assembly: "a2", lengthMm: 210 }] }),
    wire("w2", at("e1", "J1", "2", "/P/CAN_L"), at("e2", "J4", "3", "/Q/CAN_L"), { cable: { id: "t1", name: "TP1", core: "1", label: "TP1.1", jacket: false }, colour: { base: "green" }, lengthMm: 90 }),
    wire("w3", at("e1", "J1", "3", "/P/+5V"), at("e2", "J4", "1", "/Q/VBAT"), { awg: 20 }),
  ],
} as unknown as ViewHarness;

describe("connections rows", () => {
  it("gives short endpoints with the pin's net, twins, groups and a net mismatch", () => {
    const [w10, w2, w3] = connRows(shown);
    expect(w10.from).toEqual({ label: "J1.1", signal: "CAN_H", title: "OBC J1.1" });
    expect(w10.cable).toBe("TP1.1");
    expect(w10.twisted).toEqual(["w2"]);
    expect(w2.twisted).toEqual(["w10"]);
    expect(w10.group).toBe("Assembly 1 + Assembly 2");
    expect(w10.net).toBe("CAN_H");
    expect(w10.mismatch).toBeNull();
    expect(w3.mismatch).toBe("+5V / VBAT");
  });

  it("shows a typed signal at both ends and keeps the net mismatch", () => {
    const typed = { ...shown, wires: shown.wires.map((w) => (w.id === "w3" ? { ...w, signal: "PWR_SW", signalTyped: true } : w)) };
    const w3 = connRows(typed)[2];
    expect([w3.from.signal, w3.to.signal]).toEqual(["PWR_SW", "PWR_SW"]);
    expect(w3.mismatch).toBe("+5V / VBAT");
  });

  it("labels and sorts wires by their designators (F16), ids while there are none", () => {
    const refs = { ...shown, designators: { w10: "W1", w2: "W3", w3: "W2" } } as unknown as ViewHarness;
    const rows = connRows(refs);
    expect(rows.map((r) => r.ref)).toEqual(["W1", "W3", "W2"]);
    expect(rows[0].twisted).toEqual(["W3"]);
    expect(sortRows(rows, { column: "id", descending: false }).map((r) => r.id)).toEqual(["w10", "w3", "w2"]);
    expect(connRows(shown).map((r) => r.ref)).toEqual(["w10", "w2", "w3"]);
  });

  it("sorts numerically by id, by length with blanks last, either way", () => {
    const rows = connRows(shown);
    expect(sortRows(rows, { column: "id", descending: false }).map((r) => r.id)).toEqual(["w2", "w3", "w10"]);
    expect(sortRows(rows, { column: "length", descending: false }).map((r) => r.id)).toEqual(["w2", "w10", "w3"]);
    expect(sortRows(rows, { column: "length", descending: true }).map((r) => r.id)).toEqual(["w10", "w2", "w3"]);
  });
});

describe("parts groups", () => {
  it("puts the BOM in harness.design's categories and leaves empty ones out", () => {
    const line = (kind: string): ViewHarnessBomLine => ({ assembly: null, kind, mpn: kind, quantity: 1, unit: "pcs", awg: null, colour: null, refs: [], unknownLength: 0 });
    const groups = bomGroups([line("wire"), line("contact"), line("housing"), line("backshell"), line("patch-plug"), line("seal"), line("covering"), line("label")]);
    expect(groups.map(([c, lines]) => [c, lines.map((l) => l.kind)])).toEqual([
      ["Connectors", ["housing", "backshell", "patch-plug"]], ["Terminals", ["contact"]], ["Accessories", ["seal"]], ["Wires", ["wire"]],
      ["Coverings", ["covering"]], ["Other", ["label"]],
    ]);
  });
});

describe("card wiring (F14)", () => {
  it("gives each wired cavity its wire, far end, gauge and length, from either side", () => {
    const named = { ...shown, designators: { w10: "W1", e2: "C2", e1: "C1" } } as ViewHarness;
    const left = wiringOf(named, "e1");
    expect(left.get("1")).toEqual({ ref: "W1", to: "C2:2", awg: 24, lengthMm: 410 });
    expect(left.get("3")).toMatchObject({ ref: "w3", to: "C2:1", awg: 20 });
    expect(wiringOf(named, "e2").get("2")).toMatchObject({ ref: "W1", to: "C1:1" });
    expect(wiringOf(named, "e9").size).toBe(0);
  });
});
