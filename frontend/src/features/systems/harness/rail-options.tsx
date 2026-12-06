/** How the rail's selects read: a colour with its swatch, a gauge with its copper area. */
import type { RailOption } from "./rail-fields";
import { WireChip } from "./wire-chip";

/** Copper cross-section of a solid AWG conductor, mm² (the AWG definition). */
export function awgArea(awg: number): number {
  const d = 0.127 * 92 ** ((36 - awg) / 39);
  return (Math.PI / 4) * d * d;
}

export function colourOption(name: string): Omit<RailOption, "value"> {
  return { label: <><WireChip base={name} /><span className="capitalize">{name}</span></> };
}

export function gaugeOption(awg: string): Omit<RailOption, "value"> {
  const area = awgArea(Number(awg));
  return { label: `${awg} AWG`, hint: Number.isFinite(area) ? `${area < 0.1 ? area.toFixed(3) : area.toFixed(2)} mm²` : undefined };
}
