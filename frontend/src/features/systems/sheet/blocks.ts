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
  /** No path round the bodies: drawn on its lane, marked. */
  blocked?: boolean;
}

function up(value: number): number {
  return Math.ceil(value / PITCH - 1e-9) * PITCH;
}

type DocEnd = NonNullable<SystemDocument["harnesses"]>[number]["ends"][number];

/** A port's default side with nothing to face: the first port left and the rest right (the engine's default). */
export function sideOf(end: DocEnd, index: number): Side {
  return end.side ?? (index === 0 ? "left" : "right");
}

function portLabel(end: DocEnd, names: Map<string, string>, subports: Map<string, string>): string {
  if (!end.occ || !end.conn) return end.id;
  const sub = end.subport ? `{${subports.get(end.subport) ?? end.subport}}` : "";
  return `${names.get(end.occ) ?? end.occ}·${end.conn}${sub}`;
}

function snapTo(value: number): number {
  return Math.round(value / PITCH) * PITCH;
}

function overlaps(a: { x: number; y: number; w: number; h: number }, b: { x: number; y: number; w: number; h: number }): boolean {
  return a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
}

/** How far a block placed between its ends may step down to clear a body, in steps. */
const CLEAR_STEPS = 64;

/**
 * Harness blocks. A port with no stored side faces what it binds: left when its source lies
 * left of the block's centre (S1). A block never placed by hand sits midway between its bound
 * sources, stepped down clear of `walls` (S2); with nothing bound it takes its grid slot.
 */
export function harnessBlocks(document: SystemDocument, origin: (id: string, index: number) => Point, first: number,
  options: {
    stored?: (id: string) => boolean;
    source?: (end: DocEnd) => Point | null;
    walls?: { x: number; y: number; w: number; h: number }[];
  } = {}): SheetBlock[] {
  const names = new Map((document.occurrences ?? []).map((o) => [o.id, o.name]));
  const subports = new Map((document.subports ?? []).map((s) => [s.id, s.name]));
  const walls = [...(options.walls ?? [])];
  return (document.harnesses ?? []).map((harness, index) => {
    const stored = options.stored?.(harness.id) ?? true;
    const authored = document.layout?.[harness.id];
    const sources = harness.ends.map((e) => options.source?.(e) ?? null);
    const known = sources.filter((p): p is Point => p !== null);
    const labels = harness.ends.map((e) => portLabel(e, names, subports));
    const sized = (centre: number | null) => {
      const sided = harness.ends.map((e, i) => {
        const src = sources[i];
        const side: Side = e.side ?? (centre !== null && src ? (src.x < centre ? "left" : "right") : sideOf(e, i));
        return { e, side, label: labels[i] };
      });
      const left = sided.filter((p) => p.side === "left");
      const right = sided.filter((p) => p.side === "right");
      const longest = (list: typeof left) => Math.max(0, ...list.map((p) => p.label.length));
      // As large as the author made it, never smaller than its ports and name need.
      const w = Math.max(up(Math.max(15.24, (longest(left) + longest(right)) * CHAR + 4 * PITCH, harness.name.length * CHAR * 1.2)),
        authored?.w ?? 0);
      const h = Math.max(PITCH * (Math.max(left.length, right.length) + 2), authored?.h ?? 0);
      return { left, right, w, h };
    };
    let at = origin(harness.id, first + index);
    let shape;
    if (!stored && known.length > 0) {
      const cx = known.reduce((sum, p) => sum + p.x, 0) / known.length;
      const cy = known.reduce((sum, p) => sum + p.y, 0) / known.length;
      shape = sized(cx);
      at = { x: snapTo(cx - shape.w / 2), y: snapTo(cy - shape.h / 2) };
      for (let step = 0; step < CLEAR_STEPS && walls.some((b) => overlaps({ ...at, w: shape!.w, h: shape!.h }, b)); step += 1) {
        at = { x: at.x, y: at.y + 2 * PITCH };
      }
    } else {
      const first = sized(null);
      shape = known.length > 0 ? sized(at.x + first.w / 2) : first;
    }
    const { left, right, w, h } = shape;
    walls.push({ x: at.x, y: at.y - PITCH, w, h: h + 2 * PITCH });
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
  if (branch) return { ...binding, end: branch.tip, side: branch.side };
  const pin = pins.get(connectorKey(binding.occ, binding.conn));
  return pin ? { ...binding, end: pin.end, side: pin.side } : null;
}

export function labelTip(label: SheetLabel): Point {
  return { x: label.at.x + (label.side === "right" ? label.w : -label.w), y: label.at.y };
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
