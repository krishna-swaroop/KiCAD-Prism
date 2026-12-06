import { describe, expect, it } from "vitest";

import { withField } from "./wire-spec-fields";

describe("withField", () => {
  it("sets and unsets one field, leaving null when nothing is left", () => {
    expect(withField(undefined, "wallMm", 0.2)).toEqual({ wallMm: 0.2 });
    expect(withField({ wallMm: 0.2, insulation: "PTFE" }, "wallMm", undefined)).toEqual({ insulation: "PTFE" });
    expect(withField({ wallMm: 0.2 }, "wallMm", undefined)).toBeNull();
  });
});
