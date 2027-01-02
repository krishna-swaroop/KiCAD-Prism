import type { LibraryCoverage } from "@/types/supply";
import { getLibraryCoverage } from "./tracking-api";
import { useLoaded } from "./use-loaded";

const fetcher = (signal: AbortSignal) => getLibraryCoverage(signal);

/** How much of the Component Database has prices and stock, and what each connector prices; null until known. */
export function useLibraryCoverage(): LibraryCoverage | null {
  return useLoaded<LibraryCoverage>("connectors/library-coverage", fetcher, "Could not load the coverage").data;
}

function Share({ label, count, of }: { label: string; count: number; of: number }) {
  const share = of ? Math.min(100, Math.round((count / of) * 100)) : 0;
  return (
    <div className="space-y-1">
      <div className="flex items-baseline justify-between gap-2 text-xs">
        <span className="text-muted-foreground">{label}</span>
        <span className="tabular-nums">{count.toLocaleString()} / {of.toLocaleString()}</span>
      </div>
      <div role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={share} className="h-1.5 overflow-hidden bg-muted">
        <div className="h-full bg-primary" style={{ width: `${share}%` }} />
      </div>
    </div>
  );
}

export function LibraryCoverageBars({ coverage }: { coverage: LibraryCoverage }) {
  return (
    <section aria-label="Component Database coverage" className="space-y-2">
      <h3 className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Component Database</h3>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(14rem,1fr))] gap-x-6 gap-y-3">
        <Share label="With a price" count={coverage.priced} of={coverage.components} />
        <Share label="With stock data" count={coverage.with_stock_data} of={coverage.components} />
        <Share label="In stock" count={coverage.in_stock} of={coverage.components} />
        <Share label="Untracked parts priced" count={coverage.untracked_priced} of={coverage.untracked_parts} />
      </div>
    </section>
  );
}
