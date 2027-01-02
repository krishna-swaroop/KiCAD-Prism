/** A harness made again on other connectors: its wires, parts, lengths and layout, under a harness of its own. */
import { nextId, spelt, usedIds, type ConnectionEnd, type DocumentConnection, type DocumentHarness, type Mapping, type Op, type SystemDocument, type ViewOccurrence, type WireEnd } from "../api";
import { designator, pinText, unconnected } from "./model";
import { isCarried, linkOf } from "./stretches";

const keyOf = (e: { occ?: string; conn?: string }) => `${e.occ}/${e.conn}`;
const endFrom = (key: string) => { const at = key.indexOf("/"); return { occ: key.slice(0, at), conn: key.slice(at + 1) }; };
const NOT_CONNECTED = new Set(["DNC", "NC", "N/C", "DNU"]);

/** The ends of a harness that need a connector of their own in a copy. */
export const endsToPlace = (harness: DocumentHarness) => (harness.ends ?? []).filter((e) => e.kind === "connector");

/** Why a harness cannot be copied, if it cannot. */
export const notCopied = (harness: DocumentHarness): string | null => ((harness.ends ?? []).some((e) => e.kind === "patch") ? "A harness on a patch connector cannot be copied" : null);

/** A net's name without its sheet, for comparing boards. */
const shortNet = (net: string) => net.slice(net.lastIndexOf("/") + 1).toLowerCase();

/** The wired pins of one end that are on a net of another name on the connector `to`: the wire there carries something else. */
export function otherNets(occurrences: readonly ViewOccurrence[], harness: DocumentHarness, end: { id: string; occ?: string; conn?: string }, to: string): { number: string; nets: [string, string] }[] {
  const pinsOf = (key: string) => { const { occ, conn } = endFrom(key); return new Map(occurrences.find((o) => o.id === occ)?.connectors.find((c) => c.name === conn)?.pins.map((p) => [p.number, p.net])); };
  const [was, now] = [pinsOf(keyOf(end)), pinsOf(to)];
  const wired = new Set((harness.wires ?? []).flatMap((w) => [w.a, w.b]).flatMap((e) => (e.at === end.id && e.cavity ? [e.cavity] : [])));
  return [...was].flatMap(([number, net]) => {
    const next = now.get(number);
    return !wired.has(number) || !net || !next || unconnected(net) || unconnected(next) || shortNet(net) === shortNet(next) ? [] : [{ number, nets: [spelt(net), spelt(next)] as [string, string] }];
  });
}

/** The same mapping for a link drawn the other way. */
const turned = (m: Mapping): Mapping => (m.kind === "pin-map" ? { kind: "pin-map", pinMap: Object.fromEntries(Object.entries(m.pinMap).map(([p, q]) => [q, p])) } : m);
const pairsOf = (m: Mapping | undefined) => (m?.kind === "pin-map" ? Object.entries(m.pinMap).map((pair) => pair.join("=")).sort().join() : m?.kind ?? "");

/** The wire ends a harness joins, through its splices and the parts in line. */
function groupsOf(harness: DocumentHarness): WireEnd[][] {
  const nodes = new Set(harness.nodes?.map((n) => n.id));
  const key = (e: WireEnd) => (nodes.has(e.at) ? e.at : `${e.at}/${e.cavity ?? e.land ?? ""}`);
  let groups: WireEnd[][] = [];
  for (const { a, b } of harness.wires ?? []) {
    const on = new Set([key(a), key(b)]);
    const met = groups.filter((g) => g.some((e) => on.has(key(e))));
    groups = [...groups.filter((g) => !met.includes(g)), [...met.flat(), a, b]];
  }
  return groups;
}

/** The ops that copy `harness` with each of its connectors, by end, on the one `to` names, and the wires that have no pin there. */
export function copyOps(document: SystemDocument, occurrences: readonly ViewOccurrence[], harness: DocumentHarness, name: string, to: ReadonlyMap<string, string>): { id: string; ops: Op[]; left: string[] } | { error: string } {
  const used = usedIds(document);
  const take = (prefix: string) => { const id = nextId(prefix, used); used.add(id); return id; };
  const ops: Op[] = [];
  const places = new Map(endsToPlace(harness).map((e) => [keyOf(e), to.get(e.id)!]));
  const taken = new Set<string>();
  const subports = new Map<string, string>();
  /** The same end of a link on the copy's connector, with the same pins when it has only some. */
  const moved = (end: ConnectionEnd): ConnectionEnd => {
    const there = endFrom(places.get(keyOf(end))!);
    if (!end.subport || keyOf(there) === keyOf(end)) return end.subport ? { ...there, subport: end.subport } : there;
    const made = `${end.subport} ${keyOf(there)}`;
    if (!subports.has(made)) {
      const own = document.subports!.find((s) => s.id === end.subport)!;
      subports.set(made, take("sp"));
      ops.push({ op: "add-subport", id: subports.get(made)!, ...there, name: own.name, pins: own.pins });
    }
    return { ...there, subport: subports.get(made)! };
  };
  const pinsIn = (e: ConnectionEnd) => (e.subport ? [...document.subports!.find((p) => p.id === e.subport)!.pins].sort().join() : "");
  const groups = groupsOf(harness);
  /** Whether a mapping from `like`'s first end to its second joins what `like` does, or what its wires do while nobody has mapped it. */
  const joinsAs = (mapping: Mapping, like: DocumentConnection) => {
    if (like.mapping) return pairsOf(mapping) === pairsOf(like.mapping);
    const pinsOf = (group: WireEnd[], side: ConnectionEnd) => {
      const at = harness.ends?.find((e) => keyOf(e) === keyOf(side))?.id, only = side.subport && document.subports!.find((s) => s.id === side.subport)!.pins;
      return group.flatMap((e) => (e.at === at && e.cavity && (!only || only.includes(e.cavity)) ? [e.cavity] : []));
    };
    return groups.every((group) => {
      const [from, onto] = [pinsOf(group, like.a), pinsOf(group, like.b)];
      if (!from.length || !onto.length) return true;
      const pairs = mapping.kind === "pin-map" ? Object.entries(mapping.pinMap) : [...from, ...onto].map((n) => [n, n]);
      const met = pairs.filter(([p, q]) => from.includes(p) || onto.includes(q));
      return met.length > 0 && met.every(([p, q]) => from.includes(p) && onto.includes(q));
    });
  };
  /** Whether a link from `a` to `b`, drawn either way, joins the same pins as `like` does. One without a mapping can take its. */
  const matches = (c: DocumentConnection, like: DocumentConnection, a: ConnectionEnd, b: ConnectionEnd) => (
    [[c.a, c.b, c.mapping], [c.b, c.a, c.mapping && turned(c.mapping)]] as const).some(([x, y, mapping]) => (
    keyOf(x) === keyOf(a) && keyOf(y) === keyOf(b) && pinsIn(x) === pinsIn(like.a) && pinsIn(y) === pinsIn(like.b) && (!mapping || joinsAs(mapping, like))));
  const links: string[] = [];
  for (const { link } of harness.links) {
    const like = linkOf(document, link)!;
    const [a, b] = [endFrom(places.get(keyOf(like.a))!), endFrom(places.get(keyOf(like.b))!)];
    const known = document.connections!.find((c) => c.kind === "link" && !c.through?.length && !isCarried(document, c.id) && !taken.has(c.id) && matches(c, like, a, b));
    if (known) {
      taken.add(known.id); links.push(known.id);
      // Nobody has said yet which pins it joins.
      if (!known.mapping && like.mapping) ops.push({ op: "set-mapping", id: known.id, mapping: keyOf(known.a) === keyOf(a) ? like.mapping : turned(like.mapping) });
      continue;
    }
    const [from, onto] = [moved(like.a), moved(like.b)];
    const same = (p: ConnectionEnd, q: ConnectionEnd) => keyOf(p) === keyOf(q) && (p.subport ?? null) === (q.subport ?? null);
    const other = document.connections!.find((c) => (same(c.a, from) && same(c.b, onto)) || (same(c.a, onto) && same(c.b, from)));
    if (other) {
      const holder = document.harnesses?.find((h) => h.links.some((s) => s.link === other.id))?.name;
      const mapping = other.mapping && (keyOf(other.a) === keyOf(from) ? other.mapping : turned(other.mapping));
      const differs = !holder && other.kind === "link" && !other.through?.length && mapping && !joinsAs(mapping, like);
      return { error: differs ? `${designator(other.id)} joins other pins of these connectors` : `${holder ?? designator(other.id)} already joins these connectors` };
    }
    const id = take("l");
    ops.push({ op: "connect", id, kind: "link", a: from, b: onto, ...(like.mapping ? { mapping: like.mapping } : {}), ...(like.testOnly ? { testOnly: true } : {}) });
    links.push(id);
  }

  const pinsAt = new Map(endsToPlace(harness).map((e) => {
    const { occ, conn } = endFrom(to.get(e.id)!);
    return [e.id, occurrences.find((o) => o.id === occ)?.connectors.find((c) => c.name === conn)?.pins];
  }));
  /** Whether a wire can finish there: the pin exists, and its board does not keep it unconnected. */
  const fits = (end: WireEnd, noted: boolean) => {
    const pins = pinsAt.get(end.at);
    if (!pins || end.cavity === undefined) return true;
    const pin = pins.find((p) => p.number === end.cavity);
    return pin !== undefined && (noted || !(pin.type === "no_connect" || (NOT_CONNECTED.has((pin.name ?? "").trim().toUpperCase()) && unconnected(pin.net))));
  };
  const left: string[] = [];
  const wires = (harness.wires ?? []).filter((w) => {
    const bad = [w.a, w.b].find((e) => !fits(e, w.note !== undefined));
    if (bad) left.push(`${designator(w.id)} (${designator(bad.at)}-${pinText(bad.cavity!)})`);
    return !bad;
  });
  const id = take("h");
  ops.push({
    op: "add-harness", id, name, links,
    content: {
      ...(harness.notes ? { notes: harness.notes } : {}), ...(harness.pictures ? { pictures: harness.pictures } : {}),
      defaults: harness.defaults ?? {}, nodes: (harness.nodes ?? []).map(({ at: _, ...n }) => n), cables: harness.cables ?? [], wires,
      ends: (harness.ends ?? []).map((e) => (e.kind === "connector" ? { ...e, ...endFrom(to.get(e.id)!) } : e)),
      // Where it runs, and what was measured, is of the one that was there.
      bundles: (harness.bundles ?? []).map(({ path: _, points: __, replaces: ___, measured, ...b }) => (measured ? { ...b, estimated: true } : b)),
    },
  });
  const inside = `${harness.id}/`;
  const layout = Object.entries(document.layout ?? {}).filter(([key]) => key.startsWith(inside));
  if (layout.length) ops.push({ op: "set-layout", items: Object.fromEntries(layout.map(([key, at]) => [`${id}/${key.slice(inside.length)}`, at])) });
  return { id, ops, left };
}
