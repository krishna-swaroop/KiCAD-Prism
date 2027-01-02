import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

import type { ViewHarness } from "../api";
import { filtered, pinOptions, placeOptions } from "./destinations";
import { PickList } from "./pick-list";

afterEach(cleanup);

const pin = (number: string, net: string | null, reserved = false) => ({ number, name: null, net, reserved });
const end = (id: string, conn: string, pins: object[]) => ({ id, kind: "connector", occ: conn, conn, designator: id.toUpperCase(), name: `Board ${conn}`, pins });
const wire = (id: string, a: string, b: string) => {
  const point = (text: string) => { const [at, cavity] = text.split("-"); return { at, cavity }; };
  return { id, designator: id.toUpperCase(), a: point(a), b: point(b), signal: null };
};
const H = {
  ends: [end("c1", "J1", [pin("1", "/TX"), pin("2", "/GND")]), end("c2", "J4", [pin("1", "/GND"), pin("2", "/RX"), pin("3", "/TX"), pin("4", null, true)]), end("c3", "J1", [pin("1", "/GND")])],
  nodes: [{ id: "s1", kind: "splice", designator: "S1" }, { id: "bp1", kind: "branch" }],
  wires: [wire("w1", "c1-2", "c2-1")], proposed: [], bundles: [], cables: [],
} as unknown as ViewHarness;

it("offers connectors and splices, those it is wired to first and its own last", () => {
  expect(placeOptions(H, { at: "c1", cavity: "1" }).map((o) => o.code)).toEqual(["C2 J4", "C3 J1", "S1", "C1 J1"]);
});

it("offers the pin on the same net first, and says what has a taken pin", () => {
  const options = pinOptions(H, { at: "c1", cavity: "1" }, "c2");
  expect(options.map((o) => [o.code, o.detail])).toEqual([["3", undefined], ["2", undefined], ["1", "W1"], ["4", "Reserved"]]);
  // The wire's own pin is not in its way.
  expect(pinOptions(H, { at: "c1", cavity: "2" }, "c2")[0]).toMatchObject({ code: "1" });
});

it("narrows by every word typed, an exact code before a longer one", () => {
  const options = [{ value: "a", code: "C2 J10", label: "Radio" }, { value: "b", code: "C3 J1", label: "Radio" }, { value: "c", code: "C4 J2", label: "Fan" }];
  expect(filtered(options, "j1").map((o) => o.value)).toEqual(["b", "a"]);
  expect(filtered(options, "radio c2").map((o) => o.value)).toEqual(["a"]);
});

it("opens at what is chosen, and stays put under the pointer", () => {
  const seen: string[] = [];
  const was = Element.prototype.scrollIntoView;
  Element.prototype.scrollIntoView = function scrolled(this: Element) { seen.push(this.textContent ?? ""); };
  const options = Array.from({ length: 200 }, (_, i) => ({ value: `v${i}`, code: `P${i}`, label: "" }));
  render(<PickList label="Pin" options={options} value="v150" onPick={() => {}} onClose={() => {}}><div /></PickList>);
  expect(seen.at(-1)).toBe("P150");
  fireEvent.pointerMove(screen.getAllByRole("option")[9]);
  expect(seen.at(-1)).toBe("P150");
  fireEvent.keyDown(screen.getByRole("combobox"), { key: "ArrowDown" });
  expect(seen.at(-1)).toBe("P10");
  Element.prototype.scrollIntoView = was;
});

it("picks from the narrowed list, never what was typed", () => {
  const onPick = vi.fn();
  render(<PickList label="Pin" options={pinOptions(H, { at: "c1", cavity: "1" }, "c2")} onPick={onPick} onClose={() => {}}><div /></PickList>);
  const input = screen.getByRole("combobox");
  fireEvent.change(input, { target: { value: "nothing" } });
  fireEvent.keyDown(input, { key: "Enter" });
  expect(onPick).not.toHaveBeenCalled();
  fireEvent.change(input, { target: { value: "rx" } });
  expect(screen.getAllByRole("option")).toHaveLength(1);
  fireEvent.keyDown(input, { key: "Enter" });
  expect(onPick).toHaveBeenLastCalledWith("2", true);
  fireEvent.click(screen.getByRole("option"));
  expect(onPick).toHaveBeenLastCalledWith("2", false);
});
