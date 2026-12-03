import type { ReactNode } from "react";

import { PIN_LENGTH, TEXT, type Point, type SheetGeometry, type SheetItem, type SheetPin, type SheetWire } from "./geometry";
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

function Item({ item, selected, hotPin }: { item: SheetItem; selected: boolean; hotPin: string | null }) {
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
        <Pin key={pin.conn} pin={pin} isSheet={isSheet} hot={hotPin === `${pin.occ}/${pin.conn}`} />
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
}

/** Everything on the sheet, in millimetres; the caller wraps it in the camera's transform. */
export function SheetSvg({ geometry, title, revision, selected, hotPin, drawing }: SheetSvgProps) {
  return (
    <g>
      <Worksheet page={geometry.page} title={title} revision={revision} />
      {geometry.wires.map((wire) => <Wire key={wire.id} wire={wire} selected={selected === wire.id} />)}
      {geometry.items.map((item) => <Item key={item.id} item={item} selected={selected === item.id} hotPin={hotPin} />)}
      {geometry.markers.map((marker) => <Marker key={`${marker.item}`} at={marker.at} severity={marker.severity} />)}
      {drawing ? <Wire wire={{ points: drawing, mark: drawing[0] }} selected={false} ghost /> : null}
    </g>
  );
}

