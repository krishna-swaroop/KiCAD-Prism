/** What the harness views share: how things are called, what a wire may join, and the ops an action makes. */
import type {
  EndKind, EndPin, HarnessList, NodeKind, Op, SystemDocument, ViewEnd, ViewHarness, ViewNode, ViewWire, WireEnd,
} from "../api";
import { numberer } from "./edits";
import { sum, together } from "./runs";

/** Insulation colours, as they look on the wire. */
export const WIRE_COLOURS: Record<string, string> = {
  black: "#1c1c1c", brown: "#7a4a24", red: "#d42a2a", orange: "#ee7d1a", yellow: "#f2cf1d", green: "#2c9a45", blue: "#2563d9",
  violet: "#8a3fc4", grey: "#8c9196", white: "#fafafa", pink: "#f08cb4", tan: "#cfae82",
};

export const COVERINGS = ["braid", "heat-shrink", "sleeve", "tape", "boot"];
export const NODE_NAMES: Record<NodeKind, string> = { branch: "Branch", splice: "Splice", resistor: "Resistor", diode: "Diode" };
export const END_NAMES: Record<EndKind, string> = { connector: "Connector", inline: "Patch connector", terminal: "Terminal", lead: "Flying lead" };
/** The sides a wire can take on a two-ended part. */
export const SIDES: Partial<Record<NodeKind, [string, string]>> = { resistor: ["1", "2"], diode: ["a", "k"] };

export const designator = (id: string) => id.toUpperCase();
export const samePoint = (a: WireEnd, b: WireEnd) => a.at === b.at && a.cavity === b.cavity && a.land === b.land;
export const pointKey = (e: WireEnd) => `${e.at}/${e.cavity ?? e.land ?? ""}`;
export const endOf = (h: ViewHarness, id: string): ViewEnd | undefined => h.ends.find((e) => e.id === id);
export const nodeOf = (h: ViewHarness, id: string): ViewNode | undefined => h.nodes.find((n) => n.id === id);
export const pinOf = (h: ViewHarness, e: WireEnd): EndPin | undefined => endOf(h, e.at)?.pins.find((p) => p.number === e.cavity);
export const leaf = (net: string | null | undefined) => (net ?? "").split("/").pop() ?? "";
export const unconnected = (net: string | null | undefined) => !net || net.toLowerCase().startsWith("unconnected-");
export const wiresAt = (h: ViewHarness, e: WireEnd): ViewWire[] => h.wires.filter((w) => samePoint(w.a, e) || samePoint(w.b, e));

/** `C1-12`, `S1`, `R1-2`, `C1 backshell`. */
export function pointName(e: WireEnd): string {
  if (e.land) return `${designator(e.at)} ${e.land}`;
  return e.cavity ? `${designator(e.at)}-${e.cavity}` : designator(e.at);
}

/** What an end is called next to its designator. */
export const endTitle = (e: ViewEnd) => e.label ?? e.name ?? (e.kind === "inline" ? `Mates ${designator(e.mate ?? "")}` : END_NAMES[e.kind]);

/** The net a point is on, from its board or from the wires on it. */
export function netAt(h: ViewHarness, e: WireEnd): string | null {
  const net = pinOf(h, e)?.net;
  if (net && !unconnected(net)) return leaf(net);
  return wiresAt(h, e).map((w) => w.signal).find((n) => n) ?? null;
}

export interface Refusal { message: string; /** What the author can say to have it anyway. */ fix?: "share" | "note" }

/** Why a wire cannot finish at `to`, or null. `moving` are the wires being taken there. */
export function refusal(h: ViewHarness, from: WireEnd, to: WireEnd, moving: string[] = []): Refusal | null {
  if (samePoint(from, to)) return { message: "Same pin" };
  const pin = pinOf(h, to);
  if (pin?.reserved) return { message: `${pointName(to)} is reserved`, fix: "note" };
  if (to.cavity && endOf(h, to.at)) {
    const taken = wiresAt(h, to).filter((w) => !moving.includes(w.id));
    if (taken.length) return { message: `${pointName(to)} has ${taken.map((w) => w.designator).join(", ")}`, fix: "share" };
  }
  if (moving.length && h.wires.some((w) => moving.includes(w.id) && (samePoint(w.a, to) || samePoint(w.b, to)))) {
    return { message: `${designator(moving[0])} ends there already` };
  }
  return null;
}

/** Two nets with different names; ends without a net say nothing. */
export function netsDiffer(h: ViewHarness, a: WireEnd, b: WireEnd): boolean {
  const [x, y] = [netAt(h, a), netAt(h, b)];
  return x !== null && y !== null && x.toLowerCase() !== y.toLowerCase();
}

/** `C1-12`, `J4 12` or `S1` as a point of the harness. */
export function parsePoint(h: ViewHarness, text: string): WireEnd | { error: string } {
  const wanted = text.trim();
  const named = (name: string) => {
    const needle = name.toLowerCase();
    const exact = h.ends.find((e) => e.id === needle) ?? h.nodes.find((n) => n.id === needle && n.kind !== "branch");
    if (exact) return [exact];
    return h.ends.filter((e) => [e.conn, e.name, e.label].some((n) => n?.toLowerCase() === needle));
  };
  for (let i = wanted.length; i > 0; i -= 1) {
    if (i < wanted.length && !/[\s:./-]/.test(wanted[i])) continue;
    const found = named(wanted.slice(0, i).trim());
    if (found.length > 1) return { error: `${wanted.slice(0, i)} is ${found.map((f) => designator(f.id)).join(" or ")}` };
    if (!found.length) continue;
    const at = found[0].id;
    const cavity = wanted.slice(i).replace(/^[\s:./-]+/, "");
    const end = endOf(h, at);
    const node = nodeOf(h, at);
    if (node?.kind === "splice" || end?.kind === "terminal" || end?.kind === "lead") return cavity ? { error: `${designator(at)} has no pins` } : { at };
    if (!cavity) return { error: `Which pin of ${designator(at)}` };
    if (/^(backshell|open)$/i.test(cavity) && end) return { at, land: cavity.toLowerCase() as WireEnd["land"] };
    const known = end ? end.pins.map((p) => p.number) : SIDES[node!.kind]!;
    const hit = known.find((n) => n.toLowerCase() === cavity.toLowerCase());
    return hit ? { at, cavity: hit } : { error: `${designator(at)} has no pin ${cavity}` };
  }
  return { error: `No ${wanted || "pin"} here` };
}

export const items = (h: ViewHarness | string, list: HarnessList, what: object[]): Op => (
  { op: "add-harness-items", harness: typeof h === "string" ? h : h.id, list, items: what });
export const setItems = (h: ViewHarness, list: HarnessList, ids: string[], set: object): Op => (
  { op: "set-harness-items", harness: h.id, list, ids, set });
const removeItems = (h: ViewHarness, list: HarnessList, ids: string[]): Op => ({ op: "remove-harness-items", harness: h.id, list, ids });

/** Which list an item is in. */
export function listOf(h: ViewHarness, id: string): HarnessList | null {
  return (["ends", "nodes", "bundles", "wires", "cables"] as const).find((list) => h[list].some((x) => x.id === id)) ?? null;
}

/** A splice or part put into `wire`, which is cut there and goes on as a new one. Without a wire, it stands alone. */
export function insertOps(document: SystemDocument, h: ViewHarness, what: "splice" | "resistor" | "diode", wires: ViewWire[]): { ops: Op[]; id: string } {
  const next = numberer(document, h.id);
  const cut = (wire: ViewWire, near: WireEnd, far: WireEnd) => {
    const { awg, part, odMm, color, stripe, b } = wire;
    return {
      set: setItems(h, "wires", [wire.id], { b: near }),
      rest: { id: next("wires"), a: far, b, ...Object.fromEntries(Object.entries({ awg, part, odMm, color, stripe, shared: wire.shared || undefined }).filter(([, v]) => v !== undefined)) },
    };
  };
  const cuts: ReturnType<typeof cut>[] = [];
  const ops: Op[] = [];
  const id = next("nodes", what);
  ops.push(items(h, "nodes", [{ id, kind: what }]));
  const [near, far] = SIDES[what] ?? [];
  for (const w of wires.slice(0, 1)) cuts.push(cut(w, near ? { at: id, cavity: near } : { at: id }, far ? { at: id, cavity: far } : { at: id }));
  ops.push(...cuts.map((c) => c.set));
  if (cuts.length) ops.push(items(h, "wires", cuts.map((c) => c.rest)));
  return { ops, id };
}

/** The ops that delete `ids`. A splice, part, patch connector or branch leaves what it joined whole; `error` says what is in the way. */
export function deleteOps(h: ViewHarness, ids: string[]): { ops: Op[] } | { error: string } {
  const picked = new Set(ids);
  for (const id of ids) { const mate = endOf(h, id)?.mate; if (mate) picked.add(mate); }
  const of = (list: HarnessList) => (h[list] as { id: string }[]).filter((x) => picked.has(x.id)).map((x) => x.id);
  const linked = h.ends.find((e) => picked.has(e.id) && e.kind === "connector");
  if (linked) return { error: `${linked.designator} comes with its link` };
  const gone = new Set(of("wires"));
  const ops: Op[] = [];
  let wires: Pick<ViewWire, "id" | "a" | "b" | "lengthMm">[] = h.wires.filter((w) => !gone.has(w.id)).map(({ id, a, b, lengthMm }) => ({ id, a, b, lengthMm }));
  const holders = [...of("nodes"), ...of("ends")];
  const places = holders.flatMap((id) => {
    const node = nodeOf(h, id);
    if (node) return [[id]];
    const { mate, ways } = endOf(h, id)!;
    const cavities = Array.from({ length: ways ?? 0 }, (_, i) => i + 1);
    return mate ? (id < mate ? cavities.map((n) => [`${id}/${n}`, `${mate}/${n}`]) : []) : [[id]];
  });
  // A cable's shield meets the shield of the cable its cores go on in.
  const shells = h.ends.filter((e) => picked.has(e.id) && e.mate && e.id < e.mate).flatMap(({ id, mate }) => {
    const beyond = (cable?: string) => {
      const core = h.wires.find((w) => w.cable === cable && [w.a, w.b].some((e) => e.at === id && e.cavity));
      const at = core && [core.a, core.b].find((e) => e.at === id)!;
      return at && h.wires.find((w) => [w.a, w.b].some((e) => e.at === mate && e.cavity === at.cavity))?.cable;
    };
    const landed = (end: string) => wires.filter((w) => [w.a, w.b].some((e) => e.at === end && e.land));
    const cable = (w: { id: string }) => h.wires.find((x) => x.id === w.id)?.cable;
    return landed(id).map((w) => [w, landed(mate!).find((x) => cable(x) === beyond(cable(w)))] as const);
  });
  for (const place of places) {
    const on = (e: WireEnd) => place.includes(e.at) || place.includes(pointKey(e));
    const here = wires.filter((w) => on(w.a) || on(w.b));
    if (here.length === 0) continue;
    const far = (w: (typeof here)[number]) => (on(w.a) ? w.b : w.a);
    if (here.length !== 2 || on(far(here[0])) || on(far(here[1])) || samePoint(far(here[0]), far(here[1]))) {
      return { error: `${designator(place[0].split("/")[0])} has ${here.map((w) => designator(w.id)).join(", ")}` };
    }
    const [keep, drop] = here;
    const joined = { ...keep, [on(keep.a) ? "a" : "b"]: far(drop), ...(place.length > 1 ? { lengthMm: sum(keep.lengthMm, drop.lengthMm) } : {}) };
    gone.add(drop.id);
    wires = wires.filter((w) => w !== drop).map((w) => (w === keep ? joined : w));
  }
  for (const [keep, drop] of shells) {
    if (!drop || gone.has(drop.id)) { gone.add(keep.id); wires = wires.filter((w) => w.id !== keep.id); continue; }
    const far = [drop.a, drop.b].find((e) => !picked.has(e.at));
    if (!far) continue;
    gone.add(drop.id);
    wires = wires.filter((w) => w.id !== drop.id).map((w) => (w.id === keep.id ? { ...w, [picked.has(w.a.at) ? "a" : "b"]: far, lengthMm: sum(w.lengthMm, drop.lengthMm) } : w));
  }
  // A shield that only landed on the shell goes with it.
  for (const w of wires.filter((x) => holders.some((id) => endOf(h, id)?.mate && [x.a, x.b].some((e) => e.at === id)))) { gone.add(w.id); wires = wires.filter((x) => x !== w); }
  const dropped = new Set(of("bundles"));
  let bundles = h.bundles.filter((b) => !dropped.has(b.id)).map(({ id, a, b, lengthMm, coverings }) => ({ id, a, b, lengthMm, coverings }));
  for (const id of holders) {
    // The halves of a pair are one place, where two bundles meet.
    const spot = [id, endOf(h, id)?.mate ?? id];
    const here = bundles.filter((b) => spot.includes(b.a) || spot.includes(b.b));
    if (here.length === 0) continue;
    const fold = here.map((b) => ({ b, to: b.a === id ? b.b : b.a })).find(({ to }) => nodeOf(h, to)?.kind === "branch" && !picked.has(to));
    if (here.length > 2 && fold && nodeOf(h, id)?.kind === "branch") {
      bundles = bundles.filter((b) => b !== fold.b).map((b) => (here.includes(b) ? {
        ...b, [b.a === id ? "a" : "b"]: fold.to, lengthMm: b.lengthMm !== undefined && fold.b.lengthMm !== undefined ? b.lengthMm + fold.b.lengthMm : undefined,
      } : b));
      dropped.add(fold.b.id);
      continue;
    }
    if (here.length > 2) return { error: `${designator(id)} has ${here.map((b) => designator(b.id)).join(", ")}` };
    const [keep, drop] = here;
    if (drop) {
      const far = spot.includes(drop.a) ? drop.b : drop.a;
      const joined = { ...keep, [spot.includes(keep.a) ? "a" : "b"]: far, lengthMm: sum(keep.lengthMm, drop.lengthMm), coverings: together(keep, drop) };
      bundles = bundles.map((b) => (b === keep ? joined : b));
    }
    dropped.add((drop ?? keep).id);
    bundles = bundles.filter((b) => !dropped.has(b.id));
  }
  if (gone.size) ops.push(removeItems(h, "wires", [...gone]));
  if (dropped.size) ops.push(removeItems(h, "bundles", [...dropped]));
  for (const w of wires) {
    const was = h.wires.find((x) => x.id === w.id)!;
    if (!samePoint(was.a, w.a) || !samePoint(was.b, w.b)) ops.push(setItems(h, "wires", [w.id], { a: w.a, b: w.b, ...(was.lengthMm === w.lengthMm ? {} : { lengthMm: w.lengthMm ?? null }) }));
  }
  for (const b of bundles) {
    const was = h.bundles.find((x) => x.id === b.id)!;
    if (was.a !== b.a || was.b !== b.b) ops.push(setItems(h, "bundles", [b.id], { a: b.a, b: b.b, lengthMm: b.lengthMm ?? null, coverings: b.coverings ?? null }));
  }
  // A cable or twist that went on past a patch connector ends with its last wire.
  const emptied = h.cables.filter((c) => !picked.has(c.id) && c.wires.length && c.wires.every((id) => gone.has(id)) && holders.some((id) => endOf(h, id)?.mate)).map((c) => c.id);
  const cables = of("cables");
  const inside = (key: "cable" | "twist") => h.wires.filter((w) => !gone.has(w.id) && cables.includes(w[key] ?? "")).map((w) => w.id);
  if (inside("cable").length) ops.push(setItems(h, "wires", inside("cable"), { cable: null, core: null }));
  if (inside("twist").length) ops.push(setItems(h, "wires", inside("twist"), { twist: null }));
  if (emptied.length) ops.push(removeItems(h, "cables", emptied));
  for (const list of ["cables", "nodes", "ends"] as const) if (of(list).length) ops.push(removeItems(h, list, of(list)));
  return { ops };
}

/** Puts wires in a cable, or twists them together. */
export function groupOps(document: SystemDocument, h: ViewHarness, kind: "cable" | "twist", wires: ViewWire[]): { ops: Op[]; id: string } {
  const id = numberer(document, h.id)("cables", kind);
  const add = items(h, "cables", [{ id, kind }]);
  if (kind === "twist") return { id, ops: [add, setItems(h, "wires", wires.map((w) => w.id), { twist: id })] };
  return { id, ops: [add, ...wires.map((w, i) => setItems(h, "wires", [w.id], { cable: id, core: String(i + 1) }))] };
}

/** The one value all share, else undefined with `mixed`. */
export function common<T>(values: (T | undefined)[]): { value: T | undefined; mixed: boolean } {
  const first = values[0];
  const mixed = values.some((v) => JSON.stringify(v) !== JSON.stringify(first));
  return { value: mixed ? undefined : first, mixed };
}

/** The harness items a selection such as `h1/w1,w2` names. */
export function selectedItems(selected: string | null, harness: string): string[] {
  return selected?.startsWith(`${harness}/`) ? selected.slice(harness.length + 1).split(",").filter(Boolean) : [];
}

export const mm = (value: number) => `${Math.round(value * 10) / 10}`;
