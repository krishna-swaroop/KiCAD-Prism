import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { Toaster, toast } from "sonner";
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
// What an earlier test was told does not stand in the way of this one.
beforeEach(() => { vi.clearAllMocks(); toast.dismiss(); });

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

/** A store that refuses a stale change, as the server does. */
const stored = (items: object[]) => {
  let page = { items, updatedBy: null, updatedAt: "0" } as client.PartSetPage;
  let fail = 0;
  vi.mocked(client.listPartSets).mockImplementation(async () => page);
  vi.mocked(client.savePartSets).mockImplementation(async (_, saved, seen) => {
    await new Promise((done) => setTimeout(done, 15));
    if (fail > 0) { fail -= 1; throw new Error("Offline"); }
    if (seen !== page.updatedAt) throw new Error("Someone else changed these part sets");
    return page = { items: saved, updatedBy: "me", updatedAt: String(Number(page.updatedAt) + 1) };
  });
  render(<PartSetsPanel componentId={`c${part += 1}`} canMutate />);
  return { now: () => page.items, failOnce: () => { fail = 1; }, other: (next: object[]) => { page = { ...page, items: next as client.PartSetPage["items"], updatedAt: `${page.updatedAt}9` }; } };
};
const type = (label: string, value: string) => { const field = screen.getByRole("textbox", { name: label }); fireEvent.change(field, { target: { value } }); fireEvent.keyDown(field, { key: "Enter" }); };

it("keeps edits made while one is being saved", async () => {
  const store = stored([PLAIN, { name: "Shielded", housing: "HSG" }]);
  fireEvent.click(await screen.findByText("Shielded"));
  type("Add to Contacts", "P1");
  type("Add to Contacts", "P2");
  fireEvent.click(screen.getByRole("button", { name: "Make default" }));
  await waitFor(() => expect(store.now()[1]).toMatchObject({ contacts: ["P1", "P2"], default: true }));
  expect(store.now()[0].default).toBe(false);
});

it("keeps a new set through another's change and a save that fails", async () => {
  const store = stored([PLAIN]);
  fireEvent.click(await screen.findByRole("button", { name: "Add a part set" }));
  type("Name", "Mine");
  fireEvent.click(screen.getByText("Plain"));
  type("Housing", "HSG-9");
  await waitFor(() => expect(store.now()[0].housing).toBe("HSG-9"));
  store.failOnce();
  fireEvent.click(screen.getByText("Mine"));
  type("Housing", "HSG-2");
  await waitFor(() => expect(store.now()).toHaveLength(1));
  await waitFor(() => expect(screen.getByRole("button", { name: "Add a part set" }).hasAttribute("disabled")).toBe(true));
  expect((screen.getByRole("textbox", { name: "Housing" }) as HTMLInputElement).value).toBe("HSG-2");
});

it("keeps a new set whose save waits behind one that fails, and another begun meanwhile", async () => {
  const store = stored([PLAIN]);
  fireEvent.click(await screen.findByRole("button", { name: "Add a part set" }));
  type("Name", "Mine");
  fireEvent.click(screen.getByText("Plain"));
  store.failOnce();
  type("Housing", "HSG-9");
  fireEvent.click(screen.getByText("Mine"));
  type("Housing", "HSG-2");
  await waitFor(() => expect(store.now()[1]).toMatchObject({ name: "Mine", housing: "HSG-2" }));
  expect(store.now()[0].housing).toBe("HSG");

  fireEvent.click(screen.getByRole("button", { name: "Add a part set" }));
  type("Name", "First");
  store.failOnce();
  type("Housing", "HSG-3");
  fireEvent.click(screen.getByRole("button", { name: "Add a part set" }));
  type("Name", "Second");
  await waitFor(() => expect(screen.getAllByRole("button", { name: /^Delete/ }).map((b) => b.getAttribute("aria-label"))).toEqual(["Delete Plain", "Delete Mine", "Delete Second", "Delete First"]));
});

it("loses nothing done while a refusal is read, and brings back nothing deleted or saved", async () => {
  const store = stored([PLAIN]);
  const begin = async (name: string) => { fireEvent.click(await screen.findByRole("button", { name: "Add a part set" })); type("Name", name); };
  const names = () => screen.queryAllByRole("button", { name: /^Delete/ }).map((b) => b.getAttribute("aria-label"));
  await begin("Mine");
  // The read after the refusal is slow, and a contact is added meanwhile.
  vi.mocked(client.listPartSets).mockImplementation(async () => { await new Promise((done) => setTimeout(done, 40)); return { items: store.now(), updatedBy: null, updatedAt: "0" }; });
  store.failOnce();
  type("Housing", "HSG-2");
  await new Promise((done) => setTimeout(done, 30));
  type("Add to Contacts", "P1");
  await waitFor(() => expect(screen.getByRole("button", { name: "Add a part set" }).hasAttribute("disabled")).toBe(true));
  expect(screen.getByText("HSG-2 · P1")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Delete Mine" }));

  await begin("Gone");
  store.failOnce();
  type("Housing", "HSG-3");
  fireEvent.click(screen.getByRole("button", { name: "Delete Gone" }));
  await new Promise((done) => setTimeout(done, 120));
  expect(names()).toEqual(["Delete Plain"]);
});

it("keeps an edit made behind a rename that is refused", async () => {
  const store = stored([PLAIN]);
  fireEvent.click(await screen.findByText("Plain"));
  store.failOnce();
  type("Name", "Crimp");
  type("Housing", "HSG-9");
  await waitFor(() => expect(store.now()[0]).toMatchObject({ name: "Plain", housing: "HSG-9" }));
});

it("shows what was saved when reading it again fails", async () => {
  const store = stored([PLAIN]);
  fireEvent.click(await screen.findByText("Plain"));
  vi.mocked(client.listPartSets).mockRejectedValue(new Error("Offline"));
  type("Housing", "HSG-9");
  await waitFor(() => expect(store.now()[0].housing).toBe("HSG-9"));
  await new Promise((done) => setTimeout(done, 40));
  expect(screen.getByText("HSG-9 · PIN")).toBeTruthy();
  type("Housing", "HSG-8");
  await waitFor(() => expect(store.now()[0].housing).toBe("HSG-8"));
});

it("shows what someone else changed, and builds on it after a refusal", async () => {
  const store = stored([PLAIN]);
  fireEvent.click(await screen.findByText("Plain"));
  store.other([{ ...PLAIN, backshell: "THEIRS" }]);
  type("Housing", "MINE");
  await screen.findByText("HSG · PIN · THEIRS");
  type("Housing", "MINE");
  await waitFor(() => expect(store.now()[0]).toMatchObject({ housing: "MINE", backshell: "THEIRS" }));
});

it("refuses a name another set has", async () => {
  stored([PLAIN, { name: "Shielded", housing: "HSG" }]);
  fireEvent.click(await screen.findByText("Shielded"));
  type("Name", "plain");
  expect(screen.getByRole("alert").textContent).toBe("Name is taken");
  expect(client.savePartSets).not.toHaveBeenCalled();
});

it("shows a viewer the sets and nothing to change", async () => {
  show([PLAIN], false);
  expect(await screen.findByText("HSG · PIN")).toBeTruthy();
  expect(screen.queryByRole("button", { name: /Add|Delete/ })).toBeNull();
});

it("puts a deleted set back where it was", async () => {
  const store = stored([{ ...PLAIN, default: false }, { name: "Shielded", housing: "HSG", default: true }, { name: "Long", housing: "HSG" }]);
  render(<Toaster />);
  fireEvent.click(await screen.findByRole("button", { name: "Delete Shielded" }));
  await waitFor(() => expect(store.now()).toHaveLength(2));
  fireEvent.click(await screen.findByRole("button", { name: "Undo" }));
  await waitFor(() => expect(store.now().map((s) => [s.name, !!s.default])).toEqual([["Plain", false], ["Shielded", true], ["Long", false]]));
});

/** Crimp, once called Set 2; then Plain deleted and another Set 2 begun, called Long, whose save is refused. */
const reused = async () => {
  const store = stored([PLAIN]);
  const begin = async (name: string, housing: string) => { fireEvent.click(await screen.findByRole("button", { name: "Add a part set" })); type("Name", name); type("Housing", housing); };
  await begin("Crimp", "HSG-2");
  await waitFor(() => expect(store.now()).toHaveLength(2));
  fireEvent.click(screen.getByRole("button", { name: "Delete Plain" }));
  await waitFor(() => expect(store.now()).toHaveLength(1));
  store.failOnce();
  await begin("Long", "HSG-3");
  return store;
};

it("never takes one set for another that had its name", async () => {
  const store = await reused();
  type("Backshell", "SHELL");
  expect(await screen.findByText("Not saved")).toBeTruthy();
  expect(screen.getByText("HSG-3 · SHELL")).toBeTruthy();
  expect(store.now()).toMatchObject([{ name: "Crimp", housing: "HSG-2" }]);
  expect(store.now()[0]).not.toHaveProperty("backshell");
});

it("deletes only the set that was deleted", async () => {
  const store = await reused();
  fireEvent.click(screen.getByRole("button", { name: "Delete Long" }));
  await new Promise((done) => setTimeout(done, 80));
  expect(store.now()).toMatchObject([{ name: "Crimp" }]);
  expect(screen.queryByText("Not saved")).toBeNull();
});

it("keeps a set whose undo is refused, and gives it a name of its own", async () => {
  const store = stored([PLAIN, { name: "Long", housing: "HSG-3" }]);
  render(<Toaster />);
  fireEvent.click(await screen.findByRole("button", { name: "Delete Long" }));
  await waitFor(() => expect(store.now()).toHaveLength(1));
  // Someone takes the name meanwhile, so the undo is refused.
  store.other([PLAIN, { name: "Long", housing: "THEIRS" }]);
  for (const undo of (await screen.findAllByRole("button", { name: "Undo" })).slice(0, 1)) fireEvent.click(undo);
  expect(await screen.findByText("Not saved")).toBeTruthy();
  expect(screen.getByText("Set 3")).toBeTruthy();
  expect(store.now()).toMatchObject([{ name: "Plain" }, { name: "Long", housing: "THEIRS" }]);
});

it("puts a set back once when its deletion was refused", async () => {
  const store = stored([PLAIN, { name: "B", housing: "HSG-3" }]);
  render(<Toaster />);
  fireEvent.click(await screen.findByText("B"));
  store.failOnce();
  fireEvent.click(screen.getByRole("button", { name: "Delete B" }));
  fireEvent.click((await screen.findAllByRole("button", { name: "Undo" }))[0]);
  await new Promise((done) => setTimeout(done, 80));
  expect(store.now().map((s) => s.name)).toEqual(["Plain", "B"]);
  expect(screen.getAllByRole("button", { name: /^Delete/ })).toHaveLength(2);
});

it.each<[string, () => void, () => void, object[]]>([
  ["a new set, then an edit", () => type("Housing", "HSG-3"), () => type("Backshell", "SHELL"), [{ name: "Plain" }, { name: "Long", housing: "HSG-3", backshell: "SHELL" }]],
  ["a new set, then its deletion", () => type("Housing", "HSG-3"), () => fireEvent.click(screen.getByRole("button", { name: "Delete Long" })), [{ name: "Plain" }]],
])("goes on from a save whose answer was lost: %s", async (_, first, next, expected) => {
  const store = stored([PLAIN]);
  const save = vi.mocked(client.savePartSets).getMockImplementation()!;
  fireEvent.click(await screen.findByRole("button", { name: "Add a part set" }));
  type("Name", "Long");
  vi.mocked(client.savePartSets).mockImplementationOnce(async (...args) => { await save(...args); throw new Error("Lost"); });
  first();
  next();
  await waitFor(() => expect(store.now()).toMatchObject(expected));
  await new Promise((done) => setTimeout(done, 80));
  expect(store.now()).toHaveLength(expected.length);
  expect(screen.queryByText("Not saved")).toBeNull();
});

it("keeps the edit behind a rename whose answer was lost", async () => {
  const store = stored([PLAIN]);
  const save = vi.mocked(client.savePartSets).getMockImplementation()!;
  fireEvent.click(await screen.findByText("Plain"));
  vi.mocked(client.savePartSets).mockImplementationOnce(async (...args) => { await save(...args); throw new Error("Lost"); });
  type("Name", "P2");
  type("Backshell", "SHELL");
  await waitFor(() => expect(store.now()).toMatchObject([{ name: "P2", backshell: "SHELL" }]));
});
