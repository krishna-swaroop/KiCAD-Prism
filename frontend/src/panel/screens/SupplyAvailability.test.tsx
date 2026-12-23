import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import type { PanelSupply } from "@/panel/lib/panel-api";
import { SupplyAvailability } from "./SupplyAvailability";

const baseSupply: PanelSupply = {
  sources: [],
  summary: {
    part_id: "p1",
    status: "ok",
    stock: 1200,
    distributors: 2,
    lifecycle: "active",
    unit_price: "0.42",
    price_quantity: 100,
    currency: "USD",
    fetched_at: "2026-12-22T12:00:00Z",
    watched: true,
  },
  offers: [
    {
      connector: "Mouser",
      provider: "mouser",
      sku: "595-LM358DR",
      stock: 1200,
      incoming: [[5000, "2027-01-15"], [2000, null]],
      marketplace: false,
      unit_price: "0.42",
      currency: "USD",
      moq: 1,
      lead_time_days: null,
      product_url: "https://www.mouser.com/ProductDetail/595-LM358DR",
      fetched_at: "2026-12-22T12:00:00Z",
    },
    {
      connector: "DigiKey IN",
      provider: "digikey",
      sku: "296-1014-1-ND",
      stock: 0,
      incoming: [],
      marketplace: false,
      unit_price: null,
      currency: "INR",
      moq: 1,
      lead_time_days: 56,
      product_url: "https://www.digikey.in/en/products/detail/296-1014-1-ND",
      fetched_at: "2026-12-22T12:00:00Z",
    },
  ],
};

describe("SupplyAvailability", () => {
  it("shows expected additional incoming stock on offers that report it", () => {
    render(<SupplyAvailability supply={baseSupply} />);
    expect(screen.getByText("On order: 5,000 due 2027-01-15, 2,000")).toBeInTheDocument();
    expect(screen.getAllByText(/^On order:/)).toHaveLength(1);
  });
});
