import { useCallback, useMemo, useState } from "react";
import { toast } from "sonner";

import { DesignSearchField } from "@/components/design-search-field";
import { Semantic3dControls, prismViewerThemeStyle } from "@/components/semantic-3d-controls";
import { useHotkeys } from "@/hooks/use-hotkeys";
import type { DesignSearchHit } from "@/lib/design-search";
import { useServerState } from "@/lib/server-state";
import type {
  PrismSemanticViewerElement, PrismSystemHarnessClash, PrismSystemHarnessInjectPointDetail,
  PrismSystemHarnessLiveMetrics,
} from "@/types/prism-semantic-viewer";

import { harnessNxUrl, nextId, readScene, realizeLogicalOps, usedIds, type Point3, type SystemRecord, type SystemView, type ViewConnection } from "../api";
import { InjectPopover, type InjectCommitPayload } from "./inject-popover";
import { searchSystemNets } from "./net-tracking";
import { splitBundle3dOp } from "./route-edit";
import { resolveActiveBundle, RouteHud } from "./route-hud";
import { RoutingQueue } from "./routing-queue";
import { Scene3dStatusOverlays, Scene3dToolbar, type Mode3d } from "./scene-3d-toolbar";
import {
  airwireDescriptors, bodyForSelection, buildSceneDescriptor, harnessDescriptors, mateAnchors, pathwayDescriptor,
  PATHWAYS,
} from "./scene-descriptor";
import { useSceneHistory } from "./scene-history";
import { StructurePanel } from "./structure-panel";
import { useNetTracking } from "./use-net-tracking";
import { useReferenceStructures } from "./use-reference-structures";
import { useSceneEdits } from "./use-scene-edits";
import { useSystemViewerSync } from "./use-viewer-sync";

const PENDING_RETRY_MS = 3000;

const noApply = async () => false;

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
  const [meshClashes, setMeshClashes] = useState<PrismSystemHarnessClash[]>([]);
  const refStruct = useReferenceStructures();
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
        { exitMm, findings: view?.findings, meshClashes }),
      ...pathwayDescriptor(record.document.pathways ?? [], {
        selected: harnessSelected,
        editableHandles: mode === "pathway",
        sketchPoints: mode === "pathway" ? pathwaySketch : [],
      }),
      ...airwireDescriptors(view?.connections ?? [], harnessSelected),
    ],
    [view?.harnesses, view?.findings, view?.connections, record.document.harnesses, record.document.pathways, harnessSelected, scene.data, lit, exitMm, mode, pathwaySketch, meshClashes],
  );
  const anchors = useMemo(() => mateAnchors(view, record.document.connections), [view, record.document.connections]);
  const descriptor = useMemo(
    () => (scene.data
      ? buildSceneDescriptor(scene.data, harnesses, anchors, {
        structures: refStruct.structures,
        mechanicalOpacity: refStruct.mechanicalOpacity,
      })
      : null),
    [scene.data, harnesses, anchors, refStruct.structures, refStruct.mechanicalOpacity],
  );
  const hasMechanicalBodies = useMemo(
    () => Boolean(scene.data?.bodies.some((b) => b.model != null && scene.data?.models[b.model] && !scene.data.models[b.model].bundleUrl)),
    [scene.data],
  );
  const exportNx3d = useCallback(() => {
    const targetHarness = activeBundle?.harness ?? view?.harnesses?.[0];
    if (!targetHarness) return;
    const link = document.createElement("a");
    link.href = harnessNxUrl(record.id, targetHarness.id, null);
    link.download = `${record.id}-${targetHarness.id}-nx-3d.zip`;
    link.click();
    toast.success(`Downloading NX 3D archive for ${targetHarness.name}`);
  }, [activeBundle?.harness, view?.harnesses, record.id]);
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
    onMeshClashes: setMeshClashes,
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
  useSystemViewerSync({
    element,
    scene: scene.data,
    descriptor,
    selected,
    mode,
    surfaceOffsetMm,
    snapToTrunk,
    activeBundle,
    setMode,
    onSelect,
    clearNets: clear,
  });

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
          structureOpen={refStruct.open}
          meshClashCount={meshClashes.length}
          canExportNx={Boolean(view?.harnesses?.length)}
          onModeChange={(next) => { setMode(next); if (next !== "pathway") setPathwaySketch([]); if (next !== "inject") setInjectTarget(null); }}
          onUndo={history.undo}
          onRedo={history.redo}
          onOffsetChange={setSurfaceOffsetMm}
          onExitChange={setExitMm}
          onSnapToggle={() => setSnapToTrunk((v) => !v)}
          onFinishPathway={() => void finishPathway()}
          onCancelPathway={() => setPathwaySketch([])}
          onToggleStructure={() => refStruct.setOpen((v) => !v)}
          onExportNx={exportNx3d}
        />
      ) : null}
      {refStruct.open ? (
        <StructurePanel
          structures={refStruct.structures}
          mechanicalOpacity={refStruct.mechanicalOpacity}
          hasMechanicalBodies={hasMechanicalBodies}
          clashes={meshClashes}
          onAttachFile={refStruct.attachFile}
          onUpdateStructure={refStruct.updateStructure}
          onRemoveStructure={refStruct.removeStructure}
          onMechanicalOpacityChange={refStruct.setMechanicalOpacity}
          onSelectClash={(hId, bId) => { setMode("route"); onSelect(`${hId}/${bId}`); }}
          onClose={() => refStruct.setOpen(false)}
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
          meshClashes={meshClashes}
        />
      ) : null}
    </div>
  );
}
