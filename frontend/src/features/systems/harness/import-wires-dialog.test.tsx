import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

import * as api from "../api";
import type { Op, ViewHarness } from "../api";
import { ImportWiresDialog } from "./import-wires-dialog";

afterEach(cleanup);

const pins = ["1", "2", "3"].map((number) => ({ number, name: null, net: null, reserved: false, wires: [], contact: null, seal: null, plug: null }));
const wire = { id: "w1", designator: "W1", a: { at: "c1", cavity: "1" }, b: { at: "c2", cavity: "1" }, color: "red", gauge: 28, sizeMm2: null, cutFrom: null, cutMm: null, route: [] };
const harness = {
  id: "h1", name: "Main", defaults: {}, nodes: [], bundles: [], cables: [], wires: [wire],
  ends: ["c1", "c2"].map((id) => ({ id, designator: id.toUpperCase(), kind: "connector", name: null, pins })),
} as unknown as ViewHarness;

function open(onApply = vi.fn<(ops: Op[]) => void>()) {
  render(<ImportWiresDialog harness={harness} stored={[]} onOpenChange={() => {}} onApply={onApply} />);
  return onApply;
}
const paste = (text: string) => fireEvent.paste(screen.getByText("Drop a file or paste rows"), { clipboardData: { getData: () => text } });

it("shows what pasted rows change before anything does", async () => {
  const onApply = open();
  paste("From\tTo\tAWG\tBatch\nC1-1\tC2-1\t26\tA7\nC1-2\tC2-2\t28\tA7\nC1-9\tC2-3\t28\tA7");
  expect((await screen.findByRole("combobox", { name: "Size, AWG" })).textContent).toBe("AWG");
  expect(screen.getByRole("combobox", { name: "Part" }).textContent).toBe("None");
  fireEvent.click(screen.getByRole("button", { name: "Next" }));
  const rows = within(screen.getByRole("table", { name: "Changes" })).getAllByRole("row").slice(1).map((r) => within(r).getAllByRole("cell").map((c) => c.textContent));
  expect(rows).toEqual([["", "Not possibleC1 has no pin 9", "C1-9", "C2-3", ""], ["W1", "Changed", "C1-1", "C2-1", "28 AWG 26 AWG"], ["", "New", "C1-2", "C2-2", "28 AWG"]]);
  expect(onApply).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "Import 2 wires" }));
  expect(onApply.mock.calls[0][0].map((op) => op.op)).toEqual(["set-harness-items", "add-harness-items"]);
});

it("cannot go on without both ends, and says when there is nothing to read", async () => {
  open();
  paste("Hello");
  expect((await screen.findByRole("alert")).textContent).toBe("No wires in Pasted rows");
  paste("Left\tRight\nC1-1\tC2-1");
  expect((await screen.findByRole("button", { name: "Next" }) as HTMLButtonElement).disabled).toBe(true);
});

it("offers the sheets it can take when another is too long", async () => {
  const sheet = (name: string, rows: number) => ({ name, rows: [["From", "To"], ...Array.from({ length: rows }, () => ["C1-2", "C2-2"])] });
  vi.spyOn(api, "readSpreadsheet").mockResolvedValue([sheet("Log", 5001), sheet("Wires", 1)]);
  open();
  fireEvent.change(document.querySelector("input[type=file]")!, { target: { files: [new File(["x"], "list.xlsx")] } });
  expect((await screen.findByRole("combobox", { name: "Sheet" })).textContent).toBe("Wires");
  expect(screen.queryByRole("alert")).toBeNull();
});

it("takes no picture for a list", async () => {
  open();
  fireEvent.change(document.querySelector("input[type=file]")!, { target: { files: [Object.assign(new File(["x"], "crimp.jpg"), { text: async () => "\uFFFD\uFFFD\0JFIF\n\nA\n" })] } });
  expect((await screen.findByRole("alert")).textContent).toBe("crimp.jpg is not an Excel or CSV file");
});

it("swaps the columns of two fields, and says what stays", async () => {
  open();
  paste("From\tTo\tLabel\nC1-2\tC2-2\tCAN");
  fireEvent.keyDown(await screen.findByRole("combobox", { name: "Note" }), { key: "Enter" });
  fireEvent.click(screen.getByRole("option", { name: "Label" }));
  fireEvent.keyDown(screen.getByRole("combobox", { name: "To" }), { key: "Enter" });
  fireEvent.click(screen.getByRole("option", { name: "Label" }));
  const column = (name: string) => screen.getByRole("combobox", { name }).textContent;
  expect([column("To"), column("Note"), column("Label")]).toEqual(["Label", "To", "None"]);
  fireEvent.keyDown(screen.getByRole("combobox", { name: "To" }), { key: "Enter" });
  fireEvent.click(screen.getByRole("option", { name: "To" }));
  expect([column("To"), column("Note")]).toEqual(["To", "Label"]);
  fireEvent.click(screen.getByRole("button", { name: "Next" }));
  expect(screen.getByText("1 other wire kept")).toBeTruthy();
});
