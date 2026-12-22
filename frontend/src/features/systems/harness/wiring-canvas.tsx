import { memo, useMemo, useState, type PointerEvent as ReactPointerEvent } from "react";
import { ChevronDown, ChevronRight, Maximize2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

import type { SystemDocument, ViewHarness, ViewWire, WireEnd } from "../api";
import { focusSoon } from "../focus";
import { useSvgViewport } from "../use-svg-viewport";
import { CARD, HEAD, PART, ROW, curve, groupMarks, path, wiringGeometry, type Card, type Part, type Point, type Port, type WiringGeometry } from "./geometry";
import {
  WIRE_COLOURS, designator, endTitle, leaf, netAt, netsDiffer, pinOf, pointKey, pointName, refusal, samePoint, unconnected, wiresAt, type Refusal,
} from "./model";

interface WiringCanvasProps {
  document: SystemDocument;
  harness: ViewHarness;
  selected: string[];
  /** The pin picked, as `c1/12`. */
  pin: string | null;
  /** The wires and parts a followed net crosses; the rest fades. */
  lit: ReadonlySet<string> | null;
  canEdit: boolean;
  fitRequest: number;
  /** Bumped by Escape. */
  cancelled: number;
  onSelect: (ids: string[]) => void;
  onPin: (point: WireEnd) => void;
  onWire: (a: WireEnd, b: WireEnd, extra?: { shared?: true; note?: string }) => void;
  onMoveWires: (from: WireEnd, to: WireEnd, extra?: { shared?: true; note?: string }) => void;
  onPlace: (id: string, at: Point) => void;
  onFit: () => void;
}

type Drag =
  | { kind: "pan"; x: number; y: number; cx: number; cy: number; moved: boolean }
  | { kind: "item"; id: string; from: Point; at: Point; start: Point; moved: boolean }
  | { kind: "wire"; from: WireEnd; moving: string[]; at: Point; over: WireEnd | null; moved: boolean };

const stroke = (name: string | undefined) => (name ? WIRE_COLOURS[name.toLowerCase()] ?? name : undefined);

function WirePath({ wire, a, b, selected, faded }: { wire: ViewWire; a: Port; b: Port; selected: boolean; faded: boolean }) {
  const d = path(curve(a, b));
  const colour = stroke(wire.color);
  const shield = wire.core === "S";
  const label = a.dir ? { x: a.x + a.dir * 10, y: a.y - 4, anchor: a.dir > 0 ? "start" as const : "end" as const } : { x: b.x + b.dir * 10, y: b.y - 4, anchor: b.dir > 0 ? "start" as const : "end" as const };
  return (
    <g data-item={wire.id} opacity={faded ? 0.15 : 1} className="cursor-pointer">
      <path d={d} fill="none" stroke="transparent" strokeWidth={14} />
      {selected ? <path d={d} fill="none" className="stroke-primary/40" strokeWidth={11} strokeLinecap="round" /> : null}
      <path d={d} fill="none" className="stroke-foreground/50" strokeWidth={4.5} strokeDasharray={shield ? "8 4" : undefined} />
      <path d={d} fill="none" stroke={colour} className={colour ? undefined : "stroke-card"} strokeWidth={3} strokeDasharray={shield ? "8 4" : undefined} />
      {wire.stripe ? <path d={d} fill="none" stroke={stroke(wire.stripe)} strokeWidth={1.4} strokeDasharray="7 7" /> : null}
      <text x={label.x} y={label.y} textAnchor={label.anchor} fontSize={10} className="select-none fill-muted-foreground font-mono">{wire.designator}</text>
    </g>
  );
}

const clip = (text: string, room: number) => (text.length > room ? `${text.slice(0, room - 1)}…` : text);

function EndCard({ card, harness, selected, pin, from, moving, faded }: {
  card: Card; harness: ViewHarness; selected: boolean; pin: string | null; from: WireEnd | null; moving: string[]; faded: boolean;
}) {
  const { end, x, y, side } = card;
  const inner = (offset: number) => (side > 0 ? x + CARD - offset : x + offset);
  const anchor = side > 0 ? "end" : "start";
  const housing = end.part ?? (end.kind === "connector" || end.kind === "inline" ? "No housing" : "No part");
  return (
    <g opacity={faded ? 0.3 : 1}>
      <g data-item={end.id} data-handle className="cursor-grab">
        <rect x={x} y={y} width={CARD} height={card.h} rx={6} className={cn("fill-card", selected ? "stroke-primary" : "stroke-border")} strokeWidth={selected ? 2 : 1} />
        <text x={x + 10} y={y + 17} fontSize={12} className="select-none fill-foreground font-semibold">
          {end.designator}<tspan dx={6} className="font-normal">{clip(endTitle(end), 26)}</tspan>
        </text>
        <text x={x + 10} y={y + 32} fontSize={10} className={cn("select-none", end.part ? "fill-muted-foreground" : "fill-warning")}>{clip(housing, 36)}</text>
        <line x1={x} x2={x + CARD} y1={y + HEAD - 3} y2={y + HEAD - 3} className="stroke-border" />
      </g>
      {card.rows.map(({ point, y: at }) => {
        const known = pinOf(harness, point);
        const wires = wiresAt(harness, point);
        const ok = from !== null && !refusal(harness, from, point, moving);
        const net = known && !unconnected(known.net) ? leaf(known.net) : known?.name ?? point.land ?? "";
        const picked = pin === pointKey(point);
        return (
          <g key={pointKey(point)} data-point={pointKey(point)} className="cursor-crosshair" opacity={from && !ok && !samePoint(from, point) ? 0.35 : 1}>
            <title>{[pointName(point), known?.net, known?.reserved ? "Reserved" : null].filter(Boolean).join("  ")}</title>
            <rect x={x - (side < 0 ? 12 : 0)} y={at - ROW / 2} width={CARD + 12} height={ROW} className={picked ? "fill-primary/15" : "fill-transparent hover:fill-accent"} />
            <text x={inner(12)} y={at + 4} fontSize={11} textAnchor={anchor} className="select-none fill-foreground font-mono">{point.cavity ?? ""}</text>
            <text x={inner(46)} y={at + 4} fontSize={11} textAnchor={anchor}
              className={cn("select-none", known?.reserved ? "fill-muted-foreground line-through" : unconnected(known?.net) ? "fill-muted-foreground" : "fill-foreground")}>
              {clip(net, 27)}
            </text>
            <circle cx={side > 0 ? x + CARD : x} cy={at} r={ok ? 6 : 4} strokeWidth={1.5}
              className={cn(ok ? "fill-success stroke-background" : wires.length ? "fill-foreground stroke-background" : "fill-background stroke-muted-foreground")} />
          </g>
        );
      })}
      {card.hidden ? (
        <g data-more={end.id} className="cursor-pointer">
          <rect x={x + 1} y={y + card.h - ROW - 4} width={CARD - 2} height={ROW} className="fill-transparent hover:fill-accent" />
          <text x={x + CARD / 2} y={y + card.h - ROW / 2} fontSize={11} textAnchor="middle" className="select-none fill-muted-foreground">
            {card.open ? "Hide unused" : `${card.hidden} unused`}
          </text>
        </g>
      ) : null}
    </g>
  );
}

function PartMark({ part: { node, x, y }, harness, selected, from, faded }: { part: Part; harness: ViewHarness; selected: boolean; from: WireEnd | null; faded: boolean }) {
  const target = (point: WireEnd) => from !== null && !refusal(harness, from, point);
  const port = (cavity: string, cx: number) => (
    <circle data-point={`${node.id}/${cavity}`} cx={cx} cy={y} r={target({ at: node.id, cavity }) ? 6 : 4} strokeWidth={1.5}
      className={cn("cursor-crosshair", target({ at: node.id, cavity }) ? "fill-success stroke-background" : "fill-background stroke-foreground")} />
  );
  if (node.kind === "splice") {
    return (
      <g data-item={node.id} data-handle opacity={faded ? 0.15 : 1} className="cursor-grab">
        <text x={x} y={y - 13} fontSize={10} textAnchor="middle" className="select-none fill-foreground font-mono">{node.designator}</text>
        <circle cx={x} cy={y} r={10} className={cn(selected ? "fill-primary/30" : "fill-transparent")} />
        <circle data-point={`${node.id}/`} cx={x} cy={y} r={target({ at: node.id }) ? 8 : 6} strokeWidth={1.5}
          className={cn("cursor-crosshair", target({ at: node.id }) ? "fill-success stroke-background" : "fill-foreground stroke-background")} />
      </g>
    );
  }
  const [l, t] = [x - PART.w / 2, y - PART.h / 2];
  return (
    <g opacity={faded ? 0.15 : 1}>
      <g data-item={node.id} data-handle className="cursor-grab">
        <rect x={l} y={t} width={PART.w} height={PART.h} rx={3} className={cn("fill-card", selected ? "stroke-primary" : "stroke-foreground/60")} strokeWidth={selected ? 2 : 1} />
        {node.kind === "diode" ? <path d={`M${l + 10} ${y - 6}v12l10 -6zM${l + 20} ${y - 6}v12`} className="fill-foreground stroke-foreground" /> : null}
        <text x={node.kind === "diode" ? x + 12 : x} y={y + 4} fontSize={11} textAnchor="middle" className="select-none fill-foreground font-mono">
          {clip([node.designator, node.value].filter(Boolean).join(" "), node.kind === "diode" ? 6 : 10)}
        </text>
      </g>
      {port(node.kind === "diode" ? "a" : "1", l)}
      {port(node.kind === "diode" ? "k" : "2", l + PART.w)}
    </g>
  );
}

/** Everything but the wire being drawn, so a drag does not draw it all again. */
const Drawing = memo(function Drawing({ harness, g, selected, pin, lit, from, moving }: {
  harness: ViewHarness; g: WiringGeometry; selected: string[]; pin: string | null; lit: ReadonlySet<string> | null; from: WireEnd | null; moving: string[];
}) {
  const picked = new Set(selected);
  const off = (id: string) => lit !== null && !lit.has(id);
  const touched = new Set(lit ? harness.wires.filter((w) => lit.has(w.id)).flatMap((w) => [w.a.at, w.b.at]) : []);
  return (
    <>
      {harness.wires.map((w) => {
        const [a, b] = [g.ports.get(pointKey(w.a)), g.ports.get(pointKey(w.b))];
        return a && b ? <WirePath key={w.id} wire={w} a={a} b={b} selected={picked.has(w.id)} faded={off(w.id) || moving.includes(w.id)} /> : null;
      })}
      {groupMarks(harness, g).map((m) => {
        const cable = harness.cables.find((c) => c.id === m.id)!;
        return (
          <g key={m.id} data-item={m.id} className="cursor-pointer" opacity={lit && !cable.wires.some((w) => lit.has(w)) ? 0.15 : 1}>
            <rect x={m.x - 7} y={m.top} width={14} height={m.bottom - m.top} rx={7} strokeWidth={picked.has(m.id) ? 2.5 : 1.5}
              strokeDasharray={cable.shielded ? "4 2" : undefined}
              className={cn(cable.kind === "cable" ? "fill-foreground/10" : "fill-transparent", picked.has(m.id) ? "stroke-primary" : "stroke-foreground/70")} />
            <text x={m.x} y={m.top - 4} fontSize={10} textAnchor="middle" className="select-none fill-foreground font-mono">{cable.designator}</text>
          </g>
        );
      })}
      {g.cards.map((c) => (
        <EndCard key={c.end.id} card={c} harness={harness} selected={picked.has(c.end.id)} pin={pin} from={from} moving={moving} faded={lit !== null && !touched.has(c.end.id)} />
      ))}
      {g.parts.map((p) => <PartMark key={p.node.id} part={p} harness={harness} selected={picked.has(p.node.id)} from={from} faded={lit !== null && !touched.has(p.node.id)} />)}
    </>
  );
});

function pointOf(key: string): WireEnd {
  const [at, cavity] = key.split("/");
  if (cavity === "backshell" || cavity === "open") return { at, land: cavity };
  return cavity ? { at, cavity } : { at };
}

/** The harness pin by pin: drag from a free pin to draw a wire, from a wired one to move its wires. */
export function WiringCanvas(props: WiringCanvasProps) {
  const { document, harness, selected, pin, lit, canEdit, cancelled } = props;
  const [open, setOpen] = useState<ReadonlySet<string>>(new Set());
  const [drag, setDrag] = useState<{ value: Drag; epoch: number } | null>(null);
  const [refused, setRefused] = useState<{ from: WireEnd; to: WireEnd; moving: string[]; why: Refusal; left: number; top: number; epoch: number } | null>(null);
  const [note, setNote] = useState("");
  const live = drag?.epoch === cancelled ? drag.value : null;
  const blocked = refused?.epoch === cancelled ? refused : null;

  const placed = useMemo(() => {
    if (live?.kind !== "item" || !live.moved) return document;
    return { ...document, layout: { ...document.layout, [`${harness.id}/${live.id}`]: { ...document.layout?.[`${harness.id}/${live.id}`], ...live.at } } };
  }, [document, harness.id, live]);
  const g = useMemo(() => wiringGeometry(placed, harness, open), [placed, harness, open]);
  const settled = useMemo(() => wiringGeometry(document, harness, open).bounds, [document, harness, open]);
  const { host, camera, setCamera, world, viewBox } = useSvgViewport(settled, {
    fitRequest: props.fitRequest, minZoom: 0.1, maxZoom: 4, fitPadding: 0.95, maxFitZoom: 1.2, ignoreWheelSelector: "[data-overlay]",
  });
  const from = live?.kind === "wire" ? live.from : null;
  const moving = useMemo(() => (live?.kind === "wire" ? live.moving : []), [live]);
  const still = useMemo(() => ({ from, moving }), [from && pointKey(from), moving.join()]); // eslint-disable-line react-hooks/exhaustive-deps

  const set = (value: Drag | null) => setDrag(value && { value, epoch: cancelled });
  const target = (event: ReactPointerEvent) => {
    const hit = window.document.elementFromPoint(event.clientX, event.clientY);
    const key = hit?.closest("[data-point]")?.getAttribute("data-point");
    return { hit, point: key ? pointOf(key) : null };
  };

  const down = (event: ReactPointerEvent) => {
    if (event.button !== 0 && event.button !== 1) return;
    if (!event.currentTarget.contains(event.target as Node) || (event.target as Element).closest("[data-overlay]")) return;
    const at = world(event);
    if (!at || !camera) return;
    setRefused(null);
    host.current?.setPointerCapture(event.pointerId);
    const { hit, point } = target(event);
    const item = hit?.closest("[data-item]")?.getAttribute("data-item");
    if (event.button === 0 && point && canEdit) {
      const wires = pinOf(harness, point) ? wiresAt(harness, point).map((w) => w.id) : [];
      set({ kind: "wire", from: point, moving: wires, at, over: null, moved: false });
    } else if (event.button === 0 && item && hit?.closest("[data-handle]") && canEdit) {
      const card = g.cards.find((c) => c.end.id === item) ?? g.parts.find((p) => p.node.id === item);
      if (card) set({ kind: "item", id: item, from: { x: card.x, y: card.y }, at: { x: card.x, y: card.y }, start: at, moved: false });
    } else set({ kind: "pan", x: event.clientX, y: event.clientY, cx: camera.cx, cy: camera.cy, moved: false });
  };

  const move = (event: ReactPointerEvent) => {
    if (!live) return;
    const at = world(event);
    if (!at || !camera) return;
    if (live.kind === "pan") {
      const [dx, dy] = [event.clientX - live.x, event.clientY - live.y];
      if (!live.moved && Math.hypot(dx, dy) < 4) return;
      setCamera({ ...camera, cx: live.cx - dx / camera.zoom, cy: live.cy - dy / camera.zoom });
      if (!live.moved) set({ ...live, moved: true });
    } else if (live.kind === "item") {
      const [dx, dy] = [at.x - live.start.x, at.y - live.start.y];
      if (!live.moved && Math.hypot(dx, dy) * camera.zoom < 4) return;
      // A view that still fits itself would jump when the card lands.
      if (!live.moved) setCamera(camera);
      set({ ...live, moved: true, at: { x: Math.round((live.from.x + dx) / 10) * 10, y: Math.round((live.from.y + dy) / 10) * 10 } });
    } else {
      const { hit, point } = target(event);
      const more = hit?.closest("[data-more]")?.getAttribute("data-more");
      if (more && !open.has(more)) setOpen(new Set([...open, more]));
      const over = point && !samePoint(point, live.from) ? point : null;
      set({ ...live, at, over, moved: live.moved || !point || over !== null });
    }
  };

  const up = (event: ReactPointerEvent) => {
    if (!live) return;
    const { hit, point } = target(event);
    set(null);
    if (live.kind === "item" && live.moved) return props.onPlace(live.id, live.at);
    if (live.kind === "wire" && live.moved) {
      if (!live.over) return;
      const why = refusal(harness, live.from, live.over, live.moving);
      const box = host.current!.getBoundingClientRect();
      if (why) {
        setNote("");
        setRefused({ from: live.from, to: live.over, moving: live.moving, why, left: event.clientX - box.left, top: event.clientY - box.top, epoch: cancelled });
      } else if (live.moving.length) props.onMoveWires(live.from, live.over);
      else props.onWire(live.from, live.over);
      return;
    }
    if (live.kind === "pan" && live.moved) return;
    const more = hit?.closest("[data-more]")?.getAttribute("data-more");
    if (more) return setOpen(new Set(open.has(more) ? [...open].filter((x) => x !== more) : [...open, more]));
    const item = hit?.closest("[data-item]")?.getAttribute("data-item");
    if (point && !(item && harness.nodes.some((n) => n.id === item))) return props.onPin(point);
    const id = item ?? point?.at;
    if (!id) return props.onSelect([]);
    const many = event.shiftKey || event.metaKey || event.ctrlKey;
    props.onSelect(!many ? [id] : selected.includes(id) ? selected.filter((x) => x !== id) : [...selected, id]);
  };

  const override = (extra: { shared?: true; note?: string }) => {
    if (!blocked) return;
    if (blocked.moving.length) props.onMoveWires(blocked.from, blocked.to, extra); else props.onWire(blocked.from, blocked.to, extra);
    setRefused(null);
  };

  const ghost = live?.kind === "wire" && live.moved ? live : null;
  const start = ghost && (g.ports.get(pointKey(ghost.from)) ?? null);
  const ends = ghost?.over && g.ports.get(pointKey(ghost.over));
  const why = ghost?.over ? refusal(harness, ghost.from, ghost.over, ghost.moving) : null;
  const differs = ghost?.over && !why && netsDiffer(harness, ghost.from, ghost.over);
  // Moving wires keep their far ends, so the curve runs from there.
  const anchors = ghost?.moving.length
    ? harness.wires.filter((w) => ghost.moving.includes(w.id)).flatMap((w) => g.ports.get(pointKey(samePoint(w.a, ghost.from) ? w.b : w.a)) ?? []) : start ? [start] : [];
  const label = ghost ? [
    ghost.moving.length ? ghost.moving.map(designator).join(", ") : netAt(harness, ghost.from) ?? pointName(ghost.from),
    ghost.over ? why?.message ?? `${pointName(ghost.over)} ${netAt(harness, ghost.over) ?? ""}` : null,
  ].filter(Boolean).join(" → ") : "";

  return (
    <div ref={host} role="application" aria-label="Wiring" className={cn("relative min-h-0 flex-1 touch-none overflow-hidden bg-background", live?.kind === "pan" && live.moved && "cursor-grabbing")}
      onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={() => set(null)}>
      {viewBox ? (
        <svg className="absolute inset-0 size-full" viewBox={viewBox}>
          <Drawing harness={harness} g={g} selected={selected} pin={pin} lit={lit} from={still.from} moving={still.moving} />
          {ghost ? anchors.map((a, i) => (
            <path key={i} d={path(curve(a, ends || { ...ghost.at, dir: 0 }))} fill="none" pointerEvents="none" strokeWidth={3} strokeDasharray="8 5"
              className={why ? "stroke-destructive" : differs ? "stroke-warning" : "stroke-primary"} />
          )) : null}
          {ghost && camera ? (
            <text x={ghost.at.x + 14 / camera.zoom} y={ghost.at.y - 12 / camera.zoom} fontSize={12 / camera.zoom} pointerEvents="none"
              className={cn("font-medium", why ? "fill-destructive" : differs ? "fill-warning" : "fill-foreground")}>{label}</text>
          ) : null}
        </svg>
      ) : null}
      {blocked ? (
        <div data-overlay role="alert" className="absolute z-10 flex items-center gap-2 rounded-md border bg-popover px-2.5 py-1.5 text-xs shadow-md"
          style={{ left: Math.max(8, Math.min(blocked.left + 10, (host.current?.clientWidth ?? 600) - 360)), top: blocked.top + 10 }}>
          <span className="text-destructive">{blocked.why.message}</span>
          {blocked.why.fix === "share" ? <Button size="xs" variant="outline" onClick={() => override({ shared: true })}>Share pin</Button> : null}
          {blocked.why.fix === "note" ? (
            <Input ref={focusSoon} className="h-6 w-44" aria-label="Reason" placeholder="Reason" value={note} maxLength={500} onChange={(event) => setNote(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Escape") setRefused(null);
                if (event.key === "Enter" && note.trim()) override({ note: note.trim() });
              }} />
          ) : null}
        </div>
      ) : null}
      <div data-overlay className="absolute bottom-2 left-2 flex gap-1 rounded-md border bg-card p-0.5">
        <Button size="icon-xs" variant="ghost" title="Fit (F)" aria-label="Fit" onClick={props.onFit}><Maximize2 /></Button>
        {g.cards.some((c) => c.hidden) ? (
          <Button size="xs" variant="ghost" onClick={() => setOpen(open.size ? new Set() : new Set(harness.ends.map((e) => e.id)))}>
            {open.size ? <ChevronDown /> : <ChevronRight />} Unused pins
          </Button>
        ) : null}
      </div>
    </div>
  );
}

