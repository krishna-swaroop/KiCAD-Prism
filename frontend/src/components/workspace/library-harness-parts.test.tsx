import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { User } from "@/types/auth";
import type { CatalogComponent } from "@/types/catalog";

import type * as Client from "./catalog-client";
import { HarnessPartDialog } from "./library-harness-part-dialog";
import { LibraryHarnessPartsWorkspace } from "./library-harness-parts-workspace";

const client = vi.hoisted(() => ({ searchHarnessParts: vi.fn(), listMetadataFields: vi.fn(), createComponent: vi.fn(), patchComponent: vi.fn() }));
vi.mock("./catalog-client", async (original) => ({ ...(await original<typeof Client>()), ...client }));

const PIN = {
  componentId: "pin", revisionId: "r", revision: 2, type: "contact", name: "PIN-1", mpn: "PIN-1", manufacturer: "Acme", description: "Crimp contact",
  facts: { contactFamily: "SH", gaugeMinAwg: "32", gaugeMaxAwg: "28" }, wires: 0, lengthMm: null, wireSizes: [], workflowStage: "released", updatedAt: "", createdBy: "",
};
const PART = {
  id: "pin", revision_id: "r2", harness_type: "contact", manufacturer: "Acme", mpn: "PIN-1", description: "Crimp contact", datasheet_url: "",
  extra_fields: { harness_role: "contact", harness_contact_family: "SH", harness_gauge_min_awg: "32", harness_gauge_max_awg: "28", rohs: "yes" },
} as unknown as CatalogComponent;

beforeEach(() => {
  client.searchHarnessParts.mockResolvedValue({ items: [PIN], total: 1, page: 1, pages: 1, families: ["SH"] });
  client.listMetadataFields.mockResolvedValue({ items: [] });
  client.createComponent.mockResolvedValue(PART);
  client.patchComponent.mockResolvedValue(PART);
});
afterEach(() => { cleanup(); vi.clearAllMocks(); });

const list = (address = "/") => render(<MemoryRouter initialEntries={[address]}><LibraryHarnessPartsWorkspace user={{ role: "designer" } as User} onOpenPart={vi.fn()} /></MemoryRouter>);
const type = (label: string, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } });

describe("harness parts", () => {
  it("asks for what the address filters by and marks what a part lacks", async () => {
    list("/?harnessType=contact&harnessSize=28+AWG&harnessFamily=SH");
    const row = await screen.findByRole("button", { name: /PIN-1/ });
    expect(Object.fromEntries(client.searchHarnessParts.mock.calls[0][0])).toEqual({ type: "contact", size: "28 AWG", family: "SH", page: "1", page_size: "50" });
    expect(within(row).getByText("32–28 AWG")).toBeTruthy();
    expect(within(row).getByText("No strip length").className).toContain("text-warning-text");
  });

  it("clears every filter at once", async () => {
    client.searchHarnessParts.mockResolvedValue({ items: [], total: 0, page: 1, pages: 1, families: [] });
    list("/?harnessQ=zzz&harnessType=tape");
    fireEvent.click(await screen.findByRole("button", { name: /Clear filters/ }));
    expect(await screen.findByText("No harness parts")).toBeTruthy();
    expect(Object.fromEntries(client.searchHarnessParts.mock.lastCall![0])).toEqual({ page: "1", page_size: "50" });
  });

  it("creates a part with the fields of its type", async () => {
    const onSaved = vi.fn();
    render(<HarnessPartDialog onOpenChange={vi.fn()} onSaved={onSaved} />);
    type("Manufacturer *", "Acme"); type("Part number *", " HSG-4 "); type("Description *", "Housing, 4 way");
    type("Contact family", "SH"); type("Cavities", "4.5");
    const create = screen.getByRole<HTMLButtonElement>("button", { name: "Create" });
    expect(create.disabled).toBe(true);
    expect(screen.getByRole("alert").textContent).toBe("Not a whole number");
    type("Cavities", "4");
    fireEvent.click(create);
    await waitFor(() => expect(onSaved).toHaveBeenCalled());
    expect(client.createComponent).toHaveBeenCalledWith({
      value: "HSG-4", manufacturer: "Acme", manufacturer_part_number: "HSG-4", description: "Housing, 4 way", datasheet: "", change_summary: "Create harness part",
      extra_fields: { harness_role: "housing", harness_contact_family: "SH", harness_cavities: "4" },
    });
  });

  it("keeps a part's other fields when one is changed", async () => {
    render(<HarnessPartDialog part={PART} onOpenChange={vi.fn()} onSaved={vi.fn()} />);
    expect(screen.getByLabelText<HTMLInputElement>("Wire size").value).toBe("32–28 AWG");
    type("Strip length (mm)", "1.5"); type("Wire size", "30"); type("Part number *", "PIN-2");
    fireEvent.click(screen.getByRole("button", { name: "Save new revision" }));
    await waitFor(() => expect(client.patchComponent).toHaveBeenCalled());
    const [id, patch, revision] = client.patchComponent.mock.calls[0];
    expect([id, revision]).toEqual(["pin", "r2"]);
    expect([patch.mpn, patch.change_summary]).toEqual(["PIN-2", "Change part number, wire size, strip length"]);
    expect(patch.extra_fields).toEqual({
      harness_role: "contact", harness_contact_family: "SH", harness_gauge_min_awg: "30", harness_gauge_max_awg: "30", harness_area_min_mm2: "", harness_area_max_mm2: "",
      harness_strip_mm: "1.5", rohs: "yes",
    });
  });

  it("asks for a field an admin made required", async () => {
    client.listMetadataFields.mockResolvedValue({ items: [{ key: "rohs", label: "RoHS", type: "text", unit: "", enum_values: [], storage_kind: "extra", storage_key: "rohs", built_in: false, required: true, archived: false, display_order: 1 }] });
    render(<HarnessPartDialog onOpenChange={vi.fn()} onSaved={vi.fn()} />);
    expect(await screen.findByLabelText("RoHS *")).toBeTruthy();
  });
});
