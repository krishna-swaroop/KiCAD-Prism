/**
 * Pinout drawings (F13): each port's connector face drawn beside its card, pads where the
 * board footprint has them. The harness connector's mating face is the footprint seen from
 * the board side, mirrored; `board` draws the footprint as the board has it.
 */
import type { ViewHarnessEnd } from "../api";

interface Point {
  x: number;
  y: number;
}

export type PinoutSide = "mating" | "board";

export interface PinoutPad {
  cavity: string;
  signal: string;
  wire: string | null;
  dnc: boolean;
  x: number;
  y: number;
}

export interface Pinout {
  end: string;
  side: PinoutSide;
  x: number;
  y: number;
  w: number;
  h: number;
  /** Pad radius, px. */
  r: number;
  pads: PinoutPad[];
  /** Where the tether meets the card. */
  tether: [Point, Point];
}

const GAP = 36;
const MAX_W = 170;
const PAD = 12;
const LABEL_H = 14;
const MAX_SCALE = 14;

/** The face of `end` beside its card at (x, y, w, h); null without pads. */
export function pinout(end: ViewHarnessEnd, card: { x: number; y: number; w: number; h: number }, side: PinoutSide): Pinout | null {
  const raw = end.cavities.flatMap((c) => (c.pads ?? []).map(([px, py]) => ({ c, px: side === "mating" ? -px : px, py })));
  if (!raw.length) return null;
  const xs = raw.map((p) => p.px);
  const ys = raw.map((p) => p.py);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  let pitch = Infinity;
  for (let i = 0; i < raw.length; i += 1) {
    for (let j = i + 1; j < raw.length; j += 1) {
      const d = Math.hypot(raw[i].px - raw[j].px, raw[i].py - raw[j].py);
      if (d > 1e-6) pitch = Math.min(pitch, d);
    }
  }
  if (!Number.isFinite(pitch)) pitch = 2;
  const scale = Math.min(MAX_SCALE, (MAX_W - 2 * PAD) / Math.max(x1 - x0, pitch), Math.max(60, card.h - 2 * PAD - LABEL_H) / Math.max(y1 - y0, pitch));
  const r = Math.max(2.5, Math.min(9, pitch * scale * 0.38));
  const w = Math.max(76, (x1 - x0) * scale + 2 * (PAD + r));
  const h = (y1 - y0) * scale + 2 * (PAD + r) + LABEL_H;
  const left = end.side === "left";
  const x = left ? card.x - GAP - w : card.x + card.w + GAP;
  const y = card.y;
  const pads = raw.map(({ c, px, py }) => ({
    cavity: c.number, signal: c.net?.replace(/^.*[#/]/, "") || c.name || "", wire: c.wire,
    dnc: /^(DNC|NC)$/i.test(c.name ?? ""),
    x: x + (w - (x1 - x0) * scale) / 2 + (px - x0) * scale, y: y + LABEL_H + PAD + r + (py - y0) * scale,
  }));
  const mid = y + Math.min(h, card.h) / 2;
  const tether: [Point, Point] = left ? [{ x: x + w, y: mid }, { x: card.x, y: mid }] : [{ x, y: mid }, { x: card.x + card.w, y: mid }];
  return { end: end.id, side, x, y, w, h, r, pads, tether };
}
