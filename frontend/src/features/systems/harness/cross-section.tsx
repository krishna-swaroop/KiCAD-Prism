/** A bundle's cross section (F12), to scale: each wire in its insulation colour, each cable a jacket with its cores. */
import type { HarnessSection, ViewHarnessWire } from "../api";
import { insulation } from "./geometry";

const SIZE = 160;

function Core({ wire, x, y, r }: { wire: ViewHarnessWire | undefined; x: number; y: number; r: number }) {
  const base = wire?.colour?.base;
  return (
    <circle cx={x} cy={y} r={r} fill={insulation(base)} strokeWidth={0.04 * r}
      className={base?.toLowerCase() === "black" ? "stroke-muted-foreground" : "stroke-background"} />
  );
}

export function CrossSection({ section, wires }: { section: HarnessSection; wires: ViewHarnessWire[] }) {
  const byId = new Map(wires.map((w) => [w.id, w]));
  const r = section.packedMm / 2;
  const pad = r * 0.06;
  const box = `${-r - pad} ${-r - pad} ${2 * (r + pad)} ${2 * (r + pad)}`;
  return (
    <svg viewBox={box} width={SIZE} height={SIZE} className="mx-auto block" role="img"
      aria-label={`Cross section, ${section.packedMm.toFixed(2)} mm`}>
      <circle r={r} fill="none" strokeWidth={r * 0.012} strokeDasharray={`${r * 0.05} ${r * 0.04}`} className="stroke-muted-foreground" />
      {section.members.map((m) => {
        const mr = m.dMm / 2;
        const title = `${m.kind === "cable" ? `${m.id} · ${m.wires.join(", ")}` : m.id} · ${m.dMm} mm`;
        if (m.kind === "wire") {
          return (
            <g key={m.id}>
              <title>{title}</title>
              <Core wire={byId.get(m.id)} x={m.xMm} y={m.yMm} r={mr} />
            </g>
          );
        }
        // Cores sit on a ring inside the jacket; the jacket is to scale, the cores are marks.
        const n = m.wires.length;
        const ring = n > 1 ? mr * 0.42 : 0;
        const cr = Math.min(mr * 0.3, n > 1 ? Math.PI * ring / n * 0.8 : mr * 0.5);
        return (
          <g key={m.id}>
            <title>{title}</title>
            <circle cx={m.xMm} cy={m.yMm} r={mr} strokeWidth={mr * 0.04} className="fill-muted stroke-muted-foreground" />
            {m.wires.map((w, i) => (
              <Core key={w} wire={byId.get(w)} r={cr}
                x={m.xMm + ring * Math.cos((2 * Math.PI * i) / n - Math.PI / 2)}
                y={m.yMm + ring * Math.sin((2 * Math.PI * i) / n - Math.PI / 2)} />
            ))}
          </g>
        );
      })}
    </svg>
  );
}
