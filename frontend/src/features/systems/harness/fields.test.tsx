// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

import { PartField, PartList, SizeField } from "./fields";

vi.mock("@/components/workspace/catalog-client", () => ({ listComponents: vi.fn(() => Promise.resolve({ items: [], total: 0 })) }));
afterEach(cleanup);

const search = () => screen.getByRole("button", { name: "Search the Component Database" });

it("does not take half a part number for a part when the search is opened", () => {
  const onSave = vi.fn();
  render(<PartList label="Contacts" values={[]} disabled={false} onSave={onSave} />);
  const input = screen.getByRole("textbox", { name: "Add to Contacts" });
  fireEvent.change(input, { target: { value: "G1" } });
  fireEvent.blur(input, { relatedTarget: search() });
  expect(onSave).not.toHaveBeenCalled();
  fireEvent.blur(input);
  expect(onSave).toHaveBeenCalledWith(["G1"]);
});

it("keeps a housing being typed out of the harness the same way", () => {
  const onSave = vi.fn();
  render(<PartField label="Housing" value={undefined} disabled={false} onSave={onSave} />);
  const input = screen.getByRole("textbox", { name: "Housing" });
  fireEvent.change(input, { target: { value: "M8" } });
  fireEvent.blur(input, { relatedTarget: search() });
  expect(onSave).not.toHaveBeenCalled();
  fireEvent.keyDown(input, { key: "Enter" });
  expect(onSave).toHaveBeenCalledWith("M8");
});

it("says why it refuses once the press that left it has ended", async () => {
  render(<SizeField inherited="28 AWG" disabled={false} onSave={vi.fn()} />);
  const input = screen.getByRole("textbox", { name: "Size" });
  fireEvent.change(input, { target: { value: "banana" } });
  fireEvent.pointerDown(document.body);
  fireEvent.blur(input);
  expect(input.getAttribute("aria-invalid")).toBe("true");
  expect(screen.queryByRole("alert")).toBeNull();
  fireEvent.pointerUp(document.body);
  expect((await screen.findByRole("alert")).textContent).toBe("Not a wire size");
});
