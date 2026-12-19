import { Check, Minus } from "lucide-react";

import { cn } from "@/lib/utils";

/** The asset types a catalog part is checked for, in display order, with their short labels. */
export const PRESENCE_ASSETS = [
  { type: "symbol", label: "Symbol", short: "Sym" },
  { type: "footprint", label: "Footprint", short: "FP" },
  { type: "3dmodel", label: "3D", short: "3D" },
] as const;

export type PresenceAssetType = (typeof PRESENCE_ASSETS)[number]["type"];
export type AssetPresence = Record<PresenceAssetType, boolean>;

/** The asset types `assets` lacks, in display order. */
export function missingAssets(assets: AssetPresence): PresenceAssetType[] {
  return PRESENCE_ASSETS.filter(({ type }) => !assets[type]).map(({ type }) => type);
}

/** Symbol / Footprint / 3D, each ticked when the catalog part has it; `compact` uses short labels for table cells. */
export function AssetTicks({ assets, compact = false, className }: { assets: AssetPresence; compact?: boolean; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2 text-xs", className)}>
      {PRESENCE_ASSETS.map(({ type, label, short }) => {
        const present = assets[type];
        const Icon = present ? Check : Minus;
        return (
          <span
            key={type}
            className={cn("inline-flex items-center gap-0.5", present ? "text-foreground" : "text-muted-foreground")}
            aria-label={`${label}: ${present ? "in library" : "missing"}`}
          >
            <Icon className={cn("h-3 w-3", present ? "text-success" : "text-muted-foreground")} aria-hidden />
            {compact ? short : label}
          </span>
        );
      })}
    </span>
  );
}
