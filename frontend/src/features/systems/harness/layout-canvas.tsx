import { useState, type PointerEvent as ReactPointerEvent } from "react";
import { Maximize2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import type { SystemDocument, ViewHarness } from "../api";
import { useSvgViewport } from "../use-svg-viewport";
import type { Point } from "./geometry";
import { facings, joined, places, unrouted, type Place } from "./layout-model";
import { designator, endTitle, mm } from "./model";

type Drag =
  | { kind: "pan"; x: number; y: number; cx: number; cy: number; moved: boolean }
  | { kind: "item"; id: string; from: Point; start: Point; at: Point; moved: boolean }
  | { kind: "bundle"; from: string; at: Point; over: string | null };

/** How thick a bundle is drawn, by its diameter. */
const thickness = (diameter: number | null) => (diameter === null ? 10 : Math.min(36, Math.max(8, diameter * 2.5)));
const line = (p: Point, q: Point) => `M${p.x} ${p.y}L${q.x} ${q.y}`;
const degrees = (way: Point) => (Math.atan2(way.y, way.x) * 180) / Math.PI;
const WRAP: Record<string, string | undefined> = { braid: "2 2", tape: "12 3" };
const HALO = { paintOrder: "stroke", strokeWidth: 5, strokeLinejoin: "round" } as const;

/** An end or inner part, drawn with the harness leaving to the right. */
function Shape({ place, girth }: { place: Place; girth: number }) {
  if (place.node) {
    if (place.node.kind === "branch") return <circle r={girth / 2 + (place.node.coverings?.length ? 7 : 1)} />;
    if (place.node.kind === "splice") return <rect x={-16} y={-girth / 2 - 3} width={32} height={girth + 6} rx={5} />;
    if (place.node.kind === "resistor") return <><rect x={-18} y={-9} width={36} height={18} rx={3} /><path d="M-9 -9V9M-2 -9V9M8 -9V9" /></>;
    return <><rect x={-18} y={-9} width={36} height={18} rx={3} /><path d="M10 -9V9" strokeWidth={4} /></>;
  }
  if (place.end!.kind === "terminal") return <><path d="M0 -5H-14V5H0Z" /><circle cx={-24} r={11} /><circle cx={-24} r={5} className="fill-background" /></>;
  if (place.end!.kind === "lead") return <><path d="M0 -4H-12V4H0Z" /><path d="M-12 -2H-26M-12 2H-26" /></>;
  const half = Math.min(34, Math.max(13, 9 + place.end!.pins.length * 0.4));
  const neck = Math.min(half, girth / 2 + 3);
  const teeth = Math.max(3, Math.floor(half / 5));
  return (
    <>
      <path d={`M0 ${-neck}L-14 ${-half}V${half}L0 ${neck}Z`} />
      <rect x={-46} y={-half} width={32} height={half * 2} rx={3} />
      <path d={Array.from({ length: teeth }, (_, i) => `M-46 ${-half + ((i + 0.5) * half * 2) / teeth}H-52`).join("")} strokeWidth={2} />
    </>
  );
}

/** The harness as laid out: ends, branches and bundles. Drag from a place's dot to run a bundle. */
export function LayoutCanvas({ document, harness, selected, lit, canEdit, fitRequest, cancelled, onSelect, onPlace, onBundle, onFit }: {
  document: SystemDocument; harness: ViewHarness; selected: string[]; lit: ReadonlySet<string> | null; canEdit: boolean; fitRequest: number; cancelled: number;
  onSelect: (ids: string[]) => void; onPlace: (id: string, at: Point) => void; onBundle: (a: string, b: string) => void; onFit: () => void;
}) {
  const [drag, setDrag] = useState<{ value: Drag; epoch: number } | null>(null);
  const live = drag?.epoch === cancelled ? drag.value : null;
  const set = (value: Drag | null) => setDrag(value && { value, epoch: cancelled });
  const settled = places(document, harness);
  const all = settled.map((p): Place => (live?.kind === "item" && live.id === p.id ? { ...p, ...live.at } : p));
  const at = new Map(all.map((p) => [p.id, p]));
  const facing = facings(all, harness.bundles);
  const girths = new Map(all.map((p) => [p.id, Math.max(10, ...harness.bundles.filter((b) => b.a === p.id || b.b === p.id).map((b) => thickness(b.diameterMm)))]));
  const loose = unrouted(harness);
  const [xs, ys] = [settled.map((p) => p.x), settled.map((p) => p.y)];
  const bounds = settled.length ? {
    x: Math.min(...xs) - 210, y: Math.min(...ys) - 90, w: Math.max(...xs) - Math.min(...xs) + 420, h: Math.max(...ys) - Math.min(...ys) + 180,
  } : null;
  const { host, camera, setCamera, world, viewBox } = useSvgViewport(bounds, { fitRequest, minZoom: 0.1, maxZoom: 4, fitPadding: 0.92, maxFitZoom: 1.5 });
  const wires = harness.wires.filter((w) => selected.includes(w.id));
  const route = new Set(wires.flatMap((w) => w.route));
  const why = (a: string, b: string) => (a === b ? "Same place" : joined(harness.bundles, a, b) ? "Already joined" : null);

  const hitOf = (event: ReactPointerEvent) => {
    const hit = window.document.elementFromPoint(event.clientX, event.clientY);
    return { item: hit?.closest("[data-item]")?.getAttribute("data-item") ?? null, dot: hit?.closest("[data-dot]")?.getAttribute("data-dot") ?? null };
  };
  const down = (event: ReactPointerEvent) => {
    if ((event.button !== 0 && event.button !== 1) || (event.target as Element).closest("[data-overlay]")) return;
    const point = world(event);
    if (!point || !camera) return;
    host.current?.setPointerCapture(event.pointerId);
    const { item, dot } = hitOf(event);
    const place = item ? at.get(item) : undefined;
    if (event.button === 0 && dot && canEdit) set({ kind: "bundle", from: dot, at: point, over: null });
    else if (event.button === 0 && place && canEdit) set({ kind: "item", id: place.id, from: place, start: point, at: { x: place.x, y: place.y }, moved: false });
    else set({ kind: "pan", x: event.clientX, y: event.clientY, cx: camera.cx, cy: camera.cy, moved: false });
  };
  const move = (event: ReactPointerEvent) => {
    const point = world(event);
    if (!live || !point || !camera) return;
    if (live.kind === "pan") {
      const [dx, dy] = [event.clientX - live.x, event.clientY - live.y];
      if (!live.moved && Math.hypot(dx, dy) < 4) return;
      setCamera({ ...camera, cx: live.cx - dx / camera.zoom, cy: live.cy - dy / camera.zoom });
      if (!live.moved) set({ ...live, moved: true });
    } else if (live.kind === "item") {
      const [dx, dy] = [point.x - live.start.x, point.y - live.start.y];
      if (!live.moved && Math.hypot(dx, dy) * camera.zoom < 4) return;
      // A view that still fits itself would jump when the part lands.
      if (!live.moved) setCamera(camera);
      set({ ...live, moved: true, at: { x: Math.round((live.from.x + dx) / 10) * 10, y: Math.round((live.from.y + dy) / 10) * 10 } });
    } else {
      const { item, dot } = hitOf(event);
      const over = dot ?? item;
      set({ ...live, at: point, over: over && over !== live.from && at.has(over) ? over : null });
    }
  };
  const up = (event: ReactPointerEvent) => {
    if (!live) return;
    const { item, dot } = hitOf(event);
    set(null);
    if (live.kind === "bundle" && live.over) { if (!why(live.from, live.over)) onBundle(live.from, live.over); return; }
    if (live.kind === "item" && live.moved) return onPlace(live.id, live.at);
    if (live.kind === "pan" && live.moved) return;
    onSelect(item ?? dot ? [(item ?? dot)!] : []);
  };
  const ghost = live?.kind === "bundle" ? live : null;
  const problem = ghost?.over ? why(ghost.from, ghost.over) : null;

  return (
    <div ref={host} role="application" aria-label="Layout" className={cn("relative min-h-0 flex-1 touch-none overflow-hidden bg-background", live?.kind === "pan" && live.moved && "cursor-grabbing")}
      onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={() => set(null)}>
      {viewBox ? (
        <svg className="absolute inset-0 size-full" viewBox={viewBox}>
          <defs>
            <pattern id="formboard" width={50} height={50} patternUnits="userSpaceOnUse"><circle cx={25} cy={25} r={1.2} className="fill-border" /></pattern>
          </defs>
          <rect x={-1e5} y={-1e5} width={2e5} height={2e5} fill="url(#formboard)" />
          {loose.map(({ a, b, wires: carried }) => {
            const [p, q] = [at.get(a), at.get(b)];
            if (!p || !q) return null;
            return (
              <g key={`${a} ${b}`} pointerEvents="none" opacity={lit && !carried.some((x) => lit.has(x)) ? 0.2 : 1}>
                <path d={line(p, q)} strokeWidth={1.5} strokeDasharray="6 5" className="stroke-warning" />
                <text x={(p.x + q.x) / 2} y={(p.y + q.y) / 2 - 6} fontSize={11} textAnchor="middle" style={HALO} className="select-none fill-warning stroke-background">{carried.length}</text>
              </g>
            );
          })}
          {/* All the edges, then all the tubes, so that bundles run into each other where they meet. */}
          {(["edge", "tube"] as const).map((layer) => (
            <g key={layer}>
              {harness.bundles.map((b) => {
                const [p, q] = [at.get(b.a), at.get(b.b)];
                if (!p || !q) return null;
                const width = thickness(b.diameterMm);
                const dim = lit && !b.wires.some((x) => lit.has(x)) ? 0.2 : 1;
                if (layer === "edge") {
                  const on = selected.includes(b.id) || route.has(b.id);
                  return <path key={b.id} d={line(p, q)} opacity={dim} strokeWidth={width + (on ? 8 : 3)} strokeLinecap="round" className={on ? "stroke-primary" : "stroke-foreground/70"} />;
                }
                const cover = b.coverings?.[0]?.kind;
                return (
                  <g key={b.id} data-item={b.id} className="cursor-pointer" opacity={dim}>
                    <path d={line(p, q)} stroke="transparent" strokeWidth={width + 14} />
                    <path d={line(p, q)} strokeWidth={width} strokeLinecap="round" className="stroke-muted" />
                    {cover ? <path d={line(p, q)} strokeWidth={width} strokeDasharray={WRAP[cover]} className="stroke-muted-foreground/60" /> : null}
                  </g>
                );
              })}
            </g>
          ))}
          {all.map((p) => {
            const on = selected.includes(p.id);
            const target = ghost !== null && !why(ghost.from, p.id);
            const way = facing.get(p.id)!;
            const girth = girths.get(p.id)!;
            const text = p.end ? { x: p.x - way.x * 62, y: p.y - way.y * 62 } : { x: p.x, y: p.y + girth / 2 + 12 };
            const sideways = p.end !== undefined && Math.abs(way.x) > 0.5;
            const anchor = !sideways ? "middle" : way.x > 0 ? "end" : "start";
            const lift = p.end && !sideways ? (way.y > 0 ? -16 : 12) : 0;
            return (
              <g key={p.id} data-item={p.id} className={cn("group", canEdit ? "cursor-grab" : "cursor-pointer")}>
                <g transform={`translate(${p.x} ${p.y}) rotate(${degrees(way)})`} strokeWidth={on || target ? 2.5 : 1.5}
                  className={cn(p.node?.kind === "branch" ? "fill-muted" : "fill-secondary", target ? "stroke-success" : on ? "stroke-primary" : "stroke-foreground/70")}>
                  <Shape place={p} girth={girth} />
                </g>
                <text x={text.x} y={text.y + lift + (p.end ? 0 : 6)} fontSize={p.end ? 13 : 11} textAnchor={anchor} style={HALO} className="select-none fill-foreground stroke-background font-semibold">{designator(p.id)}</text>
                {p.end ? <text x={text.x} y={text.y + lift + 15} fontSize={11} textAnchor={anchor} style={HALO} className="select-none fill-muted-foreground stroke-background">{endTitle(p.end).slice(0, 30)}</text> : null}
                {canEdit ? (
                  <circle data-dot={p.id} cx={p.x} cy={p.end ? p.y : p.y - girth / 2 - 10} r={target ? 8 : 6} strokeWidth={1.5}
                    className={cn("cursor-crosshair transition-opacity group-hover:opacity-100", target ? "fill-success stroke-background" : "fill-background stroke-primary", target || on || ghost?.from === p.id ? "opacity-100" : "opacity-0")} />
                ) : null}
              </g>
            );
          })}
          {harness.bundles.map((b) => {
            const [p, q] = [at.get(b.a), at.get(b.b)];
            if (!p || !q) return null;
            // Along the run, and never upside down.
            const [from, to] = p.x <= q.x ? [p, q] : [q, p];
            const angle = degrees({ x: to.x - from.x, y: to.y - from.y });
            return (
              <text key={b.id} data-item={b.id} transform={`translate(${(p.x + q.x) / 2} ${(p.y + q.y) / 2}) rotate(${angle})`} y={-thickness(b.diameterMm) / 2 - 8} fontSize={12} textAnchor="middle" style={HALO}
                opacity={lit && !b.wires.some((x) => lit.has(x)) ? 0.2 : 1} className="cursor-pointer select-none stroke-background tabular-nums">
                <tspan className={b.lengthMm === undefined ? "fill-warning font-medium" : "fill-foreground font-medium"}>{b.lengthMm === undefined ? "No length" : `${mm(b.lengthMm)} mm`}</tspan>
                <tspan className="fill-muted-foreground">{`  ${b.designator} · ${b.wires.length} ${b.wires.length === 1 ? "wire" : "wires"}`}</tspan>
              </text>
            );
          })}
          {ghost ? (
            <g pointerEvents="none">
              <path d={`M${at.get(ghost.from)!.x} ${at.get(ghost.from)!.y}L${ghost.at.x} ${ghost.at.y}`} strokeWidth={5} strokeDasharray="10 7" className={problem ? "stroke-destructive" : "stroke-primary"} />
              {problem ? <text x={ghost.at.x + 14} y={ghost.at.y - 12} fontSize={12} className="fill-destructive font-medium">{problem}</text> : null}
            </g>
          ) : null}
        </svg>
      ) : null}
      <div data-overlay className="absolute bottom-2 left-2 rounded-md border bg-card p-0.5">
        <Button size="icon-xs" variant="ghost" title="Fit (F)" aria-label="Fit" onClick={onFit}><Maximize2 /></Button>
      </div>
    </div>
  );
}
