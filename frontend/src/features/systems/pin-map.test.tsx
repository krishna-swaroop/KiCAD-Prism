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

function show(connection = base, canEdit = true) {
  const onMap = vi.fn();
  render(<PinMap connection={connection} names={{ a: "A J1", b: "B J2" }} canEdit={canEdit} onMap={onMap} />);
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
