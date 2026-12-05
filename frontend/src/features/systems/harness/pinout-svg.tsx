/** A port's connector face on the Schematic view (F13): pads in place, wired ones in their wire's colour. */
import type { Pinout } from "./pinout";
import type { SchWire } from "./schematic";

export function PinoutMark({ face, wires, item, dim }: {
  face: Pinout; wires: Map<string, SchWire>; item: string | null; dim: boolean;
}) {
  const [a, b] = face.tether;
  return (
    <g data-pinout={face.end} opacity={dim ? 0.25 : 1}>
      <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} strokeDasharray="3 3" className="stroke-border" />
      <rect x={face.x} y={face.y} width={face.w} height={face.h} rx={6} strokeWidth={1.2} className="fill-card stroke-border" />
      {face.pads.map((pad, i) => {
        const wire = pad.wire ? wires.get(pad.wire) : undefined;
        const fill = wire ? (wire.black ? "#000" : wire.colour) : undefined;
        const lit = item !== null && item === pad.wire;
        return (
          <g key={`${pad.cavity}-${i}`} opacity={pad.dnc ? 0.45 : 1}>
            <title>{pad.signal ? `${pad.cavity} · ${pad.signal}` : pad.cavity}</title>
            <circle cx={pad.x} cy={pad.y} r={face.r} strokeWidth={lit ? 2.5 : 1}
              fill={fill ?? "none"} className={lit ? "stroke-primary" : wire ? "stroke-foreground" : "stroke-muted-foreground"} />
            {face.r >= 5.5 ? (
              <text x={pad.x} y={pad.y + face.r * 0.38} fontSize={face.r * 0.95} textAnchor="middle"
                className={wire ? "fill-background font-mono" : "fill-muted-foreground font-mono"}>{pad.cavity}</text>
            ) : null}
          </g>
        );
      })}
    </g>
  );
}
