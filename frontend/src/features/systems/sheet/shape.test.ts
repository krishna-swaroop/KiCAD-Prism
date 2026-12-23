import { describe, expect, it } from "vitest";

import type { Via } from "../api";
import type { Point, Port } from "./geometry";
import { routeAll, type Box } from "./router";
import { corners, moveRun, runAt } from "./shape";

const G = 1.27;
const port = (x: number, y: number, side: "left" | "right"): Port => ({ end: { x: x * G, y: y * G }, side });
const box = (x: number, y: number, w: number, h: number): Box => ({ x: x * G, y: y * G, w: w * G, h: h * G });
const cells = (points: Point[]) => corners(points).map((p) => `${Math.round(p.x / G)},${Math.round(p.y / G)}`);
const by = (x: number, y: number) => ({ x: x * G, y: y * G });
const walls = [box(0, 0, 18, 30), box(62, 0, 18, 30)];
const wire: [Port, Port] = [port(20, 4, "right"), port(60, 20, "left")];
const line = () => routeAll([wire], walls)[0]!.points;
/** The line once run `index` has moved, as the sheet settles on it. */
const after = (index: number, x: number, y: number, extra: Box[] = [], pairs = [wire]) =>
  moveRun(line(), index, by(x, y)).map((vias) => routeAll(pairs, [...walls, ...extra], [vias])).find((r) => r[0]!.held);

describe("moving a run", () => {
  it("finds the run under the pointer", () => {
    const [, bend] = corners(line());
    expect(runAt(line(), { x: bend.x + 0.2, y: 12 * G })).toEqual({ index: 1, across: false });
    expect(runAt(line(), { x: 21 * G, y: 4 * G })).toEqual({ index: 0, across: true });
  });

  it("takes the runs beside it along", () => {
    const x = Number(cells(line())[1].split(",")[0]);
    const to = x > 40 ? -9 : 9;
    expect(cells(after(1, to, 0)![0]!.points)).toEqual(["20,4", `${x + to},4`, `${x + to},20`, "60,20"]);
  });

  it("leaves the pin's end where it is when the run on it moves", () => {
    const moved = cells(after(0, 0, 6)![0]!.points);
    expect(moved.slice(0, 3)).toEqual(["20,4", "22,4", "22,10"]);
    expect(moved.at(-1)).toBe("60,20");
  });

  it("bends a straight line out and back", () => {
    const straight: [Port, Port] = [port(20, 4, "right"), port(60, 4, "left")];
    const [vias] = moveRun(routeAll([straight], walls)[0]!.points, 0, by(0, 5));
    expect(cells(routeAll([straight], walls, [vias])[0]!.points)).toEqual(["20,4", "22,4", "22,9", "58,9", "58,4", "60,4"]);
  });

  it("does not go where a block is, and is drawn as if never moved while one is there", () => {
    const x = Number(cells(line())[1].split(",")[0]);
    const to = x > 40 ? -9 : 9;
    const inWay = box(x + to - 3, 8, 6, 8);
    expect(after(1, to, 0, [inWay])).toBeUndefined();
    const vias = moveRun(line(), 1, by(to, 0))[0];
    expect(routeAll([wire], [...walls, inWay], [vias])[0]).toEqual(routeAll([wire], [...walls, inWay])[0]);
  });

  it("makes the others go round it", () => {
    const pairs: [Port, Port][] = [[port(20, 8, "right"), port(60, 24, "left")], wire];
    const plain = routeAll(pairs, walls).map((r) => cells(r!.points));
    const via: Via = { x: Number(plain[0][1].split(",")[0]) * G, y: 12 * G, along: "y" };
    const [other, held] = routeAll(pairs, walls, [undefined, [via]]);
    expect([held!.held, other!.blocked]).toEqual([true, undefined]);
    expect(cells(held!.points)[1]).toBe(`${Math.round(via.x / G)},4`);
    expect(cells(other!.points)[1]).not.toBe(plain[0][1]);
  });

  it("follows a block that moves with the rest of the line kept", () => {
    const vias = moveRun(line(), 1, by(-9, 0))[0];
    const x = Math.round(vias[0].x / G);
    const lower: [Port, Port] = [wire[0], port(60, 26, "left")];
    expect(cells(routeAll([lower], walls, [vias])[0]!.points)).toEqual(["20,4", `${x},4`, `${x},26`, "60,26"]);
  });
});
