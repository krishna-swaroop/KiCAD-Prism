import { describe, expect, it } from "vitest";

import { connectionName, type SystemDocument, type TraceSegment } from "./api";
import { boardUrl, findingTrace, isWire, itemName, readTraceParams, sheetTrace, tracedWires, traceTree, wireStart, withTrace } from "./trace";

const via = (id: string, path = "") => ({ id, kind: "mate" as const, path, harness: null });
const pin = (conn: string, number: string, to: [number, string, string, ReturnType<typeof via>][] = []) => ({
  conn, number, schematicNet: null, to: to.map(([segment, c, n, connection]) => ({ segment, conn: c, number: n, connection })), stop: null,
});
const reached = (segment: number) => ({ segment, connection: via("m1"), part: null, a: { conn: "J1", number: "1" }, b: { conn: "J2", number: "9" }, pins: 1 });
const segment = (at: string, pins: ReturnType<typeof pin>[], from: number | null = null): TraceSegment => ({
  at, name: at, source: { projectId: "p 1", commit: "abc" }, within: [], net: "/CAN_P", from: from === null ? null : reached(from), pins, parts: [], series: [],
});

const document = {
  occurrences: [{ id: "a" }, { id: "p" }, { id: "b" }],
  connections: [
    { id: "m1", kind: "mate", a: { occ: "a", conn: "J1" }, b: { occ: "p", conn: "PORT" } },
    { id: "m2", kind: "mate", a: { occ: "b", conn: "J1" }, b: { occ: "a", conn: "J3" } },
  ],
} as unknown as SystemDocument;

describe("sheetTrace", () => {
  it("lights the wires, connectors and pins on the net, and only those", () => {
    const lit = sheetTrace([segment("a", [pin("J1", "4", [[1, "J2", "9", via("m1")]]), pin("J7", "2")])], document);
    expect([...lit.ids].sort()).toEqual(["a", "m1"]);
    expect([...lit.connectors].sort()).toEqual(["a/J1", "a/J7"]);
    expect([...lit.pins].sort()).toEqual(["a/J1/4", "a/J7/2"]);
  });

  it("lights a package by the port the net enters, not by a connection of the same id inside it", () => {
    const lit = sheetTrace([segment("p/x", [pin("J2", "9", [[0, "J1", "4", via("m1")]]), pin("J5", "1", [[2, "J1", "1", via("m2", "p")]])])], document);
    expect([...lit.ids].sort()).toEqual(["m1", "p"]);
    expect([...lit.pins]).toEqual(["p/PORT/9"]);
  });
});

it("lists each board under the one it was reached from", () => {
  const order = traceTree([segment("a", []), segment("b", [], 0), segment("c", [], 0), segment("d", [], 1)]);
  expect(order.map((o) => `${o.segment.at}${o.depth}`)).toEqual(["a0", "b1", "d2", "c1"]);
});

it("keeps a trace in the URL beside the rest of the page's state", () => {
  const request = { start: { at: "p/x", net: "/A,B&C" }, through: ["x/R1", "x/R2"] };
  const params = withTrace(new URLSearchParams("select=m1&through=old"), request);
  expect(params.get("select")).toBe("m1");
  expect(readTraceParams(new URLSearchParams(params.toString()))).toEqual(request);
  expect(withTrace(params, null).toString()).toBe("select=m1");
  expect(readTraceParams(new URLSearchParams("at=a&conn=J1"))).toBeNull();
});

it("starts from a wire or a patch connector pin, which needs no board", () => {
  const request = { start: { at: "", item: "h1/w7" }, through: [] };
  expect(withTrace(new URLSearchParams("at=a&net=X"), request).toString()).toBe("item=h1%2Fw7");
  expect(readTraceParams(new URLSearchParams("item=h1/w7"))).toEqual(request);
  expect(itemName("h1/w7", [])).toBe("H1-W7");
  expect(itemName("pc1/A 2", [{ id: "pc1", name: "PC1" }] as SystemDocument["patches"])).toBe("PC1 A 2");
});

it("opens a hop on its part, with its net, at the pinned commit", () => {
  const url = new URL(boardUrl(segment("a", []), "sch", "J2")!, "http://x");
  expect(url.pathname).toBe("/project/p%201");
  expect(Object.fromEntries(url.searchParams)).toEqual({ section: "visualizers", tab: "sch", commit: "abc", sel: "J2", nets: "%2FCAN_P" });
  expect(connectionName("m1")).toBe("M1");
});

it("opens the net a finding is about from the pin it lists, and nothing for a harness's wire", () => {
  expect(findingTrace(["a", "a/J1/B16", "b"])).toEqual({ start: { at: "a", conn: "J1", pin: "B16" }, through: [] });
  expect(findingTrace(["h1", "h1/w3", "m2"])).toBeNull();
});

it("names the wires a net runs along as the 3D view does, in this system and inside a package", () => {
  const along = (path: string, wires: string[], parts: string[] = []) => ({ ...via("l1", path), harnesses: [{ id: "h1", wires, parts }] });
  const segments = [segment("a", [pin("J1", "1", [[1, "J2", "4", along("", ["W3"], ["C1"])]])]), segment("pkg/b", [pin("J9", "2", [[2, "J8", "1", along("pkg", ["W7"])]])])];
  expect([...tracedWires(segments as TraceSegment[])].map(([h, ids]) => [h, [...ids]])).toEqual([["h1", ["w3", "c1"]], ["pkg/h1", ["w7"]]]);
});

it("starts a wire's trace in the system its harness belongs to", () => {
  expect(wireStart("h1/w7")).toEqual({ at: "", item: "h1/w7" });
  expect(wireStart("pkg/h1/w7")).toEqual({ at: "pkg", item: "h1/w7" });
});

it("knows a selected wire from a bundle, a connection or several wires", () => {
  const wired = { harnesses: [{ id: "h1", wires: [{ id: "w1" }, { id: "w2" }] }] } as unknown as SystemDocument;
  expect(isWire(wired, "h1/w2")).toBe(true);
  for (const other of ["h1", "h1/b1", "h1/w1,w2", "m1", null]) expect(isWire(wired, other)).toBe(false);
});
