import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronRight, CircleAlert, Loader2, RefreshCw, Search } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { inventoryWarnings } from "@/lib/inventory-presentation";

import { partKeyValues } from "@/panel/lib/part-key-values";
import type { PanelCategory, PanelComponent, PanelPreset } from "@/panel/lib/panel-api";
import {
  getCategories,
  searchComponents,
  isAuthError,
  primaryLocalSource,
} from "@/panel/lib/panel-api";
import { appendUniquePageItems, formatPanelLoadedCount } from "@/panel/lib/panel-page";

import { emptyPagedList, type FinderViewState } from "@/panel/lib/view-state";
import { SupplyDot } from "@/panel/screens/SupplyAvailability";

interface SymbolFinderScreenProps {
  viewState: FinderViewState;
  onViewStateChange: React.Dispatch<React.SetStateAction<FinderViewState>>;
  onSelectCategory: (category: PanelCategory) => void;
  onSelectComponent: (component: PanelComponent) => void;
  onAuthRequired: () => void;
  appendLog: (msg: string) => void;
  presets: PanelPreset[];
  presetName: string;
  onSelectPreset: (name: string) => void;
}

const CATEGORY_ICONS: Record<string, string> = {
  Resistors: "Ω",
  Capacitors: "⊣⊢",
  Inductors: "⏁",
  Diodes: "▷|",
  Transistors: "⏚",
  ICs: "⬡",
  Connectors: "⊞",
  Crystals: "◇",
};

function categoryIcon(name: string): string {
  if (!name) return "📦";
  return CATEGORY_ICONS[name] || "⬡";
}

export function SymbolFinderScreen({
  viewState,
  onViewStateChange,
  onSelectCategory,
  onSelectComponent,
  onAuthRequired,
  appendLog,
  presets,
  presetName,
  onSelectPreset,
}: SymbolFinderScreenProps) {
  const { query, fetchedQuery, search } = viewState;
  const setQuery = useCallback(
    (value: string) => onViewStateChange((prev) => ({ ...prev, query: value })),
    [onViewStateChange],
  );
  const [categories, setCategories] = useState<PanelCategory[]>([]);
  const [loadingCategories, setLoadingCategories] = useState(true);
  const [searching, setSearching] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const searchAbortRef = useRef<AbortController | null>(null);
  const loadMoreAbortRef = useRef<AbortController | null>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const runFirstPage = useCallback((trimmed: string, signal: AbortSignal) => {
    searchComponents(trimmed, { page: 1, signal })
      .then((page) => {
        if (signal.aborted) return;
        setSearchError(null);
        onViewStateChange((prev) => ({
          ...prev,
          fetchedQuery: trimmed,
          search: {
            items: page.items,
            page: page.page,
            hasMore: page.has_more,
            total: page.total,
          },
        }));
        setSearching(false);
      })
      .catch((err) => {
        if (signal.aborted) return;
        if (isAuthError(err)) {
          onAuthRequired();
          return;
        }
        appendLog(`Search failed: ${(err as Error).message}`);
        setSearchError((err as Error).message);
        setSearching(false);
      });
  }, [appendLog, onAuthRequired, onViewStateChange]);

  // Load categories on mount
  useEffect(() => {
    const controller = new AbortController();
    getCategories(controller.signal)
      .then((cats) => {
        if (!controller.signal.aborted) {
          setCategories(cats);
          setLoadingCategories(false);
          appendLog(`Loaded ${cats.length} categories`);
        }
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        if (isAuthError(err)) {
          onAuthRequired();
          return;
        }
        appendLog(`Failed to load categories: ${(err as Error).message}`);
        setLoadingCategories(false);
      });
    return () => controller.abort();
  }, [appendLog, onAuthRequired]);

  // Debounced first-page search. Remounts keep an already-fetched query.
  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    loadMoreAbortRef.current?.abort();
    setLoadingMore(false);

    const trimmed = query.trim();
    if (!trimmed) {
      setSearching(false);
      setSearchError(null);
      onViewStateChange((prev) => {
        if (prev.fetchedQuery === "" && prev.search.page === 0 && prev.search.items.length === 0) {
          return prev;
        }
        return { ...prev, fetchedQuery: "", search: emptyPagedList() };
      });
      return;
    }

    if (trimmed === fetchedQuery) {
      setSearching(false);
      setSearchError(null);
      return;
    }

    setSearching(true);
    setSearchError(null);
    debounceRef.current = setTimeout(() => {
      if (searchAbortRef.current) searchAbortRef.current.abort();
      const controller = new AbortController();
      searchAbortRef.current = controller;
      runFirstPage(trimmed, controller.signal);
    }, 150);

    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
      searchAbortRef.current?.abort();
    };
  }, [query, fetchedQuery, runFirstPage, onViewStateChange]);

  useEffect(() => () => loadMoreAbortRef.current?.abort(), []);

  const retrySearch = () => {
    const trimmed = query.trim();
    if (!trimmed || searching) return;
    searchAbortRef.current?.abort();
    const controller = new AbortController();
    searchAbortRef.current = controller;
    setSearching(true);
    setSearchError(null);
    runFirstPage(trimmed, controller.signal);
  };

  const loadMore = () => {
    const trimmed = query.trim();
    if (!trimmed || !search.hasMore || loadingMore) return;
    loadMoreAbortRef.current?.abort();
    const controller = new AbortController();
    loadMoreAbortRef.current = controller;
    setLoadingMore(true);
    searchComponents(trimmed, { page: search.page + 1, signal: controller.signal })
      .then((page) => {
        if (controller.signal.aborted) return;
        onViewStateChange((prev) => ({
          ...prev,
          search: {
            items: appendUniquePageItems(prev.search.items, page.items),
            page: page.page,
            hasMore: page.has_more,
            total: page.total ?? prev.search.total,
          },
        }));
        setLoadingMore(false);
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        if (isAuthError(err)) {
          onAuthRequired();
          return;
        }
        appendLog(`Search failed: ${(err as Error).message}`);
        setLoadingMore(false);
      });
  };

  const isSearching = query.trim().length > 0;

  return (
    <div className="flex flex-col gap-3">
      {/* Search bar */}
      <div className="sticky top-0 z-10 bg-background/95 pb-2 pt-1 backdrop-blur">
        <div className="relative">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by value, MPN, manufacturer, description…"
            className="h-9 bg-secondary/50 pl-8 text-xs"
          />
        </div>
      </div>

      {/* Category Grid (shown when not searching) */}
      {!isSearching && (
        <div className="flex flex-col gap-0.5">
          {presets.length > 1 ? (
            <div className="flex items-center gap-2 px-1 pb-1">
              <span className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
                Preset
              </span>
              <select
                value={presetName}
                onChange={(event) => onSelectPreset(event.target.value)}
                aria-label="Panel preset"
                className="min-w-0 flex-1 rounded border border-border bg-secondary/50 px-1.5 py-0.5 text-[10px] text-foreground"
              >
                {presets.map((preset) => (
                  <option key={preset.name} value={preset.name}>
                    {preset.name}
                  </option>
                ))}
              </select>
            </div>
          ) : null}
          <p className="px-1 pb-1 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
            Categories
          </p>
          {loadingCategories ? (
            <div className="space-y-1.5">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-9 w-full" />
              ))}
            </div>
          ) : categories.length === 0 ? (
            <div className="rounded border border-dashed border-border/50 px-3 py-6 text-center text-xs text-muted-foreground">
              No categories found in the catalog.
            </div>
          ) : (
            categories.map((cat) => (
              <button
                key={cat.name}
                onClick={() => onSelectCategory(cat)}
                className="group flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-left transition-colors hover:bg-secondary/60"
              >
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded bg-secondary text-xs font-bold text-muted-foreground">
                  {categoryIcon(cat.name)}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-xs font-medium text-foreground">
                    {cat.name || "Uncategorized"}
                  </span>
                </span>
                <Badge variant="secondary" className="text-[10px]">
                  {cat.count}
                </Badge>
                <ChevronRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground/50 transition-transform group-hover:translate-x-0.5" />
              </button>
            ))
          )}
        </div>
      )}

      {/* Search results (shown when searching) */}
      {isSearching && (
        <div className="flex flex-col gap-0.5">
          <p className="px-1 pb-1 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
            Search Results
          </p>
          {searching ? (
            <div className="flex items-center justify-center gap-2 py-8 text-xs text-muted-foreground">
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              Searching…
            </div>
          ) : searchError ? (
            <SearchErrorState message={searchError} onRetry={retrySearch} />
          ) : search.items.length === 0 ? (
            <div className="rounded border border-dashed border-border/50 px-3 py-6 text-center text-xs text-muted-foreground">
              No matching components found.
            </div>
          ) : (
            <>
              <p className="px-1 pb-1 text-[10px] text-muted-foreground">
                {formatPanelLoadedCount(search.items.length, search.total, search.hasMore, "result")}
              </p>
              {search.items.map((comp) => {
                const local = primaryLocalSource(comp);
                const detail =
                  partKeyValues(comp) || (comp.description || comp.summary || "").trim();
                return (
                <button
                  key={comp.id}
                  onClick={() => onSelectComponent(comp)}
                  className="group flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-left transition-colors hover:bg-secondary/60"
                >
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-xs font-medium text-foreground">
                      {comp.name}
                    </span>
                    <span className="block truncate text-[10px] text-muted-foreground">
                      {comp.manufacturer || "Unknown"} · {comp.mpn || "—"} · {comp.package_name || "—"}
                    </span>
                    {detail && detail !== comp.name ? (
                      <span
                        className="block truncate text-[10px] text-muted-foreground/80"
                        title={detail}
                      >
                        {detail}
                      </span>
                    ) : null}
                  </span>
                  {comp.supply?.summary ? <SupplyDot summary={comp.supply.summary} /> : null}
                  <StockDot
                    quantity={local?.stock ?? 0}
                    known={local !== null}
                    warning={inventoryWarnings(local).join(" · ")}
                  />
                  <ChevronRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground/50 transition-transform group-hover:translate-x-0.5" />
                </button>
                );
              })}
              {search.hasMore && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="mt-1 w-full"
                  disabled={loadingMore}
                  onClick={loadMore}
                >
                  {loadingMore ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : "Load more"}
                </Button>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}

function SearchErrorState({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="rounded border border-destructive bg-destructive/10 px-3 py-6 text-center">
      <CircleAlert className="mx-auto h-4 w-4 text-destructive" />
      <p className="mt-2 text-xs font-medium">Search failed</p>
      <p className="mt-1 text-[10px] text-muted-foreground">{message}</p>
      <Button className="mt-3" size="sm" variant="outline" onClick={onRetry}>
        <RefreshCw className="h-3 w-3" /> Retry
      </Button>
    </div>
  );
}

function StockDot({
  quantity,
  known,
  warning,
}: {
  quantity: number;
  known: boolean;
  warning: string;
}) {
  const inStock = known && !warning && quantity > 0;
  return (
    <span
      className={`h-2 w-2 shrink-0 rounded-full ${!known || warning ? "bg-muted-foreground/40" : inStock ? "bg-emerald-500" : "bg-red-500"}`}
      title={!known ? "Stock unknown" : warning || (inStock ? `In stock (${quantity})` : "Out of stock")}
    />
  );
}
