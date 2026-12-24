/** Wires that belong together, drawn so in the wiring view: they come together by each connector, run as one and part again.
 *  A twist's wind over and under each other; a cable's run side by side in its jacket, a pair inside it still twisted. */
import type { ViewHarness, ViewWire } from "../api";
import { along, curve, path, type Point, type Port } from "./geometry";
import { pointKey } from "./model";

export interface Strand {
  /** From one pin to the other. */
  d: string;
  points: Point[];
  /** The two ends, where the wire is on its own. */
  fans: string;
  /** What passes under the others of its twist, and over them. All of it is over when it is in none. */
  back: string; front: string;
}
export interface Trunk { id: string; /** Along its middle. */ d: string; width: number; label: Point; /** Of the twists inside a cable. */ inner: { id: string; label: Point }[] }
export interface Trunks { trunks: Trunk[]; strands: Map<string, Strand> }

/** px between cores in a jacket, and for a twist how far a wire swings and how long a turn is. */
const LANE = 5.5;
const swing = (n: number) => (n < 2 ? 0 : Math.min(4 + (n - 2) * 1.1, 12));
const turn = (n: number) => 30 + Math.max(0, n - 2) * 7;
const STEP = 4;
/** Points along the longest trunk, and the fewest a turn still looks round with. */
const MOST = 240;
const ROUND = 7;

const mean = (all: number[]) => all.reduce((sum, v) => sum + v, 0) / all.length;
const tenth = (v: number) => Math.round(v * 10) / 10;
function line(points: readonly Point[]): string {
  let d = "";
  for (const p of points) d += `${d ? "L" : "M"}${tenth(p.x)} ${tenth(p.y)}`;
  return d;
}

type Line = [Point, Point, Point, Point];
interface Member { wire: ViewWire; ends: [Port, Port] }

/** Where wires from these ports have come together: farther out the more apart they start. */
function gather(ports: Port[], far: Port[]): Port {
  const [x, y, other] = [mean(ports.map((p) => p.x)), mean(ports.map((p) => p.y)), mean(far.map((p) => p.x))];
  const dir = Math.sign(ports.reduce((sum, p) => sum + p.dir, 0)) || Math.sign(other - x) || 1;
  const edge = dir > 0 ? Math.max(...ports.map((p) => p.x)) : Math.min(...ports.map((p) => p.x));
  const spread = Math.max(...ports.map((p) => Math.abs(p.y - y)));
  const room = Math.max(24, (other - edge) * dir * 0.3);
  return { x: edge + dir * Math.min(room, 34 + spread * 0.5), y, dir };
}

/** From a pin into the trunk, level at both ends. */
const fan = (p: Port, dir: number, to: Point): Line => {
  const reach = Math.max(8, Math.abs(to.x - p.x) * 0.5);
  return [p, { x: p.x + (p.dir || dir) * reach, y: p.y }, { x: to.x - dir * reach, y: to.y }, to];
};
const sampled = (c: Line, n: number) => Array.from({ length: n + 1 }, (_, i) => along(c, i / n));

/** A place across a trunk for one core, or for the wires of a twist. */
interface Slot { id: string | null; members: Member[]; half: number }

interface Shape { id: string; middle: Line; width: number; twists: string[]; strands: Map<string, Strand> }
/** Shapes kept from one drawing to the next, so a connector that moves redraws only what is on it. */
export type Kept = Map<string, { from: string; shape: Shape }>;

function shapeOf(group: ViewHarness["cables"][number], cores: Member[], shields: Member[]): Shape {
  const [from, to] = [gather(cores.map((m) => m.ends[0]), cores.map((m) => m.ends[1])), gather(cores.map((m) => m.ends[1]), cores.map((m) => m.ends[0]))];
  const middle = curve(from, to);
  const rough = sampled(middle, 24);
  const length = rough.slice(1).reduce((sum, p, i) => sum + Math.hypot(p.x - rough[i].x, p.y - rough[i].y), 0);
  const steps = Math.min(MOST, Math.max(12, Math.ceil(length / STEP)));
  const spine = sampled(middle, steps);
  const across = spine.map((_, i) => {
    const [p, q] = [spine[Math.max(0, i - 1)], spine[Math.min(steps, i + 1)]];
    const size = Math.hypot(q.x - p.x, q.y - p.y) || 1;
    return { x: -(q.y - p.y) / size, y: (q.x - p.x) / size };
  });
  // +1 where a step across is a step down.
  const [down, downAtEnd] = [from.dir > 0 ? 1 : -1, to.dir < 0 ? 1 : -1];

  const slots: Slot[] = [];
  for (const m of [...cores].sort((a, b) => down * (a.ends[0].y - b.ends[0].y))) {
    const id = group.kind === "twist" ? group.id : cores.filter((o) => o.wire.twist && o.wire.twist === m.wire.twist).length > 1 ? m.wire.twist! : null;
    const slot = id === null ? undefined : slots.find((s) => s.id === id);
    if (slot) slot.members.push(m); else slots.push({ id, members: [m], half: 0 });
  }
  for (const s of slots) s.half = s.id === null ? LANE / 2 : swing(s.members.length) + 2.5;
  const whole = slots.reduce((sum, s) => sum + 2 * s.half, 0);
  const scale = Math.min(1, 46 / whole);

  const width = whole * scale + (group.kind === "cable" || group.shielded ? 5 : 0);
  const twists: string[] = [];
  const strands = new Map<string, Strand>();
  let edge = -whole / 2;
  for (const slot of slots) {
    const centre = edge + slot.half;
    edge += 2 * slot.half;
    const n = slot.members.length;
    const far = [...slot.members].sort((a, b) => downAtEnd * (a.ends[1].y - b.ends[1].y));
    if (slot.id !== null && group.kind === "cable") twists.push(slot.id);
    // Each starts where its pin is, and a pair does half a turn more when its far pins are the other way round.
    const starts = Array.from({ length: n }, (_, k) => Math.PI / 2 + (2 * Math.PI * k) / n).sort((a, b) => Math.sin(a) - Math.sin(b));
    const turns = Math.max(1, Math.round(Math.min(length / turn(n), steps / ROUND))) + (n === 2 && far[0] !== slot.members[0] ? 0.5 : 0);
    slot.members.forEach((m, k) => {
      const angle = (i: number) => starts[k] + (2 * Math.PI * turns * i) / steps;
      const swung = slot.id === null ? 0 : swing(n);
      const points = spine.map((p, i) => {
        const off = (centre + swung * Math.sin(angle(i))) * scale;
        return { x: p.x + across[i].x * off, y: p.y + across[i].y * off };
      });
      const parts: { over: boolean; points: Point[] }[] = [];
      points.forEach((p, i) => {
        const over = !swung || Math.cos(angle(i + 0.5)) >= 0;
        const last = parts.at(-1);
        if (last) last.points.push(p);
        if (!last || last.over !== over) parts.push({ over, points: [p] });
      });
      const layer = (over: boolean) => parts.filter((s) => s.over === over && s.points.length > 1).map((s) => line(s.points)).join("");
      const [head, tail] = [fan(m.ends[0], from.dir, points[0]), fan(m.ends[1], to.dir, points[steps])];
      strands.set(m.wire.id, {
        d: path(head) + line(points) + path(tail), fans: path(head) + path(tail), back: layer(false), front: layer(true),
        points: [...sampled(head, 8), ...points.filter((_, i) => i % 4 === 0), ...sampled(tail, 8).reverse()],
      });
    });
  }
  // The braid is the shield, so its wires end on the jacket.
  for (const m of shields) {
    const [head, tail] = [fan(m.ends[0], from.dir, { x: from.x, y: from.y + (width / 2) * Math.sign(m.ends[0].y - from.y || 1) }), fan(m.ends[1], to.dir, { x: to.x, y: to.y + (width / 2) * Math.sign(m.ends[1].y - to.y || 1) })];
    strands.set(m.wire.id, { d: path(head) + path(tail), fans: path(head) + path(tail), back: "", front: "", points: [...sampled(head, 8), ...rough, ...sampled(tail, 8).reverse()] });
  }
  return { id: group.id, middle, width, twists, strands };
}

export function trunksOf(h: Pick<ViewHarness, "wires" | "cables">, ports: ReadonlyMap<string, Port>, kept: Kept = new Map()): Trunks {
  const out: Trunks = { trunks: [], strands: new Map() };
  const taken = new Set<string>();
  const labels: Point[] = [];
  // Cables first: a twist inside one is drawn there.
  for (const group of [...h.cables].sort((a, b) => Number(b.kind === "cable") - Number(a.kind === "cable"))) {
    const wires = h.wires.filter((w) => !taken.has(w.id) && group.wires.includes(w.id));
    const members: Member[] = [];
    for (const wire of wires) {
      const ends = [ports.get(pointKey(wire.a)), ports.get(pointKey(wire.b))];
      if (!ends[0] || !ends[1]) continue;
      const [first] = members;
      // Every wire is read the same way along, by the connector it shares with the first or else by which end is nearer.
      const turned = first && (wire.a.at === first.wire.b.at || wire.b.at === first.wire.a.at || (wire.a.at !== first.wire.a.at && wire.b.at !== first.wire.b.at
        && Math.abs(ends[1].x - first.ends[0].x) < Math.abs(ends[0].x - first.ends[0].x)));
      members.push({ wire, ends: turned ? [ends[1], ends[0]] : [ends[0], ends[1]] });
    }
    const shields = members.filter((m) => m.wire.core === "S");
    const cores = members.filter((m) => m.wire.core !== "S");
    if (!cores.length || (group.kind === "twist" && cores.length < 2)) continue;
    members.forEach((m) => taken.add(m.wire.id));

    const now = members.map(({ wire, ends }) => [wire.id, wire.core, wire.twist, ...ends.flatMap((p) => [p.x, p.y, p.dir])].join()).join(";") + String(group.shielded);
    const old = kept.get(group.id);
    const shape = old?.from === now ? old.shape : shapeOf(group, cores, shields);
    if (shape !== old?.shape) kept.set(group.id, { from: now, shape });
    const mark = (parts: number[]): Point => {
      const spots = parts.map((t) => along(shape.middle, t));
      const free = spots.find((p) => labels.every((l) => Math.abs(l.x - p.x) > 34 || Math.abs(l.y - p.y) > 18)) ?? spots[0];
      labels.push(free);
      return free;
    };
    out.trunks.push({ id: group.id, d: path(shape.middle), width: shape.width, label: mark([0.5, 0.42, 0.58, 0.34, 0.66]), inner: shape.twists.map((id) => ({ id, label: mark([0.3, 0.7, 0.22, 0.78]) })) });
    for (const [id, strand] of shape.strands) out.strands.set(id, strand);
  }
  return out;
}
