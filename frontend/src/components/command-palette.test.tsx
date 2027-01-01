import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, useLocation } from "react-router-dom";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import { CommandPalette } from "./command-palette";
import type { User } from "@/types/auth";
import type { Project } from "@/types/project";

let mockProjects: Project[] = [];

vi.mock("@/hooks/use-workspace-data", () => ({
  useWorkspaceProjects: () => mockProjects,
}));

const EMPTY_PART_ROWS: never[] = [];

vi.mock("@/components/use-part-search", () => ({
  usePartSearch: () => ({ rows: EMPTY_PART_ROWS, searching: false }),
}));

// jsdom applies no stylesheet: give the listbox scroller the overflow our Tailwind class gives it.
beforeAll(() => {
  const style = document.createElement("style");
  style.textContent = ".overflow-y-auto { overflow-y: auto; }";
  document.head.appendChild(style);
});

afterEach(() => {
  mockProjects = [];
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

const ADMIN_USER: User = {
  id: "u1",
  email: "engineer@example.com",
  name: "Engineer",
  role: "admin",
  avatar_url: null,
};

function makeProjects(count: number, custom?: Record<number, Partial<Project>>): Project[] {
  return Array.from({ length: count }, (_, index) => ({
    id: `proj-${index}`,
    name: `Board_${String(index).padStart(4, "0")}`,
    display_name: `Board ${String(index).padStart(4, "0")}`,
    path: `/projects/board-${index}`,
    description: `Revision ${index}`,
    ...(custom?.[index] ?? {}),
  })) as unknown as Project[];
}

function LocationProbe() {
  const location = useLocation();
  return <div data-testid="location">{`${location.pathname}${location.search}`}</div>;
}

function renderPalette(overrides?: {
  onOpenChange?: (open: boolean) => void;
  onShowShortcuts?: () => void;
  onLogout?: () => void;
  user?: User | null;
}) {
  const onOpenChange = overrides?.onOpenChange ?? vi.fn();
  const onShowShortcuts = overrides?.onShowShortcuts ?? vi.fn();
  const onLogout = overrides?.onLogout ?? vi.fn();
  const result = render(
    <MemoryRouter initialEntries={["/"]}>
      <LocationProbe />
      <CommandPalette
        open
        onOpenChange={onOpenChange}
        user={overrides?.user === undefined ? ADMIN_USER : overrides.user}
        onShowShortcuts={onShowShortcuts}
        onLogout={onLogout}
      />
    </MemoryRouter>,
  );
  return { ...result, onOpenChange, onShowShortcuts, onLogout };
}

/**
 * Simulates vertical listbox geometry in jsdom so `useWindowedRows` computes real
 * slices from `list.scrollTop`, and `scrollIntoView` updates `list.scrollTop`
 * when scrolling a mounted row into view.
 */
function stubListboxGeometry(rowHeight = 36, viewportHeight = 320) {
  vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) =>
    window.setTimeout(() => callback(0), 0));
  vi.stubGlobal("cancelAnimationFrame", (handle: number) => window.clearTimeout(handle));

  const makeRect = (top: number, height: number) => ({
    top,
    height,
    bottom: top + height,
    left: 0,
    right: 400,
    width: 400,
    x: 0,
    y: top,
    toJSON: () => ({}),
  });

  const rectSpy = vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
    if (this.id === "command-palette-results") return makeRect(0, viewportHeight);
    if (this.hasAttribute("data-row")) {
      const option = this.querySelector<HTMLElement>('[role="option"]');
      const pos = Number(option?.getAttribute("aria-posinset") ?? "1") - 1;
      const list = this.closest("#command-palette-results") as HTMLElement | null;
      const scrollTop = list?.scrollTop ?? 0;
      return makeRect(pos * rowHeight - scrollTop, rowHeight);
    }
    const list = this.closest("#command-palette-results") as HTMLElement | null;
    if (list && this.parentElement === list) {
      return makeRect(-list.scrollTop, 0);
    }
    return makeRect(0, 0);
  });

  const clientHeightSpy = vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockImplementation(function (this: HTMLElement) {
    return this.id === "command-palette-results" ? viewportHeight : 0;
  });

  const scrollHeightSpy = vi.spyOn(HTMLElement.prototype, "scrollHeight", "get").mockImplementation(function (this: HTMLElement) {
    if (this.id === "command-palette-results") {
      const anyOption = this.querySelector<HTMLElement>('[role="option"]');
      const total = Number(anyOption?.getAttribute("aria-setsize") ?? "0");
      return total * rowHeight;
    }
    return 0;
  });

  const scrollIntoViewSpy = vi.spyOn(Element.prototype, "scrollIntoView").mockImplementation(function (this: Element) {
    const list = this.closest("#command-palette-results") as HTMLElement | null;
    if (!list) return;
    const pos = Number(this.getAttribute("aria-posinset") ?? "1") - 1;
    const itemTop = pos * rowHeight;
    const itemBottom = itemTop + rowHeight;
    if (itemBottom > list.scrollTop + viewportHeight) {
      list.scrollTop = itemBottom - viewportHeight;
      list.dispatchEvent(new Event("scroll"));
    } else if (itemTop < list.scrollTop) {
      list.scrollTop = itemTop;
      list.dispatchEvent(new Event("scroll"));
    }
  });

  return { rectSpy, clientHeightSpy, scrollHeightSpy, scrollIntoViewSpy };
}

async function flushFrames(frames = 3) {
  for (let i = 0; i < frames; i += 1) {
    await act(async () => {
      await new Promise((resolve) => window.setTimeout(resolve, 0));
    });
  }
}

describe("CommandPalette windowing", () => {
  it("renders every row and no spacers for a short list", () => {
    mockProjects = makeProjects(10);
    renderPalette();

    const listbox = document.querySelector("#command-palette-results") as HTMLElement;
    const options = listbox.querySelectorAll('[role="option"]');
    const total = Number(options[0].getAttribute("aria-setsize"));
    expect(total).toBeLessThan(200);
    expect(options).toHaveLength(total);
    expect(listbox.querySelectorAll('div[aria-hidden="true"]')).toHaveLength(0);
  });

  it("windows large project lists to a bounded DOM row count with ARIA metadata and hidden spacers", () => {
    mockProjects = makeProjects(1000);
    renderPalette();

    const listbox = document.querySelector("#command-palette-results") as HTMLElement;
    const options = listbox.querySelectorAll('[role="option"]');
    const rows = listbox.querySelectorAll("[data-row]");
    const total = Number(options[0].getAttribute("aria-setsize"));

    // 1,000 projects * 2 rows/project + built-in navigation/help rows > 2,000 total commands.
    expect(total).toBeGreaterThan(2000);
    expect(options.length).toBeGreaterThan(0);
    expect(options.length).toBeLessThan(120);
    expect(rows.length).toBe(options.length);

    expect(options[0]).toHaveAttribute("aria-selected", "true");
    expect(options[0]).toHaveAttribute("aria-posinset", "1");
    expect(options[0]).toHaveAttribute("aria-setsize", String(total));
    expect(options[1]).toHaveAttribute("aria-selected", "false");
    expect(options[1]).toHaveAttribute("aria-posinset", "2");
    expect(options[1]).toHaveAttribute("aria-setsize", String(total));

    const spacers = [...listbox.querySelectorAll<HTMLElement>('div[aria-hidden="true"]')];
    expect(spacers.length).toBeGreaterThanOrEqual(1);
    expect(Number.parseFloat(spacers[spacers.length - 1].style.height)).toBeGreaterThan(0);
  });

  it("wraps around on ArrowUp/ArrowDown without widening the window and runs Enter on wrapped row", async () => {
    const { scrollIntoViewSpy } = stubListboxGeometry();
    mockProjects = makeProjects(1000);
    const { onLogout, onOpenChange } = renderPalette();

    const dialog = screen.getByRole("dialog");
    const listbox = document.querySelector("#command-palette-results") as HTMLElement;
    const total = Number(listbox.querySelector('[role="option"]')?.getAttribute("aria-setsize"));
    expect(total).toBeGreaterThan(2000);

    // Wrap from index 0 to the final command ("Log out").
    fireEvent.keyDown(dialog, { key: "ArrowUp" });
    await flushFrames();

    await waitFor(() => {
      const active = listbox.querySelector('[data-active="true"]');
      expect(active).not.toBeNull();
      expect(active?.textContent).toContain("Log out");
      expect(active).toHaveAttribute("aria-posinset", String(total));
      expect(active).toHaveAttribute("aria-setsize", String(total));
    });

    // Window must remain bounded (never widened to [0, count]).
    expect(listbox.querySelectorAll('[role="option"]').length).toBeLessThan(120);
    expect(listbox.scrollTop).toBeGreaterThan(0);
    expect(scrollIntoViewSpy).toHaveBeenCalled();

    // Wrap forward back to index 0 ("Projects").
    fireEvent.keyDown(dialog, { key: "ArrowDown" });
    await flushFrames();

    await waitFor(() => {
      const active = listbox.querySelector('[data-active="true"]');
      expect(active).not.toBeNull();
      expect(active?.textContent).toContain("Projects");
      expect(active).toHaveAttribute("aria-posinset", "1");
    });
    expect(listbox.querySelectorAll('[role="option"]').length).toBeLessThan(120);

    // Wrap back to "Log out" and execute with Enter.
    fireEvent.keyDown(dialog, { key: "ArrowUp" });
    await flushFrames();
    fireEvent.keyDown(dialog, { key: "Enter" });

    expect(onLogout).toHaveBeenCalledTimes(1);
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("crosses window boundaries with ArrowDown, recovers after manual scroll, and executes Enter", async () => {
    stubListboxGeometry();
    mockProjects = makeProjects(300);
    const { onOpenChange } = renderPalette();

    const dialog = screen.getByRole("dialog");
    const listbox = document.querySelector("#command-palette-results") as HTMLElement;

    // Walk 85 steps down, crossing past the initial 60-row window.
    for (let step = 0; step < 85; step += 1) {
      fireEvent.keyDown(dialog, { key: "ArrowDown" });
      if (step % 15 === 14) {
        await flushFrames();
      }
    }
    await flushFrames();

    await waitFor(() => {
      const active = listbox.querySelector('[data-active="true"]');
      expect(active).not.toBeNull();
      expect(active).toHaveAttribute("aria-posinset", "86");
    });
    expect(listbox.querySelectorAll('[role="option"]').length).toBeLessThan(120);

    // Manually scroll far away so row 86 unmounts, then press ArrowDown to recover row 87.
    listbox.scrollTop = 14_000;
    listbox.dispatchEvent(new Event("scroll"));
    await flushFrames();
    expect(listbox.querySelector('[data-active="true"]')).toBeNull();

    fireEvent.keyDown(dialog, { key: "ArrowDown" });
    await flushFrames();

    let recoveredLabel = "";
    await waitFor(() => {
      const active = listbox.querySelector('[data-active="true"]');
      expect(active).not.toBeNull();
      expect(active).toHaveAttribute("aria-posinset", "87");
      recoveredLabel = active?.textContent ?? "";
    });
    expect(recoveredLabel).toContain("Board");
    expect(listbox.querySelectorAll('[role="option"]').length).toBeLessThan(120);

    // Press Enter on the recovered row to navigate and close.
    fireEvent.keyDown(dialog, { key: "Enter" });
    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(screen.getByTestId("location").textContent).toMatch(/^\/project\/proj-/);
  });

  it("filters rows on search, updates ARIA counts, navigates on Enter, and renders empty state", () => {
    mockProjects = makeProjects(1000, {
      777: {
        id: "gimbal-777",
        name: "Gimbal_Controller",
        display_name: "Gimbal Controller",
        path: "/projects/gimbal",
      },
    });
    const { onOpenChange } = renderPalette();

    const input = screen.getByLabelText("Search commands");
    const listbox = document.querySelector("#command-palette-results") as HTMLElement;

    fireEvent.change(input, { target: { value: "Gimbal" } });
    const filteredOptions = listbox.querySelectorAll('[role="option"]');
    // Matches the project, its Supply shortcut, and the single-token "Track a part" action.
    expect(filteredOptions.length).toBe(3);
    expect(filteredOptions[0].textContent).toContain("Gimbal Controller");
    expect(filteredOptions[0]).toHaveAttribute("aria-selected", "true");
    expect(filteredOptions[0]).toHaveAttribute("aria-posinset", "1");
    expect(filteredOptions[0]).toHaveAttribute("aria-setsize", "3");
    expect(filteredOptions[1].textContent).toContain("Gimbal Controller: Supply");
    expect(filteredOptions[1]).toHaveAttribute("aria-posinset", "2");

    // Empty state for an unmatched multi-word query (not offered as a part MPN to track).
    fireEvent.change(input, { target: { value: "zzzz no such command" } });
    expect(listbox.querySelectorAll('[role="option"]')).toHaveLength(0);
    expect(screen.getByText(/No matches for “zzzz no such command”/)).toBeInTheDocument();

    // Filter back and press Enter to navigate.
    fireEvent.change(input, { target: { value: "Gimbal" } });
    fireEvent.keyDown(screen.getByRole("dialog"), { key: "Enter" });
    expect(screen.getByTestId("location").textContent).toBe("/project/gimbal-777");
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });
});
