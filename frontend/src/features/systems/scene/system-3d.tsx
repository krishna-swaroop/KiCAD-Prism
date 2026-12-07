import { Loader2, Move3d, Redo2, Spline, Undo2, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";

import { DesignSearchField } from "@/components/design-search-field";
import { Semantic3dControls, prismViewerThemeStyle } from "@/components/semantic-3d-controls";
import { Button } from "@/components/ui/button";
import { useCommittedRef } from "@/hooks/use-committed-ref";
import { useHotkeys } from "@/hooks/use-hotkeys";
import type { DesignSearchHit } from "@/lib/design-search";
import { useServerState } from "@/lib/server-state";
import { shortcutLabel } from "@/lib/shortcuts";
import type { PrismSemanticViewerElement, PrismSystemHarnessLiveMetrics, PrismSystemSceneMoveState, PrismSystemViewerSelection } from "@/types/prism-semantic-viewer";

import { readScene, type SystemRecord, type SystemView } from "../api";
import { bodyForSelection, buildSceneDescriptor, harnessDescriptors, mateAnchors, pathwayDescriptor, sheetOccurrence, TUBE_RADIUS_MM } from "./scene-descriptor";
import { searchSystemNets } from "./net-tracking";
import { resolveActiveBundle, RouteHud } from "./route-hud";
import { useSceneHistory } from "./scene-history";
import { useNetTracking } from "./use-net-tracking";
import { useSceneEdits } from "./use-scene-edits";

const PENDING_RETRY_MS = 3000;
const OFFSET_PRESETS_MM = [0, 2.5, 5, 10] as const;
const EXIT_PRESETS_MM = [0, 5, 10, 15] as const;

const noApply = async () => false;

/** Run `command` once the element's script has defined it. */
function whenReady(element: PrismSemanticViewerElement | null, command: (element: PrismSemanticViewerElement) => void) {
  if (!element) return;
  void customElements.whenDefined("prism-semantic-viewer").then(() => command(element));
}

function Scene3dToolbar({ leftInset, mode, canUndo, canRedo, surfaceOffsetMm, exitMm, onModeChange, onUndo, onRedo, onOffsetChange, onExitChange }: {
  leftInset: number;
  mode: "move" | "route" | null;
  canUndo: boolean;
  canRedo: boolean;
  surfaceOffsetMm: number;
  exitMm: number;
  onModeChange: (next: "move" | "route" | null) => void;
  onUndo: () => void;
  onRedo: () => void;
  onOffsetChange: (mm: number) => void;
  onExitChange: (mm: number) => void;
}) {
  return (
    <div
      className="absolute top-2 z-20 flex flex-wrap items-center gap-1 rounded-md border bg-card/95 p-1 shadow-sm backdrop-blur-sm"
      style={{ left: leftInset + 8 }}
      role="toolbar"
      aria-label="3D tools"
    >
      <Button variant={mode === "move" ? "secondary" : "ghost"} size="icon-sm" title="Move (M)" aria-label="Move"
        aria-pressed={mode === "move"} onClick={() => onModeChange(mode === "move" ? null : "move")}>
        <Move3d className="h-4 w-4" />
      </Button>
      <Button variant={mode === "route" ? "secondary" : "ghost"} size="icon-sm" title="Route harness in 3D" aria-label="Route"
        aria-pressed={mode === "route"} onClick={() => onModeChange(mode === "route" ? null : "route")}>
        <Spline className="h-4 w-4" />
      </Button>
      <div className="mx-0.5 h-4 w-px bg-border" />
      <Button variant="ghost" size="icon-sm" title={`Undo (${shortcutLabel("mod+z")})`} aria-label="Undo" disabled={!canUndo} onClick={onUndo}>
        <Undo2 className="h-4 w-4" />
      </Button>
      <Button variant="ghost" size="icon-sm" title={`Redo (${shortcutLabel("mod+shift+z")})`} aria-label="Redo" disabled={!canRedo} onClick={onRedo}>
        <Redo2 className="h-4 w-4" />
      </Button>
      {mode === "route" ? (
        <>
          <div className="mx-0.5 h-4 w-px bg-border" />
          <label className="flex items-center gap-1 px-1 text-[11px] text-muted-foreground" title="Standoff height above clicked board/chassis surfaces">
            <span>Offset</span>
            <select
              aria-label="Surface offset (mm)"
              value={String(surfaceOffsetMm)}
              onChange={(e) => onOffsetChange(Number(e.target.value))}
              className="h-6 rounded border bg-background px-1 font-mono text-[11px] text-foreground"
            >
              {OFFSET_PRESETS_MM.map((v) => <option key={v} value={String(v)}>{`+${v}mm`}</option>)}
            </select>
          </label>
          <label className="flex items-center gap-1 px-1 text-[11px] text-muted-foreground" title="Straight connector exit stub length">
            <span>Exit</span>
            <select
              aria-label="Connector exit stub (mm)"
              value={String(exitMm)}
              onChange={(e) => onExitChange(Number(e.target.value))}
              className="h-6 rounded border bg-background px-1 font-mono text-[11px] text-foreground"
            >
              {EXIT_PRESETS_MM.map((v) => <option key={v} value={String(v)}>{`${v}mm`}</option>)}
            </select>
          </label>
        </>
      ) : null}
    </div>
  );
}

/**
 * The system page's 3D tab (D58): the scene's bodies on the board 3D tab's
 * WebGPU viewer, sharing its display controls rail, X-ray net tracking, and
 * camera navigation. A click selects the body's occurrence on the page; the
 * page's selection lights its body.
 */
export function System3d({ record, view, selected, onSelect, canEdit = false, onApply, hidden = false }: {
  record: SystemRecord; view?: SystemView; selected: string | null; onSelect: (id: string | null) => void;
  canEdit?: boolean; onApply?: (ops: Record<string, unknown>[]) => Promise<boolean>;
  /** Kept mounted behind another tab: paused when hidden, loaded boards kept. */
  hidden?: boolean;
}) {
  const [pending, setPending] = useState(false);
  const [leftInset, setLeftInset] = useState(0);
  const scene = useServerState(
    ["systems", "scene", record.id, record.revision],
    (signal) => readScene(record.id, signal),
    {
      keepPrevious: true,
      pollMs: pending ? PENDING_RETRY_MS : undefined,
      onData: (data) => setPending(data.status === "pending"),
    },
  );
  const [element, setElement] = useState<PrismSemanticViewerElement | null>(null);
  const { lit, trackedNets, track, remove, clear } = useNetTracking(element, view, scene.data, selected);
  // A net picked in the search lights everywhere it runs, and the view frames it; Shift adds another net.
  const pickNet = (hit: DesignSearchHit, options?: { additive?: boolean }) => {
    const net = view?.nets?.find((n) => n.id === hit.id) ?? null;
    track(net, options);
    if (net) requestAnimationFrame(() => element?.frameNetEmphasis?.(net.id));
  };
  const [mode, setMode] = useState<"move" | "route" | null>(null);
  const [surfaceOffsetMm, setSurfaceOffsetMm] = useState(2.5);
  const [exitMm, setExitMm] = useState(10);
  const [liveMetrics, setLiveMetrics] = useState<PrismSystemHarnessLiveMetrics | null>(null);
  // Only pass harness-scoped selections into harnessDescriptors so clicking a board does not rebuild the 3D scene.
  const harnessSelected = useMemo(() => {
    if (!selected) return null;
    const isHarness = (record.document.harnesses ?? []).some((h) => selected === h.id || selected.startsWith(`${h.id}/`));
    return isHarness ? selected : null;
  }, [record.document.harnesses, selected]);
  const activeBundle = useMemo(
    () => resolveActiveBundle(harnessSelected, view?.harnesses ?? [], mode === "route"),
    [harnessSelected, view?.harnesses, mode],
  );
  const harnesses = useMemo(
    () => [...harnessDescriptors(view?.harnesses ?? [], record.document.harnesses ?? [], harnessSelected,
      (occurrence) => (scene.data ? bodyForSelection(scene.data, occurrence) : null), lit,
      { exitMm, findings: view?.findings }),
    ...pathwayDescriptor(record.document.pathways ?? [])],
    [view?.harnesses, view?.findings, record.document.harnesses, record.document.pathways, harnessSelected, scene.data, lit, exitMm],
  );
  const anchors = useMemo(() => mateAnchors(view, record.document.connections), [view, record.document.connections]);
  const descriptor = useMemo(() => (scene.data ? buildSceneDescriptor(scene.data, harnesses, anchors) : null),
    [scene.data, harnesses, anchors]);
  const history = useSceneHistory(record, onApply ?? noApply);
  useSceneEdits({ element, record, view, scene: scene.data, onApply: history.apply, onSelect, onLiveMetrics: setLiveMetrics });
  const editing = canEdit && Boolean(onApply) && !hidden;
  useHotkeys([
    { combo: "mod+z", handler: history.undo },
    { combo: "mod+shift+z", handler: history.redo },
    { combo: "mod+y", handler: history.redo },
  ], { enabled: editing });
  useEffect(() => whenReady(element, (viewer) => {
    viewer.setMoveMode(mode === "move");
    viewer.setRouteMode(mode === "route");
  }), [element, mode]);
  useEffect(() => {
    const bundleRef = mode === "route" && activeBundle
      ? {
        harness: activeBundle.harness.id,
        bundle: activeBundle.bundleId,
        radiusMm: (activeBundle.harness.bundles.find((b) => b.id === activeBundle.bundleId)?.section?.packedMm ?? TUBE_RADIUS_MM * 2) / 2,
      }
      : null;
    whenReady(element, (viewer) => viewer.setRouteOptions?.({ surfaceOffsetMm, activeBundle: bundleRef }));
  }, [element, mode, surfaceOffsetMm, activeBundle]);
  // The viewer leaves (or enters) move mode itself on Esc and M: the buttons follow.
  useEffect(() => {
    if (!element) return undefined;
    const onMove = (event: CustomEvent<PrismSystemSceneMoveState>) => {
      if (event.detail.phase !== "mode") return;
      const on = event.detail.enabled;
      setMode((now) => (on ? "move" : now === "move" ? null : now));
    };
    element.addEventListener("prism-semantic-viewer:move", onMove as EventListener);
    return () => element.removeEventListener("prism-semantic-viewer:move", onMove as EventListener);
  }, [element]);
  const body = scene.data ? bodyForSelection(scene.data, selected) : null;
  // The page's selection a click in the view made: the viewer already shows it (a net, a feature), so it is not sent back.
  const fromView = useRef<string | null | undefined>(undefined);
  const latest = useCommittedRef({ scene: scene.data, onSelect, clear });

  useEffect(() => whenReady(element, (viewer) => viewer.setLabelsVisible(false)), [element]);
  useEffect(() => {
    if (descriptor) whenReady(element, (viewer) => viewer.setSystemScene(descriptor));
  }, [element, descriptor]);
  useEffect(() => {
    if (fromView.current !== undefined && fromView.current === selected) return;
    fromView.current = undefined;
    // External selection change: clear tracked net state and viewer emphasis in lockstep.
    latest.current.clear();
    whenReady(element, (viewer) => {
      viewer.setNetEmphasis([]);
      viewer.setSelection(body ? { occurrence: body } : null);
    });
  }, [element, body, selected, latest]);

  useEffect(() => {
    if (!element) return undefined;
    const onSelection = (event: CustomEvent<{ selection: unknown }>) => {
      const selection = event.detail.selection as PrismSystemViewerSelection | null;
      const key = selection && "occurrence" in selection ? selection.occurrence : undefined;
      const hit = key ? latest.current.scene?.bodies.find((b) => b.id === key) : undefined;
      const occurrence = hit ? sheetOccurrence(hit) : null;
      fromView.current = occurrence;
      latest.current.onSelect(occurrence);
    };
    element.addEventListener("prism-semantic-viewer:selectionchange", onSelection as EventListener);
    return () => element.removeEventListener("prism-semantic-viewer:selectionchange", onSelection as EventListener);
  }, [element, latest]);

  if (scene.error && !scene.data) return <p className="p-6 text-sm text-destructive">{scene.error.message}</p>;
  const emptyScene = Boolean(scene.data && !pending && scene.data.bodies.length === 0 && harnesses.length === 0);
  return (
    <div
      className={hidden ? "hidden" : "relative min-h-0 min-w-0 flex-1 overflow-hidden bg-muted/20"}
      style={prismViewerThemeStyle(leftInset)}
    >
      <prism-semantic-viewer
        ref={setElement}
        mode="system"
        hide-panel="true"
        active={!hidden ? "true" : undefined}
        move-allowed={canEdit && onApply ? "true" : "false"}
        className="block h-full min-h-0 w-full"
      />
      <Semantic3dControls viewer={element} mode="system" defaultOpen={false} onVisibleWidthChange={setLeftInset} />
      {/* Portals into the page header's search slot while this tab shows. */}
      <DesignSearchField semanticIndex={null} active={!hidden} onPick={pickNet} search={(query) => searchSystemNets(view, query)} />
      {canEdit && onApply ? (
        <Scene3dToolbar
          leftInset={leftInset}
          mode={mode}
          canUndo={history.canUndo}
          canRedo={history.canRedo}
          surfaceOffsetMm={surfaceOffsetMm}
          exitMm={exitMm}
          onModeChange={setMode}
          onUndo={history.undo}
          onRedo={history.redo}
          onOffsetChange={setSurfaceOffsetMm}
          onExitChange={setExitMm}
        />
      ) : null}
      {mode ? (
        <div className="pointer-events-none absolute left-1/2 top-2 z-20 -translate-x-1/2 rounded-full border bg-card/95 px-3 py-1 text-xs text-foreground shadow-sm backdrop-blur-sm">
          {mode === "move"
            ? "Move mode — drag gizmo handles to position boards · M or Esc to exit"
            : activeBundle
              ? `Route (${activeBundle.harness.name}/${activeBundle.bundleId}) — click any board or wall to add +${surfaceOffsetMm}mm waypoint · drag X/Y/Z arrows · Alt-drag to slide · Shift-click to delete`
              : "Route mode — select a harness bundle to place surface-offset waypoints · Esc to exit"}
        </div>
      ) : null}
      {scene.loading && !scene.data ? (
        <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center">
          <div className="flex items-center gap-2 rounded-md border bg-card/95 px-3 py-2 text-xs text-muted-foreground shadow-sm">
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            Loading 3D assembly…
          </div>
        </div>
      ) : null}
      {pending ? (
        <div className="pointer-events-none absolute right-3 top-2 z-20 flex items-center gap-1.5 rounded-full border bg-card/95 px-2.5 py-1 text-xs text-muted-foreground shadow-sm">
          <Loader2 className="h-3 w-3 animate-spin" />
          Building 3D bodies…
        </div>
      ) : null}
      {emptyScene ? (
        <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center">
          <div className="rounded-md border bg-card/95 px-4 py-3 text-center text-xs text-muted-foreground shadow-sm">
            No 3D boards or routed harnesses in this system yet. Add boards on the Sheet tab to see them here.
          </div>
        </div>
      ) : null}
      {trackedNets.length > 0 ? (
        <div
          className="absolute bottom-3 z-20 flex flex-wrap items-center gap-1.5 rounded-md border bg-card/95 p-1.5 shadow-sm backdrop-blur-sm"
          style={{ left: leftInset + 12 }}
          aria-label="Tracked nets"
        >
          {trackedNets.map((net) => (
            <span key={net.id} className="inline-flex items-center gap-1.5 rounded bg-muted px-2 py-0.5 font-mono text-[11px] text-foreground">
              <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: net.color }} />
              <span className="max-w-44 truncate" title={net.label}>{net.label}</span>
              <button type="button" className="text-muted-foreground hover:text-foreground" aria-label={`Clear ${net.label}`}
                onClick={() => remove(net.id)}>
                <X className="h-3 w-3" />
              </button>
            </span>
          ))}
          {trackedNets.length > 1 ? (
            <Button variant="ghost" size="sm" className="h-5 px-1.5 text-[11px]" onClick={clear}>
              Clear all
            </Button>
          ) : null}
        </div>
      ) : null}
      {activeBundle ? (
        <RouteHud
          harness={activeBundle.harness}
          docHarness={(record.document.harnesses ?? []).find((h) => h.id === activeBundle.harness.id)}
          bundleId={activeBundle.bundleId}
          findings={view?.findings ?? []}
          connections={view?.connections ?? []}
          liveMetrics={liveMetrics}
        />
      ) : null}
    </div>
  );
}
