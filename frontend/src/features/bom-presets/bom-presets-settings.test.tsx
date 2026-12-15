import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { forgetServerState } from "@/lib/server-state";
import type { BomPreset } from "@/types/bom-presets";

const mocks = vi.hoisted(() => ({
    listBomPresets: vi.fn(),
    createBomPreset: vi.fn(),
    updateBomPreset: vi.fn(),
    deleteBomPreset: vi.fn(),
}));

vi.mock("@/lib/bom-presets-client", () => ({ ...mocks, BOM_PRESETS_KEY: ["bom-presets"] }));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

import { columnsFromHeaders } from "./bom-preset-form";
import { BomPresetsSettings } from "./bom-presets-settings";

const pixxel: BomPreset = {
    name: "Pixxel BoM V1.0",
    description: "Official release format",
    columns: [
        { field: "${ITEM_NUMBER}", label: "#" },
        { field: "Reference", label: "Reference Designators" },
        { field: "${QUANTITY}", label: "Qty" },
    ],
    group_by: ["Value", "Footprint"],
    sort_field: "Reference",
    filter: "",
    exclude_dnp: false,
    created_at: null,
    updated_at: null,
    updated_by: "admin@example.org",
    etag: '"bom-preset:Pixxel BoM V1.0:1"',
};

beforeEach(() => {
    mocks.listBomPresets.mockResolvedValue({ presets: [pixxel] });
});
afterEach(() => {
    cleanup();
    forgetServerState(["bom-presets"]);
    vi.clearAllMocks();
});

it("lists each preset with its columns in order", async () => {
    render(<BomPresetsSettings />);
    expect(await screen.findByText("Pixxel BoM V1.0")).toBeTruthy();
    expect(screen.getByText("3 columns: # · Reference Designators · Qty")).toBeTruthy();
});

it("turns a pasted spreadsheet header row into columns", () => {
    expect(columnsFromHeaders("#\tReference Designators\tQty\t\n")).toEqual([
        { field: "#", label: "#" },
        { field: "Reference Designators", label: "Reference Designators" },
        { field: "Qty", label: "Qty" },
    ]);
});

it("adds a preset from a pasted header row, then maps a column to its symbol field", async () => {
    mocks.createBomPreset.mockResolvedValue(pixxel);
    render(<BomPresetsSettings />);
    fireEvent.click(await screen.findByRole("button", { name: /Add preset/ }));
    fireEvent.change(screen.getByLabelText("Name"), { target: { value: "Pixxel BoM V1.0" } });
    fireEvent.change(screen.getByLabelText("Paste a header row"), { target: { value: "#\tMFR\tMPN" } });
    fireEvent.click(screen.getByRole("button", { name: "Replace columns with these headers" }));
    fireEvent.change(screen.getByLabelText("Column 2 field"), { target: { value: "Manufacturer" } });
    fireEvent.click(screen.getByRole("button", { name: "Move column 3 up" }));
    fireEvent.click(screen.getByRole("button", { name: "Add preset" }));

    await waitFor(() => expect(mocks.createBomPreset).toHaveBeenCalledTimes(1));
    expect(mocks.createBomPreset.mock.calls[0][0]).toEqual({
        name: "Pixxel BoM V1.0",
        description: "",
        columns: [
            { field: "#", label: "#" },
            { field: "MPN", label: "MPN" },
            { field: "Manufacturer", label: "MFR" },
        ],
        group_by: ["Value", "Footprint"],
        sort_field: "Reference",
        filter: "",
        exclude_dnp: false,
    });
});

it("refuses a comma in a header, since KiCad reads the headers as a comma list", async () => {
    render(<BomPresetsSettings />);
    fireEvent.click(await screen.findByRole("button", { name: "Edit Pixxel BoM V1.0" }));
    fireEvent.change(screen.getByLabelText("Column 3 header"), { target: { value: "Qty, total" } });
    expect(screen.getByRole("alert").textContent).toContain("cannot contain a comma");
    expect((screen.getByRole("button", { name: "Save preset" }) as HTMLButtonElement).disabled).toBe(true);
});

it("saves an edit against the preset it was read as", async () => {
    mocks.updateBomPreset.mockResolvedValue(pixxel);
    render(<BomPresetsSettings />);
    fireEvent.click(await screen.findByRole("button", { name: "Edit Pixxel BoM V1.0" }));
    fireEvent.click(screen.getByLabelText("Leave out do-not-populate parts"));
    fireEvent.click(screen.getByRole("button", { name: "Save preset" }));
    await waitFor(() => expect(mocks.updateBomPreset).toHaveBeenCalledTimes(1));
    expect(mocks.updateBomPreset.mock.calls[0][0]).toBe(pixxel);
    expect(mocks.updateBomPreset.mock.calls[0][1].exclude_dnp).toBe(true);
});
