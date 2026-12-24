import { describe, expect, it } from "vitest";

import { netTitle, wireLines } from "./wire-lines";
import { shortened, shortenedApart } from "./system-wiring-geometry";

describe("names cut to fit", () => {
  it("keeps what tells two long names apart", () => {
    const names = ["GROUND_LINK_UART1_RX_P/N", "GROUND_LINK_UART2_RX_P/N"];
    const short = shortenedApart(names, 18);
    expect(new Set(names.map((n) => short.get(n))).size).toBe(2);
    expect(short.get(names[0])).toContain("1_RX_P/N");
    for (const text of short.values()) expect(text.length).toBeLessThanOrEqual(18);
  });
  it("tells names apart whose difference is followed by more than fits", () => {
    const names = ["A".repeat(20) + "1" + "B".repeat(20), "A".repeat(20) + "2" + "B".repeat(20)];
    const short = shortenedApart(names, 10);
    expect(short.get(names[0])).not.toBe(short.get(names[1]));
  });
  it("leaves the rest as it was", () => {
    expect(shortenedApart(["CAN_P", "CAN_P"], 10)).toEqual(new Map([["CAN_P", "CAN_P"]]));
    expect(shortenedApart(["LONG_NAME_OF_A_NET_P"], 10).get("LONG_NAME_OF_A_NET_P")).toBe(shortened("LONG_NAME_OF_A_NET_P", 10));
  });
});

describe("a net's title", () => {
  it("says the far end when it differs, also when it has none", () => {
    expect(netTitle(["PWR", "PWR"], "PWR")).toBe("PWR");
    expect(netTitle(["PWR", "VIN"], "PWR")).toBe("PWR → VIN");
    expect(netTitle(["PWR", ""], "PWR")).toBe("PWR → —");
    expect(netTitle(["", "VIN"], "VIN")).toBe("— → VIN");
    expect(netTitle(undefined, "PWR")).toBe("PWR");
  });
});

it("lists wires from the connector they are looked at from, in pin order", () => {
  const wire = (id: string, a: string, b: string) => ({ id, designator: id.toUpperCase(), signal: "N", a: { at: "c1", cavity: a }, b: { at: "c2", cavity: b } }) as never;
  expect(wireLines([wire("w1", "10", "1"), wire("w2", "2", "3")], "c2").map((l) => l.stops[0].pin)).toEqual(["1", "3"]);
  expect(wireLines([wire("w1", "10", "1"), wire("w2", "2", "3")], "c1").map((l) => l.stops[0].pin)).toEqual(["2", "10"]);
});
