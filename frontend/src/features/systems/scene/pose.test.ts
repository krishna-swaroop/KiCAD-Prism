import { describe, expect, it } from "vitest";

import { matrixToFree, matrixToQuat, quatToFree, quatToMatrix } from "./pose";

const R = Math.PI / 180;

/** Column-major T · Rz(rz) · Ry(ry) · Rx(rx), as the engine builds a free pose. */
function freeMatrix(x: number, y: number, z: number, rx: number, ry: number, rz: number): number[] {
  const [cx, sx, cy, sy, cz, sz] = [Math.cos(rx * R), Math.sin(rx * R), Math.cos(ry * R), Math.sin(ry * R),
    Math.cos(rz * R), Math.sin(rz * R)];
  const r = [
    [cz * cy, cz * sy * sx - sz * cx, cz * sy * cx + sz * sx],
    [sz * cy, sz * sy * sx + cz * cx, sz * sy * cx - cz * sx],
    [-sy, cy * sx, cy * cx],
  ];
  return [r[0][0], r[1][0], r[2][0], 0, r[0][1], r[1][1], r[2][1], 0, r[0][2], r[1][2], r[2][2], 0, x, y, z, 1];
}

describe("pose", () => {
  it("reads a free pose back from its matrix", () => {
    expect(matrixToFree(freeMatrix(10, -20, 5.5, 30, -40, 125))).toEqual(
      { x: 10, y: -20, z: 5.5, rx: 30, ry: -40, rz: 125 });
  });

  it("round-trips a matrix through a quaternion", () => {
    const cases: [number, number, number][] = [[0, 0, 0], [90, 0, 0], [0, 180, 0], [10, 20, 30], [-170, 60, 179]];
    for (const angles of cases) {
      const m = freeMatrix(1, 2, 3, ...angles);
      const back = quatToMatrix(matrixToQuat(m));
      back.forEach((v, i) => expect(v).toBeCloseTo(m[i], 9));
    }
  });

  it("gives the engine's pose for a viewer pose", () => {
    const quarter = Math.SQRT1_2;
    expect(quatToFree({ translationMm: [0, 0, 12], rotation: [0, 0, quarter, quarter] }))
      .toEqual({ x: 0, y: 0, z: 12, rx: 0, ry: 0, rz: 90 });
  });
});
