import type { UntrackedPrices } from "@/types/supply";
import { getUntrackedPrices } from "./tracking-api";
import { useLoaded } from "./use-loaded";

const fetcher = (signal: AbortSignal) => getUntrackedPrices(signal);

/** How many library parts nothing follows have a price, in all and per connector; null until known. */
export function useUntrackedPrices(): UntrackedPrices | null {
  return useLoaded<UntrackedPrices>("connectors/untracked-prices", fetcher, "Could not load the untracked prices").data;
}

export function UntrackedPricesBar({ prices }: { prices: UntrackedPrices }) {
  const share = Math.min(100, Math.round((prices.priced / prices.parts) * 100));
  return (
    <div className="space-y-1">
      <div className="flex items-baseline justify-between text-xs">
        <span className="font-medium uppercase tracking-wider text-muted-foreground">Untracked parts priced</span>
        <span className="tabular-nums">{prices.priced.toLocaleString()} / {prices.parts.toLocaleString()}</span>
      </div>
      <div role="progressbar" aria-label="Share of untracked parts with a price" aria-valuemin={0} aria-valuemax={100} aria-valuenow={share} className="h-1.5 overflow-hidden bg-muted">
        <div className="h-full bg-primary" style={{ width: `${share}%` }} />
      </div>
    </div>
  );
}
