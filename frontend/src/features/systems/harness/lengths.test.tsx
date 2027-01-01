import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";

import type { ViewHarness, ViewWire } from "../api";
import { CutLengthSection, withLength } from "./lengths";

const wire = (patch: Partial<ViewWire> = {}) => ({
  id: "w3", designator: "W3", a: { at: "c1", cavity: "3" }, b: { at: "c2", cavity: "3", lengths: { extraMm: 15 } }, route: ["b1", "b3"], cutMm: 396, lengthBasis: "bundles",
  lengths: {
    bundlesMm: 350,
    a: { strip: { mm: 4, basis: "part", from: "PIN-22" }, insertion: { mm: 4.5, basis: "part", from: "PIN-22" }, entry: { mm: null, basis: "part", from: "BS-9", missing: "BS-9" }, extra: { mm: 10, basis: "harness" } },
    b: { insertion: { mm: null, basis: null }, extra: { mm: 15, basis: "wire" } },
  }, ...patch,
}) as unknown as ViewWire;
const show = (w: ViewWire) => {
  const onApply = vi.fn();
  render(<CutLengthSection harness={{ id: "h1" } as ViewHarness} wire={w} canEdit onApply={onApply} />);
  return onApply;
};

it("shows a cut as a sum, marks what the catalog lacks, and replaces a length for that end only", () => {
  const onApply = show(wire());
  expect(screen.getByText("350 mm")).toBeTruthy();
  expect(screen.getByText("Not in the catalog")).toBeTruthy();
  expect(screen.queryByLabelText("Insertion depth at C2-3")).toBeNull();
  const field = screen.getByLabelText("Insertion depth at C1-3");
  expect(field.getAttribute("placeholder")).toBe("4.5");
  fireEvent.change(field, { target: { value: "6" } });
  fireEvent.blur(field);
  expect(onApply).toHaveBeenCalledWith([{ op: "set-harness-items", harness: "h1", list: "wires", ids: ["w3"], set: { a: { at: "c1", cavity: "3", lengths: { insertionMm: 6 } } } }]);
});

it("leaves the sum out where the length was typed", () => {
  show(wire({ lengthMm: 500 }));
  expect(screen.queryByText("350 mm")).toBeNull();
  expect(screen.queryByText("Not in the catalog")).toBeNull();
  expect((screen.getByLabelText("Cut length") as HTMLInputElement).value).toBe("500");
});

it("drops the lengths once the last is taken away", () => {
  expect(withLength({ extraMm: 15 }, "extra", null)).toBeNull();
  expect(withLength({ extraMm: 15 }, "strip", 0)).toEqual({ extraMm: 15, stripMm: 0 });
});
