import { AlertTriangle, CheckCircle2 } from "lucide-react";

import { cn } from "@/lib/utils";
import type { PrismSystemHarnessClash, PrismSystemHarnessLiveMetrics } from "@/types/prism-semantic-viewer";

import type { DocumentHarness, ViewConnection, ViewFinding, ViewHarness } from "../api";
import { parseWaypoint, TUBE_RADIUS_MM } from "./scene-descriptor";

/** Copper cross-section (mm²) from AWG gauge (ASTM B258). */
function awgAreaMm2(awg: number): number {
  const dMm = 0.127 * 92 ** ((36 - awg) / 39);
  return Math.PI * (dMm / 2) ** 2;
}

/** Copper + insulation + covering mass estimate in grams for a bundle of given length. */
export function estimateBundleMassG(harness: ViewHarness, bundle: ViewHarness["bundles"][number], lengthMm: number | null): number | null {
  if (!lengthMm || lengthMm <= 0) return null;
  const wireSet = new Set(bundle.wires);
  const wires = harness.wires.filter((w) => wireSet.has(w.id));
  if (!wires.length) return null;
  const lengthM = lengthMm / 1000;
  let massG = 0;
  for (const w of wires) {
    const area = awgAreaMm2(w.awg ?? 22);
    // Copper density 8.96 g/cm³ => 8.96 g per m per mm²; ×1.35 accounts for fluoropolymer insulation.
    massG += area * 8.96 * 1.35 * lengthM;
  }
  if (bundle.covering) massG *= 1.18;
  return Math.round(massG * 10) / 10;
}

/** Worst-case DC voltage drop (mV) along this bundle using logical `maxCurrentA` (if defined). */
export function estimateBundleDropMv(
  harness: ViewHarness,
  bundle: ViewHarness["bundles"][number],
  lengthMm: number | null,
  connections: ViewConnection[],
): number | null {
  if (!lengthMm || lengthMm <= 0) return null;
  const matching = connections.filter(
    (c) => c.kind === "logical" && c.allocation?.harnessIds.includes(harness.id) && (c.requirements?.maxCurrentA ?? 0) > 0,
  );
  const maxCurrentA = matching.reduce((best, c) => Math.max(best, c.requirements?.maxCurrentA ?? 0), 0);
  if (!(maxCurrentA > 0)) return null;
  const wireSet = new Set(bundle.wires);
  const wires = harness.wires.filter((w) => wireSet.has(w.id));
  if (!wires.length) return null;
  const smallestArea = wires.reduce((min, w) => Math.min(min, awgAreaMm2(w.awg ?? 22)), Infinity);
  if (!Number.isFinite(smallestArea) || smallestArea <= 0) return null;
  // Annealed copper resistivity 0.01724 Ω·mm²/m.
  const resistanceOhm = (0.01724 * (lengthMm / 1000)) / smallestArea;
  return Math.round(maxCurrentA * resistanceOhm * 1000 * 10) / 10;
}

export interface RouteHudProps {
  harness: ViewHarness;
  docHarness: DocumentHarness | undefined;
  bundleId: string;
  findings: ViewFinding[];
  connections: ViewConnection[];
  liveMetrics: PrismSystemHarnessLiveMetrics | null;
  meshClashes?: readonly PrismSystemHarnessClash[];
}

/** Floating live 3D manufacturability HUD for the selected/active harness bundle. */
export function RouteHud({ harness, docHarness, bundleId, findings, connections, liveMetrics, meshClashes = [] }: RouteHudProps) {
  const bundle = harness.bundles.find((b) => b.id === bundleId);
  if (!bundle) return null;

  const isLive = liveMetrics?.bundle === bundleId;
  const lengthMm = isLive ? liveMetrics.lengthMm : (bundle.routedMm ?? bundle.usedMm ?? bundle.lengthMm);
  const odMm = bundle.section?.packedMm ?? null;
  const bendRatio = docHarness?.defaults?.bendRatio ?? 6;
  const reqBendMm = Math.round(((odMm && odMm > 0 ? odMm : TUBE_RADIUS_MM * 2) * bendRatio) * 10) / 10;
  const minBendMm = isLive ? liveMetrics.minBendMm : (bundle.minBendMm ?? null);
  const bendFail = isLive
    ? liveMetrics.violations > 0
    : (minBendMm != null && minBendMm < reqBendMm);
  const bundleKey = `${harness.id}/${bundle.id}`;
  const findingCollisions = findings.filter(
    (f) => !f.accepted && f.code === "harness.route-collides" && (f.items.includes(bundleKey) || f.items.includes(harness.id)),
  ).length;
  const meshCollisionCount = meshClashes.filter(
    (c) => c.harness === harness.id && c.bundle === bundle.id,
  ).length;
  const collisions = findingCollisions + meshCollisionCount;
  const massG = estimateBundleMassG(harness, bundle, lengthMm);
  const dropMv = estimateBundleDropMv(harness, bundle, lengthMm, connections);

  return (
    <div
      className="flex min-h-8 shrink-0 flex-wrap items-center justify-between gap-x-4 gap-y-1 border-t bg-card px-3 py-1 text-[11px]"
      role="status"
      aria-label="Route manufacturability HUD"
    >
      <div className="flex min-w-0 items-center gap-2">
        <span
          className={cn(
            "h-2 w-2 shrink-0 rounded-full",
            bendFail || collisions > 0 ? "bg-destructive" : "bg-emerald-500",
          )}
        />
        <span className="truncate font-semibold text-foreground">{`${harness.name} / ${bundle.id}`}</span>
      </div>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <Metric label="Len" value={lengthMm != null ? `${lengthMm.toFixed(1)} mm` : "—"} />
        <Metric label="OD" value={odMm != null ? `${odMm.toFixed(1)} mm` : "—"} />
        <Metric
          label="Bend R"
          value={minBendMm != null ? `${minBendMm.toFixed(1)} / ${reqBendMm.toFixed(0)} mm` : `— / ${reqBendMm.toFixed(0)} mm`}
          tone={bendFail ? "error" : minBendMm != null ? "ok" : undefined}
        />
        {dropMv != null ? <Metric label="Est. ΔV" value={`${dropMv.toFixed(1)} mV`} /> : null}
        <Metric
          label="Clash"
          value={String(collisions)}
          tone={collisions > 0 ? "error" : "ok"}
          icon={collisions > 0 ? "warn" : "ok"}
        />
        {massG != null ? <Metric label="Mass" value={`${massG.toFixed(1)} g`} /> : null}
      </div>
    </div>
  );
}

function Metric({ label, value, tone, icon }: { label: string; value: string; tone?: "ok" | "error"; icon?: "ok" | "warn" }) {
  return (
    <span className="inline-flex items-center gap-1">
      <span className="text-muted-foreground">{label}</span>
      <span className={cn(
        "inline-flex items-center gap-0.5 font-mono font-medium tabular-nums",
        tone === "error" ? "text-destructive" : tone === "ok" ? "text-emerald-600 dark:text-emerald-400" : "text-foreground",
      )}>
        {icon === "warn" ? <AlertTriangle className="h-3 w-3" /> : icon === "ok" ? <CheckCircle2 className="h-3 w-3" /> : null}
        {value}
      </span>
    </span>
  );
}

/** Resolve the active `(harnessId, bundleId)` from the current page selection (or fallback to first harness bundle in Route mode). */
export function resolveActiveBundle(
  selected: string | null,
  harnesses: ViewHarness[],
  fallbackFirst: boolean,
): { harness: ViewHarness; bundleId: string } | null {
  if (selected) {
    const slash = selected.indexOf("/");
    const hid = slash >= 0 ? selected.slice(0, slash) : selected;
    const rest = slash >= 0 ? selected.slice(slash + 1) : null;
    const h = harnesses.find((x) => x.id === hid);
    if (h) {
      const wp = rest ? parseWaypoint(rest) : null;
      const bid = wp ? wp.bundle : rest;
      if (bid && h.bundles.some((b) => b.id === bid)) return { harness: h, bundleId: bid };
      if (h.bundles[0]) return { harness: h, bundleId: h.bundles[0].id };
    }
  }
  if (fallbackFirst) {
    const first = harnesses.find((h) => h.bundles.length > 0);
    if (first) return { harness: first, bundleId: first.bundles[0].id };
  }
  return null;
}
