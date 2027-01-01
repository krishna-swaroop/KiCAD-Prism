import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";

import { ApiHttpError } from "@/lib/api";
import type { CatalogComponent } from "@/types/catalog";

import * as client from "./catalog-client";
import { PinoutPanel, pastedWires } from "./library-component-pinout";

vi.mock("./catalog-client", async (original) => ({ ...(await original<typeof client>()), getComponent: vi.fn(), savePinout: vi.fn() }));

const onSaved = vi.fn();
const show = (pinout: object, canMutate = true) => {
  render(<PinoutPanel component={{ id: "p1", revision_id: "r1", manifest_hash: "h1", interface: "wires" in pinout ? { pinout } : {} } as unknown as CatalogComponent} canMutate={canMutate} onSaved={onSaved} />);
};
const type = (label: string, value: string, at = 0) => { const field = screen.getByRole("textbox", { name: label === "Length" ? label : `${label} of wire ${at + 1}` }); fireEvent.change(field, { target: { value } }); fireEvent.blur(field); };
beforeEach(() => { onSaved.mockReset(); vi.mocked(client.savePinout).mockReset(); vi.mocked(client.savePinout).mockResolvedValue({} as CatalogComponent); });

it("saves the wires typed, numbered on, all at once", async () => {
  show({});
  fireEvent.click(await screen.findByRole("button", { name: "Add a pinout" }));
  type("Length", "300");
  type("Size", "28 AWG");
  fireEvent.click(screen.getByRole("button", { name: "Add a wire" }));
  expect(client.savePinout).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "Save" }));
  await waitFor(() => expect(client.savePinout).toHaveBeenCalledWith(expect.any(String), { lengthMm: 300, wires: [{ pin: "1", awg: 28, mm2: null }, { pin: "2", awg: 28, mm2: null }] }, expect.objectContaining({ revision_id: "r1", manifest_hash: "h1" })));
  await waitFor(() => expect(onSaved).toHaveBeenCalledOnce());
});

it("keeps what was typed when it is refused, and says what is wrong before", async () => {
  show({ wires: [{ pin: "1" }, { pin: "2" }] });
  fireEvent.click(await screen.findByRole("button", { name: "Edit the pinout" }));
  type("Pin", "1", 1);
  expect(screen.getByRole("status").textContent).toBe("Pin 1 is there twice");
  expect(["Pin of wire 1", "Pin of wire 2"].map((name) => screen.getByRole("textbox", { name }).getAttribute("aria-invalid"))).toEqual(["true", "true"]);
  fireEvent.click(screen.getByRole("button", { name: "Save" }));
  expect(client.savePinout).not.toHaveBeenCalled();
  type("Pin", "7", 1);
  vi.mocked(client.savePinout).mockRejectedValue(new Error("Offline"));
  fireEvent.click(screen.getByRole("button", { name: "Save" }));
  await waitFor(() => expect(client.savePinout).toHaveBeenCalled());
  await waitFor(() => expect(screen.getByRole("button", { name: "Save" }).hasAttribute("disabled")).toBe(false));
  expect((screen.getByRole("textbox", { name: "Pin of wire 2" }) as HTMLInputElement).value).toBe("7");
});

it("does not save over a field that refused what was typed, and asks before it discards", async () => {
  show({ lengthMm: 300, wires: [{ pin: "1" }] });
  fireEvent.click(await screen.findByRole("button", { name: "Edit the pinout" }));
  type("Length", "long");
  fireEvent.click(screen.getByRole("button", { name: "Save" }));
  expect(client.savePinout).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
  fireEvent.click(await screen.findByRole("button", { name: "Discard" }));
  expect(await screen.findByRole("button", { name: "Edit the pinout" })).toBeTruthy();
});

it("keeps what was typed when someone else changed the part, and then saves over it", async () => {
  show({ lengthMm: 300, wires: [{ pin: "1" }] });
  fireEvent.click(await screen.findByRole("button", { name: "Edit the pinout" }));
  type("Length", "500");
  vi.mocked(client.savePinout).mockRejectedValueOnce(new ApiHttpError(412, "Changed"));
  vi.mocked(client.getComponent).mockResolvedValue({ revision_id: "r1", manifest_hash: "h2", created_by: "them" } as CatalogComponent);
  fireEvent.click(screen.getByRole("button", { name: "Save" }));
  await waitFor(() => expect(client.getComponent).toHaveBeenCalled());
  await waitFor(() => expect(screen.getByRole("button", { name: "Save" }).hasAttribute("disabled")).toBe(false));
  expect(onSaved).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "Save" }));
  await waitFor(() => expect(onSaved).toHaveBeenCalled());
  expect(vi.mocked(client.savePinout).mock.calls.map((c) => [c[1].lengthMm, c[2].manifest_hash])).toEqual([[500, "h1"], [500, "h2"]]);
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
