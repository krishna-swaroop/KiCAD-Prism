import { memo, useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { Ban } from "lucide-react";
import { toast } from "sonner";

import { cn } from "@/lib/utils";

import { connectionName, type DocumentPatch, type Op, type SystemDocument } from "../api";
import { BoxMark } from "../box-mark";
import { adds, boxOf } from "../select-box";
import { useSvgViewport } from "../use-svg-viewport";
import { ZoomButtons } from "../zoom-buttons";
import { linksIn } from "./box-select";
import type { Point } from "./geometry";
import { WIRE_COLOURS } from "./model";
import { addPatch, dropOnto, type LinkPins, type Target } from "./route";
import {
  clearNames, type Box,
  holdPlaces, netRows, offsetOf, placesOf, runBand, runPath, runsByHarness, shortened, shortenedApart, sizeOf, systemGeometry, wiringModel, PITCH, type CardKey, type Run, type RunLine, type SystemCard, type SystemWiringGeometry, type WiringModel,
} from "./system-wiring-geometry";

interface SystemWiringProps {
  document: SystemDocument;
  model: WiringModel;
  pins: LinkPins;
  selected: string[];
  /** The wires a followed net crosses, by harness; the rest fades. */
  lit: ReadonlyMap<string, ReadonlySet<string>> | null;
  /** Only what is not wired yet stands out. */
  missing: boolean;
  /** The next click puts a patch connector there. */
  patching: boolean;
  canEdit: boolean;
  fitRequest: number;
  /** Bumped to bring what is selected into view. */
  reveal: number;
  /** Whose drawing it is, to find it where it was left. */
  place: string;
  /** Bumped by Escape. */
  cancelled: number;
  onSelect: (ids: string[]) => void;
  onOpen: (harness: string) => void;
  onPatched: () => void;
  onApply: (ops: Op[]) => void;
  onFit: () => void;
}

type Outcome = ReturnType<typeof dropOnto>;
interface LinkDrag {
  kind: "link";
  links: { link: string; index: number }[];
  places: ReadonlyMap<CardKey, Point>;
  outcomes: Map<string, Outcome>;
  /** What the pointer is over, as `h:h1`, `p:pc1` or `new`. */
  over: string | null;
  turn: number;
  /** Bumped when every target has been worked out. */
  known: boolean;
}
type Drag = /** From a point of the drawing to where the pointer is in the canvas. */
  { kind: "box"; from: Point; x: number; y: number; add: boolean } | { kind: "cards"; from: Map<CardKey, Point>; dx: number; dy: number } | LinkDrag;
interface Press { x: number; y: number; at: Point; moved: boolean; /** Null where a drag does nothing. */ start: () => Drag | null }

const targetOf = (key: string): Target => (key === "new" ? "new" : key.startsWith("p:") ? { patch: key.slice(2) } : { harness: key.slice(2) });
const colourOf = (name: string | undefined) => (name ? WIRE_COLOURS[name.toLowerCase()] ?? name : undefined);
const LABELS_AT = 1.7;

/** A net's name and pins at both ends of each wire. */
function Labels({ run, line }: { run: Run; line: RunLine }) {
  const { d } = line;
  const [near, far] = d > 0 ? ["start", "end"] as const : ["end", "start"] as const;
  return (
    <g fontSize={4.6} pointerEvents="none" className={cn("select-none fill-foreground font-mono", run.harness ? "stroke-jacket" : "stroke-background")} strokeWidth={2.4} strokeLinejoin="round" style={{ paintOrder: "stroke" }}>
      {run.strands.map((s, i) => {
        const off = offsetOf(i, run.strands.length) + 1.6;
        return (
          <g key={i}>
            <text x={line.x1 + d * 3} y={line.y1 + off} textAnchor={near}><tspan className="fill-muted-foreground">{s.a}</tspan><tspan dx={3}>{run.a.startsWith("c:") ? s.ends?.[0] ?? s.net : s.net}</tspan></text>
            <text x={line.x2 - d * 3} y={line.y2 + off} textAnchor={far}>{run.b.startsWith("c:") && d > 0 ? <tspan>{s.ends?.[1] ?? s.net}</tspan> : null}<tspan dx={3} className="fill-muted-foreground">{s.b}</tspan>{run.b.startsWith("c:") && d < 0 ? <tspan dx={3}>{s.ends?.[1] ?? s.net}</tspan> : null}</text>
          </g>
        );
      })}
    </g>
  );
}

type Look = "rest" | "faded" | "traced" | "fresh" | "missing";
/** Wires that look alike, as one path a colour however many there are. */
function WireSet({ run, line, picks, look, far }: { run: Run; line: RunLine; picks: number[]; look: Look; /** Too small to show more than a line. */ far?: boolean }) {
  const n = run.strands.length;
  let [cased, plain, open] = ["", "", ""];
  const [colours, stripes] = [new Map<string, string>(), new Map<string, string>()];
  for (const i of picks) {
    const { wire, done } = run.strands[i];
    const d = runPath(line, offsetOf(i, n));
    const [colour, stripe] = [colourOf(wire?.color), colourOf(wire?.stripe)];
    if (!done) open += d;
    else if (!colour) plain += d;
    else {
      cased += d;
      colours.set(colour, (colours.get(colour) ?? "") + d);
      if (stripe) stripes.set(stripe, (stripes.get(stripe) ?? "") + d);
    }
  }
  const made = cased + plain;
  if (look === "fresh") {
    return (
      <>
        {made ? <path d={made} className="stroke-primary" strokeWidth={2} /> : null}
        {open ? <path d={open} className="stroke-primary" strokeWidth={1.75} strokeDasharray="3 5" /> : null}
      </>
    );
  }
  const traced = look === "traced";
  return (
    <>
      <g opacity={look === "faded" ? 0.15 : look === "missing" ? 0.22 : 1}>
        {traced && made ? <><path d={made} className="stroke-jacket" strokeWidth={8} /><path d={made} className="stroke-trace" strokeWidth={6} /></> : null}
        {cased && !traced ? <path d={cased} className="stroke-casing" strokeWidth={4.4} /> : null}
        {[...colours].map(([c, d]) => <path key={c} d={d} stroke={c} strokeWidth={traced ? 2.4 : 3.2} />)}
        {[...stripes].map(([c, d]) => <path key={c} d={d} stroke={c} strokeWidth={1.3} strokeDasharray="7 7" />)}
        {plain && far && !traced ? <path d={plain} className="stroke-muted-foreground" strokeWidth={1.25} /> : null}
        {plain && !(far && !traced) ? (
          <>
            {traced ? null : <path d={plain} className="stroke-casing" strokeWidth={3.2} />}
            <path d={plain} className={run.harness ? "stroke-jacket" : "stroke-background"} strokeWidth={1.6} />
          </>
        ) : null}
        {open && look !== "missing" ? <path d={open} className="stroke-muted-foreground" strokeWidth={1.25} strokeDasharray="3 5" /> : null}
      </g>
      {open && look === "missing" ? <path d={open} className="stroke-missing" strokeWidth={2} strokeDasharray="3 5" /> : null}
    </>
  );
}

const crosses = (run: Run, i: number, lit: ReadonlySet<string>) => { const { wire } = run.strands[i]; return !!wire && lit.has(wire.id); };

/** The wires of one stretch: made ones in their colours, the others dashed. */
function Wires({ run, line, lit = null, look = "rest", far }: { far?: boolean; run: Run; line: RunLine; lit?: ReadonlySet<string> | null; look?: "rest" | "fresh" | "missing" }) {
  if (run.unread) return <path d={runBand(line, 0, -3)} pointerEvents="none" className="animate-pulse fill-muted-foreground/30 motion-reduce:animate-none" />;
  if (!run.strands.length) return <path d={runBand(line, 0, -3)} fill="none" pointerEvents="none" className={look === "fresh" ? "stroke-primary" : "stroke-muted-foreground"} strokeWidth={1.25} strokeDasharray="2 4" />;
  const all = run.strands.map((_, i) => i);
  return (
    <g fill="none" pointerEvents="none">
      {lit ? <WireSet run={run} line={line} picks={all.filter((i) => !crosses(run, i, lit))} look="faded" far={far} /> : <WireSet run={run} line={line} picks={all} look={look} far={far} />}
      {lit ? <WireSet run={run} line={line} picks={all.filter((i) => crosses(run, i, lit))} look="traced" /> : null}
    </g>
  );
}

const sameLine = (p: RunLine, q: RunLine) => p.x1 === q.x1 && p.y1 === q.y1 && p.x2 === q.x2 && p.y2 === q.y2 && p.d === q.d;

const Ribbon = memo(function Ribbon({ run, line, selected, lit, missing, moving, labels, grow }: {
  grow: number; run: Run; line: RunLine; selected: boolean; lit: ReadonlySet<string> | null; missing: boolean; /** It is being dragged away. */ moving: boolean; labels: boolean;
}) {
  const n = run.strands.length;
  const whole = n > 0 && run.done === n;
  const net = lit ? run.strands.find((_, i) => crosses(run, i, lit))?.net : undefined;
  const homeless = !run.harness && !run.testOnly;
  const text = net ?? (run.unread || lit || moving || (missing && whole) ? "" : !n ? (homeless ? "No harness, not mapped" : "Not mapped") : `${run.testOnly ? "Test " : homeless ? "No harness " : ""}${run.done}/${n}`);
  const tick = whole && net === undefined;
  const w = text.length * 6.4 + 18 + (tick ? 14 : 0);
  const [x, y] = [(line.x1 + line.x2) / 2, (line.y1 + line.y2) / 2];
  return (
    <g data-run={run.key} className="cursor-pointer" opacity={moving ? 0.2 : lit && !net ? 0.6 : 1}>
      <path d={runBand(line, n, 5)} className={selected && lit ? "fill-transparent stroke-primary/35" : selected ? "fill-primary/15 stroke-primary" : "fill-transparent hover:fill-foreground/5 hover:stroke-foreground/70"} strokeWidth={selected ? 2 : 1.5} />
      <Wires run={run} line={line} lit={lit} look={missing ? "missing" : "rest"} far={grow >= 1.6} />
      {labels ? <Labels run={run} line={line} /> : !text ? null : (
        <g transform={`translate(${x} ${y}) scale(${grow})`}>
          <rect x={-w / 2} y={-10} width={w} height={20} rx={10} strokeWidth={net !== undefined || !n || homeless ? 1.75 : 1}
            className={cn("fill-background", net !== undefined ? "stroke-trace" : whole ? "stroke-success" : !n || homeless ? "stroke-warning" : "stroke-jacket-edge")} />
          {tick ? <path d={`M${-w / 2 + 9} 0.5l3 3l5.5 -6.5`} fill="none" className="stroke-success" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" /> : null}
          <text x={tick ? 7 : 0} y={4} fontSize={11} textAnchor="middle" className="select-none fill-foreground font-medium">{text}</text>
        </g>
      )}
    </g>
  );
}, (p, q) => p.run === q.run && sameLine(p.line, q.line) && p.selected === q.selected && p.lit === q.lit && p.missing === q.missing && p.moving === q.moving && p.labels === q.labels && p.grow === q.grow);

type DropState = "can" | "cannot" | "drop" | null;

const sameCardBox = (p: SystemCard, q: SystemCard) => p.x === q.x && p.y === q.y && p.w === q.w && p.h === q.h;

/** The area of a harness: a band round its links and connectors. */
const Area = memo(function Area({ id, runs, g, selected, state }: { id: string; runs: Run[]; g: SystemWiringGeometry; selected: boolean; state: DropState }) {
  const lines = runs.map((r) => ({ r, line: g.lines.get(r.key)! }));
  const ends = [...new Set(runs.flatMap((r) => [r.a, r.b]).filter((key) => key.startsWith("c:")))].map((key) => g.cards.get(key)!);
  // Links that share no connector are still one harness: a band joins them.
  const apart: { cards: Set<string>; x: number; y: number }[] = [];
  for (const { r, line } of lines) {
    const touching = apart.filter((x) => x.cards.has(r.a) || x.cards.has(r.b));
    for (const x of touching) apart.splice(apart.indexOf(x), 1);
    apart.push({ x: touching[0]?.x ?? (line.x1 + line.x2) / 2, y: touching[0]?.y ?? (line.y1 + line.y2) / 2, cards: new Set([r.a, r.b, ...touching.flatMap((x) => [...x.cards])]) });
  }
  const middles = apart.sort((p, q) => p.y - q.y);
  const spine = middles.map((m, i) => `${i ? "L" : "M"}${m.x} ${m.y}`).join("");
  const layer = (grow: number, stroke: string, fill: string) => (
    <>
      {ends.map((c) => <rect key={c.key} x={c.x - 12 - grow} y={c.y - 12 - grow} width={c.w + 24 + grow * 2} height={c.h + 24 + grow * 2} rx={12} className={fill} />)}
      {lines.map(({ r, line }) => <path key={r.key} d={runBand(line, r.strands.length, 13 + grow)} className={fill} />)}
      {middles.length > 1 ? <path d={spine} fill="none" className={stroke} strokeWidth={26 + grow * 2} strokeLinejoin="round" /> : null}
    </>
  );
  const [grown, stroke, fill] = state === "drop" ? [2.5, "stroke-primary", "fill-primary"]
    : state === "can" ? [1.75, "stroke-[color-mix(in_srgb,hsl(var(--primary))_75%,hsl(var(--background)))]", "fill-[color-mix(in_srgb,hsl(var(--primary))_75%,hsl(var(--background)))]"]
      : selected ? [2.25, "stroke-primary", "fill-primary"] : [1.25, "stroke-jacket-edge group-hover:stroke-muted-foreground", "fill-jacket-edge group-hover:fill-muted-foreground"];
  return (
    <g data-area={id} className="group" opacity={state === "cannot" ? 0.35 : 1}>
      {layer(grown, stroke, fill)}
      {state === "drop" ? layer(0, "stroke-[color-mix(in_srgb,hsl(var(--primary))_22%,hsl(var(--jacket)))]", "fill-[color-mix(in_srgb,hsl(var(--primary))_22%,hsl(var(--jacket)))]") : layer(0, "stroke-jacket", "fill-jacket")}
    </g>
  );
}, (p, q) => {
  if (p.id !== q.id || p.runs !== q.runs || p.selected !== q.selected || p.state !== q.state) return false;
  if (p.g === q.g) return true;
  for (const r of p.runs) {
    if (!sameLine(p.g.lines.get(r.key)!, q.g.lines.get(r.key)!)) return false;
    if (r.a.startsWith("c:") && !sameCardBox(p.g.cards.get(r.a)!, q.g.cards.get(r.a)!)) return false;
    if (r.b.startsWith("c:") && !sameCardBox(p.g.cards.get(r.b)!, q.g.cards.get(r.b)!)) return false;
  }
  return true;
});

/** What a harness's name says, and where: above its highest link. */
interface Named extends Box { id: string; name: string; count: string; whole: boolean; unmapped: number }
function named(id: string, name: string, runs: Run[], g: SystemWiringGeometry, unmapped: number, grow: number): Named {
  const top = runs.reduce((best, r) => {
    const line = g.lines.get(r.key)!;
    const y = (line.y1 + line.y2) / 2 - sizeOf(r.strands.length) / 2;
    return y < best.y ? { x: (line.x1 + line.x2) / 2, y } : best;
  }, { x: 0, y: Infinity });
  const [done, all] = runs.reduce(([a, b], r) => [a + r.done, b + r.strands.length], [0, 0]);
  const count = all && !runs.some((r) => r.unread) ? `${done}/${all}` : "";
  // Links with no pins mapped have nothing to count, so they must not read as done.
  const whole = runs.every((r) => r.strands.length) && done === all;
  const [w, h] = [(name.length * 7.4 + count.length * 6.6 + (unmapped || whole ? 20 : 0) + 30) * grow, 24 * grow];
  return { id, name, count, whole, unmapped, x: top.x - w / 2, y: top.y - 18 - h, w, h };
}

/** Drawn `grow` times as large, to be read from far. */
const AreaName = memo(function AreaName({ id, name, count, whole, unmapped, x, y, w: wide, selected, state, grow }: Omit<Named, "h"> & { selected: boolean; state: DropState; grow: number }) {
  const w = wide / grow;
  return (
    <g data-area={id} data-name={id} opacity={state === "cannot" ? 0.35 : 1} className="cursor-grab" transform={`translate(${x} ${y}) scale(${grow})`}>
      <rect width={w} height={24} rx={6} strokeWidth={selected || state === "drop" ? 2 : 1.25} className={cn("fill-background", selected || state === "drop" ? "stroke-primary" : "stroke-jacket-edge hover:stroke-foreground/70")} />
      <text x={10} y={16} fontSize={13} pointerEvents="none" className="select-none fill-foreground font-semibold">
        {name}<tspan dx={8} fontSize={12} className="fill-muted-foreground font-normal">{count}</tspan>
        {unmapped ? <tspan dx={8} fontSize={11} className="fill-warning-text">▲</tspan> : null}
      </text>
      {whole ? <path d={`M${w - 19} 12l3 3l5.5 -6.5`} fill="none" className="stroke-success" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" /> : null}
      {unmapped ? <title>{`${unmapped} ${unmapped === 1 ? "link" : "links"} not mapped`}</title> : null}
    </g>
  );
});

/** The name of a harness a drop makes, in the middle of what it takes. */
function NewName({ name, x, y, grow }: { name: string; x: number; y: number; grow: number }) {
  const w = name.length * 7.4 + 20;
  return (
    <g transform={`translate(${x} ${y}) scale(${grow})`}>
      <rect x={-w / 2} y={-12} width={w} height={24} rx={6} strokeWidth={2} className="fill-background stroke-primary" />
      <text y={4.5} fontSize={13} textAnchor="middle" className="fill-foreground font-semibold">{name}</text>
    </g>
  );
}

/** One link's place on a card: its wires on the side they leave by, `y` from the top of the card. */
interface Seat { run: Run; side: 1 | -1; y: number; /** The card is the link's `b`. */ far: boolean }
interface FaceProps {
  kind: "connector" | "patch" | "harness"; name: string; board?: string; w: number; h: number; seats: Seat[]; patch?: DocumentPatch; saver: boolean;
  selected: boolean; state: DropState; grow: number; missing: boolean; lit: ReadonlyMap<string, ReadonlySet<string>> | null;
}
const HEAD_ROOM = 27;
const MONO = 0.61;

/** The pins of a link, a mark for each wire: solid when it is made. `inset` and `long` are across the card's edge. */
function Marks({ seats, w, inset, long, missing, lit }: { lit: FaceProps["lit"]; seats: Seat[]; w: number; inset: number; long: number; missing: boolean }) {
  let [made, open, traced] = ["", "", ""];
  for (const { run, side, y } of seats) {
    const x = side > 0 ? w - inset : inset;
    run.strands.forEach((s, i) => { const d = `M${x} ${y + offsetOf(i, run.strands.length)}h${-side * long}`; if (lit && run.harness && crosses(run, i, lit.get(run.harness) ?? EMPTY)) traced += d; else if (s.done) made += d; else open += d; });
  }
  return (
    <>
      {made ? <path d={made} className="stroke-foreground/80" opacity={missing || lit ? 0.25 : 1} strokeWidth={3.4} /> : null}
      {traced ? <path d={traced} className="stroke-trace" strokeWidth={4.4} /> : null}
      {open ? <path d={open} className={missing ? "stroke-missing" : "stroke-muted-foreground/85"} strokeWidth={missing ? 2 : 1.25} /> : null}
    </>
  );
}

/** What a card shows, from its own corner, so that moving it draws nothing anew. */
const Face = memo(function Face({ kind, name, board = "", w, h, seats, patch, saver, selected, state, grow, missing, lit }: FaceProps) {
  const strong = state === "drop" || selected;
  const reached = !!lit && seats.some(({ run }) => run.harness && run.strands.some((_, i) => crosses(run, i, lit.get(run.harness!) ?? EMPTY)));
  const edge = cn("fill-connector", strong || state === "can" ? "stroke-primary" : reached ? "stroke-trace" : "stroke-muted-foreground/85");
  const width = state === "drop" ? 2.5 : selected ? 2.25 : state === "can" || reached ? 1.75 : 1;
  const cap = saver ? <rect x={w - 4} y={HEAD_ROOM} width={8} height={Math.max(10, h - HEAD_ROOM - 8)} rx={2} strokeWidth={1.5} className="fill-background stroke-foreground/80" /> : null;
  if (kind === "harness") {
    return (
      <>
        <rect width={w} height={h} rx={12} strokeDasharray="5 4" strokeWidth={strong ? 2.25 : 1.25} className={cn("fill-jacket/50", strong || state === "can" ? "stroke-primary" : "stroke-jacket-edge")} />
        <text x={14} y={h / 2 + 5} fontSize={13} className="select-none fill-foreground font-semibold">{name}</text>
      </>
    );
  }
  if (kind === "patch") {
    const [mid, tall] = [w / 2, Math.max(10, h - HEAD_ROOM - 6)];
    const used = Object.values(patch!.pins ?? {}).filter((on) => on.length).length;
    return (
      <>
        {patch!.mounting === "panel" ? <path d={`M${mid} -22V${h + 22}`} strokeWidth={7} className="stroke-muted-foreground/60" /> : null}
        <rect width={w} height={h} rx={5} strokeWidth={width} className={edge} />
        <text x={mid} y={18} fontSize={13 * Math.min(1.3, grow)} textAnchor="middle" className="select-none fill-foreground font-semibold">{name}</text>
        {patch!.kind === "feed-through" ? <rect x={mid - 7} y={HEAD_ROOM} width={14} height={tall} rx={2} className="fill-muted-foreground" /> : <path d={`M${mid} ${HEAD_ROOM}v${tall}`} strokeWidth={1.5} className="stroke-muted-foreground" />}
        <Marks seats={seats} w={w} inset={7} long={22} missing={missing} lit={lit} />
        {cap}
        {/* From far there is no room for it between one patch connector and the next. */}
        {grow >= 1.6 ? null : <text x={mid} y={h + 4 + 11 * grow} fontSize={11 * grow} textAnchor="middle" strokeWidth={4} strokeLinejoin="round" style={{ paintOrder: "stroke" }} className="select-none fill-muted-foreground stroke-background">{`${used}/${patch!.pinCount} pins`}</text>}
      </>
    );
  }
  const far = grow >= 1.6;
  const size = far ? Math.min(26, h * 0.4) : 13;
  // Clear of the pin marks on the left edge.
  const left = far && seats.some((s) => s.side < 0) ? 21 : 10;
  // From far the name has the card to itself, so what it is on goes below it.
  const below = far && h > size * 2.4;
  const small = far ? size * 0.7 : 12;
  const room = Math.floor((w - 10 - left - (below ? 0 : name.length * size * 0.6 + 6)) / (small * 0.54));
  const row = 12.5 * grow;
  const letters = 10 * grow;
  return (
    <>
      <title>{`${board} ${name}`}</title>
      <rect width={w} height={h} rx={6} strokeWidth={width} className={edge} />
      <text x={left} y={below ? h / 2 - size * 0.12 : far ? h / 2 + size * 0.36 : 19} fontSize={size} className="select-none fill-foreground font-semibold">{name}<tspan {...(below ? { x: left, dy: small * 1.25 } : { dx: 6 })} fontSize={small} className="fill-muted-foreground font-normal">{shortened(board, Math.max(3, room))}</tspan></text>
      {far ? null : seats.map(({ run, side, y, far: b }) => {
        const nameAt = (i: number) => run.strands[i].ends?.[b ? 1 : 0] ?? run.strands[i].net;
        const all = netRows(run.strands.map((_, i) => nameAt(i)));
        const on = lit && run.harness ? lit.get(run.harness) ?? EMPTY : EMPTY;
        const traced = lit ? new Set(run.strands.flatMap((_, i) => (crosses(run, i, on) ? [nameAt(i)] : []))) : null;
        const top = y - sizeOf(run.strands.length) / 2;
        const fit = Math.max(1, Math.floor((sizeOf(run.strands.length) + 4) / row));
        const shown = all.length > fit ? all.slice(0, fit - 1) : all;
        const [from, to] = side > 0 ? [10, w - 14] : [14, w - 10];
        const chars = Math.floor((to - from) / (letters * MONO)) - 3;
        const short = shortenedApart(shown.map((r) => r.name), chars);
        return run.unread ? null : (
          <g key={run.key} fontSize={letters} className="select-none font-mono">
            {shown.map((r, i) => (
              <g key={r.name} opacity={traced && !r.nets.some((net) => traced.has(net)) ? 0.35 : 1} className={cn("fill-foreground/85", traced && r.nets.some((net) => traced.has(net)) && "font-bold")}>
                <text x={from} y={top + row * i + letters * 0.9}>{short.get(r.name)}</text>
                {r.count > 1 ? <text x={to} y={top + row * i + letters * 0.9} textAnchor="end" className="fill-muted-foreground">{r.count}</text> : null}
              </g>
            ))}
            {shown.length < all.length ? <text x={from} y={top + row * shown.length + letters * 0.9} className="fill-muted-foreground">{`+${all.length - shown.length}`}</text> : null}
          </g>
        );
      })}
      <Marks seats={seats} w={w} inset={0} long={7} missing={missing} lit={lit} />
      {cap}
    </>
  );
}, (p, q) => p.seats.length === q.seats.length && p.seats.every((s, i) => s.run === q.seats[i].run && s.side === q.seats[i].side && s.y === q.seats[i].y)
  && (["kind", "name", "board", "w", "h", "patch", "saver", "selected", "state", "grow", "missing", "lit"] as const).every((key) => p[key] === q[key]));

const EMPTY_SEATS: Seat[] = [];
const sameSeats = (p: Seat[], q: Seat[]) => p === q || (p.length === q.length && p.every((s, i) => s.run === q[i].run && s.side === q[i].side && s.y === q[i].y));

interface CardProps extends FaceProps { cardKey: CardKey; x: number; y: number; faded: boolean }
const Card = memo(function Card({ cardKey, x, y, faded, ...face }: CardProps) {
  return (
    <g data-card={cardKey} data-area={cardKey.startsWith("h:") ? cardKey.slice(2) : undefined} transform={`translate(${x} ${y})`} opacity={faded || face.state === "cannot" ? 0.35 : 1} className="cursor-grab">
      <Face {...face} />
    </g>
  );
}, (p, q) => p.cardKey === q.cardKey && p.x === q.x && p.y === q.y && p.w === q.w && p.h === q.h && p.faded === q.faded
  && p.kind === q.kind && p.name === q.name && p.board === q.board && p.patch === q.patch && p.saver === q.saver
  && p.selected === q.selected && p.state === q.state && p.grow === q.grow && p.missing === q.missing && p.lit === q.lit
  && sameSeats(p.seats, q.seats));

interface LabelWindow { minX: number; maxX: number; minY: number; maxY: number }
interface DocNames { harnesses: Map<string, string>; occurrences: Map<string, string>; patches: Map<string, DocumentPatch> }

const SystemDrawing = memo(function SystemDrawing({
  document, docNames, model, g, byHarness, seatsByCard, names, picked, taken, lit, reached, missing, labelWindow, grow,
  movingLinks, dropOver, dropOk, dropHarnesses, dropOutcomes, dropTurn, dropKnown: _,
}: {
  document: SystemDocument; docNames: DocNames; model: WiringModel; g: SystemWiringGeometry; byHarness: Map<string, Run[]>;
  seatsByCard: Map<string, Seat[]>; names: Named[]; picked: ReadonlySet<string>; taken: ReadonlySet<string>;
  lit: ReadonlyMap<string, ReadonlySet<string>> | null; reached: ReadonlySet<string>; missing: boolean;
  labelWindow: LabelWindow | null; grow: number; movingLinks: ReadonlySet<string> | null;
  dropOver: string | null; dropOk: boolean; dropHarnesses: ReadonlySet<string | null> | null;
  dropOutcomes: Map<string, Outcome> | null; dropTurn: number; dropKnown: boolean;
}) {
  const dark = lit !== null;
  const stateOf = (key: string): DropState => {
    if (!dropOutcomes) return null;
    if (dropOver === key && dropOk) return "drop";
    if (dropHarnesses && key.startsWith("h:") && dropHarnesses.has(key.slice(2))) return "drop";
    const known = dropOutcomes.get(`${key} ${dropTurn}`);
    return known ? ("error" in known ? "cannot" : "can") : null;
  };
  const inWindow = (line: RunLine) => labelWindow !== null
    && Math.max(line.x1, line.x2) > labelWindow.minX && Math.min(line.x1, line.x2) < labelWindow.maxX
    && Math.max(line.y1, line.y2) > labelWindow.minY && Math.min(line.y1, line.y2) < labelWindow.maxY;
  return (
    <>
      {(document.harnesses ?? []).map((h) => {
        const runs = byHarness.get(h.id);
        return runs ? <Area key={h.id} id={h.id} runs={runs} g={g} selected={picked.has(h.id)} state={stateOf(`h:${h.id}`)} /> : null;
      })}
      {model.runs.map((run) => {
        const line = g.lines.get(run.key)!;
        return (
          <Ribbon key={run.key} run={run} line={line} selected={picked.has(run.link) || taken.has(run.link)} lit={dark ? lit.get(run.harness ?? "") ?? EMPTY : null}
            missing={missing} moving={movingLinks?.has(run.link) ?? false} labels={inWindow(line)} grow={grow} />
        );
      })}
      {[...g.cards.values()].map((card) => {
        const { key, x, y, w, h } = card;
        const id = key.slice(2);
        const isHarness = key.startsWith("h:");
        const patch = key.startsWith("p:") ? docNames.patches.get(id) : undefined;
        let name: string;
        let board = "";
        if (isHarness) name = docNames.harnesses.get(id) ?? "";
        else if (patch) name = patch.name;
        else {
          const slash = id.indexOf("/");
          const occ = id.slice(0, slash);
          name = id.slice(slash + 1);
          board = docNames.occurrences.get(occ) ?? occ;
        }
        return (
          <Card key={key} cardKey={key} x={x} y={y} w={w} h={h} kind={isHarness ? "harness" : patch ? "patch" : "connector"}
            name={name} board={board} patch={patch} saver={!!document.savers?.[id]} seats={seatsByCard.get(key) ?? EMPTY_SEATS}
            missing={missing} lit={lit} selected={picked.has(id)} faded={dark && !reached.has(key)} state={key.startsWith("c:") ? null : stateOf(key)} grow={grow} />
        );
      })}
      {names.map(({ h: _, ...name }) => <AreaName key={name.id} {...name} selected={picked.has(name.id)} state={stateOf(`h:${name.id}`)} grow={grow} />)}
    </>
  );
});

const unmappedIn = (runs: Run[]) => new Set(runs.filter((r) => !r.strands.length && !r.unread).map((r) => r.link)).size;

/** Every link of the system and the harnesses that carry them. Drag a link onto a harness or patch connector to send it that way: what the drop does is drawn before it is made. */
export function SystemWiring(props: SystemWiringProps) {
  const { document, model, pins, selected, lit, missing, patching, canEdit, cancelled } = props;
  const [drag, setDrag] = useState<{ value: Drag; epoch: number } | null>(null);
  const press = useRef<Press | null>(null);
  const tip = useRef<HTMLDivElement>(null);
  const pointer = useRef<{ clientX: number; clientY: number }>({ clientX: 0, clientY: 0 });
  const last = useRef({ key: "", at: 0 });
  const live = drag?.epoch === cancelled ? drag.value : null;
  const set = (value: Drag | null) => setDrag(value && { value, epoch: cancelled });

  const places = useMemo(() => placesOf(document, model), [document, model]);
  const cards = live?.kind === "cards" ? live : null;
  const shown = useMemo(() => (cards ? new Map([...places, ...[...cards.from].map(([key, at]): [CardKey, Point] => [key, { x: at.x + cards.dx, y: at.y + cards.dy }])]) : places), [places, cards]);
  const base = useMemo(() => systemGeometry(model, places), [model, places]);
  const g = useMemo(() => (shown === places ? base : systemGeometry(model, shown)), [model, shown, places, base]);
  const settled = base.bounds;
  const { host, size, camera, setCamera, zoomBy, world, viewBox, pan, panning } = useSvgViewport(settled, { fitRequest: props.fitRequest, minZoom: 0.08, maxZoom: 5, fitPadding: 0.94, maxFitZoom: 1.25,
    place: `${props.place} all`, reveal: { request: props.reveal, at: selected.flatMap((id) => [`[data-run="${id}"]`, `[data-run^="${id}/"]`, `[data-area="${id}"]`, `[data-card="p:${id}"]`]).join() || "none" } });

  const byHarness = useMemo(() => runsByHarness(model), [model]);
  const seatsByCard = useMemo(() => {
    const map = new Map<string, Seat[]>();
    for (const run of model.runs) {
      const line = g.lines.get(run.key);
      if (!line) continue;
      const ca = g.cards.get(run.a);
      if (ca) {
        let list = map.get(run.a);
        if (!list) map.set(run.a, (list = []));
        list.push({ run, side: line.d, y: line.y1 - ca.y, far: false });
      }
      const cb = g.cards.get(run.b);
      if (cb) {
        let list = map.get(run.b);
        if (!list) map.set(run.b, (list = []));
        list.push({ run, side: line.d > 0 ? -1 : 1, y: line.y2 - cb.y, far: true });
      }
    }
    return map;
  }, [model.runs, g]);
  const runByLink = useMemo(() => new Map(model.runs.map((r) => [r.link, r])), [model.runs]);
  const docNames = useMemo<DocNames>(() => ({
    harnesses: new Map((document.harnesses ?? []).map((h) => [h.id, h.name])),
    occurrences: new Map((document.occurrences ?? []).map((o) => [o.id, o.name])),
    patches: new Map((document.patches ?? []).map((p) => [p.id, p])),
  }), [document.harnesses, document.occurrences, document.patches]);

  const links = live?.kind === "link" ? live : null;
  const rightward = (link: string) => g.lines.get(runByLink.get(link)!.key)!.d > 0;
  const outcome = (d: LinkDrag, key: string): Outcome => {
    const name = `${key} ${d.turn}`;
    if (!d.outcomes.has(name)) d.outcomes.set(name, dropOnto(document, pins, d.links, targetOf(key), d.turn, rightward));
    return d.outcomes.get(name)!;
  };
  const outcomeOf = useRef(outcome);
  useEffect(() => { outcomeOf.current = outcome; });
  const targets = useMemo(() => [...(document.harnesses ?? []).map((h) => `h:${h.id}`), ...(document.patches ?? []).map((p) => `p:${p.id}`)], [document]);

  // Every target is worked out in the first frames of the drag, a few milliseconds in each.
  const working = links && !links.known ? links : null;
  useEffect(() => {
    if (!working) return;
    let frame = 0;
    let i = 0;
    const step = () => {
      for (const until = performance.now() + 5; i < targets.length && performance.now() < until; i += 1) outcomeOf.current(working, targets[i]);
      if (i < targets.length) frame = requestAnimationFrame(step);
      else setDrag((now) => (now?.value.kind === "link" && now.value.outcomes === working.outcomes ? { ...now, value: { ...now.value, known: true } } : now));
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [working, targets]);

  // F turns the drop round while one is held; otherwise it fits the view.
  const holding = links !== null;
  useEffect(() => {
    if (!holding) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() !== "f" || event.metaKey || event.ctrlKey) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      if (!event.repeat) setDrag((now) => (now?.value.kind === "link" ? { ...now, value: { ...now.value, turn: now.value.turn + 1, known: false } } : now));
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [holding]);

  const result = links?.over ? outcome(links, links.over) : null;
  const ghost = useMemo(() => {
    if (!result || "error" in result || !links) return null;
    const after = wiringModel(result.after, new Map(links.links.map(({ link }) => [link, pins.get(link) ?? []])));
    const rest = model.runs.filter((r) => !links.links.some((l) => l.link === r.link));
    const all = { runs: [...rest, ...after.runs.filter((r) => links.links.some((l) => l.link === r.link))], cards: [...new Set([...model.cards.filter((key) => !key.startsWith("h:")), ...after.cards.filter((key) => !key.startsWith("h:"))])] };
    const geometry = systemGeometry(all, placesOf(result.after, all, links.places));
    const mine = all.runs.filter((r) => !rest.includes(r));
    const grown = [...geometry.cards.values()].filter((c) => c.key.startsWith("p:") && mine.some((r) => r.a === c.key || r.b === c.key) && c.h !== g.cards.get(c.key)?.h);
    return { grown, runs: mine.map((run) => ({ run, line: geometry.lines.get(run.key)! })), harnesses: new Set(mine.map((r) => r.harness)), document: result.after };
  }, [result, links, model, pins, g]);
  const movingLinks = useMemo(() => (links ? new Set(links.links.map((l) => l.link)) : null), [links]);

  const place = () => {
    if (!tip.current || !host.current) return;
    const box = host.current.getBoundingClientRect();
    tip.current.style.left = `${Math.min(pointer.current.clientX - box.left + 16, box.width - 250)}px`;
    tip.current.style.top = `${Math.min(pointer.current.clientY - box.top + 18, box.height - 100)}px`;
  };
  useEffect(place);

  /** Where everything is now is kept with the first edit, so nothing moves by itself after it. */
  const settle = (after: SystemDocument, extra?: [CardKey, Point][]) => holdPlaces(document, model, after, extra);

  const hitAt = (event: { clientX: number; clientY: number }) => window.document.elementsFromPoint(event.clientX, event.clientY).filter((e) => host.current?.contains(e));
  const attr = (hits: Element[], name: string) => { for (const e of hits) { const found = e.closest(`[data-${name}]`); if (found) return found.getAttribute(`data-${name}`)!; } return null; };

  const down = (event: ReactPointerEvent) => {
    if (event.button !== 0 || (event.target as Element).closest("[data-overlay]")) return;
    const at = world(event);
    if (!at || !camera) return;
    host.current?.setPointerCapture(event.pointerId);
    const first = hitAt(event).slice(0, 1);
    const [card, name, key] = [attr(first, "card"), attr(first, "name"), attr(first, "run")];
    const run = model.runs.find((r) => r.key === key);
    const move = canEdit && !patching;
    const start = (): Drag | null => {
      const keys = !move ? [] : card ? [card] : name ? [...new Set((byHarness.get(name) ?? []).flatMap((r) => [r.a, r.b]).filter((k) => k.startsWith("c:")))] : [];
      if (keys.length) return { kind: "cards", from: new Map(keys.map((k) => [k, places.get(k)!])), dx: 0, dy: 0 };
      if (patching || event.pointerType === "touch") return null;
      if (!move || !run) return { kind: "box", from: at, x: 0, y: 0, add: false };
      const many = selected.includes(run.link) ? selected.filter((id) => pins.has(id)) : [];
      const picked = many.length > 1 ? many : [run.link];
      return {
        kind: "link", places, outcomes: new Map(), over: null, turn: 0, known: false,
        links: picked.map((link) => ({ link, index: link === run.link ? run.index : Math.max(0, model.runs.find((r) => r.link === link && r.harness === run.harness)?.index ?? 0) })),
      };
    };
    if (event.pointerType === "touch" && !(move && (card || name || run))) pan(event.nativeEvent);
    press.current = { x: event.clientX, y: event.clientY, at, moved: false, start };
  };

  const move = (event: ReactPointerEvent) => {
    const p = press.current;
    pointer.current = { clientX: event.clientX, clientY: event.clientY };
    if (!p || !camera) return;
    const [dx, dy] = [event.clientX - p.x, event.clientY - p.y];
    let now = live;
    if (!p.moved) {
      if (Math.hypot(dx, dy) < 5) return;
      p.moved = true;
      now = p.start();
      // A view that still fits itself would jump when something lands.
      if (now) setCamera(camera);
    }
    if (!now) return;
    if (now.kind === "box") {
      const box = host.current!.getBoundingClientRect();
      set({ ...now, x: event.clientX - box.left, y: event.clientY - box.top, add: adds(event) });
    } else if (now.kind === "cards") {
      const to = world(event)!;
      const nextDx = Math.round((to.x - p.at.x) / 10) * 10;
      const nextDy = Math.round((to.y - p.at.y) / 10) * 10;
      if (now !== live || nextDx !== now.dx || nextDy !== now.dy) set({ ...now, dx: nextDx, dy: nextDy });
    } else {
      const box = host.current!.getBoundingClientRect();
      const push = (at: number, low: number, high: number) => (at < low + 30 ? -14 : at > high - 30 ? 14 : 0);
      const [px, py] = [push(event.clientX, box.left, box.right), push(event.clientY, box.top, box.bottom)];
      if (px || py) setCamera({ ...camera, cx: camera.cx + px / camera.zoom, cy: camera.cy + py / camera.zoom });
      const hits = hitAt(event);
      const onCard = attr(hits, "card");
      const area = attr(hits, "area");
      const over = onCard?.startsWith("p:") ? onCard : area ? `h:${area}` : onCard ? null : "new";
      if (now !== live || over !== now.over) set({ ...now, over });
      place();
    }
  };

  const up = (event: ReactPointerEvent) => {
    const p = press.current;
    if (!p || event.button !== 0) return;
    press.current = null;
    const now = live;
    set(null);
    const many = adds(event);
    const kept = selected.filter((x) => pins.has(x));
    if (p.moved) {
      const at = world(event);
      if (now?.kind === "box" && at) props.onSelect([...new Set([...(many ? kept : []), ...linksIn(model, g.lines, boxOf(now.from, at))])]);
      if (now?.kind === "cards" && (now.dx || now.dy)) props.onApply(settle(document, [...now.from].map(([key, at]) => [key, { x: at.x + now.dx, y: at.y + now.dy }])));
      if (now?.kind === "link" && now.over) {
        const made = outcome(now, now.over);
        if (made && "error" in made) toast.warning(made.error);
        else if (made) { props.onApply([...made.ops, ...settle(made.after)]); props.onSelect(now.links.map((l) => l.link)); }
      }
      return;
    }
    const first = hitAt(event).slice(0, 1);
    const run = model.runs.find((r) => r.key === attr(first, "run"));
    if (patching) {
      const made = addPatch(document, pins, run ? { link: run.link, index: run.index } : null, run ? rightward(run.link) : true);
      if ("error" in made) { toast.warning(made.error); return; }
      const height = run ? 39 + run.strands.length * PITCH : 56;
      props.onApply([...made.ops, ...settle(made.after, [[`p:${made.patch}`, { x: Math.round(p.at.x - 44), y: Math.round(p.at.y - height / 2) }]])]);
      props.onSelect([made.patch]);
      props.onPatched();
      return;
    }
    const card = attr(first, "card");
    const area = attr(first, "area");
    const id = run?.link ?? card?.slice(2) ?? area;
    const twice = last.current.key === (run?.key ?? id) && event.timeStamp - last.current.at < 400;
    last.current = { key: run?.key ?? id ?? "", at: event.timeStamp };
    const harness = run ? run.harness : card && !card.startsWith("h:") ? null : area;
    if (twice && harness) { props.onOpen(harness); return; }
    if (!id) { props.onSelect([]); return; }
    props.onSelect(!many || !run ? [id] : kept.includes(id) ? kept.filter((x) => x !== id) : [...kept, id]);
  };

  const zoomed = (camera?.zoom ?? 0) >= LABELS_AT;
  const grow = growth(camera?.zoom ?? 1);
  // Buffered window for zoomed-in wire labels so panning inside the margin skips re-rendering the drawing.
  const cachedWindow = useRef<LabelWindow | null>(null);
  let labelWindow: LabelWindow | null = null;
  if (zoomed && camera) {
    const hw = size.w / camera.zoom / 2;
    const hh = size.h / camera.zoom / 2;
    const prev = cachedWindow.current;
    if (prev && camera.cx - hw >= prev.minX + 40 && camera.cx + hw <= prev.maxX - 40 && camera.cy - hh >= prev.minY + 40 && camera.cy + hh <= prev.maxY - 40) {
      labelWindow = prev;
    } else {
      labelWindow = { minX: camera.cx - hw - 260, maxX: camera.cx + hw + 260, minY: camera.cy - hh - 260, maxY: camera.cy + hh + 260 };
      cachedWindow.current = labelWindow;
    }
  } else {
    cachedWindow.current = null;
  }
  const names = useMemo(() => {
    const all = (document.harnesses ?? []).flatMap((h) => {
      const runs = byHarness.get(h.id);
      return runs ? [named(h.id, `${h.id.toUpperCase()} ${h.name}`, runs, g, unmappedIn(runs), grow)] : [];
    });
    const tops = clearNames(all, [...g.cards.values()]);
    return all.map((name, i) => ({ ...name, y: tops[i] }));
  }, [document.harnesses, byHarness, g, grow]);
  const box = live?.kind === "box" && camera
    ? boxOf(live.from, { x: camera.cx + (live.x - size.w / 2) / camera.zoom, y: camera.cy + (live.y - size.h / 2) / camera.zoom }) : null;
  const taken = useMemo<ReadonlySet<string>>(() => (box ? new Set(linksIn(model, g.lines, box)) : EMPTY), [box, model, g.lines]);
  const clearPicked = live?.kind === "box" && !live.add;
  const picked = useMemo<ReadonlySet<string>>(() => (clearPicked ? EMPTY : new Set(selected)), [clearPicked, selected]);
  const reached = useMemo<ReadonlySet<string>>(() => {
    if (!lit) return EMPTY;
    const out = new Set<string>();
    for (const r of model.runs) {
      const on = r.harness ? lit.get(r.harness) : undefined;
      if (on && r.strands.some((s) => s.wire && on.has(s.wire.id))) { out.add(r.a); out.add(r.b); }
    }
    return out;
  }, [model.runs, lit]);

  const said = !links?.over || !result ? null : "error" in result ? null : (() => {
    const via = links.links.length === 1 ? ghost?.runs.map(({ run }) => run) ?? [] : [];
    const names = (via.length ? via.map((r) => r.harness) : [...(ghost?.harnesses ?? [])]).map((h) => result.after.harnesses?.find((x) => x.id === h)?.name ?? "No harness");
    const patches = [...new Set(ghost?.runs.flatMap(({ run }) => [run.a, run.b]).filter((key) => key.startsWith("p:")))].map((key) => result.after.patches!.find((p) => p.id === key.slice(2))!)
      .filter((p) => p.pins !== document.patches?.find((x) => x.id === p.id)?.pins);
    const open = new Map<string, number>();
    for (const { run } of ghost?.runs ?? []) open.set(run.link, Math.max(open.get(run.link) ?? 0, run.strands.length - run.done));
    const left = [...open.values()].reduce((a, b) => a + b, 0);
    return {
      title: names.join(via.length ? " → " : ", "),
      lines: [
        ...patches.map((p) => `${p.name}: ${Object.keys(p.pins ?? {}).length} of ${p.pinCount} pins`), left ? `${left} to wire` : "All wired",
        ...(result.bundles ? [`${result.bundles} ${result.bundles === 1 ? "bundle" : "bundles"} removed`] : []),
      ],
    };
  })();

  return (
    <div ref={host} role="application" aria-label="Wiring of all harnesses" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={() => { press.current = null; set(null); }}
      className={cn("relative min-h-0 flex-1 touch-none select-none overflow-hidden bg-background", patching && "cursor-crosshair", panning && "cursor-grabbing", links && "cursor-grabbing [&_*]:!cursor-grabbing")}>
      {viewBox ? (
        <svg className="absolute inset-0 size-full" viewBox={viewBox}>
          <SystemDrawing document={document} docNames={docNames} model={model} g={g} byHarness={byHarness} seatsByCard={seatsByCard} names={names}
            picked={picked} taken={taken} lit={lit} reached={reached} missing={missing} labelWindow={labelWindow} grow={grow}
            movingLinks={movingLinks} dropOver={links?.over ?? null} dropOk={!!result && !("error" in result)}
            dropHarnesses={ghost?.harnesses ?? null} dropOutcomes={links ? links.outcomes : null} dropTurn={links?.turn ?? 0} dropKnown={links?.known ?? false} />
          {box && camera ? <BoxMark box={box} zoom={camera.zoom} count={taken.size} one="link" /> : null}
          {ghost ? (
            <g pointerEvents="none">
              {ghost.grown.map((c) => <rect key={c.key} x={c.x} y={c.y} width={c.w} height={c.h} rx={5} strokeWidth={2} strokeDasharray="6 4" className="fill-none stroke-primary" />)}
              {ghost.runs.map(({ run, line }) => (
                <g key={run.key}>
                  <path d={runBand(line, run.strands.length, 6)} strokeWidth={1.5} className="fill-background/85 stroke-primary" />
                  <Wires run={run} line={line} look="fresh" />
                  {run.harness && !document.harnesses?.some((h) => h.id === run.harness) ? (
                    <NewName name={ghost.document.harnesses!.find((h) => h.id === run.harness)!.name} x={(line.x1 + line.x2) / 2} y={(line.y1 + line.y2) / 2} grow={grow} />
                  ) : null}
                </g>
              ))}
            </g>
          ) : null}
        </svg>
      ) : null}
      {links?.over && result ? (
        <div ref={tip} data-overlay role="status" className="pointer-events-none absolute z-10 grid gap-0.5 rounded-md border bg-popover px-2.5 py-1.5 text-xs text-popover-foreground shadow-md">
          {said ? <span className="font-semibold">{said.title}</span> : <span className="flex items-center gap-1.5 font-medium"><Ban aria-hidden className="size-3.5 text-destructive-text" />{"error" in result ? result.error : ""}</span>}
          {said?.lines.map((text) => <span key={text} className="text-muted-foreground">{text}</span>)}
          {result.ways > 1 ? <span className="flex items-center gap-1.5"><kbd className="rounded border bg-muted px-1 font-mono">F</kbd> Other way</span> : null}
        </div>
      ) : null}
      <ZoomButtons onZoom={zoomBy} onFit={props.onFit} onSelectAll={model.runs.length ? () => props.onSelect([...new Set(model.runs.map((r) => r.link))]) : undefined} />
    </div>
  );
}

/** How large names are drawn at a zoom: larger from far and smaller from near, in steps so that most frames change nothing. */
const growth = (zoom: number) => 2 ** (Math.round(Math.log2(zoom < 0.9 ? Math.min(3.5, 0.9 / zoom) : zoom > 1.6 ? 1.6 / zoom : 1) * 4) / 4);
const EMPTY: ReadonlySet<string> = new Set();

/** What people call a link: its two connectors. */
export const linkTitle = (document: SystemDocument, link: string): string => {
  const own = document.connections?.find((c) => c.id === link);
  const name = (e: { occ: string; conn: string }) => `${document.occurrences?.find((o) => o.id === e.occ)?.name ?? e.occ} ${e.conn}`;
  return own ? `${name(own.a)} – ${name(own.b)}` : connectionName(link);
};
