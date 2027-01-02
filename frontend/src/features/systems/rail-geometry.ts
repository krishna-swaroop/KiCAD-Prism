/** Where the side panel's drawings put things. */
import type { Point3, Seat, ViewHarness } from "./api";

export interface Cavity { number: string; /** mm from the top left of what is drawn. */ x: number; y: number }

const dot = (a: Point3, b: Point3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = ([a, b, c]: Point3, [x, y, z]: Point3): Point3 => [b * z - c * y, c * x - a * z, a * y - b * x];
const inOrder = (a: string, b: string) => a.localeCompare(b, undefined, { numeric: true });

const OVERLAP_MM = 0.2;
const OVERLAP_SQ = OVERLAP_MM * OVERLAP_MM;

/** The contacts of a harness's connector as seen from behind it, where its wires go in, pin 1's end of the rows at the left.
 *  Null when not every contact has a place of its own: half a pinout, or one on top of another, would mislead. */
export function faceOf(seat: Seat | null, pins: readonly string[]): Cavity[] | null {
  if (!seat?.pins || !seat.housing || pins.length < 2 || pins.some((n) => !seat.pins![n])) return null;
  // Behind it is out of what it mates, looking back at that. The frame is right-handed, so up is right × ahead.
  const ahead = seat.normal.map((v) => -v) as Point3;
  const right = seat.housing.key.map((v) => -v) as Point3;
  const up = cross(right, ahead);
  const flat = [...pins].sort(inOrder).map((number) => ({ number, x: dot(seat.pins![number], right), y: -dot(seat.pins![number], up) }));
  let left = Infinity;
  let top = Infinity;
  for (let i = 0; i < flat.length; i += 1) {
    if (flat[i].x < left) left = flat[i].x;
    if (flat[i].y < top) top = flat[i].y;
  }
  const face: Cavity[] = new Array(flat.length);
  // Spatial grid with cell size OVERLAP_MM: any pair within OVERLAP_MM lies in the same or an adjacent cell.
  const cells = new Map<string, Cavity[]>();
  for (let i = 0; i < flat.length; i += 1) {
    const c: Cavity = { number: flat[i].number, x: flat[i].x - left, y: flat[i].y - top };
    face[i] = c;
    const gx = Math.floor(c.x / OVERLAP_MM);
    const gy = Math.floor(c.y / OVERLAP_MM);
    for (let dx = -1; dx <= 1; dx += 1) {
      for (let dy = -1; dy <= 1; dy += 1) {
        const bucket = cells.get(`${gx + dx},${gy + dy}`);
        if (!bucket) continue;
        for (let k = 0; k < bucket.length; k += 1) {
          const ox = c.x - bucket[k].x;
          const oy = c.y - bucket[k].y;
          if (ox * ox + oy * oy < OVERLAP_SQ) return null;
        }
      }
    }
    const key = `${gx},${gy}`;
    let bucket = cells.get(key);
    if (!bucket) cells.set(key, (bucket = []));
    bucket.push(c);
  }
  return face;
}

/** Minimum centre-to-centre distance between cavities, capped at 5 mm. */
export function minPitch(cavities: readonly Cavity[], cap = 5): number {
  const n = cavities.length;
  if (n < 2) return cap;
  const sorted = [...cavities].sort((a, b) => a.x - b.x);
  let bestSq = cap * cap;
  for (let i = 0; i < n; i += 1) {
    const a = sorted[i];
    for (let j = i + 1; j < n; j += 1) {
      const dx = sorted[j].x - a.x;
      if (dx * dx >= bestSq) break;
      const dy = sorted[j].y - a.y;
      const d2 = dx * dx + dy * dy;
      if (d2 < bestSq) bestSq = d2;
    }
  }
  return Math.sqrt(bestSq);
}

/** One circle of a cross section; a `group` is the outline of a cable or twist, whose wires follow it. */
export interface Disc { id: string; x: number; y: number; d: number; group?: "cable" | "twist" }

const ANGLES = 48;
const COS = Float64Array.from({ length: ANGLES }, (_, i) => Math.cos((Math.PI * i) / 24));
const SIN = Float64Array.from({ length: ANGLES }, (_, i) => Math.sin((Math.PI * i) / 24));

/** Circles close round the middle, the big ones first. */
export function packed(sizes: readonly { id: string; d: number }[]): Disc[] {
  const out: Disc[] = [];
  const outR: number[] = [];
  for (const { id, d } of [...sizes].sort((a, b) => b.d - a.d)) {
    if (!out.length) { out.push({ id, d, x: 0, y: 0 }); outR.push(0); continue; }
    // Beside one already there, close to the middle; on a turn fine enough to fall between two.
    let bestX = 0;
    let bestY = 0;
    let bestD2 = Infinity;
    let bestDist = Infinity;
    const placed = out.length;
    for (let k = 0; k < placed; k += 1) {
      const near = out[k];
      const away = (near.d + d) / 2;
      if (outR[k] - away >= bestDist) continue;
      for (let i = 0; i < ANGLES; i += 1) {
        const sx = near.x + away * COS[i];
        const sy = near.y + away * SIN[i];
        const d2 = sx * sx + sy * sy;
        if (d2 >= bestD2) continue;
        let clear = true;
        for (let j = 0; j < placed; j += 1) {
          const o = out[j];
          const min = (o.d + d) / 2 - 1e-6;
          if (min <= 0) continue;
          const dx = o.x - sx;
          const dy = o.y - sy;
          if (dx * dx + dy * dy < min * min) { clear = false; break; }
        }
        if (clear) {
          bestX = sx;
          bestY = sy;
          bestD2 = d2;
          bestDist = Math.sqrt(d2);
        }
      }
    }
    out.push({ id, d, x: bestX, y: bestY });
    outR.push(bestDist);
  }
  return out;
}

/** Equal circles in a ring inside a circle of diameter `d`, as the wires of a twist or cable lie. */
function ringed(ids: readonly string[], { x, y, d }: Disc): Disc[] {
  if (ids.length < 2) return ids.map((id) => ({ id, x, y, d: d * 0.8 }));
  const r = d / 2 / (1 + 1 / Math.sin(Math.PI / ids.length));
  return ids.map((id, i) => {
    const at = (2 * Math.PI * i) / ids.length - Math.PI / 2;
    return { id, d: 2 * r, x: x + (d / 2 - r) * Math.cos(at), y: y + (d / 2 - r) * Math.sin(at) };
  });
}

/** The same circles moved and scaled to fill `room`. */
function within(discs: readonly Disc[], room: Disc): Disc[] {
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (let i = 0; i < discs.length; i += 1) {
    const c = discs[i];
    const r = c.d / 2;
    if (c.x - r < minX) minX = c.x - r;
    if (c.x + r > maxX) maxX = c.x + r;
    if (c.y - r < minY) minY = c.y - r;
    if (c.y + r > maxY) maxY = c.y + r;
  }
  const [x, y] = [(maxX + minX) / 2, (maxY + minY) / 2];
  let maxRadius = 0;
  for (let i = 0; i < discs.length; i += 1) {
    const c = discs[i];
    const rad = Math.hypot(c.x - x, c.y - y) + c.d / 2;
    if (rad > maxRadius) maxRadius = rad;
  }
  const by = room.d / (2 * maxRadius);
  return discs.map((c) => ({ ...c, d: c.d * by, x: room.x + (c.x - x) * by, y: room.y + (c.y - y) * by }));
}

const UNKNOWN_MM = 1;
/** Above this many the drawing says nothing a count does not. */
const MOST = 160;

/** A cut through `wires`: as the engine laid them out in a routed bundle, else packed here. */
export function sectionOf(harness: Pick<ViewHarness, "wires" | "cables">, wires: readonly string[], laid?: readonly { id: string; x: number; y: number; d: number }[] | null): { discs: Disc[]; diameterMm: number } | null {
  if (!wires.length || wires.length > MOST) return null;
  const inside = new Set(wires);
  const wireById = new Map(harness.wires.map((w) => [w.id, w]));
  const groups: (ViewHarness["cables"][number] & { own: string[] })[] = [];
  const jacketed = new Set<string>();
  const grouped = new Set<string>();
  for (const c of harness.cables) {
    const own = c.wires.filter((id) => inside.has(id) && wireById.get(id)?.core !== "S");
    if (own.length > 1 || (c.kind === "cable" && own.length)) {
      groups.push({ ...c, own });
      for (const id of c.wires) grouped.add(id);
      if (c.kind === "cable") for (const id of own) jacketed.add(id);
    }
  }
  const groupById = new Map(groups.map((g) => [g.id, g]));
  // A twist within a cable is drawn in the cable, not beside it.
  const outer = groups.filter((g) => g.kind === "cable" || !g.own.some((id) => jacketed.has(id)));
  const size = (id: string) => wireById.get(id)?.diameterMm ?? UNKNOWN_MM;
  const across = (own: string[]) => {
    let maxSize = 0;
    for (let i = 0; i < own.length; i += 1) {
      const s = size(own[i]);
      if (s > maxSize) maxSize = s;
    }
    return maxSize * (own.length > 1 ? 1 + 1 / Math.sin(Math.PI / own.length) : 1.25);
  };
  const looseOuter = wires.filter((id) => !grouped.has(id));
  const laidIds = laid ? new Set(laid.map((l) => l.id)) : null;
  const known = laid && laidIds !== null && outer.every((g) => laidIds.has(g.id)) && looseOuter.every((id) => laidIds.has(id));
  const top = known ? laid.map((l) => ({ ...l })) : packed([
    ...outer.map((g) => ({ id: g.id, d: g.kind === "cable" ? g.odMm ?? across(g.own) * 1.15 : across(g.own) })),
    ...looseOuter.map((id) => ({ id, d: size(id) })),
  ]);
  const filled = (disc: Disc): Disc[] => {
    const group = groupById.get(disc.id);
    if (!group) return [disc];
    if (group.kind !== "cable") return [{ ...disc, group: "twist" }, ...ringed(group.own, disc)];
    const room = { ...disc, d: disc.d * 0.88 };
    const ownSet = new Set(group.own);
    const twists = groups.filter((g) => g.kind !== "cable" && g.own.every((id) => ownSet.has(id)));
    const twisted = new Set(twists.flatMap((t) => t.own));
    const loose = group.own.filter((id) => !twisted.has(id));
    const cores = twists.length ? within(packed([...twists.map((t) => ({ id: t.id, d: across(t.own) })), ...loose.map((id) => ({ id, d: size(id) }))]), room).flatMap(filled) : ringed(loose, room);
    return [{ ...disc, group: "cable" }, ...cores];
  };
  const discs = top.flatMap(filled);
  let maxExtent = 0;
  for (let i = 0; i < discs.length; i += 1) {
    const c = discs[i];
    const ext = Math.hypot(c.x, c.y) + c.d / 2;
    if (ext > maxExtent) maxExtent = ext;
  }
  return { discs, diameterMm: 2 * maxExtent };
}
