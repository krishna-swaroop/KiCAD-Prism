import { useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { useCommittedRef } from "@/hooks/use-committed-ref";

import { connectorKey, listParts, traceId, type ConnectionEnd, type SystemPart, type SystemRecord, type SystemView, type ViewConnector } from "./api";
import { blockAt, plusAt, portAt, type Source } from "./sheet/blocks";
import { useItemDrag, type ItemGesture } from "./sheet/use-item-drag";
import {
  annotationAt, itemAt, pinAt, resizeAt, route, sheetGeometry, snap, type Point, type SheetGeometry, type SheetPin, type Side,
  type WireLayout,
} from "./sheet/geometry";
import { SheetSvg } from "./sheet/sheet-svg";
import { pinKey, useHarnessLink } from "./sheet/use-harness-link";
import { useSubportPick } from "./sheet/use-subport-pick";
import { useWireReshape, type WireGesture } from "./sheet/use-wire-reshape";
import { SCH } from "./sheet/theme";

export type SheetTool = "select" | "mate" | "harness" | "unfold" | "export" | "add";

interface Camera {
  cx: number;
  cy: number;
  /** Screen pixels per sheet millimetre. */
  zoom: number;
}

const ZOOM_SPEED = 0.005;
const MIN_ZOOM = 0.3;
const MAX_ZOOM = 80;
/** Screen pixels a press may wander and still count as a click. */
const CLICK_SLOP = 4;

type Gesture =
  | { kind: "pan"; from: Point; camera: Camera; moved: boolean }
  | ItemGesture
  | WireGesture;

export interface FindTarget {
  label: string;
  detail: string;
  /** The item to select. */
  id: string;
}

interface SystemSheetProps {
  record: SystemRecord;
  view: SystemView | undefined;
  selected: string | null;
  onSelect: (id: string | null) => void;
  tool: SheetTool;
  canEdit: boolean;
  /** While the Add tool holds a pick, a click places it here (millimetres). */
  onPlace: ((at: Point) => void) | null;
  onMove: (id: string, at: Point) => void;
  /** A harness block or package sheet resized, or with null set back to the size its ports need. */
  onResize: (id: string, size: { w: number; h: number } | null) => void;
  /** Store a mate's drawn shape (cosmetic), or with null go back to the drawn default. */
  onReshape: (id: string, shape: WireLayout | null) => void;
  onMate: (a: SheetPin, b: SheetPin) => void;
  /** A new harness block at `at` (D-H1). */
  onAddHarness: (at: Point) => void;
  /** A new port on one side of a harness block. */
  onAddPort: (harness: string, side: Side) => void;
  /** Bind a harness port to a connector, sub-port or export. */
  onBind: (harness: string, end: string, source: Source) => void;
  /** Open a harness in the designer. */
  onOpenHarness: (id: string) => void;
  /** Unfold a connector into a bus, or fold it again. */
  onUnfold: (occ: string, conn: string) => void;
  /** Store picked pins as a sub-port; true when it was stored. */
  onGroup: (occ: string, conn: string, pins: string[], name: string) => Promise<boolean>;
  /** Set a selected sub-port's pins. */
  onSetSubportPins: (id: string, pins: string[]) => void;
  /** Export a connector or sub-port under a name; true when it was stored. */
  onExport: (end: ConnectionEnd, name: string) => Promise<boolean>;
  findOpen: boolean;
  onFindOpenChange: (open: boolean) => void;
  /** Bumped to ask for zoom-to-fit (Home). */
  fitRequest: number;
}

function findTargets(view: SystemView | undefined): FindTarget[] {
  if (!view) return [];
  const names = new Map(view.occurrences.map((o) => [o.id, o.name]));
  return [
    ...view.occurrences.map((o) => ({ label: o.name, detail: o.id, id: o.id })),
    ...view.occurrences.flatMap((o) => o.connectors.map((c) => ({ label: `${o.name} / ${c.name}`, detail: c.part?.mpn ?? c.mpn ?? "", id: o.id }))),
    ...view.connections.map((c) => ({
      label: c.id, detail: `${names.get(c.a.occ) ?? c.a.occ} / ${c.a.conn} ↔ ${names.get(c.b.occ) ?? c.b.occ} / ${c.b.conn}`, id: c.id,
    })),
    ...view.findings.flatMap((f) => (f.items[0] ? [{ label: f.message, detail: f.code, id: f.items[0] }] : [])),
    ...signalTargets(view),
  ];
}

/** One trace target per board net on a connector, and per named pin with no net. */
export function signalTargets(view: SystemView): FindTarget[] {
  const out: FindTarget[] = [];
  for (const o of view.occurrences) {
    const seen = new Set<string>();
    for (const c of o.connectors) {
      for (const p of c.pins) {
        const label = p.net ?? p.name;
        if (!label || seen.has(label) || label.toLowerCase().startsWith("unconnected-")) continue;
        if (p.net) seen.add(label);
        out.push({ label, detail: `${o.name} / ${c.name} / ${p.number}`, id: traceId(o.id, c.name, p.number) });
      }
    }
  }
  return out;
}

/** The system sheet (D34): KiCad-style symbols and sheets, b2b wires, markers; pan, zoom, tools, Find. */
export function SystemSheet(props: SystemSheetProps) {
  const { record, view, selected, onSelect, tool, canEdit, onPlace, onMove, onResize, onReshape, onMate, onAddHarness, onAddPort, onBind, onOpenHarness, onUnfold, onGroup, onSetSubportPins, onExport, findOpen,
    onFindOpenChange, fitRequest } = props;
  const host = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  // The camera the user moved to, for this fit request; until then (and after Home) the sheet is fitted.
  const [moved, setMoved] = useState<{ camera: Camera; fit: number } | null>(null);
  const gesture = useRef<Gesture | null>(null);
  const items = useItemDrag(record.revision, CLICK_SLOP, onMove, onResize);
  const wires = useWireReshape(record.revision, onReshape);
  const [heldPin, setMateFrom] = useState<SheetPin | null>(null);
  // A wire in progress belongs to its tool (Mate, or Harness from a source or port); switching tools drops it.
  const mateFrom = tool === "mate" ? heldPin : null;
  const harness = useHarnessLink(tool === "harness", canEdit, onBind, onAddHarness);
  const [cursor, setCursor] = useState<Point | null>(null);
  // Pins picked to group (Select tool), and the end the Export tool is naming; each belongs to its tool.
  const subports = useMemo(() => record.document.subports ?? [], [record.document.subports]);
  const grouping = useSubportPick(canEdit, subports, selected, onSelect, onSetSubportPins);
  const picked = tool === "select" ? grouping.picked : null;
  const [heldExport, setExporting] = useState<{ end: ConnectionEnd; name: string } | null>(null);
  const exporting = tool === "export" ? heldExport : null;
  // The board whose other parts the Export tool lists (D35: a part an export names becomes a connector).
  const [heldPartsOf, setPartsOf] = useState<string | null>(null);
  const partsOf = tool === "export" && !exporting ? heldPartsOf : null;

  const shaped = items.apply(wires.apply(record.document.layout));
  const document = useMemo(
    () => (shaped === record.document.layout ? record.document : { ...record.document, layout: shaped }),
    [record.document, shaped],
  );
  // A selected connector or sub-port, and the connector being picked, draw open for now.
  const openKey = (() => {
    const sp = subports.find((s) => s.id === selected);
    if (sp) return connectorKey(sp.occ, sp.conn);
    return selected && view?.occurrences.some((o) => o.connectors.some((c) => connectorKey(o.id, c.name) === selected)) ? selected : null;
  })();
  const pickKey = picked ? connectorKey(picked.occ, picked.conn) : null;
  const geometry = useMemo(
    () => sheetGeometry(document, view, { open: new Set([openKey, pickKey].filter((k): k is string => k !== null)) }),
    [document, view, openKey, pickKey],
  );

  useEffect(() => {
    const element = host.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => setSize({ w: entry.contentRect.width, h: entry.contentRect.height }));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const fitted: Camera | null = size.w > 0 && size.h > 0
    ? { cx: geometry.page.w / 2, cy: geometry.page.h / 2, zoom: Math.min(size.w / geometry.page.w, size.h / geometry.page.h) * 0.95 }
    : null;
  const camera = moved && moved.fit === fitRequest ? moved.camera : fitted;
  const setCamera = (value: Camera) => setMoved({ camera: value, fit: fitRequest });

  const world = (event: { clientX: number; clientY: number }, cam = camera): Point | null => {
    const box = host.current?.getBoundingClientRect();
    if (!box || !cam) return null;
    return { x: cam.cx + (event.clientX - box.left - box.width / 2) / cam.zoom, y: cam.cy + (event.clientY - box.top - box.height / 2) / cam.zoom };
  };

  // The wheel zooms about the cursor, as the schematic tab does. React's onWheel is passive, so bind it here.
  // Updates are functional so fast wheel events each build on the last; the fitted camera comes from a ref.
  const fallback = useCommittedRef({ fitted, fitRequest });
  useEffect(() => {
    const element = host.current;
    if (!element) return;
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      const box = element.getBoundingClientRect();
      const { fitted: base, fitRequest: fit } = fallback.current;
      setMoved((prev) => {
        const cam = prev && prev.fit === fit ? prev.camera : base;
        if (!cam) return prev;
        const dy = Math.sign(event.deltaY) * Math.min(24, Math.abs(event.deltaMode === 1 ? event.deltaY * 8 : event.deltaY));
        const zoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, cam.zoom * Math.exp(-dy * ZOOM_SPEED)));
        const sx = event.clientX - box.left - box.width / 2;
        const sy = event.clientY - box.top - box.height / 2;
        const wx = cam.cx + sx / cam.zoom;
        const wy = cam.cy + sy / cam.zoom;
        return { camera: { zoom, cx: wx - sx / zoom, cy: wy - sy / zoom }, fit };
      });
    };
    element.addEventListener("wheel", onWheel, { passive: false });
    return () => element.removeEventListener("wheel", onWheel);
  }, [fallback]);

  const down = (event: ReactPointerEvent<HTMLDivElement>) => {
    const at = world(event);
    if (!at || !camera) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    const screen = { x: event.clientX, y: event.clientY };
    if (event.button !== 0) {
      gesture.current = { kind: "pan", from: screen, camera, moved: true };
      return;
    }
    if (tool === "add" && onPlace) {
      onPlace({ x: snap(at.x), y: snap(at.y) });
      return;
    }
    const plus = canEdit && (tool === "select" || tool === "harness") ? plusAt(geometry.blocks, at) : null;
    if (plus) {
      onAddPort(plus.harness, plus.side);
      return;
    }
    if (tool === "unfold" && canEdit) {
      const pin = pinAt(geometry, at);
      if (pin) {
        onUnfold(pin.occ, pin.conn);
        return;
      }
    }
    if (tool === "export" && canEdit) {
      const target = exportTargetAt(geometry, record.document, view, at);
      if (target) {
        if ("board" in target) setPartsOf(target.board);
        else setExporting(target);
        return;
      }
    }
    if (harness.press(geometry, at)) return;
    if (tool === "mate") {
      const pin = pinAt(geometry, at);
      if (mateFrom) {
        if (pin && !(pin.occ === mateFrom.occ && pin.conn === mateFrom.conn) && pin.mount !== "cable") onMate(mateFrom, pin);
        setMateFrom(null);
        return;
      }
      // B2B never starts from a cable connector (D32).
      if (pin && pin.mount !== "cable" && canEdit) {
        setMateFrom(pin);
        return;
      }
    }
    if (tool === "select" && grouping.press(geometry, at, { add: event.metaKey || event.ctrlKey, range: event.shiftKey })) {
      gesture.current = null;
      return;
    }
    if (tool === "select") {
      grouping.clear();
      const port = portAt(geometry.blocks, at);
      if (port) {
        onSelect(`${port.harness}/${port.end}`);
        gesture.current = { kind: "pan", from: screen, camera, moved: true };
        return;
      }
      const annotation = annotationAt(geometry, at);
      const pin = annotation ? null : pinAt(geometry, at);
      if (annotation || pin) {
        onSelect(annotation ?? connectorKey(pin!.occ, pin!.conn));
        gesture.current = { kind: "pan", from: screen, camera, moved: true };
        return;
      }
    }
    const resizing = tool === "select" && canEdit ? items.resizeAt(geometry, at) : null;
    if (resizing) {
      onSelect(resizing.id);
      gesture.current = resizing;
      return;
    }
    const reshaping = tool === "select" && canEdit ? wires.start(geometry, at) : null;
    if (reshaping) {
      onSelect(reshaping.id);
      gesture.current = reshaping;
      return;
    }
    const hit = tool === "select" ? itemAt(geometry, at) : null;
    const item = hit ? geometry.items.find((i) => i.id === hit) ?? geometry.blocks.find((b) => b.id === hit) : undefined;
    if (hit) onSelect(hit);
    gesture.current = item && canEdit
      ? { kind: "move", id: item.id, from: at, origin: { x: item.x, y: item.y }, moved: false }
      : { kind: "pan", from: screen, camera, moved: false };
  };

  const move = (event: ReactPointerEvent<HTMLDivElement>) => {
    const at = world(event);
    setCursor(at);
    if (at && grouping.dragging) grouping.move(geometry, at);
    const g = gesture.current;
    if (!g) return;
    if (g.kind === "pan") {
      const dx = event.clientX - g.from.x;
      const dy = event.clientY - g.from.y;
      if (!g.moved && Math.hypot(dx, dy) < CLICK_SLOP) return;
      g.moved = true;
      setCamera({ ...g.camera, cx: g.camera.cx - dx / g.camera.zoom, cy: g.camera.cy - dy / g.camera.zoom });
    } else if (g.kind === "wire" && at && camera) {
      if (g.moved || Math.hypot(at.x - g.from.x, at.y - g.from.y) * camera.zoom >= CLICK_SLOP) wires.drag(g, at);
    } else if ((g.kind === "move" || g.kind === "resize") && at && camera) {
      items.drag(g, at, camera.zoom);
    }
  };

  const up = (event: ReactPointerEvent<HTMLDivElement>) => {
    // Mate or link by dragging from one end to the other, as well as click, click.
    const at = world(event);
    const target = mateFrom && at ? pinAt(geometry, at) : null;
    if (target && mateFrom && !(target.occ === mateFrom.occ && target.conn === mateFrom.conn) && target.mount !== "cable") {
      onMate(mateFrom, target);
      setMateFrom(null);
    }
    if (at) harness.release(geometry, at);
    grouping.release();
    const g = gesture.current;
    gesture.current = null;
    if (!g) return;
    if (g.kind === "pan" && !g.moved && tool === "select") {
      onSelect(null);
      grouping.clear();
    }
    if (g.kind === "move" || g.kind === "resize") items.finish(g, geometry);
    if (g.kind === "wire") wires.finish(g);
  };

  const linking = harness.hover(geometry, cursor);
  const hotPin = (tool === "mate" || tool === "unfold" || tool === "export") && cursor ? pinAt(geometry, cursor) : null;
  const held = mateFrom ?? linking.start;
  const hot = hotPin ?? linking.target;
  const drawing = held && cursor
    ? route(held, { end: hot?.end ?? cursor, side: hot?.side ?? (cursor.x >= held.end.x ? "left" : "right") })
    : null;
  const viewBox = camera && size.w > 0
    ? `${camera.cx - size.w / 2 / camera.zoom} ${camera.cy - size.h / 2 / camera.zoom} ${size.w / camera.zoom} ${size.h / camera.zoom}`
    : `0 0 ${geometry.page.w} ${geometry.page.h}`;

  return (
    <div
      ref={host}
      role="application"
      aria-label="Sheet"
      className="relative min-h-0 min-w-0 flex-1 touch-none overflow-hidden outline-none"
      style={{ background: SCH.background, cursor: tool !== "select" ? "crosshair" : canEdit && cursor && resizeAt(geometry, cursor) ? "nwse-resize" : "default" }}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onDoubleClick={(event) => {
        const at = world(event);
        if (!at || tool !== "select") return;
        if (canEdit && items.reset(geometry, at)) return;
        const block = blockAt(geometry.blocks, at);
        if (block) onOpenHarness(block.id);
        else if (canEdit) wires.reset(geometry, record.document.layout, at);
      }}
      onPointerCancel={() => { gesture.current = null; }}
      onPointerLeave={() => setCursor(null)}
      onContextMenu={(event) => event.preventDefault()}
      data-testid="system-sheet"
    >
      <svg width="100%" height="100%" viewBox={viewBox} preserveAspectRatio="xMidYMid meet" className="block">
        <SheetSvg geometry={geometry} title={record.name} revision={`rev ${record.revision}`} selected={selected}
          hotPin={pinKey(hotPin) ?? pinKey(mateFrom) ?? linking.hotPin}
          hotPort={linking.hotPort}
          editable={canEdit}
          drawing={drawing}
          picked={picked ? { key: connectorKey(picked.occ, picked.conn), pins: new Set(picked.pins) } : null} />
        {tool === "add" && onPlace && cursor ? <PlaceGhost at={cursor} /> : null}
      </svg>
      {picked && !grouping.dragging && camera ? (
        <NameBox key={connectorKey(picked.occ, picked.conn)} label="Sub-port" action={String(picked.pins.length)}
          initial="" at={pickedAnchor(geometry, picked, camera, size)} onClose={grouping.clear}
          onSubmit={async (name) => {
            if (await onGroup(picked.occ, picked.conn, picked.pins, name)) grouping.clear();
          }} />
      ) : null}
      {exporting ? (
        <NameBox key={`${connectorKey(exporting.end.occ, exporting.end.conn)}/${exporting.end.subport ?? ""}`} label="Export"
          action="Export" initial={exporting.name} onClose={() => setExporting(null)}
          onSubmit={async (name) => {
            if (await onExport(exporting.end, name)) setExporting(null);
          }} />
      ) : null}
      {partsOf ? (
        <PartBox key={partsOf} systemId={record.id} occ={partsOf}
          connectors={view?.occurrences.find((o) => o.id === partsOf)?.connectors ?? []}
          exported={exportedConns(record.document.exports ?? [], partsOf)}
          onClose={() => setPartsOf(null)}
          onPick={(reference) => {
            setPartsOf(null);
            setExporting({ end: { occ: partsOf, conn: reference }, name: reference });
          }} />
      ) : null}
      {findOpen ? (
        <FindBox
          targets={findTargets(view)}
          onClose={() => onFindOpenChange(false)}
          onPick={(id) => {
            onSelect(id);
            onFindOpenChange(false);
            const item = geometry.items.find((i) => i.id === id);
            const wire = geometry.wires.find((w) => w.id === id);
            const at = item ? { x: item.x + item.w / 2, y: item.y + item.h / 2 } : wire?.mark;
            if (at && camera) setCamera({ ...camera, cx: at.x, cy: at.y });
          }}
        />
      ) : null}
    </div>
  );
}

/** Where the sub-port name box goes: beside the first picked row, past the connector's labels, in screen pixels. */
function pickedAnchor(geometry: SheetGeometry, picked: { occ: string; conn: string; pins: string[] }, camera: Camera,
  size: { w: number; h: number }): { left: number; top: number } | undefined {
  const bus = geometry.buses.find((b) => b.occ === picked.occ && b.conn === picked.conn);
  const row = bus?.entries.find((e) => e.pin === picked.pins[0]);
  if (!bus || !row) return undefined;
  const dir = bus.side === "right" ? 1 : -1;
  const ends = [...bus.entries.map((e) => e.outer), ...geometry.groups.flatMap((g) => (g.occ === bus.occ && g.conn === bus.conn ? [g.tip.x] : []))];
  const far = dir > 0 ? Math.max(...ends) + 1.5 : Math.min(...ends) - 1.5;
  const left = (far - camera.cx) * camera.zoom + size.w / 2 - (dir > 0 ? 0 : 224);
  return { left, top: (row.y - camera.cy) * camera.zoom + size.h / 2 - 18 };
}

/** A name for what grouping or the Export tool makes: beside what it names, else at the sheet's top left. */
function NameBox({ label, action, initial, at, onSubmit, onClose }: {
  label: string; action: string; initial: string; at?: { left: number; top: number }; onSubmit: (name: string) => Promise<void>;
  onClose: () => void;
}) {
  const [name, setName] = useState(initial);
  const [busy, setBusy] = useState(false);
  const submit = () => {
    if (!name.trim() || busy) return;
    setBusy(true);
    void onSubmit(name.trim()).finally(() => setBusy(false));
  };
  return (
    <div className={cn("absolute flex gap-2 rounded-md border bg-popover p-1 shadow-md", at ? "w-56" : "left-3 top-3 w-80 p-2")}
      style={at} onPointerDown={(event) => event.stopPropagation()}>
      <Input autoFocus aria-label={label} placeholder={label} value={name} maxLength={120}
        onChange={(event) => setName(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Escape") onClose();
          if (event.key === "Enter") submit();
        }} />
      <Button size="sm" disabled={!name.trim() || busy} onClick={submit}>{action}</Button>
    </div>
  );
}

/**
 * What the Export tool exports at `at`: a sub-port branch, else a connector pin, else a board's body,
 * whose other parts it then lists (D35).
 */
function exportTargetAt(geometry: SheetGeometry, document: SystemRecord["document"], view: SystemView | undefined,
  at: Point): { end: ConnectionEnd; name: string } | { board: string } | null {
  const branch = geometry.groups.find((g) => g.id === annotationAt(geometry, at));
  if (branch) {
    const name = document.subports?.find((sp) => sp.id === branch.id)?.name ?? branch.id;
    return { end: { occ: branch.occ, conn: branch.conn, subport: branch.id }, name };
  }
  const pin = pinAt(geometry, at);
  if (pin) return { end: { occ: pin.occ, conn: pin.conn }, name: pin.conn };
  const hit = itemAt(geometry, at);
  return hit && view?.occurrences.some((o) => o.id === hit && o.kind !== "device") ? { board: hit } : null;
}

/** Where a click in Add places the picked item. */
function PlaceGhost({ at }: { at: Point }) {
  return <rect x={snap(at.x)} y={snap(at.y)} width={20.32} height={15.24} fill="none" stroke={SCH.componentOutline}
    strokeWidth={0.2} strokeDasharray="1 0.6" pointerEvents="none" data-testid="place-ghost" />;
}

/** Connectors of `occ` already exported whole. */
function exportedConns(exports: { end: { occ: string; conn: string; subport?: string | null } }[], occ: string): Set<string> {
  const out = new Set<string>();
  for (const x of exports) if (x.end.occ === occ && !x.end.subport) out.add(x.end.conn);
  return out;
}

/** Export picker for a board or package: its connectors first (exported ones marked), then its other parts. */
function PartBox({ systemId, occ, connectors, exported, onPick, onClose }: {
  systemId: string; occ: string; connectors: ViewConnector[]; exported: Set<string>;
  onPick: (reference: string) => void; onClose: () => void;
}) {
  const [parts, setParts] = useState<SystemPart[] | null>(null);
  const [query, setQuery] = useState("");
  useEffect(() => {
    const abort = new AbortController();
    listParts(systemId, occ, abort.signal).then((r) => setParts(r.items), () => setParts([]));
    return () => abort.abort();
  }, [systemId, occ]);
  const needle = query.trim().toLowerCase();
  const shown = new Set(connectors.map((c) => c.name));
  const matches = (texts: string[]) => !needle || texts.some((t) => t.toLowerCase().includes(needle));
  const hits: { reference: string; label: string; pins: number; connector: boolean }[] = [];
  for (const c of connectors) {
    if (matches([c.name, c.part?.mpn ?? c.mpn ?? ""])) {
      hits.push({ reference: c.name, label: c.part?.mpn ?? c.mpn ?? "", pins: c.pinCount, connector: true });
    }
  }
  for (const p of parts ?? []) {
    if (hits.length >= 50) break;
    if (!shown.has(p.reference) && matches([p.reference, p.value, p.mpn ?? ""])) {
      hits.push({ reference: p.reference, label: p.mpn || p.value, pins: p.pins, connector: false });
    }
  }
  return (
    <div className="absolute left-3 top-3 w-96 rounded-md border bg-popover p-2 shadow-md"
      onPointerDown={(event) => event.stopPropagation()}>
      <Input
        autoFocus
        aria-label="Part"
        placeholder={occ}
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Escape") onClose();
          if (event.key === "Enter" && hits[0]) onPick(hits[0].reference);
        }}
      />
      {hits.length > 0 ? (
        <ul className="mt-1 max-h-64 overflow-y-auto" aria-label="Parts">
          {hits.map((part) => (
            <li key={part.reference}>
              <button type="button" onClick={() => onPick(part.reference)}
                className="flex w-full items-center gap-2 rounded px-2 py-1 text-left text-sm hover:bg-accent">
                <span className={cn("w-14 shrink-0 font-mono", part.connector && "font-semibold")}>{part.reference}</span>
                <span className="min-w-0 flex-1 truncate">{part.label}</span>
                {exported.has(part.reference) ? <Badge variant="outline">Exported</Badge> : null}
                <span className="shrink-0 font-mono text-xs text-muted-foreground">{part.pins}</span>
              </button>
            </li>
          ))}
        </ul>
      ) : parts ? (
        <div className="px-2 py-1 text-sm text-muted-foreground">No parts</div>
      ) : null}
    </div>
  );
}

function FindBox({ targets, onPick, onClose }: { targets: FindTarget[]; onPick: (id: string) => void; onClose: () => void }) {
  const [query, setQuery] = useState("");
  const needle = query.trim().toLowerCase();
  const unique = new Map<string, FindTarget>();
  for (const t of needle ? targets : []) {
    if (unique.size >= 8) break;
    if (t.label.toLowerCase().includes(needle) || t.detail.toLowerCase().includes(needle)) {
      unique.set(`${t.id}\u0000${t.label}\u0000${t.detail}`, t);
    }
  }
  const hits = [...unique.entries()];
  return (
    <div className="absolute left-3 top-3 w-80 rounded-md border bg-popover p-2 shadow-md"
      onPointerDown={(event) => event.stopPropagation()}>
      <Input
        autoFocus
        aria-label="Find"
        placeholder="Find"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Escape") onClose();
          if (event.key === "Enter" && hits[0]) onPick(hits[0][1].id);
        }}
      />
      {hits.length > 0 ? (
        <ul className="mt-1 max-h-64 overflow-y-auto" aria-label="Matches">
          {hits.map(([key, hit]) => (
            <li key={key}>
              <button type="button" onClick={() => onPick(hit.id)}
                className="flex w-full items-center gap-2 rounded px-2 py-1 text-left text-sm hover:bg-accent">
                <span className="min-w-0 flex-1 truncate">{hit.label}</span>
                <span className="max-w-[45%] shrink-0 truncate font-mono text-xs text-muted-foreground">{hit.detail}</span>
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
