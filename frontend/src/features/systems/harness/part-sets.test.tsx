import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";

import type { ViewEnd, ViewHarness } from "../api";
import { partSetOp, setParts } from "./part-sets";
import { PartSetsSection } from "./part-sets-section";

const harness = { id: "h1" } as ViewHarness;
const SET = { name: "Shielded", default: true, housing: "HSG", contacts: ["PIN"], backshell: "SHELL" };
const end = (more: object = {}) => ({ id: "c1", kind: "connector", proposedSets: [SET], ...more }) as unknown as ViewEnd;

it("gives an end all of a set's parts at once, and keeps what the set does not name", () => {
  expect(setParts(SET)).toEqual(["HSG", "PIN", "SHELL"]);
  const old = end({ seals: ["SEAL"], accessories: [{ kind: "backshell", part: "OLD" }, { kind: "boot" }] });
  expect(partSetOp(harness, old, SET)).toMatchObject({ ids: ["c1"], set: { part: "HSG", contacts: ["PIN"], accessories: [{ kind: "boot" }, { kind: "backshell", part: "SHELL" }] } });
  expect((partSetOp(harness, old, SET) as unknown as { set: object }).set).not.toHaveProperty("seals");
});

it("offers the sets until the end has a housing", () => {
  const onApply = vi.fn();
  const { rerender } = render(<PartSetsSection harness={harness} end={end()} onApply={onApply} />);
  fireEvent.click(screen.getByRole("button", { name: "Use set Shielded" }));
  expect(onApply).toHaveBeenCalledTimes(1);
  rerender(<PartSetsSection harness={harness} end={end({ part: "HSG" })} onApply={onApply} />);
  expect(screen.queryByText("Part sets")).toBeNull();
});
