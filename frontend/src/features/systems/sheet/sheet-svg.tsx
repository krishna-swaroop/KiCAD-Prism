import { memo, type ReactNode } from "react";

import {
  GRID, PIN_LENGTH, PITCH, TEXT, geometryGhost, geometryItem, geometryPins, geometryWire,
  type Point, type SheetBus, type SheetGeometry, type SheetGroup, type SheetItem, type SheetLabel, type SheetPin, type SheetWire,
} from "./geometry";
import { connectionName } from "../api";
import type { SheetTrace } from "../trace";
import { SCH } from "./theme";

const FONT = "Inter, ui-sans-serif, sans-serif";
const STROKE = 0.1524;
const WIRE = 0.1524 * 1.5;

function Text({ at, children, fill, size = TEXT, anchor = "start", weight = 400 }: {
  at: Point; children: ReactNode; fill: string; size?: number; anchor?: "start" | "middle" | "end"; weight?: number;
}) {
  return (
    <text x={at.x} y={at.y} fill={fill} fontSize={size} fontWeight={weight} textAnchor={anchor} fontFamily={FONT}
      style={{ userSelect: "none" }}>
      {children}
    </text>
  );
}

function Shadow({ x, y, w, h }: { x: number; y: number; w: number; h: number }) {
  return <rect x={x - 0.762} y={y - 0.762} width={w + 1.524} height={h + 1.524} fill={SCH.shadow} rx={0.3} />;
}

const BUS = 0.1524 * 4;
/** Prism's selection blue: a selected pin and picked rows, over KiCad's colours. */
const SELECT = "#2563eb";
const PICKED = "rgba(37, 99, 235, 0.18)";

/** What is off the followed net stays readable behind it. */
const fade = (trace: SheetTrace | null, lit = false) => (trace && !lit ? 0.25 : undefined);

/** A connector's bus: the trunk, then per row a 45° entry, wire, pin number and net label; members carry their sub-port's colour. */
const Bus = memo(function Bus({ bus, picked, trace }: { bus: SheetBus; picked: ReadonlySet<string>; trace: SheetTrace | null }) {
  const dir = bus.side === "right" ? 1 : -1;
  const x0 = bus.trunk[1].x;
  return (
    <g data-bus={`${bus.occ}/${bus.conn}`}>
      {bus.entries.map((e) => (picked.has(e.pin) ? (
        <rect key={`pick-${e.pin}`} x={Math.min(x0, e.outer) - 0.4} y={e.y - PITCH / 2 - 0.3}
          width={Math.abs(e.outer - x0) + 0.8} height={PITCH} fill={PICKED} />
      ) : null))}
      <polyline opacity={fade(trace, trace?.connectors.has(`${bus.occ}/${bus.conn}`))} points={bus.trunk.map((p) => `${p.x},${p.y}`).join(" ")} fill="none" stroke={SCH.bus} strokeWidth={BUS}
        strokeLinejoin="round" />
      {bus.entries.map((e) => {
        const lit = trace?.pins.has(`${bus.occ}/${bus.conn}/${e.pin}`) ?? false;
        return (
        <g key={e.pin} data-entry={e.pin} opacity={fade(trace, lit)}>
          {e.colour ? (
            <line x1={x0 - dir * 0.55} y1={e.y - GRID / 2} x2={x0 - dir * 0.55} y2={e.y + GRID / 2} stroke={e.colour} strokeWidth={0.55} />
          ) : null}
          <line x1={e.entry[0].x} y1={e.entry[0].y} x2={e.entry[1].x} y2={e.entry[1].y} stroke={SCH.bus} strokeWidth={STROKE * 1.5} />
          <line x1={e.entry[1].x} y1={e.y} x2={e.labelAt.x - dir * 0.3} y2={e.y} stroke={lit ? SCH.brightened : SCH.wire} strokeWidth={lit ? WIRE * 2 : WIRE} />
          <Text at={{ x: e.labelAt.x, y: e.y - 0.3 }} fill={lit ? SCH.brightened : e.colour ?? SCH.labelLocal} weight={e.colour ? 500 : 400}
            anchor={dir > 0 ? "start" : "end"}>
            {e.label}
          </Text>
          <Text at={{ x: e.entry[1].x + dir * 0.3, y: e.y + TEXT * 0.85 }} fill={SCH.pinNumber} size={TEXT * 0.65}
            anchor={dir > 0 ? "start" : "end"}>
            {e.pin}
          </Text>
        </g>
        );
      })}
    </g>
  );
});

/**
 * A sub-port: KiCad's global label (square at the wire, pointed where links leave) outlined in
 * its colour, the pin count on its wire like a pin number. Open, a column beside the net labels
 * with a dashed tick and dot on each member; folded, a 45° entry off the trunk.
 */
const Group = memo(function Group({ group, selected, hot, trace }: { group: SheetGroup; selected: boolean; hot: boolean; trace: SheetTrace | null }) {
  const lit = trace?.connectors.has(`${group.occ}/${group.conn}`);
  const dir = group.side === "right" ? 1 : -1;
  const n = 0.95;
  const { y } = group.at;
  const [x0, x1] = [group.at.x, group.tip.x];
  const d = `M${x0} ${y - n} H${x1 - dir * n} L${x1} ${y} L${x1 - dir * n} ${y + n} H${x0} Z`;
  const c = group.column;
  return (
    <g data-group={group.id} opacity={fade(trace, lit)}>
      {c ? (
        <>
          <line x1={c.x} y1={c.top} x2={c.x} y2={c.bottom} stroke={group.colour} strokeWidth={0.35} />
          {c.ticks.map((t) => (
            <g key={t.y}>
              <line x1={t.from} y1={t.y} x2={c.x} y2={t.y} stroke={group.colour} strokeWidth={0.25} strokeDasharray="0.5 0.35" />
              <circle cx={c.x} cy={t.y} r={0.32} fill={group.colour} />
            </g>
          ))}
          <line x1={c.x} y1={y} x2={x0} y2={y} stroke={group.colour} strokeWidth={0.35} />
        </>
      ) : null}
      {group.stub ? (
        <polyline points={group.stub.map((p) => `${p.x},${p.y}`).join(" ")} fill="none" stroke={SCH.bus} strokeWidth={BUS * 0.6}
          strokeLinejoin="round" />
      ) : null}
      {selected ? <rect x={Math.min(x0, x1) - 0.5} y={y - n - 0.5} width={group.w + 1} height={2 * n + 1} fill={SCH.shadow} rx={0.3} /> : null}
      <path d={d} fill={SCH.sheetBackground} stroke={group.colour} strokeWidth={selected ? 0.25 : STROKE} strokeLinejoin="miter" />
      <Text at={{ x: x0 + dir * 0.7, y: y + TEXT * 0.35 }} fill={SCH.labelLocal} anchor={dir > 0 ? "start" : "end"}>{group.name}</Text>
      <Text at={{ x: x0 - dir * 1.4, y: y - 0.45 }} fill={SCH.pinNumber} size={TEXT * 0.7} anchor="middle">{group.count}</Text>
      {hot ? <circle cx={group.tip.x} cy={y} r={0.55} fill="none" stroke={SCH.bus} strokeWidth={STROKE * 1.4} /> : null}
    </g>
  );
});

/** An export: KiCad's hierarchical label, a pointed box with the export name beside it. */
const HierLabel = memo(function HierLabel({ label, selected, trace }: { label: SheetLabel; selected: boolean; trace: SheetTrace | null }) {
  const lit = trace?.connectors.has(`${label.end.occ}/${label.end.conn}`);
  const dir = label.side === "right" ? 1 : -1;
  const { x, y } = label.at;
  const s = 0.635;
  const d = `M${x} ${y} l${dir * s} ${-s} h${dir * 2 * s} v${2 * s} h${-dir * 2 * s} z`;
  return (
    <g data-label={label.id} opacity={fade(trace, lit)}>
      {selected ? (
        <rect x={Math.min(x, x + dir * label.w) - 0.4} y={y - GRID} width={label.w + 0.8} height={2 * GRID} fill={SCH.shadow} rx={0.3} />
      ) : null}
      <path d={d} fill="none" stroke={SCH.labelHier} strokeWidth={STROKE} />
      <Text at={{ x: x + dir * 2.4, y: y + TEXT * 0.35 }} fill={SCH.labelHier} anchor={dir > 0 ? "start" : "end"}>{label.name}</Text>
    </g>
  );
});

const Pin = memo(function Pin({ pin, isSheet, hot, selected, lit }: { pin: SheetPin; isSheet: boolean; hot: boolean; selected: boolean; lit: boolean }) {
  const dir = pin.side === "right" ? 1 : -1;
  const edge = isSheet ? pin.end.x : pin.end.x - dir * PIN_LENGTH;
  const y = pin.end.y;
  if (isSheet) {
    // A hierarchical sheet pin: KiCad's pentagon on the sheet edge, its name inside.
    const s = 0.635;
    const d = pin.side === "right"
      ? `M${edge} ${y - s} h${-2 * s} l${-s} ${s} l${s} ${s} h${2 * s} z`
      : `M${edge} ${y - s} h${2 * s} l${s} ${s} l${-s} ${s} h${-2 * s} z`;
    return (
      <g>
        <path d={d} fill="none" stroke={lit ? SCH.brightened : SCH.labelHier} strokeWidth={lit ? STROKE * 2 : STROKE} />
        <Text at={{ x: edge - dir * 3.3, y: y + TEXT * 0.35 }} fill={lit ? SCH.brightened : SCH.labelHier} anchor={pin.side === "right" ? "end" : "start"}>
          {pin.name}
        </Text>
        {hot ? <circle cx={pin.end.x} cy={y} r={0.5} fill="none" stroke={SCH.wire} strokeWidth={STROKE} /> : null}
      </g>
    );
  }
  const colour = lit ? SCH.brightened : selected ? SELECT : null;
  return (
    <g>
      <line x1={edge} y1={y} x2={pin.end.x} y2={y} stroke={colour ?? SCH.pin} strokeWidth={colour ? STROKE * 2.4 : STROKE} />
      <Text at={{ x: edge - dir * 0.6, y: y + TEXT * 0.35 }} fill={colour ?? SCH.pinName} weight={selected ? 600 : 400}
        anchor={pin.side === "right" ? "end" : "start"}>
        {pin.name}
      </Text>
      <Text at={{ x: (edge + pin.end.x) / 2, y: y - 0.35 }} fill={SCH.pinNumber} size={TEXT * 0.8} anchor="middle">
        {pin.number}
      </Text>
      {hot ? <circle cx={pin.end.x} cy={y} r={0.5} fill="none" stroke={SCH.wire} strokeWidth={STROKE} /> : null}
    </g>
  );
});

/** The selection band of one connector pin and its name. */
function PinShadow({ pin }: { pin: SheetPin }) {
  const reach = PIN_LENGTH + pin.name.length * 0.8 + 1.4;
  const left = pin.side === "right" ? pin.end.x - reach : pin.end.x;
  return <rect x={left - 0.3} y={pin.end.y - GRID / 2 - 0.25} width={reach + 0.6} height={GRID + 0.5} fill="rgba(37, 99, 235, 0.14)"
    stroke={SELECT} strokeWidth={0.12} rx={0.4} />;
}

const Item = memo(function Item({ item, selected, hotPin, selectedPin, trace }: {
  item: SheetItem; selected: boolean; hotPin: string | null; selectedPin: string | null; trace: SheetTrace | null;
}) {
  const isSheet = item.kind === "sheet";
  return (
    <g data-item={item.id} role="group" aria-label={item.name} opacity={fade(trace, trace?.ids.has(item.id))}>
      {selected ? <Shadow x={item.x} y={item.y} w={item.w} h={item.h} /> : null}
      <rect x={item.x} y={item.y} width={item.w} height={item.h}
        fill={isSheet ? SCH.sheetBackground : SCH.componentBody}
        stroke={isSheet ? SCH.sheet : SCH.componentOutline} strokeWidth={isSheet ? STROKE * 2 : STROKE * 1.5} />
      <Text at={{ x: item.x, y: item.y - 0.8 }} fill={isSheet ? SCH.sheetName : SCH.reference} weight={500}>{item.name}</Text>
      <Text at={{ x: item.x, y: item.y + item.h + TEXT + 0.4 }} fill={isSheet ? SCH.sheetFilename : SCH.value} size={TEXT * 0.85}>
        {item.value}
      </Text>
      {item.pins.map((pin) => {
        const key = `${pin.occ}/${pin.conn}`;
        return (
          <g key={pin.name} role="img" aria-label={`${item.name} ${pin.name}`}>
            {selectedPin === key ? <PinShadow pin={pin} /> : null}
            <Pin pin={pin} isSheet={isSheet} hot={hotPin === key} selected={selectedPin === key}
              lit={trace?.connectors.has(key) ?? false} />
          </g>
        );
      })}
    </g>
  );
});

/** A wire with no path round the bodies: drawn through one, dashed. */
const BLOCKED_DASH = "1.6 0.8";

const Wire = memo(function Wire({ wire, selected, trace }: { wire: SheetWire; selected: boolean; trace: SheetTrace | null }) {
  const lit = trace?.ids.has(wire.id) ?? false;
  const link = wire.kind === "link";
  const points = wire.points.map((p) => `${p.x},${p.y}`).join(" ");
  const { x, y } = wire.mark;
  const b = 0.9;
  const label = link && wire.pinCount ? `${connectionName(wire.id)} · ${wire.pinCount}` : connectionName(wire.id);
  return (
    <g data-wire={wire.id} data-wire-kind={wire.kind} data-lit={lit || undefined} opacity={fade(trace, lit)}>
      {selected ? (
        <polyline points={points} fill="none" stroke={SCH.shadow} strokeWidth={link ? 1.6 : 1.4} strokeLinejoin="round" strokeLinecap="round" />
      ) : null}
      <polyline points={points} fill="none" stroke={lit ? SCH.brightened : selected ? SELECT : link ? SCH.bus : SCH.wire}
        strokeWidth={link || lit ? BUS : WIRE}
        strokeLinejoin="round" strokeDasharray={wire.blocked ? BLOCKED_DASH : undefined} />
      {wire.patched ? (
        <g role="img" aria-label={`${connectionName(wire.id)} patch connector`} fill={SCH.sheetBackground} stroke={SCH.bus} strokeWidth={STROKE * 1.6}>
          <title>Patch connector</title>
          <rect x={x - 1.5} y={y - b} width={1.3} height={2 * b} />
          <rect x={x + 0.2} y={y - b} width={1.3} height={2 * b} />
          <path d={`M${x - 0.2} ${y} h0.4`} />
        </g>
      ) : null}
      {link ? null : (
        <>
          <rect x={x - b - 0.4} y={y - b} width={2 * b + 0.8} height={2 * b} fill={SCH.sheetBackground} />
          <path d={`M${x - 0.9} ${y - b} h0.6 v${2 * b} h-0.6 M${x + 0.9} ${y - b} h-0.6 v${2 * b} h0.6`}
            fill="none" stroke={SCH.bus} strokeWidth={STROKE * 1.6} />
        </>
      )}
      <Text at={{ x, y: y - b - 0.3 }} fill={SCH.fields} size={TEXT * 0.85} anchor="middle">{label}</Text>
    </g>
  );
});

/** A wire not made yet: a suggested mate, or the one being drawn. */
const Ghost = memo(function Ghost({ points, colour, selected = false }: { points: Point[]; colour: string; selected?: boolean }) {
  return (
    <polyline points={points.map((p) => `${p.x},${p.y}`).join(" ")} fill="none" stroke={colour} strokeWidth={selected ? WIRE * 2.5 : WIRE * 1.5}
      strokeDasharray="0.8 0.5" strokeLinejoin="round" />
  );
});

/** Where the wire being drawn may end. */
const Target = memo(function Target({ at, over }: { at: Point; over: boolean }) {
  return <circle cx={at.x} cy={at.y} r={over ? 1.1 : 0.8} fill={over ? "#16a34a" : "rgba(22, 163, 74, 0.2)"} stroke="#16a34a" strokeWidth={0.25} />;
});

/** KiCad's ERC marker: a small arrow pointing at the item it is about. */
const Marker = memo(function Marker({ at, severity, about }: { at: Point; severity: "error" | "warning"; about: string[] }) {
  const k = 0.7;
  return (
    <path transform={`translate(${at.x} ${at.y}) scale(${k})`}
      d="M0 0 L0.9 -3.1 L1.7 -2.3 L3.4 -4 L4 -3.4 L2.3 -1.7 L3.1 -0.9 Z"
      fill={severity === "error" ? SCH.ercError : SCH.ercWarning}>
      <title>{about.length > 5 ? [...about.slice(0, 5), `+${about.length - 5}`].join("\n") : about.join("\n")}</title>
    </path>
  );
});

/** Where a connection ends whose connector the board has not: on the block's corner, by the connector's name. */
const MissingEnd = memo(function MissingEnd({ name, at }: { name: string; at: Point }) {
  return (
    <g role="img" aria-label={`${name} is missing`}>
      <path d={`M${at.x - PITCH} ${at.y - GRID} V${at.y} H${at.x}`} fill="none" stroke={SCH.ercError} strokeWidth={STROKE} strokeDasharray="0.6 0.4" />
      <Text at={{ x: at.x - PITCH - 0.4, y: at.y + TEXT * 0.35 }} fill={SCH.ercError} anchor="end">{name}</Text>
    </g>
  );
});

/** What a press would take, under the pointer. */
export const HoverMark = memo(function HoverMark({ geometry, id }: { geometry: SheetGeometry; id: string }) {
  const box = geometryItem(geometry, id);
  const pins = geometryPins(geometry, id);
  const line = geometryWire(geometry, id)?.points ?? geometryGhost(geometry, id)?.points;
  return (
    <g pointerEvents="none" opacity={0.55}>
      {box ? <rect x={box.x - 0.5} y={box.y - 0.5} width={box.w + 1} height={box.h + 1} rx={0.4} fill="none" stroke={SELECT} strokeWidth={0.3} /> : null}
      {pins.map((pin) => <PinShadow key={pin.name} pin={pin} />)}
      {line ? <polyline points={line.map((p) => `${p.x},${p.y}`).join(" ")} fill="none" stroke={SCH.shadow} strokeWidth={1.6} strokeLinejoin="round" strokeLinecap="round" /> : null}
    </g>
  );
});

const Worksheet = memo(function Worksheet({ page, title, revision }: { page: SheetGeometry["page"]; title: string; revision: string }) {
  const m = 10;
  const bw = 110;
  const bh = 16;
  const bx = page.x + page.w - m - bw;
  const by = page.y + page.h - m - bh;
  return (
    <g pointerEvents="none">
      <rect x={page.x} y={page.y} width={page.w} height={page.h} fill={SCH.sheetBackground} />
      <rect x={page.x + m} y={page.y + m} width={page.w - 2 * m} height={page.h - 2 * m} fill="none" stroke={SCH.worksheet} strokeWidth={STROKE} />
      <rect x={bx} y={by} width={bw} height={bh} fill="none" stroke={SCH.worksheet} strokeWidth={STROKE} />
      <line x1={bx} y1={by + bh / 2} x2={bx + bw} y2={by + bh / 2} stroke={SCH.worksheet} strokeWidth={STROKE} />
      <Text at={{ x: bx + 1.5, y: by + 5.4 }} fill={SCH.worksheet} size={TEXT * 1.3} weight={500}>{`Title: ${title}`}</Text>
      <Text at={{ x: bx + 1.5, y: by + 13.4 }} fill={SCH.worksheet}>{`System · ${revision}`}</Text>
      <Text at={{ x: bx + bw - 1.5, y: by + 13.4 }} fill={SCH.worksheet} anchor="end">Prism</Text>
    </g>
  );
});

const NONE: ReadonlySet<string> = new Set();

const WiresLayer = memo(function WiresLayer({ ghosts, wires, selected, several, trace }: {
  ghosts: SheetGeometry["ghosts"]; wires: SheetWire[]; selected: string | null; several: ReadonlySet<string>; trace: SheetTrace | null;
}) {
  return (
    <>
      {ghosts.map((ghost) => (
        <g key={ghost.key} data-suggestion={ghost.key} opacity={fade(trace)}>
          <Ghost points={ghost.points} colour={selected === ghost.key ? SELECT : SCH.hidden} selected={selected === ghost.key} />
        </g>
      ))}
      {wires.map((wire) => <Wire key={wire.id} wire={wire} selected={selected === wire.id || several.has(wire.id)} trace={trace} />)}
    </>
  );
});

const BusesLayer = memo(function BusesLayer({ buses, picked, trace }: {
  buses: SheetBus[]; picked: { key: string; pins: ReadonlySet<string> } | null; trace: SheetTrace | null;
}) {
  return (
    <>
      {buses.map((bus) => {
        const key = `${bus.occ}/${bus.conn}`;
        return <Bus key={key} bus={bus} picked={picked?.key === key ? picked.pins : NONE} trace={trace} />;
      })}
    </>
  );
});

const GroupsLayer = memo(function GroupsLayer({ groups, selected, hot, trace }: {
  groups: SheetGroup[]; selected: string | null; hot: string | null; trace: SheetTrace | null;
}) {
  return (
    <>
      {groups.map((group) => (
        <Group key={group.id} group={group} selected={selected === group.id} hot={hot === group.id} trace={trace} />
      ))}
    </>
  );
});

const LabelsLayer = memo(function LabelsLayer({ labels, selected, trace }: {
  labels: SheetLabel[]; selected: string | null; trace: SheetTrace | null;
}) {
  return (
    <>
      {labels.map((label) => <HierLabel key={label.id} label={label} selected={selected === label.id} trace={trace} />)}
    </>
  );
});

const ItemsLayer = memo(function ItemsLayer({ items, selected, several, hot, trace }: {
  items: SheetItem[]; selected: string | null; several: ReadonlySet<string>; hot: string | null; trace: SheetTrace | null;
}) {
  const hotSlash = hot ? hot.indexOf("/") : -1;
  const hotOcc = hotSlash > 0 ? hot!.slice(0, hotSlash) : null;
  const selSlash = selected ? selected.indexOf("/") : -1;
  const selOcc = selSlash > 0 ? selected!.slice(0, selSlash) : null;
  return (
    <>
      {items.map((item) => (
        <Item key={item.id} item={item} selected={selected === item.id || several.has(item.id)}
          hotPin={hotOcc === item.id ? hot : null} selectedPin={selOcc === item.id ? selected : null} trace={trace} />
      ))}
    </>
  );
});

const MarkersLayer = memo(function MarkersLayer({ missing, markers, trace }: {
  missing: SheetGeometry["missing"]; markers: SheetGeometry["markers"]; trace: SheetTrace | null;
}) {
  return (
    <>
      {missing.map((m) => <MissingEnd key={`${m.occ}/${m.conn}`} name={m.conn} at={m.at} />)}
      <g opacity={fade(trace)}>
        {markers.map((marker) => <Marker key={marker.item} at={marker.at} severity={marker.severity} about={marker.about} />)}
      </g>
    </>
  );
});

const TargetsLayer = memo(function TargetsLayer({ targets, hotTarget }: {
  targets: readonly { id: string; at: Point }[]; hotTarget: string | null;
}) {
  return (
    <>
      {targets.map((t) => <Target key={t.id} at={t.at} over={t.id === hotTarget} />)}
    </>
  );
});

interface SheetSvgProps {
  geometry: SheetGeometry;
  title: string;
  revision: string;
  selected: string | null;
  /** Blocks, mates and links selected together. */
  several?: ReadonlySet<string>;
  trace: SheetTrace | null;
  /** The end under the cursor: `occ/conn` or a sub-port id. */
  hot: string | null;
  /** The wire being drawn, and whether it may end where it is. */
  drawing: { points: Point[]; ok: boolean } | null;
  /** Ends the wire being drawn may take. */
  targets: readonly { id: string; at: Point }[];
  /** Pins picked to group: `occ/conn` and pin numbers. */
  picked: { key: string; pins: ReadonlySet<string> } | null;
}

/** Everything on the sheet, in millimetres; the caller wraps it in the camera's transform. */
export const SheetSvg = memo(function SheetSvg({ geometry, title, revision, selected, several = NONE, trace, hot, drawing, targets, picked }: SheetSvgProps) {
  const hotGroup = geometry.groups.length && hot && !hot.includes("/") ? hot : null;
  const hotPin = hot && hot.includes("/") ? hot : null;
  return (
    <g>
      <Worksheet page={geometry.page} title={title} revision={revision} />
      <WiresLayer ghosts={geometry.ghosts} wires={geometry.wires} selected={selected} several={several} trace={trace} />
      <BusesLayer buses={geometry.buses} picked={picked} trace={trace} />
      <GroupsLayer groups={geometry.groups} selected={selected} hot={hotGroup} trace={trace} />
      <LabelsLayer labels={geometry.labels} selected={selected} trace={trace} />
      <ItemsLayer items={geometry.items} selected={selected} several={several} hot={hotPin} trace={trace} />
      <MarkersLayer missing={geometry.missing} markers={geometry.markers} trace={trace} />
      <TargetsLayer targets={targets} hotTarget={drawing !== null ? hot : null} />
      {drawing ? <Ghost points={drawing.points} colour={drawing.ok ? "#16a34a" : SELECT} selected /> : null}
    </g>
  );
});
