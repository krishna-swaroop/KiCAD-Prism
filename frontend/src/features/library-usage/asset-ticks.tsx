import { Box, CircuitBoard, Cpu, type LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils";

/**
 * The asset types a catalog part is checked for, in display order. Each uses the icon of the
 * viewer tab it belongs to (Schematic, PCB, 3D), so the same picture means the same thing.
 */
export const PRESENCE_ASSETS: ReadonlyArray<{ type: "symbol" | "footprint" | "3dmodel"; label: string; icon: LucideIcon }> = [
  { type: "symbol", label: "Symbol", icon: Cpu },
  { type: "footprint", label: "Footprint", icon: CircuitBoard },
  { type: "3dmodel", label: "3D model", icon: Box },
];

export type PresenceAssetType = (typeof PRESENCE_ASSETS)[number]["type"];
export type AssetPresence = Record<PresenceAssetType, boolean>;

/** The asset types `assets` lacks, in display order. */
export function missingAssets(assets: AssetPresence): PresenceAssetType[] {
  return PRESENCE_ASSETS.filter(({ type }) => !assets[type]).map(({ type }) => type);
}

/** Symbol, footprint and 3D model icons: green when the catalog part has the asset, red when it lacks it. */
export function AssetTicks({ assets, className }: { assets: AssetPresence; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5", className)}>
      {PRESENCE_ASSETS.map(({ type, label, icon: Icon }) => {
        const present = assets[type];
        const name = `${label}: ${present ? "in library" : "missing"}`;
        return (
          <span key={type} role="img" aria-label={name} title={name} className="inline-flex">
            <Icon className={cn("h-4 w-4", present ? "text-success" : "text-destructive")} aria-hidden />
          </span>
        );
      })}
    </span>
  );
}
