import { expect, it } from "vitest";

import type { ViewHarness } from "../api";
import type { Port } from "./geometry";
import { trunksOf } from "./trunks";

const ROW = 22;
const ports = new Map<string, Port>([["c1", 0, 1], ["c2", 400, -1]].flatMap(([at, x, dir]) => Array.from({ length: 12 }, (_, i) => [`${at}/${i + 1}`, { x: Number(x), y: i * ROW, dir: Number(dir) }] as const)));
const wire = (id: string, a: string, b: string, more: object = {}) => ({ id, a: { at: a.split("/")[0], cavity: a.split("/")[1] }, b: { at: b.split("/")[0], cavity: b.split("/")[1] }, ...more });
const harness = (wires: object[], cables: object[]) => ({ wires, cables }) as unknown as ViewHarness;
const first = (d: string) => d.match(/^M(-?[\d.]+) (-?[\d.]+)/)!.slice(1).map(Number);

it("brings a pair together, winds each wire over and under the other, and parts them at their pins", () => {
  const { trunks, strands } = trunksOf(harness([wire("w1", "c1/1", "c2/5"), wire("w2", "c1/2", "c2/3"), wire("w3", "c1/3", "c2/4")], [{ id: "tw1", kind: "twist", wires: ["w1", "w2"] }]), ports);
  expect([trunks.map((t) => t.id), [...strands.keys()]]).toEqual([["tw1"], ["w1", "w2"]]);
  const [a, b] = [strands.get("w1")!, strands.get("w2")!];
  for (const s of [a, b]) expect(Math.abs(s.front.split("M").length - s.back.split("M").length)).toBeLessThanOrEqual(1);
  expect(a.front.split("M").length).toBeGreaterThan(5);
  expect([a.points[0], a.points.at(-1)]).toEqual([{ x: 0, y: 0 }, { x: 400, y: 4 * ROW }]);
  // They cross, and never lie far apart between.
  const inside = a.points.slice(10, -10).map((p, i) => p.y - b.points[i + 10].y);
  expect(Math.max(...inside)).toBeGreaterThan(2);
  expect(Math.min(...inside)).toBeLessThan(-2);
  expect(Math.max(...inside.map(Math.abs))).toBeLessThan(12);
});

it("reads a wire drawn from the far side the same way along as the rest", () => {
  const { strands } = trunksOf(harness([wire("w1", "c1/1", "c2/1"), wire("w2", "c2/2", "c1/2")], [{ id: "tw1", kind: "twist", wires: ["w1", "w2"] }]), ports);
  expect(first(strands.get("w2")!.d)).toEqual([0, ROW]);
});

it("runs a cable's cores beside each other in its jacket, a pair in it twisted, and ends its shield on the jacket", () => {
  const cable = { id: "cb1", kind: "cable", shielded: true, wires: ["w1", "w2", "w3", "w4"] };
  const { trunks, strands } = trunksOf(harness([wire("w1", "c1/1", "c2/1"), wire("w2", "c1/2", "c2/2", { twist: "tw1" }), wire("w3", "c1/3", "c2/3", { twist: "tw1" }), wire("w4", "c1/4", "c2/4", { core: "S" })],
    [{ id: "tw1", kind: "twist", wires: ["w2", "w3"] }, cable]), ports);
  expect(trunks.map((t) => [t.id, t.inner.map((i) => i.id)])).toEqual([["cb1", ["tw1"]]]);
  expect([strands.get("w1")!.back, strands.get("w4")!.front]).toEqual(["", ""]);
  expect(strands.get("w2")!.back).not.toBe("");
  for (const id of ["w1", "w2", "w3"]) for (const p of strands.get(id)!.points.slice(12, 20)) expect(Math.abs(p.y - ROW)).toBeLessThan(trunks[0].width / 2 + 1);
});

it("leaves alone a twist of one wire and a group with an end it cannot place", () => {
  expect(trunksOf(harness([wire("w1", "c1/1", "c2/1"), wire("w2", "c9/1", "c2/2")], [{ id: "tw1", kind: "twist", wires: ["w1", "w2"] }]), ports)).toEqual({ trunks: [], strands: new Map() });
});

it("keeps the shape of what has not moved", () => {
  const h = harness([wire("w1", "c1/1", "c2/1"), wire("w2", "c1/2", "c2/2"), wire("w3", "c1/3", "c2/3"), wire("w4", "c1/4", "c2/4")], [{ id: "tw1", kind: "twist", wires: ["w1", "w2"] }, { id: "tw2", kind: "twist", wires: ["w3", "w4"] }]);
  const kept = new Map();
  const before = trunksOf(h, ports, kept).strands;
  const after = trunksOf(h, new Map([...ports, ["c1/3", { x: 0, y: 200, dir: 1 }]]), kept).strands;
  expect([after.get("w1") === before.get("w1"), after.get("w3") === before.get("w3")]).toEqual([true, false]);
});
