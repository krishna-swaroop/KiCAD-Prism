/** What the harness views share: how things are called, what a wire may join, and the ops an action makes. */
import {
  spelt, type EndKind, type EndPin, type Finish, type HarnessEnd, type HarnessList, type NodeKind, type Op, type SystemDocument, type ViewEnd, type ViewHarness, type ViewNode, type ViewWire, type WireEnd,
} from "../api";
import { numberer } from "./edits";
import { allParts, sum, together } from "./runs";

/** Insulation colours, as they look on the wire. */
export const WIRE_COLOURS: Record<string, string> = {
  black: "#1c1c1c", brown: "#7a4a24", red: "#d42a2a", orange: "#ee7d1a", yellow: "#f2cf1d", green: "#2c9a45", blue: "#2563d9",
  violet: "#8a3fc4", grey: "#8c9196", white: "#fafafa", pink: "#f08cb4", tan: "#cfae82",
};

export const COVERINGS = ["braid", "heat-shrink", "sleeve", "tape", "boot"];
export const NODE_NAMES: Record<NodeKind, string> = { branch: "Branch", splice: "Splice", resistor: "Resistor", diode: "Diode", fuse: "Fuse" };
const END_NAMES: Record<EndKind, string> = { connector: "Connector", patch: "Patch connector", terminal: "Terminal", lead: "Flying lead" };
/** The sides a wire can take on a two-ended part. */
export const SIDES: Partial<Record<NodeKind, [string, string]>> = { resistor: ["1", "2"], diode: ["a", "k"], fuse: ["1", "2"] };
/** What can be put into a wire. */
export const INSERTS = ["splice", "resistor", "diode", "fuse"] as const;

export const designator = (id: string) => id.toUpperCase();
/** A pin as people read it. One of a board they may not see comes as a token. */
export const pinText = (pin: string) => (/^\?[a-z2-7]{13,}$/.test(pin) ? "Hidden" : pin);
export const samePoint = (a: WireEnd, b: WireEnd) => a.at === b.at && a.cavity === b.cavity && a.land === b.land;
export const pointKey = (e: WireEnd) => `${e.at}/${e.cavity ?? e.land ?? ""}`;
const exactPointKey = (e: WireEnd) => `${e.at}\0${e.cavity ?? ""}\0${e.land ?? ""}`;

// Indexed by immutable array identity; any harness edit produces new arrays.
const endsCache = new WeakMap<readonly ViewEnd[], { byId: Map<string, ViewEnd>; pinsByKey: Map<string, EndPin> }>();
function endIndex(ends: readonly ViewEnd[]) {
  let idx = endsCache.get(ends);
  if (!idx) {
    const byId = new Map<string, ViewEnd>();
    const pinsByKey = new Map<string, EndPin>();
    for (const e of ends) {
      if (!byId.has(e.id)) {
        byId.set(e.id, e);
        for (const p of e.pins) {
          const k = `${e.id}\0${p.number}`;
          if (!pinsByKey.has(k)) pinsByKey.set(k, p);
        }
      }
    }
    idx = { byId, pinsByKey };
    endsCache.set(ends, idx);
  }
  return idx;
}

const nodesCache = new WeakMap<readonly ViewNode[], Map<string, ViewNode>>();
function nodeIndex(nodes: readonly ViewNode[]) {
  let map = nodesCache.get(nodes);
  if (!map) {
    map = new Map();
    for (const n of nodes) if (!map.has(n.id)) map.set(n.id, n);
    nodesCache.set(nodes, map);
  }
  return map;
}

const EMPTY_WIRES: ViewWire[] = [];
const wiresCache = new WeakMap<readonly ViewWire[], { byId: Map<string, ViewWire>; byPoint: Map<string, ViewWire[]> }>();
function wireIndex(wires: readonly ViewWire[]) {
  let idx = wiresCache.get(wires);
  if (!idx) {
    const byId = new Map<string, ViewWire>();
    const byPoint = new Map<string, ViewWire[]>();
    const add = (e: WireEnd, w: ViewWire) => {
      const k = exactPointKey(e);
      let list = byPoint.get(k);
      if (!list) byPoint.set(k, (list = []));
      list.push(w);
    };
    for (const w of wires) {
      if (!byId.has(w.id)) byId.set(w.id, w);
      add(w.a, w);
      if (!samePoint(w.a, w.b)) add(w.b, w);
    }
    idx = { byId, byPoint };
    wiresCache.set(wires, idx);
  }
  return idx;
}

export const endOf = (h: ViewHarness, id: string): ViewEnd | undefined => endIndex(h.ends).byId.get(id);
export const nodeOf = (h: ViewHarness, id: string): ViewNode | undefined => nodeIndex(h.nodes).get(id);
export const pinOf = (h: ViewHarness, e: WireEnd): EndPin | undefined => (e.cavity === undefined ? undefined : endIndex(h.ends).pinsByKey.get(`${e.at}\0${e.cavity}`));
export const leaf = (net: string | null | undefined) => spelt((net ?? "").split("/").pop() ?? "");
export const unconnected = (net: string | null | undefined) => !net || net.toLowerCase().startsWith("unconnected-");
export const wiresAt = (h: ViewHarness, e: WireEnd): ViewWire[] => wireIndex(h.wires).byPoint.get(exactPointKey(e)) ?? EMPTY_WIRES;

/** `C1-12`, `S1`, `R1-2`, `C1 backshell`. */
export function pointName(e: WireEnd): string {
  if (e.land) return `${designator(e.at)} ${e.land}`;
  return e.cavity ? `${designator(e.at)}-${pinText(e.cavity)}` : designator(e.at);
}

/** What an end is called next to its designator. */
/** What it mates, and its own name when it has one. */
export const endTitle = (e: ViewEnd) => (e.label && e.name ? `${e.name} (${e.label})` : e.label ?? e.name ?? END_NAMES[e.kind]);

/** What a pin goes by: its net, or what its unit calls it. */
export const pinTitle = (pin: { number: string; name: string | null; net: string | null }) =>
  (!unconnected(pin.net) ? leaf(pin.net) : pin.name && pin.name !== pin.number ? pin.name : "");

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
  if (moving.length) {
    const byId = wireIndex(h.wires).byId;
    for (const id of moving) {
      const w = byId.get(id);
      if (w && (samePoint(w.a, to) || samePoint(w.b, to))) return { message: `${designator(id)} ends there already` };
    }
  }
  const pin = pinOf(h, to);
  if (pin?.reserved) return { message: `${pointName(to)} is reserved`, fix: "note" };
  if (to.cavity && endOf(h, to.at)) {
    const at = wiresAt(h, to);
    const taken = moving.length ? at.filter((w) => !moving.includes(w.id)) : at;
    if (taken.length) return { message: `${pointName(to)} has ${taken.map((w) => w.designator).join(", ")}`, fix: "share" };
  }
  return null;
}

/** Why a wire cannot join two points, whichever it was drawn from. */
export const refusalBetween = (h: ViewHarness, from: WireEnd, to: WireEnd, moving: string[] = []): Refusal | null => (
  refusal(h, from, to, moving) ?? (moving.length ? null : refusal(h, to, from)));

/** Whether someone still has to say how long it is. */
export const unsure = (b: { lengthMm?: number; estimated?: boolean }) => b.lengthMm === undefined || !!b.estimated;

/** A number as people write it: `120`, `120 mm`, `12,5`. */
export function readNumber(text: string, unit?: string): number | null {
  let value = text.trim();
  if (unit && value.toLowerCase().endsWith(unit.toLowerCase())) value = value.slice(0, -unit.length).trim();
  if (/^-?\d+,\d{1,2}$/.test(value)) value = value.replace(",", ".");
  return /^-?(\d+\.?\d*|\.\d+)$/.test(value) ? Number(value) : null;
}

/** A wire's size as people write it: `22 AWG` or `0.5 mm²`. */
export function sizeText(awg: number | null | undefined, mm2: number | null | undefined): string | undefined {
  return mm2 != null ? `${mm2} mm²` : awg != null ? `${awg} AWG` : undefined;
}

/** What `sizeText` writes, read back. A number alone is in mm² where `metric` or when it is not whole, else a gauge. */
export function readSize(text: string, metric = false): { awg: number | null; mm2: number | null } | null {
  const [, number, unit] = /^(.*?)\s*(awg|mm(?:²|2|\^2))?$/i.exec(text.trim()) ?? [];
  const value = readNumber(number ?? "");
  if (value === null) return null;
  if (unit ? unit.toLowerCase() === "awg" : !metric && Number.isInteger(value)) return Number.isInteger(value) && value >= -3 && value <= 50 ? { awg: value, mm2: null } : null;
  return value > 0 && value <= 1000 ? { awg: null, mm2: value } : null;
}

export const FINISHES: Record<Finish, string> = { ring: "Ring terminals", spade: "Spade terminals", ferrule: "Ferrules", solder: "Soldered", prewired: "Pre-wired" };
/** Whether the wires take a contact or terminal. */
export const gripped = (finish: Finish | undefined) => finish !== "solder" && finish !== "prewired";

/** How the wire on a pin finishes; undefined in a housing. */
export const finishAt = (end: HarnessEnd, number: string): Finish | undefined => end.cavities?.[number]?.finish ?? end.finish;

/** How a connector without a housing finishes its wires, and the pins that differ; undefined for a housing throughout. */
export function finishText(end: HarnessEnd): string | undefined {
  const own = Object.entries(end.cavities ?? {}).filter(([, c]) => c.finish && c.finish !== end.finish);
  if (!end.finish && !own.length) return undefined;
  const but = own.length === 1 ? `pin ${pinText(own[0][0])} ${FINISHES[own[0][1].finish!].toLowerCase()}` : own.length ? `${own.length} pins differ` : undefined;
  return [end.finish ? FINISHES[end.finish] : undefined, but].filter(Boolean).join(", ");
}

/** What an end's wires are held by, and whether somebody still has to choose it. */
export function holds(end: ViewEnd): { text: string; open: boolean } {
  if (end.comesWith) return { text: `Comes with ${designator(end.comesWith)}`, open: false };
  if (end.finish === "prewired") return { text: `Pre-wired, ${end.part ?? "no part"}`, open: !end.part };
  const how = finishText(end);
  if (end.finish) return { text: how!, open: false };
  return { text: [end.part ?? (end.kind === "connector" || end.kind === "patch" ? "No housing" : "No part"), how].filter(Boolean).join(", "), open: !end.part };
}

/** Whether a cut that follows the bundles leaves out a length the catalog does not have. */
export const lacksLength = (w: ViewWire): boolean => w.lengthMm === undefined && w.route.length > 0
  && (["a", "b"] as const).some((side) => (["insertion", "entry"] as const).some((t) => w.lengths[side][t]?.missing && w[side].lengths?.[`${t}Mm`] === undefined));

/** What holds the wires, one of them and all: contacts, unless they finish without a housing. */
export const gripOf = (finish: Finish | undefined): [string, string] => (finish === "ferrule" ? ["Ferrule", "Ferrules"] : finish ? ["Terminal", "Terminals"] : ["Contact", "Contacts"]);

/** Two nets with different names; ends without a net say nothing. */
export function netsDiffer(h: ViewHarness, a: WireEnd, b: WireEnd): boolean {
  const [x, y] = [netAt(h, a), netAt(h, b)];
  return x !== null && y !== null && x.toLowerCase() !== y.toLowerCase();
}

/** `C1-12`, `J4 12` or `S1` as a point of the harness. */
export function parsePoint(h: ViewHarness, text: string, pin?: string): WireEnd | { error: string } {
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
    const cavity = i === wanted.length && pin ? pin : wanted.slice(i).replace(/^[\s:./-]+/, "");
    const end = endOf(h, at);
    const node = nodeOf(h, at);
    if (node?.kind === "splice" || end?.kind === "terminal" || end?.kind === "lead") return cavity ? { error: `${designator(at)} has no pins` } : { at };
    if (!cavity) return { error: `Which pin of ${designator(at)}` };
    if (/^(backshell|open)$/i.test(cavity) && end) return { at, land: cavity.toLowerCase() as WireEnd["land"] };
    const known = end ? end.pins.map((p) => p.number) : SIDES[node!.kind]!;
    const hit = known.find((n) => n.toLowerCase() === cavity.toLowerCase());
    return hit ? { at, cavity: hit } : { error: `${designator(at)} has no pin ${pinText(cavity)}` };
  }
  return { error: `No ${wanted || "pin"} here` };
}

export const items = (h: ViewHarness | string, list: HarnessList, what: object[]): Op => (
  { op: "add-harness-items", harness: typeof h === "string" ? h : h.id, list, items: what });
export const setItems = (h: ViewHarness, list: HarnessList, ids: string[], set: object): Op => (
  { op: "set-harness-items", harness: h.id, list, ids, set });
export const removeItems = (h: ViewHarness, list: HarnessList, ids: string[]): Op => ({ op: "remove-harness-items", harness: h.id, list, ids });

/** The ops that let go of cables left without a core and twists left with one wire, once the wires are as `after`. */
function regroup(h: ViewHarness, after: readonly Pick<ViewWire, "id" | "cable" | "twist" | "core">[], but: readonly string[] = []): Op[] {
  const empty = h.cables.filter((c) => !but.includes(c.id) && c.wires.length && (c.kind === "cable"
    ? !after.some((w) => w.cable === c.id && w.core !== "S") : after.filter((w) => w.twist === c.id).length < 2)).map((c) => c.id);
  if (!empty.length) return [];
  const shields = after.filter((w) => w.core === "S" && empty.includes(w.cable ?? "")).map((w) => w.id);
  const single = after.filter((w) => empty.includes(w.twist ?? "")).map((w) => w.id);
  return [
    ...(shields.length ? [removeItems(h, "wires", shields)] : []), ...(single.length ? [setItems(h, "wires", single, { twist: null })] : []), removeItems(h, "cables", empty),
  ];
}

/** Takes wires out of their cable or twist. */
export function ungroupOps(h: ViewHarness, kind: "cable" | "twist", ids: string[]): Op[] {
  const set = kind === "twist" ? { twist: null } : { cable: null, core: null };
  return [setItems(h, "wires", ids, set), ...regroup(h, h.wires.map((w) => (ids.includes(w.id) ? { ...w, [kind]: undefined, ...(kind === "cable" ? { core: undefined } : {}) } : w)))];
}

/** A splice or part put into `wire`, which is cut there and goes on as a new one. Without a wire, it stands alone. */
export function insertOps(document: SystemDocument, h: ViewHarness, what: (typeof INSERTS)[number], wires: ViewWire[]): { ops: Op[]; id: string; /** The new wire past it, when the cable or twist does not go on with it. */ outside?: string } {
  const next = numberer(document, h.id);
  const cut = (wire: ViewWire, near: WireEnd, far: WireEnd) => {
    const { awg, mm2, part, odMm, color, stripe, note, b } = wire;
    return {
      set: setItems(h, "wires", [wire.id], { b: near, ...(wire.lengthMm === undefined ? {} : { lengthMm: null }) }),
      rest: { id: next("wires"), a: far, b, ...Object.fromEntries(Object.entries({ awg, mm2, part, odMm, color, stripe, note, shared: wire.shared || undefined }).filter(([, v]) => v !== undefined)) },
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
  const group = wires[0]?.cable ?? wires[0]?.twist;
  return { ops, id, ...(group && cuts.length ? { outside: `${designator(cuts[0].rest.id)} is not in ${designator(group)}` } : {}) };
}

/** The ops that delete `ids`. A splice, part or branch leaves what it joined whole; `error` says what is in the way. */
export function deleteOps(h: ViewHarness, ids: string[]): { ops: Op[] } | { error: string } {
  const picked = new Set(ids);
  const of = (list: HarnessList) => (h[list] as { id: string }[]).filter((x) => picked.has(x.id)).map((x) => x.id);
  const linked = h.ends.find((e) => picked.has(e.id) && (e.kind === "connector" || e.kind === "patch"));
  if (linked) return { error: `${linked.designator} comes with its link` };
  // A shield goes with its cable.
  const gone = new Set([...of("wires"), ...h.wires.filter((w) => w.core === "S" && picked.has(w.cable ?? "")).map((w) => w.id)]);
  const ops: Op[] = [];
  let wires: Pick<ViewWire, "id" | "a" | "b" | "lengthMm">[] = h.wires.filter((w) => !gone.has(w.id)).map(({ id, a, b, lengthMm }) => ({ id, a, b, lengthMm }));
  const holders = [...of("nodes"), ...of("ends")];
  for (const place of holders) {
    const on = (e: WireEnd) => e.at === place;
    const here = wires.filter((w) => on(w.a) || on(w.b));
    if (here.length === 0) continue;
    const far = (w: (typeof here)[number]) => (on(w.a) ? w.b : w.a);
    if (here.length !== 2 || on(far(here[0])) || on(far(here[1])) || samePoint(far(here[0]), far(here[1]))) {
      return { error: `${designator(place)} has ${here.map((w) => designator(w.id)).join(", ")}` };
    }
    const [keep, drop] = here;
    const joined = { ...keep, [on(keep.a) ? "a" : "b"]: far(drop) };
    gone.add(drop.id);
    wires = wires.filter((w) => w !== drop).map((w) => (w === keep ? joined : w));
  }
  const dropped = new Set(of("bundles"));
  let bundles = h.bundles.filter((b) => !dropped.has(b.id)).map(({ id, a, b, lengthMm, coverings, parts }) => ({ id, a, b, lengthMm, coverings, parts }));
  for (const id of holders) {
    const here = bundles.filter((b) => b.a === id || b.b === id);
    if (here.length === 0) continue;
    const fold = here.map((b) => ({ b, to: b.a === id ? b.b : b.a })).find(({ to }) => nodeOf(h, to)?.kind === "branch" && !picked.has(to));
    if (here.length > 2 && fold && nodeOf(h, id)?.kind === "branch") {
      const first = here.find((b) => b !== fold.b);
      bundles = bundles.filter((b) => b !== fold.b).map((b) => (here.includes(b) ? {
        ...b, [b.a === id ? "a" : "b"]: fold.to, lengthMm: b.lengthMm !== undefined && fold.b.lengthMm !== undefined ? b.lengthMm + fold.b.lengthMm : undefined,
        parts: b === first ? allParts(b, fold.b) : b.parts,
      } : b));
      dropped.add(fold.b.id);
      continue;
    }
    if (here.length > 2) return { error: `${designator(id)} has ${here.map((b) => designator(b.id)).join(", ")}` };
    const [keep, drop] = here;
    if (drop) {
      const far = drop.a === id ? drop.b : drop.a;
      const joined = { ...keep, [keep.a === id ? "a" : "b"]: far, lengthMm: sum(keep.lengthMm, drop.lengthMm), coverings: together(keep, drop), parts: allParts(keep, drop) };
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
    if (was.a !== b.a || was.b !== b.b) ops.push(setItems(h, "bundles", [b.id], { a: b.a, b: b.b, lengthMm: b.lengthMm ?? null, coverings: b.coverings ?? null, ...(b.parts || was.parts ? { parts: b.parts ?? null } : {}) }));
  }
  const cables = of("cables");
  const inside = (key: "cable" | "twist") => h.wires.filter((w) => !gone.has(w.id) && cables.includes(w[key] ?? "")).map((w) => w.id);
  if (inside("cable").length) ops.push(setItems(h, "wires", inside("cable"), { cable: null, core: null }));
  if (inside("twist").length) ops.push(setItems(h, "wires", inside("twist"), { twist: null }));
  const loose = (w: ViewWire) => ({ ...w, ...(cables.includes(w.cable ?? "") ? { cable: undefined, core: undefined } : {}), ...(cables.includes(w.twist ?? "") ? { twist: undefined } : {}) });
  ops.push(...regroup(h, h.wires.filter((w) => !gone.has(w.id)).map(loose), cables));
  for (const list of ["cables", "nodes", "ends"] as const) if (of(list).length) ops.push(removeItems(h, list, of(list)));
  return { ops };
}

/** Puts wires in a cable, or twists them together. */
export function groupOps(document: SystemDocument, h: ViewHarness, kind: "cable" | "twist", wires: ViewWire[]): { ops: Op[]; id: string } {
  const id = numberer(document, h.id)("cables", kind);
  const add = items(h, "cables", [{ id, kind }]);
  if (kind === "twist") return { id, ops: [add, setItems(h, "wires", wires.map((w) => w.id), { twist: id }), ...regroup(h, h.wires.map((w) => (wires.includes(w) ? { ...w, twist: id } : w)))] };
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
