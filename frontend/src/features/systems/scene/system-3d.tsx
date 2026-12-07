import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";

import { DesignSearchField } from "@/components/design-search-field";
import { Semantic3dControls, prismViewerThemeStyle } from "@/components/semantic-3d-controls";
import { useCommittedRef } from "@/hooks/use-committed-ref";
import { useHotkeys } from "@/hooks/use-hotkeys";
import type { DesignSearchHit } from "@/lib/design-search";
import { useServerState } from "@/lib/server-state";
import type {
  PrismSemanticViewerElement, PrismSystemHarnessInjectPointDetail, PrismSystemHarnessLiveMetrics,
  PrismSystemSceneMoveState, PrismSystemViewerSelection,
} from "@/types/prism-semantic-viewer";

import { nextId, readScene, realizeLogicalOps, usedIds, type Point3, type SystemRecord, type SystemView, type ViewConnection } from "../api";
import { InjectPopover, type InjectCommitPayload } from "./inject-popover";
import { searchSystemNets } from "./net-tracking";
import { splitBundle3dOp } from "./route-edit";
import { resolveActiveBundle, RouteHud } from "./route-hud";
import { RoutingQueue } from "./routing-queue";
import { Scene3dStatusOverlays, Scene3dToolbar, type Mode3d } from "./scene-3d-toolbar";
import {
  airwireDescriptors, bodyForSelection, buildSceneDescriptor, harnessDescriptors, mateAnchors, pathwayDescriptor,
  PATHWAYS, sheetOccurrence, TUBE_RADIUS_MM,
} from "./scene-descriptor";
import { useSceneHistory } from "./scene-history";
import { useNetTracking } from "./use-net-tracking";
import { useSceneEdits } from "./use-scene-edits";

const PENDING_RETRY_MS = 3000;

const noApply = async () => false;

/** Run `command` once the element's script has defined it. */
function whenReady(element: PrismSemanticViewerElement | null, command: (element: PrismSemanticViewerElement) => void) {
  if (!element) return;
  void customElements.whenDefined("prism-semantic-viewer").then(() => command(element));
}

function modeBannerText(mode: Mode3d, activeBundle: ReturnType<typeof resolveActiveBundle>, surfaceOffsetMm: number, snapToTrunk: boolean): string {
  if (mode === "move") return "Move mode — drag gizmo handles to position boards · M or Esc to exit";
  if (mode === "pathway") return "Pathway mode — click board/wall surfaces to sketch a shared corridor · Enter to save · drag vertices · Esc";
  if (mode === "inject") return "Inject mode — hover any harness trunk and click to insert a mated Patch Connector, Breakout, or Splice · Esc";
  if (activeBundle) {
    return `Route (${activeBundle.harness.name}/${activeBundle.bundleId}) — click surfaces (+${surfaceOffsetMm}mm${snapToTrunk ? ", snap 8mm" : ""}) · drag X/Y/Z arrows · Alt-slide`;
  }
  return "Route mode — pick a link from the Routing Queue or click a bundle to route · Esc";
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
  const [mode, setMode] = useState<Mode3d>(null);
  const [surfaceOffsetMm, setSurfaceOffsetMm] = useState(2.5);
  const [exitMm, setExitMm] = useState(10);
  const [snapToTrunk, setSnapToTrunk] = useState(true);
  const [pathwaySketch, setPathwaySketch] = useState<Point3[]>([]);
  const [injectTarget, setInjectTarget] = useState<PrismSystemHarnessInjectPointDetail | null>(null);
  const [liveMetrics, setLiveMetrics] = useState<PrismSystemHarnessLiveMetrics | null>(null);
  // Only pass harness/pathway-scoped selections into harnessDescriptors so clicking a board does not rebuild the 3D scene.
  const harnessSelected = useMemo(() => {
    if (!selected) return null;
    if (selected.startsWith(`${PATHWAYS}/`)) return selected;
    const isHarness = (record.document.harnesses ?? []).some((h) => selected === h.id || selected.startsWith(`${h.id}/`));
    const isLogical = (view?.connections ?? []).some((c) => c.kind === "logical" && c.id === selected);
    return isHarness || isLogical ? selected : null;
  }, [record.document.harnesses, view?.connections, selected]);
  const activeBundle = useMemo(
    () => resolveActiveBundle(harnessSelected, view?.harnesses ?? [], mode === "route"),
    [harnessSelected, view?.harnesses, mode],
  );
  const harnesses = useMemo(
    () => [
      ...harnessDescriptors(view?.harnesses ?? [], record.document.harnesses ?? [], harnessSelected,
        (occurrence) => (scene.data ? bodyForSelection(scene.data, occurrence) : null), lit,
        { exitMm, findings: view?.findings }),
      ...pathwayDescriptor(record.document.pathways ?? [], {
        selected: harnessSelected,
        editableHandles: mode === "pathway",
        sketchPoints: mode === "pathway" ? pathwaySketch : [],
      }),
      ...airwireDescriptors(view?.connections ?? [], harnessSelected),
    ],
    [view?.harnesses, view?.findings, view?.connections, record.document.harnesses, record.document.pathways, harnessSelected, scene.data, lit, exitMm, mode, pathwaySketch],
  );
  const anchors = useMemo(() => mateAnchors(view, record.document.connections), [view, record.document.connections]);
  const descriptor = useMemo(() => (scene.data ? buildSceneDescriptor(scene.data, harnesses, anchors) : null),
    [scene.data, harnesses, anchors]);
  const history = useSceneHistory(record, onApply ?? noApply);
  const addSketchPoint = useCallback((pt: Point3) => setPathwaySketch((prev) => [...prev, pt]), []);
  const finishPathway = useCallback(async () => {
    if (pathwaySketch.length < 2) return;
    const id = nextId("path", usedIds(record.document));
    const n = (record.document.pathways?.length ?? 0) + 1;
    const ok = await history.apply([{ op: "add-pathway", id, name: `Pathway ${n}`, points: pathwaySketch }]);
    if (ok) {
      setPathwaySketch([]);
      toast.success(`Saved Pathway ${n}`);
    }
  }, [pathwaySketch, record.document, history]);
  const routeFromQueue = useCallback(async (connection: ViewConnection) => {
    if (!canEdit || !onApply) return;
    const realized = realizeLogicalOps(record.document, connection);
    if (realized.ops.length > 0) {
      const ok = await history.apply(realized.ops);
      if (!ok) return;
      toast.success(`Created ${realized.harnessId} — click surfaces to route in 3D`);
    }
    setMode("route");
    onSelect(realized.bundleId ? `${realized.harnessId}/${realized.bundleId}` : realized.harnessId);
  }, [canEdit, onApply, record.document, history, onSelect]);

  const commitInject = useCallback(async (payload: InjectCommitPayload) => {
    if (!injectTarget) return;
    const docHarness = (record.document.harnesses ?? []).find((h) => h.id === injectTarget.harness);
    const viewBundle = view?.harnesses?.find((h) => h.id === injectTarget.harness)?.bundles.find((b) => b.id === injectTarget.bundle);
    if (!docHarness) return;
    const built = splitBundle3dOp({
      harness: docHarness,
      bundleId: injectTarget.bundle,
      polyline: viewBundle?.pointsMm ?? [],
      pointMm: injectTarget.pointMm,
      tangent: injectTarget.tangent,
      stationT: injectTarget.stationT,
      ...payload,
    });
    const ok = await history.apply(built.ops);
    if (ok) {
      setInjectTarget(null);
      setMode("route");
      onSelect(`${docHarness.id}/${built.nodeId}`);
      toast.success(`Inserted ${payload.name || built.nodeId} on ${docHarness.name}`);
    }
  }, [injectTarget, record.document.harnesses, view?.harnesses, history, onSelect]);

  useSceneEdits({
    element, record, view, scene: scene.data, onApply: history.apply, onSelect,
    onLiveMetrics: setLiveMetrics, onPathwaySketchPoint: addSketchPoint, onInjectPoint: setInjectTarget,
  });
  const editing = canEdit && Boolean(onApply) && !hidden;
  useHotkeys([
    { combo: "mod+z", handler: history.undo },
    { combo: "mod+shift+z", handler: history.redo },
    { combo: "mod+y", handler: history.redo },
    { combo: "p", handler: () => { setInjectTarget(null); setMode((m) => (m === "pathway" ? null : "pathway")); } },
    { combo: "i", handler: () => { setPathwaySketch([]); setMode((m) => (m === "inject" ? null : "inject")); } },
    { combo: "enter", handler: () => { if (mode === "pathway" && pathwaySketch.length >= 2) void finishPathway(); } },
    { combo: "escape", handler: () => { if (injectTarget) setInjectTarget(null); else if (pathwaySketch.length > 0) setPathwaySketch([]); else if (mode === "pathway" || mode === "route" || mode === "inject") setMode(null); } },
  ], { enabled: editing });
  useEffect(() => whenReady(element, (viewer) => {
    viewer.setMoveMode(mode === "move");
    viewer.setRouteMode(mode === "route" || mode === "pathway" || mode === "inject");
  }), [element, mode]);
  useEffect(() => {
    const bundleRef = mode === "route" && activeBundle
      ? {
        harness: activeBundle.harness.id,
        bundle: activeBundle.bundleId,
        radiusMm: (activeBundle.harness.bundles.find((b) => b.id === activeBundle.bundleId)?.section?.packedMm ?? TUBE_RADIUS_MM * 2) / 2,
      }
      : null;
    whenReady(element, (viewer) => viewer.setRouteOptions?.({
      surfaceOffsetMm,
      snapToTrunk,
      snapThresholdMm: 8,
      pathwaySketch: mode === "pathway",
      injectMode: mode === "inject",
      activeBundle: bundleRef,
    }));
  }, [element, mode, surfaceOffsetMm, snapToTrunk, activeBundle]);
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
          snapToTrunk={snapToTrunk}
          sketchCount={pathwaySketch.length}
          onModeChange={(next) => { setMode(next); if (next !== "pathway") setPathwaySketch([]); if (next !== "inject") setInjectTarget(null); }}
          onUndo={history.undo}
          onRedo={history.redo}
          onOffsetChange={setSurfaceOffsetMm}
          onExitChange={setExitMm}
          onSnapToggle={() => setSnapToTrunk((v) => !v)}
          onFinishPathway={() => void finishPathway()}
          onCancelPathway={() => setPathwaySketch([])}
        />
      ) : null}
      {mode ? (
        <div className="pointer-events-none absolute left-1/2 top-2 z-20 -translate-x-1/2 rounded-full border bg-card/95 px-3 py-1 text-xs text-foreground shadow-sm backdrop-blur-sm">
          {modeBannerText(mode, activeBundle, surfaceOffsetMm, snapToTrunk)}
        </div>
      ) : null}
      {injectTarget ? (
        <InjectPopover
          target={injectTarget}
          wireCount={
            view?.harnesses?.find((h) => h.id === injectTarget.harness)?.bundles
              .find((b) => b.id === injectTarget.bundle)?.wires.length
            ?? (record.document.harnesses ?? []).find((h) => h.id === injectTarget.harness)?.wires.length
            ?? 0
          }
          defaultIndex={((record.document.harnesses ?? []).find((h) => h.id === injectTarget.harness)?.nodes.length ?? 0) + 1}
          onCommit={(payload) => void commitInject(payload)}
          onClose={() => setInjectTarget(null)}
        />
      ) : null}
      <RoutingQueue
        connections={view?.connections ?? []}
        corridors={view?.corridors ?? []}
        occurrences={view?.occurrences ?? []}
        selected={selected}
        canEdit={Boolean(canEdit && onApply)}
        onSelect={onSelect}
        onRouteLink={(c) => void routeFromQueue(c)}
      />
      <Scene3dStatusOverlays
        leftInset={leftInset}
        loading={Boolean(scene.loading && !scene.data)}
        pending={pending}
        emptyScene={emptyScene}
        trackedNets={trackedNets}
        onRemoveNet={remove}
        onClearNets={clear}
      />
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
