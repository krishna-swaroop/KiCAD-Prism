import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

import type { PackagingSeveral } from "@/types/supply";

vi.mock("./packaging-api", () => ({ listPackagingSeveral: vi.fn() }));
vi.mock("./part-sheet", () => ({ PartSheet: () => null }));
vi.mock("./packaging-pick-dialog", () => ({ PackagingPickDialog: () => null }));

import { listPackagingSeveral } from "./packaging-api";
import { SeveralListings } from "./several-listings";

const item = (mpn: string, picked_by: string) => ({
  part_id: mpn, connector_id: "c1", connector: "TME", provider: "tme", mpn, manufacturer: "Acme", listings: 2, picked_listing: null,
  picked_sku: "S", picked_by, note: "", new_since_pick: 0, saves_calls_a_day: 0,
});

afterEach(cleanup);

it("counts the parts still without a pick in its row, and every part inside", async () => {
  vi.mocked(listPackagingSeveral).mockResolvedValue({ items: [item("OPEN-1", ""), item("DONE-1", "auto"), item("DONE-2", "auto")] as PackagingSeveral[] });
  render(<SeveralListings canDecide={false} />);
  const row = await screen.findByRole("button", { name: /Several listings at a distributor\s*1$/ });
  fireEvent.click(row);
  expect(screen.getByRole("button", { name: "All (3)" }).getAttribute("aria-pressed")).toBe("true");
  fireEvent.click(screen.getByRole("button", { name: "No pick yet (1)" }));
  expect(screen.getByText("OPEN-1")).toBeTruthy();
  expect(screen.queryByText("DONE-1")).toBeNull();
});
