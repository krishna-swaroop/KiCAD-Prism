import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";

import * as client from "./catalog-client";
import { PartSetsPanel } from "./library-component-part-sets";

vi.mock("./catalog-client", async (original) => ({ ...(await original<typeof client>()), listPartSets: vi.fn(), savePartSets: vi.fn() }));
const PLAIN = { name: "Plain", default: true, housing: "HSG", contacts: ["PIN"], seals: [] };
let part = 0;
const show = (items: object[], canMutate = true) => {
  vi.mocked(client.listPartSets).mockResolvedValue({ items, updatedBy: null, updatedAt: "t1" } as client.PartSetPage);
  vi.mocked(client.savePartSets).mockImplementation(async (_, saved) => ({ items: saved, updatedBy: "me", updatedAt: "t2" }));
  render(<PartSetsPanel componentId={`c${part += 1}`} canMutate={canMutate} />);
};
beforeEach(() => vi.clearAllMocks());

it("saves a new set once it has a part, as the version it read", async () => {
  show([PLAIN]);
  fireEvent.click(await screen.findByRole("button", { name: "Add a part set" }));
  const housing = screen.getByRole("textbox", { name: "Housing" });
  expect(client.savePartSets).not.toHaveBeenCalled();
  fireEvent.change(housing, { target: { value: "HSG-2" } });
  fireEvent.keyDown(housing, { key: "Enter" });
  await waitFor(() => expect(client.savePartSets).toHaveBeenCalledWith(expect.any(String), [PLAIN, { name: "Set 2", default: false, housing: "HSG-2" }], "t1"));
});

it("has one default", async () => {
  show([PLAIN, { name: "Shielded", housing: "HSG", backshell: "SHELL" }]);
  fireEvent.click(await screen.findByText("Shielded"));
  fireEvent.click(screen.getByRole("button", { name: "Make default" }));
  await waitFor(() => expect(vi.mocked(client.savePartSets).mock.calls[0][1].map((s) => !!s.default)).toEqual([false, true]));
});

it("shows a viewer the sets and nothing to change", async () => {
  show([PLAIN], false);
  expect(await screen.findByText("HSG · PIN")).toBeTruthy();
  expect(screen.queryByRole("button", { name: /Add|Delete/ })).toBeNull();
});
