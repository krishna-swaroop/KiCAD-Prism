import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { SupplyChoice } from "@/types/supply";

vi.mock("./supply-api", () => ({ decideChoices: vi.fn(), chooseSupplyMaker: vi.fn(), otherSupplyMaker: vi.fn(), markPartNumbers: vi.fn() }));

import { MakerChoices } from "./maker-choices";
import { decideChoices } from "./supply-api";

const option = (key: string) => ({ key, spelling: key, spellings: [key], connectors: ["TME"], listings: 1 });
const choices = [
  { part_id: "p1", mpn: "FAM-1", manufacturer: "Acme", kind: "number", options: [option("FAM1TR"), option("FAM1CT")] },
  { part_id: "p2", mpn: "OLD-1", manufacturer: "Toko", kind: "unlisted", options: [option("murata")] },
  { part_id: "p3", mpn: "1N4148", manufacturer: "NXP", kind: "unlisted", options: [option("diotec"), option("cdil")] },
] as unknown as SupplyChoice[];
const decide = vi.mocked(decideChoices);
const onDecided = vi.fn(async () => {});

beforeEach(() => { vi.clearAllMocks(); decide.mockResolvedValue({ decided: 1, failed: [] }); });
afterEach(cleanup);
const show = () => render(<MemoryRouter><MakerChoices choices={choices} onDecided={onDecided} /></MemoryRouter>);

describe("answering several choices at once", () => {
  it("accepts only those with one answer, and leaves the rest to a person", async () => {
    show();
    fireEvent.click(screen.getByRole("checkbox", { name: "Select all" }));
    fireEvent.click(screen.getByRole("button", { name: "Accept (2)" }));
    await waitFor(() => expect(onDecided).toHaveBeenCalled());
    expect(decide).toHaveBeenCalledWith([
      { part_id: "p1", action: "numbers", keys: ["FAM1TR", "FAM1CT"] },
      { part_id: "p2", action: "maker", keys: ["murata"] },
    ]);
  });

  it("says none of these for the selected parts", async () => {
    show();
    fireEvent.click(screen.getByRole("checkbox", { name: "Select 1N4148" }));
    fireEvent.click(screen.getByRole("button", { name: "None of these (1)" }));
    await waitFor(() => expect(decide).toHaveBeenCalledWith([{ part_id: "p3", action: "leave" }]));
  });

  it("does nothing until something is selected", () => {
    show();
    expect((screen.getByRole("button", { name: "Accept (0)" }) as HTMLButtonElement).disabled).toBe(true);
    expect((screen.getByRole("button", { name: "None of these (0)" }) as HTMLButtonElement).disabled).toBe(true);
  });
});
