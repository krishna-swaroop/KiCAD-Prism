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
