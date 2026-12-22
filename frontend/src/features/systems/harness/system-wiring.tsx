import { memo, useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { Maximize2, Minus, Plus } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import { connectionName, type Op, type SystemDocument, type ViewHarness } from "../api";
import { useSvgViewport } from "../use-svg-viewport";
import type { Point } from "./geometry";
import { WIRE_COLOURS } from "./model";
import { addPatch, dropOnto, type LinkPins, type Target } from "./route";
import {
  holdPlaces, offsetOf, placesOf, runBand, runPath, sizeOf, systemGeometry, wiringModel, PITCH, type CardKey, type Run, type RunLine, type SystemCard, type SystemWiringGeometry, type WiringModel,
} from "./system-wiring-geometry";

interface SystemWiringProps {
  document: SystemDocument;
  model: WiringModel;
  pins: LinkPins;
  harnesses: ViewHarness[];
  selected: string[];
  /** The wires a followed net crosses, by harness; the rest fades. */
  lit: ReadonlyMap<string, ReadonlySet<string>> | null;
  /** Only what is not wired yet stands out. */
  missing: boolean;
  /** The next click puts a patch connector there. */
  patching: boolean;
  canEdit: boolean;
  fitRequest: number;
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
type Drag = { kind: "pan" } | { kind: "cards"; from: Map<CardKey, Point>; dx: number; dy: number } | LinkDrag;
interface Press { x: number; y: number; at: Point; cx: number; cy: number; moved: boolean; start: () => Drag }

const targetOf = (key: string): Target => (key === "new" ? "new" : key.startsWith("p:") ? { patch: key.slice(2) } : { harness: key.slice(2) });
const colourOf = (name: string | undefined) => (name ? WIRE_COLOURS[name.toLowerCase()] ?? name : undefined);
const LABELS_AT = 1.7;

/** A net's name and pins at both ends of each wire. */
function Labels({ run, line }: { run: Run; line: RunLine }) {
  const { d } = line;
  const [near, far] = d > 0 ? ["start", "end"] as const : ["end", "start"] as const;
  return (
    <g fontSize={4.6} pointerEvents="none" className="select-none fill-foreground stroke-background font-mono" strokeWidth={2.4} strokeLinejoin="round" style={{ paintOrder: "stroke" }}>
      {run.strands.map((s, i) => {
        const off = offsetOf(i, run.strands.length) + 1.6;
        return (
          <g key={i}>
            <text x={line.x1 + d * 3} y={line.y1 + off} textAnchor={near}><tspan className="fill-muted-foreground">{s.a}</tspan><tspan dx={3}>{s.net}</tspan></text>
            <text x={line.x2 - d * 3} y={line.y2 + off} textAnchor={far}>{run.b.startsWith("c:") && d > 0 ? <tspan>{s.net}</tspan> : null}<tspan dx={3} className="fill-muted-foreground">{s.b}</tspan>{run.b.startsWith("c:") && d < 0 ? <tspan dx={3}>{s.net}</tspan> : null}</text>
          </g>
        );
      })}
    </g>
  );
}

/** The wires of one stretch: made ones in their colours, the others dashed. One path a colour, however many wires. */
function Wires({ run, line, lit = null, fresh = false }: { run: Run; line: RunLine; lit?: ReadonlySet<string> | null; /** Not stored yet. */ fresh?: boolean }) {
  const n = run.strands.length;
  const groups = new Map<string, { d: string; colour?: string; stripe?: string; faded: boolean }>();
  let [open, shut] = ["", ""];
  run.strands.forEach((s, i) => {
    const d = runPath(line, offsetOf(i, n));
    const faded = lit !== null && !(s.wire && lit.has(s.wire.id));
    if (!s.done) { if (faded) shut += d; else open += d; return; }
    const key = `${s.wire?.color} ${s.wire?.stripe} ${faded}`;
    const group = groups.get(key) ?? { d: "", colour: colourOf(s.wire?.color), stripe: colourOf(s.wire?.stripe), faded };
    group.d += d;
    groups.set(key, group);
  });
  return (
    <g fill="none" pointerEvents="none">
      {[...groups].map(([key, g]) => (
        <g key={key} opacity={g.faded ? 0.12 : 1}>
          <path d={g.d} className={fresh ? "stroke-primary" : "stroke-foreground/60"} strokeWidth={4} />
          <path d={g.d} stroke={g.colour} className={g.colour ? undefined : "stroke-card"} strokeWidth={2.8} />
          {g.stripe ? <path d={g.d} stroke={g.stripe} strokeWidth={1.2} strokeDasharray="7 7" /> : null}
        </g>
      ))}
      {open ? <path d={open} className={fresh ? "stroke-primary" : "stroke-muted-foreground"} strokeWidth={fresh ? 1.8 : 1.2} strokeDasharray="4 4" /> : null}
      {shut ? <path d={shut} opacity={0.15} className="stroke-muted-foreground" strokeWidth={1.2} strokeDasharray="4 4" /> : null}
      {n ? null : <path d={runPath(line)} className={fresh ? "stroke-primary/50" : "stroke-muted-foreground/50"} strokeWidth={8} strokeDasharray="3 5" />}
    </g>
  );
}

const sameLine = (p: RunLine, q: RunLine) => p.x1 === q.x1 && p.y1 === q.y1 && p.x2 === q.x2 && p.y2 === q.y2 && p.d === q.d;

const Ribbon = memo(function Ribbon({ run, line, selected, lit, faded, labels, grow }: { grow: number; run: Run; line: RunLine; selected: boolean; lit: ReadonlySet<string> | null; faded: boolean; labels: boolean }) {
  const n = run.strands.length;
  const text = !n ? "Not mapped" : `${run.testOnly ? "Test " : ""}${run.done}/${n}`;
  const w = text.length * 6.4 + 16;
  const [x, y] = [(line.x1 + line.x2) / 2, (line.y1 + line.y2) / 2];
  const whole = n > 0 && run.done === n;
  return (
    <g data-run={run.key} className="cursor-pointer" opacity={faded ? 0.15 : 1}>
      <path d={runBand(line, n, 5)} fill="transparent" />
      {selected ? <path d={runBand(line, n, 5)} pointerEvents="none" className="fill-primary/35" /> : null}
      <Wires run={run} line={line} lit={lit} />
      {labels ? <Labels run={run} line={line} /> : (
        <>
          <rect x={x - (w * grow) / 2} y={y - 10 * grow} width={w * grow} height={20 * grow} rx={10 * grow} strokeWidth={grow} className={cn("fill-card", whole ? "stroke-success" : !n || (!run.harness && !run.testOnly) ? "stroke-warning" : "stroke-border")} />
          <text x={x} y={y + 4 * grow} fontSize={11 * grow} textAnchor="middle" className={cn("select-none", whole ? "fill-success" : "fill-foreground")}>{text}</text>
        </>
      )}
    </g>
  );
}, (p, q) => p.run === q.run && sameLine(p.line, q.line) && p.selected === q.selected && p.lit === q.lit && p.faded === q.faded && p.labels === q.labels && p.grow === q.grow);

/** The area of a harness: a band round its links and connectors. */
const Area = memo(function Area({ id, runs, g, selected, state }: { id: string; runs: Run[]; g: SystemWiringGeometry; selected: boolean; state: "can" | "cannot" | "drop" | null }) {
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
  const edge = selected || state === "drop" || state === "can";
  return (
    <g data-area={id} opacity={state === "cannot" ? 0.4 : 1}>
      <g opacity={edge ? 1 : 0.4}>{layer(1.5, edge ? "stroke-primary" : "stroke-muted-foreground", edge ? "fill-primary" : "fill-muted-foreground")}</g>
      {layer(0, state === "drop" ? "stroke-accent" : "stroke-muted", state === "drop" ? "fill-accent" : "fill-muted")}
    </g>
  );
});

/** A harness's name, how much of it is wired and what it lacks, above its highest link. Drawn `grow` times as large, to be read from far. */
const AreaName = memo(function AreaName({ id, name, runs, g, selected, state, needs, grow }: {
  id: string; name: string; runs: Run[]; g: SystemWiringGeometry; selected: boolean; state: "can" | "cannot" | "drop" | null; needs: string[]; grow: number;
}) {
  const top = runs.reduce((best, r) => {
    const line = g.lines.get(r.key)!;
    const y = (line.y1 + line.y2) / 2 - sizeOf(r.strands.length) / 2;
    return y < best.y ? { x: (line.x1 + line.x2) / 2, y } : best;
  }, { x: 0, y: Infinity });
  const [done, all] = runs.reduce(([a, b], r) => [a + r.done, b + r.strands.length], [0, 0]);
  const count = `${done}/${all}`;
  const w = name.length * 6.8 + count.length * 6.6 + (needs.length ? 20 : 0) + 30;
  return (
    <g data-area={id} data-name={id} opacity={state === "cannot" ? 0.4 : 1} className="cursor-grab" transform={`translate(${top.x} ${top.y - 18}) scale(${grow})`}>
      <rect x={-w / 2} y={-24} width={w} height={24} rx={6} className={cn("fill-card", selected ? "stroke-primary" : "stroke-border")} />
      <text x={-w / 2 + 10} y={-8} fontSize={12} className="select-none fill-foreground font-semibold">
        {name}<tspan dx={8} className={cn("font-normal", all && done === all ? "fill-success" : "fill-muted-foreground")}>{count}</tspan>
        {needs.length ? <tspan dx={8} className="fill-warning">▲</tspan> : null}
      </text>
      {needs.length ? <title>{needs.join("\n")}</title> : null}
    </g>
  );
});

function Card({ card, document, selected, faded, state, grow }: { grow: number; card: SystemCard; document: SystemDocument; selected: boolean; faded: boolean; state: "can" | "cannot" | "drop" | null }) {
  const { key, x, y, w, h } = card;
  const id = key.slice(2);
  const edge = cn("fill-card", state === "drop" || state === "can" || selected ? "stroke-primary" : "stroke-muted-foreground/60");
  const width = state === "drop" ? 3 : selected || state === "can" ? 2 : 1;
  if (key.startsWith("h:")) {
    return (
      <g data-card={key} data-area={id} opacity={state === "cannot" ? 0.4 : 1} className="cursor-grab">
        <rect x={x} y={y} width={w} height={h} rx={12} strokeDasharray="5 4" strokeWidth={width} className={edge} />
        <text x={x + 14} y={y + 33} fontSize={12} className="select-none fill-foreground font-semibold">{document.harnesses?.find((x1) => x1.id === id)?.name}</text>
      </g>
    );
  }
  if (key.startsWith("p:")) {
    const patch = document.patches!.find((p) => p.id === id)!;
    const used = Object.values(patch.pins ?? {}).filter((on) => on.length).length;
    const [mid, top, tall] = [x + w / 2, y + HEAD_ROOM, Math.max(10, h - HEAD_ROOM - 8)];
    const half = (at: number, width1: number, solid: boolean) => <rect x={mid + at} y={top} width={width1} height={tall} rx={2} className={solid ? "fill-muted-foreground" : "fill-border stroke-muted-foreground"} />;
    return (
      <g data-card={key} opacity={faded || state === "cannot" ? 0.35 : 1} className="cursor-grab">
        {patch.mounting === "panel" ? <path d={`M${mid} ${y - 18}V${y + h + 18}`} strokeWidth={6} className="stroke-muted-foreground/50" /> : null}
        <rect x={x} y={y} width={w} height={h} rx={5} strokeWidth={width} className={edge} />
        <text x={mid} y={y + 18} fontSize={12 * Math.min(1.3, grow)} textAnchor="middle" className="select-none fill-foreground font-semibold">{patch.name}</text>
        {patch.kind === "feed-through" ? <>{half(-17, 8, false)}{half(-7, 14, true)}{half(9, 8, false)}</> : <>{half(-13, 11, false)}{half(1, 11, true)}</>}
        {document.savers?.[id] ? <rect x={x + w - 10} y={top} width={5} height={tall} rx={2} className="fill-warning/50 stroke-warning" /> : null}
        <text x={mid} y={y + h + 4 + 11 * grow} fontSize={11 * grow} textAnchor="middle" strokeWidth={4} strokeLinejoin="round" style={{ paintOrder: "stroke" }} className="select-none fill-muted-foreground stroke-background">{`${used}/${patch.pinCount} pins`}</text>
      </g>
    );
  }
  const slash = id.indexOf("/");
  const [board, conn] = [document.occurrences?.find((o) => o.id === id.slice(0, slash))?.name ?? id.slice(0, slash), id.slice(slash + 1)];
  // A tall card has room for a larger name.
  const size = 12 * Math.min(grow, h / 40, 2);
  const room = Math.floor((w - 20) / (size * 0.58)) - conn.length;
  return (
    <g data-card={key} opacity={faded ? 0.35 : 1} className="cursor-grab">
      <title>{`${board} ${conn}`}</title>
      <rect x={x} y={y} width={w} height={h} rx={6} strokeWidth={width} className={edge} />
      <text x={x + 10} y={y + 7 + size} fontSize={size} className="select-none fill-foreground font-semibold">{conn}<tspan dx={6} className="fill-muted-foreground font-normal">{board.length > room ? `${board.slice(0, Math.max(0, room - 1))}…` : board}</tspan></text>
      {document.savers?.[id] ? <rect x={x + w - 10} y={y + HEAD_ROOM} width={5} height={h - HEAD_ROOM - 8} rx={2} className="fill-warning/50 stroke-warning" /> : null}
    </g>
  );
}
const HEAD_ROOM = 27;

/** What a harness still lacks besides wires. */
function lacks(h: ViewHarness): string[] {
  const ends = h.ends.filter((e) => (e.kind === "connector" || e.kind === "patch") && !e.part).length;
  const lengths = h.bundles.filter((b) => b.lengthMm === undefined).length;
  return [...(ends ? [`${ends} without a housing`] : []), ...(lengths ? [`${lengths} ${lengths === 1 ? "bundle" : "bundles"} without length`] : [])];
}

/** Every link of the system and the harnesses that carry them. Drag a link onto a harness or patch connector to send it that way: what the drop does is drawn before it is made. */
export function SystemWiring(props: SystemWiringProps) {
  const { document, model, pins, harnesses, selected, lit, missing, patching, canEdit, cancelled } = props;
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
  const g = useMemo(() => systemGeometry(model, shown), [model, shown]);
  const settled = useMemo(() => systemGeometry(model, places).bounds, [model, places]);
  const { host, size, camera, setCamera, world, viewBox } = useSvgViewport(settled, { fitRequest: props.fitRequest, minZoom: 0.08, maxZoom: 5, fitPadding: 0.94, maxFitZoom: 1.25, scrollPans: true });

  const byHarness = useMemo(() => {
    const out = new Map<string, Run[]>();
    for (const r of model.runs) if (r.harness) out.set(r.harness, [...(out.get(r.harness) ?? []), r]);
    return out;
  }, [model]);
  const needs = useMemo(() => new Map(harnesses.map((h) => [h.id, lacks(h)])), [harnesses]);

  const links = live?.kind === "link" ? live : null;
  const rightward = (link: string) => g.lines.get(model.runs.find((r) => r.link === link)!.key)!.d > 0;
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
      if (!event.repeat) setDrag((now) => (now?.value.kind === "link" ? { ...now, value: { ...now.value, turn: now.value.turn + 1 } } : now));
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
  const stateOf = (key: string): "can" | "cannot" | "drop" | null => {
    if (!links) return null;
    if (links.over === key && result && !("error" in result)) return "drop";
    if (ghost && key.startsWith("h:") && ghost.harnesses.has(key.slice(2))) return "drop";
    const known = links.outcomes.get(`${key} ${links.turn}`);
    return known ? ("error" in known ? "cannot" : "can") : null;
  };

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
    if ((event.button !== 0 && event.button !== 1) || (event.target as Element).closest("[data-overlay]")) return;
    const at = world(event);
    if (!at || !camera) return;
    host.current?.setPointerCapture(event.pointerId);
    const first = hitAt(event).slice(0, 1);
    const [card, name, key] = [attr(first, "card"), attr(first, "name"), attr(first, "run")];
    const run = model.runs.find((r) => r.key === key);
    const move = canEdit && event.button === 0 && !patching;
    const start = (): Drag => {
      const keys = !move ? [] : card ? [card] : name ? [...new Set((byHarness.get(name) ?? []).flatMap((r) => [r.a, r.b]).filter((k) => k.startsWith("c:")))] : [];
      if (keys.length) return { kind: "cards", from: new Map(keys.map((k) => [k, places.get(k)!])), dx: 0, dy: 0 };
      if (!move || !run) return { kind: "pan" };
      const many = selected.includes(run.link) ? selected.filter((id) => pins.has(id)) : [];
      const picked = many.length > 1 ? many : [run.link];
      return {
        kind: "link", places, outcomes: new Map(), over: null, turn: 0, known: false,
        links: picked.map((link) => ({ link, index: link === run.link ? run.index : Math.max(0, model.runs.find((r) => r.link === link && r.harness === run.harness)?.index ?? 0) })),
      };
    };
    press.current = { x: event.clientX, y: event.clientY, at, cx: camera.cx, cy: camera.cy, moved: false, start };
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
      setCamera(camera);
    }
    if (!now) return;
    if (now.kind === "pan") {
      setCamera({ ...camera, cx: p.cx - dx / camera.zoom, cy: p.cy - dy / camera.zoom });
      set(now);
    } else if (now.kind === "cards") {
      const to = world(event)!;
      set({ ...now, dx: Math.round((to.x - p.at.x) / 10) * 10, dy: Math.round((to.y - p.at.y) / 10) * 10 });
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
    press.current = null;
    if (!p) return;
    const now = live;
    set(null);
    if (p.moved) {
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
    const many = event.shiftKey || event.metaKey || event.ctrlKey;
    const kept = selected.filter((x) => pins.has(x));
    props.onSelect(!many || !run ? [id] : kept.includes(id) ? kept.filter((x) => x !== id) : [...kept, id]);
  };

  const zoomed = (camera?.zoom ?? 0) >= LABELS_AT;
  const grow = growth(camera?.zoom ?? 1);
  const inView = (line: RunLine) => {
    if (!camera) return false;
    const [w, h] = [size.w / camera.zoom / 2 + 200, size.h / camera.zoom / 2 + 200];
    return Math.max(line.x1, line.x2) > camera.cx - w && Math.min(line.x1, line.x2) < camera.cx + w && Math.max(line.y1, line.y2) > camera.cy - h && Math.min(line.y1, line.y2) < camera.cy + h;
  };
  const zoom = (by: number) => { if (camera) setCamera({ ...camera, zoom: Math.min(5, Math.max(0.08, camera.zoom * by)) }); };
  const picked = new Set(selected);
  const dark = lit !== null;
  const crossed = (r: Run) => !!r.harness && !!lit?.get(r.harness) && r.strands.some((s) => s.wire && lit.get(r.harness!)!.has(s.wire.id));
  const reached = new Set(dark ? model.runs.filter(crossed).flatMap((r) => [r.a, r.b]) : []);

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
      className={cn("relative min-h-0 flex-1 touch-none select-none overflow-hidden bg-background", patching && "cursor-crosshair", live?.kind === "pan" && "cursor-grabbing", links && "cursor-grabbing [&_*]:!cursor-grabbing")}>
      {viewBox ? (
        <svg className="absolute inset-0 size-full" viewBox={viewBox}>
          {(document.harnesses ?? []).map((h) => {
            const runs = byHarness.get(h.id);
            return runs ? <Area key={h.id} id={h.id} runs={runs} g={g} selected={picked.has(h.id)} state={stateOf(`h:${h.id}`)} /> : null;
          })}
          {model.runs.map((run) => {
            const line = g.lines.get(run.key)!;
            return (
              <Ribbon key={run.key} run={run} line={line} selected={picked.has(run.link)} lit={dark ? lit.get(run.harness ?? "") ?? EMPTY : null}
                faded={(missing && run.strands.length > 0 && run.done === run.strands.length) || (links?.links.some((l) => l.link === run.link) ?? false)} labels={zoomed && inView(line)} grow={grow} />
            );
          })}
          {[...g.cards.values()].map((card) => (
            <Card key={card.key} card={card} document={document} selected={picked.has(card.key.slice(2))} faded={dark && !reached.has(card.key)} state={card.key.startsWith("c:") ? null : stateOf(card.key)} grow={grow} />
          ))}
          {(document.harnesses ?? []).map((h) => {
            const runs = byHarness.get(h.id);
            return runs ? <AreaName key={h.id} id={h.id} name={h.name} runs={runs} g={g} selected={picked.has(h.id)} state={stateOf(`h:${h.id}`)} needs={needs.get(h.id) ?? NONE} grow={grow} /> : null;
          })}
          {ghost ? (
            <g pointerEvents="none">
              {ghost.grown.map((c) => <rect key={c.key} x={c.x} y={c.y} width={c.w} height={c.h} rx={5} strokeWidth={2} strokeDasharray="6 4" className="fill-none stroke-primary" />)}
              {ghost.runs.map(({ run, line }) => (
                <g key={run.key}>
                  <path d={runBand(line, run.strands.length, 6)} className="fill-background/80 stroke-primary/60" />
                  <Wires run={run} line={line} fresh />
                  {run.harness && !document.harnesses?.some((h) => h.id === run.harness) ? (
                    <text x={(line.x1 + line.x2) / 2} y={(line.y1 + line.y2) / 2 - sizeOf(run.strands.length) / 2 - 18} fontSize={13} textAnchor="middle" strokeWidth={5} style={{ paintOrder: "stroke" }} className="fill-primary stroke-background font-semibold">
                      {ghost.document.harnesses!.find((h) => h.id === run.harness)!.name}
                    </text>
                  ) : null}
                </g>
              ))}
            </g>
          ) : null}
        </svg>
      ) : null}
      {links?.over && result ? (
        <div ref={tip} data-overlay role="status" className="pointer-events-none absolute z-10 grid gap-0.5 rounded-md border bg-popover px-2.5 py-1.5 text-xs text-popover-foreground shadow-md">
          {said ? <span className="font-semibold">{said.title}</span> : <span className="font-medium text-destructive">{"error" in result ? result.error : ""}</span>}
          {said?.lines.map((text) => <span key={text} className="text-muted-foreground">{text}</span>)}
          {result.ways > 1 ? <span className="flex items-center gap-1.5"><kbd className="rounded border bg-muted px-1 font-mono">F</kbd> Other way</span> : null}
        </div>
      ) : null}
      <div data-overlay className="absolute bottom-2 left-2 flex gap-1 rounded-md border bg-card p-0.5">
        <Button size="icon-xs" variant="ghost" title="Zoom in" aria-label="Zoom in" onClick={() => zoom(1.3)}><Plus /></Button>
        <Button size="icon-xs" variant="ghost" title="Zoom out" aria-label="Zoom out" onClick={() => zoom(1 / 1.3)}><Minus /></Button>
        <Button size="icon-xs" variant="ghost" title="Fit (F)" aria-label="Fit" onClick={props.onFit}><Maximize2 /></Button>
      </div>
    </div>
  );
}

/** How large names are drawn at a zoom: larger from far and smaller from near, in steps so that most frames change nothing. */
const growth = (zoom: number) => 2 ** (Math.round(Math.log2(zoom < 0.9 ? Math.min(3.5, 0.9 / zoom) : zoom > 1.6 ? 1.6 / zoom : 1) * 4) / 4);
const NONE: string[] = [];
const EMPTY: ReadonlySet<string> = new Set();

/** What people call a link: its two connectors. */
export const linkTitle = (document: SystemDocument, link: string): string => {
  const own = document.connections?.find((c) => c.id === link);
  const name = (e: { occ: string; conn: string }) => `${document.occurrences?.find((o) => o.id === e.occ)?.name ?? e.occ} ${e.conn}`;
  return own ? `${name(own.a)} – ${name(own.b)}` : connectionName(link);
};
