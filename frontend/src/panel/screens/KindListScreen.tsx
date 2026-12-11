import { ArrowLeft, ChevronRight } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { PanelCategoryKind } from "@/panel/lib/panel-api";

interface KindListScreenProps {
  category: string;
  label: string;
  kinds: PanelCategoryKind[];
  total: number;
  showCounts: boolean;
  sort: "name" | "count";
  onBack: () => void;
  onSelectKind: (kind: string) => void;
}

/** The second level of the panel's key: a family opens its kinds. */
export function KindListScreen({
  category,
  label,
  kinds,
  total,
  showCounts,
  sort,
  onBack,
  onSelectKind,
}: KindListScreenProps) {
  const ordered = [...kinds].sort((left, right) =>
    sort === "name"
      ? left.name.localeCompare(right.name)
      : right.count - left.count || left.name.localeCompare(right.name),
  );
  return (
    <div className="flex flex-col gap-2">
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
          <h2 className="truncate text-sm font-semibold">{category}</h2>
          <p className="text-[10px] text-muted-foreground">
            {total} parts · choose a {label.toLowerCase()}
          </p>
        </div>
      </div>

      <div className="flex flex-col gap-0.5">
        {ordered.map((kind) => (
          <button
            key={kind.name}
            onClick={() => onSelectKind(kind.name)}
            className="group flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-left transition-colors hover:bg-secondary/60"
          >
            <span className="min-w-0 flex-1 truncate text-xs font-medium text-foreground">
              {kind.name}
            </span>
            {showCounts ? (
              <Badge variant="secondary" className="text-[10px]">
                {kind.count}
              </Badge>
            ) : null}
            <ChevronRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground/50 transition-transform group-hover:translate-x-0.5" />
          </button>
        ))}

        <button
          onClick={() => onSelectKind("")}
          className="mt-1 flex w-full items-center gap-2.5 rounded-md border-t border-border/40 px-2.5 py-2 text-left transition-colors hover:bg-secondary/60"
        >
          <span className="min-w-0 flex-1 truncate text-xs font-medium text-muted-foreground">
            All {category.toLowerCase()}
          </span>
          {showCounts ? (
            <Badge variant="secondary" className="text-[10px]">
              {total}
            </Badge>
          ) : null}
          <ChevronRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground/50" />
        </button>
      </div>
    </div>
  );
}
