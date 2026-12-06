/**
 * Per-wire drawing for the system 3D view (F21): a bundle whose cross section
 * is known draws each member as its own tube, offset in the section. Loose
 * wires take their insulation colour, a jacketed cable its jacket, and a
 * twist's wires turn about the twist's centre once per lay.
 */
import type { HarnessSection, ViewHarnessWire } from "../api";
import { insulation } from "../harness/geometry";
import { hexColor } from "./net-tracking";

type Rgba = [number, number, number, number];

export interface DescriptorStrand {
  xMm: number; yMm: number; radiusMm: number; color: Rgba;
  /** A twisted wire: its distance from the twist's centre, its lay and its starting angle. */
  ringMm?: number; layMm?: number; phase?: number;
}

const JACKET: Rgba = [0.15, 0.15, 0.16, 1];
/** A twist with no lay set draws one turn per this many twist diameters: a drawing aid, not a figure. */
const DRAWN_LAY_DIAMETERS = 20;

function wireColor(wire: ViewHarnessWire | undefined): Rgba {
  return hexColor(insulation(wire?.colour?.base)) ?? JACKET;
}

/** The strands of `section`; `lit` wires (ids) take `litColor`. */
export function sectionStrands(section: HarnessSection, wires: ReadonlyMap<string, ViewHarnessWire>,
  lit: ReadonlySet<string> | null = null, litColor: Rgba | null = null): DescriptorStrand[] {
  const color = (id: string) => (lit?.has(id) && litColor ? litColor : wireColor(wires.get(id)));
  const out: DescriptorStrand[] = [];
  for (const m of section.members) {
    if (m.kind === "wire") {
      out.push({ xMm: m.xMm, yMm: m.yMm, radiusMm: m.dMm / 2, color: color(m.id) });
    } else if (m.kind === "twist") {
      const d = Math.max(...m.wires.map((w) => wires.get(w)?.odMm ?? 0));
      const layMm = m.layMm ?? DRAWN_LAY_DIAMETERS * m.dMm;
      m.wires.forEach((w, i) => out.push({ xMm: m.xMm, yMm: m.yMm, radiusMm: (wires.get(w)?.odMm ?? d) / 2,
        color: color(w), ringMm: (m.dMm - d) / 2, layMm, phase: (2 * Math.PI * i) / m.wires.length }));
    } else {
      const on = m.wires.some((w) => lit?.has(w));
      out.push({ xMm: m.xMm, yMm: m.yMm, radiusMm: m.dMm / 2, color: on && litColor ? litColor : JACKET });
    }
  }
  return out;
}
