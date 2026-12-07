/**
 * Endpoint sources and legacy sheet block types shared by sheet geometry.
 * A connection end attaches to its export's label tip, else its drawn sub-port branch,
 * else its connector pin.
 */
import { connectorKey } from "../api";
import type { Point, SheetGroup, SheetLabel, SheetPin, Side } from "./geometry";

export interface BlockPort {
  harness: string;
  end: string;
  side: Side;
  at: Point;
  label: string;
  bound: boolean;
}

export interface SheetBlock {
  id: string;
  name: string;
  value: string;
  x: number;
  y: number;
  w: number;
  h: number;
  ports: BlockPort[];
  plus: { side: Side; at: Point }[];
}

/** A connection endpoint and where its wire attaches on the sheet. */
export interface Source {
  occ: string;
  conn: string;
  subport?: string | null;
  end: Point;
  side: Side;
}

export interface SheetLink {
  id: string;
  harness: string;
  end: string;
  points: Point[];
  turnX: number;
  blocked?: boolean;
}

/** Where a wire to this endpoint starts: its export's label tip, else its drawn branch, else its pin. */
export function sourceOf(binding: { occ: string; conn: string; subport?: string | null }, pins: Map<string, SheetPin>,
  branches: SheetGroup[], labels: SheetLabel[]): Source | null {
  const same = (e: { occ: string; conn: string; subport?: string | null }) =>
    e.occ === binding.occ && e.conn === binding.conn && (e.subport ?? null) === (binding.subport ?? null);
  const label = labels.find((l) => same(l.end));
  if (label) return { ...binding, end: labelTip(label), side: label.side };
  const branch = binding.subport ? branches.find((g) => g.id === binding.subport) : undefined;
  if (branch) return { ...binding, end: branch.tip, side: branch.side };
  const pin = pins.get(connectorKey(binding.occ, binding.conn));
  return pin ? { ...binding, end: pin.end, side: pin.side } : null;
}

export function labelTip(label: SheetLabel): Point {
  return { x: label.at.x + (label.side === "right" ? label.w : -label.w), y: label.at.y };
}
