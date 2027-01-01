import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { toast } from "sonner";
import { afterEach, expect, it, vi } from "vitest";

import { fetchChecked } from "@/lib/api";

import { OutputsMenu, PrintMenu, type OutputSource } from "./outputs-menu";

vi.mock("@/lib/api", async (original) => ({ ...(await original<object>()), fetchChecked: vi.fn() }));
afterEach(cleanup);

const open = (source: Partial<OutputSource>, harness: string | null = "h1") => {
  render(<OutputsMenu harness={harness} source={{ systemId: "sys_1", revision: 3, edited: false, unsaved: false, ...source }} />);
  fireEvent.keyDown(screen.getByRole("button", { name: "Download" }), { key: "Enter" });
  return screen.getAllByRole("group").map((g) => g.getAttribute("aria-label"));
};

it("offers the draft only when it differs from the last revision", () => {
  expect(open({})).toEqual(["Revision 3"]);
  cleanup();
  expect(open({ edited: true })).toEqual(["Revision 3", "Draft"]);
  cleanup();
  expect(open({ revision: null, edited: true, unsaved: true })).toEqual(["Draft"]);
  expect(screen.getByRole("menuitem", { name: /Wire list/ }).getAttribute("aria-disabled")).toBe("true");
});

it("saves the chosen file under the name the server gives it", async () => {
  vi.mocked(fetchChecked).mockResolvedValue(new Response("x", { headers: { "Content-Disposition": 'attachment; filename="Sat-Main-rev3-wires.csv"' } }));
  URL.createObjectURL = vi.fn(() => "blob:x");
  URL.revokeObjectURL = vi.fn();
  const names: string[] = [];
  vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (this: HTMLAnchorElement) { names.push(this.download); });
  open({ edited: true });
  fireEvent.click(within(screen.getByRole("group", { name: "Revision 3" })).getByRole("menuitem", { name: /Wire list/ }));
  await vi.waitFor(() => expect(names).toEqual(["Sat-Main-rev3-wires.csv"]));
  expect(vi.mocked(fetchChecked).mock.calls[0][0]).toBe("/api/systems/sys_1/harnesses/h1/wires.csv?revision=3");
});

it("says what the ZIP of all files had to go without", async () => {
  vi.mocked(fetchChecked).mockReset().mockResolvedValue(new Response("x", { headers: { "X-Left-Out": "formboard.pdf" } }));
  const warning = vi.spyOn(toast, "warning");
  open({});
  fireEvent.click(screen.getByRole("menuitem", { name: /All files/ }));
  await vi.waitFor(() => expect(warning).toHaveBeenCalledWith("Downloaded without formboard.pdf"));
  expect(vi.mocked(fetchChecked).mock.calls[0][0]).toBe("/api/systems/sys_1/harnesses/h1/all.zip?revision=3");
});

it("has the BOM alone for the system", async () => {
  vi.mocked(fetchChecked).mockClear();
  open({}, null);
  expect(screen.getAllByRole("menuitem").map((x) => x.textContent)).toEqual([" BOM CSV"]);
  fireEvent.click(screen.getByRole("menuitem"));
  await vi.waitFor(() => expect(vi.mocked(fetchChecked).mock.calls[0][0]).toBe("/api/systems/sys_1/bom.csv?revision=3"));
});

it("prints a revision whatever the draft still lacks", async () => {
  vi.mocked(fetchChecked).mockClear();
  render(<PrintMenu harness="h1" blocked source={{ systemId: "sys_1", revision: 3, edited: true, unsaved: false }} />);
  fireEvent.keyDown(screen.getByRole("button", { name: "Print 1:1" }), { key: "Enter" });
  expect(within(screen.getByRole("group", { name: "Draft" })).getByRole("menuitem", { name: "A4 sheets" }).getAttribute("aria-disabled")).toBe("true");
  fireEvent.click(within(screen.getByRole("group", { name: "Revision 3" })).getByRole("menuitem", { name: "A3 sheets" }));
  await vi.waitFor(() => expect(vi.mocked(fetchChecked).mock.calls[0][0]).toBe("/api/systems/sys_1/harnesses/h1/formboard.pdf?revision=3&paper=a3"));
});

it("prints labels for what is ticked", async () => {
  vi.mocked(fetchChecked).mockReset().mockResolvedValue(new Response("x"));
  open({ edited: true });
  fireEvent.click(within(screen.getByRole("group", { name: "Draft" })).getByRole("menuitem", { name: /^Labels/ }));
  fireEvent.click(screen.getByRole("checkbox", { name: "Connectors" }));
  fireEvent.click(screen.getByRole("checkbox", { name: "Wires, both ends" }));
  fireEvent.click(screen.getByRole("button", { name: "Download PDF" }));
  await vi.waitFor(() => expect(vi.mocked(fetchChecked).mock.calls[0]?.[0]).toBe("/api/systems/sys_1/harnesses/h1/labels.pdf?label=bundles&label=wires&label_size=small"));
});
