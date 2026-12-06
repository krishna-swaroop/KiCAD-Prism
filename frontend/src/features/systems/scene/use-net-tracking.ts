import { useEffect, useRef, useState } from "react";

import type { PrismSemanticViewerElement, PrismSystemViewerSelection } from "@/types/prism-semantic-viewer";

import type { SystemScene, SystemView } from "../api";
import { bundlesOn, emphasisSet, hexColor, systemNetOf, wiresOn } from "./net-tracking";
import { bodyForSelection, sheetOccurrence } from "./scene-descriptor";

/** The bundles a tracked net runs through (`harness/bundle`) and the colour it is lit in. */
export interface LitNet { bundles: Set<string>; wires: Set<string>; color: [number, number, number, number] }

/**
 * A net (or a pin on one) picked in the view lights its whole system net: the
 * same net on every other board and the harness bundles carrying it. Any other
 * pick puts the lights out.
 */
export function useNetTracking(element: PrismSemanticViewerElement | null, view: SystemView | undefined,
  scene: SystemScene | undefined): LitNet | null {
  const [lit, setLit] = useState<LitNet | null>(null);
  const latest = useRef({ view, scene });
  useEffect(() => {
    latest.current = { view, scene };
  });
  useEffect(() => {
    if (!element) return undefined;
    const onSelection = (event: CustomEvent<{ selection: unknown }>) => {
      const selection = event.detail.selection as PrismSystemViewerSelection | null;
      const { view: now, scene: bodies } = latest.current;
      const netName = selection && "netName" in selection ? selection.netName : undefined;
      const key = selection && "occurrence" in selection ? selection.occurrence : undefined;
      const hit = key ? bodies?.bodies.find((b) => b.id === key) : undefined;
      const net = hit && netName ? systemNetOf(now, sheetOccurrence(hit), netName) : null;
      if (!net) {
        element.setNetEmphasis([]);
        setLit(null);
        return;
      }
      const bodyOf = (occ: string) => (bodies ? bodyForSelection(bodies, occ) : null);
      const [result] = element.setNetEmphasis([emphasisSet(net, bodyOf)]);
      setLit({ bundles: bundlesOn(now, net.id), wires: wiresOn(now, net.id), color: hexColor(result?.color ?? "") ?? [0.22, 0.74, 0.97, 1] });
    };
    element.addEventListener("prism-semantic-viewer:selectionchange", onSelection as EventListener);
    return () => element.removeEventListener("prism-semantic-viewer:selectionchange", onSelection as EventListener);
  }, [element]);
  return lit;
}
