import { memo, type ReactNode } from "react";

import {
  FRAME, GRID, NAME, PIN_LENGTH, PIN_NAME, PITCH, TEXT, TITLE, geometryGhost, geometryItem, geometryPins, geometryWire, textWidth, wireText,
  type Point, type SheetBus, type SheetGeometry, type SheetGroup, type SheetItem, type SheetLabel, type SheetPin, type SheetWire,
} from "./geometry";
import { connectionName } from "../api";
import type { SheetTrace } from "../trace";
import { SCH } from "./theme";
import "./fonts/kicad-stroke.css";

export const FONT = '"KiCad Stroke", "Inter Variable", sans-serif';
const STROKE = 0.1524;
const OUTLINE = 0.26;
const WIRE = 0.26;
const LINK = 0.46;
/** From the middle of a line of text down to its baseline, as a part of its size. */
const MIDDLE = 0.32;

/** Text at ten times its size, drawn back down: browsers space letters this small too far apart. */
function Text({ at, children, fill, size = TEXT, anchor = "start", weight = 400 }: {
  at: Point; children: ReactNode; fill: string; size?: number; anchor?: "start" | "middle" | "end"; weight?: number;
}) {
  return (
    <text transform={`translate(${at.x} ${at.y}) scale(0.1)`} fill={fill} fontSize={size * 10} fontWeight={weight} textAnchor={anchor} fontFamily={FONT}
      style={{ userSelect: "none" }}>
      {children}
    </text>
  );
}

/** Picked rows of a connector. */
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
      <polyline opacity={fade(trace, trace?.connectors.has(`${bus.occ}/${bus.conn}`))} points={bus.trunk.map((p) => `${p.x},${p.y}`).join(" ")} fill="none" stroke={SCH.link} strokeWidth={LINK}
        strokeLinejoin="round" />
      {bus.entries.map((e) => {
        const lit = trace?.pins.has(`${bus.occ}/${bus.conn}/${e.pin}`) ?? false;
        return (
        <g key={e.pin} data-entry={e.pin} opacity={fade(trace, lit)}>
          {e.colour ? (
            <line x1={x0 - dir * 0.55} y1={e.y - GRID / 2} x2={x0 - dir * 0.55} y2={e.y + GRID / 2} stroke={e.colour} strokeWidth={0.55} />
          ) : null}
          <line x1={e.entry[0].x} y1={e.entry[0].y} x2={e.entry[1].x} y2={e.entry[1].y} stroke={SCH.link} strokeWidth={WIRE} />
          <line x1={e.entry[1].x} y1={e.y} x2={e.labelAt.x - dir * 0.3} y2={e.y} stroke={lit ? SCH.brightened : SCH.wire} strokeWidth={lit ? WIRE * 2 : WIRE} />
          <Text at={{ x: e.labelAt.x, y: e.y + TEXT * MIDDLE }} fill={lit ? SCH.brightened : e.colour ?? SCH.pinName} weight={e.colour ? 500 : 400}
            anchor={dir > 0 ? "start" : "end"}>
            {e.label}
          </Text>
          <Text at={{ x: (e.entry[1].x + e.labelAt.x) / 2, y: e.y - 0.35 }} fill={SCH.pinNumber} size={0.95} anchor="middle">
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
        <polyline points={group.stub.map((p) => `${p.x},${p.y}`).join(" ")} fill="none" stroke={SCH.link} strokeWidth={LINK * 0.65}
          strokeLinejoin="round" />
      ) : null}
      {selected ? <rect x={Math.min(x0, x1) - 0.5} y={y - n - 0.5} width={group.w + 1} height={2 * n + 1} fill={SCH.halo} rx={0.3} /> : null}
      <path d={d} fill={SCH.paper} stroke={group.colour} strokeWidth={selected ? 0.3 : 0.2} strokeLinejoin="round" />
      <Text at={{ x: x0 + dir * 0.7, y: y + TEXT * MIDDLE }} fill={group.colour} size={Math.min(TEXT, (group.w - 1.9) / textWidth(group.name, 1, false))} weight={500} anchor={dir > 0 ? "start" : "end"}>{group.name}</Text>
      <Text at={{ x: x0 - dir * 1.4, y: y - 0.45 }} fill={SCH.pinNumber} size={0.95} anchor="middle">{group.count}</Text>
      {hot ? <circle cx={group.tip.x} cy={y} r={0.55} fill="none" stroke={SCH.link} strokeWidth={STROKE * 1.4} /> : null}
    </g>
  );
});

/** An export: a tag pointing at its pin, with the name in it. Links leave its far end. */
const HierLabel = memo(function HierLabel({ label, selected, trace }: { label: SheetLabel; selected: boolean; trace: SheetTrace | null }) {
  const lit = trace?.connectors.has(`${label.end.occ}/${label.end.conn}`);
  const dir = label.side === "right" ? 1 : -1;
  const { x, y } = label.at;
  const n = 0.95;
  const size = Math.min(TEXT, (label.w - 2) / textWidth(label.name, 1, false));
  return (
    <g data-label={label.id} opacity={fade(trace, lit)}>
      {selected ? (
        <rect x={Math.min(x, x + dir * label.w) - 0.5} y={y - n - 0.5} width={label.w + 1} height={2 * n + 1} fill={SCH.halo} rx={0.3} />
      ) : null}
      <path d={`M${x} ${y} l${dir * n} ${-n} H${x + dir * label.w} v${2 * n} H${x + dir * n} Z`} fill={SCH.labelBody} stroke={SCH.label}
        strokeWidth={0.2} strokeLinejoin="round" />
      <Text at={{ x: x + dir * 1.4, y: y + size * MIDDLE }} fill={SCH.label} size={size} weight={500} anchor={dir > 0 ? "start" : "end"}>{label.name}</Text>
    </g>
  );
});

const Pin = memo(function Pin({ pin, isSheet, size, hot, selected, lit }: {
  pin: SheetPin; isSheet: boolean; size: number; hot: boolean; selected: boolean; lit: boolean;
}) {
  const dir = pin.side === "right" ? 1 : -1;
  const edge = isSheet ? pin.end.x : pin.end.x - dir * PIN_LENGTH;
  const y = pin.end.y;
  const anchor = pin.side === "right" ? "end" : "start";
  const colour = lit ? SCH.brightened : selected ? SCH.select : null;
  const weight = selected || pin.used ? 600 : 400;
  const ring = hot ? <circle cx={pin.end.x} cy={y} r={0.5} fill="none" stroke={SCH.wire} strokeWidth={STROKE} /> : null;
  if (isSheet) {
    // A hierarchical sheet pin: KiCad's pentagon on the sheet edge, its name inside.
    const s = 0.7;
    return (
      <g>
        <path d={`M${edge} ${y - s} h${-dir * 2 * s} l${-dir * s} ${s} l${dir * s} ${s} h${dir * 2 * s} z`} fill={pin.used ? SCH.labelBody : "none"}
          stroke={colour ?? (pin.used ? SCH.label : SCH.idle)} strokeWidth={colour ? STROKE * 2 : 0.18} strokeLinejoin="round" />
        <Text at={{ x: edge - dir * 2.8, y: y + size * MIDDLE }} fill={colour ?? (pin.used ? SCH.label : SCH.idleName)} size={size} weight={weight} anchor={anchor}>
          {pin.name}
        </Text>
        {ring}
      </g>
    );
  }
  // Nothing on it: a thin line with an open end.
  const open = !pin.used && !colour;
  return (
    <g>
      <line x1={edge} y1={y} x2={open ? pin.end.x - dir * 0.5 : pin.end.x} y2={y} stroke={colour ?? (open ? SCH.idle : SCH.outline)}
        strokeWidth={colour ? STROKE * 2.4 : open ? 0.16 : WIRE} />
      {open ? <circle cx={pin.end.x - dir * 0.25} cy={y} r={0.25} fill="none" stroke={SCH.idle} strokeWidth={0.14} /> : null}
      <Text at={{ x: edge - dir * 0.8, y: y + size * MIDDLE }} fill={colour ?? (pin.used ? SCH.pinName : SCH.idleName)} size={size} weight={weight} anchor={anchor}>
        {pin.name}
      </Text>
      <Text at={{ x: (edge + pin.end.x) / 2, y: y - 0.42 }} fill={open ? SCH.idle : SCH.pinNumber} size={1} anchor="middle">
        {pin.number}
      </Text>
      {ring}
    </g>
  );
});

/** The selection band of one connector pin and its name. */
function PinShadow({ pin }: { pin: SheetPin }) {
  const reach = PIN_LENGTH + textWidth(pin.name, PIN_NAME) + 1.4;
  const left = pin.side === "right" ? pin.end.x - reach : pin.end.x;
  return <rect x={left - 0.3} y={pin.end.y - GRID / 2 - 0.25} width={reach + 0.6} height={GRID + 0.5} fill="rgba(37, 99, 235, 0.14)"
    stroke={SCH.select} strokeWidth={0.12} rx={0.4} />;
}

/** The size of a block's pin names: smaller where two in a row would meet. */
function pinSize(item: SheetItem): number {
  const widest = (side: SheetPin["side"]) => item.pins.reduce((most, p) => (p.side === side ? Math.max(most, textWidth(p.name, 1)) : most), 0);
  const words = widest("left") + widest("right");
  return words ? Math.min(PIN_NAME, (item.w - (item.kind === "sheet" ? 6.6 : 2.6)) / words) : PIN_NAME;
}

const Item = memo(function Item({ item, selected, hotPin, selectedPin, trace }: {
  item: SheetItem; selected: boolean; hotPin: string | null; selectedPin: string | null; trace: SheetTrace | null;
}) {
  const isSheet = item.kind === "sheet";
  const size = pinSize(item);
  return (
    <g data-item={item.id} role="group" aria-label={item.name} opacity={fade(trace, trace?.ids.has(item.id))}>
      <rect x={item.x} y={item.y} width={item.w} height={item.h} fill={isSheet ? SCH.sheetBody : SCH.componentBody}
        stroke={SCH.outline} strokeWidth={isSheet ? 0.38 : OUTLINE} />
      {selected ? (
        <rect x={item.x - 0.25} y={item.y - 0.25} width={item.w + 0.5} height={item.h + 0.5} rx={0.25} fill="none" stroke={SCH.select} strokeWidth={0.3} />
      ) : null}
      <Text at={{ x: item.x, y: item.y - 0.95 }} fill={SCH.name} size={NAME} weight={600}>{item.name}</Text>
      <Text at={{ x: item.x, y: item.y + item.h + 1.95 }} fill={SCH.value} size={1.2}>{item.value}</Text>
      {item.pins.map((pin) => {
        const key = `${pin.occ}/${pin.conn}`;
        return (
          <g key={pin.name} role="img" aria-label={`${item.name} ${pin.name}`}>
            {selectedPin === key ? <PinShadow pin={pin} /> : null}
            <Pin pin={pin} isSheet={isSheet} size={size} hot={hotPin === key} selected={selectedPin === key}
              lit={trace?.connectors.has(key) ?? false} />
          </g>
        );
      })}
    </g>
  );
});

/** A link no harness carries yet, and a wire with no path round the bodies, drawn through one. */
const LOOSE_DASH = "1.5 0.8";
const BLOCKED_DASH = "0.05 0.9";

const Wire = memo(function Wire({ wire, loose, selected, trace }: { wire: SheetWire; loose: boolean; selected: boolean; trace: SheetTrace | null }) {
  const lit = trace?.ids.has(wire.id) ?? false;
  const link = wire.kind === "link";
  const points = wire.points.map((p) => `${p.x},${p.y}`).join(" ");
  const { x, y } = wire.mark;
  const b = 0.8;
  const text = wireText(wire);
  const from = x - text.width / 2;
  return (
    <g data-wire={wire.id} data-wire-kind={wire.kind} data-lit={lit || undefined} opacity={fade(trace, lit)}>
      {selected ? (
        <polyline points={points} fill="none" stroke={SCH.halo} strokeWidth={1.4} strokeLinejoin="round" strokeLinecap="round" />
      ) : null}
      <polyline points={points} fill="none" stroke={lit ? SCH.brightened : selected ? SCH.select : link ? SCH.link : SCH.wire}
        strokeWidth={link || lit ? LINK : WIRE} strokeLinejoin="round" strokeLinecap={wire.blocked ? "round" : undefined}
        strokeDasharray={wire.blocked ? BLOCKED_DASH : loose ? LOOSE_DASH : undefined} />
      {wire.patched ? (
        <g role="img" aria-label={`${connectionName(wire.id)} patch connector`} fill={SCH.paper} stroke={SCH.link} strokeWidth={WIRE}>
          <title>Patch connector</title>
          <rect x={x - 1.5} y={y - b} width={1.3} height={2 * b} />
          <rect x={x + 0.2} y={y - b} width={1.3} height={2 * b} />
          <path d={`M${x - 0.2} ${y} h0.4`} />
        </g>
      ) : null}
      {link ? null : (
        <>
          <rect x={x - 1.3} y={y - b} width={2.6} height={2 * b} fill={SCH.paper} />
          <path d={`M${x - 0.9} ${y - b} h0.6 v${2 * b} h-0.6 M${x + 0.9} ${y - b} h-0.6 v${2 * b} h0.6`}
            fill="none" stroke={SCH.link} strokeWidth={WIRE} />
        </>
      )}
      <Text at={{ x: from, y: y - text.lift }} fill={SCH.wireName} size={PIN_NAME} weight={600}>{text.id}</Text>
      {text.count ? <Text at={{ x: from + text.idWidth + 0.7, y: y - text.lift }} fill={SCH.value} size={PIN_NAME}>{text.count}</Text> : null}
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

/** A problem: a small triangle after the name of what it is about. */
const Marker = memo(function Marker({ at, severity, about }: { at: Point; severity: "error" | "warning"; about: string[] }) {
  const colour = severity === "error" ? SCH.error : SCH.warning;
  return (
    <g transform={`translate(${at.x} ${at.y})`}>
      <title>{about.length > 5 ? [...about.slice(0, 5), `+${about.length - 5}`].join("\n") : about.join("\n")}</title>
      <path d="M0 -0.65 L0.75 0.65 H-0.75 Z" fill={colour} stroke={colour} strokeWidth={0.25} strokeLinejoin="round" />
      <path d="M0 -0.2 V0.2 M0 0.42 V0.43" stroke="#fff" strokeWidth={0.2} strokeLinecap="round" />
    </g>
  );
});

/** Where a connection ends whose connector the board has not: on the block's corner, by the connector's name. */
const MissingEnd = memo(function MissingEnd({ name, at }: { name: string; at: Point }) {
  return (
    <g role="img" aria-label={`${name} is missing`}>
      <path d={`M${at.x - PITCH} ${at.y - GRID} V${at.y} H${at.x}`} fill="none" stroke={SCH.error} strokeWidth={WIRE} strokeDasharray="0.6 0.4" />
      <Text at={{ x: at.x - PITCH - 0.4, y: at.y + TEXT * 0.35 }} fill={SCH.error} weight={600} anchor="end">{name}</Text>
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
      {box ? <rect x={box.x - 0.25} y={box.y - 0.25} width={box.w + 0.5} height={box.h + 0.5} rx={0.25} fill="none" stroke={SCH.select} strokeWidth={0.3} /> : null}
      {pins.map((pin) => <PinShadow key={pin.name} pin={pin} />)}
      {line ? <polyline points={line.map((p) => `${p.x},${p.y}`).join(" ")} fill="none" stroke={SCH.halo} strokeWidth={1.4} strokeLinejoin="round" strokeLinecap="round" /> : null}
    </g>
  );
});

const THIN = { stroke: SCH.worksheet, strokeWidth: 0.12, fill: "none" } as const;
const SMALL = { fill: SCH.value, size: 1 } as const;

/** The paper: its edge, a frame with zones along it, a faint grid and the title block. */
const Worksheet = memo(function Worksheet({ page, title, revision }: { page: SheetGeometry["page"]; title: string; revision: string }) {
  const { x, y, w, h } = page;
  const [fx, fy, fw, fh] = [x + FRAME, y + FRAME, w - 2 * FRAME, h - 2 * FRAME];
  const outer = FRAME / 2;
  const [columns, rows] = [Math.max(2, Math.round(fw / 45)), Math.min(26, Math.max(2, Math.round(fh / 40)))];
  const [bx, by] = [fx + fw - TITLE.w, fy + fh - TITLE.h];
  const side = bx + 42;
  const room = side - bx - 3;
  const size = Math.min(2.5, room / Math.max(1, textWidth(title, 1)));
  return (
    <g pointerEvents="none">
      <defs>
        <pattern id="sheet-grid" width={PITCH} height={PITCH} patternUnits="userSpaceOnUse">
          <circle cx={GRID} cy={GRID} r={0.09} fill={SCH.grid} />
        </pattern>
      </defs>
      <rect x={x + 0.4} y={y + 0.6} width={w} height={h} fill="#000" opacity={0.12} />
      <rect x={x} y={y} width={w} height={h} fill={SCH.paper} stroke="#000" strokeOpacity={0.15} strokeWidth={0.12} />
      <rect x={fx} y={fy} width={fw} height={fh} fill="url(#sheet-grid)" stroke={SCH.worksheet} strokeWidth={0.3} />
      <rect x={x + outer} y={y + outer} width={w - 2 * outer} height={h - 2 * outer} {...THIN} />
      {Array.from({ length: columns }, (_, i) => {
        const [at, line] = [fx + (fw * (i + 0.5)) / columns, fx + (fw * i) / columns];
        return (
          <g key={i}>
            <Text at={{ x: at, y: y + outer * 1.5 + 0.45 }} fill={SCH.worksheet} anchor="middle">{i + 1}</Text>
            <Text at={{ x: at, y: y + h - outer * 1.5 + 0.45 }} fill={SCH.worksheet} anchor="middle">{i + 1}</Text>
            {i ? <path d={`M${line} ${y + outer} V${fy} M${line} ${fy + fh} V${y + h - outer}`} {...THIN} /> : null}
          </g>
        );
      })}
      {Array.from({ length: rows }, (_, i) => {
        const [at, line] = [fy + (fh * (i + 0.5)) / rows + 0.45, fy + (fh * i) / rows];
        const letter = String.fromCharCode(65 + i);
        return (
          <g key={letter}>
            <Text at={{ x: x + outer * 1.5, y: at }} fill={SCH.worksheet} anchor="middle">{letter}</Text>
            <Text at={{ x: x + w - outer * 1.5, y: at }} fill={SCH.worksheet} anchor="middle">{letter}</Text>
            {i ? <path d={`M${x + outer} ${line} H${fx} M${fx + fw} ${line} H${x + w - outer}`} {...THIN} /> : null}
          </g>
        );
      })}
      <rect x={bx} y={by} width={TITLE.w} height={TITLE.h} fill={SCH.paper} stroke={SCH.worksheet} strokeWidth={0.3} />
      <path d={`M${side} ${by} V${by + TITLE.h} M${side} ${by + TITLE.h / 2} H${bx + TITLE.w}`} {...THIN} />
      <Text at={{ x: bx + 1.4, y: by + 2.2 }} {...SMALL}>Title</Text>
      <Text at={{ x: bx + 1.4, y: by + 6.4 }} fill={SCH.worksheet} size={size} weight={600}>{title}</Text>
      <Text at={{ x: side + 1.2, y: by + 1.8 }} {...SMALL}>Revision</Text>
      <Text at={{ x: side + 1.2, y: by + 3.8 }} fill={SCH.worksheet} size={1.4} weight={500}>{revision.replace(/^Revision /, "")}</Text>
      <Text at={{ x: side + 1.2, y: by + TITLE.h / 2 + 1.8 }} {...SMALL}>Drawn in</Text>
      <Text at={{ x: side + 1.2, y: by + TITLE.h / 2 + 3.8 }} fill={SCH.worksheet} size={1.4} weight={500}>KiCad Prism</Text>
    </g>
  );
});

const NONE: ReadonlySet<string> = new Set();

const WiresLayer = memo(function WiresLayer({ ghosts, wires, loose, selected, several, trace }: {
  ghosts: SheetGeometry["ghosts"]; wires: SheetWire[]; loose: ReadonlySet<string>; selected: string | null; several: ReadonlySet<string>; trace: SheetTrace | null;
}) {
  return (
    <>
      {ghosts.map((ghost) => (
        <g key={ghost.key} data-suggestion={ghost.key} opacity={fade(trace)}>
          <Ghost points={ghost.points} colour={selected === ghost.key ? SCH.select : SCH.suggestion} selected={selected === ghost.key} />
        </g>
      ))}
      {wires.map((wire) => <Wire key={wire.id} wire={wire} loose={loose.has(wire.id)} selected={selected === wire.id || several.has(wire.id)} trace={trace} />)}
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
  /** Links no harness carries all the way. */
  loose?: ReadonlySet<string>;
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
export const SheetSvg = memo(function SheetSvg({ geometry, title, revision, loose = NONE, selected, several = NONE, trace, hot, drawing, targets, picked }: SheetSvgProps) {
  const hotGroup = geometry.groups.length && hot && !hot.includes("/") ? hot : null;
  const hotPin = hot && hot.includes("/") ? hot : null;
  return (
    <g>
      <Worksheet page={geometry.page} title={title} revision={revision} />
      <WiresLayer ghosts={geometry.ghosts} wires={geometry.wires} loose={loose} selected={selected} several={several} trace={trace} />
      <BusesLayer buses={geometry.buses} picked={picked} trace={trace} />
      <GroupsLayer groups={geometry.groups} selected={selected} hot={hotGroup} trace={trace} />
      <LabelsLayer labels={geometry.labels} selected={selected} trace={trace} />
      <ItemsLayer items={geometry.items} selected={selected} several={several} hot={hotPin} trace={trace} />
      <MarkersLayer missing={geometry.missing} markers={geometry.markers} trace={trace} />
      <TargetsLayer targets={targets} hotTarget={drawing !== null ? hot : null} />
      {drawing ? <Ghost points={drawing.points} colour={drawing.ok ? "#16a34a" : SCH.select} selected /> : null}
    </g>
  );
});
