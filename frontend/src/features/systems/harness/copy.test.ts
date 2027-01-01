import { expect, it } from "vitest";

import type { Op, SystemDocument, ViewOccurrence } from "../api";
import { changesBetween, preview, undoOps } from "../working-copy";
import { copyOps, notCopied, otherNets } from "./copy";

const cav = (at: string, cavity: string) => ({ at, cavity });
const end = (occ: string, subport?: string) => ({ occ, conn: "J1", ...(subport ? { subport } : {}) });
const unit = (id: string, pins: number, closed: string[] = []) => ({
  id, name: id, connectors: [{ name: "J1", pins: Array.from({ length: pins }, (_, i) => ({ number: String(i + 1), name: null, type: closed.includes(String(i + 1)) ? "no_connect" : null, net: null })) }],
}) as unknown as ViewOccurrence;
const SEEN = [unit("a", 4), unit("b", 4), unit("c", 4), unit("d", 4), unit("small", 1), unit("shut", 4, ["2"])];

const BASE = preview({ occurrences: SEEN.map((o) => ({ id: o.id, name: o.name })) } as unknown as SystemDocument, [
  { op: "add-subport", id: "sp1", occ: "a", conn: "J1", name: "Fan", pins: ["1", "2"] },
  { op: "connect", id: "l1", kind: "link", a: end("a", "sp1"), b: end("b"), mapping: { kind: "pin-map", pinMap: { 1: "2", 2: "1" } }, testOnly: true },
  { op: "add-harness", id: "h1", name: "Fan", links: ["l1"], content: {
    defaults: { awg: 24 }, ends: [{ id: "c1", kind: "connector", ...end("a"), part: "HSG" }, { id: "c2", kind: "connector", ...end("b") }, { id: "t1", kind: "lead" }],
    wires: [{ id: "w1", a: cav("c1", "1"), b: cav("c2", "2"), color: "red" }, { id: "w4", a: cav("c1", "2"), b: cav("c2", "1") }],
    bundles: [{ id: "b1", a: "c1", b: "c2", lengthMm: 250, measured: { tool: "x", design: "y" }, path: [[0, 0, 0], [1, 0, 0]] }],
  } },
  { op: "set-layout", items: { "h1/c2": { lx: 50, ly: 0 } } },
] as Op[]);
const source = BASE.harnesses![0];
const copy = (to: [string, string][], document = BASE) => copyOps(document, SEEN, source, "Fan 2", new Map(to));
const made = (to: [string, string][]) => { const out = copy(to); if ("error" in out) throw new Error(out.error); return out; };

it("makes the harness again on other connectors, with a link of its own", () => {
  const { id, ops, left } = made([["c1", "c/J1"], ["c2", "d/J1"]]);
  const after = preview(BASE, ops);
  const twin = after.harnesses!.find((h) => h.id === id)!;
  expect(left).toEqual([]);
  expect(twin.ends!.map((e) => [e.id, e.occ, e.part])).toEqual([["c1", "c", "HSG"], ["c2", "d", undefined], ["t1", undefined, undefined]]);
  expect(twin.wires).toEqual(source.wires);
  expect(twin.defaults).toEqual({ awg: 24 });
  expect(twin.bundles).toEqual([{ id: "b1", a: "c1", b: "c2", lengthMm: 250, estimated: true }]);
  expect(after.layout![`${id}/c2`]).toEqual({ lx: 50, ly: 0 });
  const link = after.connections!.find((c) => c.id === twin.links[0].link)!;
  expect(link).toMatchObject({ a: { occ: "c" }, b: { occ: "d" }, testOnly: true, mapping: { pinMap: { 1: "2", 2: "1" } } });
  expect(after.subports!.find((s) => s.id === link.a.subport)).toMatchObject({ occ: "c", name: "Fan", pins: ["1", "2"] });
  expect(after.harnesses![0]).toEqual(source);
  // One undo takes all of it back.
  const back = preview(after, undoOps(after, changesBetween(BASE, after))!);
  expect([back.harnesses, back.connections, back.subports]).toEqual([BASE.harnesses, BASE.connections, BASE.subports]);
});

it("takes a link that is on the sheet and free", () => {
  const sheet = preview(BASE, [{ op: "add-subport", id: "sp2", occ: "c", conn: "J1", name: "Fan", pins: ["1", "2"] }, { op: "connect", id: "l2", kind: "link", a: end("c", "sp2"), b: end("d") }]);
  const out = copy([["c1", "c/J1"], ["c2", "d/J1"]], sheet);
  // It had no mapping yet, so it takes the source's.
  expect("ops" in out && out.ops.map((o) => o.op)).toEqual(["set-mapping", "add-harness", "set-layout"]);
});

it("takes a free link only when it joins the same pins, whichever way it is drawn", () => {
  const taken = (pins: string[], link: object) => {
    const sheet = preview(BASE, [{ op: "add-subport", id: "sp2", occ: "c", conn: "J1", name: "Fan", pins }, { op: "connect", id: "l2", kind: "link", ...link } as Op]);
    const out = copy([["c1", "c/J1"], ["c2", "d/J1"]], sheet);
    if ("error" in out) throw new Error(out.error);
    return [(out.ops.find((o) => o.op === "add-harness") as unknown as { links: string[] }).links[0], out.ops.map((o) => o.op)] as const;
  };
  const map = (pinMap: Record<string, string>) => ({ kind: "pin-map", pinMap });
  const along = { a: end("c", "sp2"), b: end("d") };
  const back = { a: end("d"), b: end("c", "sp2") };
  expect(taken(["2", "1"], { ...along, mapping: map({ 2: "1", 1: "2" }) })).toEqual(["l2", ["add-harness", "set-layout"]]);
  expect(taken(["1", "2"], { ...back, mapping: map({ 2: "1", 1: "2" }) })[0]).toBe("l2");
  expect(taken(["3", "4"], along)[0]).not.toBe("l2");
  expect(taken(["1", "2"], { ...along, mapping: map({ 1: "1", 2: "2" }) })[0]).not.toBe("l2");
});

it("takes a free link with a mapping when the wires of an unmapped one agree with it", () => {
  const unmapped = { ...BASE, connections: BASE.connections!.map(({ mapping: _, ...c }) => c) } as SystemDocument;
  const taken = (link: object) => {
    const sheet = preview(unmapped, [{ op: "add-subport", id: "sp2", occ: "c", conn: "J1", name: "Fan", pins: ["1", "2"] }, { op: "connect", id: "l2", kind: "link", ...link } as Op]);
    const out = copyOps(sheet, SEEN, unmapped.harnesses![0], "Fan 2", new Map([["c1", "c/J1"], ["c2", "d/J1"]]));
    if ("error" in out) throw new Error(out.error);
    return (out.ops.find((o) => o.op === "add-harness") as unknown as { links: string[] }).links[0];
  };
  const along = { a: end("c", "sp2"), b: end("d") };
  const map = (pinMap: Record<string, string>) => ({ kind: "pin-map", pinMap });
  expect(taken({ ...along, mapping: map({ 1: "2", 2: "1" }) })).toBe("l2");
  expect(taken({ a: end("d"), b: end("c", "sp2"), mapping: map({ 2: "1", 1: "2" }) })).toBe("l2");
  expect(taken({ ...along, mapping: map({ 1: "1", 2: "2" }) })).not.toBe("l2");
  expect(taken({ ...along, mapping: { kind: "by-number" } })).not.toBe("l2");
});

it("says when the free link joins other pins", () => {
  const whole = preview(BASE, [
    { op: "connect", id: "l3", kind: "link", a: end("a"), b: end("d"), mapping: { kind: "by-number" } },
    { op: "connect", id: "l4", kind: "link", a: end("c"), b: end("b"), mapping: { kind: "pin-map", pinMap: { 3: "1" } } },
  ] as Op[]);
  const twin = { id: "h3", name: "Whole", links: [{ link: "l3" }], ends: [{ id: "c1", kind: "connector", ...end("a") }, { id: "c2", kind: "connector", ...end("d") }] } as typeof source;
  expect(copyOps({ ...whole, harnesses: [...whole.harnesses!, twin] }, SEEN, twin, "W", new Map([["c1", "c/J1"], ["c2", "b/J1"]]))).toEqual({ error: "L4 joins other pins of these connectors" });
});

it("follows a splice, and compares each link with the wires on its own pins", () => {
  const pair = (occ: string, ids: [string, string]) => ids.map((id, i) => ({ op: "add-subport", id, occ, conn: "J1", name: id, pins: i ? ["3", "4"] : ["1", "2"] }));
  const links = (ids: [string, string], a: string, sps: [string, string], b: string, maps?: Record<string, string>[]) => ids.map((id, i) => ({ op: "connect", id, kind: "link", a: end(a, sps[i]), b: end(b), ...(maps ? { mapping: { kind: "pin-map", pinMap: maps[i] } } : {}) }));
  const taken = (wires: object[], nodes: object[], maps: Record<string, string>[]) => {
    const from = preview({ occurrences: BASE.occurrences } as SystemDocument, [...pair("a", ["sa", "sb"]), ...links(["l1", "l2"], "a", ["sa", "sb"], "b")] as Op[]);
    const twin = { id: "h1", name: "Two", links: [{ link: "l1" }, { link: "l2" }], nodes, wires, ends: [{ id: "c1", kind: "connector", ...end("a") }, { id: "c2", kind: "connector", ...end("b") }] } as unknown as typeof source;
    const sheet = preview({ ...from, harnesses: [twin] }, [...pair("c", ["sc", "sd"]), ...links(["l3", "l4"], "c", ["sc", "sd"], "d", maps)] as Op[]);
    const out = copyOps(sheet, SEEN, twin, "W", new Map([["c1", "c/J1"], ["c2", "d/J1"]]));
    if ("error" in out) throw new Error(out.error);
    return (out.ops.find((o) => o.op === "add-harness") as unknown as { links: string[] }).links;
  };
  const direct = (p: string, q: string, i: number) => ({ id: `w${i}`, a: cav("c1", p), b: cav("c2", q) });
  expect(taken([direct("1", "1", 1), direct("3", "3", 2)], [], [{ 1: "1" }, { 3: "3" }])).toEqual(["l3", "l4"]);
  // One pin of two is not enough.
  expect(taken([direct("1", "1", 1), direct("2", "1", 2)], [], [{ 1: "1", 2: "2" }, { 3: "3" }])[0]).not.toBe("l3");
  const spliced = [{ id: "w1", a: cav("c1", "1"), b: { at: "s1" } }, { id: "w2", a: { at: "s1" }, b: cav("c2", "2") }];
  expect(taken(spliced, [{ id: "s1", kind: "splice" }], [{ 1: "1", 2: "2" }, { 3: "3" }])[0]).not.toBe("l3");
  expect(taken(spliced, [{ id: "s1", kind: "splice" }], [{ 1: "2" }, { 3: "3" }])[0]).toBe("l3");
});

it("says a mate already joins the connectors, whatever its pins", () => {
  const mated = preview(BASE, [{ op: "connect", id: "l3", kind: "link", a: end("a"), b: end("d"), mapping: { kind: "by-number" } }, { op: "connect", id: "m1", kind: "mate", a: end("c"), b: end("b"), mapping: { kind: "by-number" } }] as Op[]);
  const twin = { id: "h3", name: "Whole", links: [{ link: "l3" }], ends: [{ id: "c1", kind: "connector", ...end("a") }, { id: "c2", kind: "connector", ...end("d") }] } as typeof source;
  expect(copyOps({ ...mated, harnesses: [twin] }, SEEN, twin, "W", new Map([["c1", "c/J1"], ["c2", "b/J1"]]))).toEqual({ error: "M1 already joins these connectors" });
});

it("leaves out wires whose pin is not there or is kept unconnected, and says which", () => {
  expect(made([["c1", "c/J1"], ["c2", "small/J1"]]).left).toEqual(["W1 (C2-2)"]);
  expect(made([["c1", "c/J1"], ["c2", "shut/J1"]]).left).toEqual(["W1 (C2-2)"]);
});

it("refuses the connectors a harness already joins, and a harness on a patch connector", () => {
  expect(copy([["c1", "a/J1"], ["c2", "b/J1"]])).toEqual({ error: "Fan already joins these connectors" });
  expect(notCopied(source)).toBeNull();
  expect(notCopied({ ...source, ends: [{ id: "c1", kind: "patch", patch: "pc1", half: "a" }] })).toContain("patch connector");
});

it("says which wired pins are on another net, whatever sheet names them", () => {
  const on = (id: string, nets: (string | null)[]) => ({ id, name: id, connectors: [{ name: "J1", pins: nets.map((net, i) => ({ number: String(i + 1), name: null, type: null, net })) }] }) as unknown as ViewOccurrence;
  const boards = [on("a", ["/FAN/GND", "+5V", "TACH"]), on("x", ["/gnd", "+3V3", "SCL"])];
  // Pin 3 has no wire.
  expect(otherNets(boards, source, source.ends![0], "x/J1")).toEqual([{ number: "2", nets: ["+5V", "+3V3"] }]);
  expect(otherNets([boards[0], on("x", ["GND", null])], source, source.ends![0], "x/J1")).toEqual([]);
});
