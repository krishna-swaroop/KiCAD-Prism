import { useEffect, memo, useMemo, useState, type PointerEvent as ReactPointerEvent } from "react";
import { ChevronDown, ChevronRight } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

import { spelt, type SystemDocument, type ViewHarness, type ViewWire, type WireEnd } from "../api";
import { focusSoon } from "../focus";
import { BoxMark } from "../box-mark";
import { adds, boxOf } from "../select-box";
import { useSvgViewport } from "../use-svg-viewport";
import { ZoomButtons } from "../zoom-buttons";
import { wiresIn } from "./box-select";
import { destinations, hasPins, pinOptions, placeCode, placeName, placeOptions } from "./destinations";
import { CARD, HEAD, PART, ROW, TABLE, curve, path, wiringGeometry, type Card, type Part, type Point, type Port, type WiringGeometry } from "./geometry";
import { designator, endTitle, holds, leaf, netAt, netsDiffer, pinOf, pinText, pointKey, pointName, refusal, type Refusal, refusalBetween, samePoint, unconnected, WIRE_COLOURS, wiresAt } from "./model";
import type { Missing } from "./missing";
import { PickList } from "./pick-list";
import { shortened, shortenedApart } from "./system-wiring-geometry";
import { trunksOf, type Kept, type Strand, type Trunk, type Trunks } from "./trunks";

interface WiringCanvasProps {
  document: SystemDocument;
  harness: ViewHarness;
  /** The wires its links still ask for. */
  missing: readonly Missing[];
  selected: string[];
  /** The pin picked, as `c1/12`. */
  pin: string | null;
  /** The wires and parts a followed net crosses; the rest fades. */
  lit: ReadonlySet<string> | null;
  canEdit: boolean;
  fitRequest: number;
  /** Bumped to bring what is selected into view. */
  reveal: number;
  /** Whose drawing it is, to find it where it was left. */
  place: string;
  /** Bumped by Escape. */
  cancelled: number;
  /** Whether Escape has something here to put away first. */
  onHold: (held: boolean) => void;
  onSelect: (ids: string[]) => void;
  onPin: (point: WireEnd) => void;
  onWire: (a: WireEnd, b: WireEnd, extra?: { shared?: true; note?: string }) => void;
  /** Takes one end of a wire elsewhere. */
  onRetarget: (wire: string, side: "a" | "b", to: WireEnd, extra?: { shared?: true; note?: string }) => void;
  onRemove: (wires: string[]) => void;
  onMoveWires: (from: WireEnd, to: WireEnd, extra?: { shared?: true; note?: string }) => void;
  onPlace: (id: string, at: Point) => void;
  onFit: () => void;
}

type Drag =
  /** `x` and `y` are where the pointer is in the canvas, so the box follows a view that scrolls under it. */
  | { kind: "box"; from: Point; x: number; y: number; px: number; py: number; add: boolean; moved: boolean }
  | { kind: "item"; id: string; from: Point; at: Point; start: Point; moved: boolean }
  | { kind: "wire"; from: WireEnd; moving: string[]; at: Point; over: WireEnd | null; moved: boolean };

const NONE: string[] = [];
const stroke = (name: string | undefined) => (name ? WIRE_COLOURS[name.toLowerCase()] ?? name : undefined);

const samePort = (a: Port, b: Port) => a.x === b.x && a.y === b.y && a.dir === b.dir;

const WirePath = memo(function WirePath({ wire, a, b, strand, selected, faded }: { wire: ViewWire; a: Port; b: Port; /** Set when it runs with others: only its ends are drawn here. */ strand?: Strand; selected: boolean; faded: boolean }) {
  const d = strand?.fans ?? path(curve(a, b));
  const colour = stroke(wire.color);
  const shield = wire.core === "S";
  return (
    <g data-item={wire.id} opacity={faded ? 0.15 : 1} className="cursor-pointer">
      <path d={d} fill="none" stroke="transparent" strokeWidth={14} />
      {selected ? <path d={d} fill="none" className="stroke-primary/40" strokeWidth={11} strokeLinecap="round" /> : null}
      <path d={d} fill="none" className="stroke-foreground/50" strokeWidth={4.5} strokeDasharray={shield ? "8 4" : undefined} />
      <path d={d} fill="none" stroke={colour} className={colour ? undefined : "stroke-card"} strokeWidth={3} strokeDasharray={shield ? "8 4" : undefined} />
      {wire.stripe ? <path d={d} fill="none" stroke={stroke(wire.stripe)} strokeWidth={1.4} strokeDasharray="7 7" /> : null}
    </g>
  );
}, (p, q) => p.wire === q.wire && samePort(p.a, q.a) && samePort(p.b, q.b) && p.strand === q.strand && p.selected === q.selected && p.faded === q.faded);

/** A wire's number, by its pin and over what passes there. */
const WireName = memo(function WireName({ wire, at, faded }: { wire: ViewWire; at: Port; faded: boolean }) {
  return (
    <text data-item={wire.id} x={at.x + at.dir * 10} y={at.y - 4} textAnchor={at.dir < 0 ? "end" : "start"} fontSize={10} opacity={faded ? 0.15 : 1} paintOrder="stroke" strokeWidth={3} strokeLinejoin="round"
      className="cursor-pointer select-none fill-muted-foreground stroke-background font-mono">{wire.label ? `${wire.designator} ${clip(wire.label, 18)}` : wire.designator}</text>
  );
}, (p, q) => p.wire === q.wire && samePort(p.at, q.at) && p.faded === q.faded);

/** A group's name on its trunk, which it keeps legible over the wires. */
const Tag = memo(function Tag({ id, at, text, selected, faded }: { id: string; at: Point; text: string; selected: boolean; faded: boolean }) {
  const w = text.length * 6.2 + 10;
  return (
    <g data-item={id} className="cursor-pointer" opacity={faded ? 0.15 : 1}>
      <rect x={at.x - w / 2} y={at.y - 8} width={w} height={16} rx={4} strokeWidth={selected ? 1.5 : 1} className={cn("fill-card", selected ? "stroke-primary" : "stroke-border")} />
      <text x={at.x} y={at.y + 3.5} fontSize={10} textAnchor="middle" className="select-none fill-foreground font-mono">{text}</text>
    </g>
  );
}, (p, q) => p.id === q.id && p.at.x === q.at.x && p.at.y === q.at.y && p.text === q.text && p.selected === q.selected && p.faded === q.faded);

/** The stretch wires run together: a twist, or a cable in its jacket. */
const TrunkMark = memo(function TrunkMark({ trunk, cable, wiresById, strands, picked, lit, moving }: {
  trunk: Trunk; cable: ViewHarness["cables"][number]; wiresById: ReadonlyMap<string, ViewWire>; strands: ReadonlyMap<string, Strand>; picked: ReadonlySet<string>; lit: ReadonlySet<string> | null; moving: ReadonlySet<string>;
}) {
  const jacket = cable.kind === "cable" || !!cable.shielded;
  const chosen = picked.has(trunk.id);
  const own: { w: ViewWire; strand: Strand }[] = [];
  for (const id of cable.wires) {
    const w = wiresById.get(id);
    const strand = strands.get(id);
    if (w && strand?.front) own.push({ w, strand });
  }
  const layer = (side: "back" | "front") => own.map(({ w, strand }) => {
    const colour = stroke(w.color);
    return (
      <g key={w.id} opacity={(lit && !lit.has(w.id)) || moving.has(w.id) ? 0.2 : 1}>
        <path d={strand[side]} className={jacket ? "stroke-jacket" : "stroke-background"} strokeWidth={6} />
        <path d={strand[side]} className="stroke-foreground/50" strokeWidth={4.5} />
        <path d={strand[side]} stroke={colour} className={colour ? undefined : "stroke-card"} strokeWidth={3} strokeLinecap="round" />
        {w.stripe ? <path d={strand[side]} stroke={stroke(w.stripe)} strokeWidth={1.4} strokeDasharray="7 7" /> : null}
      </g>
    );
  });
  return (
    <g opacity={lit && !cable.wires.some((w) => lit.has(w)) ? 0.15 : 1}>
      <g data-item={trunk.id} fill="none" className="group/trunk cursor-pointer">
        <path d={trunk.d} stroke="transparent" strokeWidth={trunk.width + 8} />
        <path d={trunk.d} strokeWidth={trunk.width + 8} strokeLinecap="round" className={chosen ? "stroke-primary/40" : "stroke-transparent group-hover/trunk:stroke-foreground/10"} />
        {jacket ? (
          <>
            <path d={trunk.d} strokeWidth={trunk.width + 2} className="stroke-jacket-edge" />
            <path d={trunk.d} strokeWidth={trunk.width} className="stroke-jacket" />
          </>
        ) : null}
        {own.filter(({ w }) => picked.has(w.id)).map(({ w, strand }) => <path key={w.id} d={strand.back + strand.front} strokeWidth={10} className="stroke-primary/40" />)}
        {layer("back")}
        {layer("front")}
        {cable.shielded ? <path d={trunk.d} strokeWidth={trunk.width} strokeDasharray="1.5 4.5" className="stroke-jacket-edge/70" /> : null}
      </g>
    </g>
  );
}, (p, q) => {
  if (p.cable !== q.cable || p.wiresById !== q.wiresById || p.lit !== q.lit) return false;
  if (p.trunk.d !== q.trunk.d || p.trunk.width !== q.trunk.width) return false;
  if (p.picked.has(p.trunk.id) !== q.picked.has(q.trunk.id)) return false;
  for (const id of p.cable.wires) {
    if (p.strands.get(id) !== q.strands.get(id)) return false;
    if (p.picked.has(id) !== q.picked.has(id)) return false;
    if (p.moving.has(id) !== q.moving.has(id)) return false;
  }
  return true;
});

const clip = (text: string, room: number) => (text.length > room ? `${text.slice(0, room - 1)}…` : text);

/** One cell of a card's connection table. */
function Cell({ name, x, y, w, text, more, open, editable }: { name: "to" | "cavity"; x: number; y: number; w: number; text: string; more?: boolean; /** Something should be here. */ open?: boolean; editable: boolean }) {
  return (
    <g data-cell={editable ? name : undefined} className={cn("group/cell", editable && "cursor-pointer")}>
      <rect x={x} y={y - 9} width={w} height={18} rx={3} className={cn("fill-background/60", editable ? "stroke-border group-hover/cell:stroke-foreground/50" : "stroke-transparent")} />
      <text x={x + 6} y={y + 4} fontSize={11} className={cn("select-none", open ? "fill-warning-text" : "font-mono", more ? "fill-muted-foreground" : !open && "fill-foreground")}>{shortened(text, Math.floor((w - 18) / 6.6))}</text>
      {editable ? <path d={`M${x + w - 12} ${y - 1.5}l3 3l3 -3`} fill="none" strokeWidth={1.2} className="stroke-muted-foreground" /> : null}
    </g>
  );
}

const sameCard = (p: Card, q: Card) => p === q || (
  p.end === q.end && p.x === q.x && p.y === q.y && p.h === q.h && p.side === q.side && p.hidden === q.hidden && p.open === q.open
  && p.rows.length === q.rows.length && p.rows.every((r, i) => r.y === q.rows[i].y && samePoint(r.point, q.rows[i].point))
);

const EndCard = memo(function EndCard({ card, harness, selected, pin, from, moving, faded, canEdit, pending, asked }: {
  asked: ReadonlySet<string>; card: Card; harness: ViewHarness; selected: boolean; pin: string | null; from: WireEnd | null; moving: string[]; faded: boolean; canEdit: boolean; pending: Pending | null;
}) {
  const { end, x, y, side } = card;
  const netOf = (point: WireEnd) => {
    const known = pinOf(harness, point);
    return known && !unconnected(known.net) ? leaf(known.net) : (end.kind === "patch" ? netAt(harness, point) : null) ?? (known?.name === point.cavity ? undefined : known?.name) ?? point.land ?? "";
  };
  const short = shortenedApart(card.rows.map((r) => netOf(r.point)), 24);
  const held = holds(end);
  return (
    <g opacity={faded ? 0.3 : 1}>
      <g data-item={end.id} data-handle className="cursor-grab">
        <rect x={x} y={y} width={CARD} height={card.h} rx={6} className={cn("fill-card", selected ? "stroke-primary" : "stroke-border")} strokeWidth={selected ? 2 : 1} />
        <text x={x + 10} y={y + 17} fontSize={12} className="select-none fill-foreground font-semibold">
          {end.designator}<tspan dx={6} className="font-normal">{shortened(endTitle(end), 46)}</tspan>
        </text>
        <text x={x + 10} y={y + 32} fontSize={10} className={cn("select-none", held.open ? "fill-warning-text" : "fill-muted-foreground")}>{clip(held.text, 48)}</text>
        <line x1={x} x2={x + CARD} y1={y + HEAD - 20} y2={y + HEAD - 20} className="stroke-border" />
        {([["Pin", TABLE.pin], ["Net", TABLE.net], ["To", TABLE.to.x + 6], ["Pin", TABLE.cavity.x + 6]] as const).map(([title, at]) => (
          <text key={at} x={x + at} y={y + HEAD - 7} fontSize={10} className="select-none fill-muted-foreground">{title}</text>
        ))}
      </g>
      {card.rows.map(({ point, y: at }) => {
        const pk = pointKey(point);
        const known = pinOf(harness, point);
        const wires = wiresAt(harness, point);
        const ok = from !== null && !refusal(harness, from, point, moving);
        const picked = pin === pk;
        const [to, ...others] = destinations(harness, point);
        const place = pending && samePoint(pending.from, point) ? pending.at : to?.to.at;
        const cavity = place === to?.to.at ? to?.to.cavity ?? to?.to.land : undefined;
        const open = !wires.length && !place && asked.has(pk);
        const [first, second] = others.length ? [`${others.length + 1} wires`, ""] : [place ? placeCode(harness, place) : open ? "Not wired" : "", pinText(cavity ?? "")];
        return (
          <g key={`${point.at}\0${point.cavity ?? ""}\0${point.land ?? ""}`} data-point={pk} data-at={point.at} data-cavity={point.cavity} data-land={point.land} className="cursor-crosshair" opacity={from && !ok && !samePoint(from, point) ? 0.35 : 1}>
            <title>{[pointName(point), known?.net && spelt(known.net), known?.reserved ? "Reserved" : null].filter(Boolean).join("  ")}</title>
            <rect x={x - (side < 0 ? 12 : 0)} y={at - ROW / 2} width={CARD + 12} height={ROW} className={picked ? "fill-primary/15" : "fill-transparent hover:fill-accent"} />
            <text x={x + TABLE.pin} y={at + 4} fontSize={11} className="select-none fill-foreground font-mono">{pinText(point.cavity ?? "")}</text>
            <text x={x + TABLE.net} y={at + 4} fontSize={11}
              className={cn("select-none", known?.reserved ? "fill-muted-foreground line-through" : unconnected(known?.net) && end.kind !== "patch" ? "fill-muted-foreground" : "fill-foreground")}>
              {short.get(netOf(point))}
            </text>
            {/* A shield's landing and a pin with several wires are changed on the wire. */}
            <Cell name="to" x={x + TABLE.to.x} y={at} w={TABLE.to.w} text={first} open={open} more={others.length > 0} editable={canEdit && !others.length && !point.land} />
            <Cell name="cavity" x={x + TABLE.cavity.x} y={at} w={TABLE.cavity.w} text={second}
              editable={canEdit && !others.length && !point.land && !!place && hasPins(harness, place)} />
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
}, (p, q) => sameCard(p.card, q.card) && p.harness === q.harness && p.selected === q.selected && p.pin === q.pin
  && p.from === q.from && p.moving === q.moving && p.faded === q.faded && p.canEdit === q.canEdit && p.pending === q.pending && p.asked === q.asked);

const PartMark = memo(function PartMark({ part: { node, x, y }, harness, selected, from, faded }: { part: Part; harness: ViewHarness; selected: boolean; from: WireEnd | null; faded: boolean }) {
  const target = (point: WireEnd) => from !== null && !refusal(harness, from, point);
  const port = (cavity: string, cx: number) => (
    <circle data-point={`${node.id}/${cavity}`} data-at={node.id} data-cavity={cavity} cx={cx} cy={y} r={target({ at: node.id, cavity }) ? 6 : 4} strokeWidth={1.5}
      className={cn("cursor-crosshair", target({ at: node.id, cavity }) ? "fill-success stroke-background" : "fill-background stroke-foreground")} />
  );
  if (node.kind === "splice") {
    return (
      <g data-item={node.id} data-handle opacity={faded ? 0.15 : 1} className="cursor-grab">
        <text x={x} y={y - 13} fontSize={10} textAnchor="middle" className="select-none fill-foreground font-mono">{node.designator}</text>
        <circle cx={x} cy={y} r={10} className={cn(selected ? "fill-primary/30" : "fill-transparent")} />
        <circle data-point={`${node.id}/`} data-at={node.id} cx={x} cy={y} r={target({ at: node.id }) ? 8 : 6} strokeWidth={1.5}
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
}, (p, q) => p.part.node === q.part.node && p.part.x === q.part.x && p.part.y === q.part.y && p.harness === q.harness && p.selected === q.selected && p.from === q.from && p.faded === q.faded);

/** Everything but the wire being drawn, so a drag does not draw it all again. */
const Drawing = memo(function Drawing({ missing, harness, g, trunks, selected, pin, lit, from, moving, canEdit, pending }: {
  missing: readonly Missing[]; harness: ViewHarness; g: WiringGeometry; trunks: Trunks; selected: string[]; pin: string | null; lit: ReadonlySet<string> | null; from: WireEnd | null; moving: string[];
  canEdit: boolean; pending: Pending | null;
}) {
  const picked = useMemo(() => new Set(selected), [selected]);
  const movingSet = useMemo(() => new Set(moving), [moving]);
  const wiresById = useMemo(() => new Map(harness.wires.map((w) => [w.id, w])), [harness.wires]);
  const cablesById = useMemo(() => new Map(harness.cables.map((c) => [c.id, c])), [harness.cables]);
  const off = (id: string) => lit !== null && !lit.has(id);
  const touched = useMemo(() => new Set(lit ? harness.wires.filter((w) => lit.has(w.id)).flatMap((w) => [w.a.at, w.b.at]) : []), [lit, harness.wires]);
  const asked = useMemo(() => new Set(missing.flatMap((m) => [pointKey(m.a), pointKey(m.b)])), [missing]);
  return (
    <>
      {missing.map((m) => {
        const [a, b] = [g.ports.get(pointKey(m.a)), g.ports.get(pointKey(m.b))];
        return a && b ? <path key={m.id} d={path(curve(a, b))} fill="none" pointerEvents="none" opacity={lit ? 0.15 : 1} strokeWidth={1.25} strokeDasharray="3 5" className="stroke-muted-foreground" /> : null;
      })}
      {harness.wires.map((w) => {
        const [a, b] = [g.ports.get(pointKey(w.a)), g.ports.get(pointKey(w.b))];
        return a && b ? <WirePath key={w.id} wire={w} a={a} b={b} strand={trunks.strands.get(w.id)} selected={picked.has(w.id)} faded={off(w.id) || movingSet.has(w.id)} /> : null;
      })}
      {trunks.trunks.map((t) => {
        const cable = cablesById.get(t.id)!;
        return <TrunkMark key={t.id} trunk={t} cable={cable} wiresById={wiresById} strands={trunks.strands} picked={picked} lit={lit} moving={movingSet} />;
      })}
      {harness.wires.map((w) => {
        const [a, b] = [g.ports.get(pointKey(w.a)), g.ports.get(pointKey(w.b))];
        return a && b ? <WireName key={w.id} wire={w} at={a.dir ? a : b} faded={off(w.id) || movingSet.has(w.id)} /> : null;
      })}
      {trunks.trunks.flatMap((t) => [...t.inner, t]).map(({ id, label }) => {
        const group = cablesById.get(id)!;
        return <Tag key={id} id={id} at={label} text={group.designator} selected={picked.has(id)} faded={lit !== null && !group.wires.some((w) => lit.has(w))} />;
      })}
      {g.cards.map((c) => (
        <EndCard key={c.end.id} asked={asked} card={c} harness={harness} selected={picked.has(c.end.id)} pin={pin?.startsWith(`${c.end.id}/`) ? pin : null} from={from} moving={moving} faded={lit !== null && !touched.has(c.end.id)}
          canEdit={canEdit} pending={pending?.from.at === c.end.id ? pending : null} />
      ))}
      {g.parts.map((p) => <PartMark key={p.node.id} part={p} harness={harness} selected={picked.has(p.node.id)} from={from} faded={lit !== null && !touched.has(p.node.id)} />)}
    </>
  );
});

function pointFromElement(el: Element): WireEnd {
  const at = el.getAttribute("data-at")!;
  const land = el.getAttribute("data-land") as WireEnd["land"] | null;
  const cavity = el.getAttribute("data-cavity");
  if (land) return { at, land };
  return cavity !== null ? { at, cavity } : { at };
}

type RefusedAction = { kind: "wire" } | { kind: "move" } | { kind: "retarget"; wireId: string; side: "a" | "b" };

/** A connector picked for a pin that has no pin of it yet. */
interface Pending { from: WireEnd; at: string }

/** The harness pin by pin, each connector a table of where its wires go. Pick a connector and a pin there, or drag from a free pin to draw a wire, from a wired one to move its wires, or from anywhere empty to select with a box. */
export function WiringCanvas(props: WiringCanvasProps) {
  const { document, harness, missing, selected, pin, lit, canEdit, cancelled, onHold } = props;
  const [open, setOpen] = useState<ReadonlySet<string>>(new Set());
  const [drag, setDrag] = useState<{ value: Drag; epoch: number } | null>(null);
  const [refused, setRefused] = useState<{ action: RefusedAction; from: WireEnd; to: WireEnd; moving: string[]; why: Refusal; left: number; top: number; epoch: number } | null>(null);
  const [cell, setCell] = useState<{ from: WireEnd; name: "to" | "cavity"; epoch: number } | null>(null);
  const [pending, setPending] = useState<Pending | null>(null);
  const [note, setNote] = useState("");
  const live = drag?.epoch === cancelled ? drag.value : null;
  // An undo, or someone else, may have cleared what was in the way.
  const act = refused?.action;
  const blocked = refused?.epoch === cancelled
    && (act?.kind !== "retarget" || harness.wires.some((w) => w.id === act.wireId))
    && refusalBetween(harness, refused.from, refused.to, refused.moving)?.message === refused.why.message ? refused : null;
  const holding = blocked !== null;
  useEffect(() => { onHold(holding); return () => onHold(false); }, [onHold, holding]);
  // It goes with the next press anywhere else.
  useEffect(() => {
    if (!holding) return;
    const away = (event: PointerEvent) => { if (!(event.target as Element).closest("[data-refused]")) setRefused(null); };
    window.addEventListener("pointerdown", away, true);
    return () => window.removeEventListener("pointerdown", away, true);
  }, [holding]);

  const placed = useMemo(() => {
    if (live?.kind !== "item" || !live.moved) return document;
    return { ...document, layout: { ...document.layout, [`${harness.id}/${live.id}`]: { ...document.layout?.[`${harness.id}/${live.id}`], ...live.at } } };
  }, [document, harness.id, live]);
  const base = useMemo(() => wiringGeometry(document, harness, open, missing), [document, harness, open, missing]);
  const g = useMemo(() => (placed === document ? base : wiringGeometry(placed, harness, open, missing)), [placed, document, harness, open, missing, base]);
  const [kept] = useState<Kept>(() => new Map());
  const trunks = useMemo(() => trunksOf(harness, g.ports, kept), [harness, g, kept]);
  const settled = base.bounds;
  const { host, size, camera, setCamera, zoomBy, world, viewBox, pan, panning } = useSvgViewport(settled, {
    fitRequest: props.fitRequest, minZoom: 0.1, maxZoom: 4, fitPadding: 0.95, maxFitZoom: 1.2, below: 56, ignoreWheelSelector: "[data-overlay]",
    place: `${props.place} wiring`, reveal: { request: props.reveal, at: selected.map((id) => `[data-item="${id}"]`).join() || "none" },
  });
  const from = live?.kind === "wire" ? live.from : null;
  const moving = useMemo(() => (live?.kind === "wire" ? live.moving : []), [live]);
  const still = useMemo(() => ({ from, moving }), [from && pointKey(from), moving.join()]); // eslint-disable-line react-hooks/exhaustive-deps

  const set = (value: Drag | null) => setDrag(value && { value, epoch: cancelled });
  const target = (event: ReactPointerEvent) => {
    const hit = window.document.elementFromPoint(event.clientX, event.clientY);
    const pointEl = hit?.closest("[data-point]");
    return { hit, point: pointEl ? pointFromElement(pointEl) : null };
  };

  const down = (event: ReactPointerEvent) => {
    if (event.button !== 0) return;
    if (!event.currentTarget.contains(event.target as Node) || (event.target as Element).closest("[data-overlay]")) return;
    const at = world(event);
    if (!at || !camera) return;
    setRefused(null);
    const { hit, point } = target(event);
    // A cell opens on the click, which a captured pointer would send to the canvas instead.
    if (hit?.closest("[data-cell]")) return;
    host.current?.setPointerCapture(event.pointerId);
    const item = hit?.closest("[data-item]")?.getAttribute("data-item");
    if (point && canEdit) {
      const wires = pinOf(harness, point) ? wiresAt(harness, point).map((w) => w.id) : [];
      set({ kind: "wire", from: point, moving: wires, at, over: null, moved: false });
    } else if (item && hit?.closest("[data-handle]") && canEdit) {
      const card = g.cards.find((c) => c.end.id === item) ?? g.parts.find((p) => p.node.id === item);
      if (card) set({ kind: "item", id: item, from: { x: card.x, y: card.y }, at: { x: card.x, y: card.y }, start: at, moved: false });
    } else {
      if (event.pointerType === "touch") pan(event.nativeEvent);
      set({ kind: "box", from: at, x: 0, y: 0, px: event.clientX, py: event.clientY, add: false, moved: false });
    }
  };

  /** A card that lists every pin, none being wired, goes on doing so once one is. */
  const keepOpen = (...ids: string[]) => {
    const whole = g.cards.filter((c) => ids.includes(c.end.id) && c.rows.length >= c.end.pins.length).map((c) => c.end.id);
    if (whole.some((id) => !open.has(id))) setOpen(new Set([...open, ...whole]));
  };

  const move = (event: ReactPointerEvent) => {
    if (!live) return;
    const at = world(event);
    if (!at || !camera) return;
    if (live.kind === "box") {
      if (!live.moved && Math.hypot(event.clientX - live.px, event.clientY - live.py) < 4) return;
      // A finger moves the view instead.
      if (event.pointerType === "touch") return set(null);
      const box = event.currentTarget.getBoundingClientRect();
      set({ ...live, x: event.clientX - box.left, y: event.clientY - box.top, add: adds(event), moved: true });
    } else if (live.kind === "item") {
      const [dx, dy] = [at.x - live.start.x, at.y - live.start.y];
      if (!live.moved && Math.hypot(dx, dy) * camera.zoom < 4) return;
      // A view that still fits itself would jump when the card lands.
      if (!live.moved) setCamera(camera);
      const nextAt = { x: Math.round((live.from.x + dx) / 10) * 10, y: Math.round((live.from.y + dy) / 10) * 10 };
      if (!live.moved || nextAt.x !== live.at.x || nextAt.y !== live.at.y) set({ ...live, moved: true, at: nextAt });
    } else {
      const { hit, point } = target(event);
      const more = hit?.closest("[data-more]")?.getAttribute("data-more");
      if (more && !open.has(more)) setOpen(new Set([...open, more]));
      const over = point && !samePoint(point, live.from) ? point : null;
      set({ ...live, at, over, moved: live.moved || !point || over !== null });
    }
  };

  const up = (event: ReactPointerEvent) => {
    if (!live || event.button !== 0) return;
    const { hit, point } = target(event);
    set(null);
    if (live.kind === "item" && live.moved) return props.onPlace(live.id, live.at);
    if (live.kind === "wire" && live.moved) {
      if (!live.over) return;
      const why = refusalBetween(harness, live.from, live.over, live.moving);
      const box = host.current!.getBoundingClientRect();
      if (why) {
        setNote("");
        const { from: start, over, moving: wires } = live;
        setRefused({ action: wires.length ? { kind: "move" } : { kind: "wire" }, from: start, to: over, moving: wires, why, left: event.clientX - box.left, top: event.clientY - box.top, epoch: cancelled });
      } else {
        keepOpen(live.from.at, live.over.at);
        if (live.moving.length) props.onMoveWires(live.from, live.over); else props.onWire(live.from, live.over);
      }
      return;
    }
    const many = adds(event);
    if (live.kind === "box" && live.moved) {
      const [at, had] = [world(event), new Set(many ? selected : [])];
      if (!at) return;
      const touched = new Set(wiresIn(harness, g, trunks.strands, boxOf(live.from, at)));
      return props.onSelect(harness.wires.map((w) => w.id).filter((id) => had.has(id) || touched.has(id)));
    }
    const more = hit?.closest("[data-more]")?.getAttribute("data-more");
    if (more) return setOpen(new Set(open.has(more) ? [...open].filter((x) => x !== more) : [...open, more]));
    const item = hit?.closest("[data-item]")?.getAttribute("data-item");
    if (point && !(item && harness.nodes.some((n) => n.id === item))) return props.onPin(point);
    const id = item ?? point?.at;
    if (!id) return props.onSelect([]);
    props.onSelect(!many ? [id] : selected.includes(id) ? selected.filter((x) => x !== id) : [...selected, id]);
  };

  const override = (extra: { shared?: true; note?: string }) => {
    if (!blocked) return;
    const { action, from: start, to } = blocked;
    keepOpen(start.at, to.at);
    if (action.kind === "move") props.onMoveWires(start, to, extra);
    else if (action.kind === "retarget") props.onRetarget(action.wireId, action.side, to, extra);
    else props.onWire(start, to, extra);
    setRefused(null);
  };

  const edited = cell?.epoch === cancelled ? cell : null;
  const card = edited && g.cards.find((c) => c.end.id === edited.from.at);
  const row = card ? card.rows.findIndex((r) => samePoint(r.point, edited!.from)) : -1;
  const now = edited ? destinations(harness, edited.from)[0] : undefined;
  const place = edited && pending && samePoint(pending.from, edited.from) ? pending.at : now?.to.at;
  const pickOptions = useMemo(() => {
    if (!edited) return [];
    return edited.name === "to" ? placeOptions(harness, edited.from) : place ? pinOptions(harness, edited.from, place) : [];
  }, [edited, harness, place]);
  const edit = (from: WireEnd | null, name: "to" | "cavity" = "to", at?: string) => {
    setCell(from && { from, name, epoch: cancelled });
    setPending(from && at ? { from, at } : null);
    const next = from && g.cards.find((c) => c.end.id === from.at)?.rows.find((r) => samePoint(r.point, from));
    // The row being filled stays on screen, with room for its list.
    if (next && camera && Math.abs(next.y - camera.cy) * camera.zoom > size.h / 2 - 40) setCamera({ ...camera, cy: next.y });
  };
  /** The next row down that a wire can start from. */
  const below = () => card?.rows.slice(row + 1).map((r) => r.point).find((p) => !p.land && !pinOf(harness, p)?.reserved && destinations(harness, p).length < 2) ?? null;
  const connect = (to: WireEnd, byKey: boolean) => {
    if (!edited || !card || !camera) return;
    const from = edited.from;
    const kept = now && samePoint(now.to, to);
    const why = kept ? null : refusalBetween(harness, from, to, now ? [now.wire.id] : []);
    const next = byKey && !why ? below() : null;
    // Down the column: the next pin most often goes to the same connector.
    edit(next, "cavity", next && !destinations(harness, next).length ? to.at : undefined);
    if (next && !hasPins(harness, to.at)) edit(next);
    if (why) {
      setNote("");
      const action: RefusedAction = now ? { kind: "retarget", wireId: now.wire.id, side: now.side } : { kind: "wire" };
      setRefused({ action, from, to, moving: now ? [now.wire.id] : [], why, left: (card.x + TABLE.to.x - camera.cx) * camera.zoom + size.w / 2, top: (card.rows[row].y - camera.cy) * camera.zoom + size.h / 2, epoch: cancelled });
    } else if (!kept) {
      keepOpen(from.at, to.at);
      if (now) props.onRetarget(now.wire.id, now.side, to); else props.onWire(from, to);
    }
  };

  const box = live?.kind === "box" && live.moved && camera
    ? boxOf(live.from, { x: camera.cx + (live.x - size.w / 2) / camera.zoom, y: camera.cy + (live.y - size.h / 2) / camera.zoom }) : null;
  const taken = new Set(box ? wiresIn(harness, g, trunks.strands, box) : []);
  const ghost = live?.kind === "wire" && live.moved ? live : null;
  const start = ghost && (g.ports.get(pointKey(ghost.from)) ?? null);
  const ends = ghost?.over && g.ports.get(pointKey(ghost.over));
  const why = ghost?.over ? refusalBetween(harness, ghost.from, ghost.over, ghost.moving) : null;
  const differs = ghost?.over && !why && netsDiffer(harness, ghost.from, ghost.over);
  // Moving wires keep their far ends, so the curve runs from there.
  const anchors = ghost?.moving.length
    ? harness.wires.filter((w) => ghost.moving.includes(w.id)).flatMap((w) => g.ports.get(pointKey(samePoint(w.a, ghost.from) ? w.b : w.a)) ?? []) : start ? [start] : [];
  const label = ghost ? [
    ghost.moving.length ? ghost.moving.map(designator).join(", ") : netAt(harness, ghost.from) ?? pointName(ghost.from),
    ghost.over ? why?.message ?? `${pointName(ghost.over)} ${netAt(harness, ghost.over) ?? ""}` : null,
  ].filter(Boolean).join(" → ") : "";

  return (
    <div ref={host} role="application" aria-label="Wiring" className={cn("relative min-h-0 flex-1 touch-none overflow-hidden bg-background", panning && "cursor-grabbing")}
      onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={() => set(null)}
      onClick={(event) => {
        if (!event.currentTarget.contains(event.target as Node)) return;
        const cellEl = (event.target as Element).closest("[data-cell]");
        const pointEl = cellEl?.closest("[data-point]");
        if (!cellEl || !pointEl) return;
        const from = pointFromElement(pointEl);
        const name = cellEl.getAttribute("data-cell") as "to" | "cavity";
        edit(from, name, pending && samePoint(pending.from, from) ? pending.at : undefined);
      }}>
      {viewBox ? (
        <svg className="absolute inset-0 size-full" viewBox={viewBox}>
          <Drawing missing={missing} harness={harness} g={g} trunks={trunks} selected={box && live?.kind === "box" && !live.add ? NONE : selected} pin={pin} lit={lit} from={still.from} moving={still.moving} canEdit={canEdit} pending={pending} />
          {box && camera ? (
            <g pointerEvents="none">
              <path fill="none" strokeWidth={11} strokeLinecap="round" className="stroke-primary/40"
                d={harness.wires.flatMap((w) => { const [a, b] = [g.ports.get(pointKey(w.a)), g.ports.get(pointKey(w.b))]; return taken.has(w.id) && a && b ? [trunks.strands.get(w.id)?.d ?? path(curve(a, b))] : []; }).join("")} />
              <BoxMark box={box} zoom={camera.zoom} count={taken.size} one="wire" />
            </g>
          ) : null}
          {ghost ? anchors.map((a, i) => (
            <path key={i} d={path(curve(a, ends || { ...ghost.at, dir: 0 }))} fill="none" pointerEvents="none" strokeWidth={3} strokeDasharray="8 5"
              className={why ? "stroke-destructive" : differs ? "stroke-warning" : "stroke-primary"} />
          )) : null}
          {ghost && camera ? (
            <text x={ghost.at.x + 14 / camera.zoom} y={ghost.at.y - 12 / camera.zoom} fontSize={12 / camera.zoom} pointerEvents="none"
              className={cn("font-medium", why ? "fill-destructive-text" : differs ? "fill-warning-text" : "fill-foreground")}>{label}</text>
          ) : null}
        </svg>
      ) : null}
      {edited && card && row >= 0 && camera ? (
        <PickList key={`${pointKey(edited.from)} ${edited.name}`} label={`${pointName(edited.from)} ${edited.name === "to" ? "to" : `to ${placeName(harness, place ?? "")} pin`}`}
          options={pickOptions}
          value={edited.name === "to" ? place : now && now.to.at === place ? now.to.cavity : undefined}
          clear={now ? `Remove ${now.wire.designator}` : undefined}
          onClear={() => { edit(null); props.onRemove([now!.wire.id]); }} onClose={() => edit(null)}
          onTab={(back) => {
            if (!back && edited.name === "to" && place && hasPins(harness, place)) edit(edited.from, "cavity", place);
            else if (back && edited.name === "cavity") edit(edited.from, "to", place);
            else edit(back ? null : below());
          }}
          onPick={(value, byKey) => {
            if (edited.name === "cavity") connect({ at: place!, cavity: value }, byKey);
            else if (!hasPins(harness, value)) connect({ at: value }, byKey);
            else edit(edited.from, "cavity", value);
          }}>
          <div data-overlay aria-hidden className="pointer-events-none absolute rounded-sm ring-2 ring-primary" style={{
            left: (card.x + TABLE[edited.name].x - camera.cx) * camera.zoom + size.w / 2, top: (card.rows[row].y - 9 - camera.cy) * camera.zoom + size.h / 2,
            width: TABLE[edited.name].w * camera.zoom, height: 18 * camera.zoom,
          }} />
        </PickList>
      ) : null}
      {blocked ? (
        <div data-overlay data-refused role="alert" className="absolute z-10 flex items-center gap-2 rounded-md border bg-popover px-2.5 py-1.5 text-xs shadow-md"
          style={{ left: Math.max(8, Math.min(blocked.left + 10, (host.current?.clientWidth ?? 600) - 360)), top: blocked.top + 10 }}>
          <span>{blocked.why.message}</span>
          {blocked.why.fix === "share" ? <Button ref={focusSoon} size="xs" variant="outline" onClick={() => override({ shared: true })}>Share pin</Button> : null}
          {blocked.why.fix === "note" ? (
            <Input ref={focusSoon} className="h-6 w-44" aria-label="Reason" placeholder="Reason" value={note} maxLength={500} onChange={(event) => setNote(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Escape") setRefused(null);
                if (event.key === "Enter" && note.trim()) override({ note: note.trim() });
              }} />
          ) : null}
        </div>
      ) : null}
      {g.cards.some((c) => c.hidden) ? (
        <div data-overlay className="absolute bottom-3 left-3 rounded-lg border bg-card p-0.5 shadow-sm">
          <Button size="sm" variant="ghost" onClick={() => setOpen(open.size ? new Set() : new Set(harness.ends.map((e) => e.id)))}>
            {open.size ? <ChevronDown /> : <ChevronRight />} Unused pins
          </Button>
        </div>
      ) : null}
      <ZoomButtons onZoom={zoomBy} onFit={props.onFit} onSelectAll={harness.wires.length ? () => props.onSelect(harness.wires.map((w) => w.id)) : undefined} />
    </div>
  );
}

