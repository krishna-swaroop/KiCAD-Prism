import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import type { ViewConnection } from "./api";
import { MatePinTable } from "./mate-pin-table";

const pin = (number: string, net: string) => ({ number, name: null, type: null, net });
const connection = {
  id: "m10", a: { occ: "obc", conn: "J16" }, b: { occ: "cmbd", conn: "J11" }, unpaired: [],
  pins: [{ a: pin("A22", "/UTXD_AUX"), b: pin("A22", "/OBC1_PAY_AUX_TX"), net: "n" }, { a: pin("A23", "/GND"), b: pin("A23", "/GND"), net: "g" }],
} as unknown as ViewConnection;
const key = "mate.pin-renamed:m10/J16/A22";

describe("MatePinTable", () => {
  it("accepts one renamed pin with a note", () => {
    const onApply = vi.fn(async () => true);
    render(<MatePinTable connection={connection} accepted={[]} canEdit onApply={onApply} onSelect={vi.fn()} />);
    expect(screen.getByText("mapped")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "renamed" }));
    fireEvent.change(screen.getByLabelText("Note"), { target: { value: "same UART" } });
    fireEvent.click(screen.getByRole("button", { name: "Accept" }));
    expect(onApply).toHaveBeenCalledWith([{ op: "accept-finding", key, note: "same UART" }]);
  });

  it("reopens an accepted pin", () => {
    const onApply = vi.fn(async () => true);
    render(<MatePinTable connection={connection} accepted={[{ key, note: "same UART" }]} canEdit onApply={onApply} onSelect={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "accepted" }));
    expect(onApply).toHaveBeenCalledWith([{ op: "unaccept-finding", key }]);
  });
});
