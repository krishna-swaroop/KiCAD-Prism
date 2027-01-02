import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

import { addPicture, type HarnessAbout, type Op, type ViewHarness } from "../api";
import { NotesTab } from "./notes-tab";

vi.mock("../api", async (original) => ({ ...(await original<object>()), addPicture: vi.fn(async () => ({ file: "new.png" })) }));
afterEach(cleanup);

const open = (about: HarnessAbout, canEdit = true) => {
  const harness = {
    id: "h1", name: "Main", nodes: [], wires: [], cables: [], bundles: [{ id: "b1", designator: "B1", a: "c1", b: "c2" }],
    ends: [{ id: "c1", kind: "connector", name: "Fan J1" }, { id: "c2", kind: "connector", name: "Board J2" }], ...about,
  } as unknown as ViewHarness;
  const [onApply, onSelect] = [vi.fn<(ops: Op[]) => void>(), vi.fn()];
  render(<NotesTab systemId="sys_1" harness={harness} canEdit={canEdit} onApply={onApply} onShow={onSelect} />);
  return { onApply, onSelect };
};
const choose = (name: string, item: string) => {
  fireEvent.keyDown(screen.getByRole("button", { name: `${name} actions` }), { key: "Enter" });
  fireEvent.click(screen.getByRole("menuitem", { name: item }));
};

it("adds a note about a connector, and changes, moves and deletes notes", () => {
  const notes = [{ text: "First" }, { text: "Second", at: ["b1"] }];
  const { onApply, onSelect } = open({ notes });
  const saved = () => onApply.mock.calls.at(-1)![0][0].notes;
  fireEvent.click(screen.getByRole("button", { name: "Add note" }));
  const dialog = within(screen.getByRole("dialog"));
  expect((dialog.getByRole("button", { name: "Add note" }) as HTMLButtonElement).disabled).toBe(true);
  fireEvent.change(dialog.getByLabelText("Note"), { target: { value: " Crimp it. " } });
  fireEvent.click(dialog.getByRole("button", { name: "Add" }));
  fireEvent.click(screen.getByRole("option", { name: /^C1/ }));
  fireEvent.click(screen.getByRole("button", { name: "Add note" }));
  expect(saved()).toEqual([...notes, { text: "Crimp it.", at: ["c1"] }]);
  choose("Note 2", "Move up");
  expect(saved()).toEqual([notes[1], notes[0]]);
  choose("Note 1", "Delete");
  expect(saved()).toEqual([notes[1]]);
  fireEvent.click(screen.getByRole("button", { name: "B1" }));
  expect(onSelect).toHaveBeenCalledWith(["b1"]);
});

it("brings a picture in before it is added", async () => {
  const { onApply } = open({});
  fireEvent.click(screen.getByRole("button", { name: "Add picture" }));
  fireEvent.change(screen.getByLabelText("Picture"), { target: { files: [new File(["x"], "latch.png", { type: "image/png" })] } });
  await vi.waitFor(() => expect((screen.getByRole("button", { name: "Add picture" }) as HTMLButtonElement).disabled).toBe(false));
  expect(vi.mocked(addPicture).mock.calls[0][0]).toBe("sys_1");
  fireEvent.change(screen.getByLabelText("Caption"), { target: { value: "Latch side up" } });
  fireEvent.click(screen.getByRole("button", { name: "Add picture" }));
  expect(onApply.mock.calls[0][0]).toEqual([{ op: "set-harness", id: "h1", pictures: [{ file: "new.png", caption: "Latch side up" }] }]);
});

it("says in the dialog why a picture cannot be used", async () => {
  vi.mocked(addPicture).mockRejectedValueOnce(new Error("That is not a picture"));
  open({});
  fireEvent.click(screen.getByRole("button", { name: "Add picture" }));
  fireEvent.change(screen.getByLabelText("Picture"), { target: { files: [new File(["x"], "latch.png", { type: "image/png" })] } });
  expect((await screen.findByRole("alert")).textContent).toBe("That is not a picture");
  expect((screen.getByRole("button", { name: "Add picture" }) as HTMLButtonElement).disabled).toBe(true);
});

it("only shows them to someone who cannot edit", () => {
  open({ notes: [{ text: "First" }, { text: "Bake it.\nLet it cool." }], pictures: [{ file: "a.png", caption: "Latch" }] }, false);
  // Only one has more than its line.
  expect(screen.getAllByRole("button").map((b) => b.title || b.textContent)).toEqual(["Bake it.\nLet it cool.", "View larger"]);
  fireEvent.click(screen.getByRole("button", { name: /Bake/, expanded: false }));
  expect(screen.getByRole("button", { name: /Bake/, expanded: true })).toBeTruthy();
  expect(screen.getByRole("img", { name: "Latch" }).getAttribute("src")).toBe("/api/systems/sys_1/pictures/a.png");
});

it("does not write over a note someone else has changed meanwhile", () => {
  const harness = (notes: HarnessAbout["notes"]) => ({ id: "h1", name: "Main", nodes: [], wires: [], cables: [], bundles: [], ends: [], notes }) as unknown as ViewHarness;
  const onApply = vi.fn<(ops: Op[]) => void>();
  const tab = (notes: HarnessAbout["notes"]) => <NotesTab systemId="sys_1" harness={harness(notes)} canEdit onApply={onApply} onShow={vi.fn()} />;
  const { rerender } = render(tab([{ text: "A" }, { text: "B" }]));
  choose("Note 1", "Edit");
  fireEvent.change(screen.getByLabelText("Note"), { target: { value: "A edited" } });
  rerender(tab([{ text: "B" }]));
  fireEvent.click(screen.getByRole("button", { name: "Save" }));
  expect(screen.getByRole("alert").textContent).toBe("Someone else changed this while it was open");
  expect(onApply).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
  choose("Note 1", "Edit");
  fireEvent.change(screen.getByLabelText("Note"), { target: { value: "B edited" } });
  rerender(tab([{ text: "Theirs" }, { text: "B" }]));
  fireEvent.click(screen.getByRole("button", { name: "Save" }));
  expect(onApply.mock.calls[0][0][0].notes).toEqual([{ text: "Theirs" }, { text: "B edited" }]);
});

it("edits the chosen occurrence when two notes are identical", () => {
  const { onApply } = open({ notes: [{ text: "Check" }, { text: "Check" }] });
  choose("Note 2", "Edit");
  fireEvent.change(screen.getByLabelText("Note"), { target: { value: "Check torque" } });
  fireEvent.click(screen.getByRole("button", { name: "Save" }));
  expect(onApply.mock.calls[0][0][0].notes).toEqual([{ text: "Check" }, { text: "Check torque" }]);
});

it("says a picture is missing", () => {
  open({ pictures: [{ file: "a.png", caption: "Latch" }] });
  fireEvent.error(screen.getByRole("img", { name: "Latch" }));
  expect(screen.getByText("Picture missing")).toBeTruthy();
});

it("shows a picture larger, with its caption", () => {
  open({ pictures: [{ file: "a.png" }, { file: "b.png", caption: "Latch" }] }, false);
  fireEvent.click(screen.getAllByRole("button", { name: /Latch|Picture/ })[1]);
  expect(screen.getByRole("dialog", { name: "Latch" }).querySelector("img")!.getAttribute("src")).toContain("b.png");
});
