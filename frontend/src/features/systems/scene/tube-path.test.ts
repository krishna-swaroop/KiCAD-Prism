import { describe, expect, it } from "vitest";

import { EXIT_MM, tubeSamples } from "./tube-path";

type V = [number, number, number];
const dist = (a: V, b: V) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

describe("tubeSamples", () => {
  it("leaves each end along its connector normal before turning", () => {
    const s = tubeSamples([[0, 0, 0], [100, 0, 0]], [0, 0, 1], [0, 0, 1]);
    expect(s[0]).toEqual([0, 0, 0]);
    expect(s.at(-1)).toEqual([100, 0, 0]);
    // The first sample after the anchor runs straight up the normal: no sideways move yet.
    expect(s[1][0]).toBeCloseTo(0);
    expect(s[1][2]).toBeGreaterThan(0);
    expect(Math.max(...s.map((p) => p[2]))).toBeLessThanOrEqual(EXIT_MM + 1e-9);
  });

  it("keeps a leg within half the way to the next point", () => {
    const s = tubeSamples([[0, 0, 0], [0, 0, 4]], [0, 0, 1], null);
    expect(Math.max(...s.map((p) => p[2]))).toBeLessThanOrEqual(4);
    expect(s.at(-1)).toEqual([0, 0, 4]);
  });

  it("draws a corner as the arc the bend check reads", () => {
    // 90° corner, segments 10 and 10: L = 5, r = 5, centre (5, 5).
    const s = tubeSamples([[0, 0, 0], [0, 10, 0], [10, 10, 0]]);
    const arc = s.slice(1, -1) as V[];
    expect(arc.length).toBeGreaterThanOrEqual(3);
    for (const p of arc) expect(dist(p, [5, 5, 0])).toBeCloseTo(5, 6);
    expect(arc[0]).toEqual([0, 5, 0]);
    expect(arc.at(-1)![0]).toBeCloseTo(5);
    expect(arc.at(-1)![1]).toBeCloseTo(10);
  });

  it("leaves straight runs, reversals and nodes without a normal as they are", () => {
    expect(tubeSamples([[0, 0, 0], [5, 0, 0], [10, 0, 0]])).toEqual([[0, 0, 0], [5, 0, 0], [10, 0, 0]]);
    expect(tubeSamples([[0, 0, 0], [5, 0, 0], [0, 0, 0]])).toEqual([[0, 0, 0], [5, 0, 0], [0, 0, 0]]);
    expect(tubeSamples([[0, 0, 0], [10, 0, 0]], null, null)).toEqual([[0, 0, 0], [10, 0, 0]]);
  });
});
