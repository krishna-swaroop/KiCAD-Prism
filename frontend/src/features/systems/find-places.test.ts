import { expect, it } from "vitest";

import type { SystemDocument, SystemView } from "./api";
import { findPlaces } from "./find-places";

const document = { patches: [{ id: "pc1", name: "PC1", pinCount: 9 }, { id: "pc10", name: "PC10", pinCount: 9 }] } as unknown as SystemDocument;
const end = (id: string) => ({ id, designator: id.toUpperCase(), kind: "connector", name: "OBC J4", label: null });
const view = {
  occurrences: [{ id: "u1", name: "OBC", connectors: [{ name: "J4" }, { name: "J40" }] }, { id: "u2", name: "RADIO", connectors: [{ name: "J4" }] }],
  harnesses: [{ id: "h1", name: "Main", ends: [end("c1")], bundles: [{ id: "b2", designator: "B2", label: "Trunk" }] }, { id: "h2", name: "Deck", ends: [end("c1")], bundles: [] }],
} as unknown as SystemView;
const ids = (q: string) => findPlaces(document, view, q).map((p) => p.id);

it("finds a connector by what is printed beside it, the exact one first", () => {
  expect(ids("J4")).toEqual(["u1/J4", "u2/J4", "u1/J40"]);
  expect(ids("obc-j4")).toEqual(["u1/J4", "u1/J40"]);
  expect(ids("PC1")).toEqual(["pc1", "pc10"]);
});

it("tells the harnesses' own numbers apart, and finds a bundle by its name", () => {
  expect(ids("H2-C1")).toEqual(["h2/c1"]);
  expect(ids("c1")).toEqual(["h1/c1", "h2/c1"]);
  expect(ids("trunk")).toEqual(["h1/b2"]);
  expect(ids("j")).toEqual([]);
});
