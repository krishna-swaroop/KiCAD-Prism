import { useCallback, useEffect, useMemo, useState } from "react";

import { useCommittedRef } from "@/hooks/use-committed-ref";

import type {
  PrismSemanticViewerElement, PrismSystemHarnessClash, PrismSystemHarnessDragDetail,
  PrismSystemHarnessInjectPointDetail, PrismSystemHarnessLiveMetrics, PrismSystemHarnessRoutePointDetail,
  PrismSystemHarnessSelectDetail, PrismSystemSceneMoveState,
} from "@/types/prism-semantic-viewer";

import type { DocumentHarness, Point3, SystemRecord, SystemScene, SystemView, ViewHarness } from "../api";
import { quatToFree } from "./pose";
import {
  appendSurfaceWaypointOps, applyOptimisticRoutes, extractBundleRouteOp, insertWaypointOps, moveNodeOps, movePathwayVertexOps, moveWaypointOps,
  removePathwayVertexOps, removeWaypointOps, type OptimisticRouteEntry,
} from "./route-edit";
import { AIRWIRES, parseWaypoint, PATHWAYS, sheetOccurrence, waypointId } from "./scene-descriptor";

type Op = Record<string, unknown>;
type Vec = [number, number, number];

/** The ops for a finished route or pathway drag; [] when it changes nothing. */
function dragOps(record: SystemRecord, docHarnesses: DocumentHarness[], viewHarnesses: ViewHarness[], detail: PrismSystemHarnessDragDetail): Op[] {
  const to = detail.pointMm as Vec;
  if (detail.harness === PATHWAYS) {
    if (detail.target.kind !== "waypoint" || detail.target.id.startsWith("@sketch")) return [];
    const at = parseWaypoint(detail.target.id);
    return at ? movePathwayVertexOps(record.document.pathways, at.bundle, at.index, to) : [];
  }
  const harness = docHarnesses.find((h) => h.id === detail.harness);
  if (detail.target.kind === "waypoint") {
    const at = parseWaypoint(detail.target.id);
    return at ? moveWaypointOps(harness, detail.harness, at.bundle, at.index, to) : [];
  }
  if (detail.target.kind === "branch-point") return moveNodeOps(harness, detail.harness, detail.target.id, to);
  if (detail.target.kind === "segment") {
    const bundle = viewHarnesses.find((h) => h.id === detail.harness)?.bundles.find((b) => b.id === detail.target.id);
    return insertWaypointOps(harness, detail.harness, detail.target.id, bundle?.pointsMm ?? [], detail.fromMm as Vec, to,
      bundle?.suggestedMm);
  }
  return [];
}

/**
 * The 3D tab's edits (D59): a gizmo commit stores the body's free pose, a route
 * or pathway drag stores waypoints/nodes, a click selects a tube/handle/airwire,
 * and a shift-click on a waypoint removes it.
 */
export function useSceneEdits({
  element, record, view, docHarnesses, viewHarnesses, scene, onApply, onSelect, onLiveMetrics,
  onPathwaySketchPoint, onInjectPoint, onMeshClashes, onOptimisticRoute, onRollbackRoute,
}: {
  element: PrismSemanticViewerElement | null; record: SystemRecord; view: SystemView | undefined;
  docHarnesses?: DocumentHarness[]; viewHarnesses?: ViewHarness[];
  scene: SystemScene | undefined; onApply: (ops: Op[]) => Promise<boolean>; onSelect: (id: string | null) => void;
  onLiveMetrics?: (metrics: PrismSystemHarnessLiveMetrics | null) => void;
  onPathwaySketchPoint?: (pt: Point3) => void;
  onInjectPoint?: (detail: PrismSystemHarnessInjectPointDetail) => void;
  onMeshClashes?: (clashes: PrismSystemHarnessClash[]) => void;
  onOptimisticRoute?: (harness: string, bundle: string, route: Point3[]) => void;
  onRollbackRoute?: (harness: string, bundle: string) => void;
}) {
  const latest = useCommittedRef({
    record, view,
    docHarnesses: docHarnesses ?? record.document.harnesses ?? [],
    viewHarnesses: viewHarnesses ?? view?.harnesses ?? [],
    scene, onApply, onSelect, onLiveMetrics, onPathwaySketchPoint, onInjectPoint, onMeshClashes,
    onOptimisticRoute, onRollbackRoute,
  });

  useEffect(() => {
    if (!element) return undefined;
    const applyWithOptimism = (ops: Op[], onFailed?: () => void) => {
      const now = latest.current;
      const routeOp = extractBundleRouteOp(ops);
      if (routeOp) now.onOptimisticRoute?.(routeOp.harness, routeOp.bundle, routeOp.route);
      void now.onApply(ops).then((saved) => {
        if (!saved) {
          if (routeOp) latest.current.onRollbackRoute?.(routeOp.harness, routeOp.bundle);
          onFailed?.();
        }
      });
    };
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
      if (event.detail.harness === AIRWIRES) return;
      const now = latest.current;
      if (event.detail.phase === "start" || event.detail.phase === "move") {
        now.onLiveMetrics?.(event.detail.liveMetrics ?? null);
        return;
      }
      now.onLiveMetrics?.(null);
      if (event.detail.phase !== "end") return;
      const ops = dragOps(now.record, now.docHarnesses, now.viewHarnesses, event.detail);
      if (!ops.length) element.clearHarnessPreview();
      else applyWithOptimism(ops, () => element.clearHarnessPreview());
    };
    const onRoutePoint = (event: CustomEvent<PrismSystemHarnessRoutePointDetail>) => {
      const { harness: harnessId, bundle: bundleId, pointMm } = event.detail;
      const now = latest.current;
      if (harnessId === PATHWAYS && bundleId === "@sketch") {
        const [x, y, z] = pointMm.map((v) => Math.round(v * 1000) / 1000);
        now.onPathwaySketchPoint?.({ x, y, z });
        return;
      }
      if (harnessId === PATHWAYS || harnessId === AIRWIRES) return;
      const docHarness = now.docHarnesses.find((h) => h.id === harnessId);
      const viewBundle = now.viewHarnesses.find((h) => h.id === harnessId)?.bundles.find((b) => b.id === bundleId);
      const placed = appendSurfaceWaypointOps(docHarness, harnessId, bundleId, viewBundle?.pointsMm ?? [], pointMm as Vec);
      if (!placed.ops.length) return;
      now.onSelect(`${harnessId}/${waypointId(bundleId, placed.index)}`);
      applyWithOptimism(placed.ops);
    };
    const onHarnessSelect = (event: CustomEvent<PrismSystemHarnessSelectDetail>) => {
      const { harness, id, kind, shiftKey } = event.detail;
      const now = latest.current;
      if (harness === AIRWIRES) {
        now.onSelect(id);
        return;
      }
      const waypoint = kind === "waypoint" ? parseWaypoint(id) : null;
      if (harness === PATHWAYS) {
        if (shiftKey && waypoint && !id.startsWith("@sketch")) {
          const ops = removePathwayVertexOps(now.record.document.pathways, waypoint.bundle, waypoint.index);
          if (ops.length) void now.onApply(ops);
          return;
        }
        now.onSelect(`${PATHWAYS}/${id}`);
        return;
      }
      if (shiftKey && waypoint) {
        const doc = now.docHarnesses.find((h) => h.id === harness);
        const ops = removeWaypointOps(doc, harness, waypoint.bundle, waypoint.index);
        if (ops.length) {
          now.onSelect(`${harness}/${waypoint.bundle}`);
          applyWithOptimism(ops);
        }
        return;
      }
      const normalizedId = id.endsWith(":plug")
        ? id.slice(0, -5)
        : id.endsWith(":receptacle")
          ? id.slice(0, -11)
          : id;
      now.onSelect(`${harness}/${normalizedId}`);
    };
    const onInject = (event: CustomEvent<PrismSystemHarnessInjectPointDetail>) => {
      latest.current.onInjectPoint?.(event.detail);
    };
    const onClashes = (event: CustomEvent<{ clashes: PrismSystemHarnessClash[] }>) => {
      latest.current.onMeshClashes?.(event.detail?.clashes ?? []);
    };
    element.addEventListener("prism-semantic-viewer:move", onMove as EventListener);
    element.addEventListener("prism-semantic-viewer:harness-drag", onDrag as EventListener);
    element.addEventListener("prism-semantic-viewer:harness-route-point", onRoutePoint as EventListener);
    element.addEventListener("prism-semantic-viewer:harness-select", onHarnessSelect as EventListener);
    element.addEventListener("prism-semantic-viewer:harness-inject-point", onInject as EventListener);
    element.addEventListener("prism-semantic-viewer:harness-clashes", onClashes as EventListener);
    return () => {
      element.removeEventListener("prism-semantic-viewer:move", onMove as EventListener);
      element.removeEventListener("prism-semantic-viewer:harness-drag", onDrag as EventListener);
      element.removeEventListener("prism-semantic-viewer:harness-route-point", onRoutePoint as EventListener);
      element.removeEventListener("prism-semantic-viewer:harness-select", onHarnessSelect as EventListener);
      element.removeEventListener("prism-semantic-viewer:harness-inject-point", onInject as EventListener);
      element.removeEventListener("prism-semantic-viewer:harness-clashes", onClashes as EventListener);
    };
  }, [element, latest]);
}

/** Local optimistic overlay for 3D harness routes so click-to-route and drags update on the next frame. */
export function useOptimisticRoutes(
  viewHarnesses: ViewHarness[] | undefined,
  docHarnesses: DocumentHarness[] | undefined,
  viewRevision: number | undefined,
  recordRevision: number,
) {
  const [entries, setEntries] = useState<Record<string, OptimisticRouteEntry>>({});
  const effective = useMemo(
    () => applyOptimisticRoutes(viewHarnesses ?? [], docHarnesses ?? [], viewRevision, entries),
    [viewHarnesses, docHarnesses, viewRevision, entries],
  );
  const setRoute = useCallback((harness: string, bundle: string, route: Point3[]) => {
    const rev = viewRevision ?? recordRevision;
    setEntries((prev) => ({ ...prev, [`${harness}/${bundle}`]: { revision: rev, route } }));
  }, [viewRevision, recordRevision]);
  const rollbackRoute = useCallback((harness: string, bundle: string) => {
    setEntries((prev) => {
      const key = `${harness}/${bundle}`;
      if (!(key in prev)) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  }, []);
  return { ...effective, setRoute, rollbackRoute };
}
