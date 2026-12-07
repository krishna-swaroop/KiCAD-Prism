import { memo, useMemo, useState } from "react";

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";

import { designator, type ViewHarness } from "../api";
import { wiringOf, type WiringCell } from "./connections";
import { cavityLabel, destIndex, destKey, pinOptions, type CavityRef, type DestTarget } from "./destinations";
import { needsOutline } from "./geometry";
import { GROUP_HEAD, type SchGroup } from "./groups";
import { PinoutMark } from "./pinout-svg";
import { BEND_R, HEAD, NODE_W, ROW, SPLICE_R, wirePath, type Point, type SchNode, type Schematic, type SchSplice, type SchTwist, type SchWire } from "./schematic";

/** What the bottom toolbar shows or hides (HB-4). */
export interface SchematicDisplay {
  /** Connector faces beside the cards (F13), and whether they show the board side. */
  pinouts: boolean;
  boardSide: boolean;
  /** Device frames around each occurrence's cards (F20). */
  groups: boolean;
  highlight: boolean;
  dashUnrouted: boolean;
  parts: boolean;
  destinations: boolean;
  /** Read-only wiring columns on each card (F14). */
  wiring: boolean;
  ids: boolean;
  warnings: boolean;
}

const NONE = "none";

const BLACK = "#000";
const BLACK_OUTLINE = "#868e96";

function WireMark({ wire, selected, dim, dashed, ids, bends, warn }: {
  wire: SchWire; selected: boolean; dim: boolean; dashed: boolean; ids: string | null; bends: boolean; warn: "error" | "warning" | null;
}) {
  const d = wirePath(wire);
  const width = selected ? 4.5 : 3;
  const dash = dashed ? "8 6" : undefined;
  const mid = wire.points[1];
  const outlined = wire.black || needsOutline(wire.colourName);
  return (
    <g data-wire={wire.id} opacity={dim ? 0.25 : 1}>
      {selected ? <path d={d} fill="none" stroke="currentColor" strokeOpacity={0.35} strokeWidth={10} strokeLinecap="round" /> : null}
      {outlined ? <path d={d} fill="none" stroke={BLACK_OUTLINE} strokeWidth={width + 2} strokeDasharray={dash} /> : null}
      <path d={d} fill="none" stroke={wire.black ? BLACK : wire.colour} strokeWidth={width} strokeDasharray={dash} />
      {wire.stripe ? <path d={d} fill="none" stroke={wire.stripe} strokeWidth={width / 2.5} strokeDasharray="6 6" /> : null}
      {ids ? (
        <text x={mid.x + 4} y={(mid.y + wire.points[2].y) / 2} fontSize={10} className="fill-muted-foreground">{ids}</text>
      ) : null}
      {warn ? (
        <circle data-warn={warn} cx={mid.x} cy={(mid.y + wire.points[2].y) / 2} r={4} strokeWidth={1.5}
          className={cn("stroke-background", warn === "error" ? "fill-destructive" : "fill-warning")} />
      ) : null}
      {selected && bends ? wire.waypoints.map((p, i) => (
        <rect key={i} data-waypoint={i} x={p.x - BEND_R} y={p.y - BEND_R} width={BEND_R * 2} height={BEND_R * 2}
          strokeWidth={1.5} className="fill-background stroke-primary" />
      )) : null}
    </g>
  );
}

/** A splice as harness.design draws it: a small dot in its wires' colour where they meet, its id boxed above
 * only when ids are shown, a ring when selected or flagged. */
function SpliceMark({ splice, colour, selected, dim, warn, id }: {
  splice: SchSplice; colour: string | null; selected: boolean; dim: boolean; warn: "error" | "warning" | null; id: string | null;
}) {
  const { x, y } = splice;
  const ring = selected ? "stroke-primary" : warn === "warning" ? "stroke-amber-500" : warn ? "stroke-destructive" : null;
  const w = (id?.length ?? 0) * 6.5 + 10;
  return (
    <g data-splice={splice.id} opacity={dim ? 0.25 : 1}>
      <circle cx={x} cy={y} r={SPLICE_R + 4} fill="transparent" />
      {ring ? <circle cx={x} cy={y} r={SPLICE_R + 2} fill="none" strokeWidth={2} className={ring} /> : null}
      {/* Black wires draw as a grey outline round a black core; a black splice does the same, or it vanishes on the canvas. */}
      <circle cx={x} cy={y} r={SPLICE_R - 1.5} strokeWidth={1.5}
        className={`${colour === BLACK ? "" : "stroke-background"} ${colour ? "" : "fill-foreground"}`}
        style={colour ? { fill: colour, ...(colour === BLACK ? { stroke: BLACK_OUTLINE } : {}) } : undefined} />
      {id ? (
        <g transform={`translate(${x - w / 2},${y - SPLICE_R - 22})`}>
          <rect width={w} height={15} rx={3} className="fill-card stroke-border" strokeWidth={1} />
          <text x={w / 2} y={11} textAnchor="middle" fontSize={10} className="fill-muted-foreground font-mono">{id}</text>
        </g>
      ) : null}
    </g>
  );
}

/** The colour a splice takes: its wires' insulation when they all share one, else none. */
function spliceColour(sch: Schematic, splice: string): string | null {
  const colours = new Set<string>();
  for (const w of sch.wires) if (w.a === splice || w.b === splice) colours.add(w.black ? BLACK : w.colour);
  return colours.size === 1 ? [...colours][0] : null;
}

function TwistMark({ twist, dim }: { twist: SchTwist; dim: boolean }) {
  const { x, y1, y2 } = twist;
  const m = (y1 + y2) / 2;
  return (
    <g data-twist={twist.id} opacity={dim ? 0.25 : 1}>
      <rect x={x} y={y1 - 10} width={40} height={y2 - y1 + 20} rx={5} className="fill-background stroke-border" />
      <path d={`M${x},${y1} C${x + 14},${y1} ${x + 14},${y2} ${x + 20},${m} S${x + 28},${y1} ${x + 40},${y1}`}
        fill="none" stroke={twist.colours[0]} strokeWidth={3} />
      <path d={`M${x},${y2} C${x + 14},${y2} ${x + 14},${y1} ${x + 20},${m} S${x + 28},${y2} ${x + 40},${y2}`}
        fill="none" stroke={twist.colours[1]} strokeWidth={3} />
    </g>
  );
}

const PORT_X = NODE_W + 6;
const PORT_W = 110;
const PIN_X = NODE_W + 122;
const PIN_W = 120;
const CELL_Y = 3;
const CELL_H = 20;

interface ActiveDestEdit {
  end: string;
  cavity: string;
  field: "port" | "pin";
  x: number;
  y: number;
}

function clipText(text: string, maxChars: number): string {
  return text.length > maxChars ? `${text.slice(0, maxChars - 1)}…` : text;
}

/** Lightweight pure-SVG Destination cells (D-H12); mounts a real Radix Select only for the one cell being edited. */
function DestRowCells({
  nodeX, nodeY, top, end, cavity, dest, pendingPort, portLabels, pinLabels, canEdit, activeField, onOpen,
}: {
  nodeX: number; nodeY: number; top: number; end: string; cavity: string;
  dest: DestTarget | null; pendingPort: string | null;
  portLabels: ReadonlyMap<string, string>; pinLabels: ReadonlyMap<string, string>;
  canEdit: boolean; activeField: "port" | "pin" | null;
  onOpen: (edit: ActiveDestEdit, wireId: string | null) => void;
}) {
  const port = dest?.end ?? pendingPort;
  const portText = port ? (portLabels.get(port) ?? port) : "—";
  const pinText = dest?.cavity ? (pinLabels.get(`${dest.end}:${dest.cavity}`) ?? dest.cavity) : "—";
  const y = top + CELL_Y;
  const pinDisabled = !canEdit || !port;
  return (
    <g data-dest-row={`${end}:${cavity}`}>
      {activeField === "port" ? null : (
        <g
          data-dest-cell="port"
          role={canEdit ? "button" : undefined}
          aria-label={`${end}.${cavity} port`}
          className={canEdit ? "cursor-pointer" : undefined}
          opacity={canEdit ? 1 : 0.6}
          onPointerDown={canEdit ? (event) => event.stopPropagation() : undefined}
          onClick={canEdit ? (event) => {
            event.stopPropagation();
            onOpen({ end, cavity, field: "port", x: nodeX + PORT_X, y: nodeY + y }, dest?.wire ?? null);
          } : undefined}
        >
          <title>{portText}</title>
          <rect x={PORT_X} y={y} width={PORT_W} height={CELL_H} rx={4} strokeWidth={1}
            className="fill-background stroke-border hover:stroke-foreground/50" />
          <text x={PORT_X + 6} y={y + 13.5} fontSize={10.5}
            className={port ? "fill-foreground" : "fill-muted-foreground"}>
            {clipText(portText, 15)}
          </text>
          <path d={`M${PORT_X + PORT_W - 11},${y + 8.5} l3,3 l3,-3`} fill="none" strokeWidth={1.25}
            className="stroke-muted-foreground" />
        </g>
      )}
      {activeField === "pin" ? null : (
        <g
          data-dest-cell="pin"
          role={!pinDisabled ? "button" : undefined}
          aria-label={`${end}.${cavity} pin`}
          className={!pinDisabled ? "cursor-pointer" : undefined}
          opacity={pinDisabled ? 0.5 : 1}
          onPointerDown={!pinDisabled ? (event) => event.stopPropagation() : undefined}
          onClick={!pinDisabled ? (event) => {
            event.stopPropagation();
            onOpen({ end, cavity, field: "pin", x: nodeX + PIN_X, y: nodeY + y }, dest?.wire ?? null);
          } : undefined}
        >
          <title>{pinText}</title>
          <rect x={PIN_X} y={y} width={PIN_W} height={CELL_H} rx={4} strokeWidth={1}
            className="fill-background stroke-border hover:stroke-foreground/50" />
          <text x={PIN_X + 6} y={y + 13.5} fontSize={10.5}
            className={dest?.cavity ? "fill-foreground" : "fill-muted-foreground"}>
            {clipText(pinText, 17)}
          </text>
          <path d={`M${PIN_X + PIN_W - 11},${y + 8.5} l3,3 l3,-3`} fill="none" strokeWidth={1.25}
            className="stroke-muted-foreground" />
        </g>
      )}
    </g>
  );
}

/** Single on-demand Radix Select mounted only while the user is actively picking one Destination cell. */
function ActiveDestEditor({
  edit, shown, dests, pendingPort, portLabels, onPendingPort, onDest, onAdvanceToPin, onClose,
}: {
  edit: ActiveDestEdit; shown: ViewHarness; dests: ReadonlyMap<string, DestTarget>;
  pendingPort: string | null; portLabels: ReadonlyMap<string, string>;
  onPendingPort: (port: string | null) => void;
  onDest: (from: CavityRef, to: CavityRef | null) => void;
  onAdvanceToPin: () => void;
  onClose: () => void;
}) {
  const { end: editEnd, cavity: editCavity, field: editField } = edit;
  const at: CavityRef = { end: editEnd, cavity: editCavity };
  const dest = dests.get(destKey(at)) ?? null;
  const port = dest?.end ?? pendingPort;
  const width = editField === "port" ? PORT_W : PIN_W;
  const others = useMemo(
    () => (editField === "port" ? shown.ends.filter((e) => e.id !== editEnd && e.status !== "unbound") : []),
    [editField, shown.ends, editEnd],
  );
  const pins = useMemo(
    () => (editField === "pin" && port ? pinOptions(shown, { end: editEnd, cavity: editCavity }, port, dests) : []),
    [editField, port, shown, editEnd, editCavity, dests],
  );
  return (
    <foreignObject x={edit.x} y={edit.y} width={width} height={CELL_H} data-dest-editor="true">
      <div className="h-full w-full" onPointerDown={(event) => event.stopPropagation()}>
        {edit.field === "port" ? (
          <Select
            open
            value={port ?? NONE}
            onOpenChange={(open) => { if (!open) onClose(); }}
            onValueChange={(v) => {
              if (v === NONE) {
                onPendingPort(null);
                onDest(at, null);
                onClose();
              } else {
                onPendingPort(v);
                if (dest && dest.end !== v) onDest(at, null);
                onAdvanceToPin();
              }
            }}
          >
            <SelectTrigger size="sm" className="data-[size=sm]:h-5 h-5 w-full px-1.5 text-[11px]" aria-label={`${at.end}.${at.cavity} port`}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={NONE}>—</SelectItem>
              {others.map((e) => (
                <SelectItem key={e.id} value={e.id}>{portLabels.get(e.id) ?? e.id}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        ) : (
          <Select
            open
            value={dest?.cavity ?? NONE}
            disabled={!port}
            onOpenChange={(open) => { if (!open) onClose(); }}
            onValueChange={(v) => {
              if (port) {
                onPendingPort(null);
                onDest(at, v === NONE ? null : { end: port, cavity: v });
              }
              onClose();
            }}
          >
            <SelectTrigger size="sm" className="data-[size=sm]:h-5 h-5 w-full px-1.5 text-[11px]" aria-label={`${at.end}.${at.cavity} pin`}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={NONE}>—</SelectItem>
              {pins.map((p) => <SelectItem key={p.cavity} value={p.cavity} disabled={p.disabled}>{p.label}</SelectItem>)}
            </SelectContent>
          </Select>
        )}
      </div>
    </foreignObject>
  );
}

/** A card's heading: the occurrence name truncates, the connector ref and sub-port never do. */
function CardHead({ node, housing }: { node: SchNode; housing: string | null }) {
  const name = node.conn ? node.occurrence : node.title;
  return (
    <foreignObject x={10} y={0} width={NODE_W - 38} height={HEAD} pointerEvents="none">
      <div className="pointer-events-none flex h-full min-w-0 items-center gap-1.5 text-[12.5px] leading-none">
        <span className="min-w-0 truncate font-medium text-muted-foreground">{name}</span>
        {node.conn ? <span className="shrink-0 font-semibold text-foreground">{node.conn}</span> : null}
        {node.subport ? <span className="shrink-0 rounded bg-accent px-1.5 py-0.5 text-[10px] text-muted-foreground">{node.subport}</span> : null}
        {housing ? <span className="ml-auto min-w-0 max-w-[45%] shrink truncate pl-1 text-[10px] text-muted-foreground">{housing}</span> : null}
      </div>
    </foreignObject>
  );
}

function Card({
  node, shown, selected, dim, warn, display, hotRow, canEdit, dests, portLabels, pinLabels, pendingPort, editing, onOpenDest,
}: {
  node: SchNode; shown: ViewHarness; selected: boolean; dim: boolean; warn: "error" | "warning" | null; display: SchematicDisplay;
  hotRow: string | null; canEdit: boolean;
  dests: ReadonlyMap<string, DestTarget>; portLabels: ReadonlyMap<string, string>; pinLabels: ReadonlyMap<string, string>;
  pendingPort: { key: string; port: string } | null; editing: ActiveDestEdit | null;
  onOpenDest: (edit: ActiveDestEdit, wireId: string | null) => void;
}) {
  const { x, y, w, h } = node;
  const wiring = display.wiring && !display.destinations ? wiringOf(shown, node.end) : null;
  return (
    <g data-node={node.end} transform={`translate(${x},${y})`} opacity={dim ? 0.28 : 1}>
      <rect width={w} height={h} rx={8} strokeWidth={selected ? 1.5 : 1}
        strokeDasharray={node.unbound ? "5 4" : undefined}
        className={cn("fill-card", selected ? "stroke-foreground" : "stroke-border")} />
      <path d={`M0,8 a8,8 0 0 1 8,-8 h${w - 16} a8,8 0 0 1 8,8 v${HEAD - 8} h-${w} z`} className="fill-muted">
        <title>{node.title}</title>
      </path>
      <CardHead node={node} housing={display.parts ? node.housing : null} />
      {display.ids ? <text x={NODE_W - 28} y={-6} fontSize={10} textAnchor="end" className="fill-muted-foreground">{designator(shown, node.end)}</text> : null}
      {/* Mate mark: this cable connector mates the board connector it is bound to. */}
      <path d={`M${NODE_W - 20},15 h4 M${NODE_W - 12},15 h4 M${NODE_W - 16},11 v8 M${NODE_W - 12},11 v8`}
        strokeWidth={1.4} className="stroke-muted-foreground" />
      {warn && display.warnings ? (
        <circle cx={w - 6} cy={6} r={4} className={warn === "error" ? "fill-destructive" : "fill-warning"} />
      ) : null}
      {display.destinations && !node.unbound ? (
        <>
          <text x={NODE_W + 8} y={19.5} fontSize={10.5} className="fill-muted-foreground">Port</text>
          <text x={NODE_W + 124} y={19.5} fontSize={10.5} className="fill-muted-foreground">Pin</text>
        </>
      ) : null}
      {wiring ? WIRING_COLS.map(([label, at]) => (
        <text key={label} x={NODE_W + at} y={19.5} fontSize={10.5} className="fill-muted-foreground">{label}</text>
      )) : null}
      {node.rows.map((row, i) => {
        const top = HEAD + i * ROW;
        const rowId = `${node.end}:${row.cavity}`;
        const hot = hotRow === rowId;
        const activeField = editing && editing.end === node.end && editing.cavity === row.cavity ? editing.field : null;
        return (
          <g key={row.cavity} opacity={row.dnc ? 0.45 : 1}>
            {hot ? <rect y={top} width={w} height={ROW} className="fill-accent" /> : null}
            {i ? <line x1={0} y1={top} x2={w} y2={top} className="stroke-border" /> : null}
            {display.destinations || wiring ? <line x1={NODE_W} y1={top} x2={NODE_W} y2={top + ROW} className="stroke-border" /> : null}
            {wiring ? <WiringRow cell={wiring.get(row.cavity)} top={top} /> : null}
            {row.term ? null : <text x={10} y={top + 17} fontSize={11.5} className="fill-muted-foreground">{row.cavity}</text>}
            <text x={34} y={top + 17} fontSize={11.5} className={row.term ? "fill-muted-foreground italic" : "fill-foreground"}>
              {row.signal.length > 22 ? `${row.signal.slice(0, 21)}…` : row.signal}
            </text>
            <circle cx={node.side === "left" ? w : 0} cy={top + ROW / 2} r={3.5} strokeWidth={1.2}
              className={cn("fill-card", row.wire || row.held ? "stroke-foreground" : "stroke-muted-foreground")} />
            {display.destinations && !row.dnc && !row.term && !node.unbound ? (
              <DestRowCells
                nodeX={x} nodeY={y} top={top} end={node.end} cavity={row.cavity}
                dest={dests.get(rowId) ?? null}
                pendingPort={pendingPort?.key === rowId ? pendingPort.port : null}
                portLabels={portLabels} pinLabels={pinLabels}
                canEdit={canEdit} activeField={activeField} onOpen={onOpenDest}
              />
            ) : null}
          </g>
        );
      })}
    </g>
  );
}

/** The wiring columns (F14): label and x past the card's own columns. */
const WIRING_COLS: [string, number][] = [["Wire", 8], ["To", 52], ["AWG", 142], ["mm", 180]];

function WiringRow({ cell, top }: { cell: WiringCell | undefined; top: number }) {
  if (!cell) return null;
  const values = [cell.ref, cell.to.length > 13 ? `${cell.to.slice(0, 12)}…` : cell.to, cell.awg ?? "—",
    cell.lengthMm === null ? "—" : Math.round(cell.lengthMm)];
  return (
    <>
      {WIRING_COLS.map(([label, at], i) => (
        <text key={label} x={NODE_W + at} y={top + 17} fontSize={11} className="fill-foreground">{values[i]}</text>
      ))}
    </>
  );
}

/** A device frame (F20): its header is the handle that moves its cards together. */
function GroupMark({ group, dim }: { group: SchGroup; dim: boolean }) {
  return (
    <g data-group={group.key} opacity={dim ? 0.25 : 1}>
      <rect x={group.x} y={group.y} width={group.w} height={group.h} rx={6} strokeWidth={1}
        className="fill-muted/30 stroke-border" />
      <text x={group.x + 8} y={group.y + GROUP_HEAD - 6} fontSize={11} fontWeight={600} className="fill-muted-foreground">
        {group.name}
      </text>
    </g>
  );
}

/** The Schematic view's drawing: wires under cards; the selection dims what it does not touch. */
export const SchematicSvg = memo(function SchematicSvg({
  sch, shown, item, lit, display, warnings, hotRow, drawing, canEdit, onDest, onSelectWire,
}: {
  sch: Schematic; shown: ViewHarness; item: string | null; lit: Set<string> | null; display: SchematicDisplay;
  warnings: Map<string, "error" | "warning">; hotRow: string | null; drawing: [Point, Point] | null; canEdit: boolean;
  onDest: (from: CavityRef, to: CavityRef | null) => void;
  onSelectWire?: (wireId: string) => void;
}) {
  const [editing, setEditing] = useState<ActiveDestEdit | null>(null);
  const [pendingPort, setPendingPort] = useState<{ key: string; port: string } | null>(null);
  const dests = useMemo(() => (display.destinations ? destIndex(shown) : new Map<string, DestTarget>()), [display.destinations, shown]);
  const portLabels = useMemo(() => {
    const out = new Map<string, string>();
    if (!display.destinations) return out;
    for (const e of shown.ends) out.set(e.id, `${e.occurrence} ${e.conn}${e.subport ? ` {${e.subport}}` : ""}`);
    return out;
  }, [display.destinations, shown.ends]);
  const pinLabels = useMemo(() => {
    const out = new Map<string, string>();
    if (!display.destinations) return out;
    for (const e of shown.ends) {
      for (const c of e.cavities) out.set(`${e.id}:${c.number}`, cavityLabel(c));
    }
    return out;
  }, [display.destinations, shown.ends]);

  const activeEdit = display.destinations && canEdit ? editing : null;
  const openDest = (edit: ActiveDestEdit, wireId: string | null) => {
    if (wireId) onSelectWire?.(wireId);
    setEditing(edit);
  };

  const dim = (id: string) => display.highlight && lit !== null && !lit.has(id);
  const picked = new Set(item?.split("+") ?? []);
  return (
    <g>
      {sch.groups.map((g) => <GroupMark key={g.key} group={g} dim={g.ends.every(dim)} />)}
      {sch.wires.map((wire) => (
        <WireMark key={wire.id} wire={wire} selected={picked.has(wire.id)} dim={dim(wire.id)}
          dashed={display.dashUnrouted && !wire.routed} ids={display.ids ? designator(shown, wire.id) : null} bends={canEdit}
          warn={display.warnings ? warnings.get(wire.id) ?? null : null} />
      ))}
      {sch.twists.map((t) => <TwistMark key={t.id} twist={t} dim={dim(t.wires[0]) && dim(t.wires[1])} />)}
      {sch.splices.map((s) => (
        <SpliceMark key={s.id} splice={s} colour={spliceColour(sch, s.id)} selected={item === s.id} dim={dim(s.id)}
          warn={display.warnings ? warnings.get(s.id) ?? null : null} id={display.ids ? s.name : null} />
      ))}
      {sch.pinouts.length ? (() => {
        const byId = new Map(sch.wires.map((w) => [w.id, w]));
        return sch.pinouts.map((face) => <PinoutMark key={face.end} face={face} wires={byId} item={item} dim={dim(face.end)} />);
      })() : null}
      {sch.nodes.map((node) => (
        <Card key={node.end} node={node} shown={shown} selected={item === node.end} dim={dim(node.end)}
          warn={warnings.get(node.end) ?? null} display={display} hotRow={hotRow} canEdit={canEdit}
          dests={dests} portLabels={portLabels} pinLabels={pinLabels}
          pendingPort={pendingPort} editing={activeEdit} onOpenDest={openDest} />
      ))}
      {drawing ? (
        <path d={`M${drawing[0].x},${drawing[0].y} L${drawing[1].x},${drawing[1].y}`} fill="none" strokeWidth={2}
          strokeDasharray="5 4" className="stroke-foreground" />
      ) : null}
      {activeEdit ? (
        <ActiveDestEditor
          edit={activeEdit}
          shown={shown}
          dests={dests}
          pendingPort={pendingPort?.key === `${activeEdit.end}:${activeEdit.cavity}` ? pendingPort.port : null}
          portLabels={portLabels}
          onPendingPort={(port) => setPendingPort(port ? { key: `${activeEdit.end}:${activeEdit.cavity}`, port } : null)}
          onDest={onDest}
          onAdvanceToPin={() => setEditing((cur) => (cur ? { ...cur, field: "pin", x: cur.x + (PIN_X - PORT_X) } : null))}
          onClose={() => setEditing(null)}
        />
      ) : null}
    </g>
  );
});
