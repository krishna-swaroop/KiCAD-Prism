import { describe, expect, it } from "vitest";

import { lengthMm } from "./length-expr";

describe("length calculations", () => {
  it("adds, multiplies and converts units to mm", () => {
    expect(lengthMm("250")).toBe(250);
    expect(lengthMm("40 + 30 + 40")).toBe(110);
    expect(lengthMm("2 * 150 - 20")).toBe(280);
    expect(lengthMm("1.2 m")).toBe(1200);
    expect(lengthMm("12cm + 5 mm")).toBe(125);
    expect(lengthMm(`5' 3"`)).toBe(1600.2);
    expect(lengthMm("2 ft 6 in")).toBe(762);
    expect(lengthMm("(100 + 20) cm / 2")).toBe(600);
    expect(lengthMm(".5 in")).toBe(12.7);
  });

  it("refuses what is not a length", () => {
    for (const text of ["", "abc", "40 +", "1 / 0", "3 parsecs", "(1 + 2", "4 5"]) expect(lengthMm(text), text).toBeNull();
  });
});
