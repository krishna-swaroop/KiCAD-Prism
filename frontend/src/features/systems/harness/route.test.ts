import { expect, it } from "vitest";

import type { Op, SystemDocument } from "../api";
import { changesBetween, preview, undoOps } from "../working-copy";
import { holdPlaces, placesOf, wiringModel } from "./system-wiring-geometry";
import { addPatch, direct, dropOnto, legsOf, reroute, strandsOf, takeOut, waysOnto, wireOps, type LinkPin, type Routed } from "./route";
import { missingIn, wireEach } from "./missing";
import { linkOf } from "./stretches";

const PINS: LinkPin[] = [{ a: "1", b: "4", net: "CAN_P" }, { a: "2", b: "5", net: "CAN_N" }, { a: "3", b: "6", net: "GND" }];
const pins = new Map(["l1", "l2", "l3"].map((id) => [id, PINS]));
const link = (id: string, a: string, b: string): Op => ({ op: "connect", id, kind: "link", a: { occ: a, conn: "J1" }, b: { occ: b, conn: "J1" } });
const BOARDS = ["a", "b", "c", "d"].map((id): Op => ({ op: "add-occurrence", id, kind: "board", name: id.toUpperCase(), source: {} }));
const START = preview({}, [...BOARDS, link("l1", "a", "b"), link("l2", "c", "b"), link("l3", "a", "d"), { op: "add-patch", id: "pc1", name: "PC1", pinCount: 7 }]);
const done = (r: Routed) => { if ("error" in r) throw new Error(r.error); return r.after; };
const way = (document: SystemDocument, id: string) => legsOf(document, linkOf(document, id)!).map((l) => `${l.stretch.from ?? "a"}>${l.stretch.to ?? "b"} ${l.harness}`);
const wired = (document: SystemDocument, id: string) => legsOf(document, linkOf(document, id)!).map((l) => strandsOf(document, l, PINS).filter((s) => s.done).length);
const wire = (document: SystemDocument, ...links: string[]) => preview(document, wireOps(document, pins, links).ops);

const one = done(waysOnto(START, PINS, "l1", 0, "new")[0]);
const deck = done(waysOnto(one, PINS, "l1", 0, { patch: "pc1" })[0]);

it("puts a link in a new harness, then through a patch connector on to another", () => {
  expect([way(one, "l1"), one.harnesses!.map((h) => h.name)]).toEqual([["a>b h1"], ["Harness 1"]]);
  expect(way(deck, "l1")).toEqual(["a>pc1 h1", "pc1>b h2"]);
  expect(deck.patches![0].pins).toEqual({ 1: [{ link: "l1", pin: "1" }], 2: [{ link: "l1", pin: "2" }], 3: [{ link: "l1", pin: "3" }] });
  expect([wired(deck, "l1"), wired(wire(deck, "l1"), "l1")]).toEqual([[0, 0], [3, 3]]);
});

it("keeps wires, cables and shields that were made from end to end", () => {
  const add = (list: string, what: object[]): Op => ({ op: "add-harness-items", harness: "h1", list, items: what });
  const made = preview(one, [
    add("cables", [{ kind: "cable", part: "CBL", shielded: true }]),
    add("wires", [1, 2].map((n) => ({ a: { at: "c1", cavity: `${n}` }, b: { at: "c2", cavity: `${n + 3}` }, cable: "cb1", core: `${n}`, color: "red", lengthMm: 90 }))),
    add("wires", [{ a: { at: "c1", land: "backshell" }, b: { at: "c2", land: "backshell" }, cable: "cb1", core: "S" }]),
  ]);
  const cut = done(waysOnto(made, PINS, "l1", 0, { patch: "pc1" })[0]);
  expect(wired(cut, "l1")).toEqual([2, 2]);
  for (const h of cut.harnesses!) {
    expect(h.wires!.map((w) => [w.color, w.core, w.lengthMm])).toEqual([["red", "1", undefined], ["red", "2", undefined], [undefined, "S", undefined]]);
    expect(h.cables).toEqual([{ id: "cb1", kind: "cable", part: "CBL", shielded: true }]);
  }
  const back = done(direct(cut, PINS, "l1"));
  expect([way(back, "l1"), wired(back, "l1"), back.patches![0].pins, back.harnesses![1].wires]).toEqual([["a>b h1"], [2], {}, []]);
  // Moved whole, a wire keeps its length.
  const moved = done(waysOnto(done(waysOnto(made, PINS, "l2", 0, "new")[0]), PINS, "l1", 0, { harness: "h2" })[0]);
  expect(moved.harnesses!.find((h) => h.id === "h2")!.wires!.map((w) => w.lengthMm)).toEqual([90, 90, undefined]);
});

it("finds the way through a patch connector from the harness dropped on, either side", () => {
  const two = done(waysOnto(START, PINS, "l1", 0, "new")[0]);
  const both = done(waysOnto(two, PINS, "l1", 0, { patch: "pc1" })[0]);
  // l2 ends where h2 goes; h1 is across the patch connector and new to its other end.
  expect(waysOnto(both, PINS, "l2", 0, { harness: "h1" }).map((r) => way(done(r), "l2"))).toEqual([["a>pc1 h1", "pc1>b h2"], ["a>b h1"]]);
  expect(waysOnto(both, PINS, "l3", 0, { harness: "h1" }).map((r) => way(done(r), "l3"))).toEqual([["a>pc1 h1", "pc1>b h2"], ["a>b h1"]]);
  // Its far end is the near one of l1: it goes in from the other half.
  const turned = preview(both, [link("l9", "d", "a")]);
  expect(linkOf(done(waysOnto(turned, PINS, "l9", 0, { patch: "pc1" })[0]), "l9")!.through).toEqual([{ patch: "pc1", half: "b" }]);
});

it("refuses what does not fit, and says why", () => {
  const second = done(waysOnto(deck, PINS, "l2", 0, { patch: "pc1" })[0]);
  expect(waysOnto(second, PINS, "l3", 0, { patch: "pc1" })[0]).toEqual({ error: "PC1 has 1 spare pin, 3 needed" });
  // What does not fit through it can still go straight.
  expect(waysOnto(second, PINS, "l3", 0, { harness: "h1" }).map((r) => way(done(r), "l3"))).toEqual([["a>b h1"]]);
  expect(waysOnto(deck, [], "l2", 0, { patch: "pc1" })).toEqual([{ error: "Not mapped" }]);
  expect(waysOnto(deck, PINS, "l1", 0, { patch: "pc1" })).toEqual([]);
  const spliced = preview(one, [
    { op: "add-harness-items", harness: "h1", list: "nodes", items: [{ kind: "splice" }] },
    { op: "add-harness-items", harness: "h1", list: "wires", items: [{ a: { at: "c1", cavity: "1" }, b: { at: "s1" } }, { a: { at: "s1" }, b: { at: "c2", cavity: "4" } }] },
  ]);
  expect([wired(spliced, "l1"), waysOnto(spliced, PINS, "l1", 0, { patch: "pc1" })[0]]).toEqual([[1], { error: "W2 is on C2" }]);
});

it("shares a pin only where two links meant it", () => {
  const h = done(waysOnto(done(waysOnto(START, PINS, "l1", 0, "new")[0]), PINS, "l3", 0, { harness: "h1" })[0]);
  const made = wire(h, "l1", "l3").harnesses![0];
  expect(made.wires!.map((w) => w.shared ?? false)).toEqual([false, false, false, true, true, true]);
  const stray = preview(one, [{ op: "add-harness-items", harness: "h1", list: "wires", items: [{ a: { at: "c1", cavity: "1" }, b: { at: "c2", cavity: "9" } }] }]);
  const { ops, refused } = wireOps(stray, pins, ["l1"]);
  expect([(ops[0].items as object[]).length, refused]).toEqual([2, ["C1-1 has W1"]]);
});

it("undoes every kind of drop", () => {
  const full = wire(done(waysOnto(wire(deck, "l1"), PINS, "l2", 0, { patch: "pc1" })[0]), "l2");
  const tries = [
    takeOut(full, PINS, "l1"), direct(full, PINS, "l1"), reroute(full, PINS, "l2", [], ["new"]), waysOnto(full, PINS, "l3", 0, { harness: "h1" })[0], waysOnto(full, PINS, "l1", 1, "new")[0],
  ];
  for (const r of tries) {
    const after = done(r);
    const back = undoOps(after, changesBetween(full, after))!;
    const shape = (d: SystemDocument) => [d.connections!.map((c) => c.through ?? []), d.patches, d.harnesses!.map((h) => [h.id, h.links, h.ends!.map((e) => e.id).sort(), h.wires!.map((w) => w.id)])];
    expect(shape(preview(after, back))).toEqual(shape(full));
  }
});

it("undoes a patch connector along with its place", () => {
  const made = addPatch(START, pins, { link: "l1", index: 0 });
  if ("error" in made) throw new Error(made.error);
  const after = preview(START, [...made.ops, ...holdPlaces(START, wiringModel(START, pins), made.after, [[`p:${made.patch}`, { x: 5, y: 6 }]])]);
  expect([way(after, "l1"), after.patches!.at(-1)!.name, after.layout![made.patch]]).toEqual([["a>pc2 h1", "pc2>b h2"], "PC2", { x: 5, y: 6 }]);
  const back = undoOps(after, changesBetween(START, after))!;
  expect(back.filter((o) => o.op === "set-layout").every((o) => !(made.patch in (o.items as object)))).toBe(true);
  expect(preview(after, back).layout).toEqual({});
});

it("leaves everything where it is when a link is dropped", () => {
  const model = wiringModel(START, pins);
  const places = placesOf(START, model);
  const drop = dropOnto(START, pins, [{ link: "l1", index: 0 }, { link: "l2", index: 0 }], "new", 0, () => true)!;
  if ("error" in drop) throw new Error(drop.error);
  expect([way(drop.after, "l1"), way(drop.after, "l2")]).toEqual([["a>b h1"], ["a>b h1"]]);
  const kept = preview(drop.after, holdPlaces(START, model, drop.after));
  expect(placesOf(kept, wiringModel(kept, pins))).toEqual(places);
});

it("knows which pins of a harness its links still want joined, and makes just those", () => {
  const some = preview(deck, wireEach(deck, pins, [{ link: "l1", pin: "2" }], "h1").ops);
  const left = (document: SystemDocument, id: string) => missingIn(document, document.harnesses!.find((h) => h.id === id) as never, wiringModel(document, pins).runs, pins);
  expect(left(some, "h1").map((m) => [m.pin, m.net, m.a.cavity, m.b.cavity])).toEqual([["1", "CAN_P", "1", "1"], ["3", "GND", "3", "3"]]);
  expect(left(some, "h2")).toHaveLength(3);
  const all = preview(some, wireEach(some, pins, left(some, "h1"), "h1").ops);
  expect(left(all, "h1")).toEqual([]);
  const ids = all.harnesses!.find((h) => h.id === "h1")!.wires!.map((w) => w.id);
  expect(new Set(ids).size).toBe(3);
  // Shared pins across two links in one harness still mark the second wire shared in a batched wireEach.
  const sharedDoc = done(waysOnto(done(waysOnto(START, PINS, "l1", 0, "new")[0]), PINS, "l3", 0, { harness: "h1" })[0]);
  const batched = wireEach(sharedDoc, pins, [{ link: "l1", pin: "1" }, { link: "l3", pin: "1" }], "h1");
  expect(batched.refused).toEqual([]);
  expect(preview(sharedDoc, batched.ops).harnesses![0].wires!.map((w) => w.shared ?? false)).toEqual([false, true]);
});

it("makes no wire that the ones before it already make up for", () => {
  const pair = (a: string, b: string): LinkPin => ({ a, b, net: "GND" });
  const own = new Map([["l1", [pair("1", "1"), pair("2", "2")]], ["l4", [pair("1", "2"), pair("2", "1")]]]);
  const both = preview({}, [...BOARDS, link("l1", "a", "b"), link("l4", "a", "b"), { op: "add-harness", id: "h1", name: "H", links: ["l1", "l4"] }]);
  const wanted = ["l1", "l4"].flatMap((id) => ["1", "2"].map((pin) => ({ link: id, pin })));
  const made = wireEach(both, own, wanted, "h1");
  expect(made.refused).toEqual([]);
  expect(preview(both, made.ops).harnesses![0].wires).toHaveLength(3);
});
