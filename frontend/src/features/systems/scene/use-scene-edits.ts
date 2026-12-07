import { useEffect } from "react";

import { useCommittedRef } from "@/hooks/use-committed-ref";

import type {
  PrismSemanticViewerElement, PrismSystemHarnessDragDetail, PrismSystemHarnessLiveMetrics,
  PrismSystemHarnessRoutePointDetail, PrismSystemHarnessSelectDetail, PrismSystemSceneMoveState,
} from "@/types/prism-semantic-viewer";

import type { SystemRecord, SystemScene, SystemView } from "../api";
import { quatToFree } from "./pose";
import { appendSurfaceWaypointOps, insertWaypointOps, moveNodeOps, moveWaypointOps, removeWaypointOps } from "./route-edit";
import { parseWaypoint, PATHWAYS, sheetOccurrence, waypointId } from "./scene-descriptor";

type Op = Record<string, unknown>;
type Vec = [number, number, number];

/** The ops for a finished route drag; [] when it changes nothing. */
function dragOps(record: SystemRecord, view: SystemView | undefined, detail: PrismSystemHarnessDragDetail): Op[] {
  const harness = (record.document.harnesses ?? []).find((h) => h.id === detail.harness);
  const to = detail.pointMm as Vec;
  if (detail.target.kind === "waypoint") {
    const at = parseWaypoint(detail.target.id);
    return at ? moveWaypointOps(harness, detail.harness, at.bundle, at.index, to) : [];
  }
  if (detail.target.kind === "branch-point") return moveNodeOps(harness, detail.harness, detail.target.id, to);
  if (detail.target.kind === "segment") {
    const bundle = view?.harnesses?.find((h) => h.id === detail.harness)?.bundles.find((b) => b.id === detail.target.id);
    return insertWaypointOps(harness, detail.harness, detail.target.id, bundle?.pointsMm ?? [], detail.fromMm as Vec, to,
      bundle?.suggestedMm);
  }
  return [];
}

/**
 * The 3D tab's edits (D59): a gizmo commit stores the body's free pose, a route
 * drag stores the route or the node's pose, a click on a tube or handle selects
 * it, and a shift-click on a waypoint removes it.
 */
export function useSceneEdits({ element, record, view, scene, onApply, onSelect, onLiveMetrics }: {
  element: PrismSemanticViewerElement | null; record: SystemRecord; view: SystemView | undefined;
  scene: SystemScene | undefined; onApply: (ops: Op[]) => Promise<boolean>; onSelect: (id: string | null) => void;
  onLiveMetrics?: (metrics: PrismSystemHarnessLiveMetrics | null) => void;
}) {
  const latest = useCommittedRef({ record, view, scene, onApply, onSelect, onLiveMetrics });

  useEffect(() => {
    if (!element) return undefined;
    const onMove = (event: CustomEvent<PrismSystemSceneMoveState>) => {
      const state = event.detail;
      if (state.phase !== "commit" || !state.target) return;
      const now = latest.current;
      const body = now.scene?.bodies.find((b) => b.id === state.target!.occurrence);
      if (!body) return;
      void now.onApply([{ op: "set-pose", id: sheetOccurrence(body), pose: quatToFree(state.target.pose) }])
        .then((saved) => { if (!saved) element.cancelMove(); });
    };
    const onDrag = (event: CustomEvent<PrismSystemHarnessDragDetail>) => {
      if (event.detail.harness === PATHWAYS) return;
      const now = latest.current;
      if (event.detail.phase === "start" || event.detail.phase === "move") {
        now.onLiveMetrics?.(event.detail.liveMetrics ?? null);
        return;
      }
      now.onLiveMetrics?.(null);
      if (event.detail.phase !== "end") return;
      const ops = dragOps(now.record, now.view, event.detail);
      // The viewer shows the drag until the saved route arrives; a refused save puts the old route back.
      if (!ops.length) element.clearHarnessPreview();
      else void now.onApply(ops).then((saved) => { if (!saved) element.clearHarnessPreview(); });
    };
    const onRoutePoint = (event: CustomEvent<PrismSystemHarnessRoutePointDetail>) => {
      const { harness: harnessId, bundle: bundleId, pointMm } = event.detail;
      if (harnessId === PATHWAYS) return;
      const now = latest.current;
      const docHarness = (now.record.document.harnesses ?? []).find((h) => h.id === harnessId);
      const viewBundle = now.view?.harnesses?.find((h) => h.id === harnessId)?.bundles.find((b) => b.id === bundleId);
      const placed = appendSurfaceWaypointOps(docHarness, harnessId, bundleId, viewBundle?.pointsMm ?? [], pointMm as Vec);
      if (!placed.ops.length) return;
      void now.onApply(placed.ops).then((saved) => {
        if (saved) now.onSelect(`${harnessId}/${waypointId(bundleId, placed.index)}`);
      });
    };
    const onHarnessSelect = (event: CustomEvent<PrismSystemHarnessSelectDetail>) => {
      const { harness, id, kind, shiftKey } = event.detail;
      if (harness === PATHWAYS) return;
      const now = latest.current;
      const waypoint = kind === "waypoint" ? parseWaypoint(id) : null;
      if (shiftKey && waypoint) {
        const doc = (now.record.document.harnesses ?? []).find((h) => h.id === harness);
        const ops = removeWaypointOps(doc, harness, waypoint.bundle, waypoint.index);
        if (ops.length) void now.onApply(ops).then((saved) => { if (saved) now.onSelect(`${harness}/${waypoint.bundle}`); });
        return;
      }
      // Selecting a waypoint handle keeps its exact handle id so the 3D X/Y/Z axis gizmo focuses it.
      now.onSelect(`${harness}/${id}`);
    };
    element.addEventListener("prism-semantic-viewer:move", onMove as EventListener);
    element.addEventListener("prism-semantic-viewer:harness-drag", onDrag as EventListener);
    element.addEventListener("prism-semantic-viewer:harness-route-point", onRoutePoint as EventListener);
    element.addEventListener("prism-semantic-viewer:harness-select", onHarnessSelect as EventListener);
    return () => {
      element.removeEventListener("prism-semantic-viewer:move", onMove as EventListener);
      element.removeEventListener("prism-semantic-viewer:harness-drag", onDrag as EventListener);
      element.removeEventListener("prism-semantic-viewer:harness-route-point", onRoutePoint as EventListener);
      element.removeEventListener("prism-semantic-viewer:harness-select", onHarnessSelect as EventListener);
    };
  }, [element, latest]);
}
