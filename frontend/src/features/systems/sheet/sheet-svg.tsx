import type { ReactNode } from "react";

import {
  GRID, PIN_LENGTH, PITCH, TEXT, type Point, type SheetBus, type SheetGeometry, type SheetGroup, type SheetItem, type SheetLabel,
  type SheetPin, type SheetWire,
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
/** Prism's selection blue: a selected pin and picked rows, over KiCad's colours. */
const SELECT = "#2563eb";
const PICKED = "rgba(37, 99, 235, 0.18)";

/** A connector's bus: the trunk, then per row a 45° entry, wire, pin number and net label; members carry their sub-port's colour. */
function Bus({ bus, picked }: { bus: SheetBus; picked: ReadonlySet<string> }) {
  const dir = bus.side === "right" ? 1 : -1;
  const x0 = bus.trunk[1].x;
  return (
    <g data-bus={`${bus.occ}/${bus.conn}`}>
      {bus.entries.map((e) => (picked.has(e.pin) ? (
        <rect key={`pick-${e.pin}`} x={Math.min(x0, e.outer) - 0.4} y={e.y - PITCH / 2 - 0.3}
          width={Math.abs(e.outer - x0) + 0.8} height={PITCH} fill={PICKED} />
      ) : null))}
      <polyline points={bus.trunk.map((p) => `${p.x},${p.y}`).join(" ")} fill="none" stroke={SCH.bus} strokeWidth={BUS}
        strokeLinejoin="round" />
      {bus.entries.map((e) => (
        <g key={e.pin} data-entry={e.pin}>
          {e.colour ? (
            <line x1={x0 - dir * 0.55} y1={e.y - GRID / 2} x2={x0 - dir * 0.55} y2={e.y + GRID / 2} stroke={e.colour} strokeWidth={0.55} />
          ) : null}
          <line x1={e.entry[0].x} y1={e.entry[0].y} x2={e.entry[1].x} y2={e.entry[1].y} stroke={SCH.bus} strokeWidth={STROKE * 1.5} />
          <line x1={e.entry[1].x} y1={e.y} x2={e.labelAt.x - dir * 0.3} y2={e.y} stroke={SCH.wire} strokeWidth={WIRE} />
          <Text at={{ x: e.labelAt.x, y: e.y - 0.3 }} fill={e.colour ?? SCH.labelLocal} weight={e.colour ? 500 : 400}
            anchor={dir > 0 ? "start" : "end"}>
            {e.label}
          </Text>
          <Text at={{ x: e.entry[1].x + dir * 0.3, y: e.y + TEXT * 0.85 }} fill={SCH.pinNumber} size={TEXT * 0.65}
            anchor={dir > 0 ? "start" : "end"}>
            {e.pin}
          </Text>
        </g>
      ))}
    </g>
  );
}

/**
 * A sub-port: KiCad's global label (square at the wire, pointed where links leave) outlined in
 * its colour, the pin count on its wire like a pin number. Open, a column beside the net labels
 * with a dashed tick and dot on each member; folded, a 45° entry off the trunk.
 */
function Group({ group, selected, hot }: { group: SheetGroup; selected: boolean; hot: boolean }) {
  const dir = group.side === "right" ? 1 : -1;
  const n = 0.95;
  const { y } = group.at;
  const [x0, x1] = [group.at.x, group.tip.x];
  const d = `M${x0} ${y - n} H${x1 - dir * n} L${x1} ${y} L${x1 - dir * n} ${y + n} H${x0} Z`;
  const c = group.column;
  return (
    <g data-group={group.id}>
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

function Pin({ pin, isSheet, hot, selected }: { pin: SheetPin; isSheet: boolean; hot: boolean; selected: boolean }) {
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
      <line x1={edge} y1={y} x2={pin.end.x} y2={y} stroke={selected ? SELECT : SCH.pin} strokeWidth={selected ? STROKE * 2.4 : STROKE} />
      <Text at={{ x: edge - dir * 0.6, y: y + TEXT * 0.35 }} fill={selected ? SELECT : SCH.pinName} weight={selected ? 600 : 400}
        anchor={pin.side === "right" ? "end" : "start"}>
        {pin.name}
      </Text>
      <Text at={{ x: (edge + pin.end.x) / 2, y: y - 0.35 }} fill={SCH.pinNumber} size={TEXT * 0.8} anchor="middle">
        {pin.number}
      </Text>
      {hot ? <circle cx={pin.end.x} cy={y} r={0.5} fill="none" stroke={SCH.wire} strokeWidth={STROKE} /> : null}
    </g>
  );
}

/** The selection band of one connector pin and its name. */
function PinShadow({ pin }: { pin: SheetPin }) {
  const reach = PIN_LENGTH + pin.name.length * 0.8 + 1.4;
  const left = pin.side === "right" ? pin.end.x - reach : pin.end.x;
  return <rect x={left - 0.3} y={pin.end.y - GRID / 2 - 0.25} width={reach + 0.6} height={GRID + 0.5} fill="rgba(37, 99, 235, 0.14)"
    stroke={SELECT} strokeWidth={0.12} rx={0.4} />;
}

function Item({ item, selected, hotPin, selectedPin }: {
  item: SheetItem; selected: boolean; hotPin: string | null; selectedPin: string | null;
}) {
  const isSheet = item.kind === "sheet";
  return (
    <g data-item={item.id} role="group" aria-label={item.name}>
      {selected ? <Shadow x={item.x} y={item.y} w={item.w} h={item.h} /> : null}
      <rect x={item.x} y={item.y} width={item.w} height={item.h}
        fill={isSheet ? SCH.sheetBackground : SCH.componentBody}
        stroke={isSheet ? SCH.sheet : SCH.componentOutline} strokeWidth={isSheet ? STROKE * 2 : STROKE * 1.5} />
      <Text at={{ x: item.x, y: item.y - 0.8 }} fill={isSheet ? SCH.sheetName : SCH.reference} weight={500}>{item.name}</Text>
      <Text at={{ x: item.x, y: item.y + item.h + TEXT + 0.4 }} fill={isSheet ? SCH.sheetFilename : SCH.value} size={TEXT * 0.85}>
        {item.value}
      </Text>
      {item.pins.map((pin) => (
        <g key={pin.conn} role="img" aria-label={`${item.name} ${pin.conn}`}>
          {selectedPin === `${pin.occ}/${pin.conn}` ? <PinShadow pin={pin} /> : null}
          <Pin pin={pin} isSheet={isSheet} hot={hotPin === `${pin.occ}/${pin.conn}`} selected={selectedPin === `${pin.occ}/${pin.conn}`} />
        </g>
      ))}
    </g>
  );
}

/** A wire with no path round the bodies (S3): drawn on its lane, dashed. */
const BLOCKED_DASH = "1.6 0.8";
const LOGICAL_UNALLOCATED_DASH = "1.2 0.7";
const LOGICAL_PARTIAL_DASH = "2.0 0.6 0.5 0.6";
const ALLOC_DOT: Record<"unallocated" | "partial" | "routed", string> = {
  unallocated: "#d97706",
  partial: "#2563eb",
  routed: "#16a34a",
};

type RenderWire = Pick<SheetWire, "points" | "mark" | "blocked"> & {
  id?: string;
  kind?: string;
  pinCount?: number;
  allocationStatus?: "unallocated" | "partial" | "routed";
  signalClass?: string | null;
};

function Wire({ wire, selected, ghost = false }: { wire: RenderWire; selected: boolean; ghost?: boolean }) {
  const isLogical = wire.kind === "logical";
  const colour = ghost ? SCH.hidden : isLogical ? SCH.bus : SCH.wire;
  const strokeWidth = isLogical && !ghost ? WIRE * 1.45 : WIRE;
  const dash = ghost
    ? "0.8 0.5"
    : wire.blocked
      ? BLOCKED_DASH
      : isLogical
        ? (wire.allocationStatus === "routed"
          ? undefined
          : wire.allocationStatus === "partial"
            ? LOGICAL_PARTIAL_DASH
            : LOGICAL_UNALLOCATED_DASH)
        : undefined;
  const points = wire.points.map((p) => `${p.x},${p.y}`).join(" ");
  const { x, y } = wire.mark;
  const b = 0.9;
  const badgeLabel = isLogical && wire.id
    ? `${wire.signalClass ? wire.signalClass : wire.id}${wire.pinCount ? ` · ${wire.pinCount}p` : ""}`
    : null;
  const pillW = badgeLabel ? Math.max(5.5, badgeLabel.length * 0.68 + 2.6) : 0;
  const pillH = 2.0;
  const dotColour = ALLOC_DOT[wire.allocationStatus ?? "unallocated"];
  return (
    <g data-wire={wire.id} data-wire-kind={wire.kind}>
      {selected ? (
        <polyline points={points} fill="none" stroke={SCH.shadow} strokeWidth={1.6} strokeLinejoin="round" strokeLinecap="round" />
      ) : null}
      <polyline points={points} fill="none" stroke={colour} strokeWidth={strokeWidth} strokeLinejoin="round"
        strokeDasharray={dash} />
      {wire.id !== undefined && isLogical && badgeLabel ? (
        <g data-logical-badge={wire.id}>
          <rect x={x - pillW / 2} y={y - pillH / 2} width={pillW} height={pillH} rx={pillH / 2}
            fill={SCH.sheetBackground} stroke={selected ? SELECT : SCH.bus} strokeWidth={selected ? 0.24 : STROKE * 1.2} />
          <circle cx={x - pillW / 2 + 1.05} cy={y} r={0.42} fill={dotColour} />
          <Text at={{ x: x + 0.45, y: y + TEXT * 0.28 }} fill={SCH.bus} size={TEXT * 0.78} weight={500} anchor="middle">
            {badgeLabel}
          </Text>
        </g>
      ) : wire.id !== undefined ? (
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

/** The resize grip on the selected harness block or package sheet: two short diagonals in its corner. */
function Grip({ geometry, selected }: { geometry: SheetGeometry; selected: string | null }) {
  const box = geometry.blocks.find((b) => b.id === selected) ?? geometry.items.find((i) => i.id === selected && i.kind === "sheet");
  if (!box) return null;
  const [x, y] = [box.x + box.w, box.y + box.h];
  return (
    <path data-resize={box.id} d={`M${x - 1.6} ${y - 0.3} L${x - 0.3} ${y - 1.6} M${x - 0.9} ${y - 0.3} L${x - 0.3} ${y - 0.9}`}
      stroke={SELECT} strokeWidth={STROKE * 1.5} strokeLinecap="round" pointerEvents="none" />
  );
}

export interface SheetSvgProps {
  geometry: SheetGeometry;
  title: string;
  revision: string;
  selected: string | null;
  hotPin: string | null;
  /** The sub-port branch under the cursor or held while drawing a logical link. */
  hotGroup: string | null;
  /** Whether resize grips show. */
  editable: boolean;
  /** The wire being drawn with the Mate or Link tool. */
  drawing: Point[] | null;
  /** Pins picked in the Select tool to group: `occ/conn` and pin numbers. */
  picked: { key: string; pins: ReadonlySet<string> } | null;
}

const NONE: ReadonlySet<string> = new Set();

/** Everything on the sheet, in millimetres; the caller wraps it in the camera's transform. */
export function SheetSvg({ geometry, title, revision, selected, hotPin, hotGroup, editable, drawing, picked }: SheetSvgProps) {
  return (
    <g>
      <Worksheet page={geometry.page} title={title} revision={revision} />
      {geometry.ghosts.map((ghost) => (
        <g key={ghost.key} data-suggestion={ghost.key}>
          <Wire wire={ghost} selected={selected === ghost.key} ghost />
        </g>
      ))}
      {geometry.wires.map((wire) => <Wire key={wire.id} wire={wire} selected={selected === wire.id} />)}
      {geometry.buses.map((bus) => {
        const key = `${bus.occ}/${bus.conn}`;
        return <Bus key={key} bus={bus} picked={picked?.key === key ? picked.pins : NONE} />;
      })}
      {geometry.groups.map((group) => (
        <Group key={group.id} group={group} selected={selected === group.id} hot={hotGroup === group.id} />
      ))}
      {geometry.labels.map((label) => <HierLabel key={label.id} label={label} selected={selected === label.id} />)}
      {geometry.items.map((item) => (
        <Item key={item.id} item={item} selected={selected === item.id} hotPin={hotPin} selectedPin={selected} />
      ))}
      {editable ? <Grip geometry={geometry} selected={selected} /> : null}
      {geometry.markers.map((marker) => <Marker key={`${marker.item}`} at={marker.at} severity={marker.severity} />)}
      {drawing ? <Wire wire={{ points: drawing, mark: drawing[0] }} selected={false} ghost /> : null}
    </g>
  );
}

