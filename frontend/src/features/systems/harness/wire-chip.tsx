import { insulation } from "./geometry";

/** A short run of wire in its insulation colour; black as a grey outline round a black core, stripe dashed over it. */
export function WireChip({ base, stripe }: { base: string | null; stripe?: string | null }) {
  const black = base?.toLowerCase() === "black";
  return (
    <svg width={22} height={8} style={{ width: 22, height: 8 }} className="shrink-0" aria-hidden>
      {black ? <line x1={1} y1={4} x2={21} y2={4} stroke="#868e96" strokeWidth={5} strokeLinecap="round" /> : null}
      <line x1={1} y1={4} x2={21} y2={4} stroke={base ? insulation(base) : "currentColor"} strokeOpacity={base ? 1 : 0.4}
        strokeWidth={3} strokeLinecap="round" />
      {stripe ? <line x1={3} y1={4} x2={19} y2={4} stroke={insulation(stripe)} strokeWidth={1.2} strokeDasharray="3 3" /> : null}
    </svg>
  );
}
