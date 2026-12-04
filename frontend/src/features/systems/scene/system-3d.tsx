import { Move3d, Spline } from "lucide-react";
import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";

import { Button } from "@/components/ui/button";
import { useServerState } from "@/lib/server-state";
import type { PrismSemanticViewerElement, PrismSystemViewerSelection } from "@/types/prism-semantic-viewer";

import { readScene, type SystemRecord, type SystemView } from "../api";
import { bodyForSelection, bodyId, buildSceneDescriptor, harnessDescriptors, sheetOccurrence } from "./scene-descriptor";
import { useSceneEdits } from "./use-scene-edits";

const PENDING_RETRY_MS = 3000;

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
export function System3d({ record, view, selected, onSelect, canEdit = false, onApply }: {
  record: SystemRecord; view?: SystemView; selected: string | null; onSelect: (id: string | null) => void;
  canEdit?: boolean; onApply?: (ops: Record<string, unknown>[]) => Promise<boolean>;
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
  const harnesses = useMemo(
    () => harnessDescriptors(view?.harnesses ?? [], record.document.harnesses ?? [], selected),
    [view?.harnesses, record.document.harnesses, selected],
  );
  const descriptor = useMemo(() => (scene.data ? buildSceneDescriptor(scene.data, harnesses) : null), [scene.data, harnesses]);
  const [mode, setMode] = useState<"move" | "route" | null>(null);
  useSceneEdits({ element, record, view, scene: scene.data, onApply: onApply ?? (async () => false), onSelect });
  useEffect(() => whenReady(element, (viewer) => {
    viewer.setMoveMode(mode === "move");
    viewer.setRouteMode(mode === "route");
  }), [element, mode]);
  const body = scene.data ? bodyForSelection(scene.data, selected) : null;
  // The body a click in the view selected: the page's selection names its occurrence, which must not move it.
  const clicked = useRef<string | null>(null);
  const latest = useRef({ scene: scene.data, onSelect });
  useEffect(() => {
    latest.current = { scene: scene.data, onSelect };
  });

  useEffect(() => whenReady(element, (viewer) => viewer.setLabelsVisible(false)), [element]);
  useEffect(() => {
    if (descriptor) whenReady(element, (viewer) => viewer.setSystemScene(descriptor));
  }, [element, descriptor]);
  useEffect(() => {
    const own = clicked.current;
    const shown = own && scene.data?.bodies.some((b) => b.id === own && sheetOccurrence(b) === selected) ? own : body;
    clicked.current = shown;
    whenReady(element, (viewer) => viewer.setSelection(shown ? { occurrence: shown } : null));
  }, [element, body, selected, scene.data]);

  useEffect(() => {
    if (!element) return undefined;
    const onSelection = (event: CustomEvent<{ selection: unknown }>) => {
      const selection = event.detail.selection as PrismSystemViewerSelection | null;
      const key = selection && "occurrence" in selection ? selection.occurrence : undefined;
      const hit = key ? latest.current.scene?.bodies.find((b) => b.id === bodyId(key)) : undefined;
      clicked.current = hit?.id ?? null;
      latest.current.onSelect(hit ? sheetOccurrence(hit) : null);
    };
    element.addEventListener("prism-semantic-viewer:selectionchange", onSelection as EventListener);
    return () => element.removeEventListener("prism-semantic-viewer:selectionchange", onSelection as EventListener);
  }, [element]);

  if (scene.error && !scene.data) return <p className="p-6 text-sm text-destructive">{scene.error.message}</p>;
  return (
    // The theme bridge sits on a wrapper, as on the board 3D tab (webgpu-3d-tab.tsx).
    <div
      className="relative min-h-0 min-w-0 flex-1 overflow-hidden bg-muted/20"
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
        </div>
      ) : null}
    </div>
  );
}
