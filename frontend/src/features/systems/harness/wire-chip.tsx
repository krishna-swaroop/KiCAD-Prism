import { insulation, needsOutline } from "./geometry";

/** A short run of wire in its insulation colour; low-contrast colours (black/white/yellow) get a subtle outline. */
export function WireChip({ base, stripe }: { base: string | null; stripe?: string | null }) {
  const outlined = needsOutline(base);
  return (
    <svg width={22} height={8} style={{ width: 22, height: 8 }} className="shrink-0" aria-hidden>
      {outlined ? <line x1={1} y1={4} x2={21} y2={4} stroke="#868e96" strokeWidth={5} strokeLinecap="round" /> : null}
      <line x1={1} y1={4} x2={21} y2={4} stroke={base ? insulation(base) : "currentColor"} strokeOpacity={base ? 1 : 0.4}
        strokeWidth={3} strokeLinecap="round" />
      {stripe ? <line x1={3} y1={4} x2={19} y2={4} stroke={insulation(stripe)} strokeWidth={1.2} strokeDasharray="3 3" /> : null}
    </svg>
  );
}
