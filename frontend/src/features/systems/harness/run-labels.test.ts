import { expect, it } from "vitest";

import { seatLabels } from "./run-labels";

const run = (y: number, length = 80) => ({ from: { x: 0, y }, to: { x: 400, y }, length, clear: 10 });

it("leaves a label in the middle when nothing is there", () => {
  expect(seatLabels([run(0)], [])).toEqual([{ x: 200, y: 0, below: false }]);
});

it("moves a label along its run, then under it, off what it would cover", () => {
  expect(seatLabels([run(0)], [{ x: 200, y: -16, r: 10 }])[0]).toMatchObject({ x: 144, below: false });
  const wall = Array.from({ length: 41 }, (_, i) => ({ x: i * 10, y: -16, r: 10 }));
  expect(seatLabels([run(0)], wall)[0]).toMatchObject({ x: 200, below: true });
});

it("keeps the labels of runs that lie together apart", () => {
  const [a, b] = seatLabels([run(0), run(4)], []);
  expect([a.x, a.below]).not.toEqual([b.x, b.below]);
});
