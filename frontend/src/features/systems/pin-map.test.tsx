// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

import type { ViewConnection } from "./api";
import { PinMap } from "./pin-map";

const pin = (number: string, net: string) => ({ number, name: null, type: null, net });
const base = {
  id: "l1", kind: "link", a: { occ: "a", conn: "J1" }, b: { occ: "b", conn: "J2" }, status: "partial", basis: "system",
  pins: [{ a: pin("1", "/GND"), b: pin("9", "/GND"), net: "n" }],
  unpaired: [
    { side: "a", pin: pin("2", "/TX") }, { side: "a", pin: pin("3", "/RX") },
    { side: "b", pin: pin("7", "/UART_IN") }, { side: "b", pin: pin("8", "/TX") },
  ],
  proposed: [{ a: pin("2", "/TX"), b: pin("8", "/TX") }],
} as unknown as ViewConnection;

const turn = (name: string) => fireEvent.mouseDown(screen.getByRole("tab", { name }));

function show(connection = base, canEdit = true) {
  const onMap = vi.fn();
  render(<PinMap connection={connection} names={{ a: "A J1", b: "B J2" }} canEdit={canEdit} onMap={onMap} />);
  turn("Free");
  const side = (title: string) => within(screen.getByRole("list", { name: title }));
  return { onMap, a: side("A J1 · 2 free"), b: side("B J2 · 2 free") };
}
const map = (pinMap: object) => ({ kind: "pin-map", pinMap });

afterEach(cleanup);

it("joins one pin to one pin with two clicks, keeping what is joined", () => {
  const { onMap, a, b } = show();
  fireEvent.click(a.getByText("RX"));
  expect(onMap).not.toHaveBeenCalled();
  fireEvent.click(b.getByText("UART_IN"));
  expect(onMap).toHaveBeenCalledWith(map({ 1: "9", 3: "7" }));
});

it("joins two runs in order", () => {
  const { onMap, a, b } = show();
  fireEvent.click(a.getByText("TX"));
  fireEvent.click(a.getByText("RX"), { shiftKey: true });
  fireEvent.click(b.getByText("UART_IN"));
  expect((screen.getByRole("button", { name: "Join 2 to 1" }) as HTMLButtonElement).disabled).toBe(true);
  fireEvent.click(b.getByText("TX"), { shiftKey: true });
  fireEvent.click(screen.getByRole("button", { name: "Join 2 to 2" }));
  expect(onMap).toHaveBeenCalledWith(map({ 1: "9", 2: "7", 3: "8" }));
});

it("takes the pairs whose nets agree only when asked", () => {
  const { onMap } = show();
  expect(onMap).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "Join 1 by net name" }));
  expect(onMap).toHaveBeenCalledWith(map({ 1: "9", 2: "8" }));
});

it("separates the last pair back to no mapping", () => {
  const { onMap } = show();
  turn("Joined 1");
  fireEvent.click(screen.getByRole("button", { name: "Separate 1" }));
  expect(onMap).toHaveBeenCalledWith(null);
});

it("offers nothing to change without the right to edit", () => {
  const { onMap, a } = show(base, false);
  fireEvent.click(a.getByText("RX"));
  expect(screen.queryByRole("button", { name: /Join|Separate/ })).toBeNull();
  expect(onMap).not.toHaveBeenCalled();
});

it("keeps the join button in place, so the first pick does not move the list", () => {
  const { a } = show();
  const button = screen.getByRole("button", { name: "Join" }) as HTMLButtonElement;
  expect(button.disabled).toBe(true);
  fireEvent.click(a.getByText("RX"));
  expect(screen.getByRole("button", { name: "Join 1 to 0" })).toBe(button);
});

it("leaves a pin joined by hand in its row, saying what it met", () => {
  const onMap = vi.fn();
  const panel = (connection: ViewConnection) => <PinMap connection={connection} names={{ a: "A J1", b: "B J2" }} canEdit onMap={onMap} />;
  const { rerender } = render(panel(base));
  turn("Free");
  const rows = () => screen.getAllByRole("list").map((list) => within(list).getAllByRole("button").map((b) => b.textContent));
  expect(rows()).toEqual([["2TX", "3RX"], ["7UART_IN", "8TX"]]);
  fireEvent.click(screen.getByRole("button", { name: "2 TX" }));
  fireEvent.click(screen.getByRole("button", { name: "7 UART_IN" }));
  rerender(panel({ ...base, proposed: [], unpaired: [base.unpaired[1], base.unpaired[3]], pins: [...base.pins, { a: pin("2", "/TX"), b: pin("7", "/UART_IN"), net: "n2" }] } as unknown as ViewConnection));
  expect(rows()).toEqual([["2→ 7TX", "3RX"], ["7→ 2UART_IN", "8TX"]]);
  expect(screen.getByRole("button", { name: "Join 0 by net name" }).hasAttribute("disabled")).toBe(true);
});

it("extends a run from the pin clicked last", () => {
  const free = { ...base, pins: [], proposed: [], unpaired: ["1", "2", "3", "4", "5"].map((n) => ({ side: "a", pin: pin(n, `/N${n}`) })).concat([{ side: "b", pin: pin("9", "/X") }]) } as unknown as ViewConnection;
  render(<PinMap connection={free} names={{ a: "A J1", b: "B J2" }} canEdit onMap={vi.fn()} />);
  const press = (name: string, keys = {}) => fireEvent.click(screen.getByRole("button", { name }), keys);
  press("1 N1");
  press("3 N3", { metaKey: true });
  press("5 N5", { shiftKey: true });
  const picked = screen.getAllByRole("button", { pressed: true }).map((b) => b.textContent);
  expect(picked).toEqual(["1N1", "3N3", "4N4", "5N5"]);
});

it("keeps the offers that came with the pins in place once a pin is joined", () => {
  const panel = (connection: ViewConnection) => <PinMap connection={connection} names={{ a: "A J1", b: "B J2" }} canEdit onMap={vi.fn()} />;
  const { rerender } = render(panel({ ...base, pins: [], unpaired: [], proposed: [] } as unknown as ViewConnection));
  rerender(panel({ ...base, pins: [], unpaired: [{ side: "a", pin: pin("1", "/A") }, { side: "a", pin: pin("2", "/C") }, { side: "b", pin: pin("1", "/B") }, { side: "b", pin: pin("2", "/D") }], proposed: [] } as unknown as ViewConnection));
  expect(screen.getByRole("button", { name: "Join by pin number" }).hasAttribute("disabled")).toBe(false);
  fireEvent.click(screen.getByRole("button", { name: "1 A" }));
  rerender(panel(base));
  expect(screen.getByRole("button", { name: "Join by pin number" }).hasAttribute("disabled")).toBe(true);
});

it("picks a net's pins side by side with one click, and one of them once they are shown singly", () => {
  const four = { ...base, pins: [], proposed: [], unpaired: [["a", "5"], ["a", "6"], ["b", "1"], ["b", "2"]].map(([side, n]) => ({ side, pin: pin(n, side === "a" ? "/VBUS" : "/VIN") })) } as unknown as ViewConnection;
  const onMap = vi.fn();
  render(<PinMap connection={four} names={{ a: "A J1", b: "B J2" }} canEdit onMap={onMap} />);
  fireEvent.click(screen.getByRole("button", { name: "5–6 VBUS" }));
  fireEvent.click(screen.getByRole("button", { name: "1–2 VIN" }));
  expect(onMap).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "Join 2 to 2" }));
  expect(onMap).toHaveBeenCalledWith(map({ 5: "1", 6: "2" }));
  fireEvent.click(screen.getByRole("button", { name: "Show pins 5–6" }));
  expect(screen.getByRole("button", { name: "5 VBUS" })).toBeTruthy();
});

it("stays on the free pins when the first pair is joined", () => {
  const panel = (connection: ViewConnection) => <PinMap connection={connection} names={{ a: "A J1", b: "B J2" }} canEdit onMap={vi.fn()} />;
  const { rerender } = render(panel({ ...base, pins: [] } as unknown as ViewConnection));
  fireEvent.click(screen.getByRole("button", { name: "2 TX" }));
  fireEvent.click(screen.getByRole("button", { name: "7 UART_IN" }));
  rerender(panel(base));
  expect(screen.getByRole("tab", { name: "Free" }).getAttribute("aria-selected")).toBe("true");
});

it("joins picked pins as the lists show them, whatever order they were clicked in", () => {
  const { onMap, a, b } = show();
  fireEvent.click(a.getByText("RX"));
  fireEvent.click(a.getByText("TX"), { ctrlKey: true });
  fireEvent.click(b.getByText("UART_IN"));
  fireEvent.click(b.getByText("TX"), { ctrlKey: true });
  fireEvent.click(screen.getByRole("button", { name: "Join 2 to 2" }));
  expect(onMap).toHaveBeenCalledWith(map({ 1: "9", 2: "7", 3: "8" }));
});

it("keeps two nets of one short name apart, and lets a mate join nothing", () => {
  const pins = [{ a: pin("1", "/P1/SDA"), b: pin("1", "/X/SDA"), net: "n" }, { a: pin("2", "/P2/SDA"), b: pin("2", "/Y/SDA"), net: "m" }];
  const onMap = vi.fn();
  render(<PinMap connection={{ ...base, kind: "mate", pins, unpaired: [], proposed: [] }} names={{ a: "A J1", b: "B J2" }} canEdit onMap={onMap} />);
  expect(screen.getAllByRole("button", { name: /Separate/ })).toHaveLength(2);
  cleanup();
  render(<PinMap connection={{ ...base, kind: "mate", pins: pins.slice(0, 1), unpaired: [], proposed: [] }} names={{ a: "A J1", b: "B J2" }} canEdit onMap={onMap} />);
  fireEvent.click(screen.getByRole("button", { name: /Separate/ }));
  expect(onMap).toHaveBeenCalledWith(map({}));
});
