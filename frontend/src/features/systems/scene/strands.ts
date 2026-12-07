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
  /** The pins it terminates in at the bundle's two ends (root frame, mm); null where it runs on. */
  endsMm?: [Point | null, Point | null];
}

type Point = [number, number, number];

/** Where each wire terminates at one bundle end: its cavity's pin, by wire id. */
export type PinsAt = ReadonlyMap<string, Point>;

const JACKET: Rgba = [0.15, 0.15, 0.16, 1];
/** While a net is tracked, what does not carry it fades to this (as X-ray fades a board's other copper). */
export const OFF_NET_ALPHA = 0.18;

/** `color` faded out of the way of a tracked net. */
export const offNet = (color: Rgba): Rgba => [color[0], color[1], color[2], OFF_NET_ALPHA];
/** A twist with no lay set draws one turn per this many twist diameters: a drawing aid, not a figure. */
const DRAWN_LAY_DIAMETERS = 20;

function wireColor(wire: ViewHarnessWire | undefined): Rgba {
  return hexColor(insulation(wire?.colour?.base)) ?? JACKET;
}

/**
 * The strands of `section`; when `lit` is non-null, wires mapped in `lit` take
 * their tracked net's colour and all other wires fade to `OFF_NET_ALPHA`.
 */
export function sectionStrands(section: HarnessSection, wires: ReadonlyMap<string, ViewHarnessWire>,
  lit: ReadonlyMap<string, Rgba> | null = null,
  pins: [PinsAt | null, PinsAt | null] = [null, null]): DescriptorStrand[] {
  const tint = (hit: Rgba | undefined, own: Rgba) => (!lit ? own : hit ?? offNet(own));
  const color = (id: string) => tint(lit?.get(id), wireColor(wires.get(id)));
  const ends = (id: string): { endsMm?: [Point | null, Point | null] } => {
    const [a, b] = [pins[0]?.get(id) ?? null, pins[1]?.get(id) ?? null];
    return a || b ? { endsMm: [a, b] } : {};
  };
  const out: DescriptorStrand[] = [];
  for (const m of section.members) {
    if (m.kind === "wire") {
      out.push({ xMm: m.xMm, yMm: m.yMm, radiusMm: m.dMm / 2, color: color(m.id), ...ends(m.id) });
    } else if (m.kind === "twist") {
      const d = Math.max(...m.wires.map((w) => wires.get(w)?.odMm ?? 0));
      const layMm = m.layMm ?? DRAWN_LAY_DIAMETERS * m.dMm;
      m.wires.forEach((w, i) => out.push({ xMm: m.xMm, yMm: m.yMm, radiusMm: (wires.get(w)?.odMm ?? d) / 2,
        color: color(w), ringMm: (m.dMm - d) / 2, layMm, phase: (2 * Math.PI * i) / m.wires.length, ...ends(w) }));
    } else {
      const hit = m.wires.map((w) => lit?.get(w)).find(Boolean);
      out.push({ xMm: m.xMm, yMm: m.yMm, radiusMm: m.dMm / 2, color: tint(hit, JACKET) });
    }
  }
  return out;
}

/** Each harness end's wire pins, by end id: the cavities' `atMm` with their wires. */
export function endPins(ends: readonly { id: string; cavities?: readonly { wire: string | null; atMm?: Point | null }[] }[]):
  Map<string, Map<string, Point>> {
  const out = new Map<string, Map<string, Point>>();
  for (const end of ends) {
    const pins = new Map<string, Point>();
    for (const c of end.cavities ?? []) if (c.wire && c.atMm) pins.set(c.wire, c.atMm);
    if (pins.size) out.set(end.id, pins);
  }
  return out;
}
