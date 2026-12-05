import { forwardRef, useEffect, useImperativeHandle, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { CircleDot, MousePointer2, Plug, Plus, Spline, Wand2, Palette } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useHotkeys } from "@/hooks/use-hotkeys";

import { snap, type SystemRecord, type SystemView } from "../api";
import { SCH } from "../sheet/theme";
import { FormboardSvg } from "./formboard-svg";
import { boardGeometry, bundleAt, cavityAt, layoutKey, pointAt, type Point } from "./geometry";
import { addEndOps, addWireOp, removeOps, splitOps } from "./ops";

export type HarnessTool = "select" | "wire" | "breakout" | "patch";

const TOOLS: { tool: HarnessTool; title: string; label: string; icon: typeof Plus }[] = [
  { tool: "select", title: "Select (V)", label: "Select", icon: MousePointer2 },
  { tool: "wire", title: "Wire (W)", label: "Wire", icon: Spline },
  { tool: "breakout", title: "Breakout (J)", label: "Breakout", icon: CircleDot },
  { tool: "patch", title: "Patch (P)", label: "Patch", icon: Plug },
];

interface Camera {
  cx: number;
  cy: number;
  zoom: number;
}

const CLICK_SLOP = 4;

type Gesture =
  | { kind: "pan"; from: Point; camera: Camera; moved: boolean }
  | { kind: "move"; id: string; from: Point; origin: Point; moved: boolean };

interface HarnessEditorProps {
  record: SystemRecord;
  view: SystemView | undefined;
  harnessId: string;
  canEdit: boolean;
  /** The page's selection: `harness/item`, or the harness id. */
  selected: string | null;
  onSelect: (id: string | null) => void;
  onApply: (ops: Record<string, unknown>[]) => Promise<boolean>;
  /** Esc with the Select tool already on: the designer steps back. */
  onEscape: () => void;
}

/** What the designer's bottom toolbar drives. */
export interface CanvasHandle {
  zoom: (factor: number) => void;
  fit: () => void;
}

/** A harness's formboard editor (PHASE2-DESIGN §6): ends, breakouts, patches and bundles; V W J P E F. */
export const HarnessEditor = forwardRef<CanvasHandle, HarnessEditorProps>(function HarnessEditor(
  { record, view, harnessId, canEdit, selected, onSelect, onApply, onEscape }, ref,
) {
  const harness = record.document.harnesses?.find((h) => h.id === harnessId);
  const shown = view?.harnesses?.find((h) => h.id === harnessId);
  const host = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [tool, setTool] = useState<HarnessTool>("select");
  const [fit, setFit] = useState(0);
  const [moved, setMoved] = useState<{ camera: Camera; fit: number } | null>(null);
  const gesture = useRef<Gesture | null>(null);
  const [drag, setDrag] = useState<{ id: string; at: Point; revision: number } | null>(null);
  const [held, setHeld] = useState<{ end: string; cavity: string; at: Point } | null>(null);
  const [cursor, setCursor] = useState<Point | null>(null);
  const [endMenu, setEndMenu] = useState(false);
  const from = tool === "wire" ? held : null;
  const inner = selected?.startsWith(`${harnessId}/`) ? selected.slice(harnessId.length + 1) : null;

  const board = useMemo(() => (harness ? boardGeometry(record.document, harness, shown, {
    allCavities: tool === "wire",
    moved: drag && drag.revision === record.revision ? drag : null,
  }) : null), [record.document, record.revision, harness, shown, tool, drag]);

  useEffect(() => {
    const element = host.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => setSize({ w: entry.contentRect.width, h: entry.contentRect.height }));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const fitted: Camera | null = board && size.w > 0 && size.h > 0 ? {
    cx: board.bounds.x + board.bounds.w / 2, cy: board.bounds.y + board.bounds.h / 2,
    zoom: Math.min(size.w / board.bounds.w, size.h / board.bounds.h, 12) * 0.95,
  } : null;
  const camera = moved && moved.fit === fit ? moved.camera : fitted;
  useImperativeHandle(ref, () => ({
    zoom: (factor) => {
      if (camera) setMoved({ camera: { ...camera, zoom: Math.min(80, Math.max(0.2, camera.zoom * factor)) }, fit });
    },
    fit: () => setFit((n) => n + 1),
  }), [camera, fit]);

  useEffect(() => {
    const element = host.current;
    if (!element) return;
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      const box = element.getBoundingClientRect();
      setMoved((prev) => {
        const cam = prev && prev.fit === fit ? prev.camera : fitted;
        if (!cam) return prev;
        const zoom = Math.min(80, Math.max(0.2, cam.zoom * Math.exp(-Math.sign(event.deltaY) * Math.min(24, Math.abs(event.deltaY)) * 0.005)));
        const sx = event.clientX - box.left - box.width / 2;
        const sy = event.clientY - box.top - box.height / 2;
        return { camera: { zoom, cx: cam.cx + sx / cam.zoom - sx / zoom, cy: cam.cy + sy / cam.zoom - sy / zoom }, fit };
      });
    };
    element.addEventListener("wheel", onWheel, { passive: false });
    return () => element.removeEventListener("wheel", onWheel);
  });

  const pick = (next: HarnessTool) => {
    if (next !== "select" && !canEdit) return;
    setTool(next);
    setHeld(null);
  };

  const remove = () => {
    if (!harness || !inner || !canEdit) return;
    const ops = removeOps(harness, inner);
    if (ops.length) void onApply(ops).then((done) => done && onSelect(harnessId));
  };

  useHotkeys([
    { combo: "escape", handler: () => (tool === "select" ? onEscape() : pick("select")) },
    { combo: "v", handler: () => pick("select") },
    { combo: "w", handler: () => pick("wire") },
    { combo: "j", handler: () => pick("breakout") },
    { combo: "p", handler: () => pick("patch") },
    { combo: "e", handler: () => canEdit && setEndMenu(true) },
    { combo: "f", handler: () => setFit((n) => n + 1) },
    { combo: "home", handler: () => setFit((n) => n + 1) },
    { combo: "delete", handler: remove },
    { combo: "backspace", handler: remove },
  ], { enabled: Boolean(harness) });

  if (!harness || !board) return <div className="flex-1" />;

  const world = (event: { clientX: number; clientY: number }): Point | null => {
    const box = host.current?.getBoundingClientRect();
    if (!box || !camera) return null;
    return { x: camera.cx + (event.clientX - box.left - box.width / 2) / camera.zoom, y: camera.cy + (event.clientY - box.top - box.height / 2) / camera.zoom };
  };
  const select = (id: string | null) => onSelect(id ? `${harnessId}/${id}` : harnessId);

  const down = (event: ReactPointerEvent<HTMLDivElement>) => {
    const at = world(event);
    if (!at || !camera) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    const screen = { x: event.clientX, y: event.clientY };
    if (event.button !== 0) {
      gesture.current = { kind: "pan", from: screen, camera, moved: true };
      return;
    }
    if (tool === "wire") {
      const hit = cavityAt(board, at);
      if (hit && !hit.cavity.wire) {
        if (!from) {
          setHeld({ end: hit.end, cavity: hit.cavity.number, at: hit.cavity.at });
        } else if (hit.end !== from.end) {
          void onApply([addWireOp(harness, { end: from.end, cavity: from.cavity }, { end: hit.end, cavity: hit.cavity.number })]);
          setHeld(null);
        }
        return;
      }
      setHeld(null);
    }
    if (tool === "breakout" || tool === "patch") {
      const bundle = bundleAt(board, at);
      if (bundle) {
        const split = splitOps(harness, bundle.id, tool);
        void onApply(split.ops).then((done) => {
          if (done) select(split.id);
          setTool("select");
        });
        return;
      }
    }
    if (tool === "select") {
      const hit = cavityAt(board, at);
      if (hit?.cavity.wire) {
        select(hit.cavity.wire);
        gesture.current = { kind: "pan", from: screen, camera, moved: true };
        return;
      }
      const point = pointAt(board, at);
      if (point) {
        select(point.id);
        const origin = point.kind === "breakout" ? { x: point.x + point.w / 2, y: point.y + point.h / 2 } : { x: point.x, y: point.y };
        gesture.current = canEdit
          ? { kind: "move", id: point.id, from: at, origin, moved: false }
          : { kind: "pan", from: screen, camera, moved: true };
        return;
      }
      const bundle = bundleAt(board, at);
      if (bundle) {
        select(bundle.id);
        gesture.current = { kind: "pan", from: screen, camera, moved: true };
        return;
      }
    }
    gesture.current = { kind: "pan", from: screen, camera, moved: false };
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
      setMoved({ camera: { ...g.camera, cx: g.camera.cx - dx / g.camera.zoom, cy: g.camera.cy - dy / g.camera.zoom }, fit });
    } else if (at && camera) {
      const dx = at.x - g.from.x;
      const dy = at.y - g.from.y;
      if (!g.moved && Math.hypot(dx, dy) * camera.zoom < CLICK_SLOP) return;
      g.moved = true;
      setDrag({ id: g.id, at: { x: snap(g.origin.x + dx), y: snap(g.origin.y + dy) }, revision: record.revision });
    }
  };

  const up = () => {
    const g = gesture.current;
    gesture.current = null;
    if (!g) return;
    if (g.kind === "pan" && !g.moved && tool === "select") select(null);
    if (g.kind === "move" && g.moved && drag) {
      void onApply([{ op: "set-layout", items: { [layoutKey(harnessId, g.id)]: { x: drag.at.x, y: drag.at.y } } }]);
    }
  };

  const used = new Set([
    ...(record.document.harnesses ?? []).flatMap((h) => h.ends.map((e) => `${e.occ}/${e.conn}`)),
    ...(record.document.connections ?? []).flatMap((c) => [`${c.a.occ}/${c.a.conn}`, `${c.b.occ}/${c.b.conn}`]),
  ]);
  const free = (view?.occurrences ?? []).flatMap((o) => o.connectors.flatMap((c) =>
    used.has(`${o.id}/${c.name}`) ? [] : [{ occ: o.id, occurrence: o.name, conn: c.name }]));
  const attach = inner && (harness.ends.some((e) => e.id === inner) || harness.nodes.some((n) => n.id === inner))
    ? inner : harness.nodes[0]?.id ?? harness.ends[0]?.id ?? null;
  const addEnd = (occ: string, conn: string) => {
    const made = addEndOps(harness, occ, conn, attach);
    void onApply(made.ops).then((done) => done && select(made.id));
  };
  const pairs = harness.ends.flatMap((a, i) => harness.ends.slice(i + 1).map((b) => [a, b] as const));
  const wireColours = new Map(harness.wires.flatMap((w) => (w.colour ? [[w.id, w.colour] as const] : [])));
  const hotRow = from ? `${from.end}:${from.cavity}` : null;
  const viewBox = camera && size.w > 0
    ? `${camera.cx - size.w / 2 / camera.zoom} ${camera.cy - size.h / 2 / camera.zoom} ${size.w / camera.zoom} ${size.h / camera.zoom}`
    : `${board.bounds.x} ${board.bounds.y} ${board.bounds.w} ${board.bounds.h}`;

  return (
    <div className="flex min-h-0 min-w-0 flex-1">
      <div
        ref={host}
        role="application"
        aria-label="Formboard"
        className="relative min-h-0 min-w-0 flex-1 touch-none overflow-hidden"
        style={{ background: SCH.sheetBackground, cursor: tool === "select" ? "default" : "crosshair" }}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={() => { gesture.current = null; }}
        onPointerLeave={() => setCursor(null)}
        onContextMenu={(event) => event.preventDefault()}
        data-testid="harness-formboard"
      >
        <svg width="100%" height="100%" viewBox={viewBox} preserveAspectRatio="xMidYMid meet" className="block select-none">
          <FormboardSvg board={board} selected={inner} wireColours={wireColours} hot={hotRow}
            drawing={from && cursor ? [from.at, cursor] : null} />
        </svg>
      </div>
      <nav className="flex w-11 shrink-0 flex-col items-center gap-1 border-l bg-card py-2" aria-label="Harness tools">
        {TOOLS.map(({ tool: t, title, label, icon: Icon }) => (
          <Button key={t} variant={tool === t ? "secondary" : "ghost"} size="icon-sm" title={title} aria-label={label}
            aria-pressed={tool === t} disabled={t !== "select" && !canEdit} onClick={() => pick(t)}>
            <Icon className="h-4 w-4" />
          </Button>
        ))}
        <DropdownMenu open={endMenu} onOpenChange={setEndMenu}>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon-sm" title="Add end (E)" aria-label="Add end" disabled={!canEdit || !free.length}>
              <Plus className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent side="left" align="start" className="max-h-80 overflow-y-auto">
            {free.map((c) => (
              <DropdownMenuItem key={`${c.occ}/${c.conn}`} onSelect={() => addEnd(c.occ, c.conn)}>
                <span className="min-w-0 flex-1 truncate">{c.occurrence}</span>
                <span className="font-mono text-xs text-muted-foreground">{c.conn}</span>
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon-sm" title="Autowire" aria-label="Autowire" disabled={!canEdit || !pairs.length}>
              <Wand2 className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent side="left" align="start">
            <DropdownMenuLabel>Autowire</DropdownMenuLabel>
            {pairs.map(([a, b]) => (
              <DropdownMenuItem key={`${a.id}-${b.id}`}
                onSelect={() => void onApply([{ op: "autowire", harness: harnessId, from: a.id, to: b.id }])}>
                {a.id.toUpperCase()} {a.conn} ↔ {b.id.toUpperCase()} {b.conn}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
        <Button variant="ghost" size="icon-sm" title="Colour by function" aria-label="Colour by function"
          disabled={!canEdit || !harness.wires.length}
          onClick={() => void onApply([{ op: "colour-wires", harness: harnessId, policy: "function" }])}>
          <Palette className="h-4 w-4" />
        </Button>
      </nav>
    </div>
  );
});
