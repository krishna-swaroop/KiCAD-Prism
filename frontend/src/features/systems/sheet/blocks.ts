/**
 * Harness blocks on the system sheet (D-H1): a hierarchical-sheet-style box whose
 * sheet pins are the harness's ports, with a `+` under each side to add one. A
 * bound port is linked to what it binds: an export's label, else a drawn sub-port
 * branch, else the connector's pin. Pure, like the rest of the sheet geometry.
 */
import { connectorKey } from "../api";
import type { SystemDocument } from "../api";
import type { Point, SheetGroup, SheetLabel, SheetPin, Side } from "./geometry";

const PITCH = 2.54;
const GRID = 1.27;
const CHAR = 0.8;

export interface BlockPort {
  harness: string;
  end: string;
  side: Side;
  /** Where the link attaches: the port's point on the block edge. */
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
  /** The add-port buttons, one under each side's ports. */
  plus: { side: Side; at: Point }[];
}

/** What a harness port binds, and where its link starts. */
export interface Source {
  occ: string;
  conn: string;
  subport?: string | null;
  end: Point;
  side: Side;
}

/** A link from a source to a bound port; `id` is `harness/end`, which is also its layout key. */
export interface SheetLink {
  id: string;
  harness: string;
  end: string;
  points: Point[];
  turnX: number;
}

function up(value: number): number {
  return Math.ceil(value / PITCH - 1e-9) * PITCH;
}

type DocEnd = NonNullable<SystemDocument["harnesses"]>[number]["ends"][number];

/** A port's side: as stored, else the first port left and the rest right (the engine's default). */
export function sideOf(end: DocEnd, index: number): Side {
  return end.side ?? (index === 0 ? "left" : "right");
}

function portLabel(end: DocEnd, names: Map<string, string>, subports: Map<string, string>): string {
  if (!end.occ || !end.conn) return end.id;
  const sub = end.subport ? `{${subports.get(end.subport) ?? end.subport}}` : "";
  return `${names.get(end.occ) ?? end.occ}·${end.conn}${sub}`;
}

export function harnessBlocks(document: SystemDocument, origin: (id: string, index: number) => Point, first: number): SheetBlock[] {
  const names = new Map((document.occurrences ?? []).map((o) => [o.id, o.name]));
  const subports = new Map((document.subports ?? []).map((s) => [s.id, s.name]));
  return (document.harnesses ?? []).map((harness, index) => {
    const at = origin(harness.id, first + index);
    const sided = harness.ends.map((e, i) => ({ e, side: sideOf(e, i), label: portLabel(e, names, subports) }));
    const left = sided.filter((p) => p.side === "left");
    const right = sided.filter((p) => p.side === "right");
    const longest = (list: typeof left) => Math.max(0, ...list.map((p) => p.label.length));
    const w = up(Math.max(15.24, (longest(left) + longest(right)) * CHAR + 4 * PITCH, harness.name.length * CHAR * 1.2));
    const rows = Math.max(left.length, right.length) + 1;
    const h = PITCH * (rows + 1);
    const ports: BlockPort[] = [];
    const plus: SheetBlock["plus"] = [];
    for (const [list, side] of [[left, "left"], [right, "right"]] as const) {
      const x = side === "left" ? at.x : at.x + w;
      list.forEach((p, row) => {
        ports.push({
          harness: harness.id, end: p.e.id, side, at: { x, y: at.y + PITCH * (row + 1) }, label: p.label,
          bound: Boolean(p.e.occ && p.e.conn),
        });
      });
      plus.push({ side, at: { x, y: at.y + PITCH * (list.length + 1) } });
    }
    const wires = harness.wires.length;
    return { id: harness.id, name: harness.name, value: `${wires} wire${wires === 1 ? "" : "s"}`, x: at.x, y: at.y, w, h, ports, plus };
  });
}

/** Where a link to this binding starts: its export's label tip, else its drawn branch, else its pin. */
export function sourceOf(binding: { occ: string; conn: string; subport?: string | null }, pins: Map<string, SheetPin>,
  branches: SheetGroup[], labels: SheetLabel[]): Source | null {
  const same = (e: { occ: string; conn: string; subport?: string | null }) =>
    e.occ === binding.occ && e.conn === binding.conn && (e.subport ?? null) === (binding.subport ?? null);
  const label = labels.find((l) => same(l.end));
  if (label) return { ...binding, end: labelTip(label), side: label.side };
  const branch = binding.subport ? branches.find((g) => g.id === binding.subport) : undefined;
  if (branch) return { ...binding, end: branchTip(branch), side: branch.side };
  const pin = pins.get(connectorKey(binding.occ, binding.conn));
  return pin ? { ...binding, end: pin.end, side: pin.side } : null;
}

export function labelTip(label: SheetLabel): Point {
  return { x: label.at.x + (label.side === "right" ? label.w : -label.w), y: label.at.y };
}

export function branchTip(branch: SheetGroup): Point {
  return { x: branch.outer + (branch.side === "right" ? GRID : -GRID), y: (branch.top + branch.bottom) / 2 };
}

/** The port whose point is within `radius` of `at`. */
export function portAt(blocks: SheetBlock[], at: Point, radius = GRID): BlockPort | null {
  for (const block of blocks) {
    for (const port of block.ports) {
      if (Math.hypot(port.at.x - at.x, port.at.y - at.y) <= radius) return port;
    }
  }
  return null;
}

/** The add-port button under `at`. */
export function plusAt(blocks: SheetBlock[], at: Point): { harness: string; side: Side } | null {
  for (const block of blocks) {
    for (const p of block.plus) {
      const x = p.at.x + (p.side === "left" ? 1.6 : -1.6);
      if (Math.hypot(x - at.x, p.at.y - at.y) <= 1.1) return { harness: block.id, side: p.side };
    }
  }
  return null;
}

export function blockAt(blocks: SheetBlock[], at: Point): SheetBlock | null {
  for (const block of [...blocks].reverse()) {
    if (at.x >= block.x && at.x <= block.x + block.w && at.y >= block.y && at.y <= block.y + block.h) return block;
  }
  return null;
}
