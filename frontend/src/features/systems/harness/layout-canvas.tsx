import { useState, type PointerEvent as ReactPointerEvent } from "react";
import { Maximize2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import type { SystemDocument, ViewHarness } from "../api";
import { useSvgViewport } from "../use-svg-viewport";
import type { Point } from "./geometry";
import { facings, joined, places, unrouted, type Place } from "./layout-model";
import { Coverings, degrees, Fitted, LayoutDefs, Shape } from "./layout-symbols";
import { girth, loom, STRAND } from "./loom";
import { designator, endTitle, mm, WIRE_COLOURS } from "./model";

type Drag =
  | { kind: "pan"; x: number; y: number; cx: number; cy: number; moved: boolean }
  | { kind: "item"; id: string; from: Point; start: Point; at: Point; moved: boolean }
  | { kind: "bundle"; from: string; at: Point; over: string | null };

const line = (p: Point, q: Point) => `M${p.x} ${p.y}L${q.x} ${q.y}`;
const HALO = { paintOrder: "stroke", strokeWidth: 5, strokeLinejoin: "round" } as const;
/** Undyed wires differ a little, so that they read as wires. */
const SHADE = [0.95, 0.7, 0.82, 0.62];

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
  const girths = new Map(all.map((p) => [p.id, Math.max(10, ...harness.bundles.filter((b) => b.a === p.id || b.b === p.id).map(girth))]));
  const { runs, joins, strands } = loom(all, harness);
  const loose = unrouted(harness);
  const [xs, ys] = [settled.map((p) => p.x), settled.map((p) => p.y)];
  const bounds = settled.length ? {
    x: Math.min(...xs) - 160, y: Math.min(...ys) - 90, w: Math.max(...xs) - Math.min(...xs) + 320, h: Math.max(...ys) - Math.min(...ys) + 180,
  } : null;
  const { host, camera, setCamera, world, viewBox } = useSvgViewport(bounds, { fitRequest, minZoom: 0.1, maxZoom: 4, fitPadding: 0.92, maxFitZoom: 1.5 });
  const wires = harness.wires.filter((w) => selected.includes(w.id));
  const followed = new Set(wires.map((w) => w.id));
  const dimmed = (carried: string[]) => (lit && !carried.some((x) => lit.has(x)) ? 0.2 : 1);
  // Coverings clear when a wire under them is being looked at.
  const seeThrough = lit !== null || followed.size > 0;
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
          <LayoutDefs />
          <rect x={-1e5} y={-1e5} width={2e5} height={2e5} fill="url(#hl-board)" />
          {loose.map(({ a, b, wires: carried }) => {
            const [p, q] = [at.get(a), at.get(b)];
            if (!p || !q) return null;
            return (
              <g key={`${a} ${b}`} pointerEvents="none" opacity={dimmed(carried)}>
                <path d={line(p, q)} strokeWidth={1.5} strokeDasharray="6 5" className="stroke-warning" />
                <text x={(p.x + q.x) / 2} y={(p.y + q.y) / 2 - 6} fontSize={11} textAnchor="middle" style={HALO} className="select-none fill-warning stroke-background">{carried.length}</text>
              </g>
            );
          })}
          {runs.map(({ bundle: b, from, to, width }) => (
            <g key={b.id} data-item={b.id} className="cursor-pointer" opacity={dimmed(b.wires)}>
              <path d={line(from, to)} stroke="transparent" strokeWidth={width + 16} />
              {selected.includes(b.id) ? <path d={line(from, to)} strokeWidth={width + 16} strokeLinecap="round" className="stroke-primary/45" /> : null}
              {b.wires.length ? null : <path d={line(from, to)} strokeWidth={width} strokeDasharray="10 6" className="stroke-muted-foreground/60" />}
            </g>
          ))}
          {/* What wires lie on: all the edges, then all the fills, so that one bundle runs into the next. */}
          {([["stroke-foreground/55", 5], ["stroke-background", 2]] as const).map(([look, more]) => (
            <g key={look} pointerEvents="none" className={look} opacity={lit ? 0.35 : 1}>
              {runs.map((r) => (r.bundle.wires.length ? <path key={r.bundle.id} d={line(r.from, r.to)} strokeWidth={r.width + more} /> : null))}
              {joins.map((j, i) => <path key={i} d={j.d} fill="none" strokeWidth={j.width + more} />)}
            </g>
          ))}
          <g pointerEvents="none" fill="none" strokeLinecap="round">
            {harness.wires.map((w, i) => {
              const d = strands.get(w.id);
              if (!d) return null;
              const colour = w.color ? WIRE_COLOURS[w.color] ?? w.color : null;
              const faded = lit ? !lit.has(w.id) : followed.size > 0 && !followed.has(w.id);
              return (
                <g key={w.id} opacity={faded ? 0.22 : 1}>
                  <path d={d} strokeWidth={STRAND + 0.9} className="stroke-background" />
                  <path d={d} strokeWidth={STRAND} style={colour ? { stroke: colour } : { strokeOpacity: SHADE[i % SHADE.length] }} className={colour ? undefined : "stroke-muted-foreground"} />
                  {w.stripe ? <path d={d} strokeWidth={STRAND * 0.45} strokeDasharray="7 6" strokeLinecap="butt" style={{ stroke: WIRE_COLOURS[w.stripe] ?? w.stripe }} /> : null}
                </g>
              );
            })}
            {harness.wires.map((w) => (followed.has(w.id) && strands.has(w.id) ? (
              <g key={w.id}>
                <path d={strands.get(w.id)} strokeWidth={8} className="stroke-background" />
                <path d={strands.get(w.id)} strokeWidth={5.5} className="stroke-primary" />
                {w.color ? <path d={strands.get(w.id)} strokeWidth={STRAND} style={{ stroke: WIRE_COLOURS[w.color] ?? w.color }} /> : null}
              </g>
            ) : null))}
          </g>
          <g pointerEvents="none">
            {runs.map((r) => (r.bundle.coverings?.length ? <Coverings key={r.bundle.id} run={r} opacity={seeThrough ? 0.25 : 1} /> : null))}
          </g>
          {/* A covered branch is one moulded piece over all its ways out. */}
          <g pointerEvents="none" fill="none" strokeLinecap="round" opacity={seeThrough ? 0.25 : 1}>
            {([["stroke-foreground/60", 11], ["stroke-secondary", 8.5]] as const).map(([look, more]) => (
              <g key={look} className={look}>
                {joins.map((j, i) => (at.get(j.node)?.node?.coverings?.length ? <path key={i} d={j.d} strokeWidth={j.width + more} /> : null))}
              </g>
            ))}
            {joins.map((j, i) => (at.get(j.node)?.node?.coverings?.length ? <path key={i} d={j.d} strokeWidth={Math.max(2, j.width * 0.3)} className="stroke-foreground/15" /> : null))}
          </g>
          {all.map((p) => {
            const on = selected.includes(p.id);
            const target = ghost !== null && !why(ghost.from, p.id);
            const way = facing.get(p.id)!;
            const thick = girths.get(p.id)!;
            const branch = p.node?.kind === "branch";
            const lines = p.end ? [designator(p.id), endTitle(p.end).slice(0, 30), ...(p.end.part ? [p.end.part.slice(0, 30)] : [])] : [designator(p.id)];
            // Clear of the housing, whichever way it is turned.
            const reach = 54 + Math.abs(way.x) * (Math.max(...lines.map((l) => l.length)) * 3.1) + Math.abs(way.y) * lines.length * 7;
            const text = p.end ? { x: p.x - way.x * reach, y: p.y - way.y * reach - lines.length * 7 + 11 } : { x: p.x, y: p.y + (branch ? thick / 2 : Math.max(12, thick / 2)) + 20 };
            const tone = target ? "stroke-success" : on ? "stroke-primary" : "stroke-foreground/70";
            return (
              <g key={p.id} data-item={p.id} className={cn("group", canEdit ? "cursor-grab" : "cursor-pointer")}>
                {branch ? (
                  <circle cx={p.x} cy={p.y} r={thick / 2 + 9} strokeWidth={2} strokeDasharray="4 4"
                    className={cn("fill-transparent transition-opacity group-hover:opacity-100", target ? "stroke-success" : "stroke-primary", on || target ? "opacity-100" : "opacity-0")} />
                ) : null}
                <g transform={`translate(${p.x} ${p.y}) rotate(${degrees(way)})`} strokeWidth={on || target ? 2.4 : 1.4} className={cn("fill-secondary", tone)}>
                  <Shape place={p} />
                  {p.end ? <Fitted place={p} width={thick} /> : null}
                </g>
                {lines.map((l, i) => (
                  <text key={i} x={text.x} y={text.y + i * 14} fontSize={i ? 11 : 13} textAnchor="middle" style={HALO}
                    className={cn("select-none stroke-background", i ? "fill-muted-foreground" : "fill-foreground font-semibold")}>{l}</text>
                ))}
                {canEdit ? (
                  <circle data-dot={p.id} cx={p.end ? p.x + way.x * 8 : p.x} cy={p.end ? p.y + way.y * 8 : p.y - (branch ? thick / 2 + 9 : 16)} r={target ? 8 : 6} strokeWidth={1.5}
                    className={cn("cursor-crosshair transition-opacity group-hover:opacity-100", target ? "fill-success stroke-background" : "fill-background stroke-primary", target || on || ghost?.from === p.id ? "opacity-100" : "opacity-0")} />
                ) : null}
              </g>
            );
          })}
          {runs.map(({ bundle: b, from, to, way, width }) => {
            // Along the run, and never upside down.
            const angle = degrees(way.x < 0 ? { x: -way.x, y: -way.y } : way);
            const clear = width / 2 + 9 + (b.coverings?.length ? 2 + b.coverings.length * 2 : 0);
            return (
              <text key={b.id} data-item={b.id} transform={`translate(${(from.x + to.x) / 2} ${(from.y + to.y) / 2}) rotate(${angle})`} y={-clear} fontSize={12} textAnchor="middle" style={HALO}
                opacity={dimmed(b.wires)} className="cursor-pointer select-none stroke-background tabular-nums">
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
