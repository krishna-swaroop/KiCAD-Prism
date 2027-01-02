import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Boxes, Cable, ChevronDown, Eye, FileBox, Loader2, Plug, Maximize, Move3d, MousePointer2, Tag } from "lucide-react";
import { toast } from "sonner";

import { Semantic3dControls, prismViewerThemeStyle } from "@/components/semantic-3d-controls";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useCommittedRef } from "@/hooks/use-committed-ref";
import { ensureSemanticViewerLoaded } from "@/lib/viewer-scripts";
import { cn } from "@/lib/utils";
import type { PrismSemanticViewerElement, PrismSystemHarnessDragDetail, PrismSystemSceneMoveState, PrismSystemViewerSelection } from "@/types/prism-semantic-viewer";

import { addModel, readNewestAssembly, freeName, nextId, usedIds, type Op, type Pose, type SystemDocument, type SystemTrace, type SystemView, type TraceStart } from "../api";
import { toolName } from "../harness/cad";
import { useShown } from "../kept";
import { useServerState } from "@/lib/server-state";

import { AssemblyDialog } from "./assembly-dialog";
import { ConnectorMarks, type Pointing } from "./connector-marks";
import { GHOST, ownHarnesses, packagedHarnesses } from "./harness";
import { changeCount, hiddenCount, MATE, NOTHING_HIDDEN, sceneDescriptor, takeChanges, waitingChanges } from "./scene";
import { SceneMenu } from "./scene-menu";
import { asShaped, beginDrag, handlesOf, lengthOf, saveDraft, shapingOf, withoutPoint, type Draft } from "./shaping";
import { setShaping, shapingNow, useChosen } from "./shaping-store";
import type { SceneState } from "./use-scene";
import { notPlaced, notRouted, type Waiting } from "./waiting";
import { WaitingMenu } from "./waiting-menu";

const MODELS = ".step,.stp,.glb";

/** Run `command` once the viewer's script has defined it. */
function whenReady(element: PrismSemanticViewerElement | null, command: (element: PrismSemanticViewerElement) => void) {
  if (element) void ensureSemanticViewerLoaded().then(() => customElements.whenDefined("prism-semantic-viewer")).then(() => command(element)).catch(() => undefined);
}

/** The whole system in 3D, on the viewer the board's own 3D tab uses. */
export function System3d({ systemId, document, view, state, below, selected, trace, wires, canEdit, pointing, onPointing, fitRequest, onSelect, onItem, onPick, onApply }: {
  systemId: string;
  document: SystemDocument;
  view: SystemView;
  state: SceneState;
  /** Where the sheet ends. */
  below: () => number;
  selected: string | null;
  trace: SystemTrace | undefined;
  /** The wires a trace runs along, by harness. */
  wires: ReadonlyMap<string, ReadonlySet<string>> | null;
  canEdit: boolean;
  /** What the next click on a shape places. */
  pointing: Pointing | null;
  onPointing: (pointing: Pointing | null) => void;
  /** Bumped to show everything. */
  fitRequest: number;
  onSelect: (id: string | null) => void;
  /** A wire or bundle, as `h1/w3`; a wire inside a package as `pkg/h1/w3`. */
  onItem: (id: string, wire: boolean) => void;
  /** What a click on a board or part hit: with the net under it, or null for off everything. */
  onPick: (id: string | null, start?: TraceStart | null) => void;
  onApply: (ops: Op[]) => void;
}) {
  const { scene, cad, own, changes, shaping } = state;
  const onScreen = useShown();
  const [element, setElement] = useState<PrismSemanticViewerElement | null>(null);
  const [inset, setInset] = useState(0);
  const [moving, setMoving] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [labels, setLabels] = useState(false);
  const [cabled, setCabled] = useState(true);
  const [hidden, setHidden] = useState(NOTHING_HIDDEN);
  const [adding, setAdding] = useState(false);
  const [importing, setImporting] = useState(false);
  const file = useRef<HTMLInputElement>(null);
  const area = useRef<HTMLDivElement>(null);
  const { data: files } = useServerState(["systems", "assemblies", systemId], (signal) => readNewestAssembly(systemId, signal), { keepPrevious: true, pollMs: onScreen ? 4000 : undefined, whileVisible: true });
  const waiting = files?.newest && files.newest.key !== document.assembly?.file ? files.newest : null;
  const names = useMemo(() => new Map([...(document.occurrences ?? []), ...(document.bodies ?? []), ...(document.patches ?? [])].map((o) => [o.id, o.name])), [document]);
  // Where the harnesses were worked out from, which a part just moved has left.
  const homes = useMemo(() => new Map(view.places.map(({ id, translationMm, rotation }) => [id, { translationMm, rotation }])), [view]);
  const [shapedId, shapedItem] = selected?.split("/") ?? [];
  const shaped = view.harnesses.find((h) => h.id === shapedId);
  const toShape = moving && canEdit && cabled && shaped ? shapingOf(shaped, shapedItem ?? null) : null;
  const chosen = useChosen();
  const describe = useCallback((draft: Draft | null) => {
    if (!scene) return null;
    const harnesses = [...ownHarnesses(view.harnesses.map((h) => asShaped(h, draft)), shaping), ...packagedHarnesses(scene, homes)];
    const handles = toShape && shaped ? { harness: shaped.id, handles: handlesOf(shaped, toShape, draft, chosen) } : null;
    return { harnesses, made: sceneDescriptor(scene, own, changes, names, canEdit, cabled ? harnesses : [], homes, hidden, handles) };
  // `toShape` is made anew each time, of what is listed.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scene, view, shaping, homes, own, changes, names, canEdit, cabled, hidden, shaped, shapedItem, moving, chosen]);
  const described = useMemo(() => describe(null), [describe]);
  const harnesses = described?.harnesses ?? [];
  const made = described?.made ?? null;
  const held = view.harnesses.reduce((n, h) => n + h.bundles.filter((b) => !b.run).length, 0);
  const models = useMemo(() => new Map((scene?.items ?? []).flatMap((i) => { const model = changes.reshaped.get(i.path) ?? i.model; return model ? [[i.path, model] as const] : []; })), [scene, changes]);
  const toFrame = useRef<{ occurrence: string; reference: null }[] | null>(null);
  // Where what is missing is put right: in view, selected, and with the tool for it on.
  const goTo = (row: Waiting) => {
    onSelect(row.select);
    setHidden(NOTHING_HIDDEN);
    setMoving(canEdit && Boolean(row.move || row.estimated));
    onPointing(canEdit ? row.point ?? null : null);
    const parts = row.frame.map((occurrence) => ({ occurrence, reference: null }));
    // What was hidden can be framed once it is back in the scene.
    if (hidden === NOTHING_HIDDEN) whenReady(element, (v) => v.frameParts(parts));
    else toFrame.current = parts;
  };
  const drawn = useMemo(() => new Map([...own].map(([id, pose]) => [id, changes.moved.get(id) ?? pose])), [own, changes]);
  const lastSent = useRef<typeof made>(null);
  const latest = useCommittedRef({ onSelect, onItem, onPick, onApply, shaped, toShape, describe, moving });
  const tip = useRef<HTMLSpanElement>(null);
  // What the viewer last had selected, so that its own click is not sent back to it.
  const inView = useRef<string | null>(null);

  // A drag in progress keeps the scene it started in; pass descriptor directly without JSON round-trip.
  useEffect(() => {
    if (!element || dragging || !made || lastSent.current === made) return;
    lastSent.current = made;
    const parts = toFrame.current;
    toFrame.current = null;
    whenReady(element, (v) => { v.setSystemScene(made); if (parts) v.frameParts(parts); });
  }, [element, made, dragging]);
  useEffect(() => {
    if (onScreen) whenReady(element, (v) => (v as unknown as { wake?: () => void }).wake?.());
  }, [element, onScreen]);
  useEffect(() => whenReady(element, (v) => v.setMoveMode(moving && canEdit)), [element, moving, canEdit]);
  const routed = toShape ? `${shaped!.id}/${shapedItem}` : null;
  useEffect(() => {
    setShaping({ on: routed !== null, chosen: null, draft: null });
    whenReady(element, (v) => v.setRouteMode(routed !== null, routed));
    return () => setShaping({ on: false, chosen: null, draft: null });
  }, [element, routed]);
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
    const item = selected?.split("/")[0];
    const chosen = item && view.harnesses.some((h) => h.id === item) ? selected!.slice(item.length + 1).split(",").map((id) => `${item}/${id}`) : [];
    // A trace on no harness still sets the harnesses back.
    whenReady(element, (v) => v.setHarnessEmphasis({ selected: chosen, lit: trace ? [...(wires ?? [])].flatMap(([h, ids]) => [...ids].map((id) => `${h}/${id}`)) : null }));
  }, [element, selected, trace, wires, view]);

  useEffect(() => {
    if (!element) return undefined;
    const chose = (item: string, wire: boolean) => {
      // One inside a package belongs to the package; its wire still traces.
      const [first, ...rest] = item.split("/");
      if (rest.length > 1 && !wire) latest.current.onSelect(first);
      else latest.current.onItem(item, wire);
    };
    const onHarness = (event: Event) => {
      const { harness, kind, id, bundle } = (event as CustomEvent<{ harness: string; kind: string; id: string; bundle?: string }>).detail;
      if (kind === "waypoint" || kind === "branch-point") { setShaping({ chosen: id }); return; }
      // What moves is the bundle, not one of its wires.
      const moved = latest.current.moving && bundle ? bundle : id;
      setShaping({ chosen: null });
      chose(`${harness}/${moved.replace(GHOST, "")}`, kind === "wire" && moved === id);
    };
    let drag: ReturnType<typeof beginDrag> = null;
    let frame = 0;
    const draw = (draft: Draft | null) => { const now = latest.current.describe(draft); if (now) whenReady(element, (v) => v.setHarnesses(now.made.harnesses)); };
    const onDrag = (event: Event) => {
      const { phase, target, fromMm, pointMm } = (event as CustomEvent<PrismSystemHarnessDragDetail>).detail;
      const { shaped: h, toShape: of } = latest.current;
      if (phase === "start") {
        drag = h && of ? beginDrag(h, of.bundle, target, fromMm) : null;
        setDragging(drag !== null);
      }
      if (!drag || !h) return;
      const draft = phase === "cancel" ? null : drag.at(pointMm);
      const chosen = drag.chosen;
      cancelAnimationFrame(frame);
      if (phase === "end" || phase === "cancel") {
        drag = null;
        setDragging(false);
        if (tip.current) tip.current.hidden = true;
        if (draft) latest.current.onApply(saveDraft(h, draft));
        else draw(null);
        setShaping({ draft: null, chosen });
        return;
      }
      // A pointer may move more often than there are frames to show it.
      frame = requestAnimationFrame(() => {
        setShaping({ draft, chosen });
        draw(draft);
        const run = of?.bundle && asShaped(h, draft).bundles.find((b) => b.id === of.bundle!.id)?.run;
        if (run && tip.current) { tip.current.hidden = false; tip.current.textContent = `${Math.round(lengthOf(run.points))} mm`; }
      });
    };
    const onPointer = (event: PointerEvent) => {
      const box = drag && area.current?.getBoundingClientRect();
      if (box && tip.current) tip.current.style.transform = `translate(${event.clientX - box.left + 14}px, ${event.clientY - box.top + 18}px)`;
    };
    const onSelection = (event: Event) => {
      const selection = (event as CustomEvent<{ selection: PrismSystemViewerSelection | null }>).detail.selection;
      const path = selection && "occurrence" in selection ? selection.occurrence ?? null : null;
      const part = selection && "part" in selection ? selection.part : undefined;
      if (part?.startsWith(MATE)) {
        // A harness's connector is chosen as itself, not as what it is on.
        inView.current = null;
        chose(part.slice(MATE.length), false);
        return;
      }
      inView.current = path;
      const net = selection && "netName" in selection ? selection.netName : undefined;
      latest.current.onPick(path?.split("/")[0] ?? null, path ? (net ? { at: path, net } : undefined) : null);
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
    element.addEventListener("prism-semantic-viewer:harness-select", onHarness);
    element.addEventListener("prism-semantic-viewer:harness-drag", onDrag);
    element.addEventListener("prism-semantic-viewer:error", onError);
    window.addEventListener("pointermove", onPointer);
    return () => {
      cancelAnimationFrame(frame);
      element.removeEventListener("prism-semantic-viewer:harness-drag", onDrag);
      window.removeEventListener("pointermove", onPointer);
      element.removeEventListener("prism-semantic-viewer:selectionchange", onSelection);
      element.removeEventListener("prism-semantic-viewer:move", onMove);
      element.removeEventListener("prism-semantic-viewer:harness-select", onHarness);
      element.removeEventListener("prism-semantic-viewer:error", onError);
    };
  }, [element, latest]);

  // A point that is selected goes before the bundle it is on, and then the one after it. The bundle itself goes only when it is selected anew.
  useEffect(() => {
    if (!routed || !canEdit || !onScreen) return undefined;
    const onKey = (event: KeyboardEvent) => {
      const { shaped: h, toShape: of } = latest.current;
      const { chosen: id, draft } = shapingNow();
      if ((event.key !== "Delete" && event.key !== "Backspace") || !h || !of?.bundle || !(id || draft)) return;
      if ((event.target as Element | null)?.closest?.("input, textarea, select, [contenteditable], [role=dialog], [role=menu]")) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      const left = draft || !id ? null : withoutPoint(h, of.bundle, id);
      if (!left) return;
      latest.current.onApply(left.ops);
      setShaping({ chosen: left.chosen });
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [routed, canEdit, onScreen, latest]);

  const bringIn = async (files: FileList | null) => {
    const picked = [...(files ?? [])];
    if (!picked.length) return;
    setAdding(true);
    const used = usedIds(document);
    const taken = [...names.values()];
    for (const one of picked) {
      try {
        const model = await addModel(systemId, one);
        const id = nextId("part-", used);
        const name = freeName(one.name.replace(/\.[^.]+$/, "").slice(0, 100) || "Part", taken);
        used.add(id);
        taken.push(name);
        latest.current.onApply([{ op: "add-body", id, name, model: model.key }]);
        latest.current.onSelect(id);
      } catch (failure) {
        toast.error(`${one.name}: ${failure instanceof Error ? failure.message : "could not be read"}`);
      }
    }
    setAdding(false);
    if (file.current) file.current.value = "";
  };

  const count = changeCount(changes);
  const live = Boolean(cad?.link?.live) && !state.offline;
  const unrouted = notRouted(view.harnesses, document, new Set(models.keys()));
  const estimated = unrouted.filter((row) => row.estimated);
  const loose = scene ? notPlaced(scene, names) : [];
  const away = hiddenCount(hidden);
  const failed = scene?.assets.filter((a) => a.status === "failed").length ?? 0;
  const building = scene?.assets.filter((a) => a.status === "building").length ?? 0;
  const tool = (label: string, keys: string, on: boolean, icon: React.ReactNode, run: () => void) => (
    <Button size="icon-sm" variant={on ? "secondary" : "ghost"} aria-pressed={on} title={`${label}${keys ? ` (${keys})` : ""}`} aria-label={label} onClick={run}>{icon}</Button>
  );
  return (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col" style={prismViewerThemeStyle(inset)}>
      <div className="flex min-h-10 shrink-0 flex-wrap items-center gap-1 border-b px-2 py-1">
        {tool("Select", "", !moving && !pointing, <MousePointer2 />, () => { setMoving(false); onPointing(null); })}
        {canEdit ? tool("Move", "M", moving, <Move3d />, () => { setMoving(true); onPointing(null); }) : null}
        {canEdit ? tool("Connector", "", pointing !== null, <Plug />, () => { setMoving(false); onPointing(pointing ? null : { device: null, name: null }); }) : null}
        <span className="mx-1 h-5 w-px bg-border" />
        {tool("Fit", "F", false, <Maximize />, () => element?.frameAll())}
        {tool("Labels", "", labels, <Tag />, () => setLabels((on) => !on))}
        {harnesses.length ? tool("Harnesses", "", cabled, <Cable />, () => setCabled((on) => !on)) : null}
        {canEdit ? (
          <>
            <span className="mx-1 h-5 w-px bg-border" />
            <Button size="sm" variant="ghost" disabled={adding} onClick={() => file.current?.click()}>{adding ? <Loader2 className="animate-spin" /> : <FileBox />} Add model</Button>
            <Button size="sm" variant="ghost" onClick={() => setImporting(true)} title={waiting?.name}><Boxes /> CAD assembly{waiting ? <span className="size-2 rounded-full bg-primary" role="img" aria-label="New version" /> : null}</Button>
            <input ref={file} type="file" accept={MODELS} multiple hidden aria-label="Model files" onChange={(event) => void bringIn(event.target.files)} />
          </>
        ) : null}
        <span className="ml-auto flex min-w-0 flex-wrap items-center justify-end gap-2 text-xs text-muted-foreground">
          {away ? <Button size="xs" variant="outline" className="text-foreground" onClick={() => setHidden(NOTHING_HIDDEN)}><Eye /> {`Show all (${away} hidden)`}</Button> : null}
          <WaitingMenu label={`${held} ${held === 1 ? "bundle" : "bundles"} not routed`} rows={unrouted.filter((row) => !row.estimated)} onGo={goTo} />
          <WaitingMenu quiet label={`${estimated.length} estimated`} rows={estimated} onGo={goTo} />
          <WaitingMenu label={`${loose.length} not placed`} rows={loose} onGo={goTo} />
          {failed ? <span className="shrink-0 text-destructive-text">{`${failed} ${failed === 1 ? "board" : "boards"} failed`}</span> : null}
          {scene && state.error ? <span role="alert" className="flex min-w-0 items-center gap-1.5 text-destructive-text"><span className="truncate" title={state.error}>Out of date</span><Button size="xs" variant="outline" onClick={() => void state.again()}>Retry</Button></span> : null}
          {building ? <span className="flex items-center gap-1.5"><Loader2 className="size-3 animate-spin" />{`${building} ${building === 1 ? "board" : "boards"}`}</span> : null}
          {cad?.link ? (
            <span className="flex min-w-0 items-center gap-1.5" title={cad.link.live ? undefined : `Last seen ${new Date(cad.link.seenAt).toLocaleString()}`}>
              <span className={cn("size-2 shrink-0 rounded-full", live ? "bg-success" : "bg-muted-foreground")} />
              <span className="max-w-64 truncate">{`${toolName(cad.link.tool)} · ${cad.link.design}`}</span>
              {live ? null : <span className="shrink-0">Offline</span>}
            </span>
          ) : null}
          {cad && count ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild><Button size="sm" variant="outline" className={canEdit ? "-mr-1 rounded-r-none" : undefined}>{`${count} not accepted`} <ChevronDown /></Button></DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="max-h-80 overflow-y-auto">
                {waitingChanges(changes, names).map((c) => <DropdownMenuItem key={c.key} disabled={!c.id} onSelect={() => { if (c.id) onSelect(c.id); }}><span className="min-w-0 truncate">{c.name}</span><span className="ml-auto pl-4 text-xs text-muted-foreground">{c.what}</span></DropdownMenuItem>)}
              </DropdownMenuContent>
            </DropdownMenu>
          ) : null}
          {canEdit && cad && count ? <Button size="sm" onClick={() => onApply(takeChanges(changes, cad))}>{count === 1 ? "Accept" : "Accept all"}</Button> : null}
        </span>
      </div>
      <div ref={area} className={cn("relative min-h-0 flex-1 overflow-hidden", pointing && "[&_prism-semantic-viewer]:cursor-crosshair")}>
        <prism-semantic-viewer ref={setElement} mode="system" hide-panel="true" active={onScreen ? "true" : "false"} move-allowed={canEdit ? "true" : "false"} className="block h-full min-h-0 w-full" />
        <span ref={tip} hidden aria-hidden className="pointer-events-none absolute left-0 top-0 z-sticky rounded bg-popover px-1.5 py-0.5 text-xs tabular-nums text-popover-foreground shadow" />
        <Semantic3dControls viewer={element} mode="system" defaultOpen={false} onVisibleWidthChange={setInset} />
        <SceneMenu viewer={element} names={names} hidden={hidden} onHide={setHidden} />
        <ConnectorMarks viewer={element} host={area} document={document} poses={drawn} models={models} selected={top} pointing={canEdit ? pointing : null}
          onPlaced={(op, device) => { onApply([op]); onSelect(device); onPointing(null); }} onStop={() => onPointing(null)} onSelect={onSelect} />
        {!scene ? (
          <div className="absolute inset-0 flex items-center justify-center text-sm text-muted-foreground">
            {state.error ? <span className="text-destructive-text">{state.error}</span> : <Loader2 className="size-5 animate-spin" aria-label="Loading" />}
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
