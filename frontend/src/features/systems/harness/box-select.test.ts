import { expect, it } from "vitest";

import type { ViewHarness } from "../api";
import { boxOf, takesLine } from "../select-box";
import { linksIn, wiresIn } from "./box-select";
import type { WiringGeometry } from "./geometry";
import type { RunLine, WiringModel } from "./system-wiring-geometry";

const wire = (id: string, pin: string) => ({ id, a: { at: "c1", cavity: pin }, b: { at: "c2", cavity: pin } });
const harness = { wires: [wire("w1", "1"), wire("w2", "2"), wire("w3", "3")] } as unknown as ViewHarness;
const rows = (at: string) => ["1", "2", "3"].map((cavity, i) => ({ point: { at, cavity }, y: 100 + i * 22 }));
const g = {
  cards: [{ x: 0, rows: rows("c1") }, { x: 1000, rows: rows("c2") }],
  ports: new Map(["1", "2", "3"].flatMap((pin, i) => [[`c1/${pin}`, { x: 372, y: 100 + i * 22, dir: 1 }], [`c2/${pin}`, { x: 1000, y: 100 + i * 22, dir: -1 }]] as const)),
} as unknown as WiringGeometry;

it("takes the wires a box drawn to the left touches", () => {
  expect(wiresIn(harness, g, new Map(), boxOf({ x: 700, y: 130 }, { x: 600, y: 95 }))).toEqual(["w1", "w2"]);
  expect(wiresIn(harness, g, new Map(), boxOf({ x: 601, y: 119 }, { x: 600, y: 125 }))).toEqual(["w2"]);
  expect(wiresIn(harness, g, new Map(), boxOf({ x: 700, y: 300 }, { x: 600, y: 200 }))).toEqual([]);
});

it("takes only the wires a box drawn to the right holds whole", () => {
  expect(wiresIn(harness, g, new Map(), boxOf({ x: 300, y: 95 }, { x: 1010, y: 130 }))).toEqual(["w1", "w2"]);
  expect(wiresIn(harness, g, new Map(), boxOf({ x: 300, y: 160 }, { x: 990, y: 95 }))).toEqual([]);
});

it("takes the wires on the pin rows a box covers, however little of the row", () => {
  expect(wiresIn(harness, g, new Map(), boxOf({ x: 40, y: 160 }, { x: -30, y: 120 }))).toEqual(["w2", "w3"]);
});

it("takes a line that crosses the box with no point of it inside", () => {
  const bent = [{ x: 0, y: 0 }, { x: 200, y: 0 }, { x: 200, y: 400 }];
  const at = (x: number, y: number) => boxOf({ x: x + 20, y: y + 20 }, { x, y });
  expect([takesLine(at(190, 190), bent), takesLine(at(60, 60), bent)]).toEqual([true, false]);
});

it("takes a link once, though two harnesses carry it", () => {
  const model = { runs: [{ key: "a", link: "l1", strands: [1, 2] }, { key: "b", link: "l1", strands: [1, 2] }, { key: "c", link: "l2", strands: [] }] } as unknown as WiringModel;
  const line = (y: number): RunLine => ({ x1: 0, y1: y, x2: 400, y2: y, d: 1 });
  const lines = new Map([["a", line(0)], ["b", line(50)], ["c", line(300)]]);
  expect(linksIn(model, lines, boxOf({ x: 150, y: 90 }, { x: 100, y: -10 }))).toEqual(["l1"]);
  expect(linksIn(model, lines, boxOf({ x: 150, y: 390 }, { x: 100, y: -10 }))).toEqual(["l1", "l2"]);
  expect(linksIn(model, lines, boxOf({ x: -5, y: 250 }, { x: 405, y: 390 }))).toEqual(["l2"]);
  expect(linksIn(model, lines, boxOf({ x: -5, y: -20 }, { x: 405, y: 20 }))).toEqual([]);
  expect(linksIn(model, lines, boxOf({ x: -5, y: -20 }, { x: 405, y: 80 }))).toEqual(["l1"]);
  expect(linksIn(model, lines, boxOf({ x: 100, y: 250 }, { x: 405, y: 390 }))).toEqual([]);
});
