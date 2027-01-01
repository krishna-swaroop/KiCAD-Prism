/** What the layout draws besides wires: connectors with the parts fitted to them, inner parts, and coverings. */
import type { Fitting } from "../api";
import { halfOf, stack, type Run } from "./loom";
import type { Place } from "./layout-model";
import type { Point } from "./geometry";
import { holds } from "./model";

export const degrees = (way: Point) => (Math.atan2(way.y, way.x) * 180) / Math.PI;

export function LayoutDefs() {
  return (
    <defs>
      <pattern id="hl-board" width={50} height={50} patternUnits="userSpaceOnUse"><circle cx={25} cy={25} r={1.2} className="fill-border" /></pattern>
      <pattern id="hl-braid" width={6} height={6} patternUnits="userSpaceOnUse"><path d="M0 0L6 6M6 0L0 6" strokeWidth={1.1} className="stroke-foreground/45" /></pattern>
      <pattern id="hl-tape" width={13} height={80} patternUnits="userSpaceOnUse" patternTransform="skewX(-18)"><path d="M0 0V80" strokeWidth={2} className="stroke-foreground/45" /></pattern>
      <pattern id="hl-sleeve" width={40} height={5} patternUnits="userSpaceOnUse"><path d="M0 2.5H40" strokeWidth={0.8} className="stroke-foreground/30" /></pattern>
      <pattern id="hl-boot" width={7} height={80} patternUnits="userSpaceOnUse"><path d="M3 0V80" strokeWidth={2.2} className="stroke-foreground/25" /></pattern>
      <linearGradient id="hl-round" x1={0} y1={0} x2={0} y2={1}>
        <stop offset={0} stopColor="#000" stopOpacity={0.28} /><stop offset={0.3} stopColor="#fff" stopOpacity={0.2} />
        <stop offset={0.55} stopColor="#fff" stopOpacity={0} /><stop offset={1} stopColor="#000" stopOpacity={0.38} />
      </linearGradient>
    </defs>
  );
}

const PATTERN: Record<string, string | undefined> = { braid: "url(#hl-braid)", tape: "url(#hl-tape)", sleeve: "url(#hl-sleeve)", boot: "url(#hl-boot)" };

/** The coverings of a bundle, inner first, each over the length it has. */
export function Coverings({ run, opacity }: { run: Run; opacity: number }) {
  const { coverings = [], lengthMm } = run.bundle;
  const full = Math.hypot(run.to.x - run.from.x, run.to.y - run.from.y);
  return (
    <g transform={`translate(${(run.from.x + run.to.x) / 2} ${(run.from.y + run.to.y) / 2}) rotate(${degrees(run.way)})`} opacity={opacity}>
      {coverings.map((c: Fitting, i) => {
        const share = c.lengthMm !== undefined && lengthMm ? Math.min(1, c.lengthMm / lengthMm) : 1;
        const w = Math.max(8, full * share - i * 16);
        const box = { x: -w / 2, y: -(run.width + 6 + i * 4) / 2, width: w, height: run.width + 6 + i * 4, rx: c.kind === "tape" ? 1 : 4 };
        return (
          <g key={i}>
            <rect {...box} strokeWidth={1.2} className="fill-secondary stroke-foreground/60" />
            {PATTERN[c.kind] ? <rect {...box} fill={PATTERN[c.kind]} /> : null}
            <rect {...box} fill="url(#hl-round)" />
          </g>
        );
      })}
    </g>
  );
}

function Housing({ place }: { place: Place }) {
  const end = place.end!;
  const half = halfOf(place);
  const columns = end.pins.length > 60 ? 4 : end.pins.length > 30 ? 3 : 2;
  const rows = Math.ceil(end.pins.length / columns);
  const step = Math.min(8, (half * 2 - 8) / Math.max(1, rows));
  const dot = Math.min(2, step * 0.36);
  return (
    <>
      <path d={`M-42 ${-half * 0.62}h-6v${half * 1.24}h6`} className="fill-background" />
      {/* An outline until a housing is chosen. */}
      <rect x={-42} y={-half} width={42} height={half * 2} rx={4} strokeDasharray={holds(end).open ? "5 3" : undefined} />
      <path d={`M-6 ${-half}V${half}`} strokeWidth={1} opacity={0.5} />
      <g strokeWidth={0}>
        {end.pins.map((pin, i) => (
          <circle key={pin.number} cx={-24 - (Math.floor(i / rows) - (columns - 1) / 2) * 8} cy={((i % rows) - (rows - 1) / 2) * step} r={dot} className={pin.wires.length ? "fill-foreground" : "fill-foreground/25"} />
        ))}
      </g>
    </>
  );
}

/** The parts fitted behind a housing, over the wires. */
export function Fitted({ place, width }: { place: Place; width: number }) {
  const half = halfOf(place);
  const neck = width / 2 + 5;
  let behind = half;
  return stack(place).map(({ kind, from, to }) => {
    const before = behind;
    if (kind === "backshell") {
      behind = Math.min(half, neck + 3);
      return <path key={kind} d={`M0 ${-half}H7L${to} ${-behind}V${behind}L7 ${half}H0Z`} />;
    }
    if (kind === "boot") {
      behind = neck;
      const start = Math.max(before, neck);
      const ribs = [0.3, 0.5, 0.7].map((t) => { const y = start + (neck - start) * Math.sqrt(t); return `M${from + (to - from) * t} ${-y}V${y}`; }).join("");
      return <g key={kind}><path d={`M${from} ${-start}Q${from + 6} ${-neck} ${to} ${-neck}V${neck}Q${from + 6} ${neck} ${from} ${start}Z`} /><path d={ribs} strokeWidth={1} opacity={0.6} /></g>;
    }
    if (kind === "strain relief") {
      const y = neck + 5;
      return (
        <g key={kind}>
          <path d={`M${from} ${-neck}H${to}M${from} ${neck}H${to}`} />
          <rect x={from + 3} y={-y} width={to - from - 6} height={y * 2} rx={2} />
          <path d={`M${from + 5.5} ${-y + 4}h${to - from - 11}M${from + 5.5} ${y - 4}h${to - from - 11}`} />
        </g>
      );
    }
    return (
      <g key={kind}>
        <rect x={from} y={-neck} width={to - from} height={neck * 2} rx={1} fill="#fafafa" stroke="#71717a" />
        <text x={(from + to) / 2} y={3.5} fontSize={10} textAnchor="middle" strokeWidth={0} fill="#18181b" className="select-none font-mono font-semibold">{place.id.toUpperCase()}</text>
      </g>
    );
  });
}

/** An end or an inner part, drawn with the harness leaving to the right. */
export function Shape({ place }: { place: Place }) {
  if (place.end) {
    if (place.end.kind === "terminal") return <><path d="M4 -5H-12V5H4Z" /><circle cx={-22} r={11} /><circle cx={-22} r={5} className="fill-background" /></>;
    if (place.end.kind === "lead") return <><path d="M4 -4H-10V4H4Z" /><path d="M-10 -2H-24M-10 0H-26M-10 2H-24" /></>;
    return <Housing place={place} />;
  }
  switch (place.node!.kind) {
    case "branch": return null;
    case "splice": return <><rect x={-15} y={-6} width={30} height={12} rx={4} /><path d="M-7 -6V6M7 -6V6" strokeWidth={1.2} /></>;
    case "resistor": return <><rect x={-16} y={-7} width={32} height={14} rx={5} /><path d="M-8 -7V7M-2 -7V7M8 -7V7" strokeWidth={2.4} /></>;
    case "fuse": return <><rect x={-16} y={-7} width={32} height={14} rx={2} /><path d="M-16 0H16" strokeWidth={2} /></>;
    case "diode": return <><rect x={-16} y={-7} width={32} height={14} rx={2} /><path d="M9 -7V7" strokeWidth={4} /></>;
  }
}
