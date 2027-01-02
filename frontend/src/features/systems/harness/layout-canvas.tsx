import { memo, useCallback, useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { GitFork, Unplug, MousePointer2, Spline } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";

import type { HarnessCad, Op, SystemDocument, ViewBundle, ViewHarness } from "../api";
import { BoxMark } from "../box-mark";
import { adds, boxOf, takesBody, takesLine } from "../select-box";
import { useSvgViewport } from "../use-svg-viewport";
import { ROOMY } from "./harness-bar";
import { seatLabels } from "./run-labels";
import { ZoomButtons } from "../zoom-buttons";
import { preview } from "../working-copy";
import { cadProblem } from "./cad";
import type { Point } from "./geometry";
import { board, hinge, middlingOf, shifted, steady, swung, type Board, type Hinge, type Turns } from "./formboard";
import { along, landing, planned, type Plan, type Spot } from "./layout-edit";
import { everything, facings, fitLayout, places, unrouted, type Place } from "./layout-model";
import { Coverings, degrees, Fitted, LayoutDefs, Shape } from "./layout-symbols";
import { girth, loom, STRAND, type Join, type Run as LoomRun } from "./loom";
import { designator, endTitle, mm, readNumber, unsure, WIRE_COLOURS } from "./model";
import { patchOps } from "./patch";
import { shortened } from "./system-wiring-geometry";
import { ScaleGrid, ScaleRulers } from "./scale-grid";

export type LayoutTool = "select" | "bundle" | "branch" | "patch";
const TOOLS = [
  { tool: "select", label: "Select", key: "V", icon: MousePointer2 },
  { tool: "bundle", label: "Bundle", key: "B", icon: Spline },
  { tool: "branch", label: "Branch", key: "J", icon: GitFork },
  { tool: "patch", label: "Patch connector", key: "P", icon: Unplug },
] as const;

type Drag =
  /** On the empty board. `x` and `y` are where the pointer is in the canvas, so the box follows a view that moves under it. */
  | { kind: "box"; start: Point; x: number; y: number; add: boolean; moved: boolean }
  /** To scale: `from` is the pointer's angle about the joint when it was taken. */
  | { kind: "swing"; item: string; hinge: Hinge; start: Point; from: number; by: number; moved: boolean }
  | { kind: "item"; ids: string[]; start: Point; by: Point; at: Point; moved: boolean }
  /** `held` while the button that started it is down; let go without moving, it goes on by clicks. */
  | { kind: "run"; from: Spot; start: Point; via: Point[]; at: Point; held: boolean; moved: boolean; shift: boolean };

const line = (p: Point, q: Point) => `M${p.x} ${p.y}L${q.x} ${q.y}`;
const HALO = { paintOrder: "stroke", strokeWidth: 5, strokeLinejoin: "round" } as const;
/** Undyed wires differ a little, so that they read as wires. */
const SHADE = [0.95, 0.7, 0.82, 0.62];

const about = (p: Point, at: Point) => (Math.atan2(at.y - p.y, at.x - p.x) * 180) / Math.PI;

interface RunNote { bundle: ViewBundle; from: Point; to: Point; way: Point; clear: number; length: string; rest: string; routed: number | null; problem: string | null }

/** Everything drawn on the layout board that does not depend on camera pan/zoom or cursor hover. */
const LayoutDrawing = memo(function LayoutDrawing({
  harness, all, at, facing, girths, runs, joins, strands, notes, seats, loose, markedSet, followed, lit, seeThrough, tool, canEdit, isLive, targetPlace,
}: {
  harness: ViewHarness; all: Place[]; at: ReadonlyMap<string, Place>; facing: ReadonlyMap<string, Point>; girths: ReadonlyMap<string, number>;
  runs: LoomRun[]; joins: Join[]; strands: ReadonlyMap<string, string>; notes: RunNote[]; seats: ReturnType<typeof seatLabels>;
  loose: ReturnType<typeof unrouted>; markedSet: ReadonlySet<string>; followed: ReadonlySet<string>; lit: ReadonlySet<string> | null;
  seeThrough: boolean; tool: LayoutTool; canEdit: boolean; isLive: boolean; targetPlace: string | null;
}) {
  const dimmed = (carried: string[]) => (lit && !carried.some((x) => lit.has(x)) ? 0.2 : 1);
  return (
    <>
      {loose.map(({ a, b, wires: carried }) => {
        const [p, q] = [at.get(a), at.get(b)];
        if (!p || !q) return null;
        return (
          <g key={`${a} ${b}`} pointerEvents="none" opacity={dimmed(carried)}>
            <path d={line(p, q)} strokeWidth={1.5} strokeDasharray="6 5" className="stroke-warning" />
            <text x={(p.x + q.x) / 2} y={(p.y + q.y) / 2 - 6} fontSize={11} textAnchor="middle" style={HALO} className="select-none fill-warning-text stroke-background">{carried.length}</text>
          </g>
        );
      })}
      {runs.map(({ bundle: b, from, to, width }) => (
        <g key={b.id} data-item={b.id} className="cursor-pointer" opacity={dimmed(b.wires)}>
          <path d={line(from, to)} stroke="transparent" strokeWidth={width + 16} />
          {markedSet.has(b.id) ? <path d={line(from, to)} strokeWidth={width + 16} strokeLinecap="round" className="stroke-primary/45" /> : null}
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
        {followed.size ? harness.wires.map((w) => (followed.has(w.id) && strands.has(w.id) ? (
          <g key={w.id}>
            <path d={strands.get(w.id)} strokeWidth={8} className="stroke-background" />
            <path d={strands.get(w.id)} strokeWidth={5.5} className="stroke-primary" />
            {w.color ? <path d={strands.get(w.id)} strokeWidth={STRAND} style={{ stroke: WIRE_COLOURS[w.color] ?? w.color }} /> : null}
          </g>
        ) : null)) : null}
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
        const on = markedSet.has(p.id);
        const target = targetPlace === p.id;
        const way = facing.get(p.id)!;
        const thick = girths.get(p.id)!;
        const branch = p.node?.kind === "branch";
        const lines = p.end ? [designator(p.id), shortened(endTitle(p.end), 30), ...(p.end.part ? [shortened(p.end.part, 30)] : [])] : [designator(p.id)];
        // Clear of the housing, whichever way it is turned.
        const reach = 54 + Math.abs(way.x) * (Math.max(...lines.map((l) => l.length)) * 3.1) + Math.abs(way.y) * lines.length * 7;
        const text = p.end ? { x: p.x - way.x * reach, y: p.y - way.y * reach - lines.length * 7 + 11 } : { x: p.x, y: p.y + (branch ? thick / 2 : Math.max(12, thick / 2)) + 20 };
        const tone = target ? "stroke-success" : on ? "stroke-primary" : "stroke-foreground/70";
        return (
          <g key={p.id} data-item={p.id} className={cn("group", tool !== "select" ? "cursor-crosshair" : canEdit ? "cursor-grab" : "cursor-pointer")}>
            {branch ? (
              <circle cx={p.x} cy={p.y} r={thick / 2 + 9} strokeWidth={2} strokeDasharray="4 4"
                className={cn("fill-transparent transition-opacity group-hover:opacity-100", target ? "stroke-success" : "stroke-primary", on || target ? "opacity-100" : "opacity-0")} />
            ) : null}
            <g transform={`translate(${p.x} ${p.y}) rotate(${degrees(way)})`} strokeWidth={on || target ? 2.4 : 1.4} className={cn("fill-secondary", tone)}>
              <Shape place={p} />
              {p.end ? <Fitted place={p} width={thick} /> : null}
            </g>
            {p.end ? <title>{[endTitle(p.end), p.end.part].filter(Boolean).join(" · ")}</title> : null}
            {lines.map((l, i) => (
              <text key={i} x={text.x} y={text.y + i * 14} fontSize={i ? 11 : 13} textAnchor="middle" style={HALO}
                className={cn("select-none stroke-background", i ? "fill-muted-foreground" : "fill-foreground font-semibold")}>{l}</text>
            ))}
            {canEdit && !isLive ? (
              <circle data-dot={p.id} cx={p.end ? p.x + way.x * 8 : p.x} cy={p.end ? p.y + way.y * 8 : p.y - (branch ? thick / 2 + 9 : 16)} r={target ? 8 : 6} strokeWidth={1.5}
                className={cn("cursor-crosshair transition-opacity group-hover:opacity-100", target ? "fill-success stroke-background" : "fill-background stroke-primary", target || on ? "opacity-100" : "opacity-0")} />
            ) : null}
          </g>
        );
      })}
      {notes.map(({ bundle: b, way, clear, length, rest, routed, problem }, i) => {
        // Along the run, and never upside down.
        const angle = degrees(way.x < 0 ? { x: -way.x, y: -way.y } : way);
        const spot = seats[i];
        return (
          <text key={b.id} data-item={b.id} transform={`translate(${spot.x} ${spot.y}) rotate(${angle})`} y={spot.below ? clear + 10 : -clear} fontSize={12} textAnchor="middle" style={HALO}
            opacity={dimmed(b.wires)} className="cursor-pointer select-none stroke-background tabular-nums">
            <tspan className={cn("font-medium", routed !== null ? "fill-primary" : problem || unsure(b) ? "fill-warning-text" : "fill-foreground")}>{length}</tspan>
            <tspan className="fill-muted-foreground">{rest}</tspan>
          </text>
        );
      })}
    </>
  );
});

/** The harness as laid out. Runs are drawn from anything to anything; what they would make shows while they are drawn.
 *  To scale it has true lengths, and what is dragged turns about its joint. */
export function LayoutCanvas({ document, harness, cad, proposal, reviewing, selected, lit, canEdit, toScale, fitRequest, reveal, place, cancelled, tool, actions, onTool, onSelect, onMove, onPlan, onLength, onSwing, onFit }: {
  document: SystemDocument; harness: ViewHarness; cad: HarnessCad | null; /** The shape drawn in CAD, and whether to show the harness as if it were taken. */ proposal: Plan | null; reviewing: boolean; selected: string[]; lit: ReadonlySet<string> | null; canEdit: boolean; toScale: boolean; fitRequest: number; /** Bumped to bring what is selected into view. */ reveal: number; /** Whose drawing it is, to find it where it was left. */ place: string; cancelled: number;
  tool: LayoutTool; /** Beside the tools: what can be done with the selection. */ actions: ReactNode;
  onTool: (tool: LayoutTool) => void; onSelect: (ids: string[]) => void; onMove: (to: Record<string, Point>) => void;
  onPlan: (plan: { ops: Op[]; id: string }) => void; onSwing: (turns: Turns) => void; onLength: (bundle: string, mm: number | null) => void; onFit: () => void;
}) {
  const [drag, setDrag] = useState<{ value: Drag; epoch: number; tool: LayoutTool } | null>(null);
  // Escape or another tool drops what was under way.
  const live = drag?.epoch === cancelled && drag.tool === tool ? drag.value : null;
  const set = (value: Drag | null) => setDrag(value && { value, epoch: cancelled, tool });
  const [cursor, setCursor] = useState<Point | null>(null);
  const [typing, setTyping] = useState<string | null>(null);
  // The scale holds while the harness is worked on, and is chosen afresh when the view is fitted.
  const [chosen, setChosen] = useState(() => ({ fit: fitRequest, middling: middlingOf(harness) }));
  if (chosen.fit !== fitRequest) setChosen({ fit: fitRequest, middling: middlingOf(harness) });
  const { middling } = chosen;
  const laid = useMemo(() => (toScale ? board(document, harness, undefined, middling) : null), [toScale, document, harness, middling]);
  // An edit lays the board anew; what it did not touch stays where it was on the screen.
  const [stood, setStood] = useState<{ laid: Board | null; by: Point; pivot: string | null }>({ laid, by: { x: 0, y: 0 }, pivot: null });
  let by = stood.by;
  if (laid !== stood.laid) {
    by = laid && stood.laid?.scale === laid.scale ? steady(shifted(stood.laid.places, stood.by), laid.places, stood.pivot) : { x: 0, y: 0 };
    setStood({ laid, by, pivot: null });
  }
  const flat = useMemo(() => laid && { ...laid, places: shifted(laid.places, { x: by.x, y: by.y }) }, [laid, by.x, by.y]);
  const settled = useMemo(() => flat?.places ?? places(document, harness), [flat, document, harness]);
  const { bounds, origin } = useMemo(() => {
    if (!settled.length) return { bounds: null, origin: null };
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (const p of settled) {
      if (p.x < minX) minX = p.x;
      if (p.x > maxX) maxX = p.x;
      if (p.y < minY) minY = p.y;
      if (p.y > maxY) maxY = p.y;
    }
    return {
      // Room for the names beside the outermost connectors.
      bounds: { x: minX - 190, y: minY - 110, w: maxX - minX + 380, h: maxY - minY + 200 },
      origin: { x: minX, y: minY },
    };
  }, [settled]);
  const { host, size, camera, setCamera, zoomBy, world, viewBox, pan, panning } = useSvgViewport(bounds, { fitRequest, minZoom: flat ? 0.02 : 0.1, maxZoom: 4, fitPadding: 0.92, maxFitZoom: 1.5, below: 56,
    place: `${place} layout${toScale ? " to scale" : ""}`, reveal: { request: reveal, at: selected.flatMap((id) => [id, ...(harness.wires.find((w) => w.id === id)?.route ?? [])]).map((id) => `[data-item="${id}"]`).join() || "none" } });
  // Zero is where the 1:1 print has it: the leftmost and topmost points a length is measured to.
  const grid = flat && camera && origin ? { scale: flat.scale, origin, camera, size } : null;
  const slack = 10 / (camera?.zoom ?? 1);
  const under = (at: Point) => landing(settled, harness, at, slack);

  // A part on no bundle goes into the one it is dropped on.
  const lone = live?.kind === "item" && live.moved && live.ids.length === 1 && !harness.bundles.some((b) => b.a === live.ids[0] || b.b === live.ids[0])
    ? harness.nodes.find((n) => n.id === live.ids[0]) : undefined;
  const seatAt: Spot | null = lone && live?.kind === "item" ? landing(settled.filter((p) => p.id !== lone.id), harness, live.at, slack) : null;
  // On the empty board a run is still on its way: it shows as a line until it lands.
  const onto: Spot | null = live?.kind === "run" && live.moved ? under(live.at) : null;
  const seatBundle = seatAt && "bundle" in seatAt ? seatAt.bundle : null;
  const seatX = seatAt && "bundle" in seatAt ? seatAt.at.x : 0;
  const seatY = seatAt && "bundle" in seatAt ? seatAt.at.y : 0;
  const runFrom = live?.kind === "run" && live.moved ? live.from : null;
  const runVia = live?.kind === "run" && live.moved ? live.via : null;
  const ontoPlace = onto && "place" in onto ? onto.place : null;
  const ontoBundle = onto && "bundle" in onto ? onto.bundle : null;
  const ontoX = onto && "bundle" in onto ? onto.at.x : 0;
  const ontoY = onto && "bundle" in onto ? onto.at.y : 0;
  const plan: Plan | null = useMemo(() => {
    if (seatBundle && lone) return planned(document, harness, (d) => d.seat(lone.id, seatBundle, { x: seatX, y: seatY }), flat);
    if (runFrom && runVia) {
      if (ontoPlace) return planned(document, harness, (d) => d.connect(runFrom, { place: ontoPlace }, runVia), flat);
      if (ontoBundle) return planned(document, harness, (d) => d.connect(runFrom, { bundle: ontoBundle, at: { x: ontoX, y: ontoY } }, runVia), flat);
    }
    return null;
  }, [document, harness, flat, lone, seatBundle, seatX, seatY, runFrom, runVia, ontoPlace, ontoBundle, ontoX, ontoY]);
  const error = plan && "error" in plan ? plan.error : null;
  const lands = !!plan && !error && !(onto && "board" in onto);
  const seen = useCallback((ops: Op[]) => {
    const next = preview(document, ops);
    const after = fitLayout(harness, next.harnesses!.find((h) => h.id === harness.id)!);
    if (!flat) return { harness: after, places: places(next, after) };
    const then = board(next, after, undefined, middling).places;
    return { harness: after, places: shifted(then, steady(settled, then)) };
  }, [document, harness, flat, settled, middling]);
  const offered = useMemo(() => (proposal && "ops" in proposal ? seen(proposal.ops) : null), [proposal, seen]);
  const landed = useMemo(() => (lands && plan && !("error" in plan) ? seen(plan.ops) : null), [lands, plan, seen]);
  const shown = useMemo(() => landed ?? (reviewing && !live ? offered : null) ?? { harness, places: settled }, [landed, reviewing, live, offered, harness, settled]);
  // What the design does otherwise, drawn over the harness as it is.
  const other = useMemo(() => {
    if (!offered || shown.harness !== harness) return null;
    const spots = new Map(offered.places.map((p) => [p.id, p]));
    const now = new Set(harness.bundles.map((b) => [b.a, b.b].sort().join(" ")));
    const settledIds = new Set(settled.map((s) => s.id));
    return {
      runs: offered.harness.bundles.filter((b) => !now.has([b.a, b.b].sort().join(" "))).flatMap((b) => { const [p, q] = [spots.get(b.a), spots.get(b.b)]; return p && q ? [{ id: b.id, d: line(p, q) }] : []; }),
      branches: offered.places.filter((p) => !settledIds.has(p.id)),
    };
  }, [offered, shown.harness, harness, settled]);
  // The joint stays where it is while everything past it turns.
  const swing = flat && live?.kind === "swing" && live.moved ? live : null;
  const turning = useMemo(() => {
    if (!flat || !swing) return null;
    const next = board(document, harness, swung(flat.turns, swing.hinge, swing.by), middling);
    return { turns: next.turns, places: shifted(next.places, steady(flat.places, next.places, swing.hinge.pivot)) };
  }, [flat, swing, document, harness, middling]);
  const itemDrag = live?.kind === "item" && live.moved && !lands ? live : null;
  const all = useMemo(() => {
    if (turning) return turning.places;
    if (!itemDrag) return shown.places;
    const movedIds = new Set(itemDrag.ids);
    return shown.places.map((p): Place => (movedIds.has(p.id) ? { ...p, x: p.x + itemDrag.by.x, y: p.y + itemDrag.by.y } : p));
  }, [turning, itemDrag, shown.places]);
  const at = useMemo(() => new Map(all.map((p) => [p.id, p])), [all]);
  const facing = useMemo(() => facings(all, shown.harness.bundles), [all, shown.harness.bundles]);
  const girths = useMemo(() => {
    const out = new Map<string, number>();
    for (const p of all) out.set(p.id, 10);
    for (const b of shown.harness.bundles) {
      const g = girth(b);
      const ga = out.get(b.a);
      if (ga !== undefined && g > ga) out.set(b.a, g);
      const gb = out.get(b.b);
      if (gb !== undefined && g > gb) out.set(b.b, g);
    }
    return out;
  }, [all, shown.harness.bundles]);
  const { runs, joins, strands } = useMemo(() => loom(all, shown.harness), [all, shown.harness]);
  const notes = useMemo<RunNote[]>(() => {
    const cadByBundle = cad ? new Map(cad.bundles.map((c) => [c.bundle, c])) : null;
    return runs.map(({ bundle: b, from, to, way, width }) => {
      // A short run says less, so that its label keeps clear of what is at its ends.
      const own = b.lengthMm === undefined ? "No length" : `${b.estimated ? "~" : ""}${mm(b.lengthMm)} mm`;
      const inCad = cadByBundle?.get(b.id);
      const routed = inCad?.state === "changed" ? inCad.lengthMm : null;
      const problem = inCad && (inCad.state === "broken" || inCad.state === "ambiguous") ? cadProblem(inCad) : null;
      const length = problem ? `${own} · ${problem}` : routed === null ? own : b.lengthMm === undefined ? `${mm(routed)} mm` : `${mm(b.lengthMm)} → ${mm(routed)} mm`;
      const room = Math.hypot(to.x - from.x, to.y - from.y) - 70;
      const rest = [`  ${b.designator} · ${b.wires.length} ${b.wires.length === 1 ? "wire" : "wires"}`, `  ${b.designator}`].find((t) => (length.length + t.length) * 6.2 <= room) ?? "";
      return { bundle: b, from, to, way, clear: width / 2 + 9 + (b.coverings?.length ? 2 + b.coverings.length * 2 : 0), length, rest, routed, problem };
    });
  }, [runs, cad]);
  // Off each other, the housings and the branches' names.
  const seats = useMemo(() => seatLabels(notes.map((n) => ({ from: n.from, to: n.to, clear: n.clear, length: (n.length.length + n.rest.length) * 6.2 })),
    all.map((p) => (p.end ? { x: p.x, y: p.y, r: 40 } : { x: p.x, y: p.y + Math.max(p.node?.kind === "branch" ? 0 : 12, girths.get(p.id)! / 2) + 16, r: 14 }))), [notes, all, girths]);
  const loose = useMemo(() => unrouted(shown.harness), [shown.harness]);
  const followed = useMemo(() => {
    const picked = new Set(selected);
    const out = new Set<string>();
    for (const w of harness.wires) if (picked.has(w.id)) out.add(w.id);
    return out;
  }, [harness.wires, selected]);
  // Coverings clear when a wire under them is being looked at.
  const seeThrough = lit !== null || followed.size > 0;
  // Where a click would start a run or put a branch.
  const hot: Spot | null = !live && cursor && canEdit && !(flat && tool === "select") ? under(cursor) : null;
  const spotAt = (spot: Spot): Point => ("place" in spot ? settled.find((p) => p.id === spot.place)! : "bundle" in spot ? spot.at : spot.board);

  /** The connectors, branches and bundles a box takes. */
  const within = (box: ReturnType<typeof boxOf>) => [
    ...all.filter((p) => { const r = p.end ? 26 : p.node?.kind === "branch" ? girths.get(p.id)! / 2 : 12; return takesBody(box, { x: p.x - r, y: p.y - r, w: 2 * r, h: 2 * r }); }).map((p) => p.id),
    ...runs.filter((r) => takesLine(box, [r.from, r.to])).map((r) => r.bundle.id),
  ];
  const box = live?.kind === "box" && live.moved && tool === "select" && camera
    ? boxOf(live.start, { x: camera.cx + (live.x - size.w / 2) / camera.zoom, y: camera.cy + (live.y - size.h / 2) / camera.zoom }) : null;
  const boxed = box ? within(box) : null;
  const markedSet = useMemo(() => new Set(boxed ? [...(live?.kind === "box" && live.add ? selected : []), ...boxed] : selected), [boxed, live, selected]);
  const targetPlace = onto && "place" in onto && !error ? onto.place : null;
  const itemOf = (event: { clientX: number; clientY: number }) => window.document.elementFromPoint(event.clientX, event.clientY)?.closest("[data-item]")?.getAttribute("data-item") ?? null;
  const finish = (to: Point) => {
    if (live?.kind !== "run") return;
    const done = planned(document, harness, (d) => d.connect(live.from, under(to), live.via), flat);
    set(null);
    if ("error" in done) toast.warning(done.error); else onPlan(done);
  };
  const down = (event: ReactPointerEvent) => {
    // A menu opened from the toolbar is drawn elsewhere, but its presses still arrive here.
    if (event.button !== 0 || !event.currentTarget.contains(event.target as Node) || (event.target as Element).closest("[data-overlay]")) return;
    const point = world(event);
    if (!point || !camera) return;
    host.current?.setPointerCapture(event.pointerId);
    setTyping(null);
    const onBoard = () => {
      if (event.pointerType === "touch") pan(event.nativeEvent);
      set({ kind: "box", start: point, x: 0, y: 0, add: false, moved: false });
    };
    if (!canEdit) return onBoard();
    if (live?.kind === "run") { set({ ...live, start: point, at: point, held: true, moved: live.moved || Math.hypot(point.x - live.start.x, point.y - live.start.y) * camera.zoom >= 4 }); return; }
    const dot = (event.target as Element).closest("[data-dot]")?.getAttribute("data-dot");
    const spot = under(point);
    const run = (from: Spot) => set({ kind: "run", from, start: point, via: [], at: point, held: true, moved: false, shift: event.shiftKey });
    if (dot) return run({ place: dot });
    if (tool === "bundle") return run(spot);
    const item = itemOf(event);
    const joint = flat && tool === "select" && item ? hinge(harness.bundles, item) : null;
    if (joint && item) {
      set({ kind: "swing", item, hinge: joint, start: point, from: about(settled.find((p) => p.id === joint.pivot)!, point), by: 0, moved: false });
      return;
    }
    const place = item && at.has(item) ? item : null;
    if (place && tool === "select") {
      const ids = selected.includes(place) && !event.shiftKey ? selected.filter((id) => at.has(id)) : [place];
      set({ kind: "item", ids, start: point, by: { x: 0, y: 0 }, at: point, moved: false });
    } else if (tool === "select" && "bundle" in spot) run(spot);
    else onBoard();
  };
  const move = (event: ReactPointerEvent) => {
    const point = world(event);
    if (!point || !camera) return;
    if (!live) {
      if (canEdit && !(flat && tool === "select")) {
        if (tool === "select") {
          const nextSpot = under(point);
          if ("board" in nextSpot && (!cursor || "board" in under(cursor))) return;
        }
        setCursor(point);
      }
      return;
    }
    const [dx, dy] = [point.x - live.start.x, point.y - live.start.y];
    if (!live.moved && Math.hypot(dx, dy) * camera.zoom < 4) return;
    if (live.kind === "box") {
      // A finger moves the view instead.
      if (event.pointerType === "touch") { set(null); return; }
      const box = event.currentTarget.getBoundingClientRect();
      set({ ...live, x: event.clientX - box.left, y: event.clientY - box.top, add: adds(event), moved: true });
      return;
    }
    // A view that still fits itself would jump when the part lands.
    if (!live.moved) setCamera(camera);
    if (live.kind === "swing") set({ ...live, moved: true, by: about(settled.find((p) => p.id === live.hinge.pivot)!, point) - live.from });
    else if (live.kind === "item") {
      const nextBy = { x: Math.round(dx / 10) * 10, y: Math.round(dy / 10) * 10 };
      if (!live.moved || lone || nextBy.x !== live.by.x || nextBy.y !== live.by.y) set({ ...live, moved: true, at: point, by: nextBy });
    } else set({ ...live, moved: true, at: point });
  };
  const up = (event: ReactPointerEvent) => {
    const point = world(event);
    if (!live || !point || !camera || event.button !== 0) return;
    const item = itemOf(event);
    const pick = (id: string | null, more: boolean) => {
      if (!more) onSelect(id ? [id] : []);
      else if (id) onSelect(selected.includes(id) ? selected.filter((x) => x !== id) : [...selected.filter((x) => at.has(x) || harness.bundles.some((b) => b.id === x)), id]);
    };
    if (live.kind === "run") {
      const dragged = Math.hypot(point.x - live.start.x, point.y - live.start.y) * camera.zoom >= 4;
      const spot = under(point);
      const empty = "board" in spot;
      if (live.moved && live.held) {
        const last = live.via.at(-1);
        // Clicks on the board lead the run round; a second click in the same place ends it there.
        if (!dragged && empty) {
          if (last && Math.hypot(last.x - point.x, last.y - point.y) * camera.zoom < 8) {
            const done = planned(document, harness, (d) => d.connect(live.from, { board: last }, live.via.slice(0, -1)), flat);
            set(null);
            if ("error" in done) toast.warning(done.error); else onPlan(done);
          } else set({ ...live, via: [...live.via, point], at: point, held: false });
        } else finish(point);
        return;
      }
      if (tool === "bundle") { set({ ...live, held: false }); return; }
      set(null);
      pick("place" in live.from ? live.from.place : "bundle" in live.from ? live.from.bundle : null, live.shift);
      return;
    }
    set(null);
    if (turning) {
      // Only what was turned keeps its angle; the rest goes on following the layout.
      if (live.kind === "swing") { setStood({ ...stood, pivot: live.hinge.pivot }); onSwing(Object.fromEntries(live.hinge.swings.map((id) => [id, turning.turns[id]]))); }
      return;
    }
    if (live.kind === "item" && live.moved) {
      if (lands && plan && !("error" in plan)) onPlan(plan);
      else if (!flat) onMove(Object.fromEntries(live.ids.map((id) => { const p = settled.find((x) => x.id === id)!; return [id, { x: p.x + live.by.x, y: p.y + live.by.y }]; })));
      return;
    }
    if (live.kind === "box" && live.moved) {
      if (tool !== "select") return;
      const had = adds(event) ? selected.filter((id) => at.has(id) || harness.bundles.some((b) => b.id === id)) : [];
      onSelect([...new Set([...had, ...within(boxOf(live.start, point))])]);
      return;
    }
    if (tool === "patch" && canEdit) {
      const spot = under(point);
      const run = "bundle" in spot ? harness.bundles.find((b) => b.id === spot.bundle) : undefined;
      if (!run || !("at" in spot)) { toast.warning("Click a bundle"); return; }
      const made = patchOps(document, harness, run, Math.min(0.95, Math.max(0.05, along(spotAt({ place: run.a }), spotAt({ place: run.b }), spot.at))));
      if ("error" in made) toast.warning(made.error); else onPlan(made);
      return;
    }
    if (tool === "branch" && canEdit) {
      const made = planned(document, harness, (d) => d.branch(under(point)), flat);
      if ("error" in made) toast.warning(made.error); else onPlan(made);
      return;
    }
    pick(item, adds(event));
  };
  const screen = (p: Point, off: number) => ({ left: (p.x - camera!.cx) * camera!.zoom + size.w / 2 + off, top: (p.y - camera!.cy) * camera!.zoom + size.h / 2 + off });
  const ghost = live?.kind === "run" && live.moved && !lands ? [spotAt(live.from), ...live.via, live.at] : null;
  const typed = typing ? runs.find((r) => r.bundle.id === typing) : undefined;
  const nextUntyped = (from: string) => {
    const at = harness.bundles.findIndex((b) => b.id === from);
    return [...harness.bundles.slice(at + 1), ...harness.bundles.slice(0, at)].find(unsure)?.id ?? null;
  };
  /** Types a length on `id`, brought to the middle when it is out of view. */
  const typeOn = (id: string | null) => {
    const run = runs.find((r) => r.bundle.id === id);
    if (run && camera) {
      const middle = { x: (run.from.x + run.to.x) / 2, y: (run.from.y + run.to.y) / 2 };
      const { left, top } = screen(middle, 0);
      if (left < 60 || top < 60 || left > size.w - 60 || top > size.h - 30) setCamera({ ...camera, cx: middle.x, cy: middle.y });
    }
    setTyping(id);
  };

  return (
    <div ref={host} role="application" aria-label="Layout" className={cn("relative min-h-0 flex-1 touch-none overflow-hidden bg-background", panning ? "cursor-grabbing" : tool !== "select" && "cursor-crosshair")}
      onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={() => set(null)} onPointerLeave={() => setCursor(null)}
      onDoubleClick={(event) => {
        const id = itemOf(event);
        if (canEdit && tool === "select" && harness.bundles.some((b) => b.id === id)) setTyping(id);
      }}>
      {viewBox ? (
        <svg className="absolute inset-0 size-full" viewBox={viewBox}>
          <LayoutDefs />
          {grid ? <ScaleGrid {...grid} /> : <rect x={-1e5} y={-1e5} width={2e5} height={2e5} fill="url(#hl-board)" />}
          <LayoutDrawing harness={shown.harness} all={all} at={at} facing={facing} girths={girths} runs={runs} joins={joins} strands={strands} notes={notes} seats={seats}
            loose={loose} markedSet={markedSet} followed={followed} lit={lit} seeThrough={seeThrough} tool={tool} canEdit={canEdit} isLive={live !== null} targetPlace={targetPlace} />
          {other ? (
            <g pointerEvents="none" data-proposal>
              {other.runs.map((r) => <path key={r.id} d={r.d} strokeWidth={4} strokeDasharray="10 7" strokeLinecap="round" className="stroke-primary" />)}
              {other.branches.map((p) => <circle key={p.id} cx={p.x} cy={p.y} r={8} strokeWidth={2.5} className="fill-background stroke-primary" />)}
            </g>
          ) : null}
          {hot && "bundle" in hot ? (
            <g pointerEvents="none">
              <circle cx={hot.at.x} cy={hot.at.y} r={7} strokeWidth={1.5} className="fill-background stroke-primary" />
              <path d={`M${hot.at.x - 3} ${hot.at.y}h6M${hot.at.x} ${hot.at.y - 3}v6`} strokeWidth={1.5} className="stroke-primary" />
            </g>
          ) : null}
          {box && camera ? <BoxMark box={box} zoom={camera.zoom} count={boxed!.length} /> : null}
          {ghost ? (
            <g pointerEvents="none" fill="none">
              <path d={`M${ghost.map((p) => `${p.x} ${p.y}`).join("L")}`} strokeWidth={5} strokeDasharray="10 7" strokeLinejoin="round" className={error && onto && !("board" in onto) ? "stroke-destructive" : "stroke-primary"} />
              {ghost.slice(1, -1).map((p, i) => <circle key={i} cx={p.x} cy={p.y} r={5} className="fill-primary" />)}
            </g>
          ) : null}
        </svg>
      ) : null}
      {grid ? <ScaleRulers {...grid} /> : null}
      {canEdit ? (
        <div data-overlay role="toolbar" aria-label="Tools" className={cn("absolute flex max-w-[calc(100%-2.75rem)] flex-wrap [&>*]:shrink-0", grid ? "left-8 top-8" : "left-3 top-3", "items-center gap-1 rounded-lg border bg-card p-1 shadow-sm")}>
          {TOOLS.map(({ tool: t, label, key, icon: Icon }) => (
            <Button key={t} size="sm" variant={tool === t ? "default" : "ghost"} title={`${label} (${key})`} aria-pressed={tool === t} onClick={() => { set(null); onTool(t); }}><Icon /> <span className={ROOMY}>{label}</span></Button>
          ))}
          <Separator orientation="vertical" className="mx-1 h-5!" />
          {actions}
        </div>
      ) : null}
      {error && live && camera && !(onto && "board" in onto) ? (
        <div role="status" className="pointer-events-none absolute z-10 rounded-md bg-foreground px-2 py-1 text-xs text-background shadow-md" style={screen(live.kind === "box" || live.kind === "swing" ? { x: 0, y: 0 } : live.at, 14)}>{error}</div>
      ) : null}
      {typed && camera ? (
        <div data-overlay className="absolute z-10 w-28 -translate-x-1/2 -translate-y-1/2" style={screen({ x: (typed.from.x + typed.to.x) / 2, y: (typed.from.y + typed.to.y) / 2 }, 0)}>
          <LengthInput key={typed.bundle.id} value={typed.bundle.lengthMm} estimated={!!typed.bundle.estimated} label={`Length of ${typed.bundle.designator}`}
            onDone={(value, more) => { if (value !== undefined) onLength(typed.bundle.id, value); typeOn(more ? nextUntyped(typed.bundle.id) : null); }} />
        </div>
      ) : null}
      <ZoomButtons onZoom={zoomBy} onFit={onFit} onSelectAll={settled.length ? () => onSelect(everything(harness)) : undefined} />
    </div>
  );
}

/** A length typed on the drawing. `more` goes on to the next bundle without one; undefined leaves it as it was. */
function LengthInput({ value, estimated, label, onDone }: { value: number | undefined; /** Enter lets it stand. */ estimated: boolean; label: string; onDone: (value: number | null | undefined, more: boolean) => void }) {
  const [text, setText] = useState(value === undefined ? "" : mm(value));
  const number = readNumber(text, "mm");
  const wrong = text.trim() !== "" && !(number !== null && number >= 0 && number <= 1_000_000);
  const field = useRef<HTMLInputElement>(null);
  // Focus of its own would scroll the drawing sideways to it.
  useEffect(() => { field.current?.focus({ preventScroll: true }); field.current?.select(); }, []);
  const done = (more: boolean, asked: boolean) => {
    if (wrong) return;
    const next = text.trim() ? number : null;
    onDone(text === (value === undefined ? "" : mm(value)) && !(asked && estimated) ? undefined : next, more);
  };
  return (
    <div className="relative">
      <Input ref={field} aria-label={label} aria-invalid={wrong || undefined} value={text} className="h-8 bg-card pr-9 text-sm tabular-nums shadow-md dark:bg-card"
        onChange={(event) => setText(event.target.value)} onBlur={() => done(false, false)}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === "Tab") { event.preventDefault(); done(event.key === "Tab", true); }
          if (event.key === "Escape") { event.stopPropagation(); onDone(undefined, false); }
        }} />
      <span className="pointer-events-none absolute inset-y-0 right-2.5 flex items-center text-xs text-muted-foreground">mm</span>
    </div>
  );
}
