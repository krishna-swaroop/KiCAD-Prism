import { forwardRef, useEffect, useImperativeHandle, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";

import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useHotkeys } from "@/hooks/use-hotkeys";

import type { SystemRecord, ViewFinding, ViewHarness } from "../api";
import { destOps, pasteOps, type CavityRef } from "./destinations";
import { findingItem } from "./harness-tables";
import { addPortOps, addWireOp, removeOps, spliceOps } from "./ops";
import { handleAt, nodeAt, placeOp, related, schematic, spliceAt, wireAt, type Point } from "./schematic";
import { SchematicSvg, type SchematicDisplay } from "./schematic-svg";

type Op = Record<string, unknown>;

/** What the designer's bottom toolbar drives. */
export interface CanvasHandle {
  zoom: (factor: number) => void;
  fit: () => void;
}

interface Camera {
  cx: number;
  cy: number;
  zoom: number;
}

const CLICK_SLOP = 4;

type Gesture =
  | { kind: "pan"; from: Point; camera: Camera; moved: boolean }
  | { kind: "move"; end: string; from: Point; origin: Point; moved: boolean }
  | { kind: "wire"; from: CavityRef; at: Point };

type Menu = { screen: Point; at: Point; target: { wire: string } | { end: string } | null };

/** The worst finding on each card or wire, for the warnings marks. */
function warningsOf(findings: ViewFinding[], harness: string): Map<string, "error" | "warning"> {
  const out = new Map<string, "error" | "warning">();
  for (const f of findings) {
    const item = findingItem(f, harness);
    if (!item || (f.severity !== "error" && f.severity !== "warning")) continue;
    if (out.get(item) !== "error") out.set(item, f.severity);
  }
  return out;
}

/**
 * The Schematic view (HB-4): cards for the ports, wires between cavity handles. Drag a card to
 * place it; drag from a free cavity's handle to another card's to wire them; right-click to add
 * a port or delete what is under the cursor; Delete removes the selection.
 */
export const SchematicCanvas = forwardRef<CanvasHandle, {
  record: SystemRecord; shown: ViewHarness; harnessId: string; item: string | null; canEdit: boolean;
  findings: ViewFinding[]; display: SchematicDisplay;
  onSelect: (inner: string | null) => void; onApply: (ops: Op[]) => Promise<boolean>; onEscape: () => void;
}>(function SchematicCanvas({ record, shown, harnessId, item, canEdit, findings, display, onSelect, onApply, onEscape }, ref) {
  const harness = record.document.harnesses?.find((h) => h.id === harnessId);
  const host = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [fit, setFit] = useState(0);
  const [moved, setMoved] = useState<{ camera: Camera; fit: number } | null>(null);
  const gesture = useRef<Gesture | null>(null);
  const [drag, setDrag] = useState<{ end: string; at: Point; revision: number } | null>(null);
  const [wiring, setWiring] = useState<{ from: CavityRef; start: Point; at: Point } | null>(null);
  const [menu, setMenu] = useState<Menu | null>(null);
  const [hover, setHover] = useState<string | null>(null);

  const movedCard = drag && drag.revision === record.revision ? drag : null;
  const sch = useMemo(() => (harness ? schematic(record.document, harness, shown, { destinations: display.destinations, moved: movedCard }) : null),
    [record.document, harness, shown, display.destinations, movedCard]);
  const warnings = useMemo(() => warningsOf(findings, harnessId), [findings, harnessId]);

  useEffect(() => {
    const element = host.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => setSize({ w: entry.contentRect.width, h: entry.contentRect.height }));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const fitted: Camera | null = sch && size.w > 0 && size.h > 0 ? {
    cx: sch.bounds.x + sch.bounds.w / 2, cy: sch.bounds.y + sch.bounds.h / 2,
    zoom: Math.min(size.w / sch.bounds.w, size.h / sch.bounds.h, 1.6) * 0.92,
  } : null;
  const camera = moved && moved.fit === fit ? moved.camera : fitted;
  useImperativeHandle(ref, () => ({
    zoom: (factor) => {
      if (camera) setMoved({ camera: { ...camera, zoom: Math.min(6, Math.max(0.1, camera.zoom * factor)) }, fit });
    },
    fit: () => setFit((n) => n + 1),
  }), [camera, fit]);

  useEffect(() => {
    const element = host.current;
    if (!element) return;
    const onWheel = (event: WheelEvent) => {
      if ((event.target as Element | null)?.closest("foreignObject")) return;
      event.preventDefault();
      const box = element.getBoundingClientRect();
      setMoved((prev) => {
        const cam = prev && prev.fit === fit ? prev.camera : fitted;
        if (!cam) return prev;
        const zoom = Math.min(6, Math.max(0.1, cam.zoom * Math.exp(-Math.sign(event.deltaY) * Math.min(24, Math.abs(event.deltaY)) * 0.005)));
        const sx = event.clientX - box.left - box.width / 2;
        const sy = event.clientY - box.top - box.height / 2;
        return { camera: { zoom, cx: cam.cx + sx / cam.zoom - sx / zoom, cy: cam.cy + sy / cam.zoom - sy / zoom }, fit };
      });
    };
    element.addEventListener("wheel", onWheel, { passive: false });
    return () => element.removeEventListener("wheel", onWheel);
  });

  const remove = () => {
    if (!harness || !item || !canEdit) return;
    const ops = removeOps(harness, item);
    if (ops.length) void onApply(ops).then((done) => done && onSelect(null));
  };
  useHotkeys([
    { combo: "escape", handler: () => (wiring ? setWiring(null) : onEscape()) },
    { combo: "f", handler: () => setFit((n) => n + 1) },
    { combo: "home", handler: () => setFit((n) => n + 1) },
    { combo: "delete", handler: remove },
    { combo: "backspace", handler: remove },
  ]);

  if (!harness || !sch) return <div className="flex-1" />;

  const world = (event: { clientX: number; clientY: number }): Point | null => {
    const box = host.current?.getBoundingClientRect();
    if (!box || !camera) return null;
    return { x: camera.cx + (event.clientX - box.left - box.width / 2) / camera.zoom, y: camera.cy + (event.clientY - box.top - box.height / 2) / camera.zoom };
  };
  /** Wire `from` to the free cavity under `at` on another card; true when it did. */
  const finishWire = (from: CavityRef, at: Point): boolean => {
    const splice = spliceAt(sch, at);
    if (splice) {
      void onApply([addWireOp(harness, from, { end: splice.id })]);
      return true;
    }
    const hit = handleAt(sch, at) ?? (() => {
      const on = nodeAt(sch, at);
      return on?.row ? { node: on.node, row: on.row } : null;
    })();
    if (!hit || hit.node.end === from.end || hit.row.wire || hit.row.dnc) return false;
    void onApply([addWireOp(harness, from, { end: hit.node.end, cavity: hit.row.cavity })]);
    return true;
  };

  // The menu is portalled out of the host, but React still bubbles its events here.
  const outside = (event: { target: EventTarget }) => !host.current?.contains(event.target as Node);

  const down = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (outside(event)) return;
    const at = world(event);
    if (!at || !camera || event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    const screen = { x: event.clientX, y: event.clientY };
    if (wiring) {
      finishWire(wiring.from, at);
      setWiring(null);
      setHover(null);
      return;
    }
    const handle = display.destinations ? null : handleAt(sch, at);
    if (handle && canEdit && !handle.row.wire && !handle.row.dnc) {
      gesture.current = { kind: "wire", from: { end: handle.node.end, cavity: handle.row.cavity }, at };
      setWiring({ from: { end: handle.node.end, cavity: handle.row.cavity }, start: handle.row.handle, at });
      return;
    }
    const splice = display.destinations ? null : spliceAt(sch, at);
    if (splice) {
      onSelect(splice.id);
      gesture.current = canEdit
        ? { kind: "move", end: splice.id, from: at, origin: { x: splice.x, y: splice.y }, moved: false }
        : { kind: "pan", from: screen, camera, moved: true };
      return;
    }
    const wire = display.destinations ? null : wireAt(sch, at);
    const card = nodeAt(sch, at);
    if (card) {
      onSelect(card.row?.wire && !display.destinations && handle ? card.row.wire : card.node.end);
      gesture.current = canEdit
        ? { kind: "move", end: card.node.end, from: at, origin: { x: card.node.x, y: card.node.y }, moved: false }
        : { kind: "pan", from: screen, camera, moved: true };
      return;
    }
    if (wire) {
      onSelect(wire.id);
      gesture.current = { kind: "pan", from: screen, camera, moved: true };
      return;
    }
    gesture.current = { kind: "pan", from: screen, camera, moved: false };
  };

  const move = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (outside(event)) return;
    const at = world(event);
    if (at && wiring) {
      setWiring({ ...wiring, at });
      const over = nodeAt(sch, at);
      setHover(over?.row && over.node.end !== wiring.from.end ? `${over.node.end}:${over.row.cavity}` : null);
    }
    const g = gesture.current;
    if (!g || !at) return;
    if (g.kind === "pan") {
      const dx = event.clientX - g.from.x;
      const dy = event.clientY - g.from.y;
      if (!g.moved && Math.hypot(dx, dy) < CLICK_SLOP) return;
      g.moved = true;
      setMoved({ camera: { ...g.camera, cx: g.camera.cx - dx / g.camera.zoom, cy: g.camera.cy - dy / g.camera.zoom }, fit });
    } else if (g.kind === "move" && camera) {
      const dx = at.x - g.from.x;
      const dy = at.y - g.from.y;
      if (!g.moved && Math.hypot(dx, dy) * camera.zoom < CLICK_SLOP) return;
      g.moved = true;
      setDrag({ end: g.end, at: { x: Math.round((g.origin.x + dx) / 10) * 10, y: Math.round((g.origin.y + dy) / 10) * 10 }, revision: record.revision });
    }
  };

  const up = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (outside(event)) return;
    const at = world(event);
    const g = gesture.current;
    gesture.current = null;
    if (!g) return;
    if (g.kind === "wire") {
      // A drag ends on the far cavity; a click leaves the wire held for a second click.
      if (at && Math.hypot(at.x - g.at.x, at.y - g.at.y) > 6 && finishWire(g.from, at)) setWiring(null);
      setHover(null);
      return;
    }
    if (g.kind === "pan" && !g.moved) onSelect(null);
    if (g.kind === "move" && g.moved && drag) void onApply([placeOp(record.document, harnessId, g.end, drag.at)]);
  };

  const onDest = (from: CavityRef, to: CavityRef | null) => {
    const ops = destOps(harness, shown, from, to);
    if (ops.length) void onApply(ops);
  };
  const viewBox = camera && size.w > 0
    ? `${camera.cx - size.w / 2 / camera.zoom} ${camera.cy - size.h / 2 / camera.zoom} ${size.w / camera.zoom} ${size.h / camera.zoom}`
    : `${sch.bounds.x} ${sch.bounds.y} ${sch.bounds.w} ${sch.bounds.h}`;
  const menuTarget = menu?.target;
  const bound = harness.ends.filter((e) => e.occ);
  const pairs = bound.flatMap((a, i) => bound.slice(i + 1).map((b) => [a, b] as const));

  return (
    <div
      ref={host}
      role="application"
      aria-label="Schematic"
      className="relative min-h-0 min-w-0 flex-1 touch-none overflow-hidden bg-background"
      style={{ backgroundImage: "radial-gradient(hsl(var(--border)) 1px, transparent 1px)", backgroundSize: "20px 20px" }}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={() => { gesture.current = null; }}
      onContextMenu={(event) => {
        event.preventDefault();
        if (outside(event)) return;
        const at = world(event);
        const box = host.current?.getBoundingClientRect();
        if (!at || !box || !canEdit) return;
        const splice = spliceAt(sch, at);
        const card = splice ? null : nodeAt(sch, at);
        const wire = splice || card ? null : wireAt(sch, at);
        const picked = splice?.id ?? wire?.id ?? card?.node.end;
        if (picked) onSelect(picked);
        setMenu({ screen: { x: event.clientX - box.left, y: event.clientY - box.top }, at,
          target: wire ? { wire: wire.id } : splice ? { end: splice.id } : card ? { end: card.node.end } : null });
      }}
      onPaste={(event) => {
        // Spreadsheet rows pasted onto a selected card fill destinations from its first free row.
        const card = sch.nodes.find((n) => n.end === item);
        const start = card?.rows.find((r) => !r.wire && !r.dnc);
        if (!display.destinations || !canEdit || !card || !start) return;
        const ops = pasteOps(harness, shown, card.end, start.cavity, event.clipboardData.getData("text/plain"));
        if (ops.length) {
          event.preventDefault();
          void onApply(ops);
        }
      }}
      data-testid="harness-schematic"
    >
      <svg width="100%" height="100%" viewBox={viewBox} preserveAspectRatio="xMidYMid meet" className="block select-none">
        <SchematicSvg sch={sch} shown={shown} item={item} lit={related(sch, item)} display={display} warnings={warnings}
          hotRow={hover} drawing={wiring ? [wiring.start, wiring.at] : null} canEdit={canEdit} onDest={onDest} />
      </svg>
      <DropdownMenu open={menu !== null} onOpenChange={(open) => !open && setMenu(null)}>
        <DropdownMenuTrigger asChild>
          <span className="pointer-events-none absolute h-0 w-0" style={{ left: menu?.screen.x ?? 0, top: menu?.screen.y ?? 0 }} />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start">
          {menuTarget && "wire" in menuTarget ? (
            <>
              <DropdownMenuItem onSelect={() => void onApply(spliceOps(harness, menuTarget.wire,
                shown.wires.find((w) => w.id === menuTarget.wire)?.route?.[0] ?? null))}>Add splice</DropdownMenuItem>
              <DropdownMenuItem onSelect={() => void onApply(removeOps(harness, menuTarget.wire))}>{`Delete ${menuTarget.wire}`}</DropdownMenuItem>
            </>
          ) : null}
          {menuTarget && "end" in menuTarget ? (
            <DropdownMenuItem onSelect={() => void onApply(removeOps(harness, menuTarget.end))}>{`Remove ${menuTarget.end}`}</DropdownMenuItem>
          ) : null}
          {!menuTarget ? (
            <>
              <DropdownMenuItem onSelect={() => void onApply(addPortOps(harness, "left"))}>Add port left</DropdownMenuItem>
              <DropdownMenuItem onSelect={() => void onApply(addPortOps(harness, "right"))}>Add port right</DropdownMenuItem>
              {pairs.map(([a, b]) => (
                <DropdownMenuItem key={`${a.id}-${b.id}`}
                  onSelect={() => void onApply([{ op: "autowire", harness: harnessId, from: a.id, to: b.id }])}>
                  {`Autowire ${a.id} ↔ ${b.id}`}
                </DropdownMenuItem>
              ))}
              {harness.wires.length ? (
                <DropdownMenuItem onSelect={() => void onApply([{ op: "colour-wires", harness: harnessId, policy: "function" }])}>
                  Colour by function
                </DropdownMenuItem>
              ) : null}
            </>
          ) : null}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
});
