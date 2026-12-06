import { describe, expect, it } from "vitest";

import { toggleWire, wiresOf } from "./multi";

const wires = [{ id: "w1" }, { id: "w2" }, { id: "w3" }];

describe("multi-wire selection", () => {
  it("adds and removes wires with a modifier click", () => {
    expect(toggleWire("w1", "w2", wires)).toBe("w1+w2");
    expect(toggleWire("w1+w2", "w3", wires)).toBe("w1+w2+w3");
    expect(toggleWire("w1+w2", "w1", wires)).toBe("w2");
    expect(toggleWire("w1", "w1", wires)).toBeNull();
    expect(toggleWire("e1", "w2", wires)).toBe("w2");
  });

  it("reads only wire items", () => {
    expect(wiresOf("w1+w3", wires)).toEqual(["w1", "w3"]);
    expect(wiresOf("e1", wires)).toEqual([]);
    expect(wiresOf(null, wires)).toEqual([]);
  });
});
