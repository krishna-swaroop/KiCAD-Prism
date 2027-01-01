import { expect, it } from "vitest";

import { harnessState, linkState } from "./harness-panel";
import { clearNames, netRows, shortened, type Run } from "./system-wiring-geometry";

it("lists the nets of a connector in pin order, a pair on one row", () => {
  expect(netRows(["GND", "CAN0_P", "CAN0_N", "GND", "PPS_N_CONN", "PPS_P_CONN", "LONE_P", ""])).toMatchObject([
    { name: "GND", count: 2 }, { name: "CAN0_P/N", count: 2 }, { name: "PPS_P/N_CONN", count: 2 }, { name: "LONE_P", count: 1 }, { name: "—", count: 1 },
  ]);
});

it("cuts a long name in the middle, so its end still tells the nets apart", () => {
  expect([shortened("SHORT", 8), shortened("EPC1_UART0_RX_P", 9)]).toEqual(["SHORT", "EPC1…RX_P"]);
});

const run = (done: boolean[], more: Partial<Run> = {}) => ({ link: "l1", harness: "h1", strands: done.map((d) => ({ done: d })), done: done.filter(Boolean).length, unread: false, ...more }) as unknown as Run;
const harness = { ends: [{ kind: "connector", part: "X" }], bundles: [], cables: [] } as never;

it("never calls a link or harness done while pins are unmapped or still being read", () => {
  expect([linkState([run([true, true])]), linkState([run([true, false]), run([false, false])]), linkState([run([])]), linkState([run([], { unread: true })])]).toEqual([undefined, "2 not wired", "Not mapped", null]);
  expect([harnessState(harness, [run([true])]), harnessState(harness, [run([true]), run([])]), harnessState(harness, [run([true, false])]), harnessState(harness, [])]).toEqual([undefined, "Not mapped", "1 not wired", "No links"]);
  expect(harnessState({ ends: [{ kind: "connector" }], bundles: [], cables: [] } as never, [run([true])])).toBe("No housing");
});

it("lifts names off each other and off the cards, and never far from their harness", () => {
  const name = (x: number, y: number) => ({ x, y, w: 100, h: 20 });
  const cards = [{ x: 0, y: 60, w: 50, h: 100 }];
  expect(clearNames([name(200, 100), name(250, 105), name(20, 70)], cards)).toEqual([100, 76, 36]);
  const tall = Array.from({ length: 9 }, (_, i) => ({ x: 0, y: i * 60, w: 50, h: 58 }));
  expect(clearNames([name(20, 500)], tall)).toEqual([500]);
});
