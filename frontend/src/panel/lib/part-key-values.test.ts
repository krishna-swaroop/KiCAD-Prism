import { describe, expect, it } from "vitest";

import { partKeyValues } from "./part-key-values";

describe("part key values", () => {
  it("adds units to bare numbers", () => {
    expect(
      partKeyValues({
        extra_fields: {
          tolerance: "±1%",
          power_dissipation_w: "0.1",
          temp_max_c: "155",
        },
      }),
    ).toBe("±1% · 0.1W · 155°C");
  });

  it("keeps units that are already written", () => {
    expect(
      partKeyValues({
        extra_fields: {
          voltage: "50V",
          tolerance: "10%",
          dielectric: "X7R",
          power_dissipation_w: "100mW",
        },
      }),
    ).toBe("50V · 10% · X7R");
  });

  it("returns nothing when the component has no key fields", () => {
    expect(partKeyValues({ extra_fields: { note: "internal", bom_name: "x" } })).toBe("");
    expect(partKeyValues({})).toBe("");
  });
});
