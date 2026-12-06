import { forwardRef, useEffect, useImperativeHandle, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";

import { useHotkeys } from "@/hooks/use-hotkeys";

import type { SystemRecord, ViewFinding, ViewHarness } from "../api";
import { destOps, pasteOps, type CavityRef } from "./destinations";
import { findingItem } from "./harness-tables";
import { CanvasMenu, type Menu } from "./canvas-menu";
import { addWireOp, removeOps } from "./ops";
import { groupAt } from "./groups";
import { handleAt, nodeAt, placeOp, related, schematic, spliceAt, waypointAt, wireAt, type Point } from "./schematic";
import { GRID, insertIndex, nearestSegment, snap, waypointsOp } from "./waypoints";
import { SchematicSvg, type SchematicDisplay } from "./schematic-svg";
import { adds, toggleWire } from "./multi";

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
  | { kind: "move"; ends: { id: string; origin: Point }[]; from: Point; moved: boolean }
  | { kind: "wire"; from: CavityRef; at: Point }
  | { kind: "bend"; wire: string; index: number; from: Point; origin: Point[]; moved: boolean };

/** Arrow-key nudges: one grid step, five with Shift. */
const NUDGES: [string, number, number][] = [["arrowleft", -1, 0], ["arrowright", 1, 0], ["arrowup", 0, -1], ["arrowdown", 0, 1]];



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
  const [drag, setDrag] = useState<{ at: Record<string, Point>; revision: number } | null>(null);
  const [wiring, setWiring] = useState<{ from: CavityRef; start: Point; at: Point } | null>(null);
  const [menu, setMenu] = useState<Menu | null>(null);
  const [hover, setHover] = useState<string | null>(null);
  const [bend, setBend] = useState<{ wire: string; points: Point[]; revision: number } | null>(null);

  const movedCard = drag && drag.revision === record.revision ? drag.at : null;
  const bent = bend && bend.revision === record.revision ? bend : null;
  const sch = useMemo(() => (harness ? schematic(record.document, harness, shown, {
    destinations: display.destinations, moved: movedCard, bent,
    pinouts: display.pinouts && !display.destinations ? (display.boardSide ? "board" : "mating") : null,
    groups: display.groups && !display.destinations, wiring: display.wiring && !display.destinations,
  }) : null),
    [record.document, harness, shown, display.destinations, display.pinouts, display.boardSide, display.groups, display.wiring, movedCard, bent]);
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
    ...NUDGES.flatMap(([key, dx, dy]) => [1, 5].map((step) => ({
      combo: step > 1 ? `shift+${key}` : key, handler: () => nudge(dx * step * GRID, dy * step * GRID),
    }))),
  ]);

  /** Move the selected card or splice by (dx, dy). */
  function nudge(dx: number, dy: number) {
    if (!sch || !canEdit || !item) return;
    const at = sch.nodes.find((n) => n.end === item) ?? sch.splices.find((x) => x.id === item);
    if (at) void onApply([placeOp(record.document, harnessId, item, { x: at.x + dx, y: at.y + dy })]);
  }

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
    const grabbed = display.destinations || !canEdit ? null : waypointAt(sch, item, at);
    if (grabbed) {
      gesture.current = { kind: "bend", wire: grabbed.wire.id, index: grabbed.index, from: at, origin: grabbed.wire.waypoints, moved: false };
      return;
    }
    const splice = display.destinations ? null : spliceAt(sch, at);
    if (splice) {
      onSelect(splice.id);
      gesture.current = canEdit
        ? { kind: "move", ends: [{ id: splice.id, origin: { x: splice.x, y: splice.y } }], from: at, moved: false }
        : { kind: "pan", from: screen, camera, moved: true };
      return;
    }
    const wire = display.destinations ? null : wireAt(sch, at);
    const group = canEdit ? groupAt(sch.groups, at) : null;
    if (group) {
      const members = new Set(group.ends);
      const origins = sch.nodes.flatMap((n) => (members.has(n.end) ? [{ id: n.end, origin: { x: n.x, y: n.y } }] : []));
      gesture.current = { kind: "move", ends: origins, from: at, moved: false };
      return;
    }
    const card = nodeAt(sch, at);
    if (card) {
      onSelect(card.row?.wire && !display.destinations && handle ? card.row.wire : card.node.end);
      gesture.current = canEdit
        ? { kind: "move", ends: [{ id: card.node.end, origin: { x: card.node.x, y: card.node.y } }], from: at, moved: false }
        : { kind: "pan", from: screen, camera, moved: true };
      return;
    }
    if (wire) {
      onSelect(adds(event) ? toggleWire(item, wire.id, shown.wires) : wire.id);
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
      setDrag({ at: Object.fromEntries(g.ends.map((e) => [e.id, snap({ x: e.origin.x + dx, y: e.origin.y + dy })])), revision: record.revision });
    } else if (g.kind === "bend" && camera) {
      const dx = at.x - g.from.x;
      const dy = at.y - g.from.y;
      if (!g.moved && Math.hypot(dx, dy) * camera.zoom < CLICK_SLOP) return;
      g.moved = true;
      const points = g.origin.map((p, i) => (i === g.index ? snap({ x: p.x + dx, y: p.y + dy }) : p));
      setBend({ wire: g.wire, points, revision: record.revision });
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
    if (g.kind === "move" && g.moved && drag) void onApply(Object.entries(drag.at).map(([id, to]) => placeOp(record.document, harnessId, id, to)));
    if (g.kind === "bend" && g.moved && bend) void onApply([waypointsOp(record.document, harnessId, g.wire, bend.points)]);
  };

  /** Double-click a wire to add a waypoint there; double-click a waypoint to take it away. */
  const doubleClick = (event: React.MouseEvent<HTMLDivElement>) => {
    if (outside(event) || !canEdit || display.destinations) return;
    const at = world(event);
    if (!at) return;
    const grabbed = waypointAt(sch, item, at);
    if (grabbed) {
      const points = grabbed.wire.waypoints.filter((_, i) => i !== grabbed.index);
      void onApply([waypointsOp(record.document, harnessId, grabbed.wire.id, points)]);
      return;
    }
    if (nodeAt(sch, at) || spliceAt(sch, at)) return;
    const wire = wireAt(sch, at);
    if (!wire) return;
    const points = [...wire.waypoints];
    points.splice(insertIndex(wire.waypointAt, nearestSegment(wire.points, at)), 0, snap(at));
    onSelect(wire.id);
    void onApply([waypointsOp(record.document, harnessId, wire.id, points)]);
  };

  const onDest = (from: CavityRef, to: CavityRef | null) => {
    const ops = destOps(harness, shown, from, to);
    if (ops.length) void onApply(ops);
  };
  const viewBox = camera && size.w > 0
    ? `${camera.cx - size.w / 2 / camera.zoom} ${camera.cy - size.h / 2 / camera.zoom} ${size.w / camera.zoom} ${size.h / camera.zoom}`
    : `${sch.bounds.x} ${sch.bounds.y} ${sch.bounds.w} ${sch.bounds.h}`;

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
      onDoubleClick={doubleClick}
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
        <SchematicSvg sch={sch} shown={shown} item={item} lit={related(sch, item, shown.bundles)} display={display} warnings={warnings}
          hotRow={hover} drawing={wiring ? [wiring.start, wiring.at] : null} canEdit={canEdit} onDest={onDest} />
      </svg>
      <CanvasMenu menu={menu} onClose={() => setMenu(null)} record={record} harness={harness} shown={shown} sch={sch}
        onApply={onApply} />
    </div>
  );
});
