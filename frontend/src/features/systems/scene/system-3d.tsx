import { Move3d, Redo2, Spline, Undo2 } from "lucide-react";
import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";

import { DesignSearchField } from "@/components/design-search-field";
import { Button } from "@/components/ui/button";
import { useHotkeys } from "@/hooks/use-hotkeys";
import type { DesignSearchHit } from "@/lib/design-search";
import { useServerState } from "@/lib/server-state";
import type { PrismSemanticViewerElement, PrismSystemSceneMoveState, PrismSystemViewerSelection } from "@/types/prism-semantic-viewer";

import { readScene, type SystemRecord, type SystemView } from "../api";
import { bodyForSelection, buildSceneDescriptor, harnessDescriptors, mateAnchors, pathwayDescriptor, sheetOccurrence } from "./scene-descriptor";
import { searchSystemNets } from "./net-tracking";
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

/**
 * The system page's 3D tab (D58): the scene's bodies on the board 3D tab's
 * WebGPU viewer, one instanced model per distinct model key. A click selects
 * the body's occurrence on the page; the page's selection lights its body.
 */
export function System3d({ record, view, selected, onSelect, canEdit = false, onApply, hidden = false }: {
  record: SystemRecord; view?: SystemView; selected: string | null; onSelect: (id: string | null) => void;
  canEdit?: boolean; onApply?: (ops: Record<string, unknown>[]) => Promise<boolean>;
  /** Kept mounted behind another tab: drawn nothing, loaded boards kept. */
  hidden?: boolean;
}) {
  const [pending, setPending] = useState(false);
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
  const { lit, track } = useNetTracking(element, view, scene.data);
  // A net picked in the search lights everywhere it runs, and the view frames it.
  const pickNet = (hit: DesignSearchHit) => {
    const net = view?.nets?.find((n) => n.id === hit.id) ?? null;
    track(net);
    if (net) requestAnimationFrame(() => element?.frameNetEmphasis?.(net.id));
  };
  const harnesses = useMemo(
    () => [...harnessDescriptors(view?.harnesses ?? [], record.document.harnesses ?? [], selected,
      (occurrence) => (scene.data ? bodyForSelection(scene.data, occurrence) : null), lit),
    ...pathwayDescriptor(record.document.pathways ?? [])],
    [view?.harnesses, record.document.harnesses, record.document.pathways, selected, scene.data, lit],
  );
  const anchors = useMemo(() => mateAnchors(view, record.document.connections), [view, record.document.connections]);
  const descriptor = useMemo(() => (scene.data ? buildSceneDescriptor(scene.data, harnesses, anchors) : null),
    [scene.data, harnesses, anchors]);
  const [mode, setMode] = useState<"move" | "route" | null>(null);
  const history = useSceneHistory(record, onApply ?? noApply);
  useSceneEdits({ element, record, view, scene: scene.data, onApply: history.apply, onSelect });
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
  const latest = useRef({ scene: scene.data, onSelect });
  useEffect(() => {
    latest.current = { scene: scene.data, onSelect };
  });

  useEffect(() => whenReady(element, (viewer) => viewer.setLabelsVisible(false)), [element]);
  useEffect(() => {
    if (descriptor) whenReady(element, (viewer) => viewer.setSystemScene(descriptor));
  }, [element, descriptor]);
  useEffect(() => {
    if (fromView.current !== undefined && fromView.current === selected) return;
    fromView.current = undefined;
    whenReady(element, (viewer) => viewer.setSelection(body ? { occurrence: body } : null));
  }, [element, body, selected]);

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
  }, [element]);

  if (scene.error && !scene.data) return <p className="p-6 text-sm text-destructive">{scene.error.message}</p>;
  return (
    // The theme bridge sits on a wrapper, as on the board 3D tab (webgpu-3d-tab.tsx).
    <div
      className={hidden ? "hidden" : "relative min-h-0 min-w-0 flex-1 overflow-hidden bg-muted/20"}
      style={{
        "--prism-shell": "hsl(var(--background))",
        "--prism-panel": "hsl(var(--card))",
        "--prism-panel-raised": "hsl(var(--muted))",
        "--prism-control": "hsl(var(--secondary))",
        "--prism-control-hover": "hsl(var(--accent))",
        "--prism-foreground": "hsl(var(--foreground))",
        "--prism-muted": "hsl(var(--muted-foreground))",
        "--prism-border": "hsl(var(--border))",
        "--prism-primary": "hsl(var(--primary))",
        "--prism-primary-foreground": "hsl(var(--primary-foreground))",
      } as CSSProperties}
    >
      <prism-semantic-viewer
        ref={setElement}
        mode="system"
        hide-panel="true"
        active="true"
        move-allowed={canEdit && onApply ? "true" : "false"}
        className="block h-full min-h-0 w-full"
      />
      <div className="absolute left-1/2 top-2 w-80 max-w-[calc(100%-12rem)] -translate-x-1/2">
        <DesignSearchField inline semanticIndex={null} active={!hidden} onPick={pickNet}
          search={(query) => searchSystemNets(view, query)} />
      </div>
      {canEdit && onApply ? (
        <div className="absolute left-2 top-2 flex gap-1 rounded-md border bg-card p-1" role="toolbar" aria-label="3D tools">
          <Button variant={mode === "move" ? "secondary" : "ghost"} size="icon-sm" title="Move" aria-label="Move"
            aria-pressed={mode === "move"} onClick={() => setMode(mode === "move" ? null : "move")}>
            <Move3d className="h-4 w-4" />
          </Button>
          <Button variant={mode === "route" ? "secondary" : "ghost"} size="icon-sm" title="Route" aria-label="Route"
            aria-pressed={mode === "route"} onClick={() => setMode(mode === "route" ? null : "route")}>
            <Spline className="h-4 w-4" />
          </Button>
          <div className="mx-0.5 w-px bg-border" />
          <Button variant="ghost" size="icon-sm" title="Undo (⌘Z)" aria-label="Undo" disabled={!history.canUndo} onClick={history.undo}>
            <Undo2 className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="icon-sm" title="Redo (⇧⌘Z)" aria-label="Redo" disabled={!history.canRedo} onClick={history.redo}>
            <Redo2 className="h-4 w-4" />
          </Button>
        </div>
      ) : null}
    </div>
  );
}
