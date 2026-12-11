import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ChevronRight, Loader2 } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { inventoryWarnings } from "@/lib/inventory-presentation";

import { partKeyValues } from "@/panel/lib/part-key-values";
import type {
  PanelCategoryKind,
  PanelComponent,
  PanelFacets,
  PanelLayout,
  PanelLevelDisplay,
} from "@/panel/lib/panel-api";
import {
  getComponentsByCategory,
  getFacets,
  isAuthError,
  primaryLocalSource,
} from "@/panel/lib/panel-api";
import { SupplyDot } from "@/panel/screens/SupplyAvailability";
import { appendUniquePageItems, formatPanelLoadedCount } from "@/panel/lib/panel-page";
import type { CategoryBrowseState } from "@/panel/lib/view-state";

interface CategoryListScreenProps {
  category: string;
  kinds: PanelCategoryKind[];
  layout: PanelLayout;
  viewState: CategoryBrowseState;
  onViewStateChange: React.Dispatch<React.SetStateAction<CategoryBrowseState>>;
  onBack: () => void;
  onSelectComponent: (component: PanelComponent) => void;
  onAuthRequired: () => void;
  appendLog: (msg: string) => void;
}

export function CategoryListScreen({
  category,
  kinds,
  layout,
  viewState,
  onViewStateChange,
  onBack,
  onSelectComponent,
  onAuthRequired,
  appendLog,
}: CategoryListScreenProps) {
  const restored = viewState.name === category && viewState.page > 0;
  const [loading, setLoading] = useState(!restored);
  const [loadingMore, setLoadingMore] = useState(false);
  const [facets, setFacets] = useState<PanelFacets | null>(null);
  const loadMoreAbortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    setFacets(null);
    getFacets(category, viewState.kind, controller.signal)
      .then((result) => {
        if (!controller.signal.aborted) setFacets(result);
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        if (isAuthError(err)) {
          onAuthRequired();
          return;
        }
        appendLog(`Failed to load filters: ${(err as Error).message}`);
      });
    return () => controller.abort();
  }, [category, viewState.kind, appendLog, onAuthRequired]);

  useEffect(() => {
    if (viewState.name === category && viewState.page > 0) {
      setLoading(false);
      return;
    }

    const controller = new AbortController();
    setLoading(true);
    getComponentsByCategory(category, {
      kind: viewState.kind,
      mounting: viewState.mounting,
      size: viewState.size,
      filters: viewState.filters,
      page: 1,
      signal: controller.signal,
    })
      .then((page) => {
        if (controller.signal.aborted) return;
        onViewStateChange((prev) => ({
          ...prev,
          name: category,
          items: page.items,
          page: page.page,
          hasMore: page.has_more,
          total: page.total ?? (prev.name === category ? prev.total : null),
        }));
        setLoading(false);
        appendLog(`Loaded ${page.items.length} parts in "${category}"`);
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        if (isAuthError(err)) {
          onAuthRequired();
          return;
        }
        appendLog(`Failed to load category: ${(err as Error).message}`);
        setLoading(false);
      });
    return () => controller.abort();
  }, [
    category,
    viewState.name,
    viewState.page,
    viewState.kind,
    viewState.mounting,
    viewState.size,
    viewState.filters,
    appendLog,
    onAuthRequired,
    onViewStateChange,
  ]);

  useEffect(() => () => loadMoreAbortRef.current?.abort(), []);

  const setFilter = (key: string, value: string) => {
    onViewStateChange((prev) => {
      if (key === "kind" || key === "mounting" || key === "size") {
        return {
          ...prev,
          [key]: value,
          page: 0,
          items: [],
          hasMore: false,
          total: null,
        };
      }
      const filters = { ...prev.filters };
      if (value) filters[key] = value;
      else delete filters[key];
      return {
        ...prev,
        filters,
        page: 0,
        items: [],
        hasMore: false,
        total: null,
      };
    });
  };

  const loadMore = () => {
    if (!viewState.hasMore || loadingMore) return;
    loadMoreAbortRef.current?.abort();
    const controller = new AbortController();
    loadMoreAbortRef.current = controller;
    setLoadingMore(true);
    getComponentsByCategory(category, {
      kind: viewState.kind,
      mounting: viewState.mounting,
      size: viewState.size,
      filters: viewState.filters,
      page: viewState.page + 1,
      signal: controller.signal,
    })
      .then((page) => {
        if (controller.signal.aborted) return;
        onViewStateChange((prev) => ({
          ...prev,
          name: category,
          items: appendUniquePageItems(prev.name === category ? prev.items : [], page.items),
          page: page.page,
          hasMore: page.has_more,
          total: page.total ?? (prev.name === category ? prev.total : null),
        }));
        setLoadingMore(false);
        appendLog(`Loaded ${page.items.length} more parts in "${category}"`);
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        if (isAuthError(err)) {
          onAuthRequired();
          return;
        }
        appendLog(`Failed to load more: ${(err as Error).message}`);
        setLoadingMore(false);
      });
  };

  const components = viewState.name === category ? viewState.items : [];

  const filterEntries: {
    key: string;
    label: string;
    values: PanelCategoryKind[];
    selected: string;
    display: PanelLevelDisplay;
    onSelect: (value: string) => void;
  }[] = [];
  if (facets) {
    for (const key of layout.order) {
      if (key === "kind") {
        if (layout.levels.kind.mode === "filter" && kinds.length > 1) {
          filterEntries.push({
            key,
            label: layout.levels.kind.label,
            values: kinds,
            selected: viewState.kind,
            display: "buttons",
            onSelect: (value) => setFilter("kind", value),
          });
        }
      } else if (key === "mounting") {
        if (layout.levels.mounting.mode === "filter" && facets.mountings.length > 1) {
          filterEntries.push({
            key,
            label: layout.levels.mounting.label,
            values: facets.mountings,
            selected: viewState.mounting,
            display: layout.levels.mounting.display,
            onSelect: (value) => setFilter("mounting", value),
          });
        }
      } else if (key === "size") {
        if (layout.levels.size.mode === "filter" && facets.sizes.length > 1) {
          filterEntries.push({
            key,
            label: layout.levels.size.label,
            values: facets.sizes,
            selected: viewState.size,
            display: layout.levels.size.display,
            onSelect: (value) => setFilter("size", value),
          });
        }
      } else {
        const definition = layout.filters.find((filter) => filter.key === key);
        const group = facets.filters.find((filter) => filter.key === key);
        if (definition && group && group.values.length > 1) {
          filterEntries.push({
            key,
            label: definition.label,
            values: group.values,
            selected: viewState.filters[key] ?? "",
            display: definition.display,
            onSelect: (value) => setFilter(key, value),
          });
        }
      }
    }
  }

  return (
    <div className="flex flex-col gap-2">
      {/* Header */}
      <div className="flex items-center gap-2 pb-1">
        <Button
          variant="ghost"
          size="icon-xs"
          onClick={onBack}
          className="shrink-0"
          aria-label="Back to categories"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
        </Button>
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-sm font-semibold">
            {viewState.kind || category || "Uncategorized"}
          </h2>
          {!loading && (
            <p className="text-[10px] text-muted-foreground">
              {formatPanelLoadedCount(components.length, viewState.total, viewState.hasMore)}
            </p>
          )}
        </div>
      </div>

      {/* Filters */}
      {filterEntries.length > 0 ? (
        <div className="flex flex-col gap-1.5 pb-1">
          {filterEntries.map((entry) => (
            <FacetFilter
              key={entry.key}
              label={entry.label}
              values={entry.values}
              selected={entry.selected}
              display={entry.display}
              onSelect={entry.onSelect}
            />
          ))}
        </div>
      ) : null}

      {/* Part List */}
      {loading ? (
        <div className="space-y-1.5">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-12 w-full" />
          ))}
        </div>
      ) : components.length === 0 ? (
        <div className="rounded border border-dashed border-border/50 px-3 py-8 text-center text-xs text-muted-foreground">
          {viewState.mounting || viewState.size
            ? "No parts match these filters."
            : "No parts found in this category."}
        </div>
      ) : (
        <div className="flex flex-col gap-0.5">
          {components.map((comp) => {
            const local = primaryLocalSource(comp);
            const detail =
              partKeyValues(comp) || (comp.description || comp.summary || "").trim();
            return (
            <button
              key={comp.id}
              onClick={() => onSelectComponent(comp)}
              className="group flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left transition-colors hover:bg-secondary/60"
            >
              <span className="min-w-0 flex-1">
                <span className="block truncate text-xs font-medium text-foreground">
                  {comp.name}
                </span>
                <span className="block truncate text-[10px] text-muted-foreground">
                  {comp.manufacturer || "Unknown"} · {comp.package_name || "—"}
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
              <StockBadge
                quantity={local?.stock ?? 0}
                known={local !== null}
                mixedUnits={Boolean(local?.mixed_units)}
                warning={inventoryWarnings(local).join(" · ")}
              />
              <ChevronRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground/50 transition-transform group-hover:translate-x-0.5" />
            </button>
            );
          })}
          {viewState.hasMore && (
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
        </div>
      )}
    </div>
  );
}

function FacetFilter({
  label,
  values,
  selected,
  display,
  onSelect,
}: {
  label: string;
  values: PanelCategoryKind[];
  selected: string;
  display: PanelLevelDisplay;
  onSelect: (value: string) => void;
}) {
  if (display === "dropdown") {
    return (
      <div className="flex items-center gap-2">
        <span className="shrink-0 text-[9px] font-semibold uppercase tracking-wide text-muted-foreground">
          {label}
        </span>
        <select
          value={selected}
          onChange={(event) => onSelect(event.target.value)}
          aria-label={label}
          className="min-w-0 flex-1 rounded border border-border bg-secondary/40 px-1.5 py-0.5 text-[10px] text-foreground"
        >
          <option value="">All</option>
          {values.map((value) => (
            <option key={value.name} value={value.name}>
              {value.name} ({value.count})
            </option>
          ))}
        </select>
      </div>
    );
  }
  return (
    <FilterRow label={label} values={values} selected={selected} onSelect={onSelect} />
  );
}

function FilterRow({
  label,
  values,
  selected,
  onSelect,
}: {
  label: string;
  values: PanelCategoryKind[];
  selected: string;
  onSelect: (value: string) => void;
}) {
  return (
    <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
      <span className="shrink-0 text-[9px] font-semibold uppercase tracking-wide text-muted-foreground">
        {label}
      </span>
      <FilterChip label="All" active={!selected} onClick={() => onSelect("")} />
      {values.map((value) => (
        <FilterChip
          key={value.name}
          label={`${value.name} ${value.count}`}
          active={selected === value.name}
          onClick={() => onSelect(value.name)}
        />
      ))}
    </div>
  );
}

function FilterChip({
  label,
  active,
  onClick,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={`shrink-0 rounded-full border px-2 py-0.5 text-[9px] transition-colors ${
        active
          ? "border-border bg-secondary text-foreground"
          : "border-border/60 text-muted-foreground hover:text-foreground"
      }`}
    >
      {label}
    </button>
  );
}

function StockBadge({
  quantity,
  known,
  mixedUnits,
  warning,
}: {
  quantity: number;
  known: boolean;
  mixedUnits?: boolean;
  warning: string;
}) {
  const inStock = known && !warning && quantity > 0;
  return (
    <Badge
      variant={!known || warning ? "secondary" : inStock ? "default" : "destructive"}
      className={`text-[9px] ${inStock ? "bg-emerald-600/90 text-white" : ""}`}
      title={warning || undefined}
    >
      {!known ? "?" : mixedUnits ? "mix" : warning ? "!" : inStock ? quantity : "0"}
    </Badge>
  );
}
