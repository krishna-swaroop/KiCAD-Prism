import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { expect, it, vi } from "vitest";

import { LibraryRefSelect } from "./library-ref-select";
import type { RemoteRefs } from "./use-remote-refs";

const TAGS = Array.from({ length: 400 }, (_, index) => `10.0.${400 - index}`);
const READY: RemoteRefs = { status: "ready", tags: TAGS, branches: ["main", "dev"], defaultBranch: "main", error: null };

function mount(value = "main", refs: RemoteRefs = READY, onChange = vi.fn()) {
    const ui = (next: { value?: string; refs?: RemoteRefs; onChange?: (ref: string) => void } = {}) => (
        <LibraryRefSelect id="ref" value={next.value ?? value} refs={next.refs ?? refs} onChange={next.onChange ?? onChange} />
    );
    return { ...render(ui()), ui, onChange };
}

function open() {
    fireEvent.click(document.getElementById("ref") as HTMLElement);
    return screen.findByRole("listbox");
}

const filter = () => screen.getByRole("combobox", { name: "Filter branches and tags" }) as HTMLInputElement;
const scroller = () => screen.getByRole("listbox");

it("is disabled until the repository answers, then shows the chosen ref", () => {
    const { rerender, ui } = mount("", { ...READY, status: "checking", tags: [], branches: [], defaultBranch: null });
    expect((document.getElementById("ref") as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getByText("Waiting for the repository")).toBeTruthy();
    expect(screen.getByText("Reading the repository.")).toBeTruthy();
    rerender(ui({ value: "main", refs: READY }));
    expect((document.getElementById("ref") as HTMLButtonElement).disabled).toBe(false);
    expect(document.getElementById("ref")?.textContent).toBe("main");
});

it("lists branches and tags, marks the default and the chosen ref, and keeps a ref the repository lacks", async () => {
    mount("v0.9");
    await open();
    expect(screen.getByText("Branches")).toBeTruthy();
    expect(screen.getByText("Tags")).toBeTruthy();
    expect(screen.getByRole("option", { name: "main (default)" })).toBeTruthy();
    const kept = screen.getByRole("option", { name: "v0.9 (not in the repository)" });
    expect(kept.getAttribute("aria-selected")).toBe("true");
    expect(screen.getByRole("option", { name: "dev" }).getAttribute("aria-selected")).toBe("false");
});

it("mounts only the rows in view of a long list", async () => {
    mount();
    await open();
    const shown = screen.getAllByRole("option").length;
    expect(shown).toBeGreaterThan(0);
    expect(shown).toBeLessThan(40);
    expect(screen.getAllByRole("option")[0].getAttribute("aria-setsize")).toBe(String(TAGS.length + 2));
});

it("filters as you type and picks with Enter", async () => {
    const { onChange } = mount();
    await open();
    fireEvent.change(filter(), { target: { value: "10.0.37" } });
    const options = screen.getAllByRole("option").map((option) => option.textContent);
    expect(options).toEqual(["10.0.379", "10.0.378", "10.0.377", "10.0.376", "10.0.375", "10.0.374", "10.0.373", "10.0.372", "10.0.371", "10.0.370", "10.0.37"]);
    expect(screen.queryByText("Branches")).toBeNull();
    expect(screen.getByText("11 of 402")).toBeTruthy();
    fireEvent.keyDown(filter(), { key: "ArrowDown" });
    fireEvent.keyDown(filter(), { key: "Enter" });
    expect(onChange).toHaveBeenCalledWith("10.0.378");
    expect(screen.queryByRole("listbox")).toBeNull();
});

it("says so when nothing matches, and Enter then picks nothing", async () => {
    const { onChange } = mount();
    await open();
    fireEvent.change(filter(), { target: { value: "zzz" } });
    expect(screen.queryAllByRole("option")).toHaveLength(0);
    expect(screen.getByText("No matches")).toBeTruthy();
    fireEvent.keyDown(filter(), { key: "Enter" });
    expect(onChange).not.toHaveBeenCalled();
});

it("moves the highlight with the arrow keys, Home and End, and exposes it as the active descendant", async () => {
    mount();
    await open();
    const active = () => document.getElementById(filter().getAttribute("aria-activedescendant") ?? "")?.textContent;
    expect(filter().getAttribute("aria-controls")).toBe(scroller().id);
    expect(active()).toBe("main (default)");
    fireEvent.keyDown(filter(), { key: "ArrowDown" });
    expect(active()).toBe("dev");
    fireEvent.keyDown(filter(), { key: "ArrowDown" });
    expect(active()).toBe("10.0.400");
    fireEvent.keyDown(filter(), { key: "ArrowUp" });
    expect(active()).toBe("dev");
    fireEvent.keyDown(filter(), { key: "Home" });
    expect(active()).toBe("main (default)");
    fireEvent.keyDown(filter(), { key: "End" });
    expect(scroller().scrollTop).toBeGreaterThan(0);
    // A browser reports the scroll the key caused; jsdom does not.
    fireEvent.scroll(scroller());
    expect((await screen.findByRole("option", { name: "10.0.1" })).id).toBe(filter().getAttribute("aria-activedescendant"));
});

it("picks with a click", async () => {
    const { onChange } = mount();
    await open();
    fireEvent.click(screen.getByRole("option", { name: "dev" }));
    expect(onChange).toHaveBeenCalledWith("dev");
});

it("closes on Escape without picking", async () => {
    const { onChange } = mount();
    await open();
    fireEvent.keyDown(filter(), { key: "Escape" });
    expect(screen.queryByRole("listbox")).toBeNull();
    expect(onChange).not.toHaveBeenCalled();
});

// The settings page re-reads its libraries every few seconds while one is downloading, and each change re-renders the form.
// The Radix Select this replaced re-positioned its list on every such render and threw the scroll offset away.
it("keeps its scroll offset and highlight when the parent re-renders while open", async () => {
    const { rerender, ui } = mount();
    await open();
    for (let step = 0; step < 6; step += 1) fireEvent.keyDown(filter(), { key: "ArrowDown" });
    const list = scroller();
    list.scrollTop = 6400;
    fireEvent.scroll(list);
    await waitFor(() => expect(within(list).queryByRole("option", { name: "main (default)" })).toBeNull());
    const before = within(list).getAllByRole("option").map((option) => option.textContent);
    const highlighted = filter().getAttribute("aria-activedescendant");

    for (let render = 0; render < 3; render += 1) {
        // A fresh onChange and a fresh, equal refs object, as a poll-driven re-render produces.
        rerender(ui({ onChange: vi.fn(), refs: { ...READY, tags: [...TAGS], branches: [...READY.branches] } }));
        await Promise.resolve();
    }

    expect(scroller()).toBe(list);
    expect(list.scrollTop).toBe(6400);
    expect(within(list).getAllByRole("option").map((option) => option.textContent)).toEqual(before);
    expect(filter().getAttribute("aria-activedescendant")).toBe(highlighted);
});
