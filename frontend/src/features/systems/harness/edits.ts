/** How harness edits show before they are stored, and the ops that take them back. The working copy calls these. */
import type { DocumentHarness, HarnessEnd, HarnessList, Op, SystemDocument, Wire, WireEnd } from "../api";

type Item = { id: string } & Record<string, unknown>;
type Fields = Record<string, unknown>;

export const HARNESS_LISTS: HarnessList[] = ["ends", "nodes", "cables", "bundles", "wires"];

/** What changed in a harness: its name, links and defaults under `harnesses`, else one item of one of its lists. */
export interface HarnessChange { list: "harnesses" | `harness:${string}/${HarnessList}`; id: string; before: unknown; after: unknown }

const text = (value: unknown) => JSON.stringify(value);

/** The letters the ids of an item take; the engine numbers them the same way. */
export function lettersOf(list: HarnessList, kind?: unknown): string {
  if (list === "ends") return kind === "inline" || kind === "connector" ? "c" : "t";
  if (list === "nodes") return { branch: "bp", splice: "s", resistor: "r", diode: "d" }[String(kind)] ?? "s";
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

export function harnessParts(document: SystemDocument): { list: HarnessChange["list"]; id: string; value: unknown }[] {
  return (document.harnesses ?? []).flatMap((h) => [
    { list: "harnesses" as const, id: h.id, value: { name: h.name, links: h.links, defaults: h.defaults ?? {} } },
    ...HARNESS_LISTS.flatMap((list) => (h[list] ?? []).map((item) => ({ list: `harness:${h.id}/${list}` as const, id: item.id, value: item }))),
  ]);
}

/** What `to` sets over `from`; null takes a field away. */
function patch(from: Fields, to: Fields): Fields {
  const keys = [...new Set([...Object.keys(from), ...Object.keys(to)])].filter((k) => text(from[k]) !== text(to[k]));
  return Object.fromEntries(keys.map((k) => [k, to[k] ?? null]));
}

/** `before` goes ahead of the system's own undo ops, `after` behind them; `gone` is what they take out. */
export function undoHarnessOps(changes: HarnessChange[]): { before: Op[]; after: Op[]; gone: string[] } {
  const [before, after, gone]: [Op[], Op[], string[]] = [[], [], []];
  const at = (c: HarnessChange) => (c.list === "harnesses" ? c.id : c.list.slice("harness:".length).split("/")[0]);
  for (const harness of new Set(changes.map(at))) {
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
      const content = { defaults, ...Object.fromEntries(HARNESS_LISTS.map((list) => [list, of(list).map((c) => c.before)])) };
      after.push({ op: "add-harness", id: harness, name, links, content, restore: true });
      continue;
    }
    // Connector ends come and go with the links.
    const linked = (c: HarnessChange) => ((c.before ?? c.after) as HarnessEnd).kind === "connector";
    // A run that moved is lifted and put back, since on the way it could close a loop.
    const ran = (c: HarnessChange) => { const [p, q] = [c.before, c.after] as (Fields | undefined)[]; return c.list.endsWith("/bundles") && !!p && !!q && (p.a !== q.a || p.b !== q.b); };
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
    if (meta) {
      const set = patch(meta.after as Fields, meta.before as Fields);
      const defaults = patch((meta.after as DocumentHarness).defaults as Fields, (meta.before as DocumentHarness).defaults as Fields);
      const ends = of("ends").filter((c) => c.after === undefined && linked(c)).map((c) => c.before);
      after.push({
        op: "set-harness", id: harness, ...("name" in set ? { name: set.name } : {}), ...(Object.keys(defaults).length ? { defaults } : {}),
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
  return { before, after, gone };
}

/** The ends the links give a harness: known ones stay, new ones take the next numbers. */
function followLinks(document: SystemDocument, links: string[], ends: HarnessEnd[], next: () => string): HarnessEnd[] {
  const key = (e: { occ?: string; conn?: string }) => `${e.occ}/${e.conn}`;
  const wanted = links.flatMap((id) => document.connections?.filter((c) => c.id === id) ?? []).flatMap((c) => [c.a, c.b]);
  const keys = new Set(wanted.map(key));
  const kept = ends.filter((e) => e.kind !== "connector" || keys.has(key(e)));
  const have = new Set(kept.map(key));
  for (const { occ, conn } of wanted) {
    if (have.has(key({ occ, conn }))) continue;
    have.add(key({ occ, conn }));
    kept.push({ id: next(), kind: "connector", occ, conn });
  }
  return kept;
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
  const { id, name, links, content } = given as unknown as DocumentHarness & { content?: Partial<DocumentHarness> };
  const harness = { ...content, id, name, links } as DocumentHarness;
  harness.ends = followLinks(document, links, content?.ends ?? [], (() => {
    const next = numberer(stored(document, harness), id);
    return () => next("ends", "connector");
  })());
  return stored(document, harness);
}

const laid = (item: Fields, set: Fields) => Object.fromEntries(Object.entries({ ...item, ...set }).filter(([, v]) => v !== null));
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
      const { name, links, defaults, ends } = given as Partial<DocumentHarness>;
      const next = numberer(document, harness.id);
      return stored(document, {
        ...harness, name: name ?? harness.name, links: links ?? harness.links,
        defaults: laid((harness.defaults ?? {}) as Fields, (defaults ?? {}) as Fields),
        ends: links ? followLinks(document, links, [...(harness.ends ?? []), ...(ends ?? [])], () => next("ends", "connector")) : harness.ends,
      });
    }
    case "remove-harness": return {
      ...document,
      harnesses: document.harnesses!.filter((h) => h !== harness),
      retiredIds: [...(document.retiredIds ?? []), harness.id],
      layout: Object.fromEntries(Object.entries(document.layout ?? {}).filter(([key]) => !key.startsWith(`${harness.id}/`))),
    };
    case "add-harness-items": {
      const next = numberer(document, harness.id);
      const all = [...items, ...(args.items ?? []).map((x) => ({ ...x, id: (x.id as string | undefined) ?? next(list, x.kind) }))];
      // Back where it was, not at the end: wires are listed by their numbers.
      return put(given.restore && list === "wires" ? all.sort((x, y) => Number(x.id.slice(1)) - Number(y.id.slice(1))) : all);
    }
    case "set-harness-items": return put(items.map((x) => (args.ids?.includes(x.id) ? laid(x, args.set ?? {}) : x)));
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

/** `edits` with new harness items renumbered past the numbers `document` has already given out. */
export function renumbered(edits: Op[][], document: SystemDocument): Op[][] {
  const last = structuredClone(document.harnessNumbers ?? {});
  const names = new Map<string, string>();
  const rename = (harness: unknown, value: unknown, key: string): unknown => {
    if (typeof value === "string") {
      if (key === "layout") return value.replace(/^([^/]+)\/(.+)$/, (all, h, id) => (names.has(all) ? `${h}/${names.get(all)}` : `${h}/${id}`));
      return ["id", "ids", "at", "a", "b", "mate", "cable", "twist"].includes(key) ? names.get(`${harness}/${value}`) ?? value : value;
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
