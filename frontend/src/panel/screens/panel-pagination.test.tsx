import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { useState } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { PanelComponent, PanelPageResult } from "@/panel/lib/panel-api";
import {
  getCategories,
  getComponentsByCategory,
  getFacets,
  searchComponents,
} from "@/panel/lib/panel-api";
import { emptyCategoryBrowse, emptyFinderView, type FinderViewState } from "@/panel/lib/view-state";
import { DEFAULT_PANEL_LAYOUT } from "@/lib/remote-symbol-layout";

import { CategoryListScreen } from "./CategoryListScreen";
import { SymbolFinderScreen } from "./SymbolFinderScreen";

vi.mock("@/panel/lib/panel-api", async (importOriginal) => ({
  ...await importOriginal<typeof import("@/panel/lib/panel-api")>(),
  getCategories: vi.fn(),
  getComponentsByCategory: vi.fn(),
  getFacets: vi.fn(),
  searchComponents: vi.fn(),
}));

const noop = () => {};

function component(overrides: Partial<PanelComponent> = {}): PanelComponent {
  return {
    id: "part",
    slug: "part",
    name: "Inventory test",
    identity_kind: "mpn",
    manufacturer: "Prism",
    mpn: "P-1",
    description: "Pagination fixture",
    package_name: "",
    category: "Parts",
    datasheet_url: "",
    summary: "",
    version: "1",
    library_name: "",
    symbol_name: "",
    representations: [],
    assets: [],
    missing_assets: [],
    availability_state: "metadata_only",
    place_enabled: false,
    default_representation_id: "",
    effective_representation_id: "",
    preview_status: {},
    symbol_preview_url: "",
    footprint_preview_url: "",
    manifest_url: "",
    inline_url: "",
    ...overrides,
  };
}

function pageOf(
  items: PanelComponent[],
  overrides: Partial<PanelPageResult> = {},
): PanelPageResult {
  return {
    items,
    total: null,
    has_more: false,
    page: 1,
    pages: null,
    page_size: 50,
    ...overrides,
  };
}

function CategoryHarness({
  total = 501,
  initial = emptyCategoryBrowse("Parts", total),
}: {
  total?: number | null;
  initial?: ReturnType<typeof emptyCategoryBrowse>;
}) {
  const [view, setView] = useState(initial);
  return (
    <CategoryListScreen
      category="Parts"
      kinds={[]}
      layout={DEFAULT_PANEL_LAYOUT}
      viewState={view}
      onViewStateChange={setView}
      onBack={noop}
      onSelectComponent={noop}
      onAuthRequired={noop}
      appendLog={noop}
    />
  );
}

function FinderHarness({ initial = emptyFinderView() }: { initial?: FinderViewState }) {
  const [view, setView] = useState(initial);
  return (
    <SymbolFinderScreen
      viewState={view}
      onViewStateChange={setView}
      onSelectCategory={noop}
      onSelectComponent={noop}
      onAuthRequired={noop}
      appendLog={noop}
      presets={[]}
      presetName=""
      onSelectPreset={noop}
    />
  );
}

beforeEach(() => {
  vi.mocked(getCategories).mockReset();
  vi.mocked(getComponentsByCategory).mockReset();
  vi.mocked(getFacets).mockReset();
  vi.mocked(getFacets).mockResolvedValue({ mountings: [], sizes: [], filters: [] });
  vi.mocked(searchComponents).mockReset();
});

describe("category pagination", () => {
  it("loads one page, then appends the next without walking the catalog", async () => {
    vi.mocked(getComponentsByCategory)
      .mockResolvedValueOnce(pageOf([component({ id: "a", name: "First part" })], {
        has_more: true,
        total: null,
      }))
      .mockResolvedValueOnce(pageOf([component({ id: "b", name: "Last part" })], {
        page: 2,
        has_more: false,
        total: null,
      }));

    render(<CategoryHarness />);

    expect(await screen.findByText("First part")).toBeInTheDocument();
    expect(screen.getByText("1 of 501 parts")).toBeInTheDocument();
    expect(getComponentsByCategory).toHaveBeenCalledTimes(1);
    expect(getComponentsByCategory).toHaveBeenNthCalledWith(
      1,
      "Parts",
      expect.objectContaining({ page: 1 }),
    );

    fireEvent.click(screen.getByRole("button", { name: /load more/i }));
    expect(await screen.findByText("Last part")).toBeInTheDocument();
    expect(screen.getByText("2 of 501 parts")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /load more/i })).not.toBeInTheDocument();
    expect(getComponentsByCategory).toHaveBeenCalledTimes(2);
    expect(getComponentsByCategory).toHaveBeenNthCalledWith(
      2,
      "Parts",
      expect.objectContaining({ page: 2 }),
    );
  });

  it("keeps a restored category page without refetching", async () => {
    render(
      <CategoryHarness
        initial={{
          name: "Parts",
          kind: "",
          mounting: "",
          size: "",
          filters: {},
          items: [component({ id: "kept", name: "Kept part" })],
          page: 3,
          hasMore: true,
          total: 501,
        }}
      />,
    );

    expect(await screen.findByText("Kept part")).toBeInTheDocument();
    expect(screen.getByText("1 of 501 parts")).toBeInTheDocument();
    expect(getComponentsByCategory).not.toHaveBeenCalled();
  });

  it("narrows a category with a facet and re-requests the first page", async () => {
    vi.mocked(getFacets).mockResolvedValue({
      mountings: [
        { name: "SMD", count: 2 },
        { name: "THT", count: 1 },
      ],
      sizes: [],
      filters: [],
    });
    vi.mocked(getComponentsByCategory).mockResolvedValue(
      pageOf([component({ id: "smd", name: "SMD part" })]),
    );

    render(<CategoryHarness />);

    expect(await screen.findByText("SMD part")).toBeInTheDocument();
    fireEvent.click(await screen.findByRole("button", { name: "SMD 2" }));

    await waitFor(() =>
      expect(getComponentsByCategory).toHaveBeenLastCalledWith(
        "Parts",
        expect.objectContaining({ mounting: "SMD", page: 1 }),
      ),
    );
  });

  it("ignores a cancelled first page", async () => {
    let resolvePage: ((value: PanelPageResult) => void) | undefined;
    vi.mocked(getComponentsByCategory).mockImplementation((_category, query) =>
      new Promise((resolve, reject) => {
        query?.signal?.addEventListener("abort", () => {
          reject(Object.assign(new Error("Aborted"), { name: "AbortError" }));
        });
        resolvePage = resolve;
      }),
    );

    const { unmount } = render(<CategoryHarness total={null} />);
    await waitFor(() => expect(getComponentsByCategory).toHaveBeenCalled());
    unmount();
    await act(async () => {
      resolvePage?.(pageOf([component({ id: "stale", name: "Stale part" })], { has_more: true }));
    });

    expect(screen.queryByText("Stale part")).not.toBeInTheDocument();
  });
});

describe("search pagination", () => {
  it("searches one page and can continue through later matches", async () => {
    vi.mocked(getCategories).mockResolvedValue([]);
    vi.mocked(searchComponents)
      .mockResolvedValueOnce(pageOf([component({ id: "a", name: "First match" })], {
        has_more: true,
      }))
      .mockResolvedValueOnce(pageOf([component({ id: "b", name: "Last match" })], {
        page: 2,
        has_more: false,
      }));

    render(<FinderHarness initial={{ ...emptyFinderView(), query: "res" }} />);

    expect(await screen.findByText("First match")).toBeInTheDocument();
    expect(screen.getByText("1 result loaded")).toBeInTheDocument();
    expect(searchComponents).toHaveBeenCalledTimes(1);
    expect(searchComponents).toHaveBeenNthCalledWith(
      1,
      "res",
      expect.objectContaining({ page: 1 }),
    );

    fireEvent.click(screen.getByRole("button", { name: /load more/i }));
    expect(await screen.findByText("Last match")).toBeInTheDocument();
    expect(screen.getByText("2 results")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /load more/i })).not.toBeInTheDocument();
    expect(searchComponents).toHaveBeenNthCalledWith(
      2,
      "res",
      expect.objectContaining({ page: 2 }),
    );
  });

  it("does not refetch a search that is already in the preserved view", async () => {
    vi.mocked(getCategories).mockResolvedValue([]);

    render(
      <FinderHarness
        initial={{
          query: "res",
          fetchedQuery: "res",
          search: {
            items: [component({ id: "kept", name: "Kept match" })],
            page: 2,
            hasMore: true,
            total: null,
          },
        }}
      />,
    );

    expect(await screen.findByText("Kept match")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /load more/i })).toBeInTheDocument();
    expect(searchComponents).not.toHaveBeenCalled();
  });

  it("shows a failed first page as an error and retries the same query", async () => {
    vi.mocked(getCategories).mockResolvedValue([]);
    vi.mocked(searchComponents)
      .mockRejectedValueOnce(new Error("Network error: 502"))
      .mockResolvedValueOnce(pageOf([component({ id: "op", name: "LM358 op-amp" })]));

    render(<FinderHarness initial={{ ...emptyFinderView(), query: "LM358" }} />);

    expect(await screen.findByText("Search failed")).toBeInTheDocument();
    expect(screen.getByText("Network error: 502")).toBeInTheDocument();
    expect(screen.queryByText("No matching components found.")).not.toBeInTheDocument();
    expect(searchComponents).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole("button", { name: /retry/i }));
    expect(await screen.findByText("LM358 op-amp")).toBeInTheDocument();
    expect(screen.queryByText("Search failed")).not.toBeInTheDocument();
    expect(searchComponents).toHaveBeenCalledTimes(2);
    expect(searchComponents).toHaveBeenNthCalledWith(
      2,
      "LM358",
      expect.objectContaining({ page: 1 }),
    );
  });

  it("drops a late page from a superseded query", async () => {
    vi.mocked(getCategories).mockResolvedValue([]);
    let resolveOld: ((value: PanelPageResult) => void) | undefined;
    vi.mocked(searchComponents).mockImplementation((query, pageQuery) => {
      if (query === "old") {
        return new Promise((resolve, reject) => {
          pageQuery?.signal?.addEventListener("abort", () => {
            reject(Object.assign(new Error("Aborted"), { name: "AbortError" }));
          });
          resolveOld = resolve;
        });
      }
      return Promise.resolve(pageOf([component({ id: "new", name: "New match" })]));
    });

    render(<FinderHarness initial={{ ...emptyFinderView(), query: "old" }} />);
    await waitFor(() => expect(searchComponents).toHaveBeenCalledWith(
      "old",
      expect.objectContaining({ page: 1 }),
    ));

    fireEvent.change(screen.getByPlaceholderText(/search/i), { target: { value: "new" } });
    expect(await screen.findByText("New match")).toBeInTheDocument();

    await act(async () => {
      resolveOld?.(pageOf([component({ id: "stale", name: "Stale match" })], { has_more: true }));
    });

    expect(screen.queryByText("Stale match")).not.toBeInTheDocument();
    expect(screen.getByText("New match")).toBeInTheDocument();
  });
});

function deferredPage() {
  let finish!: (value: PanelPageResult) => void;
  const pending = new Promise<PanelPageResult>((resolve) => {
    finish = resolve;
  });
  return { pending, finish: (value: PanelPageResult) => finish(value) };
}

describe("search cancellation", () => {
  beforeEach(() => {
    vi.mocked(getCategories).mockResolvedValue([{ name: "ICs", count: 3 }]);
  });

  it("does not restore a cleared query when the first page resolves after abort", async () => {
    const first = deferredPage();
    vi.mocked(searchComponents).mockReturnValue(first.pending);

    render(<FinderHarness initial={{ ...emptyFinderView(), query: "old" }} />);
    await waitFor(() => expect(searchComponents).toHaveBeenCalledTimes(1));

    fireEvent.change(screen.getByPlaceholderText(/search/i), { target: { value: "" } });
    expect(await screen.findByText("ICs")).toBeInTheDocument();

    await act(async () => {
      first.finish(pageOf([component({ id: "stale", name: "Stale match" })]));
    });

    expect(screen.queryByText("Stale match")).not.toBeInTheDocument();
    expect(screen.getByText("ICs")).toBeInTheDocument();
  });

  it("does not publish a late first page after the finder unmounts", async () => {
    const first = deferredPage();
    vi.mocked(searchComponents).mockReturnValue(first.pending);
    const onViewStateChange = vi.fn();
    const { unmount } = render(
      <SymbolFinderScreen
        viewState={{ ...emptyFinderView(), query: "old" }}
        onViewStateChange={onViewStateChange}
        onSelectCategory={noop}
        onSelectComponent={noop}
        onAuthRequired={noop}
        appendLog={noop}
        presets={[]}
        presetName=""
        onSelectPreset={noop}
      />,
    );
    await waitFor(() => expect(searchComponents).toHaveBeenCalledTimes(1));
    unmount();

    await act(async () => {
      first.finish(pageOf([component({ id: "stale", name: "Stale match" })]));
    });

    expect(onViewStateChange).not.toHaveBeenCalled();
    expect(screen.queryByText("Stale match")).not.toBeInTheDocument();
  });

  it("keeps the newer query when the older page resolves after abort", async () => {
    const older = deferredPage();
    vi.mocked(searchComponents).mockImplementation((query) => {
      if (query === "old") return older.pending;
      return Promise.resolve(pageOf([component({ id: "new", name: "New match" })]));
    });

    render(<FinderHarness initial={{ ...emptyFinderView(), query: "old" }} />);
    await waitFor(() => expect(searchComponents).toHaveBeenCalledWith(
      "old",
      expect.objectContaining({ page: 1 }),
    ));

    fireEvent.change(screen.getByPlaceholderText(/search/i), { target: { value: "new" } });
    expect(await screen.findByText("New match")).toBeInTheDocument();

    await act(async () => {
      older.finish(pageOf([component({ id: "stale", name: "Stale match" })]));
    });

    expect(screen.queryByText("Stale match")).not.toBeInTheDocument();
    expect(screen.getByText("New match")).toBeInTheDocument();
  });

  it("does not apply a late retry after the finder unmounts", async () => {
    const retry = deferredPage();
    vi.mocked(searchComponents)
      .mockRejectedValueOnce(new Error("Network error: 502"))
      .mockReturnValueOnce(retry.pending);

    const { unmount } = render(
      <FinderHarness initial={{ ...emptyFinderView(), query: "LM358" }} />,
    );
    expect(await screen.findByText("Search failed")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /retry/i }));
    await waitFor(() => expect(searchComponents).toHaveBeenCalledTimes(2));
    unmount();

    await act(async () => {
      retry.finish(pageOf([component({ id: "late", name: "Late retry match" })]));
    });

    expect(screen.queryByText("Late retry match")).not.toBeInTheDocument();
  });

  it("does not append a late Load more page after the query is cleared", async () => {
    const extra = deferredPage();
    vi.mocked(searchComponents)
      .mockResolvedValueOnce(pageOf([component({ id: "a", name: "First match" })], { has_more: true }))
      .mockReturnValueOnce(extra.pending);

    render(<FinderHarness initial={{ ...emptyFinderView(), query: "res" }} />);
    expect(await screen.findByText("First match")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /load more/i }));
    await waitFor(() => expect(searchComponents).toHaveBeenCalledTimes(2));

    fireEvent.change(screen.getByPlaceholderText(/search/i), { target: { value: "" } });
    expect(await screen.findByText("ICs")).toBeInTheDocument();

    await act(async () => {
      extra.finish(pageOf([component({ id: "b", name: "Late extra match" })], { page: 2 }));
    });

    expect(screen.queryByText("Late extra match")).not.toBeInTheDocument();
    expect(screen.queryByText("First match")).not.toBeInTheDocument();
  });

  it("does not append a late Load more page after unmount", async () => {
    const extra = deferredPage();
    vi.mocked(searchComponents).mockReturnValue(extra.pending);
    const onViewStateChange = vi.fn();
    const { unmount } = render(
      <SymbolFinderScreen
        viewState={{
          query: "res",
          fetchedQuery: "res",
          search: {
            items: [component({ id: "a", name: "First match" })],
            page: 1,
            hasMore: true,
            total: null,
          },
        }}
        onViewStateChange={onViewStateChange}
        onSelectCategory={noop}
        onSelectComponent={noop}
        onAuthRequired={noop}
        appendLog={noop}
        presets={[]}
        presetName=""
        onSelectPreset={noop}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: /load more/i }));
    await waitFor(() => expect(searchComponents).toHaveBeenCalledTimes(1));
    unmount();

    await act(async () => {
      extra.finish(pageOf([component({ id: "b", name: "Late extra match" })], { page: 2 }));
    });

    expect(onViewStateChange).not.toHaveBeenCalled();
  });

  it("keeps restored finder results when remounting after detail", async () => {
    const preserved = {
      query: "res",
      fetchedQuery: "res",
      search: {
        items: [component({ id: "kept", name: "Kept match" })],
        page: 2,
        hasMore: true,
        total: null,
      },
    };

    const { unmount } = render(<FinderHarness initial={preserved} />);
    expect(await screen.findByText("Kept match")).toBeInTheDocument();
    expect(searchComponents).not.toHaveBeenCalled();
    unmount();

    render(<FinderHarness initial={preserved} />);
    expect(await screen.findByText("Kept match")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /load more/i })).toBeInTheDocument();
    expect(searchComponents).not.toHaveBeenCalled();
  });
});

describe("part description", () => {
  it("shows a part's description under its identity in search results", async () => {
    vi.mocked(getCategories).mockResolvedValue([]);
    vi.mocked(searchComponents).mockResolvedValue(
      pageOf([
        component({
          id: "resistor",
          name: "10K resistor",
          description: "10K, 50V, 1%, 100mW",
        }),
      ]),
    );

    render(<FinderHarness initial={{ ...emptyFinderView(), query: "10K" }} />);

    expect(await screen.findByText("10K, 50V, 1%, 100mW")).toBeInTheDocument();
  });

  it("shows a part's description in a category list", async () => {
    vi.mocked(getComponentsByCategory).mockResolvedValue(
      pageOf([
        component({
          id: "resistor",
          name: "10K resistor",
          description: "10K, 50V, 1%, 100mW",
        }),
      ]),
    );

    render(<CategoryHarness />);

    expect(await screen.findByText("10K, 50V, 1%, 100mW")).toBeInTheDocument();
  });

  it("prefers key values from custom fields over the description", async () => {
    vi.mocked(getCategories).mockResolvedValue([]);
    vi.mocked(searchComponents).mockResolvedValue(
      pageOf([
        component({
          id: "resistor",
          name: "10K resistor 0603",
          description: "A general purpose resistor",
          extra_fields: {
            tolerance: "±1%",
            power_dissipation_w: "0.1",
            temp_max_c: "155",
          },
        }),
      ]),
    );

    render(<FinderHarness initial={{ ...emptyFinderView(), query: "10K" }} />);

    expect(await screen.findByText("±1% · 0.1W · 155°C")).toBeInTheDocument();
    expect(screen.queryByText("A general purpose resistor")).not.toBeInTheDocument();
  });
});

