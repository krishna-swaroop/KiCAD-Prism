/** Where the side panel's drawings put things. */
import type { Point3, Seat, ViewHarness } from "./api";

export interface Cavity { number: string; /** mm from the top left of what is drawn. */ x: number; y: number }

const dot = (a: Point3, b: Point3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = ([a, b, c]: Point3, [x, y, z]: Point3): Point3 => [b * z - c * y, c * x - a * z, a * y - b * x];
const inOrder = (a: string, b: string) => a.localeCompare(b, undefined, { numeric: true });

/** The contacts of a harness's connector as seen from behind it, where its wires go in, pin 1's end of the rows at the left.
 *  Null when not every contact has a place of its own: half a pinout, or one on top of another, would mislead. */
export function faceOf(seat: Seat | null, pins: readonly string[]): Cavity[] | null {
  if (!seat?.pins || !seat.housing || pins.length < 2 || pins.some((n) => !seat.pins![n])) return null;
  // Behind it is out of what it mates, looking back at that. The frame is right-handed, so up is right × ahead.
  const ahead = seat.normal.map((v) => -v) as Point3;
  const right = seat.housing.key.map((v) => -v) as Point3;
  const up = cross(right, ahead);
  const flat = [...pins].sort(inOrder).map((number) => ({ number, x: dot(seat.pins![number], right), y: -dot(seat.pins![number], up) }));
  const [left, top] = [Math.min(...flat.map((c) => c.x)), Math.min(...flat.map((c) => c.y))];
  const face = flat.map((c) => ({ number: c.number, x: c.x - left, y: c.y - top }));
  return face.some((c, i) => face.slice(i + 1).some((d) => Math.hypot(c.x - d.x, c.y - d.y) < 0.2)) ? null : face;
}

/** One circle of a cross section; a `group` is the outline of a cable or twist, whose wires follow it. */
export interface Disc { id: string; x: number; y: number; d: number; group?: "cable" | "twist" }

/** Circles close round the middle, the big ones first. */
export function packed(sizes: readonly { id: string; d: number }[]): Disc[] {
  const out: Disc[] = [];
  for (const { id, d } of [...sizes].sort((a, b) => b.d - a.d)) {
    if (!out.length) { out.push({ id, d, x: 0, y: 0 }); continue; }
    // Beside one already there, close to the middle; on a turn fine enough to fall between two.
    let best: Disc | null = null;
    for (const near of out) {
      const away = (near.d + d) / 2;
      for (let i = 0; i < 48; i += 1) {
        const at = (Math.PI * i) / 24;
        const spot = { id, d, x: near.x + away * Math.cos(at), y: near.y + away * Math.sin(at) };
        if (best && Math.hypot(best.x, best.y) <= Math.hypot(spot.x, spot.y)) continue;
        if (out.every((o) => Math.hypot(o.x - spot.x, o.y - spot.y) >= (o.d + d) / 2 - 1e-6)) best = spot;
      }
    }
    out.push(best!);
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
  const edge = (axis: "x" | "y", way: 1 | -1) => way * Math.max(...discs.map((c) => way * c[axis] + c.d / 2));
  const [x, y] = [(edge("x", 1) + edge("x", -1)) / 2, (edge("y", 1) + edge("y", -1)) / 2];
  const by = room.d / (2 * Math.max(...discs.map((c) => Math.hypot(c.x - x, c.y - y) + c.d / 2)));
  return discs.map((c) => ({ ...c, d: c.d * by, x: room.x + (c.x - x) * by, y: room.y + (c.y - y) * by }));
}

const UNKNOWN_MM = 1;
/** Above this many the drawing says nothing a count does not. */
const MOST = 160;

/** A cut through `wires`: as the engine laid them out in a routed bundle, else packed here. */
export function sectionOf(harness: Pick<ViewHarness, "wires" | "cables">, wires: readonly string[], laid?: readonly { id: string; x: number; y: number; d: number }[] | null): { discs: Disc[]; diameterMm: number } | null {
  if (!wires.length || wires.length > MOST) return null;
  const inside = new Set(wires);
  const groups = harness.cables.map((c) => ({ ...c, own: c.wires.filter((id) => inside.has(id) && harness.wires.find((w) => w.id === id)?.core !== "S") })).filter((c) => c.own.length > 1 || (c.kind === "cable" && c.own.length));
  // A twist within a cable is drawn in the cable, not beside it.
  const jacketed = new Set(groups.filter((g) => g.kind === "cable").flatMap((g) => g.own));
  const outer = groups.filter((g) => g.kind === "cable" || !g.own.some((id) => jacketed.has(id)));
  const grouped = new Set(groups.flatMap((g) => harness.cables.find((c) => c.id === g.id)!.wires));
  const size = (id: string) => harness.wires.find((w) => w.id === id)?.diameterMm ?? UNKNOWN_MM;
  const across = (own: string[]) => Math.max(...own.map(size)) * (own.length > 1 ? 1 + 1 / Math.sin(Math.PI / own.length) : 1.25);
  const known = laid && [...outer.map((g) => g.id), ...wires.filter((id) => !grouped.has(id))].every((id) => laid.some((l) => l.id === id));
  const top = known ? laid.map((l) => ({ ...l })) : packed([...outer.map((g) => ({ id: g.id, d: g.kind === "cable" ? g.odMm ?? across(g.own) * 1.15 : across(g.own) })), ...wires.filter((id) => !grouped.has(id)).map((id) => ({ id, d: size(id) }))]);
  const filled = (disc: Disc): Disc[] => {
    const group = groups.find((g) => g.id === disc.id);
    if (!group) return [disc];
    if (group.kind !== "cable") return [{ ...disc, group: "twist" }, ...ringed(group.own, disc)];
    const room = { ...disc, d: disc.d * 0.88 };
    const twists = groups.filter((g) => g.kind !== "cable" && g.own.every((id) => group.own.includes(id)));
    const loose = group.own.filter((id) => !twists.some((t) => t.own.includes(id)));
    const cores = twists.length ? within(packed([...twists.map((t) => ({ id: t.id, d: across(t.own) })), ...loose.map((id) => ({ id, d: size(id) }))]), room).flatMap(filled) : ringed(loose, room);
    return [{ ...disc, group: "cable" }, ...cores];
  };
  const discs = top.flatMap(filled);
  return { discs, diameterMm: 2 * Math.max(...discs.map((c) => Math.hypot(c.x, c.y) + c.d / 2)) };
}
