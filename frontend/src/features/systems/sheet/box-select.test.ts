import { expect, it } from "vitest";

import { boxOf } from "../select-box";
import { itemsIn } from "./box-select";
import type { SheetGeometry } from "./geometry";

const geometry = {
  items: [{ id: "a", x: 0, y: 0, w: 30, h: 20 }, { id: "b", x: 100, y: 0, w: 30, h: 20 }],
  wires: [{ id: "m1", points: [{ x: 32, y: 10 }, { x: 60, y: 10 }, { x: 60, y: 15 }, { x: 98, y: 15 }] }],
} as unknown as SheetGeometry;

it("takes what is wholly inside when drawn to the right", () => {
  expect(itemsIn(geometry, boxOf({ x: -5, y: -5 }, { x: 99, y: 25 }))).toEqual(["a", "m1"]);
  expect(itemsIn(geometry, boxOf({ x: 5, y: -5 }, { x: 200, y: 25 }))).toEqual(["b", "m1"]);
});

it("takes whatever it touches when drawn to the left", () => {
  expect(itemsIn(geometry, boxOf({ x: 62, y: 25 }, { x: 25, y: 18 }))).toEqual(["a"]);
  expect(itemsIn(geometry, boxOf({ x: 110, y: 13 }, { x: 55, y: 11 }))).toEqual(["b", "m1"]);
});
