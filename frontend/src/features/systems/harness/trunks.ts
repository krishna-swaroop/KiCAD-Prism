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

  const twistCounts = new Map<string, number>();
  if (group.kind !== "twist") {
    for (const o of cores) {
      const tw = o.wire.twist;
      if (tw) twistCounts.set(tw, (twistCounts.get(tw) ?? 0) + 1);
    }
  }
  const slots: Slot[] = [];
  const slotById = new Map<string, Slot>();
  for (const m of [...cores].sort((a, b) => down * (a.ends[0].y - b.ends[0].y))) {
    const tw = m.wire.twist;
    const id = group.kind === "twist" ? group.id : tw && (twistCounts.get(tw) ?? 0) > 1 ? tw : null;
    const slot = id === null ? undefined : slotById.get(id);
    if (slot) slot.members.push(m);
    else {
      const next: Slot = { id, members: [m], half: 0 };
      slots.push(next);
      if (id !== null) slotById.set(id, next);
    }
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
    const swung = slot.id === null ? 0 : swing(n);
    const fullTurn = 2 * Math.PI * turns;
    slot.members.forEach((m, k) => {
      const startAngle = starts[k];
      const trunkParts: string[] = new Array(steps + 1);
      const subPoints: Point[] = [];
      let firstPt!: Point;
      let lastPt!: Point;
      let backStr = "";
      let frontStr = "";
      if (swung === 0) {
        const off = centre * scale;
        for (let i = 0; i <= steps; i += 1) {
          const sp = spine[i];
          const ac = across[i];
          const x = sp.x + ac.x * off;
          const y = sp.y + ac.y * off;
          if (i === 0) firstPt = { x, y };
          if (i === steps) lastPt = { x, y };
          if (i % 4 === 0) subPoints.push({ x, y });
          trunkParts[i] = `${i ? "L" : "M"}${tenth(x)} ${tenth(y)}`;
        }
        frontStr = trunkParts.join("");
      } else {
        const backParts: string[] = [];
        const frontParts: string[] = [];
        let curOver = false;
        for (let i = 0; i <= steps; i += 1) {
          const sp = spine[i];
          const ac = across[i];
          const off = (centre + swung * Math.sin(startAngle + (fullTurn * i) / steps)) * scale;
          const x = sp.x + ac.x * off;
          const y = sp.y + ac.y * off;
          if (i === 0) firstPt = { x, y };
          if (i === steps) lastPt = { x, y };
          if (i % 4 === 0) subPoints.push({ x, y });
          const coord = `${tenth(x)} ${tenth(y)}`;
          trunkParts[i] = `${i ? "L" : "M"}${coord}`;
          if (i === 0) {
            curOver = Math.cos(startAngle + (fullTurn * 0.5) / steps) >= 0;
            (curOver ? frontParts : backParts).push(`M${coord}`);
          } else {
            (curOver ? frontParts : backParts).push(`L${coord}`);
            if (i < steps) {
              const over = Math.cos(startAngle + (fullTurn * (i + 0.5)) / steps) >= 0;
              if (over !== curOver) {
                curOver = over;
                (curOver ? frontParts : backParts).push(`M${coord}`);
              }
            }
          }
        }
        backStr = backParts.join("");
        frontStr = frontParts.join("");
      }
      const trunkStr = swung === 0 ? frontStr : trunkParts.join("");
      const [head, tail] = [fan(m.ends[0], from.dir, firstPt), fan(m.ends[1], to.dir, lastPt)];
      const headStr = path(head);
      const tailStr = path(tail);
      strands.set(m.wire.id, {
        d: headStr + trunkStr + tailStr, fans: headStr + tailStr, back: backStr, front: frontStr,
        points: [...sampled(head, 8), ...subPoints, ...sampled(tail, 8).reverse()],
      });
    });
  }
  // The braid is the shield, so its wires end on the jacket.
  for (const m of shields) {
    const [head, tail] = [fan(m.ends[0], from.dir, { x: from.x, y: from.y + (width / 2) * Math.sign(m.ends[0].y - from.y || 1) }), fan(m.ends[1], to.dir, { x: to.x, y: to.y + (width / 2) * Math.sign(m.ends[1].y - to.y || 1) })];
    const headStr = path(head);
    const tailStr = path(tail);
    strands.set(m.wire.id, { d: headStr + tailStr, fans: headStr + tailStr, back: "", front: "", points: [...sampled(head, 8), ...rough, ...sampled(tail, 8).reverse()] });
  }
  return { id: group.id, middle, width, twists, strands };
}

export function trunksOf(h: Pick<ViewHarness, "wires" | "cables">, ports: ReadonlyMap<string, Port>, kept: Kept = new Map()): Trunks {
  const out: Trunks = { trunks: [], strands: new Map() };
  if (!h.cables.length) return out;
  const wireIndex = new Map<string, { wire: ViewWire; order: number }>();
  for (let i = 0; i < h.wires.length; i += 1) wireIndex.set(h.wires[i].id, { wire: h.wires[i], order: i });
  const taken = new Set<string>();
  const labels: Point[] = [];
  // Cables first: a twist inside one is drawn there.
  for (const group of [...h.cables].sort((a, b) => Number(b.kind === "cable") - Number(a.kind === "cable"))) {
    const seen = new Set<string>();
    const found: { wire: ViewWire; order: number }[] = [];
    let ordered = true;
    for (const id of group.wires) {
      if (taken.has(id) || seen.has(id)) continue;
      const entry = wireIndex.get(id);
      if (!entry) continue;
      seen.add(id);
      if (found.length && entry.order < found[found.length - 1].order) ordered = false;
      found.push(entry);
    }
    if (!ordered) found.sort((a, b) => a.order - b.order);
    const members: Member[] = [];
    for (const { wire } of found) {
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

    let now = "";
    for (const { wire, ends } of members) {
      if (now) now += ";";
      now += `${wire.id},${wire.core ?? ""},${wire.twist ?? ""},${ends[0].x},${ends[0].y},${ends[0].dir},${ends[1].x},${ends[1].y},${ends[1].dir}`;
    }
    now += String(group.shielded);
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
