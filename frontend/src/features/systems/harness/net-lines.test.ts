import { expect, it } from "vitest";

import { follows, netBlocks, runMoves, type NetLine } from "./net-lines";

const line = (from: string, net: string, to: string | null, place = "C2", look = "red"): NetLine => ({ id: from, net, look, stops: [{ pin: from }, { place, pin: to }] });
const said = (lines: NetLine[]) => netBlocks(lines).map((b) => [b.net, b.count, ...b.runs.map((r) => r.stops.map((s) => s.text).join(">"))]);

it("says pins that count up on both sides as one line, under their net", () => {
  expect(said([line("1", "PWR", "4"), line("2", "PWR", "5"), line("3", "GND", "6"), line("4", "PWR", "9")])).toEqual([["PWR", 3, "1–2>4–5", "4>9"], ["GND", 1, "3>6"]]);
});

it("keeps apart what differs in more than the pin", () => {
  expect(said([line("1", "GND", "1"), line("2", "GND", "2", "C2", "black"), line("3", "GND", "3", "C3", "black"), line("4", "GND", "3", "C3", "black")])).toEqual([["GND", 4, "1>1", "2>2", "3>3", "4>3"]]);
});

it("counts up through letters and leading zeros, never past them", () => {
  expect([follows("A09", "A10"), follows("9", "10"), follows("A1", "B2"), follows("1", "3"), follows("GND", "GND"), follows(null, null), follows("1", null)]).toEqual([true, true, false, false, false, true, false]);
});

it("moves a run of patch pins and swaps what was there", () => {
  const used = new Set(["1", "2", "3", "4", "5"]);
  expect(runMoves(["1", "2"], "4", used, 8)).toEqual({ 1: "4", 2: "5", 4: "1", 5: "2" });
  // Over its own place: only the pins it newly takes give way.
  expect(runMoves(["1", "2", "3"], "2", used, 8)).toEqual({ 1: "2", 2: "3", 3: "4", 4: "1" });
  expect(runMoves(["4", "5"], "6", used, 8)).toEqual({ 4: "6", 5: "7" });
  expect(runMoves(["4", "5"], "8", used, 8)).toBeNull();
});
