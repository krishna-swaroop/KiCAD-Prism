import { useEffect, useMemo, useRef, useState, type MouseEvent as ReactMouseEvent, type PointerEvent as ReactPointerEvent } from "react";
import { Loader2, Maximize, Minus, Plus, Redo2, Undo2 } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { shortcutLabel } from "@/lib/shortcuts";
import { cn } from "@/lib/utils";

import { connectorKey, listParts, traceId, type ConnectionEnd, type SystemPart, type SystemRecord, type SystemView, type ViewConnector } from "./api";
import { type SvgCamera, useSvgViewport } from "./use-svg-viewport";
import type { Source } from "./sheet/blocks";
import { useItemDrag, type ItemGesture } from "./sheet/use-item-drag";
import {
  annotationAt, itemAt, pinAt, resizeAt, route, sheetGeometry, snap, sourceAt, type Point, type SheetGeometry, type SheetPin,
  type WireLayout,
} from "./sheet/geometry";
import { SheetSvg } from "./sheet/sheet-svg";
import { useSubportPick } from "./sheet/use-subport-pick";
import { useWireReshape, type WireGesture } from "./sheet/use-wire-reshape";
import { SCH } from "./sheet/theme";

export type SheetTool = "select" | "mate" | "link" | "unfold" | "export" | "add";

function pinKey(pin: { occ: string; conn: string } | null | undefined): string | null {
  return pin ? connectorKey(pin.occ, pin.conn) : null;
}

function sameSource(a: Source, b: Source): boolean {
  return a.occ === b.occ && a.conn === b.conn && (a.subport ?? null) === (b.subport ?? null);
}

const MIN_ZOOM = 0.3;
const MAX_ZOOM = 80;
/** Screen pixels a press may wander and still count as a click. */
const CLICK_SLOP = 4;

type Gesture =
  | { kind: "pan"; from: Point; camera: SvgCamera; moved: boolean; clearOnClick: boolean }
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
  /** Label shown inside the placement ghost and tool banner while placing. */
  placingName?: string | null;
  onMove: (id: string, at: Point) => void;
  /** A harness block or package sheet resized, or with null set back to the size its ports need. */
  onResize: (id: string, size: { w: number; h: number } | null) => void;
  /** Store a mate's drawn shape (cosmetic), or with null go back to the drawn default. */
  onReshape: (id: string, shape: WireLayout | null) => void;
  onMate: (a: SheetPin, b: SheetPin) => void;
  /** Connect two connectors or sub-ports with a decoupled logical link. */
  onLink: (a: ConnectionEnd, b: ConnectionEnd) => void;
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
  /** Bumped to ask for zoom-to-fit (Home/F). */
  fitRequest: number;
  /** Optional Sheet toolbar & empty-state callbacks. */
  canUndo?: boolean;
  canRedo?: boolean;
  onUndo?: () => void;
  onRedo?: () => void;
  onRequestFit?: () => void;
  onOpenAdd?: () => void;
  onDeleteItem?: (id: string) => void;
  onCancelTool?: () => void;
}

function findTargets(view: SystemView | undefined): FindTarget[] {
  if (!view) return [];
  const names = new Map(view.occurrences.map((o) => [o.id, o.name]));
  return [
    ...view.occurrences.map((o) => ({ label: o.name, detail: o.id, id: o.id })),
    ...view.occurrences.flatMap((o) => o.connectors.map((c) => ({
      label: `${o.name} / ${c.name}`, detail: c.part?.mpn ?? c.mpn ?? "", id: connectorKey(o.id, c.name),
    }))),
    ...(view.harnesses ?? []).map((h) => ({ label: h.name, detail: `${h.id} · ${h.wires.length}w`, id: h.id })),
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

interface ContextMenuState {
  x: number;
  y: number;
  actions: { label: string; destructive?: boolean; run: () => void }[];
}

function toolHint(tool: SheetTool, placingName?: string | null): string | null {
  if (tool === "mate") return "Mate B2B — click or drag between two rigid connectors · Esc to exit";
  if (tool === "link") return "Logical Link — click or drag between two connectors or sub-ports · Esc";
  if (tool === "unfold") return "Unfold — click a connector to expand or collapse its pins · Esc";
  if (tool === "export") return "Export — click a connector, sub-port, or board · Esc";
  if (tool === "add") return placingName ? `Add — click sheet to place ${placingName} · Esc` : "Add — pick a board, device, or package · Esc";
  return null;
}

function contextActionsAt(geometry: SheetGeometry, view: SystemView | undefined, at: Point, handlers: {
  canEdit: boolean;
  onSelect: (id: string | null) => void;
  onUnfold: (occ: string, conn: string) => void;
  onExportConn: (occ: string, conn: string) => void;
  onReshape: (id: string, shape: WireLayout | null) => void;
  onPickParts: (occ: string) => void;
  onDeleteItem?: (id: string) => void;
}): ContextMenuState["actions"] {
  const actions: ContextMenuState["actions"] = [];
  const pin = pinAt(geometry, at);
  const hit = pin ? null : itemAt(geometry, at);
  if (pin) {
    handlers.onSelect(connectorKey(pin.occ, pin.conn));
    if (handlers.canEdit) {
      actions.push({ label: "Unfold / Fold connector", run: () => handlers.onUnfold(pin.occ, pin.conn) });
      actions.push({ label: `Export ${pin.conn}…`, run: () => handlers.onExportConn(pin.occ, pin.conn) });
    }
  } else if (hit) {
    handlers.onSelect(hit);
    const wire = geometry.wires.find((w) => w.id === hit);
    if (wire && handlers.canEdit) {
      actions.push({ label: "Reset wire shape", run: () => handlers.onReshape(hit, null) });
      if (handlers.onDeleteItem) {
        actions.push({
          label: wire.kind === "logical" ? "Disconnect link" : "Disconnect mate",
          destructive: true,
          run: () => handlers.onDeleteItem!(hit),
        });
      }
    } else if (handlers.canEdit) {
      const isBoard = view?.occurrences.some((o) => o.id === hit && o.kind !== "device");
      if (isBoard) actions.push({ label: "Export connector…", run: () => handlers.onPickParts(hit) });
      if (handlers.onDeleteItem) actions.push({ label: "Delete occurrence…", destructive: true, run: () => handlers.onDeleteItem!(hit) });
    }
  }
  return actions;
}

function SheetOverlays({ hint, pending, emptySheet, canEdit, canUndo, canRedo, contextMenu, onCancelTool, onOpenAdd, onUndo, onRedo, onZoom, onRequestFit, onCloseMenu }: {
  hint: string | null;
  pending: boolean;
  emptySheet: boolean;
  canEdit: boolean;
  canUndo?: boolean;
  canRedo?: boolean;
  contextMenu: ContextMenuState | null;
  onCancelTool?: () => void;
  onOpenAdd?: () => void;
  onUndo?: () => void;
  onRedo?: () => void;
  onZoom: (factor: number) => void;
  onRequestFit?: () => void;
  onCloseMenu: () => void;
}) {
  return (
    <>
      {hint ? (
        <div className="pointer-events-none absolute left-1/2 top-2.5 z-10 flex -translate-x-1/2 items-center gap-2 rounded-full border bg-card/95 px-3 py-1 text-xs text-foreground shadow-sm backdrop-blur-sm *:pointer-events-auto">
          <span>{hint}</span>
          {onCancelTool ? (
            <button type="button" onClick={onCancelTool} className="text-muted-foreground hover:text-foreground">Done</button>
          ) : null}
        </div>
      ) : null}
      {pending ? (
        <div className="pointer-events-none absolute right-3 top-2.5 z-10 flex items-center gap-1.5 rounded-full border bg-card/95 px-2.5 py-1 text-xs text-muted-foreground shadow-sm">
          <Loader2 className="h-3 w-3 animate-spin" />
          Loading board interfaces…
        </div>
      ) : null}
      {emptySheet ? (
        <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center">
          <div className="pointer-events-auto flex flex-col items-center gap-2 rounded-lg border bg-card/95 px-5 py-4 text-center shadow-sm">
            <p className="text-sm font-medium text-foreground">Empty system sheet</p>
            <p className="max-w-xs text-xs text-muted-foreground">Place boards, devices, or package releases to connect them with B2B mates or logical electrical links.</p>
            {canEdit && onOpenAdd ? (
              <Button size="sm" variant="secondary" className="mt-1 gap-1.5" onClick={onOpenAdd}>
                <Plus className="h-3.5 w-3.5" />
                Add board, device, or package
              </Button>
            ) : null}
          </div>
        </div>
      ) : null}
      <div className="absolute bottom-2.5 right-3 z-10 flex items-center gap-0.5 rounded-lg border bg-card/95 p-0.5 shadow-sm backdrop-blur-sm"
        aria-label="Sheet controls" onPointerDown={(event) => event.stopPropagation()}>
        {canEdit && onUndo && onRedo ? (
          <>
            <Button variant="ghost" size="icon-sm" title={`Undo (${shortcutLabel("mod+z")})`} aria-label="Undo" disabled={!canUndo} onClick={onUndo}>
              <Undo2 className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="icon-sm" title={`Redo (${shortcutLabel("mod+shift+z")})`} aria-label="Redo" disabled={!canRedo} onClick={onRedo}>
              <Redo2 className="h-4 w-4" />
            </Button>
            <div className="mx-0.5 h-4 w-px bg-border" />
          </>
        ) : null}
        <Button variant="ghost" size="icon-sm" title="Zoom in" aria-label="Zoom in" onClick={() => onZoom(1.25)}>
          <Plus className="h-4 w-4" />
        </Button>
        <Button variant="ghost" size="icon-sm" title="Zoom out" aria-label="Zoom out" onClick={() => onZoom(0.8)}>
          <Minus className="h-4 w-4" />
        </Button>
        {onRequestFit ? (
          <Button variant="ghost" size="icon-sm" title="Fit (F)" aria-label="Fit" onClick={onRequestFit}>
            <Maximize className="h-4 w-4" />
          </Button>
        ) : null}
      </div>
      {contextMenu ? (
        <div
          role="menu"
          className="absolute z-20 min-w-44 rounded-md border bg-popover p-1 text-popover-foreground shadow-md"
          style={{ left: contextMenu.x, top: contextMenu.y }}
          onPointerDown={(event) => event.stopPropagation()}
        >
          {contextMenu.actions.map((action) => (
            <button key={action.label} type="button" role="menuitem"
              className={cn("flex w-full items-center rounded px-2 py-1.5 text-left text-xs hover:bg-accent", action.destructive && "text-destructive")}
              onClick={() => { onCloseMenu(); action.run(); }}>
              {action.label}
            </button>
          ))}
        </div>
      ) : null}
    </>
  );
}

function SheetPopovers({ record, view, geometry, camera, size, picked, groupingDragging, exporting, partsOf, findOpen, onClearGroup, onGroup, onExport, onCloseExport, onPickPart, onCloseParts, onCloseFind, onFindPick }: {
  record: SystemRecord;
  view: SystemView | undefined;
  geometry: SheetGeometry;
  camera: SvgCamera | null;
  size: { w: number; h: number };
  picked: { occ: string; conn: string; pins: string[] } | null;
  groupingDragging: boolean;
  exporting: { end: ConnectionEnd; name: string } | null;
  partsOf: string | null;
  findOpen: boolean;
  onClearGroup: () => void;
  onGroup: (occ: string, conn: string, pins: string[], name: string) => Promise<boolean>;
  onExport: (end: ConnectionEnd, name: string) => Promise<boolean>;
  onCloseExport: () => void;
  onPickPart: (occ: string, reference: string) => void;
  onCloseParts: () => void;
  onCloseFind: () => void;
  onFindPick: (id: string) => void;
}) {
  return (
    <>
      {picked && !groupingDragging && camera ? (
        <NameBox key={connectorKey(picked.occ, picked.conn)} label="Sub-port" action={String(picked.pins.length)}
          initial="" at={pickedAnchor(geometry, picked, camera, size)} onClose={onClearGroup}
          onSubmit={async (name) => {
            if (await onGroup(picked.occ, picked.conn, picked.pins, name)) onClearGroup();
          }} />
      ) : null}
      {exporting ? (
        <NameBox key={`${connectorKey(exporting.end.occ, exporting.end.conn)}/${exporting.end.subport ?? ""}`} label="Export"
          action="Export" initial={exporting.name} onClose={onCloseExport}
          onSubmit={async (name) => {
            if (await onExport(exporting.end, name)) onCloseExport();
          }} />
      ) : null}
      {partsOf ? (
        <PartBox key={partsOf} systemId={record.id} occ={partsOf}
          connectors={view?.occurrences.find((o) => o.id === partsOf)?.connectors ?? []}
          exported={exportedConns(record.document.exports ?? [], partsOf)}
          onClose={onCloseParts}
          onPick={(reference) => onPickPart(partsOf, reference)} />
      ) : null}
      {findOpen ? (
        <FindBox targets={findTargets(view)} onClose={onCloseFind} onPick={onFindPick} />
      ) : null}
    </>
  );
}

/** The system sheet (D34): KiCad-style symbols and sheets, b2b & logical wires, markers; pan, zoom, tools, Find. */
export function SystemSheet(props: SystemSheetProps) {
  const { record, view, selected, onSelect, tool, canEdit, onPlace, placingName, onMove, onResize, onReshape, onMate, onLink, onUnfold, onGroup, onSetSubportPins, onExport, findOpen,
    onFindOpenChange, fitRequest, canUndo, canRedo, onUndo, onRedo, onRequestFit, onOpenAdd, onDeleteItem, onCancelTool } = props;
  const gesture = useRef<Gesture | null>(null);
  const [contextMenu, setContextMenu] = useState<ContextMenuState | null>(null);
  const items = useItemDrag(record.revision, CLICK_SLOP, onMove, onResize);
  const wires = useWireReshape(record.revision, onReshape);
  const [heldPin, setMateFrom] = useState<SheetPin | null>(null);
  const [heldSource, setLinkFrom] = useState<Source | null>(null);
  // A wire in progress belongs to its tool (Mate or Link); switching tools drops it.
  const mateFrom = tool === "mate" ? heldPin : null;
  const linkFrom = tool === "link" ? heldSource : null;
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

  const { host, size, camera, setCamera, world, viewBox: computedViewBox } = useSvgViewport(
    { x: 0, y: 0, w: geometry.page.w, h: geometry.page.h },
    { fitRequest, minZoom: MIN_ZOOM, maxZoom: MAX_ZOOM, fitPadding: 0.95 },
  );

  const down = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (contextMenu) setContextMenu(null);
    const at = world(event);
    if (!at || !camera) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    const screen = { x: event.clientX, y: event.clientY };
    if (event.button !== 0) {
      gesture.current = { kind: "pan", from: screen, camera, moved: true, clearOnClick: false };
      return;
    }
    if (tool === "add" && onPlace) {
      onPlace({ x: snap(at.x), y: snap(at.y) });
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
    if (tool === "link" && canEdit) {
      const src = sourceAt(geometry, at);
      if (linkFrom) {
        if (src && !sameSource(linkFrom, src)) {
          onLink(
            { occ: linkFrom.occ, conn: linkFrom.conn, ...(linkFrom.subport ? { subport: linkFrom.subport } : {}) },
            { occ: src.occ, conn: src.conn, ...(src.subport ? { subport: src.subport } : {}) },
          );
        }
        setLinkFrom(null);
        return;
      }
      if (src) {
        setLinkFrom(src);
        return;
      }
    }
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
      const annotation = annotationAt(geometry, at);
      const pin = annotation ? null : pinAt(geometry, at);
      if (annotation || pin) {
        onSelect(annotation ?? connectorKey(pin!.occ, pin!.conn));
        gesture.current = { kind: "pan", from: screen, camera, moved: false, clearOnClick: false };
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
    const item = hit ? geometry.items.find((i) => i.id === hit) : undefined;
    if (hit) onSelect(hit);
    gesture.current = item && canEdit
      ? { kind: "move", id: item.id, from: at, origin: { x: item.x, y: item.y }, moved: false }
      : { kind: "pan", from: screen, camera, moved: false, clearOnClick: hit === null };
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
    const linkTarget = linkFrom && at ? sourceAt(geometry, at) : null;
    if (linkTarget && linkFrom && !sameSource(linkFrom, linkTarget)) {
      onLink(
        { occ: linkFrom.occ, conn: linkFrom.conn, ...(linkFrom.subport ? { subport: linkFrom.subport } : {}) },
        { occ: linkTarget.occ, conn: linkTarget.conn, ...(linkTarget.subport ? { subport: linkTarget.subport } : {}) },
      );
      setLinkFrom(null);
    }
    grouping.release();
    const g = gesture.current;
    gesture.current = null;
    if (!g) return;
    if (g.kind === "pan" && g.clearOnClick && !g.moved && tool === "select") {
      onSelect(null);
      grouping.clear();
    }
    if (g.kind === "move" || g.kind === "resize") items.finish(g, geometry);
    if (g.kind === "wire") wires.finish(g);
  };

  const hotSource = tool === "link" && cursor ? sourceAt(geometry, cursor) : null;
  const hotPin = (tool === "mate" || tool === "unfold" || tool === "export") && cursor ? pinAt(geometry, cursor) : null;
  const held = mateFrom ?? linkFrom;
  const hot = hotPin ?? hotSource;
  const drawing = held && cursor
    ? route(held, { end: hot?.end ?? cursor, side: hot?.side ?? (cursor.x >= held.end.x ? "left" : "right") })
    : null;
  const viewBox = computedViewBox ?? `0 0 ${geometry.page.w} ${geometry.page.h}`;

  const openContextMenu = (event: ReactMouseEvent<HTMLDivElement>) => {
    event.preventDefault();
    const at = world(event);
    const rect = host.current?.getBoundingClientRect();
    if (!at || !rect) return;
    const actions = contextActionsAt(geometry, view, at, {
      canEdit, onSelect, onUnfold, onReshape, onDeleteItem,
      onExportConn: (occ, conn) => setExporting({ end: { occ, conn }, name: conn }),
      onPickParts: (occ) => setPartsOf(occ),
    });
    if (!actions.length) {
      setContextMenu(null);
      return;
    }
    const x = Math.max(8, Math.min(rect.width - 204, event.clientX - rect.left));
    const y = Math.max(8, Math.min(rect.height - actions.length * 32 - 20, event.clientY - rect.top));
    setContextMenu({ x, y, actions });
  };

  const zoomBy = (factor: number) => {
    if (!camera) return;
    setCamera({ ...camera, zoom: Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, camera.zoom * factor)) });
  };

  const hint = toolHint(tool, placingName);
  const emptySheet = Boolean(view && view.status !== "pending" && view.occurrences.length === 0);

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
        if (canEdit) wires.reset(geometry, record.document.layout, at);
      }}
      onPointerCancel={() => { gesture.current = null; }}
      onPointerLeave={() => setCursor(null)}
      onContextMenu={openContextMenu}
      data-testid="system-sheet"
    >
      <svg width="100%" height="100%" viewBox={viewBox} preserveAspectRatio="xMidYMid meet" className="block">
        <SheetSvg geometry={geometry} title={record.name} revision={`rev ${record.revision}`} selected={selected}
          hotPin={pinKey(hotPin) ?? pinKey(mateFrom) ?? (hotSource && !hotSource.subport ? pinKey(hotSource) : null) ?? (linkFrom && !linkFrom.subport ? pinKey(linkFrom) : null)}
          hotGroup={hotSource?.subport ?? linkFrom?.subport ?? null}
          editable={canEdit}
          drawing={drawing}
          picked={picked ? { key: connectorKey(picked.occ, picked.conn), pins: new Set(picked.pins) } : null} />
        {tool === "add" && onPlace && cursor ? <PlaceGhost at={cursor} label={placingName} /> : null}
      </svg>
      <SheetOverlays
        hint={hint}
        pending={view?.status === "pending"}
        emptySheet={emptySheet}
        canEdit={canEdit}
        canUndo={canUndo}
        canRedo={canRedo}
        contextMenu={contextMenu}
        onCancelTool={onCancelTool}
        onOpenAdd={onOpenAdd}
        onUndo={onUndo}
        onRedo={onRedo}
        onZoom={zoomBy}
        onRequestFit={onRequestFit}
        onCloseMenu={() => setContextMenu(null)}
      />
      <SheetPopovers
        record={record}
        view={view}
        geometry={geometry}
        camera={camera}
        size={size}
        picked={picked}
        groupingDragging={grouping.dragging}
        exporting={exporting}
        partsOf={partsOf}
        findOpen={findOpen}
        onClearGroup={grouping.clear}
        onGroup={onGroup}
        onExport={onExport}
        onCloseExport={() => setExporting(null)}
        onPickPart={(occ, reference) => {
          setPartsOf(null);
          setExporting({ end: { occ, conn: reference }, name: reference });
        }}
        onCloseParts={() => setPartsOf(null)}
        onCloseFind={() => onFindOpenChange(false)}
        onFindPick={(id) => {
          onSelect(id);
          onFindOpenChange(false);
          const at = findPanTarget(geometry, id);
          if (at && camera) setCamera({ ...camera, cx: at.x, cy: at.y });
        }}
      />
    </div>
  );
}

function findPanTarget(geometry: SheetGeometry, id: string): Point | undefined {
  const occId = id.startsWith("trace:") ? id.slice(6).split("/")[0] : id.includes("/") ? id.slice(0, id.indexOf("/")) : id;
  const item = geometry.items.find((i) => i.id === id || i.id === occId);
  if (item) return { x: item.x + item.w / 2, y: item.y + item.h / 2 };
  const block = geometry.blocks.find((b) => b.id === id);
  if (block) return { x: block.x + block.w / 2, y: block.y + block.h / 2 };
  return geometry.wires.find((w) => w.id === id)?.mark;
}

/** Where the sub-port name box goes: beside the first picked row, past the connector's labels, clamped in viewport. */
function pickedAnchor(geometry: SheetGeometry, picked: { occ: string; conn: string; pins: string[] }, camera: SvgCamera,
  size: { w: number; h: number }): { left: number; top: number } | undefined {
  const bus = geometry.buses.find((b) => b.occ === picked.occ && b.conn === picked.conn);
  const row = bus?.entries.find((e) => e.pin === picked.pins[0]);
  if (!bus || !row) return undefined;
  const dir = bus.side === "right" ? 1 : -1;
  const ends = [...bus.entries.map((e) => e.outer), ...geometry.groups.flatMap((g) => (g.occ === bus.occ && g.conn === bus.conn ? [g.tip.x] : []))];
  const far = dir > 0 ? Math.max(...ends) + 1.5 : Math.min(...ends) - 1.5;
  const rawLeft = (far - camera.cx) * camera.zoom + size.w / 2 - (dir > 0 ? 0 : 224);
  const rawTop = (row.y - camera.cy) * camera.zoom + size.h / 2 - 18;
  const left = size.w > 240 ? Math.max(8, Math.min(size.w - 232, rawLeft)) : 8;
  const top = size.h > 60 ? Math.max(8, Math.min(size.h - 48, rawTop)) : 8;
  return { left, top };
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
function PlaceGhost({ at, label }: { at: Point; label?: string | null }) {
  const x = snap(at.x);
  const y = snap(at.y);
  return (
    <g pointerEvents="none" data-testid="place-ghost">
      <rect x={x} y={y} width={20.32} height={15.24} fill="none" stroke={SCH.componentOutline}
        strokeWidth={0.2} strokeDasharray="1 0.6" />
      {label ? (
        <text x={x + 10.16} y={y + 8.2} textAnchor="middle" fontSize={2} fill={SCH.componentOutline}>
          {label.length > 14 ? `${label.slice(0, 13)}…` : label}
        </text>
      ) : null}
    </g>
  );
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
  const [activeIndex, setActiveIndex] = useState(0);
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
  const safeIndex = hits.length ? Math.min(activeIndex, hits.length - 1) : 0;
  return (
    <div className="absolute left-3 top-3 z-20 w-96 rounded-md border bg-popover p-2 shadow-md"
      onPointerDown={(event) => event.stopPropagation()}>
      <Input
        autoFocus
        aria-label="Part"
        placeholder={occ}
        value={query}
        onChange={(event) => { setQuery(event.target.value); setActiveIndex(0); }}
        onKeyDown={(event) => {
          if (event.key === "Escape") onClose();
          else if (event.key === "ArrowDown" && hits.length) {
            event.preventDefault();
            setActiveIndex((i) => (i + 1) % hits.length);
          } else if (event.key === "ArrowUp" && hits.length) {
            event.preventDefault();
            setActiveIndex((i) => (i - 1 + hits.length) % hits.length);
          } else if (event.key === "Enter" && hits[safeIndex]) {
            event.preventDefault();
            onPick(hits[safeIndex].reference);
          }
        }}
      />
      {hits.length > 0 ? (
        <ul className="mt-1 max-h-64 overflow-y-auto" aria-label="Parts">
          {hits.map((part, idx) => (
            <li key={part.reference}>
              <button type="button" onClick={() => onPick(part.reference)} onMouseEnter={() => setActiveIndex(idx)}
                className={cn("flex w-full items-center gap-2 rounded px-2 py-1 text-left text-sm hover:bg-accent", idx === safeIndex && "bg-accent")}>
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
  const [activeIndex, setActiveIndex] = useState(0);
  const needle = query.trim().toLowerCase();
  const unique = new Map<string, FindTarget>();
  for (const t of needle ? targets : []) {
    if (unique.size >= 12) break;
    if (t.label.toLowerCase().includes(needle) || t.detail.toLowerCase().includes(needle)) {
      unique.set(`${t.id}\u0000${t.label}\u0000${t.detail}`, t);
    }
  }
  const hits = [...unique.entries()];
  const safeIndex = hits.length ? Math.min(activeIndex, hits.length - 1) : 0;
  return (
    <div className="absolute left-3 top-3 z-20 w-80 rounded-md border bg-popover p-2 shadow-md"
      onPointerDown={(event) => event.stopPropagation()}>
      <Input
        autoFocus
        aria-label="Find"
        placeholder="Find boards, connectors, harnesses, nets…"
        value={query}
        onChange={(event) => { setQuery(event.target.value); setActiveIndex(0); }}
        onKeyDown={(event) => {
          if (event.key === "Escape") onClose();
          else if (event.key === "ArrowDown" && hits.length) {
            event.preventDefault();
            setActiveIndex((i) => (i + 1) % hits.length);
          } else if (event.key === "ArrowUp" && hits.length) {
            event.preventDefault();
            setActiveIndex((i) => (i - 1 + hits.length) % hits.length);
          } else if (event.key === "Enter" && hits[safeIndex]) {
            event.preventDefault();
            onPick(hits[safeIndex][1].id);
          }
        }}
      />
      {hits.length > 0 ? (
        <ul className="mt-1 max-h-64 overflow-y-auto" aria-label="Matches">
          {hits.map(([key, hit], idx) => (
            <li key={key}>
              <button type="button" onClick={() => onPick(hit.id)} onMouseEnter={() => setActiveIndex(idx)}
                className={cn("flex w-full items-center gap-2 rounded px-2 py-1 text-left text-sm hover:bg-accent", idx === safeIndex && "bg-accent")}>
                <span className="min-w-0 flex-1 truncate">{hit.label}</span>
                <span className="max-w-[45%] shrink-0 truncate font-mono text-xs text-muted-foreground">{hit.detail}</span>
              </button>
            </li>
          ))}
        </ul>
      ) : needle ? (
        <p className="mt-1 px-2 py-1 text-xs text-muted-foreground">No matching items</p>
      ) : null}
    </div>
  );
}
