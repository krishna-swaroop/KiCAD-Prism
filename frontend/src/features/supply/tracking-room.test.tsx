import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

import type { TrackingRoomAccount } from "@/types/supply";

const api = vi.hoisted(() => ({ getTrackingRoom: vi.fn() }));
vi.mock("./tracking-api", () => api);

import { TrackingRoomSection } from "./tracking-room";

function account(over: Partial<TrackingRoomAccount>): TrackingRoomAccount {
  return {
    connector_ids: ["c1"], name: "Vendor A", assembly_only: false, capacity: 900, free: 0, waiting: 12, searched: 800, carried_percent: 60,
    estimated_per_day: 900, measured_per_day: null, factor: 1, by_tier: { "1": { calls: 900, parts: 885 }, "2": { calls: 0, parts: 0 } },
    yesterday: { expected: 900, spent: 515 }, room: { daily: 0, weekly: 0 }, ...over,
  };
}

afterEach(cleanup);

it("shows the parts tracked at each distributor apart from the room left there", async () => {
  api.getTrackingRoom.mockResolvedValue({
    headline: { daily: { room: 0, limited_by: "Vendor A" }, weekly: { room: 0, limited_by: "Vendor A" } },
    accounts: [
      account({}),
      account({
        connector_ids: ["c2"], name: "Vendor B", free: 820, waiting: 0,
        by_tier: { "1": { calls: 75, parts: 990 }, "2": { calls: 5, parts: 40 } }, room: { daily: 11234, weekly: 70321 },
      }),
    ],
  });
  render(<TrackingRoomSection />);
  expect((await screen.findByRole("heading")).textContent).toBe("Daily call limitVendor A");
  fireEvent.click(screen.getByRole("button", { name: "Per distributor" }));

  expect(screen.getAllByRole("columnheader").map((cell) => cell.textContent)).toEqual([
    "Distributor", "Tier 1 parts", "Tier 2 parts", "Calls a day", "Room for tier 1", "Room for tier 2", "Based on",
  ]);
  const row = screen.getByRole("rowheader", { name: "Vendor B" }).closest("tr")!;
  expect(within(row).getAllByRole("cell").slice(0, 5).map((cell) => cell.textContent)).toEqual([
    "990", "40", "80 of 900", (11000).toLocaleString(), (70000).toLocaleString(),
  ]);
});
