import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

import type { HarnessCad, Point3, SystemDocument, SystemView, ViewHarness } from "../api";
import { setShaping } from "../scene/shaping-store";
import { HarnessRail } from "./harness-rail";

const bundle = { id: "b1", a: "c1", b: "bp1", wires: [], lengthMm: 90, diameterMm: null, minBendMm: null, points: [[50, 0, 0]] as Point3[], run: { points: [[0, 0, 0], [50, 0, 0], [120, 0, 0]] as Point3[], source: "shaped", diameterMm: 3, section: [] } };
const harness = (bundles: object[] = [bundle], at?: Point3) => ({ id: "h1", name: "Main", ends: [], wires: [], cables: [], bundles, nodes: [{ id: "bp1", kind: "branch", at }] }) as unknown as ViewHarness;
const cad = (keep: string[] = []) => ({ link: { tool: "solidcraft", live: true, design: "Sat" }, bundles: [{ bundle: "b1", state: "changed", lengthMm: 130, path: [[0, 0, 0], [130, 0, 0]] }], keep }) as unknown as HarnessCad;

function show(more: { harness?: ViewHarness; cad?: HarnessCad | null; selected?: string[]; canEdit?: boolean } = {}) {
  const [onApply, onKeepPath] = [vi.fn(), vi.fn()];
  const h = more.harness ?? harness();
  const props = { document: {} as SystemDocument, view: { harnesses: [h], findings: [], places: [] } as unknown as SystemView, harness: h, cad: more.cad ?? null, selected: more.selected ?? ["b1"], canEdit: more.canEdit ?? true, onApply, onKeepPath, onSelect: vi.fn(), onDelete: vi.fn() };
  render(<HarnessRail {...(props as unknown as Parameters<typeof HarnessRail>[0])} />);
  return { onApply, onKeepPath };
}
const set = (list: string, id: string, patch: object) => [[{ op: "set-harness-items", harness: "h1", list, ids: [id], set: patch }]];
const press = (name: string) => fireEvent.click(screen.getByRole("button", { name }));

afterEach(() => act(() => setShaping({ on: false, chosen: null, draft: null })));

it("shows how long a shaped path is beside the cut length, to use it or to drop the shape", () => {
  const { onApply } = show();
  expect(screen.getByText("120 mm")).toBeTruthy();
  press("Use");
  press("Reset");
  expect(onApply.mock.calls).toEqual([set("bundles", "b1", { lengthMm: 120 }), set("bundles", "b1", { points: null })]);
});

it("asks which path to keep when both were changed", () => {
  const { onApply, onKeepPath } = show({ cad: cad() });
  expect(screen.getByText("Path changed here and in SolidCraft")).toBeTruthy();
  press("Keep mine");
  expect(onKeepPath).toHaveBeenCalledWith("b1");
  press("Use SolidCraft's");
  expect(onApply.mock.calls[0][0][0]).toMatchObject({ ids: ["b1"], set: { lengthMm: 130, path: [[0, 0, 0], [130, 0, 0]] } });
});

it("asks no more once a choice is made, and offers nothing to those who cannot edit", () => {
  show({ cad: cad(["b1"]), canEdit: false });
  expect(screen.queryByText(/Path changed/)).toBeNull();
  expect([screen.queryByText("Use"), screen.queryByText("Reset")]).toEqual([null, null]);
});

it("has a branch someone placed go back to where Prism would have it", () => {
  const { onApply } = show({ harness: harness([bundle], [120, 0, 0]), selected: ["bp1"] });
  expect(screen.queryByText("Position")).toBeNull();
  act(() => setShaping({ on: true }));
  expect((screen.getByLabelText("X") as HTMLInputElement).value).toBe("120");
  press("Reset");
  expect(onApply.mock.calls).toEqual([set("nodes", "bp1", { at: null })]);
});
