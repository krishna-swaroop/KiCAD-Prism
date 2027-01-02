import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, GitPullRequestArrow, Loader2, Redo2, Search, Undo2 } from "lucide-react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { toast } from "sonner";

import { invalidateServerState } from "@/lib/server-state";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ResizablePanel } from "@/components/ui/resizable-panel";
import { StudioTabsList, StudioTabsTrigger } from "@/components/ui/studio-tabs";
import { Tabs } from "@/components/ui/tabs";
import { useHotkeys } from "@/hooks/use-hotkeys";
import { canManageProjects } from "@/lib/roles";
import { shortcutKeys } from "@/lib/shortcuts";
import type { User } from "@/types/auth";

import { AddPalette } from "./add-palette";
import { blockId, freeName, keepHarnessPath, nextId, usedIds, when, type Op, type Stretch, type SystemAddable, type SystemDocument, type WireEnd } from "./api";
import { ChangeReview } from "./change-review";
import { ExportDialog } from "./export-dialog";
import { useHarnessCad } from "./harness/cad";
import { CopyHarnessDialog } from "./harness/copy-harness-dialog";
import { losses } from "./harness/losses";
import { HarnessRail } from "./harness/harness-rail";
import { harnessTab, type HarnessTab } from "./harness/harness-bar";
import { atScale, HarnessView } from "./harness/harness-view";
import { deleteOps as deleteItems, pointKey, selectedItems } from "./harness/model";
import { NewHarnessDialog } from "./harness/new-harness-dialog";
import { joinOps } from "./harness/patch";
import { harnessName, linkPins, unreadLinks, type LinkPin } from "./harness/route";
import { missingIn } from "./harness/missing";
import { holdPlaces, wiringModel } from "./harness/system-wiring-geometry";
import { SystemWiringRail, takeOutAll } from "./harness/system-wiring-rail";
import { SystemWiringView } from "./harness/system-wiring-view";
import { Kept } from "./kept";
import { NetPalette } from "./net-palette";
import { ProblemsPanel } from "./problems-panel";
import { joins } from "./rail-parts";
import type { Pointing } from "./scene/connector-marks";
import { BodyList, BodyPanel, PlacedPatch, PlaceSection } from "./scene/place-section";
import { System3d } from "./scene/system-3d";
import { useScene } from "./scene/use-scene";
import { recall, remember } from "./remembered";
import { existing, goesOn, in3d as selectedIn3d, inHarness, onSheet as selectedOnSheet, subjectOf, type HarnessPlace } from "./selection";
import { clearSpot } from "./sheet/rules";
import { sheetItems, type Point } from "./sheet/geometry";
import { SheetManyPanel, sourceUrl, SystemRail } from "./system-rail";
import { SystemSheet, type SheetTool } from "./system-sheet";
import { findingTrace, harnessTrace, isWire, readTraceParams, sheetTrace, TRACE_KEYS, tracedWires, wireStart, withTrace, type TraceRequest } from "./trace";
import { TracePanel } from "./trace-panel";
import { nextReveal } from "./use-svg-viewport";
import { useSystem, useTrace } from "./use-system";
import { preview } from "./working-copy";

const UNDO_KEYS = shortcutKeys("mod+z").join(" ");
const FIND_KEYS = shortcutKeys("mod+f").join(" ");
const REDO_KEYS = shortcutKeys("mod+shift+z").join(" ");
const EMPTY_IDS: string[] = [];

/** The harness that holds on to what `ops` would take away. */
function holder(document: SystemDocument, ops: Op[]): string | null {
  const links = ops.filter((o) => o.op === "disconnect").map((o) => o.id);
  return document.harnesses?.find((h) => h.links.some((l) => links.includes(l.link)))?.name ?? null;
}

/** The ops that delete a selection: a block goes with its connections and exports, a sub-port with what uses it. */
export function deleteOps(document: SystemDocument, id: string): Op[] {
  if (document.connections?.some((c) => c.id === id)) return [{ op: "disconnect", id }];
  if (document.exports?.some((x) => x.id === id)) return [{ op: "unexport", id }];
  if (document.bodies?.some((b) => b.id === id)) return [{ op: "remove-body", id }];
  const block = document.occurrences?.some((o) => o.id === id);
  if (!block && !document.subports?.some((s) => s.id === id)) return [];
  const uses = (end: { occ: string; subport?: string | null }) => (block ? end.occ === id : end.subport === id);
  return [
    ...(document.connections ?? []).filter((c) => uses(c.a) || uses(c.b)).map((c) => ({ op: "disconnect", id: c.id })),
    ...(document.exports ?? []).filter((x) => uses(x.end)).map((x) => ({ op: "unexport", id: x.id })),
    { op: block ? "remove-occurrence" : "delete-subport", id },
  ];
}

/** The ops that delete several, each after what the ones before it took along. */
export function deleteAllOps(document: SystemDocument, ids: string[]): Op[] {
  const out: Op[] = [];
  for (const id of ids) {
    const ops = deleteOps(document, id);
    if (!ops.length) continue;
    out.push(...ops);
    document = preview(document, ops);
  }
  return out;
}

function placeOp(document: SystemDocument, item: SystemAddable): { id: string; op: Op } {
  const id = blockId(item.name, item.kind, usedIds(document));
  const name = freeName(item.name, (document.occurrences ?? []).map((o) => o.name));
  return { id, op: { op: "add-occurrence", id, kind: item.kind, name, source: item.source } };
}

/** A press on a drawing keeps what was being typed: the field would otherwise go with the selection before it is left. */
function leaveField(pressed: Element) {
  const field = window.document.activeElement;
  if (field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement) {
    if (pressed.closest("[role=application]") && !pressed.closest("[data-overlay]")) field.blur();
  }
}

/** Another system starts afresh: nothing read or begun in one belongs to the next. */
export function SystemPage({ user }: { user: User | null }) {
  const { systemId = "" } = useParams();
  return <OpenSystem key={systemId} systemId={systemId} user={user} />;
}

/** A system: its sheet, what is selected, and what is wrong. */
function OpenSystem({ systemId, user }: { systemId: string; user: User | null }) {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const change = useCallback((patch: Record<string, string | null>, replace = false) => setParams((now) => {
    const next = new URLSearchParams(now);
    // A pin belongs to the connector it was picked on.
    if ("select" in patch) next.delete("on");
    for (const [key, value] of Object.entries(patch)) if (value) next.set(key, value); else next.delete(key);
    return next;
  }, { replace }), [setParams]);
  const select = useCallback((id: string | null) => change({ select: id }, true), [change]);
  const { copy, record, contentEtag, view, saving, failure, waiting, renamed, notice, canUndo, canRedo, error, behind, readAgain, changes, reread } = useSystem(systemId);
  const document = record?.document;
  const asked = params.get("select");
  // Someone may have deleted it, or an undo taken it back.
  const selected = useMemo(() => (document ? existing(document, asked) : asked), [document, asked]);
  const request = useMemo(() => readTraceParams(params), [params]);
  const follow = useCallback((next: TraceRequest | null) => setParams((now) => withTrace(now, next)), [setParams]);
  // In 3D a selected wire lights its net too, however it was selected.
  const wire = params.get("view") === "3d" && !params.get("harness") && isWire(record?.document, selected) ? selected : null;
  const wired = useMemo(() => (wire ? { start: wireStart(wire), through: [] } : null), [wire]);
  const { trace, error: untraced } = useTrace(systemId, contentEtag ?? record?.etag ?? null, request ?? wired);
  const [finding, setFinding] = useState(false);
  const [tool, setTool] = useState<SheetTool>("select");
  const [adding, setAdding] = useState(false);
  const [placing, setPlacing] = useState<SystemAddable | null>(null);
  const [reviewing, setReviewing] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [fit, setFit] = useState(0);
  const [fit3d, setFit3d] = useState(0);
  // What to bring into view: the view that shows it may only just be opening.
  const [reveal, setReveal] = useState<{ request: number; id: string | null }>({ request: 0, id: null });
  const zoom = reveal.id === selected ? reveal.request : 0;
  const bringIn = (id: string | null) => { if (id) setReveal({ request: nextReveal(), id }); };
  // Bumped by Escape: the sheet drops whatever it was in the middle of.
  const [cancelled, setCancelled] = useState(0);
  const [creating, setCreating] = useState(false);
  const [copying, setCopying] = useState<string | null>(null);
  // A pin of the selected connector.
  const on = params.get("on");
  const pin = on && selected?.split("/")[1] === on.split("/")[0] ? on : null;
  const [pointing, setPointing] = useState<Pointing | null>(null);
  const canEdit = canManageProjects(user?.role);
  // Someone who only looks opens pins for themselves.
  const [opened, setUnfolded] = useState<Record<string, string[]>>({});
  const sheetDocument = useMemo(() => (canEdit || !document ? document
    : { ...document, layout: { ...document.layout, ...Object.fromEntries(Object.entries(opened).map(([occ, unfolded]) => [occ, { ...document.layout?.[occ], unfolded }])) } }), [canEdit, document, opened]);
  const lit = useMemo(() => (trace && document ? sheetTrace(trace.segments, document) : null), [trace, document]);

  const open = params.get("harness");
  const harness = view?.harnesses.find((h) => h.id === open) ?? null;
  const in3d = !harness && !open && params.get("view") === "3d";
  // A harness that is gone leaves you among the others.
  const inAll = !harness && (open !== null || params.get("view") === "wiring");
  const scene = useScene(systemId, record, in3d, contentEtag ?? record?.etag ?? null);
  // A harness's way round the parts of a board is known once those are built.
  const building = scene.scene?.status === "pending";
  const wasBuilding = useRef(false);
  useEffect(() => {
    if (wasBuilding.current && !building) void reread();
    wasBuilding.current = building;
  }, [building, reread]);
  // In 3D a wire or bundle is selected without leaving the view.
  const railed = harness ?? (in3d ? view?.harnesses.find((h) => h.id === selected?.split("/")[0]) ?? null : null);
  const needWiring = Boolean(harness || inAll || railed);
  const pins = useMemo(() => (needWiring && view ? linkPins(view) : new Map<string, LinkPin[]>()), [needWiring, view]);
  const model = useMemo(() => (needWiring && document ? wiringModel(document, pins, view ? unreadLinks(view) : undefined) : null), [needWiring, document, pins, view]);
  const mates = scene.scene?.mates;
  const shapes = useMemo(() => (in3d && railed ? new Map((mates ?? []).flatMap((m) => (m.harness === railed.id ? [[m.end, m.model.name] as const] : []))) : undefined), [in3d, railed, mates]);
  const cad = useHarnessCad(systemId, railed?.id ?? null, contentEtag ?? record?.etag ?? null);
  const missing = useMemo(() => (needWiring && document && railed && model ? missingIn(document, railed, model.runs, pins) : []), [needWiring, document, railed, model, pins]);
  const picked = railed ? selectedItems(selected, railed.id) : [];
  const wiresLit = useMemo(() => (trace && harness ? harnessTrace(trace.segments, harness.id) ?? new Set<string>() : null), [trace, harness]);

  const allLit = useMemo(() => (trace ? tracedWires(trace.segments) : null), [trace]);
  const pickedAll = inAll && selected ? (selected.split(",").every((id) => pins.has(id)) ? selected.split(",") : [selected]) : [];
  // Escape first drops what the pointer or a tool is in the middle of.
  const pressed = useRef(false);
  const holding = useRef(false);
  const onHold = useCallback((held: boolean) => { holding.current = held; }, []);

  useEffect(() => {
    const release = () => { pressed.current = false; };
    window.addEventListener("pointerup", release, true);
    window.addEventListener("pointercancel", release, true);
    return () => { window.removeEventListener("pointerup", release, true); window.removeEventListener("pointercancel", release, true); };
  }, []);

  // Said once: the working copy outlives this page.
  // What is selected next starts at its top, not as far down as the last was read.
  const rail = useRef<HTMLDivElement>(null);
  const inRail = request ? `trace ${JSON.stringify(request.start)}` : [params.get("harness"), params.get("on"), params.get("select")].join(" ");
  const wasInRail = useRef(inRail);
  useEffect(() => {
    if (rail.current && !goesOn(wasInRail.current, inRail)) rail.current.scrollTop = 0;
    wasInRail.current = inRail;
  }, [inRail]);
  useEffect(() => { if (notice) { toast.error(notice.message); copy.shown(); } }, [notice, copy]);
  // Someone else took the id of something just made here: the address follows it to its new one.
  const followed = useRef<typeof renamed>(null);
  useEffect(() => {
    if (!renamed) return;
    // Forgotten only once the address has changed: until then the old id reads as deleted.
    if (followed.current === renamed) { copy.shown(); return; }
    followed.current = renamed;
    const now = (value: string | null) => value?.split(",").map((id) => id.replace(/^[^/]+/, (first) => renamed.get(first) ?? first)).join(",") ?? null;
    setParams((before) => {
      const next = new URLSearchParams(before);
      for (const key of ["select", "harness"]) { const value = now(before.get(key)); if (value) next.set(key, value); }
      return next;
    }, { replace: true });
  }, [renamed, copy, params, setParams]);
  // The open harness went while it was open: by someone else, or by an undo.
  const lost = open !== null && document !== undefined && !renamed && !document.harnesses?.some((h) => h.id === open);
  const stepping = useRef(false);
  const step = (run: () => void) => () => { stepping.current = true; run(); };
  useEffect(() => {
    if (!lost) return;
    // One's own undo is not news.
    if (!stepping.current) toast.warning("That harness has been deleted");
    change({ harness: null, view: "wiring", hview: null, scale: null, select: null }, true);
  }, [lost, change]);
  useEffect(() => { stepping.current = false; }, [document]);

  // On the Sheet, blocks, mates and links can be selected together.
  const onSheet = !harness && !inAll && !in3d;
  const several = useMemo(() => (onSheet && selected?.includes(",") ? selected.split(",") : EMPTY_IDS), [onSheet, selected]);
  const single = several.length ? null : selected;
  const harnessFindings = useMemo(() => {
    const all = view?.findings ?? [];
    if (!harness) return all;
    const nets = new Set(harness.wires.map((w) => w.net));
    return all.filter((f) => f.items.some((i) => i.split("/")[0] === harness.id) || joins(f, nets));
  }, [view?.findings, harness]);
  /** Applies `ops`, and says what went that nobody asked to take. */
  const applySaying = (ops: Op[], chosen: string[] = []) => {
    if (!document || !ops.length) return;
    const also = losses(document, preview(document, ops), chosen);
    let shown: string | number | undefined;
    const undo = copy.apply(ops, () => { if (shown !== undefined) toast.dismiss(shown); });
    if (also) shown = toast(`Also removed ${also}`, { action: { label: "Undo", onClick: undo } });
  };
  const remove = (ids: string[]) => {
    const ops = document ? deleteAllOps(document, ids) : [];
    if (!canEdit || !document || !ops.length) return;
    const held = holder(document, ops);
    if (held) { toast.warning(`${held} uses this`); return; }
    applySaying(ops, ids);
    select(null);
  };
  const pickItems = (ids: string[]) => select(railed && ids.length ? `${railed.id}/${ids.join(",")}` : in3d && railed ? railed.id : null);
  const pickPin = (point: WireEnd | null) => {
    if (!railed || !point) { select(null); return; }
    change({ select: `${railed.id}/${point.at}`, on: pointKey(point) }, true);
  };
  const removeItems = (ids: string[]) => {
    if (!canEdit || !document || !railed || !ids.length) return;
    // With a pin picked it is the pin's wires that go, never the whole connector.
    if (pin && ids.length === 1 && ids[0] === pin.split("/")[0]) {
      const wires = railed.wires.filter((w) => pointKey(w.a) === pin || pointKey(w.b) === pin).map((w) => w.id);
      const gone = deleteItems(railed, wires);
      if (wires.length && "ops" in gone) copy.apply(gone.ops);
      return;
    }
    const patch = ids.length === 1 ? railed.ends.find((e) => e.id === ids[0])?.patch : undefined;
    if (patch) {
      const joined = joinOps(document, patch);
      if ("error" in joined) { toast.warning(joined.error); return; }
      copy.apply(joined.ops);
      if (joined.lost.length) toast.warning(`${joined.lost.join(", ")} went no further`);
      if (joined.harness && joined.harness !== railed.id) openHarness(joined.harness); else pickItems([]);
      return;
    }
    const result = deleteItems(railed, ids);
    if ("error" in result) { toast.warning(result.error); return; }
    copy.apply(result.ops);
    pickItems([]);
  };
  /** The Sheet's links stay: a harness lets go of them, or two become one. */
  const removeInAll = () => {
    if (!canEdit || !document || !model || !pickedAll.length) return;
    const [id] = pickedAll;
    if (document.harnesses?.some((h) => h.id === id)) { applyInAll([{ op: "remove-harness", id }]); select(null); return; }
    if (document.patches?.some((p) => p.id === id)) {
      const joined = joinOps(document, id);
      if ("error" in joined) { toast.warning(joined.error); return; }
      applyInAll(joined.ops);
      if (joined.lost.length) toast.warning(`${joined.lost.join(", ")} went no further`);
      select(null);
      return;
    }
    if (!pins.has(id)) return;
    const ops = takeOutAll(document, pins, pickedAll);
    if ("error" in ops) toast.warning(ops.error); else applyInAll(ops);
  };
  const applyInAll = (ops: Op[]) => { if (document && model && ops.length) applySaying([...ops, ...holdPlaces(document, model, preview(document, ops))]); };
  const removePicked = () => { if (railed) removeItems(picked); else if (inAll) removeInAll(); else if (selected) remove(several.length ? several : [selected]); };
  const inHarnessTab = harness !== null || inAll;
  /** Notes where the Harness tab is left, for coming back to it. */
  const leave = () => { if (inHarnessTab) remember(`${systemId} harness`, { harness: harness?.id ?? null, hview: params.get("hview"), scale: params.get("scale"), selected } satisfies HarnessPlace); };
  const left = () => recall<HarnessPlace>(`${systemId} harness`);
  const openAll = (selection: string | null = null, hview: string | null = null, also = {}) => { leave(); change({ ...also, harness: null, hview, view: "wiring", select: selection }); };
  const openHarness = (id: string, items: string[] = []) => change({
    harness: id, view: null, ...(items.length && ["parts", "notes"].includes(params.get("hview") ?? "") ? { hview: items.every((item) => item.startsWith("b")) ? "layout" : null } : {}), select: items.length ? `${id}/${items.join(",")}` : null });
  const openHarnessTab = () => {
    if (!document) return;
    const to = inHarness(document, selected, left());
    change({ harness: to.harness, hview: to.hview, scale: to.scale, view: to.harness ? null : "wiring", select: to.selected });
  };
  const openSheet = (selection: string | null, also = {}) => { leave(); change({ ...also, harness: null, hview: null, view: null, select: selection }); };
  const open3d = () => { leave(); change({ harness: null, hview: null, view: "3d", select: selectedIn3d(selected) ?? harness?.id ?? null }); };
  const createHarness = (name: string, links: Stretch[], ops: Op[] = []) => {
    if (!document) return;
    const id = nextId("h", usedIds(document));
    copy.apply([...ops, { op: "add-harness", id, name, links }]);
    openHarness(id);
  };
  const pickTool = (next: SheetTool) => { setPlacing(null); setTool(next); };
  const edits = (run: () => void) => () => { if (canEdit) run(); };
  useHotkeys([
    // The harness has tools of its own, on some of the same keys.
    ...(harness || in3d || inAll ? [] : [
      { combo: "v", handler: () => pickTool("select") },
      { combo: "w", handler: edits(() => pickTool("link")) },
      { combo: "b", handler: edits(() => pickTool("mate")) },
      { combo: "e", handler: edits(() => pickTool("export")) },
      { combo: "a", handler: edits(() => setAdding(true)) },
      { combo: "mod+a", handler: () => { if (document) select([...(document.occurrences ?? []), ...(document.connections ?? [])].map((i) => i.id).join(",") || null); } },
    ]),
    { combo: "mod+f", handler: () => setFinding(true) },
    { combo: "f", handler: () => (in3d ? setFit3d : setFit)((n) => n + 1) },
    { combo: "shift+f", handler: () => bringIn(selected) },
    { combo: "mod+z", handler: step(copy.undo) },
    { combo: "mod+shift+z", handler: step(copy.redo) },
    { combo: "delete", handler: removePicked },
    { combo: "backspace", handler: removePicked },
    { combo: "escape", handler: () => {
      setCancelled((n) => n + 1);
      if (pressed.current || holding.current) return;
      if (placing || tool !== "select") pickTool("select");
      // The trace is what the panel shows, over any selection.
      else if (request) follow(null);
      else if (selected) select(null);
    } },
  ]);

  if (!record || !document || !view) {
    return (
      <div className="flex h-app-viewport items-center justify-center text-sm text-muted-foreground">
        {error ? <Alert variant="destructive" className="w-fit"><AlertDescription>{error.message}</AlertDescription></Alert> : <Loader2 className="size-5 animate-spin" aria-label="Loading" />}
      </div>
    );
  }

  const source = { systemId, revision: record.latestRevision?.number ?? null, edited: record.unexportedChanges, unsaved: saving || failure !== null };
  const inParts = harnessTab(params.get("hview")) === "parts";
  const place = (at: Point) => {
    if (!placing) return;
    const taken = sheetItems(document, view);
    const spot = clearSpot(at, { w: 30.48, h: 20.32 }, taken);
    const { id, op } = placeOp(document, placing);
    copy.apply([op, { op: "set-layout", items: { [id]: spot } }]);
    setPlacing(null);
    select(id);
  };
  const layout = (id: string, patch: object) => copy.apply([{ op: "set-layout", items: { [id]: { ...document.layout?.[id], ...patch } } }]);
  /** Goes to something, in the view on screen where it can be seen there; over a trace, which ends. */
  const show = (id: string, over = false) => {
    // One change of the address: two in one tick do not add up.
    const also = over && request ? Object.fromEntries(TRACE_KEYS.map((key) => [key, null])) : {};
    bringIn(id);
    const [first, item] = id.split("/");
    if (in3d && (scene.own.has(first) || item)) { change({ ...also, select: item && !document.harnesses?.some((h) => h.id === first) ? first : id }, true); return; }
    if (document.patches?.some((p) => p.id === id)) { openAll(id, null, also); return; }
    if (!document.harnesses?.some((h) => h.id === first)) {
      if (onSheet || (inAll && pins.has(id))) change({ ...also, select: id }, true); else openSheet(id, also);
      return;
    }
    const laid = item && (view.harnesses.find((h) => h.id === first)?.bundles.some((b) => b.id === item) || item.startsWith("bp"));
    change({ ...also, harness: first, view: null, select: item ? id : null, ...(laid ? { hview: "layout" } : ["parts", "notes"].includes(harnessTab(params.get("hview"))) ? { hview: null } : {}) });
  };
  /** What a problem is about: its net, else the thing itself. */
  const showItems = (items: string[]) => {
    const net = findingTrace(items);
    const subject = net ? null : subjectOf(document, items);
    if (net) follow(net); else if (subject) show(subject, true);
  };
  const newHarness = (links: Stretch[] | null) => { if (links) createHarness(harnessName(document), links); else setCreating(true); };
  const resetRoutes = (ids: string[]) => copy.apply([{ op: "set-layout", items: Object.fromEntries(ids.map((id) => [id, null])) }]);
  const copied = document.harnesses?.find((h) => h.id === copying);
  const body = document.bodies?.find((b) => b.id === selected);
  const placedPatch = in3d ? document.patches?.find((p) => p.id === selected) : undefined;
  const sceneItem = scene.scene?.items.find((i) => i.path === selected);
  const sitsAt = selected ? scene.changes.moved.get(selected) ?? scene.own.get(selected) : undefined;
  const revision = record.latestRevision ? `Revision ${record.latestRevision.number}${record.unexportedChanges ? " · edited" : ""}` : "Not exported";

  return (
    <div className="flex h-app-viewport flex-col bg-background text-foreground" onPointerDownCapture={(event) => { pressed.current = true; leaveField(event.target as Element); }}>
      <header className="flex min-h-12 shrink-0 items-center gap-2 border-b px-3 py-1 max-[640px]:flex-wrap max-[640px]:py-1.5">
        <Button variant="ghost" size="icon-sm" title="Systems" aria-label="Systems" onClick={() => navigate("/?section=systems")}><ArrowLeft /></Button>
        <h1 className="min-w-20 truncate max-[640px]:max-w-40 text-sm font-semibold" title={record.name}>{record.name}</h1>
        <span className="shrink-0 text-xs text-muted-foreground max-[1000px]:hidden">{revision}</span>
        {record.updatedBy && record.updatedBy !== user?.email ? <span className="min-w-0 truncate text-xs text-muted-foreground max-[1200px]:hidden" title={when(record.updatedAt)}>{`Changed by ${record.updatedBy}`}</span> : null}
        <Tabs className="ml-3 shrink-0" value={harness || inAll ? "harness" : in3d ? "3d" : "sheet"} onValueChange={(tab) => {
          if (tab === "harness") openHarnessTab();
          else if (tab === "3d") open3d();
          else openSheet(selectedOnSheet(document, selected));
        }}>
          <StudioTabsList aria-label="View">
            <StudioTabsTrigger value="sheet">Sheet</StudioTabsTrigger>
            <StudioTabsTrigger value="harness">Harness</StudioTabsTrigger>
            <StudioTabsTrigger value="3d">3D</StudioTabsTrigger>
          </StudioTabsList>
        </Tabs>
        <div className="ml-auto flex min-w-0 flex-wrap items-center justify-end gap-1.5 [&>button]:shrink-0">
          <Button variant="outline" size="sm" title={FIND_KEYS} onClick={() => setFinding(true)}><Search /> <span className="max-[1000px]:sr-only">Find</span></Button>
          {error ? (
            <span role="alert" className="flex min-w-0 max-w-full items-center gap-1.5 text-xs text-destructive-text [&>button]:shrink-0">
              <span className="min-w-0 max-w-96 truncate" title={error.message}>{error.message}</span>
              <Button size="xs" variant="outline" onClick={() => void reread()}>Retry</Button>
            </span>
          ) : view.status === "pending" ? <span className="flex items-center gap-1.5 text-xs text-muted-foreground"><Loader2 className="size-3 animate-spin" /> Reading boards</span> : null}
          {failure ? (
            <span role="alert" className="flex min-w-0 max-w-full items-center gap-1.5 text-xs text-destructive-text [&>button]:shrink-0">
              <span className="min-w-0 max-w-96 truncate" title={failure.message}>{`Not saved${waiting > 1 ? ` (${waiting})` : ""}: ${failure.message}`}</span>
              <Button size="xs" variant="outline" className="text-foreground" onClick={copy.retry}>{failure.clash ? "Keep mine" : "Retry"}</Button>
              <Button size="xs" variant="ghost" className="text-foreground" onClick={copy.discard}>{failure.clash ? "Keep theirs" : "Discard"}</Button>
            </span>
          ) : behind ? (
            <span role="alert" className="flex min-w-0 max-w-full items-center gap-1.5 text-xs text-destructive-text [&>button]:shrink-0">
              Out of date
              <Button size="xs" variant="outline" className="text-foreground" onClick={() => void readAgain()}>Retry</Button>
            </span>
          ) : canEdit ? <span className="text-xs text-muted-foreground">{saving ? "Saving…" : "Saved"}</span> : <Badge variant="outline">View only</Badge>}
          {canEdit ? (
            <>
          <Button variant="ghost" size="icon-sm" title={`Undo (${UNDO_KEYS})`} aria-label="Undo" disabled={!canUndo} onClick={step(copy.undo)}><Undo2 /></Button>
          <Button variant="ghost" size="icon-sm" title={`Redo (${REDO_KEYS})`} aria-label="Redo" disabled={!canRedo} onClick={step(copy.redo)}><Redo2 /></Button>
            </>
          ) : null}
          {changes.length > 0 ? (
            <Button variant="secondary" size="sm" onClick={() => setReviewing(true)}><GitPullRequestArrow /> {`Updates ${changes.length}`}</Button>
          ) : null}
          {canEdit ? <Button size="sm" disabled={saving || failure !== null || (record.latestRevision !== null && !record.unexportedChanges)} onClick={() => setExporting(true)}>Export revision</Button> : null}
        </div>
      </header>
      <div className="flex min-h-0 flex-1 stacked:flex-col">
        <div className="flex min-h-0 min-w-0 flex-1 flex-col">
          <div className="relative flex min-h-0 flex-1 flex-col">
          {harness ? (
            <HarnessView document={document} harness={harness} missing={missing} harnesses={view.harnesses} reading={view.status === "pending"} tab={harnessTab(params.get("hview"))}
              onTab={(tab: HarnessTab) => change({ hview: tab === "wiring" ? null : tab, scale: atScale(params) ? "1" : null }, true)}
              toScale={atScale(params)} onToScale={(on) => change({ hview: "layout", scale: on ? "1" : null }, true)} selected={picked} pin={pin} lit={wiresLit} canEdit={canEdit}
              cad={cad} source={source}
              fitRequest={fit} reveal={zoom} cancelled={cancelled} onSelect={pickItems} onPin={pickPin}
              onApply={copy.apply} onFit={() => setFit((n) => n + 1)} onOpen={openHarness} onAll={() => openAll(harness.id, inParts ? "parts" : null)} onHold={onHold} onNew={() => setCreating(true)} occurrences={view.occurrences} />
          ) : inAll && model ? (
            <SystemWiringView tab={inParts ? "parts" : "wiring"} bom={view.bom} reading={view.status === "pending"} source={source} document={document} model={model} pins={pins} harnesses={view.harnesses} selected={pickedAll} lit={allLit} canEdit={canEdit} fitRequest={fit} reveal={zoom} cancelled={cancelled}
              onSelect={(ids) => select(ids.join(",") || null)} onOpen={openHarness} onNew={() => setCreating(true)} onApply={copy.apply} onFit={() => setFit((n) => n + 1)} onHold={onHold}
              onTab={(tab) => {
                if (tab === "wiring" || tab === "parts") { change({ hview: tab === "parts" ? tab : null, select: null }, true); return; }
                const to = document.harnesses?.find((h) => h.id === selected) ?? document.harnesses?.find((h) => h.id === left()?.harness) ?? document.harnesses?.[0];
                if (to) { change({ harness: to.id, view: null, select: null, hview: tab }); }
              }} />
          ) : in3d ? null : (
          <SystemSheet key={systemId} systemId={systemId} name={record.name} revision={revision} document={sheetDocument!} view={view}
            selected={single} several={several} onSelectSeveral={(ids) => select(ids.join(",") || null)} trace={lit} onSelect={select} tool={tool} onTool={setTool} canEdit={canEdit} cancelled={cancelled}
            placing={placing?.name ?? null} onPlace={place} onAdd={() => setAdding(true)}
            onMove={(to) => copy.apply([{ op: "set-layout", items: Object.fromEntries(Object.entries(to).map(([id, at]) => [id, { ...document.layout?.[id], ...at }])) }])}
            onResetRoutes={resetRoutes} onNewHarness={newHarness}
            onConnect={(kind, a, b) => {
              const id = nextId(kind === "mate" ? "m" : "l", usedIds(document));
              copy.apply([{ op: "connect", id, kind, a, b }]);
              select(id);
            }}
            onUnfold={(occ, conn) => {
              const open = sheetDocument!.layout?.[occ]?.unfolded ?? [];
              const unfolded = open.includes(conn) ? open.filter((c) => c !== conn) : [...open, conn];
              if (canEdit) layout(occ, { unfolded }); else setUnfolded({ ...opened, [occ]: unfolded });
            }}
            onSuggestion={(key, take) => {
              const id = nextId("m", usedIds(document));
              copy.apply([take ? { op: "accept-suggestions", keys: [key], ids: [id] } : { op: "dismiss-suggestion", key }]);
              select(take ? id : null);
            }}
            onGroup={(occ, conn, pins, name) => {
              const id = nextId("sp", usedIds(document));
              copy.apply([{ op: "add-subport", id, occ, conn, name, pins }]);
              select(id);
            }}
            onSetSubportPins={(id, pins) => copy.apply([{ op: "set-subport-pins", id, pins }])}
            onExport={(end, name) => {
              const id = nextId("x", usedIds(document));
              copy.apply([{ op: "export", id, name, end }]);
              select(id);
            }}
            onOpen={(id) => {
              const carried = document.harnesses?.find((h) => h.links.some((s) => s.link === id));
              if (carried) { openHarness(carried.id); return; }
              const block = document.occurrences?.find((o) => o.id === id);
              const url = block && sourceUrl(block);
              if (url) navigate(url);
            }}
            onDelete={remove} fitRequest={fit} zoomRequest={zoom} onFit={() => setFit((n) => n + 1)} />
          )}
          {/* A key of its own: the sheet beside it has the system's, and React keeps both on screen when two match. */}
          <Kept key={`3d ${systemId}`} shown={in3d}>{() => (
            <System3d systemId={systemId} document={document} view={view} wires={allLit}
              onItem={(id, wire) => setParams((now) => { const next = withTrace(now, wire ? { start: wireStart(id), through: [] } : null); next.delete("on"); next.set("select", id.split("/").length > 2 ? id.split("/")[0] : id); return next; }, { replace: !wire })} state={scene} below={() => Math.max(0, ...sheetItems(document, view).map((i) => i.y + i.h)) + 20.32} selected={selected} trace={trace} canEdit={canEdit}
              pointing={pointing} onPointing={setPointing} fitRequest={fit3d} onSelect={select}
              // Both at once: two changes of the address in one tick do not add up.
              onPick={(id, start) => setParams((now) => { const next = start === undefined ? new URLSearchParams(now) : withTrace(now, start && { start, through: [] }); next.delete("on"); if (id) next.set("select", id); else next.delete("select"); return next; }, { replace: start === undefined || (start === null && !request) })} onApply={copy.apply} />
          )}</Kept>
          </div>
          <ProblemsPanel of={harness?.name} findings={harnessFindings} canEdit={canEdit} onShow={showItems} onApply={copy.apply} />
        </div>
        <ResizablePanel side="right" storageKey="prism.system.rail" defaultWidth={340} minWidth={280} maxWidth={640} aria-label="Selection"
          // Under the drawing where there is no room beside it.
          className="bg-card stacked:h-[45%] stacked:!w-full stacked:border-l-0 stacked:border-t stacked:[&>[role=separator]]:hidden">
          <div ref={rail} className="min-h-0 flex-1 overflow-y-auto">
            {request ? (
              <TracePanel request={request} patches={document.patches} trace={trace} error={untraced} onSelect={show} onTrace={follow} onClose={() => follow(null)} />
            ) : railed ? (
              <HarnessRail document={document} view={view} model={model!} pins={pins} harness={railed} missing={missing} cad={cad} shapes={shapes} layout={harnessTab(params.get("hview")) === "layout"} selected={picked} pin={pin} canEdit={canEdit} onSelect={pickItems}
                onPin={pickPin} onApply={copy.apply}
                onTrace={(start) => follow({ start, through: [] })} onDelete={removeItems} onOpenLink={(id) => openAll(id)} onOpenHarness={openHarness} onCopyHarness={setCopying}
                onKeepPath={(bundle, keep) => void keepHarnessPath(systemId, railed.id, [bundle], keep).then(() => Promise.all([invalidateServerState(["systems", "cad", systemId]), invalidateServerState(["systems", "cad-harnesses", systemId])]), (failure: Error) => toast.error(failure.message))}
                onDeleteHarness={() => { applySaying([{ op: "remove-harness", id: railed.id }]); if (in3d) select(null); else openAll(); }} />
            ) : inAll && model ? (
              <SystemWiringRail system={record.name} document={document} view={view} model={model} pins={pins} selected={pickedAll} canEdit={canEdit} onSelect={(ids) => select(ids.join(",") || null)} onApply={applyInAll}
                onDelete={removeInAll} onTrace={(start) => follow({ start, through: [] })} onOpen={openHarness} onCopy={setCopying} onSheet={(id) => { bringIn(id); openSheet(id); }} />
            ) : body ? (
              <BodyPanel body={body} document={document} item={sceneItem} canEdit={canEdit} onApply={copy.apply} onDelete={() => remove([body.id])} />
            ) : placedPatch ? (
              <PlacedPatch patch={placedPatch} document={document} canEdit={canEdit} pointing={pointing?.device === placedPatch.id} onPoint={sceneItem?.model ? (on) => setPointing(on ? { device: placedPatch.id, name: placedPatch.name } : null) : undefined} onApply={copy.apply} onOpen={() => openAll(placedPatch.id)} />
            ) : several.length ? (
              <SheetManyPanel document={document} ids={several} canEdit={canEdit} onSelect={select} onApply={copy.apply} onOpenHarness={(id) => openHarness(id)} onNewHarness={newHarness} onDelete={() => remove(several)} />
            ) : (
              <SystemRail record={record} view={view} selected={selected} canEdit={canEdit} onSelect={select}
                onTrace={(start) => follow({ start, through: [] })} onApply={copy.apply} onDelete={(id) => remove([id])} onOpenHarness={(id) => openHarness(id)} onNewHarness={newHarness}
                pointing={pointing && pointing.device === selected ? pointing.name : null} onPoint={in3d && sceneItem?.model ? (name) => setPointing(name === null ? null : { device: selected, name }) : undefined} />
            )}
            {!request && in3d && !railed ? (sitsAt ? (
              <PlaceSection id={selected!} document={document} item={sceneItem} pose={sitsAt} live={scene.changes.moved.has(selected!) ? scene.cad?.link ?? null : null} canEdit={canEdit} onApply={copy.apply} />
            ) : selected ? null : <BodyList document={document} onSelect={select} />) : null}
          </div>
        </ResizablePanel>
      </div>
      <AddPalette open={adding} onOpenChange={setAdding} systemId={systemId} onPick={(item) => { setTool("select"); setPlacing(item); }} />
      <NetPalette open={finding} onOpenChange={setFinding} systemId={systemId} etag={record.etag} document={document} view={view}
        onPick={(start) => follow({ start, through: [] })} onShow={(id) => show(id, true)} />
      <ChangeReview open={reviewing} onOpenChange={setReviewing} changes={changes} canEdit={canEdit}
        onAccept={(change) => copy.apply([change.accept])} onSelect={show} />
      {creating ? <NewHarnessDialog document={document} occurrences={view.occurrences} onOpenChange={setCreating} onCreate={createHarness} /> : null}
      {copied ? (
        <CopyHarnessDialog key={copied.id} document={document} occurrences={view.occurrences} harness={copied} onOpenChange={() => setCopying(null)}
          onCopy={(id, ops, left) => { copy.apply(ops); openHarness(id); if (left.length) toast.warning(`No pin for ${left.join(", ")}`); }} />
      ) : null}
      {exporting ? <ExportDialog record={record} errors={view.findings.filter((f) => f.severity === "error" && !f.accepted)} onShow={showItems} onOpenChange={setExporting} /> : null}
    </div>
  );
}
