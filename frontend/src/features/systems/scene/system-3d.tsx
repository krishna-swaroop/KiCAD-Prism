import { useEffect, useMemo, useRef, useState } from "react";
import { Boxes, FileBox, Loader2, Plug, Maximize, Move3d, MousePointer2, Tag } from "lucide-react";
import { toast } from "sonner";

import { Semantic3dControls, prismViewerThemeStyle } from "@/components/semantic-3d-controls";
import { Button } from "@/components/ui/button";
import { useCommittedRef } from "@/hooks/use-committed-ref";
import { ensureSemanticViewerLoaded } from "@/lib/viewer-scripts";
import { cn } from "@/lib/utils";
import type { PrismSemanticViewerElement, PrismSystemSceneMoveState, PrismSystemViewerSelection } from "@/types/prism-semantic-viewer";

import { addModel, readNewestAssembly, freeName, nextId, usedIds, type Op, type Pose, type SystemDocument, type SystemTrace, type TraceStart } from "../api";
import { toolName } from "../harness/cad";
import { useServerState } from "@/lib/server-state";

import { AssemblyDialog } from "./assembly-dialog";
import { ConnectorMarks, type Pointing } from "./connector-marks";
import { changeCount, sceneDescriptor, takeChanges } from "./scene";
import type { SceneState } from "./use-scene";

const MODELS = ".step,.stp,.glb";

/** Run `command` once the viewer's script has defined it. */
function whenReady(element: PrismSemanticViewerElement | null, command: (element: PrismSemanticViewerElement) => void) {
  if (element) void ensureSemanticViewerLoaded().then(() => customElements.whenDefined("prism-semantic-viewer")).then(() => command(element)).catch(() => undefined);
}

/** The whole system in 3D, on the viewer the board's own 3D tab uses. */
export function System3d({ systemId, document, state, below, selected, trace, canEdit, pointing, onPointing, fitRequest, onSelect, onTrace, onApply }: {
  systemId: string;
  document: SystemDocument;
  state: SceneState;
  /** Where the sheet ends. */
  below: () => number;
  selected: string | null;
  trace: SystemTrace | undefined;
  canEdit: boolean;
  /** What the next click on a shape places. */
  pointing: Pointing | null;
  onPointing: (pointing: Pointing | null) => void;
  /** Bumped to show everything. */
  fitRequest: number;
  onSelect: (id: string | null) => void;
  onTrace: (start: TraceStart | null) => void;
  onApply: (ops: Op[]) => void;
}) {
  const { scene, cad, own, changes } = state;
  const [element, setElement] = useState<PrismSemanticViewerElement | null>(null);
  const [inset, setInset] = useState(0);
  const [moving, setMoving] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [labels, setLabels] = useState(false);
  const [adding, setAdding] = useState(false);
  const [importing, setImporting] = useState(false);
  const file = useRef<HTMLInputElement>(null);
  const area = useRef<HTMLDivElement>(null);
  const { data: files } = useServerState(["systems", "assemblies", systemId], (signal) => readNewestAssembly(systemId, signal), { keepPrevious: true, pollMs: 4000, whileVisible: true });
  const waiting = files?.newest && files.newest.key !== document.assembly?.file ? files.newest : null;
  const names = useMemo(() => new Map([...(document.occurrences ?? []), ...(document.bodies ?? []), ...(document.patches ?? [])].map((o) => [o.id, o.name])), [document]);
  const made = useMemo(() => (scene ? sceneDescriptor(scene, own, changes, names, canEdit) : null), [scene, own, changes, names, canEdit]);
  const models = useMemo(() => new Map((scene?.items ?? []).flatMap((i) => { const model = changes.reshaped.get(i.path) ?? i.model; return model ? [[i.path, model] as const] : []; })), [scene, changes]);
  const drawn = useMemo(() => new Map([...own].map(([id, pose]) => [id, changes.moved.get(id) ?? pose])), [own, changes]);
  // Polls of an unchanged design must not rebuild the scene.
  const text = useMemo(() => JSON.stringify(made), [made]);
  const latest = useCommittedRef({ onSelect, onTrace, onApply });
  // What the viewer last had selected, so that its own click is not sent back to it.
  const inView = useRef<string | null>(null);

  // A drag in progress keeps the scene it started in.
  useEffect(() => { if (!dragging && text !== "null") whenReady(element, (v) => v.setSystemScene(JSON.parse(text))); }, [element, text, dragging]);
  useEffect(() => whenReady(element, (v) => v.setMoveMode(moving && canEdit)), [element, moving, canEdit]);
  useEffect(() => whenReady(element, (v) => v.setLabelsVisible(labels)), [element, labels]);
  useEffect(() => { if (fitRequest) whenReady(element, (v) => v.frameAll()); }, [element, fitRequest]);

  const top = selected && own.has(selected.split("/")[0]) ? selected.split("/")[0] : null;
  const shown = Boolean(made?.occurrences.some((o) => o.path === top));
  useEffect(() => {
    if (inView.current?.split("/")[0] === top || (!inView.current && !top) || (top && !shown)) return;
    inView.current = top;
    whenReady(element, (v) => v.setSelection(top ? { occurrence: top } : null));
  }, [element, top, shown]);

  const lit = useMemo(() => trace?.segments.flatMap((s) => (s.net ? [{ occurrence: s.at, net: s.net }] : [])) ?? [], [trace]);
  const ready = scene?.assets.filter((a) => a.status === "ready").length ?? 0;
  useEffect(() => {
    whenReady(element, (v) => {
      v.setNetEmphasis(lit.length ? [{ key: "trace", members: lit }] : []);
    });
  }, [element, lit, ready]);

  useEffect(() => {
    if (!element) return undefined;
    const onSelection = (event: Event) => {
      const selection = (event as CustomEvent<{ selection: PrismSystemViewerSelection | null }>).detail.selection;
      const path = selection && "occurrence" in selection ? selection.occurrence ?? null : null;
      inView.current = path;
      latest.current.onSelect(path?.split("/")[0] ?? null);
      const net = selection && "netName" in selection ? selection.netName : undefined;
      if (path && net) latest.current.onTrace({ at: path, net });
      else if (!path) latest.current.onTrace(null);
    };
    const onMove = (event: Event) => {
      const { phase, enabled, dragging: held, target } = (event as CustomEvent<PrismSystemSceneMoveState>).detail;
      if (phase === "mode") setMoving(enabled);
      setDragging(held);
      if (phase === "commit" && target) latest.current.onApply([{ op: "set-poses", items: { [target.occurrence]: rounded(target.pose) } }]);
    };
    const onError = () => toast.error("The 3D view could not start");
    element.addEventListener("prism-semantic-viewer:selectionchange", onSelection);
    element.addEventListener("prism-semantic-viewer:move", onMove);
    element.addEventListener("prism-semantic-viewer:error", onError);
    return () => {
      element.removeEventListener("prism-semantic-viewer:selectionchange", onSelection);
      element.removeEventListener("prism-semantic-viewer:move", onMove);
      element.removeEventListener("prism-semantic-viewer:error", onError);
    };
  }, [element, latest]);

  const bringIn = async (files: FileList | null) => {
    const picked = [...(files ?? [])];
    if (!picked.length) return;
    setAdding(true);
    const used = usedIds(document);
    const taken = [...names.values()];
    try {
      for (const one of picked) {
        const model = await addModel(systemId, one);
        const id = nextId("part-", used);
        const name = freeName(one.name.replace(/\.[^.]+$/, "").slice(0, 100) || "Part", taken);
        used.add(id);
        taken.push(name);
        latest.current.onApply([{ op: "add-body", id, name, model: model.key }]);
        latest.current.onSelect(id);
      }
    } catch (failure) {
      toast.error(failure instanceof Error ? failure.message : "Could not read the model");
    } finally {
      setAdding(false);
      if (file.current) file.current.value = "";
    }
  };

  const count = changeCount(changes);
  const building = scene?.assets.filter((a) => a.status === "building").length ?? 0;
  const tool = (label: string, keys: string, on: boolean, icon: React.ReactNode, run: () => void) => (
    <Button size="icon-sm" variant={on ? "secondary" : "ghost"} aria-pressed={on} title={`${label}${keys ? ` (${keys})` : ""}`} aria-label={label} onClick={run}>{icon}</Button>
  );
  return (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col" style={prismViewerThemeStyle(inset)}>
      <div className="flex h-10 shrink-0 items-center gap-1 border-b px-2">
        {tool("Select", "", !moving && !pointing, <MousePointer2 />, () => { setMoving(false); onPointing(null); })}
        {canEdit ? tool("Move", "M", moving, <Move3d />, () => { setMoving(true); onPointing(null); }) : null}
        {canEdit ? tool("Connector", "", pointing !== null, <Plug />, () => { setMoving(false); onPointing(pointing ? null : { device: null, name: null }); }) : null}
        <span className="mx-1 h-5 w-px bg-border" />
        {tool("Fit", "F", false, <Maximize />, () => element?.frameAll())}
        {tool("Labels", "", labels, <Tag />, () => setLabels((on) => !on))}
        {canEdit ? (
          <>
            <span className="mx-1 h-5 w-px bg-border" />
            <Button size="sm" variant="ghost" disabled={adding} onClick={() => file.current?.click()}>{adding ? <Loader2 className="animate-spin" /> : <FileBox />} Add model</Button>
            <Button size="sm" variant="ghost" onClick={() => setImporting(true)} title={waiting?.name}><Boxes /> CAD assembly{waiting ? <span className="size-2 rounded-full bg-primary" role="img" aria-label="New version" /> : null}</Button>
            <input ref={file} type="file" accept={MODELS} multiple hidden aria-label="Model files" onChange={(event) => void bringIn(event.target.files)} />
          </>
        ) : null}
        <span className="ml-auto flex min-w-0 items-center gap-2 text-xs text-muted-foreground">
          {building ? <span className="flex items-center gap-1.5"><Loader2 className="size-3 animate-spin" />{`${building} ${building === 1 ? "board" : "boards"}`}</span> : null}
          {cad?.link ? (
            <span className="flex min-w-0 items-center gap-1.5" title={cad.link.live ? undefined : `Last seen ${new Date(cad.link.seenAt).toLocaleString()}`}>
              <span className={cn("size-2 shrink-0 rounded-full", cad.link.live ? "bg-success" : "bg-muted-foreground")} />
              <span className="max-w-64 truncate">{`${toolName(cad.link.tool)} · ${cad.link.design}`}</span>
              {cad.link.live ? null : <span className="shrink-0">Offline</span>}
            </span>
          ) : null}
          {canEdit && cad && count ? <Button size="sm" onClick={() => onApply(takeChanges(changes, cad))}>{`Accept ${count} ${count === 1 ? "change" : "changes"}`}</Button> : null}
        </span>
      </div>
      <div ref={area} className={cn("relative min-h-0 flex-1 overflow-hidden", pointing && "[&_prism-semantic-viewer]:cursor-crosshair")}>
        <prism-semantic-viewer ref={setElement} mode="system" hide-panel="true" active="true" move-allowed={canEdit ? "true" : "false"} className="block h-full min-h-0 w-full" />
        <Semantic3dControls viewer={element} mode="system" defaultOpen={false} onVisibleWidthChange={setInset} />
        <ConnectorMarks viewer={element} host={area} document={document} poses={drawn} models={models} selected={top} pointing={canEdit ? pointing : null}
          onPlaced={(op, device) => { onApply([op]); onSelect(device); onPointing(null); }} onStop={() => onPointing(null)} onSelect={onSelect} />
        {!scene ? (
          <div className="absolute inset-0 flex items-center justify-center text-sm text-muted-foreground">
            {state.error ? <span className="text-destructive">{state.error}</span> : <Loader2 className="size-5 animate-spin" aria-label="Loading" />}
          </div>
        ) : null}
      </div>
      {importing ? <AssemblyDialog systemId={systemId} newest={waiting?.key ?? null} document={document} below={below()} sizes={new Map(scene?.items.map((i) => [i.path, i.boundsMm]))} onOpenChange={setImporting} onApply={onApply} /> : null}
    </div>
  );
}

/** A pose to a tenth of a micrometre, as it is saved. */
function rounded({ translationMm, rotation }: Pose): Pose {
  return { translationMm: translationMm.map((v) => Math.round(v * 1e4) / 1e4) as Pose["translationMm"], rotation };
}
