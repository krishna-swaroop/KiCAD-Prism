import { useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";

import { Input } from "@/components/ui/input";
import { useCommittedRef } from "@/hooks/use-committed-ref";

import type { SystemRecord, SystemView } from "./api";
import { itemAt, pinAt, route, sheetGeometry, snap, type Point, type SheetPin } from "./sheet/geometry";
import { SheetSvg } from "./sheet/sheet-svg";
import { SCH } from "./sheet/theme";

export type SheetTool = "select" | "mate" | "add";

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
  | { kind: "move"; id: string; from: Point; origin: Point; moved: boolean };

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
  onMate: (a: SheetPin, b: SheetPin) => void;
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
  ];
}

/** The system sheet (D34): KiCad-style symbols and sheets, b2b wires, markers; pan, zoom, tools, Find. */
export function SystemSheet(props: SystemSheetProps) {
  const { record, view, selected, onSelect, tool, canEdit, onPlace, onMove, onMate, findOpen, onFindOpenChange, fitRequest } = props;
  const host = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  // The camera the user moved to, for this fit request; until then (and after Home) the sheet is fitted.
  const [moved, setMoved] = useState<{ camera: Camera; fit: number } | null>(null);
  const gesture = useRef<Gesture | null>(null);
  const [drag, setDrag] = useState<{ id: string; at: Point; revision: number } | null>(null);
  const [heldPin, setMateFrom] = useState<SheetPin | null>(null);
  // A wire in progress belongs to the Mate tool; switching tools drops it.
  const mateFrom = tool === "mate" ? heldPin : null;
  const [cursor, setCursor] = useState<Point | null>(null);

  // A drag shows at its new place until the record that stores it arrives.
  const shownDrag = drag && drag.revision === record.revision ? drag : null;
  const document = useMemo(() => (shownDrag
    ? { ...record.document, layout: { ...record.document.layout, [shownDrag.id]: shownDrag.at } }
    : record.document), [record.document, shownDrag]);
  const geometry = useMemo(() => sheetGeometry(document, view), [document, view]);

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
    const hit = tool === "select" ? itemAt(geometry, at) : null;
    const item = hit ? geometry.items.find((i) => i.id === hit) : undefined;
    if (hit) onSelect(hit);
    gesture.current = item && canEdit
      ? { kind: "move", id: item.id, from: at, origin: { x: item.x, y: item.y }, moved: false }
      : { kind: "pan", from: screen, camera, moved: false };
  };

  const move = (event: ReactPointerEvent<HTMLDivElement>) => {
    const at = world(event);
    setCursor(at);
    const g = gesture.current;
    if (!g) return;
    if (g.kind === "pan") {
      const dx = event.clientX - g.from.x;
      const dy = event.clientY - g.from.y;
      if (!g.moved && Math.hypot(dx, dy) < CLICK_SLOP) return;
      g.moved = true;
      setCamera({ ...g.camera, cx: g.camera.cx - dx / g.camera.zoom, cy: g.camera.cy - dy / g.camera.zoom });
    } else if (at && camera) {
      const dx = at.x - g.from.x;
      const dy = at.y - g.from.y;
      if (!g.moved && Math.hypot(dx, dy) * camera.zoom < CLICK_SLOP) return;
      g.moved = true;
      setDrag({ id: g.id, at: { x: snap(g.origin.x + dx), y: snap(g.origin.y + dy) }, revision: record.revision });
    }
  };

  const up = (event: ReactPointerEvent<HTMLDivElement>) => {
    // Mate by dragging from one pin to another, as well as click, click.
    const at = world(event);
    const target = mateFrom && at ? pinAt(geometry, at) : null;
    if (target && mateFrom && !(target.occ === mateFrom.occ && target.conn === mateFrom.conn) && target.mount !== "cable") {
      onMate(mateFrom, target);
      setMateFrom(null);
    }
    const g = gesture.current;
    gesture.current = null;
    if (!g) return;
    if (g.kind === "pan" && !g.moved && tool === "select") onSelect(null);
    if (g.kind === "move" && g.moved && drag) onMove(g.id, drag.at);
  };

  const hotPin = tool === "mate" && cursor ? pinAt(geometry, cursor) : null;
  const drawing = mateFrom && cursor
    ? route(mateFrom, { end: hotPin?.end ?? cursor, side: hotPin?.side ?? (cursor.x >= mateFrom.end.x ? "left" : "right") })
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
      style={{ background: SCH.background, cursor: tool === "select" ? "default" : "crosshair" }}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={() => { gesture.current = null; }}
      onPointerLeave={() => setCursor(null)}
      onContextMenu={(event) => event.preventDefault()}
      data-testid="system-sheet"
    >
      <svg width="100%" height="100%" viewBox={viewBox} preserveAspectRatio="xMidYMid meet" className="block">
        <SheetSvg geometry={geometry} title={record.name} revision={`rev ${record.revision}`} selected={selected}
          hotPin={hotPin ? `${hotPin.occ}/${hotPin.conn}` : mateFrom ? `${mateFrom.occ}/${mateFrom.conn}` : null}
          drawing={drawing} />
      </svg>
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
