import type { ReactNode } from "react";

import {
  GRID, PIN_LENGTH, TEXT, type Point, type SheetBus, type SheetGeometry, type SheetGroup, type SheetItem, type SheetLabel,
  type SheetCable, type SheetPin, type SheetWire,
} from "./geometry";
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

/** An unfolded connector: the bus, a 45° entry, wire and net label per pin; picked entries are shaded. */
function Bus({ bus, picked }: { bus: SheetBus; picked: ReadonlySet<string> }) {
  const dir = bus.side === "right" ? 1 : -1;
  return (
    <g data-bus={`${bus.occ}/${bus.conn}`}>
      {bus.entries.map((e) => (picked.has(e.pin) ? (
        <rect key={`shade-${e.pin}`} x={Math.min(e.entry[0].x, e.outer) - 0.3} y={e.y - GRID / 2}
          width={Math.abs(e.outer - e.entry[0].x) + 0.6} height={GRID} fill={SCH.shadow} />
      ) : null))}
      <polyline points={bus.trunk.map((p) => `${p.x},${p.y}`).join(" ")} fill="none" stroke={SCH.bus} strokeWidth={BUS}
        strokeLinejoin="round" />
      {bus.entries.map((e) => (
        <g key={e.pin}>
          <line x1={e.entry[0].x} y1={e.entry[0].y} x2={e.entry[1].x} y2={e.entry[1].y} stroke={SCH.bus} strokeWidth={STROKE * 1.5} />
          <line x1={e.entry[1].x} y1={e.y} x2={e.labelAt.x - dir * 0.3} y2={e.y} stroke={SCH.wire} strokeWidth={WIRE} />
          <Text at={{ x: e.labelAt.x, y: e.y - 0.3 }} fill={SCH.labelLocal} anchor={dir > 0 ? "start" : "end"}>{e.label}</Text>
          <Text at={{ x: e.entry[1].x + dir * 0.3, y: e.y + TEXT * 0.85 }} fill={SCH.pinNumber} size={TEXT * 0.65}
            anchor={dir > 0 ? "start" : "end"}>
            {e.pin}
          </Text>
        </g>
      ))}
    </g>
  );
}

/** A sub-port branch: a bus bracket over its entries and the group label `NAME{NET …}`. */
function Group({ group, selected }: { group: SheetGroup; selected: boolean }) {
  const dir = group.side === "right" ? 1 : -1;
  const back = -dir * GRID;
  return (
    <g data-group={group.id}>
      {selected ? (
        <rect x={Math.min(group.x + back, group.outer) - 0.4} y={group.top - GRID} width={Math.abs(group.outer - group.x - back) + 0.8}
          height={group.bottom - group.top + 2 * GRID} fill={SCH.shadow} rx={0.3} />
      ) : null}
      <line x1={group.x} y1={group.top} x2={group.x} y2={group.bottom} stroke={SCH.bus} strokeWidth={BUS} />
      {group.ticks.map((y) => (
        <line key={y} x1={group.x + back} y1={y} x2={group.x} y2={y} stroke={SCH.bus} strokeWidth={BUS} />
      ))}
      <Text at={group.labelAt} fill={SCH.labelLocal} anchor={dir > 0 ? "start" : "end"}>{group.label}</Text>
    </g>
  );
}

/** An export: KiCad's hierarchical label, a pointed box with the export name beside it. */
function HierLabel({ label, selected }: { label: SheetLabel; selected: boolean }) {
  const dir = label.side === "right" ? 1 : -1;
  const { x, y } = label.at;
  const s = 0.635;
  const d = `M${x} ${y} l${dir * s} ${-s} h${dir * 2 * s} v${2 * s} h${-dir * 2 * s} z`;
  return (
    <g data-label={label.id}>
      {selected ? (
        <rect x={Math.min(x, x + dir * label.w) - 0.4} y={y - GRID} width={label.w + 0.8} height={2 * GRID} fill={SCH.shadow} rx={0.3} />
      ) : null}
      <path d={d} fill="none" stroke={SCH.labelHier} strokeWidth={STROKE} />
      <Text at={{ x: x + dir * 2.4, y: y + TEXT * 0.35 }} fill={SCH.labelHier} anchor={dir > 0 ? "start" : "end"}>{label.name}</Text>
    </g>
  );
}

function Pin({ pin, isSheet, hot }: { pin: SheetPin; isSheet: boolean; hot: boolean }) {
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
        <path d={d} fill="none" stroke={SCH.labelHier} strokeWidth={STROKE} />
        <Text at={{ x: edge - dir * 3.3, y: y + TEXT * 0.35 }} fill={SCH.labelHier} anchor={pin.side === "right" ? "end" : "start"}>
          {pin.name}
        </Text>
        {hot ? <circle cx={pin.end.x} cy={y} r={0.5} fill="none" stroke={SCH.wire} strokeWidth={STROKE} /> : null}
      </g>
    );
  }
  return (
    <g>
      <line x1={edge} y1={y} x2={pin.end.x} y2={y} stroke={SCH.pin} strokeWidth={STROKE} />
      <Text at={{ x: edge - dir * 0.6, y: y + TEXT * 0.35 }} fill={SCH.pinName} anchor={pin.side === "right" ? "end" : "start"}>
        {pin.name}
      </Text>
      <Text at={{ x: (edge + pin.end.x) / 2, y: y - 0.35 }} fill={SCH.pinNumber} size={TEXT * 0.8} anchor="middle">
        {pin.number}
      </Text>
      {hot ? <circle cx={pin.end.x} cy={y} r={0.5} fill="none" stroke={SCH.wire} strokeWidth={STROKE} /> : null}
    </g>
  );
}

/** The selection shadow of one connector pin and its name. */
function PinShadow({ pin }: { pin: SheetPin }) {
  const reach = PIN_LENGTH + pin.name.length * 0.8 + 1;
  const left = pin.side === "right" ? pin.end.x - reach : pin.end.x;
  return <rect x={left - 0.3} y={pin.end.y - GRID / 2 - 0.2} width={reach + 0.6} height={GRID + 0.4} fill={SCH.shadow} rx={0.3} />;
}

function Item({ item, selected, hotPin, selectedPin }: {
  item: SheetItem; selected: boolean; hotPin: string | null; selectedPin: string | null;
}) {
  const isSheet = item.kind === "sheet";
  return (
    <g data-item={item.id}>
      {selected ? <Shadow x={item.x} y={item.y} w={item.w} h={item.h} /> : null}
      <rect x={item.x} y={item.y} width={item.w} height={item.h}
        fill={isSheet ? SCH.sheetBackground : SCH.componentBody}
        stroke={isSheet ? SCH.sheet : SCH.componentOutline} strokeWidth={isSheet ? STROKE * 2 : STROKE * 1.5} />
      <Text at={{ x: item.x, y: item.y - 0.8 }} fill={isSheet ? SCH.sheetName : SCH.reference} weight={500}>{item.name}</Text>
      <Text at={{ x: item.x, y: item.y + item.h + TEXT + 0.4 }} fill={isSheet ? SCH.sheetFilename : SCH.value} size={TEXT * 0.85}>
        {item.value}
      </Text>
      {item.pins.map((pin) => (
        <g key={pin.conn}>
          {selectedPin === `${pin.occ}/${pin.conn}` ? <PinShadow pin={pin} /> : null}
          <Pin pin={pin} isSheet={isSheet} hot={hotPin === `${pin.occ}/${pin.conn}`} />
        </g>
      ))}
    </g>
  );
}

/** A b2b connection: the wire, the mate mark (two facing brackets) and its id. */
function Wire({ wire, selected, ghost = false }: { wire: Pick<SheetWire, "points" | "mark"> & { id?: string }; selected: boolean; ghost?: boolean }) {
  const colour = ghost ? SCH.hidden : SCH.wire;
  const points = wire.points.map((p) => `${p.x},${p.y}`).join(" ");
  const { x, y } = wire.mark;
  const b = 0.9;
  return (
    <g data-wire={wire.id}>
      {selected ? (
        <polyline points={points} fill="none" stroke={SCH.shadow} strokeWidth={1.4} strokeLinejoin="round" strokeLinecap="round" />
      ) : null}
      <polyline points={points} fill="none" stroke={colour} strokeWidth={WIRE} strokeLinejoin="round"
        strokeDasharray={ghost ? "0.8 0.5" : undefined} />
      {wire.id !== undefined ? (
        <>
          <rect x={x - b - 0.4} y={y - b} width={2 * b + 0.8} height={2 * b} fill={SCH.sheetBackground} />
          <path d={`M${x - 0.9} ${y - b} h0.6 v${2 * b} h-0.6 M${x + 0.9} ${y - b} h-0.6 v${2 * b} h0.6`}
            fill="none" stroke={ghost ? SCH.hidden : SCH.bus} strokeWidth={STROKE * 1.6} />
          <Text at={{ x, y: y - b - 0.6 }} fill={ghost ? SCH.hidden : SCH.fields} size={TEXT * 0.85} anchor="middle">{wire.id}</Text>
        </>
      ) : null}
    </g>
  );
}

/** A harness: a thick cable from each end's connector to its name mark. */
function Cable({ cable, selected }: { cable: SheetCable; selected: boolean }) {
  const { x, y } = cable.mark;
  return (
    <g data-cable={cable.id}>
      {cable.legs.map((leg, i) => {
        const points = leg.map((p) => `${p.x},${p.y}`).join(" ");
        return (
          <g key={i}>
            {selected ? <polyline points={points} fill="none" stroke={SCH.shadow} strokeWidth={2} strokeLinejoin="round" /> : null}
            <polyline points={points} fill="none" stroke={SCH.bus} strokeWidth={BUS} strokeLinejoin="round" />
          </g>
        );
      })}
      <circle cx={x} cy={y} r={1.1} fill={SCH.sheetBackground} stroke={SCH.bus} strokeWidth={STROKE * 2} />
      <Text at={{ x: x + 1.8, y: y - 1.4 }} fill={SCH.fields} size={TEXT}>{cable.name}</Text>
    </g>
  );
}

/** KiCad's ERC marker: a small arrow pointing at the item it is about. */
function Marker({ at, severity }: { at: Point; severity: "error" | "warning" }) {
  const k = 0.7;
  return (
    <path transform={`translate(${at.x} ${at.y}) scale(${k})`}
      d="M0 0 L0.9 -3.1 L1.7 -2.3 L3.4 -4 L4 -3.4 L2.3 -1.7 L3.1 -0.9 Z"
      fill={severity === "error" ? SCH.ercError : SCH.ercWarning} />
  );
}

function Worksheet({ page, title, revision }: { page: { w: number; h: number }; title: string; revision: string }) {
  const m = 10;
  const bw = 110;
  const bh = 16;
  const bx = page.w - m - bw;
  const by = page.h - m - bh;
  return (
    <g pointerEvents="none">
      <rect x={0} y={0} width={page.w} height={page.h} fill={SCH.sheetBackground} />
      <rect x={m} y={m} width={page.w - 2 * m} height={page.h - 2 * m} fill="none" stroke={SCH.worksheet} strokeWidth={STROKE} />
      <rect x={bx} y={by} width={bw} height={bh} fill="none" stroke={SCH.worksheet} strokeWidth={STROKE} />
      <line x1={bx} y1={by + bh / 2} x2={bx + bw} y2={by + bh / 2} stroke={SCH.worksheet} strokeWidth={STROKE} />
      <Text at={{ x: bx + 1.5, y: by + 5.4 }} fill={SCH.worksheet} size={TEXT * 1.3} weight={500}>{`Title: ${title}`}</Text>
      <Text at={{ x: bx + 1.5, y: by + 13.4 }} fill={SCH.worksheet}>{`System · ${revision}`}</Text>
      <Text at={{ x: bx + bw - 1.5, y: by + 13.4 }} fill={SCH.worksheet} anchor="end">Prism</Text>
    </g>
  );
}

export interface SheetSvgProps {
  geometry: SheetGeometry;
  title: string;
  revision: string;
  selected: string | null;
  hotPin: string | null;
  /** The wire being drawn with the Mate tool. */
  drawing: Point[] | null;
  /** Entries picked with the Group tool: `occ/conn` and pin numbers. */
  picked: { key: string; pins: ReadonlySet<string> } | null;
}

const NONE: ReadonlySet<string> = new Set();

/** Everything on the sheet, in millimetres; the caller wraps it in the camera's transform. */
export function SheetSvg({ geometry, title, revision, selected, hotPin, drawing, picked }: SheetSvgProps) {
  return (
    <g>
      <Worksheet page={geometry.page} title={title} revision={revision} />
      {geometry.ghosts.map((ghost) => (
        <g key={ghost.key} data-suggestion={ghost.key}>
          <Wire wire={ghost} selected={selected === ghost.key} ghost />
        </g>
      ))}
      {geometry.wires.map((wire) => <Wire key={wire.id} wire={wire} selected={selected === wire.id} />)}
      {geometry.cables.map((cable) => <Cable key={cable.id} cable={cable} selected={selected === cable.id} />)}
      {geometry.buses.map((bus) => {
        const key = `${bus.occ}/${bus.conn}`;
        return <Bus key={key} bus={bus} picked={picked?.key === key ? picked.pins : NONE} />;
      })}
      {geometry.groups.map((group) => <Group key={group.id} group={group} selected={selected === group.id} />)}
      {geometry.labels.map((label) => <HierLabel key={label.id} label={label} selected={selected === label.id} />)}
      {geometry.items.map((item) => (
        <Item key={item.id} item={item} selected={selected === item.id} hotPin={hotPin} selectedPin={selected} />
      ))}
      {geometry.markers.map((marker) => <Marker key={`${marker.item}`} at={marker.at} severity={marker.severity} />)}
      {drawing ? <Wire wire={{ points: drawing, mark: drawing[0] }} selected={false} ghost /> : null}
    </g>
  );
}

