import { expect, it } from "vitest";

import type { DocumentHarness, Mapping, SystemDocument, SystemView, ViewHarness } from "./api";
import { fitHarness, fitView } from "./use-system";

const pin = (number: string) => ({ number, name: null, type: null, net: `/N${number}` });
const ends = { a: { occ: "a", conn: "J1" }, b: { occ: "b", conn: "J2" } };
const VIEW = {
  connections: [{
    id: "l1", kind: "link", ...ends, status: "partial", basis: "system", pair: null, pins: [{ a: pin("1"), b: pin("9"), net: "n" }],
    unpaired: [{ side: "a", pin: pin("2") }, { side: "a", pin: pin("3") }, { side: "b", pin: pin("2") }, { side: "b", pin: pin("8") }],
    proposed: [{ a: pin("2"), b: pin("2") }],
  }],
  occurrences: [], harnesses: [],
} as unknown as SystemView;
const joined = (mapping: Mapping | undefined, view = VIEW) => {
  const [c] = fitView(view, { connections: [{ id: "l1", kind: "link", ...ends, mapping }] } as unknown as SystemDocument).connections;
  return { pins: c.pins.map((p) => [p.a.number, p.b.number]), free: c.unpaired.map((u) => `${u.side}${u.pin.number}`), proposed: c.proposed.length };
};

it("shows the pins joined here before the engine has answered, so the next join adds to them", () => {
  expect(joined({ kind: "pin-map", pinMap: { 1: "9", 2: "8" } })).toEqual({ pins: [["1", "9"], ["2", "8"]], free: ["a3", "b2"], proposed: 0 });
  expect(joined(undefined)).toEqual({ pins: [], free: ["a1", "a2", "a3", "b9", "b2", "b8"], proposed: 1 });
});

it("joins and separates pins when the engine offers none, which it says by leaving them out", () => {
  const { proposed: _, ...connection } = VIEW.connections[0];
  const view = { ...VIEW, connections: [connection] } as unknown as SystemView;
  expect(joined({ kind: "pin-map", pinMap: { 1: "9", 2: "8" } }, view)).toEqual({ pins: [["1", "9"], ["2", "8"]], free: ["a3", "b2"], proposed: 0 });
  expect(joined(undefined, view).pins).toEqual([]);
});

it("leaves what the engine answered alone when it is up to date", () => {
  const same = fitView(VIEW, { connections: [{ id: "l1", kind: "link", ...ends, mapping: { kind: "pin-map", pinMap: { 1: "9" } } }] } as unknown as SystemDocument);
  expect(same.connections[0].pins).toBe(VIEW.connections[0].pins);
});

it("keeps what the engine offers a harness connector and where it sits", () => {
  const said = { at: { from: "catalog" }, proposedParts: ["PLUG-4"], proposedContacts: ["CONTACT-22"], proposedBackshell: "SHELL-4", proposedSets: [{ name: "Shielded", housing: "PLUG-4" }], housingIn: "h2" };
  const own = { id: "h1", name: "H", links: [], ends: [{ id: "c1" }] } as unknown as DocumentHarness;
  const derived = { id: "h1", ends: [{ id: "c1", name: "J1", pins: [], ...said }], proposed: [], bom: [] } as unknown as ViewHarness;
  expect(fitHarness(derived, own).ends[0]).toMatchObject(said);
});

it("keeps the identity of untouched harnesses, connections and occurrences across edits, matching a fresh fit", () => {
  const baseDoc = {
    occurrences: [
      { id: "u1", kind: "board", name: "Main", source: { projectId: "p1", commit: "aaaaaaa" } },
      { id: "u2", kind: "board", name: "Aux", source: { projectId: "p2", commit: "bbbbbbb" } },
    ],
    connections: [
      { id: "l1", kind: "link", a: { occ: "u1", conn: "J1" }, b: { occ: "u2", conn: "J1" }, mapping: { kind: "pin-map", pinMap: { 1: "1" } } },
      { id: "m1", kind: "mate", a: { occ: "u1", conn: "J2" }, b: { occ: "u2", conn: "J2" } },
    ],
    patches: [{ id: "pc1", name: "Bulkhead", pinCount: 2, pins: { 1: [{ link: "l1", pin: "1" }] } }],
    harnesses: [
      {
        id: "h1", name: "H1", links: [{ link: "l1" }],
        ends: [{ id: "c1", kind: "connector", occ: "u1", conn: "J1" }, { id: "c2", kind: "patch", patch: "pc1", half: "a" }],
        nodes: [{ id: "s1", kind: "splice" }],
        bundles: [{ id: "b1", a: "c1", b: "c2" }],
        wires: [
          { id: "w1", a: { at: "c1", cavity: "1" }, b: { at: "c2", cavity: "1" }, color: "blue" },
          { id: "w2", a: { at: "c1", cavity: "2" }, b: { at: "c2", cavity: "2" }, color: "red" },
        ],
        cables: [{ id: "cb1", kind: "cable" }],
      },
      {
        id: "h2", name: "H2", links: [],
        ends: [{ id: "c1", kind: "connector", occ: "u2", conn: "J1" }],
        nodes: [], bundles: [], wires: [], cables: [],
      },
    ],
    layout: { u1: { x: 0, y: 0 } },
  } as unknown as SystemDocument;
  const engineView = {
    etag: "v1", status: "ready", retryAfterSeconds: null, exports: [], findings: [], counts: {}, places: [], bom: [],
    suggestions: [{ key: "sug:u1/J3~u2/J3", a: { occ: "u1", conn: "J3" }, b: { occ: "u2", conn: "J3" }, ambiguous: false, nets: { agree: 1, compared: 1 } }],
    subportSuggestions: [{ key: "sps:u1/J1/bus", occ: "u1", conn: "J1", name: "Bus", pins: ["1"], accept: { op: "accept-subport-suggestion" } }],
    occurrences: [
      { id: "u1", kind: "board", name: "Main", source: baseDoc.occurrences![0].source, status: "ready", connectors: [] },
      { id: "u2", kind: "board", name: "Aux", source: baseDoc.occurrences![1].source, status: "ready", connectors: [] },
    ],
    connections: [
      { id: "l1", kind: "link", a: baseDoc.connections![0].a, b: baseDoc.connections![0].b, status: "mapped", basis: "system", pair: null, pins: [{ a: pin("1"), b: pin("1"), net: "n1" }], unpaired: [{ side: "a", pin: pin("2") }], proposed: [], stretches: [], wired: 1, harnesses: ["h1"] },
      { id: "m1", kind: "mate", a: baseDoc.connections![1].a, b: baseDoc.connections![1].b, status: "mapped", basis: "geometry", pair: null, pins: [{ a: pin("1"), b: pin("1"), net: "n2" }], unpaired: [], proposed: [], stretches: [], wired: 0, harnesses: [] },
    ],
    harnesses: [
      { id: "h1", name: "H1", links: baseDoc.harnesses![0].links, defaults: {}, ends: [{ id: "c1", kind: "connector", designator: "C1", name: "Main J1", at: null, assembly: 0, pins: [{ number: "1", name: "V", net: "n1", reserved: false, wires: ["w1"], contact: null, seal: null, plug: null }], proposedParts: [], proposedContacts: [], proposedBackshell: null, wireLengths: {} }], nodes: [], bundles: [], wires: [{ id: "w1", a: baseDoc.harnesses![0].wires![0].a, b: baseDoc.harnesses![0].wires![0].b, designator: "W1", signal: "V", net: "n1", gauge: 22, sizeMm2: 0.34, cutFrom: null, diameterMm: 1.2, cutMm: 100, lengths: { bundlesMm: 100, a: {}, b: {} }, lengthBasis: "bundle", route: ["b1"], assembly: 0 }], cables: [], proposed: [], bom: [] },
      { id: "h2", name: "H2", links: [], defaults: {}, ends: [], nodes: [], bundles: [], wires: [], cables: [], proposed: [], bom: [] },
    ],
    patches: [{ id: "pc1", name: "Bulkhead", kind: "plug-socket", mounting: "loose", part: null, pinCount: 2, harnesses: [["h1"], []], pins: [{ number: "1", on: [{ link: "l1", pin: "1" }], net: "n1", a: ["h1/w1"], b: [] }] }],
  } as unknown as SystemView;

  const first = fitView(engineView, baseDoc);
  // 1. Layout-only move keeps the exact same fitted SystemView object.
  const movedDoc = { ...baseDoc, layout: { u1: { x: 10, y: 20 } } };
  expect(fitView(engineView, movedDoc)).toBe(first);

  // 2. Editing one wire in h1 keeps h2, untouched wire w2, all connections, and all occurrences identical.
  const editedWireDoc = {
    ...baseDoc,
    harnesses: [
      { ...baseDoc.harnesses![0], wires: [{ ...baseDoc.harnesses![0].wires![0], color: "green" }, baseDoc.harnesses![0].wires![1]] },
      baseDoc.harnesses![1],
    ],
  };
  const afterWire = fitView(engineView, editedWireDoc);
  expect(afterWire.occurrences).toBe(first.occurrences);
  expect(afterWire.connections).toBe(first.connections);
  expect(afterWire.harnesses[1]).toBe(first.harnesses[1]);
  expect(afterWire.harnesses[0].wires[1]).toBe(first.harnesses[0].wires[1]);
  expect(afterWire.harnesses[0].wires[0].color).toBe("green");
  // Deep-equal to a completely cold fit against a cloned engineView + cloned doc.
  expect(afterWire).toEqual(fitView(structuredClone(engineView), structuredClone(editedWireDoc)));

  // 3. Renaming one occurrence from baseDoc keeps the other occurrence, connections array, and harnesses array identical.
  expect(fitView(engineView, baseDoc).harnesses).toEqual(first.harnesses);
  const beforeRename = fitView(engineView, baseDoc);
  const renamedDoc = {
    ...baseDoc,
    occurrences: [{ ...baseDoc.occurrences![0], name: "Main Renamed" }, baseDoc.occurrences![1]],
  };
  const afterRename = fitView(engineView, renamedDoc);
  expect(afterRename.occurrences[1]).toBe(first.occurrences[1]);
  expect(afterRename.occurrences[0].name).toBe("Main Renamed");
  expect(afterRename.connections).toBe(beforeRename.connections);
  expect(afterRename.harnesses).toBe(beforeRename.harnesses);
  expect(afterRename.harnesses[0]).toBe(first.harnesses[0]);
  expect(afterRename.harnesses[1]).toBe(first.harnesses[1]);
  expect(afterRename).toEqual(fitView(structuredClone(engineView), structuredClone(renamedDoc)));

  // 4. Growing a patch invalidates only the harness that uses it (h1), not h2.
  const grownPatchDoc = {
    ...baseDoc,
    patches: [{ ...baseDoc.patches![0], pinCount: 3, name: "Bulkhead 2" }],
  };
  const afterPatch = fitView(engineView, grownPatchDoc);
  expect(afterPatch.harnesses[1]).toBe(first.harnesses[1]);
  expect(afterPatch.harnesses[0].ends[1].name).toBe("Bulkhead 2");
  expect(afterPatch.harnesses[0].ends[1].pins).toHaveLength(3);
  expect(afterPatch).toEqual(fitView(structuredClone(engineView), structuredClone(grownPatchDoc)));
});
