import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

const acceptMatched = vi.fn();
const rejectSupplyListings = vi.fn();
vi.mock("./supply-api", () => ({
  acceptMatched: (...args: unknown[]) => acceptMatched(...args),
  rejectSupplyListings: (...args: unknown[]) => rejectSupplyListings(...args),
  undoLearnedAlias: vi.fn(),
  undoSettledPart: vi.fn(),
}));

import { MatchedByPrism } from "./matched-by-prism";

const listings = [{ part_id: "p", mpn: "AD587JN", manufacturer: "Analog Devices", listed_mpn: "AD587JNZ", listed_manufacturer: "Analog Devices Inc.", listing_ids: ["a", "b"] }];
const onDecided = vi.fn(async () => undefined);

function show(canDecide = true) {
  render(<MemoryRouter><MatchedByPrism matched={{ total: listings.length, aliases: [], parts: [], listings }} canDecide={canDecide} onDecided={onDecided} /></MemoryRouter>);
  fireEvent.click(screen.getByRole("button", { name: /Matched by Prism/ }));
}

describe("a listing Prism counts under another number", () => {
  beforeEach(() => { vi.clearAllMocks(); });

  it("is undone or accepted at every distributor at once", async () => {
    show();
    expect(screen.getByText(/listed as AD587JNZ by Analog Devices Inc\./)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Undo" }));
    await waitFor(() => expect(onDecided).toHaveBeenCalledTimes(1));
    expect(rejectSupplyListings).toHaveBeenCalledWith(["a", "b"]);
    fireEvent.click(screen.getByRole("button", { name: "Accept" }));
    await waitFor(() => expect(acceptMatched).toHaveBeenCalledWith([], [], ["a", "b"]));
  });

  it("is only shown to someone who cannot decide", () => {
    show(false);
    expect(screen.queryByRole("button", { name: "Undo" })).toBeNull();
  });
});
