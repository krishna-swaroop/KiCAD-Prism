/**
 * Which harness and which patch connectors a link goes by. Every change is worked out here as the ops that make it, so
 * what a drag shows is what its drop stores.
 */
import {
  freeName, nextId, usedIds, type DocumentConnection, type DocumentHarness, type DocumentPatch, type Half, type HarnessEnd, type Op, type Stretch, type SystemDocument,
  type SystemView, type Through, type Wire, type WireEnd,
} from "../api";
import { patchName } from "./patch";
import { preview } from "../working-copy";
import { numberer } from "./edits";
import { designator, items, leaf, pinTitle, removeItems, unconnected } from "./model";
import { endsOf, linkOf, otherHalf, sameStretch, stopKey, stopsOf, stretch, stretchKey } from "./stretches";

/** One wire a link asks for: the pin at each end, and its net. `ends` is what each board calls it, empty where its pin has none. */
export interface LinkPin { a: string; b: string; net: string; ends?: [string, string] }
export type LinkPins = ReadonlyMap<string, LinkPin[]>;
/** A wire a stretch of a link asks for. `wire` is absent when a splice or part joins the pins, or nothing does. */
export interface Strand { a: string | null; b: string | null; net: string; ends?: [string, string]; wire?: Wire; done: boolean }
/** One stretch of a link and who carries it. */
export interface Leg { stretch: Stretch; harness: string | null }
export type Routed = { ops: Op[]; after: SystemDocument; /** Bundles that went with what moved. */ bundles: number } | { error: string };
export type Target = { harness: string } | { patch: string } | "new";

const NEW = "new";
const bare = <T extends object>(item: T): T => JSON.parse(JSON.stringify(item)) as T;
const pointAt = (e: WireEnd) => `${e.at}/${e.cavity ?? e.land ?? ""}`;
const isLinked = (e: HarnessEnd) => e.kind === "connector" || e.kind === "patch";

/** The pins each link joins, by the engine's answer fitted to the document. */
export function linkPins(view: Pick<SystemView, "connections">): Map<string, LinkPin[]> {
  return new Map(view.connections.filter((c) => c.kind === "link").map((c) => [c.id, c.pins.map((p) => {
    const ends: [string, string] = [pinTitle(p.a), pinTitle(p.b)];
    return { a: p.a.number, b: p.b.number, net: leaf([p.a.net, p.b.net].find((n) => !unconnected(n))) || ends[0] || ends[1], ends };
  })]));
}

/** The links whose boards are still being read, so whether they are mapped is not known. */
export const unreadLinks = (view: Pick<SystemView, "connections" | "status">): Set<string> => (
  new Set(view.connections.filter((c) => !c.pins.length && (view.status === "pending" || c.status === "pending")).map((c) => c.id)));

// Indexed by immutable array identity; any edit produces a new array.
const harnessIndex = new WeakMap<readonly DocumentHarness[], { byId: Map<string, DocumentHarness>; byStretch: Map<string, string> }>();
function harnessesOf(document: SystemDocument) {
  const list = document.harnesses;
  if (!list) return null;
  let index = harnessIndex.get(list);
  if (!index) {
    const byId = new Map<string, DocumentHarness>();
    const byStretch = new Map<string, string>();
    for (const h of list) {
      if (!byId.has(h.id)) byId.set(h.id, h);
      for (const s of h.links) {
        const k = stretchKey(s);
        if (!byStretch.has(k)) byStretch.set(k, h.id);
      }
    }
    index = { byId, byStretch };
    harnessIndex.set(list, index);
  }
  return index;
}

const patchIndex = new WeakMap<readonly DocumentPatch[], Map<string, DocumentPatch>>();
function patchOf(document: SystemDocument, id: string): DocumentPatch | undefined {
  const list = document.patches;
  if (!list) return undefined;
  let map = patchIndex.get(list);
  if (!map) {
    map = new Map();
    for (const p of list) if (!map.has(p.id)) map.set(p.id, p);
    patchIndex.set(list, map);
  }
  return map.get(id);
}

/** The link's stretches in order, each with the harness that carries it. */
export function legsOf(document: SystemDocument, link: Pick<DocumentConnection, "id" | "through">): Leg[] {
  const way = [undefined, ...(link.through ?? []).map((t) => t.patch), undefined];
  const byStretch = harnessesOf(document)?.byStretch;
  return way.slice(1).map((to, i) => {
    const s = stretch(link.id, way[i], to);
    return { stretch: s, harness: byStretch?.get(stretchKey(s)) ?? null };
  });
}

/** Everything the wires of a harness join is one. */
const joins = new WeakMap<DocumentHarness, (point: string) => string>();
function joinsOf(h: DocumentHarness) {
  let find = joins.get(h);
  if (!find) {
    const up = new Map<string, string>();
    const root = (x: string): string => {
      let at = x;
      for (let p = up.get(at); p !== undefined; p = up.get(at)) at = p;
      for (let cur = x, p = up.get(cur); p !== undefined && p !== at; cur = p, p = up.get(cur)) up.set(cur, at);
      return at;
    };
    const join = (x: string, y: string) => { const [a, b] = [root(x), root(y)]; if (a !== b) up.set(a, b); };
    // A splice is one point and a fuse joins its sides; a resistor or diode is not a joint.
    for (const w of h.wires ?? []) join(pointAt(w.a), pointAt(w.b));
    for (const n of h.nodes ?? []) if (n.kind === "fuse") join(pointAt({ at: n.id, cavity: "1" }), pointAt({ at: n.id, cavity: "2" }));
    joins.set(h, find = root);
  }
  return find;
}

const directWires = new WeakMap<DocumentHarness, Map<string, Wire>>();
function directOf(h: DocumentHarness): Map<string, Wire> {
  let map = directWires.get(h);
  if (!map) {
    map = new Map();
    for (const w of h.wires ?? []) {
      const a = pointAt(w.a);
      const b = pointAt(w.b);
      map.set(`${a} ${b}`, w);
      if (w.a.at !== w.b.at) map.set(`${b} ${a}`, w);
    }
    directWires.set(h, map);
  }
  return map;
}

const seats = new WeakMap<DocumentPatch, Map<string, string>>();
/** The patch pin a pin of a link is on. */
function seatOf(document: SystemDocument, patch: string, link: string, pin: string): string | null {
  const p = patchOf(document, patch);
  if (!p) return null;
  let seat = seats.get(p);
  if (!seat) seats.set(p, seat = new Map(Object.entries(p.pins ?? {}).flatMap(([number, on]) => on.map((x) => [`${x.link}/${x.pin}`, number]))));
  return seat.get(`${link}/${pin}`) ?? null;
}

/** The wires a leg asks for, and which there are. */
export function strandsOf(document: SystemDocument, leg: Leg, pins: LinkPin[]): Strand[] {
  const { stretch: s } = leg;
  const h = leg.harness ? harnessesOf(document)?.byId.get(leg.harness) : undefined;
  const [ea, eb] = h ? endsOf(document, { ends: h.ends ?? [] }, s) : [];
  const joined = h && joinsOf(h);
  const direct = h && ea && eb ? directOf(h) : null;
  return pins.map((p) => {
    const a = s.from === undefined ? p.a : seatOf(document, s.from, s.link, p.a);
    const b = s.to === undefined ? p.b : seatOf(document, s.to, s.link, p.a);
    const [x, y] = [`${ea?.id}/${a}`, `${eb?.id}/${b}`];
    return { a, b, net: p.net, ends: p.ends, wire: direct?.get(`${x} ${y}`), done: !!joined && !!ea && !!eb && a !== null && b !== null && joined(x) === joined(y) };
  });
}

/** The document as ops change it, and those ops. */
class Draft {
  ops: Op[] = [];
  bundles = 0;
  constructor(public doc: SystemDocument) {}
  push(...ops: Op[]) {
    this.ops.push(...ops);
    this.doc = preview(this.doc, ops);
  }
  harness = (id: string) => this.doc.harnesses!.find((h) => h.id === id)!;
}

const nameOf = (document: SystemDocument, harness: string) => document.harnesses?.find((h) => h.id === harness)?.name ?? designator(harness);

/** The wires that are this leg's alone, with the cables they fill; or what else holds them. */
function ownWires(h: DocumentHarness, strands: Strand[]): { wires: (Wire | undefined)[]; shields: Wire[]; groups: string[] } | { error: string } {
  const wires = strands.map((s) => s.wire);
  const mine = new Set(wires.filter((w) => w !== undefined));
  const groups = [...new Set([...mine].flatMap((w) => [w.cable, w.twist].filter((x) => x !== undefined)))];
  const shields: Wire[] = [];
  for (const id of groups) {
    for (const w of h.wires ?? []) {
      if (w.cable !== id && w.twist !== id) continue;
      if (w.core === "S") shields.push(w);
      else if (!mine.has(w)) return { error: `${designator(id)} also has ${designator(w.id)}` };
    }
  }
  return { wires, shields, groups };
}

/** Gives the harness these links. The bundles to a connector that leaves go, with the branches they leave bare. */
function setLinks(draft: Draft, id: string, links: Stretch[]): string | null {
  const h = draft.harness(id);
  const wanted = new Set(links.flatMap((s) => stopsOf(linkOf(draft.doc, s.link)!, s) ?? []).map(stopKey));
  const leaving = new Set((h.ends ?? []).filter((e) => isLinked(e) && !wanted.has(stopKey(e))).map((e) => e.id));
  const held = (h.wires ?? []).find((w) => leaving.has(w.a.at) || leaving.has(w.b.at));
  if (held) return `${designator(held.id)} is on ${designator(leaving.has(held.a.at) ? held.a.at : held.b.at)}`;
  let bundles = h.bundles ?? [];
  const bareAt = new Set(leaving);
  const branches: string[] = [];
  for (let before = -1; before !== bundles.length;) {
    before = bundles.length;
    const cut = bundles.filter((b) => bareAt.has(b.a) || bareAt.has(b.b));
    bundles = bundles.filter((b) => !cut.includes(b));
    for (const n of new Set(cut.flatMap((b) => [b.a, b.b]))) {
      if (!bareAt.has(n) && h.nodes?.some((x) => x.id === n && x.kind === "branch") && bundles.filter((b) => b.a === n || b.b === n).length < 2) { bareAt.add(n); branches.push(n); }
    }
  }
  const gone = (h.bundles ?? []).filter((b) => !bundles.includes(b)).map((b) => b.id);
  const ref = { id } as Parameters<typeof removeItems>[0];
  if (gone.length) draft.push(removeItems(ref, "bundles", gone));
  if (branches.length) draft.push(removeItems(ref, "nodes", branches));
  draft.bundles += gone.length;
  draft.push({ op: "set-harness", id, links });
  return null;
}

/**
 * Sends a link through these patch connectors, each stretch in the harness given (`new` makes one, null leaves it in
 * none). Wires made from end to end stay made, whatever they go through now.
 */
export function reroute(document: SystemDocument, pins: LinkPin[], id: string, through: Through[], carriers: (string | null)[]): Routed {
  const link = linkOf(document, id)!;
  const draft = new Draft(document);
  // A link nobody mapped joins what its wires do, which a patch connector needs told.
  if (!link.mapping && through.length && pins.length) draft.push({ op: "set-mapping", id, mapping: { kind: "pin-map", pinMap: Object.fromEntries(pins.map((p) => [p.a, p.b])) } });
  const old = legsOf(document, link).map((leg) => ({ leg, strands: strandsOf(document, leg, pins) }));
  const used = usedIds(document);
  const made = carriers.map((c) => { if (c !== NEW) return c; const h = nextId("h", used); used.add(h); return h; });
  const next: Leg[] = legsOf({}, { id, through }).map((leg, i) => ({ ...leg, harness: made[i] }));
  const carried = next.flatMap((l) => l.harness ?? []);
  const twice = carried.find((h, i) => carried.indexOf(h) !== i);
  if (twice) return { error: `${nameOf(document, twice)} is on both sides` };
  const stays = (leg: Leg) => next.some((n) => n.harness === leg.harness && stretchKey(n.stretch) === stretchKey(leg.stretch));
  const moved = old.filter(({ leg }) => leg.harness !== null && !stays(leg));

  // Lift the wires of every stretch that changes.
  const lifted = new Map<string, Exclude<ReturnType<typeof ownWires>, { error: string }>>();
  for (const { leg, strands } of moved) {
    const h = document.harnesses!.find((x) => x.id === leg.harness)!;
    const own = ownWires(h, strands);
    if ("error" in own) return own;
    lifted.set(h.id, own);
    const ids = [...own.wires.flatMap((w) => w?.id ?? []), ...own.shields.map((w) => w.id)];
    if (ids.length) draft.push(removeItems({ id: h.id } as Parameters<typeof removeItems>[0], "wires", [...new Set(ids)]));
  }

  // Through old and new at once, until the harnesses have changed over.
  const was = link.through ?? [];
  const both = [...was];
  for (const [i, t] of through.entries()) {
    const at = both.findIndex((x) => x.patch === t.patch);
    if (at >= 0) both[at] = t; else both.splice(both.findIndex((x) => x.patch === through[i - 1]?.patch) + 1, 0, t);
  }
  const same = (p: Through[], q: Through[]) => JSON.stringify(p) === JSON.stringify(q);
  if (!same(both, was)) draft.push({ op: "set-through", id, through: both });

  for (const { patch } of through) {
    const p = draft.doc.patches!.find((x) => x.id === patch)!;
    const held = new Set(Object.entries(p.pins ?? {}).filter(([, on]) => on.length).map(([n]) => n));
    for (const h of draft.doc.harnesses ?? []) {
      const ends = new Set((h.ends ?? []).filter((e) => e.patch === patch).map((e) => e.id));
      if (ends.size) for (const e of (h.wires ?? []).flatMap((w) => [w.a, w.b])) if (ends.has(e.at) && e.cavity) held.add(e.cavity);
    }
    const wanting = pins.filter((x) => seatOf(draft.doc, patch, id, x.a) === null);
    const free = Array.from({ length: p.pinCount }, (_, i) => String(i + 1)).filter((n) => !held.has(n));
    if (free.length < wanting.length) return { error: `${p.name} has ${free.length} spare ${free.length === 1 ? "pin" : "pins"}, ${wanting.length} needed` };
    if (wanting.length) draft.push({ op: "set-patch-pins", id: patch, pins: Object.fromEntries(wanting.map((x, i) => [free[i], [{ link: id, pin: x.a }]])) });
  }

  // Those that only give up a stretch go first: no two harnesses carry one.
  const gains = (h: string) => next.filter((n) => n.harness === h).map((n) => n.stretch);
  const loses = (h: string) => moved.filter((m) => m.leg.harness === h).map((m) => m.leg.stretch);
  const touched = [...new Set([...moved.map((m) => m.leg.harness!), ...carried])].filter((h) => document.harnesses?.some((x) => x.id === h))
    .sort((p, q) => gains(p).length - gains(q).length);
  for (const h of touched) {
    const now = draft.harness(h).links;
    const links = [...now.filter((s) => !loses(h).some((x) => sameStretch(x, s))), ...gains(h).filter((s) => !now.some((x) => sameStretch(x, s)))];
    if (links.length === now.length && links.every((s, i) => s === now[i])) continue;
    const held = setLinks(draft, h, links);
    if (held) return { error: held };
  }
  for (const [i, c] of carriers.entries()) {
    if (c !== NEW) continue;
    draft.push({ op: "add-harness", id: made[i], name: harnessName(draft.doc), links: [next[i].stretch] });
  }
  if (!same(both, through)) draft.push({ op: "set-through", id, through });

  // What was made from end to end is made again on every stretch that is new.
  const whole = pins.map((_, i) => old.every(({ strands }) => strands[i].wire !== undefined));
  const source = (h: string) => lifted.get(h) ?? [...lifted.values()][0];
  for (const leg of next) {
    if (!leg.harness || !lifted.size || old.some((o) => o.leg.harness === leg.harness && sameStretch(o.leg.stretch, leg.stretch))) continue;
    const from = source(leg.harness);
    const home = lifted.has(leg.harness);
    const h = draft.harness(leg.harness);
    const [ea, eb] = endsOf(draft.doc, { ends: h.ends ?? [] }, leg.stretch);
    const uncut = old.some((o) => sameStretch(o.leg.stretch, leg.stretch));
    const number = numberer(draft.doc, leg.harness);
    const kept = from.wires.filter((w, i) => w && whole[i]) as Wire[];
    const groups = new Map(from.groups.filter((g) => kept.some((w) => w.cable === g || w.twist === g)).map((g) => {
      const kind = g.startsWith("tw") ? "twist" : "cable";
      return [g, home ? g : number("cables", kind)];
    }));
    if (!home && groups.size) {
      const all = moved.flatMap((m) => document.harnesses!.find((x) => x.id === m.leg.harness)!.cables ?? []);
      draft.push(items(leg.harness, "cables", [...groups].map(([g, to]) => ({ ...bare(all.find((c) => c.id === g)!), id: to }))));
    }
    const again = (w: Wire, a: WireEnd, b: WireEnd): Wire => {
      const { lengthMm, ...rest } = bare(w);
      return {
        ...rest, id: home ? w.id : number("wires"), a, b, ...(uncut && lengthMm !== undefined ? { lengthMm } : {}),
        ...(w.cable ? { cable: groups.get(w.cable) } : {}), ...(w.twist ? { twist: groups.get(w.twist) } : {}),
      };
    };
    const strands = strandsOf(draft.doc, leg, pins);
    const wires = [
      ...pins.flatMap((_, i) => (from.wires[i] && whole[i] ? [again(from.wires[i], { at: ea!.id, cavity: strands[i].a! }, { at: eb!.id, cavity: strands[i].b! })] : [])),
      ...from.shields.filter((w) => groups.has(w.cable!)).map((w) => again(w, { at: ea!.id, land: "backshell" }, { at: eb!.id, land: "backshell" })),
    ];
    if (wires.length) draft.push({ ...items(leg.harness, "wires", wires), ...(home ? { restore: true } : {}) });
  }
  // Cables with no wire left go.
  for (const [h, own] of lifted) {
    const left = own.groups.filter((g) => !draft.harness(h).wires?.some((w) => w.cable === g || w.twist === g));
    if (left.length) draft.push(removeItems({ id: h } as Parameters<typeof removeItems>[0], "cables", left));
  }
  return { ops: draft.ops, after: draft.doc, bundles: draft.bundles };
}

/** The next free `Harness 3`. */
export const harnessName = (document: SystemDocument) => freeName(`Harness ${(document.harnesses?.length ?? 0) + 1}`, (document.harnesses ?? []).map((h) => h.name));

const reaches = (h: DocumentHarness | undefined, occ: string) => !!h?.ends?.some((e) => e.occ === occ);

/** The patch connectors on the way from harness `start` to one that reaches `occ`, nearest first. */
function wayTo(document: SystemDocument, start: string, occ: string): { through: Through[]; carriers: string[] } | null {
  const waiting: { at: string; through: Through[]; carriers: string[] }[] = [{ at: start, through: [], carriers: [start] }];
  const seen = new Set([start]);
  for (let one = waiting.shift(); one; one = waiting.shift()) {
    const h = document.harnesses!.find((x) => x.id === one!.at)!;
    if (reaches(h, occ)) return one;
    for (const e of h.ends ?? []) {
      if (!e.patch) continue;
      for (const far of document.harnesses!) {
        if (seen.has(far.id) || !far.ends?.some((x) => x.patch === e.patch && x.half === otherHalf(e.half!))) continue;
        seen.add(far.id);
        waiting.push({ at: far.id, through: [...one.through, { patch: e.patch, half: e.half! }], carriers: [...one.carriers, far.id] });
      }
    }
  }
  return null;
}

/** What a drop of a link, or of one stretch of it, can mean: the likeliest first, or why it means nothing. `rightward` is how it is drawn. */
export function waysOnto(document: SystemDocument, pins: LinkPin[], id: string, index: number, target: Target, rightward = true): Routed[] {
  const all = everyWay(document, pins, id, index, target, rightward);
  const can = all.filter((way) => !("error" in way));
  return can.length ? can : all.slice(0, 1);
}

function everyWay(document: SystemDocument, pins: LinkPin[], id: string, index: number, target: Target, rightward: boolean): Routed[] {
  const link = linkOf(document, id)!;
  const legs = legsOf(document, link);
  const through = link.through ?? [];
  const carriers = legs.map((l) => l.harness);
  const go = (way: Through[], by: (string | null)[]) => reroute(document, pins, id, way, by);
  const instead = (h: string) => go(through, carriers.map((c, i) => (i === index ? h : c)));
  if (target === "new") return [instead(NEW)];
  if ("harness" in target) {
    if (carriers.includes(target.harness)) return [];
    if (through.length) return [instead(target.harness)];
    const h = document.harnesses!.find((x) => x.id === target.harness)!;
    const direct = () => instead(h.id);
    if (!pins.length) return [direct()];
    const [a, b] = [reaches(h, link.a.occ), reaches(h, link.b.occ)];
    if (a && b) return [direct()];
    const back = (w: NonNullable<ReturnType<typeof wayTo>>) => ({
      through: w.through.map((t) => ({ patch: t.patch, half: otherHalf(t.half) })).reverse(), carriers: [...w.carriers].reverse(),
    });
    const far = a ? wayTo(document, h.id, link.b.occ) : b ? wayTo(document, h.id, link.a.occ) : null;
    let way = far && (a ? far : back(far));
    // A harness all of whose links go on through a patch connector takes this one the same way.
    if (!way && h.links.length && h.links.every((s) => s.from ?? s.to)) {
      const like = linkOf(document, h.links[0].link)!;
      const by = legsOf(document, like).map((l) => l.harness);
      if (by.every((c) => c !== null)) {
        way = { through: like.through!, carriers: by as string[] };
        if ((b && by[0] === h.id) || (a && by[by.length - 1] === h.id)) way = back(way);
      }
    }
    return way ? [go(way.through, way.carriers), direct()] : [direct()];
  }

  const patch = document.patches!.find((p) => p.id === target.patch)!;
  if (through.some((t) => t.patch === patch.id)) return [];
  if (!pins.length) return [{ error: "Not mapped" }];
  const on = (half: Half) => (document.harnesses ?? []).filter((h) => h.ends?.some((e) => e.patch === patch.id && e.half === half));
  const [from, to] = [index === 0 ? link.a.occ : null, index === legs.length - 1 ? link.b.occ : null];
  const own = carriers[index];
  const side = (half: Half, occ: string | null) => {
    const here = on(half);
    return here.find((h) => occ !== null && reaches(h, occ)) ?? here.find((h) => h.id === own) ?? here[0];
  };
  const seat = (half: Half): { score: number; run: () => Routed } => {
    const [near, far] = [side(half, from), side(otherHalf(half), to)];
    const score = Number(from !== null && reaches(near, from)) + Number(to !== null && reaches(far, to));
    const first = near?.id ?? (own !== null && far?.id !== own ? own : NEW);
    const second = far?.id ?? (own !== null && first !== own ? own : NEW);
    return {
      score, run: () => go([...through.slice(0, index), { patch: patch.id, half }, ...through.slice(index)], [...carriers.slice(0, index), first, second, ...carriers.slice(index + 1)]),
    };
  };
  const [p, q] = rightward ? [seat("a"), seat("b")] : [seat("b"), seat("a")];
  return (q.score > p.score ? [q, p] : [p, q]).map((x) => x.run());
}

/** Takes the link out of its harnesses and off its patch connectors. The Sheet keeps it. */
export const takeOut = (document: SystemDocument, pins: LinkPin[], id: string) => reroute(document, pins, id, [], [null]);

/** Straight from end to end, in the harness that has its first stretch. */
export const direct = (document: SystemDocument, pins: LinkPin[], id: string) => reroute(document, pins, id, [], [legsOf(document, linkOf(document, id)!)[0].harness]);

/** Claims and existing pins for just the harnesses being wired. */
function harnessClaims(document: SystemDocument, pins: LinkPins, harnesses: Iterable<DocumentHarness>) {
  const claims = new Map<string, number>();
  const taken = new Map<string, string>();
  for (const h of harnesses) {
    for (const w of h.wires ?? []) for (const e of [w.a, w.b]) if (e.cavity) taken.set(`${h.id}/${pointAt(e)}`, w.id);
    // How many links put something on a pin of a harness: only then is it meant to be shared.
    for (const s of h.links) {
      const linkPinsList = pins.get(s.link);
      if (!linkPinsList || !linkOf(document, s.link)) continue;
      const [ea, eb] = endsOf(document, { ends: h.ends ?? [] }, s);
      for (const p of linkPinsList) {
        const a = s.from === undefined ? p.a : seatOf(document, s.from, s.link, p.a);
        const b = s.to === undefined ? p.b : seatOf(document, s.to, s.link, p.a);
        if (ea && a) { const k = `${h.id}/${ea.id}/${a}`; claims.set(k, (claims.get(k) ?? 0) + 1); }
        if (eb && b) { const k = `${h.id}/${eb.id}/${b}`; claims.set(k, (claims.get(k) ?? 0) + 1); }
      }
    }
  }
  return { claims, taken };
}

/** Makes the wires these links are missing, in one harness or all that carry them. `refused` says what was in the way. */
export function wireOps(document: SystemDocument, pins: LinkPins, links: string[], only?: { harness?: string; pin?: string }): { ops: Op[]; refused: string[] } {
  const wanted = new Map<string, { a: WireEnd; b: WireEnd; shared?: true }[]>();
  const refused: string[] = [];
  const linkSet = new Set(links);
  const byId = harnessesOf(document)?.byId;
  const targets: { id: string; leg: Leg; h: DocumentHarness; linkPins: LinkPin[] }[] = [];
  const touched = new Set<DocumentHarness>();
  for (const [id, linkPins] of pins) {
    if (!linkSet.has(id)) continue;
    const link = linkOf(document, id);
    if (!link) continue;
    for (const leg of legsOf(document, link)) {
      if (!leg.harness || (only?.harness && only.harness !== leg.harness)) continue;
      const h = byId?.get(leg.harness);
      if (!h) continue;
      touched.add(h);
      targets.push({ id, leg, h, linkPins });
    }
  }
  const { claims, taken } = harnessClaims(document, pins, touched);
  for (const { leg, h, linkPins } of targets) {
    const [ea, eb] = endsOf(document, { ends: h.ends ?? [] }, leg.stretch);
    if (!ea || !eb) continue;
    const joined = joinsOf(h);
    const s = leg.stretch;
    for (const p of linkPins) {
      if (only?.pin && only.pin !== p.a) continue;
      const aPin = s.from === undefined ? p.a : seatOf(document, s.from, s.link, p.a);
      const bPin = s.to === undefined ? p.b : seatOf(document, s.to, s.link, p.a);
      if (!aPin || !bPin) continue;
      const [pa, pb] = [`${ea.id}/${aPin}`, `${eb.id}/${bPin}`];
      if (joined(pa) === joined(pb)) continue;
      const [x, y] = [`${h.id}/${pa}`, `${h.id}/${pb}`];
      const blocked = [x, y].find((k) => taken.has(k) && (claims.get(k) ?? 0) < 2);
      if (blocked) { refused.push(`${blocked.split("/").slice(1).join("-").toUpperCase()} has ${designator(taken.get(blocked)!)}`); continue; }
      let list = wanted.get(h.id);
      if (!list) wanted.set(h.id, (list = []));
      list.push({ a: { at: ea.id, cavity: aPin }, b: { at: eb.id, cavity: bPin }, ...(taken.has(x) || taken.has(y) ? { shared: true } : {}) });
      if (!taken.has(x)) taken.set(x, "new");
      if (!taken.has(y)) taken.set(y, "new");
    }
  }
  return { ops: [...wanted].map(([h, wires]) => items(h, "wires", wires)), refused };
}

/** Makes just these `(link, pin)` wires in one batch, preserving their order and checking shared pins against the whole harness. */
export function wirePinOps(document: SystemDocument, pins: LinkPins, list: readonly { link: string; pin: string }[], harness?: string): { ops: Op[]; refused: string[] } {
  const wanted = new Map<string, { a: WireEnd; b: WireEnd; shared?: true }[]>();
  const refused: string[] = [];
  const byId = harnessesOf(document)?.byId;
  const legsByLink = new Map<string, { leg: Leg; h: DocumentHarness; ea: HarnessEnd; eb: HarnessEnd; pinMap: Map<string, LinkPin> }[]>();
  const touched = new Set<DocumentHarness>();
  for (const { link: id } of list) {
    if (legsByLink.has(id)) continue;
    const linkPins = pins.get(id);
    const link = linkPins ? linkOf(document, id) : undefined;
    if (!link || !linkPins) { legsByLink.set(id, []); continue; }
    const pinMap = new Map(linkPins.map((p) => [p.a, p]));
    const entries: { leg: Leg; h: DocumentHarness; ea: HarnessEnd; eb: HarnessEnd; pinMap: Map<string, LinkPin> }[] = [];
    for (const leg of legsOf(document, link)) {
      if (!leg.harness || (harness && harness !== leg.harness)) continue;
      const h = byId?.get(leg.harness);
      if (!h) continue;
      const [ea, eb] = endsOf(document, { ends: h.ends ?? [] }, leg.stretch);
      if (!ea || !eb) continue;
      touched.add(h);
      entries.push({ leg, h, ea, eb, pinMap });
    }
    legsByLink.set(id, entries);
  }
  const { claims, taken } = harnessClaims(document, pins, touched);
  // A wire asked for here can join what a later one would.
  const up = new Map<string, string>();
  const root = (h: DocumentHarness, place: string) => { let at = `${h.id}/${joinsOf(h)(place)}`; while (up.has(at)) at = up.get(at)!; return at; };
  for (const { link: id, pin } of list) {
    for (const { leg, h, ea, eb, pinMap } of legsByLink.get(id) ?? []) {
      const p = pinMap.get(pin);
      if (!p) continue;
      const s = leg.stretch;
      const aPin = s.from === undefined ? p.a : seatOf(document, s.from, s.link, p.a);
      const bPin = s.to === undefined ? p.b : seatOf(document, s.to, s.link, p.a);
      if (!aPin || !bPin) continue;
      const [pa, pb] = [`${ea.id}/${aPin}`, `${eb.id}/${bPin}`];
      const [ra, rb] = [root(h, pa), root(h, pb)];
      if (ra === rb) continue;
      const [x, y] = [`${h.id}/${pa}`, `${h.id}/${pb}`];
      const blocked = [x, y].find((k) => taken.has(k) && (claims.get(k) ?? 0) < 2);
      if (blocked) { refused.push(`${blocked.split("/").slice(1).join("-").toUpperCase()} has ${designator(taken.get(blocked)!)}`); continue; }
      let out = wanted.get(h.id);
      if (!out) wanted.set(h.id, (out = []));
      out.push({ a: { at: ea.id, cavity: aPin }, b: { at: eb.id, cavity: bPin }, ...(taken.has(x) || taken.has(y) ? { shared: true } : {}) });
      up.set(ra, rb);
      if (!taken.has(x)) taken.set(x, "new");
      if (!taken.has(y)) taken.set(y, "new");
    }
  }
  return { ops: [...wanted].map(([h, wires]) => items(h, "wires", wires)), refused };
}

/** What dropping links on a target does, taken one after the other; `turn` picks among the ways it can go. */
export function dropOnto(document: SystemDocument, pins: LinkPins, dragged: { link: string; index: number }[], target: Target, turn: number, rightward: (link: string) => boolean): (Routed & { ways: number }) | null {
  let after = document;
  let onto = target;
  let [ways, bundles] = [0, 0];
  const ops: Op[] = [];
  for (const { link, index } of dragged) {
    const legs = legsOf(after, linkOf(after, link)!).length;
    const all = waysOnto(after, pins.get(link) ?? [], link, Math.min(index, legs - 1), onto, rightward(link));
    if (!all.length) continue;
    const one = all[turn % all.length];
    ways = Math.max(ways, all.length);
    if ("error" in one) return { ...one, ways };
    ops.push(...one.ops);
    bundles += one.bundles;
    // The first makes the harness, the others join it.
    if (onto === "new") onto = { harness: one.after.harnesses!.at(-1)!.id };
    after = one.after;
  }
  return ops.length ? { ops, after, bundles, ways } : null;
}

/** A patch connector on one stretch of a link, with a pin for each of its wires; without a link it stands alone. */
export function addPatch(document: SystemDocument, pins: LinkPins, on: { link: string; index: number } | null, rightward = true): (Routed & { patch: string }) {
  const patch = nextId("pc", usedIds(document));
  const count = on ? pins.get(on.link)?.length ?? 0 : 37;
  if (!count) return { error: "Not mapped", patch };
  const add: Op = { op: "add-patch", id: patch, name: patchName(document, patch), pinCount: count };
  const after = preview(document, [add]);
  if (!on) return { ops: [add], after, bundles: 0, patch };
  const [made] = waysOnto(after, pins.get(on.link)!, on.link, on.index, { patch }, rightward);
  return "error" in made ? { ...made, patch } : { ...made, ops: [add, ...made.ops], patch };
}
