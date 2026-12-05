import { describe, expect, it } from "vitest";

import type { DocumentHarness, ViewHarness, ViewHarnessBomLine } from "../api";
import { assignOps, rankParts } from "./parts";

const harness: DocumentHarness = {
  id: "h1", name: "H",
  ends: [
    { id: "e1", contact: "C-26", contacts: { "2": "C-26", "3": "C-20" }, accessories: [{ kind: "boot", mpn: "B-1", qty: 2 }] },
    { id: "e2", contact: "C-20" },
  ],
  nodes: [{ id: "sp1", kind: "splice", name: "SP1" }],
  bundles: [{ id: "b1", a: "e1", b: "e2", covering: { kind: "tape" } }],
  wires: [],
};
const shown = {
  ends: [{ id: "e1", cavities: [{ number: "1", wire: "w1" }, { number: "2", wire: "w2" }, { number: "3", wire: null }] }],
  wires: [{ id: "w1", segments: [{ id: "w1" }] }, { id: "w2", segments: [{ id: "w2.1" }, { id: "w2.2" }] }],
} as unknown as ViewHarness;
const line = (kind: string, refs: string[], mpn: string | null = null): ViewHarnessBomLine =>
  ({ assembly: null, kind, mpn, quantity: 1, unit: "pcs", awg: null, colour: null, refs, unknownLength: 0 });

describe("part assignment", () => {
  it("moves a contact part on the end and on each wired cavity that names it", () => {
    expect(assignOps(harness, shown, line("contact", ["e1", "e1"], "C-26"), "C-28")).toEqual([
      { op: "set-harness-end-parts", harness: "h1", end: "e1", contact: "C-28" },
      { op: "set-cavity-contact", harness: "h1", end: "e1", cavity: "2", contact: "C-28" },
    ]);
  });

  it("keeps an accessory's count and a covering's kind", () => {
    expect(assignOps(harness, shown, line("boot", ["e1"]), "B-2")).toEqual([
      { op: "set-end-accessory", harness: "h1", end: "e1", kind: "boot", mpn: "B-2", qty: 2 },
    ]);
    expect(assignOps(harness, shown, line("covering", ["b1"]), "T-1")).toEqual([
      { op: "set-bundle-covering", harness: "h1", bundle: "b1", covering: { kind: "tape", mpn: "T-1" } },
    ]);
  });

  it("types each wire once through its segments, and names splices and cables", () => {
    expect(assignOps(harness, shown, line("wire", ["w2.1", "w2.2"]), "M22759")).toEqual([
      { op: "set-wire", harness: "h1", id: "w2", type: "M22759" },
    ]);
    expect(assignOps(harness, shown, line("splice", ["sp1"]), "S-1")[0]).toEqual({ op: "set-harness-node", harness: "h1", node: "sp1", mpn: "S-1" });
    expect(assignOps(harness, shown, line("cable", ["cb1"]), null)[0]).toEqual({ op: "set-cable", harness: "h1", cable: "cb1", mpn: null });
  });

  it("offers parts of the line's harness role first", () => {
    const parts = [{ mpn: "A" }, { mpn: "B", extra_fields: { harness_role: "contact" } }, { mpn: "" }];
    expect(rankParts(parts, "contact").map((p) => p.mpn)).toEqual(["B", "A"]);
  });
});
