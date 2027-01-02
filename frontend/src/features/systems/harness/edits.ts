/** How harness edits show before they are stored, and the ops that take them back. The working copy calls these. */
import { unplaced } from "../placing";
import type { DocumentHarness, DocumentPatch, HarnessEnd, HarnessList, HarnessAbout, Op, Stretch, SystemDocument, Wire, WireEnd } from "../api";
import { asStretch, linkOf, stopKey, stopsOf, stretchKey } from "./stretches";

type Item = { id: string } & Record<string, unknown>;
type Fields = Record<string, unknown>;

export const HARNESS_LISTS: HarnessList[] = ["ends", "nodes", "cables", "bundles", "wires"];

/** What changed in a harness: its name, number, notes, links and defaults under `harnesses`, else one item of one of its lists. */
export interface HarnessChange { list: "harnesses" | `harness:${string}/${HarnessList}`; id: string; before: unknown; after: unknown }

const text = (value: unknown) => JSON.stringify(value);

/** The letters the ids of an item take; the engine numbers them the same way. */
function lettersOf(list: HarnessList, kind?: unknown): string {
  if (list === "ends") return kind === "patch" || kind === "connector" ? "c" : "t";
  if (list === "nodes") return { branch: "bp", splice: "s", resistor: "r", diode: "d", fuse: "f" }[String(kind)] ?? "s";
  if (list === "cables") return kind === "twist" ? "tw" : "cb";
  return list === "bundles" ? "b" : "w";
}

/** Gives out the harness's next ids, one after the other. */
export function numberer(document: SystemDocument, harness: string): (list: HarnessList, kind?: unknown) => string {
  const last = { ...document.harnessNumbers?.[harness] };
  return (list, kind) => {
    const letters = lettersOf(list, kind);
    last[letters] = (last[letters] ?? 0) + 1;
    return `${letters}${last[letters]}`;
  };
}

const ABOUT = ["partNumber", "partRevision", "notes", "pictures"] as const;
const LISTED: readonly string[] = ["notes", "pictures"];
/** Its number, notes and pictures, where it has them. */
const aboutOf = (h: HarnessAbout): HarnessAbout => Object.fromEntries(ABOUT.filter((k) => h[k] !== undefined).map((k) => [k, h[k]]));

export function harnessParts(document: SystemDocument): { list: HarnessChange["list"]; id: string; value: unknown }[] {
  return (document.harnesses ?? []).flatMap((h) => [
    { list: "harnesses" as const, id: h.id, value: { name: h.name, ...aboutOf(h), links: h.links, defaults: h.defaults ?? {} } },
    ...HARNESS_LISTS.flatMap((list) => (h[list] ?? []).map((item) => ({ list: `harness:${h.id}/${list}` as const, id: item.id, value: item }))),
  ]);
}

/** What `to` sets over `from`; null takes a field away. */
function patch(from: Fields, to: Fields): Fields {
  const keys = [...new Set([...Object.keys(from), ...Object.keys(to)])].filter((k) => text(from[k]) !== text(to[k]));
  return Object.fromEntries(keys.map((k) => [k, to[k] ?? null]));
}

/** Harnesses in the order they can go back: one that gives up a stretch comes ahead of the one it goes back to. */
function lettingGoFirst(changes: HarnessChange[], ids: string[]): string[] {
  const links = (id: string, side: "before" | "after") => ((changes.find((c) => c.list === "harnesses" && c.id === id)?.[side] as DocumentHarness | undefined)?.links ?? []).map(stretchKey);
  const waiting = [...ids];
  const out: string[] = [];
  while (waiting.length) {
    const held = (id: string) => { const back = links(id, "before"); return waiting.some((x) => x !== id && links(x, "after").some((s) => back.includes(s))); };
    out.push(...waiting.splice(Math.max(0, waiting.findIndex((id) => !held(id))), 1));
  }
  return out;
}

/** The most different changes to wires sent one by one; a batch takes 500 ops. */
export const MOST_SETS = 450;

/** `before` goes ahead of the system's own undo ops, `after` behind them; `gone` is what they take out. */
export function undoHarnessOps(changes: HarnessChange[]): { before: Op[]; after: Op[]; gone: string[] } {
  const [before, after, last, gone]: [Op[], Op[], Op[], string[]] = [[], [], [], []];
  const at = (c: HarnessChange) => (c.list === "harnesses" ? c.id : c.list.slice("harness:".length).split("/")[0]);
  for (const harness of lettingGoFirst(changes, [...new Set(changes.map(at))])) {
    const mine = changes.filter((c) => at(c) === harness);
    const meta = mine.find((c) => c.list === "harnesses");
    const of = (list: HarnessList) => mine.filter((c) => c.list === `harness:${harness}/${list}`);
    if (meta && meta.before === undefined) {
      before.push({ op: "remove-harness", id: harness });
      gone.push(harness);
      continue;
    }
    if (meta && meta.after === undefined) {
      const { name, links, defaults } = meta.before as DocumentHarness;
      const content = { ...aboutOf(meta.before as DocumentHarness), defaults, ...Object.fromEntries(HARNESS_LISTS.map((list) => [list, of(list).map((c) => c.before)])) };
      // Once the others have let go of what it carried.
      last.push({ op: "add-harness", id: harness, name, links, content, restore: true });
      continue;
    }
    // Connector ends come and go with the links.
    const linked = (c: HarnessChange) => ["connector", "patch"].includes(((c.before ?? c.after) as HarnessEnd).kind);
    // A bundle or wire that moved is lifted and put back: on the way it could close a loop, or take a pin still in use.
    // So are wires of more different changes than one batch has room for.
    const sets = of("wires").flatMap((c) => (c.before && c.after ? [text(patch(c.after as Fields, c.before as Fields))] : []));
    const many = new Set(sets).size > MOST_SETS;
    const ran = (c: HarnessChange) => { const [p, q] = [c.before, c.after] as (Fields | undefined)[]; return /\/(bundles|wires)$/.test(c.list) && !!p && !!q && ((many && c.list.endsWith("/wires")) || text(p.a) !== text(q.a) || text(p.b) !== text(q.b)); };
    const back = (list: HarnessList) => of(list).filter((c) => (c.after === undefined || ran(c)) && !(list === "ends" && linked(c)));
    const out = (list: HarnessList) => of(list).filter((c) => (c.before === undefined || ran(c)) && !(list === "ends" && linked(c)));
    const add = (list: HarnessList) => {
      const items = back(list).map((c) => c.before);
      if (items.length) after.push({ op: "add-harness-items", harness, list, items, restore: true });
    };
    const remove = (list: HarnessList) => {
      const ids = out(list).map((c) => c.id);
      if (ids.length) after.push({ op: "remove-harness-items", harness, list, ids });
      gone.push(...out(list).filter((c) => !ran(c)).map((c) => `${harness}/${c.id}`));
    };
    remove("wires"); remove("bundles");
    // Ends a link brought go with it.
    gone.push(...of("ends").filter((c) => c.before === undefined && linked(c)).map((c) => `${harness}/${c.id}`));
    if (meta) {
      const set = patch(meta.after as Fields, meta.before as Fields);
      const defaults = patch((meta.after as DocumentHarness).defaults as Fields, (meta.before as DocumentHarness).defaults as Fields);
      const ends = of("ends").filter((c) => c.after === undefined && linked(c)).map((c) => c.before);
      after.push({
        op: "set-harness", id: harness, ...Object.fromEntries(["name", ...ABOUT].filter((k) => k in set).map((k) => [k, set[k] ?? (LISTED.includes(k) ? [] : null)])), ...(Object.keys(defaults).length ? { defaults } : {}),
        ...("links" in set ? { links: set.links, ...(ends.length ? { ends } : {}) } : {}),
      });
    }
    add("ends"); add("nodes"); add("cables");
    for (const list of HARNESS_LISTS) {
      const groups = new Map<string, { set: Fields; ids: string[] }>();
      for (const c of of(list)) {
        if (c.before === undefined || c.after === undefined || ran(c)) continue;
        const set = patch(c.after as Fields, c.before as Fields);
        const group = groups.get(text(set)) ?? { set, ids: [] };
        group.ids.push(c.id);
        groups.set(text(set), group);
      }
      for (const { set, ids } of groups.values()) after.push({ op: "set-harness-items", harness, list, ids, set });
    }
    add("bundles"); add("wires");
    remove("cables"); remove("nodes"); remove("ends");
  }
  return { before, after: [...after, ...last], gone };
}

/** The ends the links give a harness: known ones stay, new ones take the next numbers. */
function followLinks(document: SystemDocument, links: Stretch[], ends: HarnessEnd[], next: () => string): HarnessEnd[] {
  const wanted = links.flatMap((s) => { const link = linkOf(document, s.link); return (link && stopsOf(link, s)) ?? []; });
  const keys = new Set(wanted.map(stopKey));
  const follows = (e: HarnessEnd) => e.kind === "connector" || e.kind === "patch";
  const kept = ends.filter((e) => !follows(e) || keys.has(stopKey(e)));
  const have = new Set(kept.filter(follows).map(stopKey));
  for (const stop of wanted) {
    if (have.has(stopKey(stop))) continue;
    have.add(stopKey(stop));
    kept.push({ id: next(), kind: "patch" in stop ? "patch" : "connector", ...stop });
  }
  return kept;
}

/** `ends` with those that come back where they were, by their numbers: connectors are drawn in this order. */
function withEnds(ends: HarnessEnd[], back: HarnessEnd[]): HarnessEnd[] {
  const out = [...ends];
  const split = (id: string) => /^([a-z]+)(\d+)$/.exec(id) ?? [];
  for (const end of back) {
    const [, letters, n] = split(end.id);
    const at = out.findIndex((e) => { const [, mine, m] = split(e.id); return mine === letters && Number(m) > Number(n); });
    out.splice(at < 0 ? out.length : at, 0, end);
  }
  return out;
}

const highest = (numbers: Record<string, number>, ids: string[]) => {
  const out = { ...numbers };
  for (const id of ids) {
    const [, letters, n] = /^([a-z]+)(\d+)$/.exec(id) ?? [];
    if (letters) out[letters] = Math.max(out[letters] ?? 0, Number(n));
  }
  return out;
};

const itemIds = (h: DocumentHarness) => HARNESS_LISTS.flatMap((list) => (h[list] ?? []).map((x) => x.id));

function stored(document: SystemDocument, harness: DocumentHarness): SystemDocument {
  const others = (document.harnesses ?? []);
  const at = others.findIndex((h) => h.id === harness.id);
  return {
    ...document,
    harnesses: at < 0 ? [...others, harness] : others.map((h, i) => (i === at ? harness : h)),
    harnessNumbers: { ...document.harnessNumbers, [harness.id]: highest(document.harnessNumbers?.[harness.id] ?? {}, itemIds(harness)) },
  };
}

export function addedHarness(document: SystemDocument, given: Fields): SystemDocument {
  const { id, name, content, ...rest } = given as unknown as DocumentHarness & { content?: Partial<DocumentHarness> };
  const links = rest.links.map(asStretch);
  const harness = { ...content, id, name, links } as DocumentHarness;
  harness.ends = followLinks(document, links, content?.ends ?? [], (() => {
    const next = numberer(stored(document, harness), id);
    return () => next("ends", "connector");
  })());
  // Another item may get the number of one it does not have.
  const here = new Set(HARNESS_LISTS.flatMap((list) => (harness[list] ?? []).map((x) => x.id)));
  const about = <T extends { at?: string[] }>(list: T[]) => list.map((x) => (x.at ? { ...x, at: x.at.filter((id) => here.has(id)) } : x));
  if (harness.notes) harness.notes = about(harness.notes);
  if (harness.pictures) harness.pictures = about(harness.pictures);
  return stored(document, harness);
}

const laid = (item: Fields, set: Fields) => Object.fromEntries(Object.entries({ ...item, ...set }).filter(([, v]) => v !== null));
/** What a bundle's edit makes untrue of it: a length typed is not measured, and it runs elsewhere now. What someone shaped in Prism is no
 *  measure of its length, and stays. */
const outdated = (bundle: Fields, set: Fields) => {
  const longer = "lengthMm" in set && set.lengthMm !== (bundle.lengthMm ?? null);
  const elsewhere = "a" in set || "b" in set;
  return {
    ...(longer ? { measured: null, estimated: null } : {}), ...(set.points ? { measured: null } : {}),
    ...(longer || elsewhere || set.points ? { path: null } : {}), ...(elsewhere || set.path ? { points: null, replaces: null } : {}),
  };
};
const sameEnd = (a: WireEnd, b: WireEnd) => a.at === b.at && a.cavity === b.cavity && a.land === b.land;

/** `document` after one op on a harness that exists; any other op leaves it as it is. */
export function applyHarnessOp(document: SystemDocument, op: string, given: Fields): SystemDocument {
  const args = given as { id?: string; harness?: string; list?: HarnessList; ids?: string[]; items?: Fields[]; set?: Fields };
  const id = args.harness ?? args.id;
  const harness = document.harnesses?.find((h) => h.id === id);
  if (!harness || !op.match(/harness|^move-wires$/)) return document;
  const list = args.list ?? "wires";
  const items = (harness[list] ?? []) as unknown as Item[];
  const put = (next: Fields[]) => stored(document, { ...harness, [list]: next });
  switch (op) {
    case "set-harness": {
      const { name, defaults, ends, ...rest } = given as Partial<DocumentHarness>;
      // The server leaves out an empty list.
      const numbered: HarnessAbout = Object.fromEntries(ABOUT.filter((k) => k in rest).map((k) => [k, LISTED.includes(k) && !(rest[k] as unknown[] | null)?.length ? undefined : rest[k] ?? undefined]));
      // The revision is of the number, and goes with it.
      if ("partNumber" in numbered && numbered.partNumber === undefined) numbered.partRevision = undefined;
      const links = rest.links?.map(asStretch);
      const next = numberer(document, harness.id);
      const now = links ? followLinks(document, links, withEnds(harness.ends ?? [], ends ?? []), () => next("ends", "connector")) : harness.ends;
      const left = new Set(harness.ends?.filter((e) => !now?.some((x) => x.id === e.id)).map((e) => `${harness.id}/${e.id}`));
      const layout = left.size ? { layout: Object.fromEntries(Object.entries(document.layout ?? {}).filter(([key]) => !left.has(key))) } : {};
      return stored({ ...document, ...layout }, {
        ...harness, ...numbered, name: name ?? harness.name, links: links ?? harness.links,
        defaults: laid((harness.defaults ?? {}) as Fields, (defaults ?? {}) as Fields), ends: now,
      });
    }
    case "remove-harness": return {
      ...unplaced(document, harness.id),
      harnesses: document.harnesses!.filter((h) => h !== harness),
      retiredIds: [...(document.retiredIds ?? []), harness.id],
      layout: Object.fromEntries(Object.entries(document.layout ?? {}).filter(([key]) => key !== harness.id && !key.startsWith(`${harness.id}/`))),
    };
    case "add-harness-items": {
      const next = numberer(document, harness.id);
      const all = [...items, ...(args.items ?? []).map((x) => ({ ...x, id: (x.id as string | undefined) ?? next(list, x.kind) }))];
      // Back where it was, not at the end: wires are listed by their numbers.
      return put(given.restore && list === "wires" ? all.sort((x, y) => Number(x.id.slice(1)) - Number(y.id.slice(1))) : all);
    }
    case "set-harness-items": return put(items.map((x) => (args.ids?.includes(x.id) ? laid(x, { ...(list === "bundles" ? outdated(x, args.set ?? {}) : {}), ...args.set }) : x)));
    case "remove-harness-items": return {
      ...put(items.filter((x) => !args.ids?.includes(x.id))),
      layout: Object.fromEntries(Object.entries(document.layout ?? {}).filter(([key]) => !args.ids?.some((x) => key === `${harness.id}/${x}`))),
    };
    case "move-wires": {
      const { from, to } = given as { from: WireEnd; to: WireEnd };
      const moved = (e: WireEnd) => (sameEnd(e, from) ? to : e);
      return stored(document, { ...harness, wires: harness.wires?.map((w: Wire) => ({ ...w, a: moved(w.a), b: moved(w.b) })) });
    }
    default: return document;
  }
}

/** `document` after one op on patch connectors, the links through them, or connector savers; else as it was. */
export function applyPatchOp(document: SystemDocument, op: string, given: Fields): SystemDocument {
  const args = given as { id?: string; set?: Fields; pins?: Record<string, DocumentPatch["pins"] | null>; moves?: Record<string, string>; through?: { patch: string }[] };
  const each = (id: unknown, change: (p: DocumentPatch) => DocumentPatch) => document.patches?.map((p) => (p.id === id ? change(p) : p));
  const link = (set: Fields) => document.connections?.map((c) => (c.id === args.id ? { ...c, ...set } : c));
  const laidPins = (pins: object) => Object.fromEntries(Object.entries(pins).filter(([, on]) => (on as unknown[] | null)?.length));
  switch (op) {
    case "add-patch": { const { restore: _, ...item } = given; return { ...document, patches: [...(document.patches ?? []), item as unknown as DocumentPatch] }; }
    case "set-patch": return { ...document, patches: each(args.id, (p) => laid(p as unknown as Fields, args.set ?? {}) as unknown as DocumentPatch) };
    case "remove-patch": return {
      ...unplaced(document, args.id!), patches: document.patches?.filter((p) => p.id !== args.id), retiredIds: [...(document.retiredIds ?? []), args.id!],
      savers: Object.fromEntries(Object.entries(document.savers ?? {}).filter(([key]) => key !== args.id)),
      layout: Object.fromEntries(Object.entries(document.layout ?? {}).filter(([key]) => key !== args.id)),
    };
    case "set-patch-pins": return { ...document, patches: each(args.id, (p) => ({ ...p, pins: laidPins({ ...p.pins, ...args.pins }) })) };
    case "move-patch-pins": {
      const to = (pin: string) => args.moves?.[pin] ?? pin;
      const pins: NonNullable<DocumentPatch["pins"]> = {};
      for (const [pin, on] of Object.entries(document.patches?.find((p) => p.id === args.id)?.pins ?? {})) pins[to(pin)] = [...(pins[to(pin)] ?? []), ...on];
      return {
        ...document, patches: each(args.id, (p) => ({ ...p, pins })),
        harnesses: document.harnesses?.map((h) => {
          const here = new Set(h.ends?.filter((e) => e.patch === args.id).map((e) => e.id));
          const moved = (e: WireEnd) => (here.has(e.at) && e.cavity ? { ...e, cavity: to(e.cavity) } : e);
          return here.size ? { ...h, wires: h.wires?.map((w) => ({ ...w, a: moved(w.a), b: moved(w.b) })) } : h;
        }),
      };
    }
    case "set-through": {
      const over = new Set(args.through?.map((t) => t.patch));
      const off = (p: DocumentPatch) => ({ ...p, pins: laidPins(Object.fromEntries(Object.entries(p.pins ?? {}).map(([pin, on]) => [pin, on.filter((x) => x.link !== args.id)]))) });
      return { ...document, connections: link({ through: args.through }), patches: document.patches?.map((p) => (over.has(p.id) ? p : off(p))) };
    }
    case "set-link": return { ...document, connections: link({ testOnly: given.testOnly }) };
    case "set-savers": return { ...document, savers: laid((document.savers ?? {}) as Fields, given.items as Fields) as SystemDocument["savers"] };
    default: return document;
  }
}

/** `edits` with new harness items renumbered past the numbers `document` has already given out. */
export function renumbered(edits: Op[][], document: SystemDocument): Op[][] {
  const last = structuredClone(document.harnessNumbers ?? {});
  const names = new Map<string, string>();
  const rename = (harness: unknown, value: unknown, key: string): unknown => {
    if (typeof value === "string") {
      if (key === "layout") return value.replace(/^([^/]+)\/(.+)$/, (all, h, id) => (names.has(all) ? `${h}/${names.get(all)}` : `${h}/${id}`));
      return ["id", "ids", "at", "a", "b", "cable", "twist"].includes(key) ? names.get(`${harness}/${value}`) ?? value : value;
    }
    if (Array.isArray(value)) return value.map((v) => rename(harness, v, key));
    if (!value || typeof value !== "object") return value;
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, rename(harness, v, k)]));
  };
  return edits.map((ops) => ops.map((op) => {
    if (op.op === "set-layout") {
      return { ...op, items: Object.fromEntries(Object.entries(op.items as Fields).map(([k, v]) => [rename(null, k, "layout") as string, v])) };
    }
    const harness = op.harness as string | undefined;
    if (op.op === "set-harness") {
      return { ...op, ...Object.fromEntries(LISTED.filter((k) => Array.isArray(op[k])).map((k) => [k, (op[k] as Fields[]).map((x) => (x.at ? { ...x, at: rename(op.id, x.at, "at") } : x))])) } as Op;
    }
    if (!harness) return op;
    if (op.op === "add-harness-items" && !op.restore) {
      const counts = last[harness] ??= {};
      for (const item of op.items as Item[]) {
        const letters = lettersOf(op.list as HarnessList, item.kind);
        const n = item.id ? Number(item.id.slice(letters.length)) : 0;
        if (item.id && n <= (counts[letters] ?? 0)) names.set(`${harness}/${item.id}`, `${letters}${counts[letters] + 1}`);
        counts[letters] = Math.max(n, (counts[letters] ?? 0) + 1);
      }
    }
    const { op: name, harness: own, list, ...rest } = op;
    return { op: name, harness: own, ...(list ? { list } : {}), ...(rename(harness, rest, "") as Fields) };
  }));
}
