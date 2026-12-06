import { describe, expect, it } from "vitest";

import type { DocumentHarness, ViewHarness, ViewHarnessEnd } from "../api";
import { addWireOp, endRef } from "./ops";
import { ROW, schematic } from "./schematic";
import { endChoices } from "./wire-ends";

function end(id: string, side: "left" | "right", wires: (string | null)[], backshell = false): ViewHarnessEnd {
  return {
    id, occ: id, occurrence: id.toUpperCase(), conn: "J1", subport: null, side, status: "ok", mpn: null, mount: "board",
    housing: null, contact: null, backshell: null, proposals: { housing: [], contact: [] }, assembly: "a1",
    accessories: backshell ? [{ kind: "backshell", mpn: "BS-1", qty: 1 }] : [],
    cavities: wires.map((wire, i) => ({ number: String(i + 1), name: null, type: null, net: `/N${i + 1}`, wire })),
  };
}

const at = (e: string, cavity: string, termination: "backshell" | "open" | null = null) =>
  ({ end: e, occ: e, conn: "J1", cavity, termination, pin: null });

const shown: ViewHarness = {
  id: "h1", name: "W1", nodes: [], bundles: [], assemblies: [], cables: [], bom: [],
  ends: [end("e1", "left", ["w1", "w2", null]), end("e2", "right", ["w1", null], true)],
  wires: [
    { id: "w1", a: at("e1", "1"), b: at("e2", "1"), signal: "", net: null, awg: 24, colour: null, type: null, cable: null,
      route: null, segments: [], lengthMm: null },
    { id: "w2", a: at("e1", "2"), b: at("e2", "", "open"), signal: "", net: null, awg: 24, colour: null, type: null, cable: null,
      route: null, segments: [], lengthMm: null },
  ],
};
const harness = { id: "h1", name: "W1", ends: [], nodes: [], bundles: [], wires: [{ id: "w1" }, { id: "w2" }] } as unknown as DocumentHarness;

describe("wire end terminations", () => {
  it("gives a card a backshell row when it has one and an open row when a wire ends open there", () => {
    const sch = schematic({}, harness, shown);
    const [left, right] = sch.nodes;
    expect(left.rows.map((r) => r.term ?? r.cavity)).toEqual(["1", "2", "3"]);
    expect(right.rows.map((r) => r.term ?? r.cavity)).toEqual(["1", "2", "backshell", "open"]);
    expect(right.h).toBe(30 + 4 * ROW);
    expect(right.rows.slice(2).map((r) => r.held)).toEqual([false, true]);
    const open = right.rows[3];
    expect(sch.wires.find((w) => w.id === "w2")?.points.at(-1)).toEqual(open.handle);
  });

  it("writes a termination row as {end, termination}", () => {
    expect(endRef({ end: "e2", cavity: "@backshell" })).toEqual({ end: "e2", termination: "backshell" });
    expect(endRef({ end: "e2", cavity: "4" })).toEqual({ end: "e2", cavity: "4" });
    expect(addWireOp(harness, { end: "e1", cavity: "3" }, { end: "e2", cavity: "@open" })).toMatchObject({
      a: { end: "e1", cavity: "3" }, b: { end: "e2", termination: "open" },
    });
  });

  it("offers the terminations, then the port's free cavities and the wire's own", () => {
    expect(endChoices(shown, shown.wires[1], "a")?.map((o) => o.value)).toEqual(["2", "3", "@backshell", "@open"]);
    expect(endChoices(shown, shown.wires[1], "b")?.map((o) => o.value)).toEqual(["2", "@backshell", "@open"]);
  });
});
