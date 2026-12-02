import { useEffect, useRef, useState } from "react";
import { AlertTriangle, Loader2, Ruler, X } from "lucide-react";

import { PcbLayerList } from "@/components/ecad-viewer-controls";
import { MEASURE_SHORTCUT, formatLength } from "@/components/pcb-measure";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  assetContentUrl,
  loadAssetText,
  loadEcadRenderer,
  type AssetSource,
  type FootprintLayerPreset,
  type FootprintLayerState,
  type FootprintMeasureSnap,
  type FootprintMeasureState,
  type FootprintRenderController,
} from "@/lib/ecad-renderer";
import { isTypingTarget, matchesShortcut, parseShortcut, shortcutKeys } from "@/lib/shortcuts";
import { cn } from "@/lib/utils";
import type { CatalogValidationRun } from "@/types/catalog";

import { getComponentValidation } from "./catalog-client";
import { useLibraryCrossProbe } from "./library-cross-probe";
import {
  courtyardCheck,
  footprintGeometry,
  formatMm,
  padTableRows,
  pitchCheck,
  type FootprintGeometryResult,
  type GeometryCheck,
  type ParsedPad,
} from "./library-footprint-geometry";

/** The pads of a footprint asset, parsed by the same parser as the preview. */
export function useFootprintPads(
  assetId: string | undefined,
  source: AssetSource,
  loadAsset: (url: string) => Promise<string> = loadAssetText,
) {
  const [state, setState] = useState<{ assetId?: string; pads: ParsedPad[]; error: string }>({
    pads: [],
    error: "",
  });
  useEffect(() => {
    if (!assetId) return;
    let cancelled = false;
    void Promise.all([loadEcadRenderer(), loadAsset(assetContentUrl(source, assetId))])
      .then(([renderer, text]) => {
        const footprint = renderer.parseFootprint(text) as { pads?: ParsedPad[] } | null;
        if (!cancelled) setState({ assetId, pads: footprint?.pads ?? [], error: "" });
      })
      .catch((reason: unknown) => {
        if (!cancelled) {
          setState({ assetId, pads: [], error: reason instanceof Error ? reason.message : String(reason) });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [assetId, source, loadAsset]);
  const current = state.assetId === assetId;
  return {
    pads: current ? state.pads : [],
    error: current ? state.error : "",
    loading: Boolean(assetId) && !current,
  };
}

/**
 * The geometry evidence of a catalog component, read when `enabled`. Only the
 * catalog source has validation runs; the KiCad panel does not.
 */
export function useComponentFootprintGeometry(
  componentId: string | undefined,
  revisionId: string | undefined,
  footprintAssetId: string | undefined,
  enabled: boolean,
  evidenceKey = "",
): { result: FootprintGeometryResult | null; error: string } {
  const [state, setState] = useState<{ key: string; runs: CatalogValidationRun[] | null; error: string }>({
    key: "",
    runs: null,
    error: "",
  });
  // A new revision or a new run changes the key. The result of an older key,
  // or of a read that failed, is never shown.
  const key = enabled && componentId ? `${componentId}:${revisionId ?? ""}:${evidenceKey}` : "";
  useEffect(() => {
    if (!key || !componentId) return;
    const controller = new AbortController();
    void getComponentValidation(componentId, controller.signal)
      .then((evidence) => {
        if (controller.signal.aborted) return;
        // The endpoint answers for the current revision. A preview of another
        // revision gets no evidence, even when the asset is the same.
        const current = !revisionId || evidence.summary?.revision_id === revisionId;
        setState({ key, runs: current ? evidence.runs : [], error: "" });
      })
      .catch((reason: unknown) => {
        if (controller.signal.aborted) return;
        setState({ key, runs: null, error: reason instanceof Error ? reason.message : String(reason) });
      });
    return () => controller.abort();
  }, [key, componentId, revisionId]);
  if (!key || state.key !== key) return { result: null, error: "" };
  return {
    result: state.runs ? footprintGeometry(state.runs, footprintAssetId) : null,
    error: state.error,
  };
}

function SummaryLine({ label, check }: { label: string; check: GeometryCheck }) {
  const tone = !check.passed ? "text-destructive" : check.warning ? "text-amber-600 dark:text-amber-400" : "text-muted-foreground";
  return (
    <p className="flex items-start gap-2 text-xs">
      {!check.passed || check.warning ? (
        <AlertTriangle className={cn("mt-0.5 h-3.5 w-3.5 shrink-0", tone)} aria-label={check.passed ? "Warning" : "Error"} />
      ) : null}
      <span className="shrink-0 font-medium">{label}</span>
      <span className={cn("min-w-0 break-words", tone)}>{check.detail}</span>
    </p>
  );
}

function FootprintGeometrySummary({ result }: { result: FootprintGeometryResult }) {
  return (
    <div className="space-y-1" aria-label="Footprint checks">
      <SummaryLine label="Courtyard clearance" check={courtyardCheck(result)} />
      <SummaryLine label="Pad pitch" check={pitchCheck(result)} />
      {result.state === "measured" ? (
        <p className="text-[11px] text-muted-foreground">
          Measured by KiCad {result.evidence.kicad_version} during validation
        </p>
      ) : null}
    </div>
  );
}

const number = (value: number | null, digits = 3) => (value === null ? "" : value.toFixed(digits));

export function FootprintPadTable({
  pads,
  result,
  className,
}: {
  pads: readonly ParsedPad[];
  result: FootprintGeometryResult | null;
  className?: string;
}) {
  const crossProbe = useLibraryCrossProbe();
  const active = crossProbe?.active;
  const evidence = result?.state === "measured" ? result.evidence : undefined;
  const rows = padTableRows(pads, evidence);
  if (!rows.length) return <p className="text-xs text-muted-foreground">No pads</p>;
  return (
    <div className={cn("min-h-0 overflow-auto border", className)}>
      <table className="w-full text-xs tabular-nums">
        <thead className="sticky top-0 bg-muted text-left text-muted-foreground">
          <tr>
            {["Pad", "Type", "Shape", "X", "Y", "Size (mm)", "Drill (mm)", "Layers", "R ratio", "Mask (mm)", "Paste", "Courtyard"].map((head) => (
              <th key={head} scope="col" className="whitespace-nowrap px-2 py-1 font-medium">{head}</th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {rows.map((row) => {
            const selected = Boolean(active && row.number && active.number === row.number);
            return (
              <tr
                key={row.key}
                aria-selected={selected}
                className={cn(
                  "hover:bg-muted/50",
                  selected && "bg-primary/10",
                  row.inside === false && "text-destructive",
                )}
              >
                <td className="whitespace-nowrap px-2 py-1 font-mono">
                  {row.number && crossProbe ? (
                    <button
                      type="button"
                      className="underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      aria-label={`Show pad ${row.number}`}
                      onClick={() =>
                        crossProbe.handleProbe({
                          phase: "activate",
                          source: "pad",
                          number: row.number,
                          index: `pad_${row.number}`,
                          crossIndex: `symbol_pin_${row.number}`,
                        })
                      }
                    >
                      {row.number}
                    </button>
                  ) : (
                    row.number || "—"
                  )}
                </td>
                <td className="whitespace-nowrap px-2 py-1">{row.type}</td>
                <td className="whitespace-nowrap px-2 py-1">{row.shape}</td>
                <td className="px-2 py-1">{row.x.toFixed(3)}</td>
                <td className="px-2 py-1">{row.y.toFixed(3)}</td>
                <td className="whitespace-nowrap px-2 py-1">{row.size}</td>
                <td className="whitespace-nowrap px-2 py-1">{row.drill}</td>
                <td className="px-2 py-1">{row.layers}</td>
                <td className="px-2 py-1">{number(row.roundrectRatio, 2)}</td>
                <td className="px-2 py-1">{number(row.maskMargin)}</td>
                <td className="whitespace-nowrap px-2 py-1">{row.pasteMargin}</td>
                <td className="whitespace-nowrap px-2 py-1">
                  {row.inside === false ? "outside" : row.courtyardDistance === null ? "—" : formatMm(row.courtyardDistance)}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

/** The pad data and the checks of one footprint, read-only. */
export function FootprintDataPanel({
  footprintAssetId,
  source = "catalog",
  loadAsset,
  result,
  resultError = "",
  tableClassName,
}: {
  footprintAssetId?: string;
  source?: AssetSource;
  loadAsset?: (url: string) => Promise<string>;
  result: FootprintGeometryResult | null;
  resultError?: string;
  tableClassName?: string;
}) {
  const { pads, error, loading } = useFootprintPads(footprintAssetId, source, loadAsset);
  if (!footprintAssetId) return <p className="text-xs text-muted-foreground">No footprint</p>;
  return (
    <div className="flex min-h-0 flex-col gap-2">
      {resultError ? (
        <p className="text-xs text-destructive">Could not load the validation evidence: {resultError}</p>
      ) : result ? (
        <FootprintGeometrySummary result={result} />
      ) : null}
      {loading ? (
        <p className="inline-flex items-center gap-2 text-xs text-muted-foreground">
          <Loader2 className="h-3.5 w-3.5 animate-spin" /> Reading pads…
        </p>
      ) : error ? (
        <p className="text-xs text-destructive">Could not read the footprint: {error}</p>
      ) : (
        <FootprintPadTable pads={pads} result={result} className={tableClassName} />
      )}
    </div>
  );
}

const MEASURE_KEYS = parseShortcut(MEASURE_SHORTCUT);

/**
 * A library footprint has no reference designator: the viewer labels a pad
 * "REF** · 1". The rail shows "Pad 1".
 */
function snapLabel(snap: FootprintMeasureSnap): string {
  if (snap.kind === "pad") return `Pad ${snap.label.split(" · ").pop() ?? ""}`.trim();
  return snap.label || "point";
}

const PRESETS: Array<[FootprintLayerPreset, string]> = [
  ["front", "Front"],
  ["back", "Back"],
  ["copper", "Copper"],
  ["all", "All"],
];

/**
 * Layers and measure for the expanded footprint preview. Measure is in
 * millimetres only. While it is on, Escape belongs to it: the first press
 * clears the points, the second leaves the mode, and only then does Escape
 * reach the probe and the dialog.
 */
export function FootprintInspectionRail({
  controller,
  layers,
  measure,
}: {
  controller: FootprintRenderController;
  layers: FootprintLayerState[];
  measure: FootprintMeasureState | null;
}) {
  const [measuring, setMeasuring] = useState(controller.measureMode);
  const railRef = useRef<HTMLDivElement | null>(null);
  const setMeasure = (on: boolean) => {
    controller.setMeasureMode(on);
    setMeasuring(controller.measureMode);
  };

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      // Only the keys meant for this dialog: not those of an overlay above it.
      const dialog = railRef.current?.closest('[role="dialog"]');
      if (dialog && !dialog.contains(document.activeElement)) return;
      if (matchesShortcut(event, MEASURE_KEYS) && !isTypingTarget(event.target)) {
        if (event.repeat) return;
        event.preventDefault();
        controller.setMeasureMode(!controller.measureMode);
        setMeasuring(controller.measureMode);
        return;
      }
      if (event.key === "Escape" && controller.measureMode) {
        // Capture on the window runs before the dialog's own Escape handler.
        event.preventDefault();
        event.stopPropagation();
        controller.escapeMeasure();
        setMeasuring(controller.measureMode);
      }
    };
    window.addEventListener("keydown", onKeyDown, { capture: true });
    return () => window.removeEventListener("keydown", onKeyDown, { capture: true });
  }, [controller]);

  const measurement = measuring ? measure?.measurement ?? null : null;
  return (
    <div ref={railRef} className="flex w-48 shrink-0 flex-col gap-2 border-l pl-3" aria-label="Footprint layers and measure">
      <div className="flex items-center gap-1">
        <Button
          variant={measuring ? "secondary" : "outline"}
          size="sm"
          className={cn("h-7 flex-1 gap-1.5 text-xs", measuring && "text-primary")}
          aria-pressed={measuring}
          title={`Measure · ${shortcutKeys(MEASURE_SHORTCUT).join("")}`}
          onClick={() => setMeasure(!measuring)}
        >
          <Ruler className="h-3.5 w-3.5" /> Measure
        </Button>
        {measuring ? (
          <Button variant="ghost" size="icon-sm" aria-label="Leave measure" onClick={() => setMeasure(false)}>
            <X className="h-3.5 w-3.5" />
          </Button>
        ) : null}
      </div>
      {measuring ? (
        <div className="border bg-muted/30 p-2 font-mono text-xs tabular-nums" aria-label="Measurement" aria-live="polite">
          {measurement ? (
            <>
              <p className="text-sm font-semibold text-primary">{formatLength(measurement.distance, "mm")} mm</p>
              <p className="text-muted-foreground">ΔX {formatLength(measurement.dx, "mm")} · ΔY {formatLength(measurement.dy, "mm")}</p>
              <p className="truncate text-muted-foreground" title={`${snapLabel(measurement.a)} → ${snapLabel(measurement.b)}`}>
                {snapLabel(measurement.a)} → {snapLabel(measurement.b)}
              </p>
            </>
          ) : (
            <p className="text-muted-foreground">Click two points</p>
          )}
        </div>
      ) : null}
      <div className="flex flex-wrap gap-1" role="group" aria-label="Layer presets">
        {PRESETS.map(([preset, label]) => (
          <Button
            key={preset}
            variant="ghost"
            size="sm"
            className="h-6 px-2 text-xs"
            onClick={() => controller.applyLayerPreset(preset)}
          >
            {label}
          </Button>
        ))}
      </div>
      <ScrollArea className="min-h-0 flex-1">
        <PcbLayerList
          layers={layers}
          onToggleVisibility={(names, visible) => {
            for (const name of names) controller.setLayerVisible(name, visible);
          }}
          onHighlight={(name) => {
            const isolated = layers.find((layer) => layer.name === name)?.highlighted;
            controller.isolateLayer(isolated ? null : name);
          }}
        />
      </ScrollArea>
    </div>
  );
}
