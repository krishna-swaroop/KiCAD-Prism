import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { listFootprintDatums, setFootprintDatums } from "./catalog-client";
import { FootprintDatumsPanel, type FootprintDatum } from "./library-component-footprint-datums";

vi.mock("./catalog-client");

const a: FootprintDatum = { footprint: "Conn:M83_A", origin: "1 2 0", normal: "+Z", key: "+X" };

function fakeCatalog(initial: FootprintDatum[] = [a]) {
  let datums = [...initial];
  vi.mocked(listFootprintDatums).mockImplementation(async () => ({ items: datums }));
  vi.mocked(setFootprintDatums).mockImplementation(async (_, changes) => {
    for (const [footprint, datum] of Object.entries(changes)) {
      datums = datums.filter((d) => d.footprint !== footprint);
      if (datum) datums.push({ footprint, ...datum });
    }
    return { items: datums };
  });
}

beforeEach(() => vi.clearAllMocks());

describe("FootprintDatumsPanel", () => {
  it("lists datums and lets a writer set and remove one", async () => {
    fakeCatalog();
    render(<FootprintDatumsPanel componentId="cmp_m83" canMutate />);
    expect(await screen.findByText("Conn:M83_A")).toBeTruthy();
    const set = screen.getByRole("button", { name: "Set footprint datum" });
    expect(set.hasAttribute("disabled")).toBe(true);
    fireEvent.change(screen.getByLabelText("Footprint"), { target: { value: " M83_B " } });
    fireEvent.change(screen.getByLabelText("Origin"), { target: { value: "-3 0 0" } });
    fireEvent.change(screen.getByLabelText("Normal"), { target: { value: "-Y" } });
    fireEvent.change(screen.getByLabelText("Key"), { target: { value: "+X" } });
    fireEvent.click(set);
    await screen.findByText("M83_B");
    expect(setFootprintDatums).toHaveBeenCalledWith("cmp_m83", { M83_B: { origin: "-3 0 0", normal: "-Y", key: "+X" } });
    fireEvent.click(screen.getByRole("button", { name: "Remove Conn:M83_A" }));
    await waitFor(() => expect(screen.queryByText("Conn:M83_A")).toBeNull());
    expect(setFootprintDatums).toHaveBeenLastCalledWith("cmp_m83", { "Conn:M83_A": null });
  });

  it("is read-only for a viewer", async () => {
    fakeCatalog();
    render(<FootprintDatumsPanel componentId="cmp_m83" canMutate={false} />);
    expect(await screen.findByText("Conn:M83_A")).toBeTruthy();
    expect(screen.queryByLabelText("Footprint")).toBeNull();
  });
});
