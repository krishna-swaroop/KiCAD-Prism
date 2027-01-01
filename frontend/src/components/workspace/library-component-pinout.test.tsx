import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";

import * as client from "./catalog-client";
import { PinoutPanel, pastedWires } from "./library-component-pinout";

vi.mock("./catalog-client", async (original) => ({ ...(await original<typeof client>()), readPinout: vi.fn(), savePinout: vi.fn() }));

let part = 0;
const show = (pinout: object, canMutate = true) => {
  vi.mocked(client.readPinout).mockResolvedValue({ lengthMm: null, wires: [], updatedBy: null, updatedAt: null, ...pinout } as client.PinoutPage);
  render(<PinoutPanel componentId={`p${part += 1}`} canMutate={canMutate} />);
};
const type = (label: string, value: string, at = 0) => { const field = screen.getAllByRole("textbox", { name: label })[at]; fireEvent.change(field, { target: { value } }); fireEvent.blur(field); };
beforeEach(() => { vi.mocked(client.savePinout).mockReset(); vi.mocked(client.savePinout).mockResolvedValue({} as never); });

it("saves the wires typed, numbered on, all at once", async () => {
  show({ updatedAt: "t1" });
  fireEvent.click(await screen.findByRole("button", { name: "Add a pinout" }));
  type("Length", "300");
  type("Size", "28 AWG");
  fireEvent.click(screen.getByRole("button", { name: "Add a wire" }));
  expect(client.savePinout).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "Save" }));
  await waitFor(() => expect(client.savePinout).toHaveBeenCalledWith(expect.any(String), { lengthMm: 300, wires: [{ pin: "1", awg: 28, mm2: null }, { pin: "2", awg: 28, mm2: null }] }, "t1"));
  expect(await screen.findByRole("button", { name: "Add a pinout" })).toBeTruthy();
});

it("keeps what was typed when it is refused, and says what is wrong before", async () => {
  show({ wires: [{ pin: "1" }, { pin: "2" }] });
  fireEvent.click(await screen.findByRole("button", { name: "Edit the pinout" }));
  type("Pin", "1", 1);
  expect(screen.getByRole("status").textContent).toBe("Pin 1 is there twice");
  expect(screen.getByRole("button", { name: "Save" }).hasAttribute("disabled")).toBe(true);
  type("Pin", "7", 1);
  vi.mocked(client.savePinout).mockRejectedValue(new Error("Offline"));
  fireEvent.click(screen.getByRole("button", { name: "Save" }));
  await waitFor(() => expect(client.savePinout).toHaveBeenCalled());
  await waitFor(() => expect(screen.getByRole("button", { name: "Save" }).hasAttribute("disabled")).toBe(false));
  expect((screen.getAllByRole("textbox", { name: "Pin" })[1] as HTMLInputElement).value).toBe("7");
});

it("reads rows from a spreadsheet", () => {
  expect(pastedWires("1\tBlack\t28 AWG\n2\tred/white\t0.5 mm²\n\n", false)).toEqual([{ pin: "1", color: "black", awg: 28 }, { pin: "2", color: "red", stripe: "white", mm2: 0.5 }]);
  expect(pastedWires("A1\tB12\tred", true)).toEqual([{ pin: "A1", to: "B12", color: "red" }]);
  expect(pastedWires("1\t\tred", true)).toEqual({ error: "Row 1 has no pin" });
  expect(pastedWires("1\tred\tthick", false)).toEqual({ error: "Row 1: thick is not a wire size" });
});

it("shows a viewer a cable's wires and nothing to change", async () => {
  show({ lengthMm: 500, wires: [{ pin: "1", to: "4", color: "red", awg: 24 }] }, false);
  expect(await screen.findByText("Ready-made cable, 1 × 24 AWG, 500 mm")).toBeTruthy();
  expect(screen.getByText("1 – 4")).toBeTruthy();
  expect(screen.queryByRole("button")).toBeNull();
});
