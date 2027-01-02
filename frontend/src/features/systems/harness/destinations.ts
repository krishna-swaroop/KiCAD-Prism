/** The connection table on each card of the wiring view: where a pin's wire goes, and what it can go to. */
import type { ViewHarness, ViewWire, WireEnd } from "../api";
import { NODE_NAMES, SIDES, designator, endOf, endTitle, leaf, netAt, nodeOf, pinOf, pinText, pointKey, samePoint, unconnected, wiresAt } from "./model";

export interface Destination { wire: ViewWire; side: "a" | "b"; to: WireEnd }

/** The far end of each wire on a pin. */
export const destinations = (h: ViewHarness, from: WireEnd): Destination[] => (
  wiresAt(h, from).map((wire) => (samePoint(wire.a, from) ? { wire, side: "b", to: wire.b } : { wire, side: "a", to: wire.a })));

/** `C2 J1`, or `S1`. */
export function placeName(h: ViewHarness, id: string): string {
  const conn = endOf(h, id)?.conn;
  return conn ? `${designator(id)} ${conn}` : designator(id);
}

/** The same in a cell: a connector's own name, without its board. */
export const placeCode = (h: ViewHarness, id: string): string => [designator(id), endOf(h, id)?.conn?.split(" ").at(-1)].filter(Boolean).join(" ");

/** Whether a place has named pins rather than a single landing. */
export function hasPins(h: ViewHarness, id: string): boolean {
  const end = endOf(h, id);
  if (end) return end.kind !== "terminal" && end.kind !== "lead";
  const node = nodeOf(h, id);
  return !!(node && SIDES[node.kind]);
}

/** What can be said of a place's pins; null where a wire just ends. */
export function pinsOf(h: ViewHarness, id: string): string[] | null {
  const end = endOf(h, id);
  if (end) return end.kind === "terminal" || end.kind === "lead" ? null : end.pins.map((p) => p.number);
  const node = nodeOf(h, id);
  return (node && SIDES[node.kind]) ?? null;
}

export interface Option { value: string; code: string; label: string; detail?: string; /** Its heading in the list. */ group?: string; /** Someone or something else has it. */ held?: boolean }

const holds = (option: Option, words: string[]) => {
  const text = `${option.group ?? ""} ${option.code} ${option.label} ${option.detail ?? ""}`.toLowerCase();
  return words.every((w) => text.includes(w));
};

/** The options that hold every word typed; one whose code is just that comes first. */
export function filtered(options: Option[], text: string): Option[] {
  const typed = text.trim().toLowerCase();
  if (!typed) return options;
  const found = options.filter((o) => holds(o, typed.split(/\s+/)));
  const rank = (o: Option) => { const parts = o.code.toLowerCase().split(" "); return parts.includes(typed) ? 0 : parts.some((p) => p.startsWith(typed)) ? 1 : 2; };
  const best = new Map<string | undefined, number>();
  for (const o of found) best.set(o.group, Math.min(best.get(o.group) ?? 3, rank(o)));
  const order = [...best.keys()];
  // A group stays together, the one with the best match first.
  return [...found].sort((p, q) => (p.group === q.group ? rank(p) - rank(q) : best.get(p.group)! - best.get(q.group)! || order.indexOf(p.group) - order.indexOf(q.group)));
}

/** Everything a wire from `from` can go to: what is proposed for it first, its own connector last. */
export function placeOptions(h: ViewHarness, from: WireEnd): Option[] {
  const meant = new Set(proposed(h, from).map((p) => p.at));
  const linked = new Set(h.proposed.concat(h.wires as never[]).flatMap((w) => (w.a.at === from.at ? [w.b.at] : w.b.at === from.at ? [w.a.at] : [])));
  const rank = (id: string) => (id === from.at ? 3 : meant.has(id) ? 0 : linked.has(id) ? 1 : 2);
  const all = [
    ...h.ends.map((e) => ({ value: e.id, code: placeName(h, e.id), label: endTitle(e) })),
    ...h.nodes.filter((n) => n.kind !== "branch").map((n) => ({ value: n.id, code: designator(n.id), label: n.label ?? n.value ?? NODE_NAMES[n.kind] })),
  ].filter((o) => hasPins(h, o.value) || o.value !== from.at);
  return all.sort((p, q) => rank(p.value) - rank(q.value));
}

function proposed(h: ViewHarness, from: WireEnd): WireEnd[] {
  return h.proposed.flatMap((p) => (samePoint(p.a, from) ? [p.b] : samePoint(p.b, from) ? [p.a] : []));
}

/** The pins of `at`: the proposed one and those on the same net first, then the free ones, then those with a wire, then the reserved. */
export function pinOptions(h: ViewHarness, from: WireEnd, at: string): Option[] {
  const meant = new Set(proposed(h, from).map(pointKey));
  const net = netAt(h, from)?.toLowerCase();
  const own = new Set(destinations(h, from).map((d) => pointKey(d.to)));
  return (pinsOf(h, at) ?? []).flatMap((cavity) => {
    const point = { at, cavity };
    if (samePoint(point, from)) return [];
    const pin = pinOf(h, point);
    const pk = pointKey(point);
    const allWires = wiresAt(h, point);
    const wires = own.has(pk) ? [] : allWires;
    const pinNet = pin && !unconnected(pin.net) ? leaf(pin.net) : null;
    const name = pinNet ?? pin?.name ?? "";
    const pointNet = pinNet ?? allWires.find((w) => w.signal)?.signal ?? null;
    const same = !!net && pointNet?.toLowerCase() === net;
    const rank = pin?.reserved ? 4 : wires.length ? 3 : meant.has(pk) ? 0 : same ? 1 : 2;
    const detail = pin?.reserved ? "Reserved" : wires.length ? wires.map((w) => w.designator).join(", ") : undefined;
    return [{ rank, option: { value: cavity, code: pinText(cavity), label: name, ...(detail ? { detail, held: true } : {}) } }];
  }).sort((p, q) => p.rank - q.rank).map((o) => o.option);
}
