import { useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { ArrowRightFromLine, Link2, MousePointer2, Plus, Unplug } from "lucide-react";

import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";

import { BoxMark } from "./box-mark";
import {
  STACK_THROUGH, connectorKey, snap, type ConnectionEnd, type ConnectionKind, type ItemLayout, type Stretch, type SystemDocument, type SystemView,
} from "./api";
import { focusSoon } from "./focus";
import { freeStretches, isCarried } from "./harness/stretches";
import { PartPicker } from "./part-picker";
import { adds, boxOf } from "./select-box";
import { itemsIn } from "./sheet/box-select";
import { moveRun, runAt } from "./sheet/shape";
import {
  annotationAt, dragSheetGeometry, entryAt, geometryItem, geometryWire, isRough, itemAt, nameAt, route, sheetGeometry, sourceAt, type Point, type Port, type SheetGeometry, type Source,
} from "./sheet/geometry";
import { buildRuleIndex, connectorOf, refusal } from "./sheet/rules";
import { FONT, HoverMark, SheetSvg } from "./sheet/sheet-svg";
import { SCH } from "./sheet/theme";
import type { SheetTrace } from "./trace";
import { useSubportPick } from "./sheet/use-subport-pick";
import { useSvgViewport } from "./use-svg-viewport";
import { ZoomButtons } from "./zoom-buttons";

export type SheetTool = "select" | "link" | "mate" | "export";

const TOOLS: { tool: SheetTool; label: string; key: string; icon: typeof Plus }[] = [
  { tool: "select", label: "Select", key: "V", icon: MousePointer2 },
  { tool: "link", label: "Link", key: "W", icon: Link2 },
  { tool: "mate", label: "Mate", key: "B", icon: Unplug },
  { tool: "export", label: "Export", key: "E", icon: ArrowRightFromLine },
];

const MIN_ZOOM = 0.3;
const MAX_ZOOM = 40;
/** Screen pixels a press may wander and still count as a click. */
const CLICK_SLOP = 4;
/** Screen pixels round a pin's end that still grab it, up to one pin pitch on the sheet. */
const GRAB = 12;

/** A wire being drawn. A part not on the sheet yet starts at its board's edge. */
interface Draft { kind: ConnectionKind; from: ConnectionEnd; port: Port }

type Gesture =
  /** On the empty sheet; `selects` with the Select tool. */
  | { kind: "box"; from: Point; moved: boolean; selects: boolean }
  /** `alone` is what is selected instead when it was a click after all; `base` is the sheet when the drag started. */
  | { kind: "move"; origins: Record<string, Point>; movedIds: ReadonlySet<string>; base: SheetGeometry; from: Point; moved: boolean; alone: string | null }
  /** One run of a mate's or link's line; `line` is how it lay when it was taken. */
  | { kind: "run"; id: string; line: Point[]; index: number; from: Point; by: Point; moved: boolean; alone: string | null }
  | { kind: "wire"; from: Point; source: Source; moved: boolean };

/** What moved, by id: a block to a place, or a line through others. */
type Moved = Record<string, Partial<ItemLayout>>;

interface SystemSheetProps {
  systemId: string;
  name: string;
  revision: string;
  document: SystemDocument;
  view: SystemView;
  selected: string | null;
  /** The blocks, mates and links selected together; empty for one. */
  several: string[];
  onSelectSeveral: (ids: string[]) => void;
  /** The net being followed: what is on it is lit, the rest fades. */
  trace: SheetTrace | null;
  onSelect: (id: string | null) => void;
  tool: SheetTool;
  onTool: (tool: SheetTool) => void;
  canEdit: boolean;
  /** What the next click places. */
  placing: string | null;
  onPlace: (at: Point) => void;
  onAdd: () => void;
  onMove: (to: Moved) => void;
  onConnect: (kind: ConnectionKind, a: ConnectionEnd, b: ConnectionEnd) => void;
  onUnfold: (occ: string, conn: string) => void;
  onGroup: (occ: string, conn: string, pins: string[], name: string) => void;
  onSetSubportPins: (id: string, pins: string[]) => void;
  onExport: (end: ConnectionEnd, name: string) => void;
  onOpen: (id: string) => void;
  onDelete: (ids: string[]) => void;
  /** Takes a suggested mate, or never offers it again. */
  onSuggestion: (key: string, take: boolean) => void;
  /** Lets Prism draw these lines again. */
  onResetRoutes: (ids: string[]) => void;
  onNewHarness: (links: Stretch[]) => void;
  /** Bumped to drop whatever is in progress. */
  cancelled: number;
  /** Bumped to fit everything, or to bring the selection into view. */
  fitRequest: number;
  zoomRequest: number;
  onFit: () => void;
}

/** An end's id on the sheet: its sub-port, else `occ/conn`. */
const endKey = (end: ConnectionEnd) => end.subport ?? connectorKey(end.occ, end.conn);
const plainEnd = ({ occ, conn, subport }: ConnectionEnd): ConnectionEnd => ({ occ, conn, ...(subport ? { subport } : {}) });
const EMPTY_TARGETS: readonly { id: string; at: Point }[] = [];
const EMPTY_IDS: string[] = [];
const EMPTY_SET: ReadonlySet<string> = new Set();

/** The system sheet: blocks, mates and links drawn as a KiCad schematic. */
export function SystemSheet(props: SystemSheetProps) {
  const { systemId, document: stored, view, selected, several, onSelect, onSelectSeveral, tool, onTool, canEdit, placing } = props;
  const gesture = useRef<Gesture | null>(null);
  /** Pointer offset from host centre in CSS pixels; derives world `cursor` from current camera so zoom/pan never leave it stale. */
  const [pointer, setPointer] = useState<{ dx: number; dy: number } | null>(null);
  const [dragged, setDragged] = useState<{ to: Moved; /** Worked out already, for a line. */ geometry?: SheetGeometry; /** Base geometry and moved blocks for live block drags. */ base?: SheetGeometry; movedIds?: ReadonlySet<string>; /** The pointer rests. */ settled?: boolean } | null>(null);
  const [box, setBox] = useState<{ from: Point; x: number; y: number; add: boolean } | null>(null);
  const [heldDraft, setDraft] = useState<Draft | null>(null);
  const [partsOf, setPartsOf] = useState<{ occ: string; at: Point } | null>(null);
  const [exporting, setExporting] = useState<{ end: ConnectionEnd; name: string } | null>(null);
  const [menu, setMenu] = useState<{ x: number; y: number; id: string } | null>(null);
  const [said, setSaid] = useState<{ text: string; at: Point } | null>(null);
  // A wire in progress belongs to its tool; dragging one from a pin works in Select.
  const draft = heldDraft && (tool === "select" || tool === heldDraft.kind) ? heldDraft : null;

  const subports = useMemo(() => stored.subports ?? [], [stored.subports]);
  const grouping = useSubportPick(canEdit, subports, selected, onSelect, props.onSetSubportPins);
  const picked = tool === "select" ? grouping.picked : null;

  const document = useMemo(() => (dragged
    ? { ...stored, layout: { ...stored.layout, ...Object.fromEntries(Object.entries(dragged.to).map(([id, at]) => [id, { ...stored.layout?.[id], ...at }])) } }
    : stored), [stored, dragged]);
  const geometry = useMemo(() => (
    dragged?.geometry
    ?? (dragged?.base && dragged.movedIds ? dragSheetGeometry(dragged.base, document, view, dragged.movedIds, dragged.settled) : sheetGeometry(document, view))
  ), [document, view, dragged]);
  const loose = useMemo(() => new Set(freeStretches(stored).map((s) => s.link)), [stored]);
  // On a very large sheet, moved wires are sketched until the pointer rests.
  const sketched = isRough(geometry);
  useEffect(() => {
    if (!sketched || !dragged) return undefined;
    const rest = setTimeout(() => setDragged((d) => (d === dragged ? { ...d, settled: true } : d)), 120);
    return () => clearTimeout(rest);
  }, [sketched, dragged]);

  // Fit when asked, and once when the boards' connectors first arrive; never because a block moved.
  const loaded = view.status === "ready" || view.occurrences.some((o) => o.connectors.length > 0);
  const frameKey = `${props.fitRequest}:${loaded}`;
  const [frame, setFrame] = useState(() => ({ key: frameKey, bounds: geometry.page }));
  if (frame.key !== frameKey) setFrame({ key: frameKey, bounds: geometry.page });
  const { host, size, camera, zoomBy, world, viewBox, pan, panning } = useSvgViewport(frame.bounds, {
    fitRequest: props.fitRequest * 2 + Number(loaded), minZoom: MIN_ZOOM, maxZoom: MAX_ZOOM, fitPadding: 0.97, maxFitZoom: 9, above: canEdit ? 52 : 0, below: 52, onMenu: (event) => openMenu(event),
    place: `${systemId} sheet`, reveal: { request: props.zoomRequest, at: () => {
      const box = selectionBox(geometry, several.length ? several : [selected]);
      return box && { x: box.x - 16, y: box.y - 16, w: box.w + 32, h: box.h + 32 };
    } },
  });
  const cursor: Point | null = pointer && camera
    ? { x: camera.cx + pointer.dx / camera.zoom, y: camera.cy + pointer.dy / camera.zoom }
    : null;
  const pointerFrom = (event: { clientX: number; clientY: number }) => {
    const rect = host.current?.getBoundingClientRect();
    return rect ? { dx: event.clientX - rect.left - rect.width / 2, dy: event.clientY - rect.top - rect.height / 2 } : null;
  };

  useEffect(() => { gesture.current = null; }, [props.cancelled]);
  const [dropped, setDropped] = useState(props.cancelled);
  if (dropped !== props.cancelled) {
    setDropped(props.cancelled);
    setDragged(null);
    setBox(null);
    setDraft(null);
    setPartsOf(null);
    setExporting(null);
    grouping.clear();
  }

  useEffect(() => {
    if (!said) return;
    const timer = setTimeout(() => setSaid(null), 2200);
    return () => clearTimeout(timer);
  }, [said]);

  const ruleIndex = useMemo(() => buildRuleIndex(stored, view.occurrences), [stored, view.occurrences]);
  const rules = useMemo(() => ({ document: stored, occurrences: view.occurrences, index: ruleIndex }), [stored, view.occurrences, ruleIndex]);
  const grab = camera ? Math.min(2.54, Math.max(1.27, GRAB / camera.zoom)) : 1.27;
  const wiring = canEdit && !placing && (tool === "link" || tool === "mate") ? tool : null;
  const drawKind = draft?.kind ?? wiring;
  // While a connector is being chosen, its name picks it as its pin does; otherwise a name moves its block.
  const choosing = canEdit && (tool !== "select" || draft !== null);
  const endAt = (at: Point): Source | null => sourceAt(geometry, at, grab) ?? (choosing ? nameAt(geometry, at) : null);
  const activeCursor = !panning && !box && !dragged ? cursor : null;
  const hover = activeCursor && !placing ? endAt(activeCursor) : null;
  // Until the pointer is over the sheet, what is being placed shows in its middle.
  const ghost = cursor ?? (camera && { x: camera.cx, y: camera.cy });
  const hoverRefusal = hover && drawKind ? refusal(drawKind, hover, draft?.from ?? null, rules) : null;
  const draftFrom = draft?.from ?? null;
  const targets = useMemo(() => (drawKind
    ? endsOf(geometry).filter((e) => refusal(drawKind, e, draftFrom, rules) === null).map((e) => ({ id: endKey(e), at: e.end }))
    : EMPTY_TARGETS), [geometry, drawKind, draftFrom, rules]);

  /** A pair the engine suggests as a mate is one, as are two stack-through connectors; anything else drawn by hand is a link. */
  const kindOf = (a: ConnectionEnd, b: ConnectionEnd): ConnectionKind => {
    const is = (e: ConnectionEnd, f: ConnectionEnd) => e.occ === f.occ && e.conn === f.conn && !f.subport;
    const stacks = (e: ConnectionEnd) => !e.subport && view.occurrences.find((o) => o.id === e.occ)?.connectors.find((c) => c.name === e.conn)?.mount === STACK_THROUGH;
    if (stacks(a) && stacks(b)) return "mate";
    return view.suggestions.some((s) => (is(s.a, a) && is(s.b, b)) || (is(s.a, b) && is(s.b, a))) ? "mate" : "link";
  };

  const finish = (end: ConnectionEnd, at: Point) => {
    if (!draft) return;
    const kind = tool === "select" ? kindOf(draft.from, end) : draft.kind;
    const why = refusal(kind, end, draft.from, rules);
    if (why) {
      setSaid({ text: why, at });
      return;
    }
    // The tool stays for the next one, as in KiCad; Escape puts it away.
    setDraft(null);
    props.onConnect(kind, plainEnd(draft.from), plainEnd(end));
  };

  /** A press with the Link, Mate or Export tool on an end, or on a part picked from a board. */
  const pressEnd = (end: ConnectionEnd, port: Port, at: Point) => {
    if (tool === "export") {
      const taken = stored.exports?.find((x) => endKey(x.end) === endKey(end));
      if (taken) setSaid({ text: `Exported as ${taken.name}`, at });
      else setExporting({ end: plainEnd(end), name: subports.find((s) => s.id === end.subport)?.name ?? end.conn });
      return;
    }
    if (draft) {
      finish(end, at);
      return;
    }
    const kind = tool as ConnectionKind;
    const why = refusal(kind, end, null, rules);
    if (why) setSaid({ text: why, at });
    else setDraft({ kind, from: plainEnd(end), port });
  };

  /** What is selected that can be selected with others. */
  const together = () => (several.length ? several : selected && [...geometry.items, ...geometry.wires].some((i) => i.id === selected) ? [selected] : []);

  const down = (event: ReactPointerEvent<HTMLDivElement>) => {
    const at = world(event);
    if (!at || !camera || (event.target as Element).closest("[data-overlay]")) return;
    setMenu(null);
    setPartsOf(null);
    setExporting(null);
    if (event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    const onSheet = (selects: boolean) => {
      if (event.pointerType === "touch") pan(event.nativeEvent);
      gesture.current = { kind: "box", from: at, moved: false, selects };
    };
    if (placing) {
      props.onPlace({ x: snap(at.x), y: snap(at.y) });
      return;
    }
    const source = endAt(at);
    if (tool !== "select" && canEdit) {
      if (source) {
        pressEnd(source, source, at);
        return;
      }
      const hit = itemAt(geometry, at);
      const block = hit ? geometryItem(geometry, hit) : undefined;
      if (block) {
        if (view.occurrences.find((o) => o.id === block.id)?.kind === "board") setPartsOf({ occ: block.id, at });
        else setSaid({ text: "Pick a connector", at });
        return;
      }
    } else if (grouping.press(geometry, at, { add: event.metaKey || event.ctrlKey, range: event.shiftKey })) {
      return;
    } else {
      grouping.clear();
      const note = annotationAt(geometry, at);
      if (source) {
        onSelect(note ?? endKey(source));
        if (canEdit) gesture.current = { kind: "wire", from: at, source, moved: false };
        return;
      }
      const hit = itemAt(geometry, at);
      if (!hit) {
        onSheet(true);
        return;
      }
      if (adds(event)) {
        const had = together();
        onSelectSeveral(had.includes(hit) ? had.filter((id) => id !== hit) : [...had, hit]);
        return;
      }
      const among = several.includes(hit);
      const name = nameAt(geometry, at);
      const pressed = name ? connectorKey(name.occ, name.conn) : hit;
      if (!among) onSelect(pressed);
      const wire = geometryWire(geometry, hit);
      if (wire && canEdit && !(among && geometry.items.some((i) => several.includes(i.id)))) {
        gesture.current = { kind: "run", id: hit, line: wire.points, index: runAt(wire.points, at).index, from: at, by: { x: 0, y: 0 }, moved: false, alone: among ? hit : null };
        return;
      }
      const blocks = geometry.items.filter((i) => (among ? several.includes(i.id) : i.id === hit));
      const origins = canEdit ? Object.fromEntries(blocks.map((i) => [i.id, { x: i.x, y: i.y }])) : {};
      gesture.current = { kind: "move", origins, movedIds: new Set(Object.keys(origins)), base: geometry, from: at, moved: false, alone: among ? pressed : null };
      return;
    }
    onSheet(false);
  };

  const move = (event: ReactPointerEvent<HTMLDivElement>) => {
    const nextPointer = pointerFrom(event);
    setPointer(nextPointer);
    if (panning) return;
    const at = nextPointer && camera ? { x: camera.cx + nextPointer.dx / camera.zoom, y: camera.cy + nextPointer.dy / camera.zoom } : null;
    if (at && grouping.dragging) grouping.move(geometry, at);
    const g = gesture.current;
    if (!g || !at || !camera) return;
    const [dx, dy] = [at.x - g.from.x, at.y - g.from.y];
    if (!g.moved && Math.hypot(dx, dy) * camera.zoom < CLICK_SLOP) return;
    if (g.kind === "box") {
      g.moved = true;
      // A finger moves the view instead.
      if (!g.selects || event.pointerType === "touch") return;
      const edge = event.currentTarget.getBoundingClientRect();
      setBox({ from: g.from, x: event.clientX - edge.left, y: event.clientY - edge.top, add: adds(event) });
    } else if (g.kind === "move") {
      g.moved = true;
      const present = stored.occurrences ? new Set(stored.occurrences.map((o) => o.id)) : null;
      const to: Moved = {};
      for (const [id, from] of Object.entries(g.origins)) {
        if (!present || present.has(id)) to[id] = { x: snap(from.x + dx), y: snap(from.y + dy) };
      }
      // A line put somewhere goes along when both its blocks do.
      const [one] = Object.keys(to);
      for (const c of one ? stored.connections ?? [] : []) {
        const own = stored.layout?.[c.id]?.route;
        if (own && to[c.a.occ] && to[c.b.occ]) to[c.id] = { route: own.map((v) => ({ ...v, x: v.x + to[one].x! - g.origins[one].x, y: v.y + to[one].y! - g.origins[one].y })) };
      }
      // The sheet only changes when a block reaches the next grid point or the moved set shrinks.
      if (dragged && Object.keys(dragged.to).length === Object.keys(to).length
        && Object.entries(to).every(([id, p]) => dragged.to[id]?.x === p.x && dragged.to[id].y === p.y)) return;
      setDragged({ to, base: g.base, movedIds: g.movedIds });
    } else if (g.kind === "run") {
      g.moved = true;
      const by = { x: snap(dx), y: snap(dy) };
      if (by.x === g.by.x && by.y === g.by.y) return;
      g.by = by;
      if (!by.x && !by.y) { setDragged(null); return; }
      const before = new Map(geometry.wires.map((w) => [w.id, w]));
      for (const route of moveRun(g.line, g.index, by)) {
        const to = { [g.id]: { route } };
        const next = sheetGeometry({ ...stored, layout: { ...stored.layout, [g.id]: { ...stored.layout?.[g.id], route } } }, view);
        // Where it cannot go, or would push another off its place, it stays at the last place it could.
        const fits = next.wires.every((w) => (w.id === g.id ? w.held : (w.held || !before.get(w.id)?.held) && (!w.blocked || before.get(w.id)?.blocked)));
        if (!fits) continue;
        setDragged({ to, geometry: { ...next, page: geometry.page } });
        return;
      }
    } else if (!g.moved) {
      g.moved = true;
      const why = refusal("link", g.source, null, rules);
      if (why) {
        setSaid({ text: why, at });
        gesture.current = null;
      } else setDraft({ kind: "link", from: plainEnd(g.source), port: g.source });
    }
  };

  const up = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) {
      setPointer(pointerFrom(event));
      return;
    }
    const at = world(event);
    grouping.release();
    const g = gesture.current;
    gesture.current = null;
    if (g?.kind === "box" && g.selects && !g.moved) onSelect(null);
    if (g?.kind === "box" && box && at) {
      const had = adds(event) ? together() : [];
      onSelectSeveral([...new Set([...had, ...itemsIn(geometry, boxOf(box.from, at))])]);
    }
    setBox(null);
    if ((g?.kind === "move" || g?.kind === "run") && !g.moved && g.alone) onSelect(g.alone);
    if ((g?.kind === "move" || g?.kind === "run") && dragged) {
      let to = dragged.to;
      if (g.kind === "move" && stored.occurrences) {
        const liveIds = new Set([...stored.occurrences.map((o) => o.id), ...(stored.connections ?? []).map((c) => c.id)]);
        to = Object.fromEntries(Object.entries(to).filter(([id]) => liveIds.has(id)));
      }
      if (Object.keys(to).length) props.onMove(to);
      setDragged(null);
    }
    if (g?.kind === "wire" && g.moved && at) {
      const end = endAt(at);
      if (end) finish(end, at);
      setDraft(null);
    } else if (!g && draft && at && drawKind) {
      // Dragging with the tool, rather than click and click.
      const end = endAt(at);
      if (end && endKey(end) !== endKey(draft.from)) finish(end, at);
    }
  };

  const openMenu = (event: MouseEvent) => {
    const at = world(event);
    const edge = host.current?.getBoundingClientRect();
    if (!at || !edge) return;
    const source = sourceAt(geometry, at, grab);
    const name = nameAt(geometry, at);
    const hit = itemAt(geometry, at);
    const id = annotationAt(geometry, at) ?? (source ? endKey(source) : name && !several.includes(hit ?? "") ? connectorKey(name.occ, name.conn) : hit);
    if (!id) return;
    if (!several.includes(id)) onSelect(id);
    if (!menuActions(id, props, setExporting).length) return;
    setMenu({ x: event.clientX - edge.left, y: event.clientY - edge.top, id });
  };

  const screenAt = (p: Point) => (camera
    ? { left: (p.x - camera.cx) * camera.zoom + size.w / 2, top: (p.y - camera.cy) * camera.zoom + size.h / 2 }
    : { left: 0, top: 0 });
  const reason = hoverRefusal && draft && cursor ? { text: hoverRefusal, at: cursor } : said;

  const drawn = useMemo(() => (box && camera
    ? boxOf(box.from, { x: camera.cx + (box.x - size.w / 2) / camera.zoom, y: camera.cy + (box.y - size.h / 2) / camera.zoom }) : null), [box, camera, size.w, size.h]);
  const boxed = useMemo(() => (drawn ? itemsIn(geometry, drawn) : EMPTY_IDS), [geometry, drawn]);
  const clearSeveral = Boolean(box && !box.add);
  const marked = useMemo(() => {
    if (!boxed.length && (clearSeveral || !several.length)) return EMPTY_SET;
    return new Set([...(clearSeveral ? [] : several), ...boxed]);
  }, [clearSeveral, several, boxed]);
  const pickedProp = useMemo(
    () => (picked ? { key: connectorKey(picked.occ, picked.conn), pins: new Set(picked.pins) } : null),
    [picked],
  );

  // Single hit test per pointer position for both wire-run cursor and hover mark.
  const hit = activeCursor && tool === "select" && !placing && !hover && !draft ? itemAt(geometry, activeCursor) : null;
  // Which way the line under the pointer can be moved.
  const over = canEdit && hit ? geometryWire(geometry, hit) : undefined;
  const runCursor = dragged?.geometry ? "grabbing" : over && (runAt(over.points, activeCursor!).across ? "ns-resize" : "ew-resize");

  const resting = tool === "select" && !placing && !draft && activeCursor !== null
    && (!hover || !annotationAt(geometry, activeCursor)) && !entryAt(geometry, activeCursor);
  const name = resting ? hover ?? nameAt(geometry, activeCursor) : null;
  /** What a press would select. */
  const under = resting ? (name ? connectorKey(name.occ, name.conn) : hit) : null;

  const drawing = draft && cursor ? {
    points: route(draft.port, hover ?? { end: cursor, side: cursor.x >= draft.port.end.x ? "left" : "right" }),
    ok: Boolean(hover && !hoverRefusal),
  } : null;

  return (
    <div ref={host} role="application" aria-label="Sheet" data-testid="system-sheet"
      className="relative min-h-0 min-w-0 flex-1 touch-none overflow-hidden bg-muted outline-none"
      style={{ cursor: panning ? "grabbing" : placing || tool !== "select" ? "crosshair" : hover && canEdit ? "crosshair" : runCursor ?? "default" }}
      // The second press of a double-click would select text beside the sheet.
      onMouseDown={(event) => { if (event.detail > 1 && !(event.target as Element).closest("[data-overlay]")) event.preventDefault(); }}
      onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerLeave={() => setPointer(null)}
      onPointerCancel={() => { gesture.current = null; grouping.release(); setBox(null); setDragged(null); setDraft(null); }}
      onDoubleClick={(event) => {
        const at = world(event);
        if (!at || tool !== "select" || placing || (event.target as Element).closest("[data-overlay]")) return;
        const source = sourceAt(geometry, at, grab);
        const named = source ?? nameAt(geometry, at);
        if (named) { props.onUnfold(named.occ, named.conn); return; }
        const id = itemAt(geometry, at);
        const carried = isCarried(document, id ?? "");
        if (carried || (id && geometryItem(geometry, id))) props.onOpen(id!);
      }}>
      <svg width="100%" height="100%" viewBox={viewBox} className="block">
        <SheetSvg geometry={geometry} title={props.name} revision={props.revision} loose={loose} selected={box && !box.add ? null : selected} several={marked} trace={props.trace}
          hot={hover ? endKey(hover) : draft ? endKey(draft.from) : null} drawing={drawing} targets={targets}
          picked={pickedProp} />
        {under ? <HoverMark geometry={geometry} id={under} /> : null}
        {drawn && camera ? <BoxMark box={drawn} zoom={camera.zoom} count={boxed.length} /> : null}
        {placing && ghost ? <PlaceGhost at={ghost} label={placing} /> : null}
      </svg>

      {canEdit ? <div data-overlay className="absolute left-3 top-3 flex gap-1 rounded-lg border bg-card p-1 shadow-sm" role="toolbar" aria-label="Tools">
        {TOOLS.map(({ tool: t, label, key, icon: Icon }) => (
          <Button key={t} size="sm" variant={tool === t && !placing ? "default" : "ghost"} title={key} aria-pressed={tool === t}
            onClick={() => { setDraft(null); onTool(t); }}>
            <Icon /> {label}
          </Button>
        ))}
        <Button size="sm" variant={placing ? "default" : "ghost"} title="A" onClick={props.onAdd}><Plus /> Add</Button>
      </div> : null}
      <ZoomButtons onZoom={zoomBy} onFit={props.onFit} onSelectAll={geometry.items.length ? () => onSelectSeveral([...geometry.items, ...geometry.wires].map((i) => i.id)) : undefined} />

      {view.occurrences.length === 0 && canEdit && !placing ? (
        <div data-overlay className="absolute inset-0 m-auto h-fit w-fit">
          <Button onClick={props.onAdd}><Plus /> Add</Button>
        </div>
      ) : null}
      {reason ? (
        <div role="status" className="pointer-events-none absolute z-10 rounded-md bg-foreground px-2 py-1 text-xs text-background shadow-md"
          style={{ left: Math.min(screenAt(reason.at).left + 14, size.w - 220), top: screenAt(reason.at).top + 14 }}>
          {reason.text}
        </div>
      ) : null}
      {picked && !grouping.dragging && canEdit ? (
        <NameBox key={picked.pins.join()} label="Sub-port" action={`Group ${picked.pins.length}`} initial="" at={screenAt(rowEnd(geometry, picked))} size={size}
          onClose={grouping.clear} onSubmit={(name) => { grouping.clear(); props.onGroup(picked.occ, picked.conn, picked.pins, name); }} />
      ) : null}
      {exporting ? (
        <NameBox key={endKey(exporting.end)} label="Export name" action="Export" initial={exporting.name} size={size} focus
          at={screenAt(endsOf(geometry).find((e) => endKey(e) === endKey(exporting.end))?.end ?? cursor ?? { x: 0, y: 0 })}
          onClose={() => setExporting(null)}
          onSubmit={(name) => { setExporting(null); onTool("select"); props.onExport(exporting.end, name); }} />
      ) : null}
      {partsOf ? (
        <PartPicker systemId={systemId} occ={partsOf.occ} at={screenAt(partsOf.at)} size={size}
          connectors={view.occurrences.find((o) => o.id === partsOf.occ)?.connectors ?? []} onClose={() => setPartsOf(null)}
          onPick={(conn) => {
            setPartsOf(null);
            const end = { occ: partsOf.occ, conn };
            const drawn = endsOf(geometry).find((e) => endKey(e) === endKey(end));
            pressEnd(end, drawn ?? { end: { x: snap(partsOf.at.x), y: snap(partsOf.at.y) }, side: "right" }, partsOf.at);
          }} />
      ) : null}
      {menu ? (
        <DropdownMenu open onOpenChange={(open) => { if (!open) setMenu(null); }}>
          <DropdownMenuTrigger asChild><span data-overlay className="absolute size-0" style={{ left: menu.x, top: menu.y }} /></DropdownMenuTrigger>
          {/* A press in it reaches the sheet through React, though it is drawn elsewhere. */}
          <DropdownMenuContent data-overlay align="start">
            {menuActions(menu.id, props, setExporting).map((a) => (
              <DropdownMenuItem key={a.label} variant={a.destructive ? "destructive" : "default"} onSelect={a.run}>{a.label}</DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      ) : null}
    </div>
  );
}

interface MenuAction { label: string; destructive?: boolean; run: () => void }

function menuActions(id: string, props: SystemSheetProps, exportEnd: (e: { end: ConnectionEnd; name: string }) => void): MenuAction[] {
  const { document, canEdit, several, view: { occurrences } } = props;
  const all = several.includes(id) ? several : [id];
  const placed = canEdit ? all.filter((x) => document.layout?.[x]?.route) : [];
  const reset = placed.length ? [{ label: placed.length > 1 ? `Reset ${placed.length} routes` : "Reset route", run: () => props.onResetRoutes(placed) }] : [];
  const free = canEdit ? freeStretches(document).filter((s) => all.includes(s.link)) : [];
  const harness = free.length ? [{ label: "Create harness", run: () => props.onNewHarness(free) }] : [];
  if (several.includes(id)) return canEdit ? [...harness, ...reset, { label: `Delete ${several.length}`, destructive: true, run: () => props.onDelete(several) }] : [];
  const connector = connectorOf(id);
  const subport = document.subports?.find((s) => s.id === id);
  const occurrence = document.occurrences?.find((o) => o.id === id);
  const actions: MenuAction[] = [];
  if (occurrence && occurrence.kind !== "device") actions.push({ label: "Open", run: () => props.onOpen(id) });
  if (connector && occurrences.find((o) => o.id === connector.occ)?.connectors.find((c) => c.name === connector.conn)?.pins.length) {
    const open = document.layout?.[connector.occ]?.unfolded?.includes(connector.conn);
    actions.push({ label: open ? "Hide pins" : "Show pins", run: () => props.onUnfold(connector.occ, connector.conn) });
  }
  if (!canEdit) return actions;
  if (id.startsWith("sug:")) return [{ label: "Accept", run: () => props.onSuggestion(id, true) }, { label: "Dismiss", run: () => props.onSuggestion(id, false) }];
  const end = connector ?? (subport && { occ: subport.occ, conn: subport.conn, subport: subport.id });
  if (end && !document.exports?.some((x) => endKey(x.end) === id)) {
    actions.push({ label: "Export", run: () => exportEnd({ end, name: subport?.name ?? end.conn }) });
  }
  actions.push(...harness, ...reset);
  if (!connector) actions.push({ label: "Delete", destructive: true, run: () => props.onDelete([id]) });
  return actions;
}

/** Every end a wire can take: connector pins, and sub-ports. */
function endsOf(geometry: SheetGeometry): Source[] {
  return [
    ...geometry.items.flatMap((i) => i.pins.map((p) => ({ occ: p.occ, conn: p.conn, end: p.end, side: p.side }))),
    ...geometry.groups.map((g) => ({ occ: g.occ, conn: g.conn, subport: g.id, end: g.tip, side: g.side })),
  ];
}

function selectionBox(geometry: SheetGeometry, ids: (string | null)[]) {
  const boxes = ids.flatMap((id) => boxAround(geometry, id) ?? []);
  if (!boxes.length) return null;
  const [x, y] = [Math.min(...boxes.map((b) => b.x)), Math.min(...boxes.map((b) => b.y))];
  return { x, y, w: Math.max(...boxes.map((b) => b.x + b.w)) - x, h: Math.max(...boxes.map((b) => b.y + b.h)) - y };
}

function boxAround(geometry: SheetGeometry, id: string | null) {
  const item = geometry.items.find((i) => i.id === id || i.pins.some((p) => connectorKey(p.occ, p.conn) === id));
  if (item) return item;
  const wire = geometry.wires.find((w) => w.id === id) ?? geometry.ghosts.find((g) => g.key === id);
  const group = geometry.groups.find((g) => g.id === id);
  const label = geometry.labels.find((l) => l.id === id);
  const points = wire?.points ?? (group ? [group.at, group.tip] : label ? [label.at] : []);
  if (!points.length) return null;
  const [x, y] = [Math.min(...points.map((p) => p.x)), Math.min(...points.map((p) => p.y))];
  return { x, y, w: Math.max(...points.map((p) => p.x)) - x, h: Math.max(...points.map((p) => p.y)) - y };
}

/** Beside the first picked pin, past the connector's labels. */
function rowEnd(geometry: SheetGeometry, picked: { occ: string; conn: string; pins: string[] }): Point {
  const bus = geometry.buses.find((b) => b.occ === picked.occ && b.conn === picked.conn);
  const row = bus?.entries.find((e) => e.pin === picked.pins[0]);
  if (!bus || !row) return { x: 0, y: 0 };
  const ends = bus.entries.map((e) => e.outer);
  return { x: bus.side === "right" ? Math.max(...ends) + 1.5 : Math.min(...ends) - 1.5, y: row.y };
}

function NameBox({ label, action, initial, at, size, focus = false, onSubmit, onClose }: {
  label: string; action: string; initial: string; at: { left: number; top: number }; size: { w: number; h: number }; focus?: boolean;
  onSubmit: (name: string) => void; onClose: () => void;
}) {
  const [name, setName] = useState(initial);
  const submit = () => { if (name.trim()) onSubmit(name.trim()); };
  return (
    <div data-overlay className="absolute z-10 flex w-64 gap-1.5 rounded-lg border bg-popover p-1.5 shadow-md"
      style={{ left: Math.max(8, Math.min(at.left + 8, size.w - 264)), top: Math.max(8, Math.min(at.top - 18, size.h - 48)) }}>
      <Input ref={focus ? focusSoon : undefined} className="h-7" aria-label={label} placeholder={label} value={name} maxLength={120}
        onChange={(event) => setName(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Escape") onClose();
          if (event.key === "Enter") submit();
        }} />
      <Button size="sm" disabled={!name.trim()} onClick={submit}>{action}</Button>
    </div>
  );
}

function PlaceGhost({ at, label }: { at: Point; label: string }) {
  return (
    <g pointerEvents="none">
      <rect x={snap(at.x)} y={snap(at.y)} width={30.48} height={20.32} fill={SCH.componentBody} fillOpacity={0.6} stroke={SCH.outline}
        strokeWidth={0.25} strokeDasharray="1 0.6" />
      <text x={snap(at.x)} y={snap(at.y) - 0.8} fontSize={1.6} fontFamily={FONT} fill={SCH.name}>{label}</text>
    </g>
  );
}
