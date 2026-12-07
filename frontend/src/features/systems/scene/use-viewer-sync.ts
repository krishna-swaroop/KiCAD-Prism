import { useEffect, useRef } from "react";

import { useCommittedRef } from "@/hooks/use-committed-ref";
import type {
  PrismSemanticViewerElement, PrismSystemSceneMoveState, PrismSystemViewerSelection,
} from "@/types/prism-semantic-viewer";

import type { SystemScene } from "../api";
import type { Mode3d } from "./scene-3d-toolbar";
import { bodyForSelection, sheetOccurrence, type SystemSceneDescriptor, TUBE_RADIUS_MM } from "./scene-descriptor";
import type { resolveActiveBundle } from "./route-hud";

/** Run `command` once the element's script has defined it. */
function whenReady(element: PrismSemanticViewerElement | null, command: (element: PrismSemanticViewerElement) => void) {
  if (!element) return;
  void customElements.whenDefined("prism-semantic-viewer").then(() => command(element));
}

/** Syncs mode, route options, scene descriptor, and bidirectional selection with `<prism-semantic-viewer mode="system">`. */
export function useSystemViewerSync({
  element, scene, descriptor, selected, mode, surfaceOffsetMm, snapToTrunk, activeBundle,
  setMode, onSelect, clearNets,
}: {
  element: PrismSemanticViewerElement | null;
  scene: SystemScene | undefined;
  descriptor: SystemSceneDescriptor | null;
  selected: string | null;
  mode: Mode3d;
  surfaceOffsetMm: number;
  snapToTrunk: boolean;
  activeBundle: ReturnType<typeof resolveActiveBundle>;
  setMode: React.Dispatch<React.SetStateAction<Mode3d>>;
  onSelect: (id: string | null) => void;
  clearNets: () => void;
}) {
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

  useEffect(() => {
    if (!element) return undefined;
    const onMove = (event: CustomEvent<PrismSystemSceneMoveState>) => {
      if (event.detail.phase !== "mode") return;
      const on = event.detail.enabled;
      setMode((now) => (on ? "move" : now === "move" ? null : now));
    };
    element.addEventListener("prism-semantic-viewer:move", onMove as EventListener);
    return () => element.removeEventListener("prism-semantic-viewer:move", onMove as EventListener);
  }, [element, setMode]);

  const body = scene ? bodyForSelection(scene, selected) : null;
  const fromView = useRef<string | null | undefined>(undefined);
  const latest = useCommittedRef({ scene, onSelect, clearNets });

  useEffect(() => whenReady(element, (viewer) => viewer.setLabelsVisible(false)), [element]);
  useEffect(() => {
    if (descriptor) whenReady(element, (viewer) => viewer.setSystemScene(descriptor));
  }, [element, descriptor]);
  useEffect(() => {
    if (fromView.current !== undefined && fromView.current === selected) return;
    fromView.current = undefined;
    latest.current.clearNets();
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
}
