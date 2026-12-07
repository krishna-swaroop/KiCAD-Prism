import { useCallback, useEffect, useRef, useState } from "react";

import { useCommittedRef } from "@/hooks/use-committed-ref";
import type { PrismSemanticViewerElement, PrismSystemViewerSelection } from "@/types/prism-semantic-viewer";

import type { SystemNet, SystemScene, SystemView } from "../api";
import { bundlesOn, emphasisSet, hexColor, systemNetOf, wiresOn } from "./net-tracking";
import { bodyForSelection, sheetOccurrence } from "./scene-descriptor";

type Rgba = [number, number, number, number];
const FALLBACK_COLOR: Rgba = [0.22, 0.74, 0.97, 1];

/** The bundles (`harness/bundle`) and wires (`harness/wire`) tracked nets run through, mapped to their colours. */
export interface LitNet { bundles: Map<string, Rgba>; wires: Map<string, Rgba> }

export interface TrackedNetBadge {
  id: string;
  label: string;
  color: string;
}

/**
 * A net (or a pin on one) picked in the view or search lights its whole system
 * net across boards and harnesses. Shift+Enter / Shift+Click adds another net
 * with its own palette colour (matching Board 3D multi-net highlighting).
 */
export function useNetTracking(element: PrismSemanticViewerElement | null, view: SystemView | undefined,
  scene: SystemScene | undefined, selected: string | null): {
    lit: LitNet | null;
    trackedNets: TrackedNetBadge[];
    track: (net: SystemNet | null, options?: { additive?: boolean }) => void;
    remove: (netId: string) => void;
    clear: () => void;
  } {
  const [litState, setLitState] = useState<{ lit: LitNet; badges: TrackedNetBadge[]; owner: string | null } | null>(null);
  const trackedRef = useRef<{ nets: SystemNet[]; owner: string | null }>({ nets: [], owner: null });
  const latest = useCommittedRef({ element, view, scene, selected });

  const applySets = useCallback((nextNets: SystemNet[], clearBoardSelection: boolean, owner: string | null) => {
    const { element: viewer, view: now, scene: bodies } = latest.current;
    trackedRef.current = { nets: nextNets, owner };
    if (!nextNets.length) {
      viewer?.setNetEmphasis([]);
      setLitState(null);
      return;
    }
    if (!viewer) return;
    if (clearBoardSelection) viewer.setSelection(null);
    const bodyOf = (occ: string) => (bodies ? bodyForSelection(bodies, occ) : null);
    const results = viewer.setNetEmphasis(nextNets.map((n) => emphasisSet(n, bodyOf)));
    const bundles = new Map<string, Rgba>();
    const wires = new Map<string, Rgba>();
    const badges: TrackedNetBadge[] = [];
    nextNets.forEach((n, index) => {
      const hex = results[index]?.color ?? "#38bdf8";
      const color = hexColor(hex) ?? FALLBACK_COLOR;
      badges.push({ id: n.id, label: n.label, color: hex });
      for (const b of bundlesOn(now, n.id)) bundles.set(b, color);
      for (const w of wiresOn(now, n.id)) wires.set(w, color);
    });
    setLitState({ lit: { bundles, wires }, badges, owner });
  }, [latest]);

  const track = useCallback((net: SystemNet | null, options?: { additive?: boolean }) => {
    const owner = latest.current.selected;
    if (!net) {
      applySets([], false, owner);
      return;
    }
    const prior = trackedRef.current.owner === owner ? trackedRef.current.nets : [];
    const next = options?.additive
      ? (prior.some((n) => n.id === net.id) ? prior : [...prior, net])
      : [net];
    // Searching a net replaces any stale single-board clicked net.
    applySets(next, !options?.additive, owner);
  }, [applySets, latest]);

  const remove = useCallback((netId: string) => {
    const { nets, owner } = trackedRef.current;
    applySets(nets.filter((n) => n.id !== netId), false, owner);
  }, [applySets]);

  const clear = useCallback(() => {
    applySets([], false, latest.current.selected);
  }, [applySets, latest]);

  useEffect(() => {
    if (!element) return undefined;
    const onSelection = (event: CustomEvent<{ selection: unknown }>) => {
      const selection = event.detail.selection as PrismSystemViewerSelection | null;
      const { view: now, scene: bodies } = latest.current;
      const netName = selection && "netName" in selection ? selection.netName : undefined;
      const key = selection && "occurrence" in selection ? selection.occurrence : undefined;
      const hit = key ? bodies?.bodies.find((b) => b.id === key) : undefined;
      const occurrence = hit ? sheetOccurrence(hit) : null;
      const found = occurrence && netName ? systemNetOf(now, occurrence, netName) : null;
      applySets(found ? [found] : [], false, occurrence);
    };
    element.addEventListener("prism-semantic-viewer:selectionchange", onSelection as EventListener);
    return () => element.removeEventListener("prism-semantic-viewer:selectionchange", onSelection as EventListener);
  }, [element, latest, applySets]);

  const active = litState && litState.owner === selected ? litState : null;
  return { lit: active?.lit ?? null, trackedNets: active?.badges ?? [], track, remove, clear };
}
