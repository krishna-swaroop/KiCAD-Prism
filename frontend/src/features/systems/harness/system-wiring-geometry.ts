/** Where the wiring of all harnesses draws each connector, patch connector and link. Pixels at zoom 1. */
import type { DocumentConnection, Op, Stretch, SystemDocument } from "../api";
import type { Point } from "./geometry";
import { legsOf, strandsOf, type LinkPins, type Strand } from "./route";
import { stretchKey } from "./stretches";

const WIDTH = { connector: 172, patch: 88, harness: 200 };
export const HEADER = 30;
export const PITCH = 6;
const GAP = 9;
const APART = 34;
const COLUMN = 430;

/** `c:occ/conn`, `p:pc1`, or `h:h1` for a harness with no links yet. */
export type CardKey = string;
export interface Run { key: string; link: string; index: number; stretch: Stretch; harness: string | null; a: CardKey; b: CardKey; strands: Strand[]; done: number; testOnly: boolean; /** Its boards are still being read. */ unread: boolean }
export interface WiringModel { runs: Run[]; cards: CardKey[] }
export interface SystemCard { key: CardKey; x: number; y: number; w: number; h: number; /** Link → the top of its place on the card. */ ports: Map<string, number> }
/** A run as drawn: `d` is 1 when it goes right from `a`. Its wires lie side by side around `y1` and `y2`. */
export interface RunLine { x1: number; y1: number; x2: number; y2: number; d: 1 | -1 }
export interface SystemWiringGeometry { cards: Map<CardKey, SystemCard>; lines: Map<string, RunLine>; bounds: { x: number; y: number; w: number; h: number } }

const connectorCard = (occ: string, conn: string): CardKey => `c:${occ}/${conn}`;
export const sizeOf = (count: number) => Math.max(16, count * PITCH);

/** Every link of the Sheet as the stretches it goes in, whoever carries them. */
export function wiringModel(document: SystemDocument, pins: LinkPins, unread?: ReadonlySet<string>): WiringModel {
  const links = (document.connections ?? []).filter((c): c is DocumentConnection => c.kind === "link");
  const runs = links.flatMap((link) => {
    const legs = legsOf(document, link);
    return legs.map((leg, index): Run => {
      const { stretch: s } = leg;
      const strands = strandsOf(document, leg, pins.get(link.id) ?? []);
      return {
        key: stretchKey(s), link: link.id, index, stretch: s, harness: leg.harness, strands, done: strands.filter((x) => x.done).length, testOnly: !!link.testOnly, unread: unread?.has(link.id) ?? false,
        a: s.from ? `p:${s.from}` : connectorCard(link.a.occ, link.a.conn), b: s.to ? `p:${s.to}` : connectorCard(link.b.occ, link.b.conn),
      };
    });
  });
  const carrying = new Set(runs.map((r) => r.harness));
  return {
    runs, cards: [...new Set([
      ...runs.flatMap((r) => [r.a, r.b]), ...(document.patches ?? []).map((p) => `p:${p.id}`),
      ...(document.harnesses ?? []).filter((h) => !carrying.has(h.id)).map((h) => `h:${h.id}`),
    ])],
  };
}

const byLinkCache = new WeakMap<WiringModel, Map<string, Run[]>>();
/** Runs grouped by link id, cached per model. */
export function runsByLink(model: WiringModel): Map<string, Run[]> {
  let map = byLinkCache.get(model);
  if (!map) {
    map = new Map();
    for (const r of model.runs) {
      let list = map.get(r.link);
      if (!list) map.set(r.link, (list = []));
      list.push(r);
    }
    byLinkCache.set(model, map);
  }
  return map;
}

const byHarnessCache = new WeakMap<WiringModel, Map<string, Run[]>>();
/** Runs grouped by carrying harness id, cached per model. */
export function runsByHarness(model: WiringModel): Map<string, Run[]> {
  let map = byHarnessCache.get(model);
  if (!map) {
    map = new Map();
    for (const r of model.runs) {
      if (!r.harness) continue;
      let list = map.get(r.harness);
      if (!list) map.set(r.harness, (list = []));
      list.push(r);
    }
    byHarnessCache.set(model, map);
  }
  return map;
}

const widthOf = (key: CardKey) => (key.startsWith("c:") ? WIDTH.connector : key.startsWith("p:") ? WIDTH.patch : WIDTH.harness);

/** The links on each card, with how many wires each has. */
function loads(model: WiringModel) {
  const out = new Map<CardKey, Map<string, number>>(model.cards.map((key) => [key, new Map()]));
  for (const r of model.runs) for (const key of [r.a, r.b]) out.get(key)!.set(r.link, r.strands.length);
  return out;
}
const heightOf = (links: Map<string, number>) => (links.size ? HEADER + [...links.values()].reduce((sum, n) => sum + sizeOf(n) + GAP, 0) : 56);

/** Where someone put a card. */
function storedPlace(document: SystemDocument, key: CardKey): Point | null {
  const id = key.slice(2);
  const slash = id.indexOf("/");
  const at = key.startsWith("c:") ? document.layout?.[id.slice(0, slash)]?.wiring?.[id.slice(slash + 1)] : document.layout?.[id];
  return at?.x === undefined || at.y === undefined ? null : { x: at.x, y: at.y };
}

/** The op that puts cards there. */
export function placeCards(document: SystemDocument, places: Iterable<[CardKey, Point]>): Op[] {
  const layout: Record<string, NonNullable<SystemDocument["layout"]>[string]> = {};
  for (const [key, { x, y }] of places) {
    const id = key.slice(2);
    if (!key.startsWith("c:")) { layout[id] = { ...document.layout?.[id], x, y }; continue; }
    const [occ, conn] = [id.slice(0, id.indexOf("/")), id.slice(id.indexOf("/") + 1)];
    const own = layout[occ] ?? document.layout?.[occ];
    layout[occ] = { ...own, wiring: { ...own?.wiring, [conn]: { x, y } } };
  }
  return Object.keys(layout).length ? [{ op: "set-layout", items: layout }] : [];
}

/** Tidy places for everything: each group of links that touch in columns, `a` ends left. The groups fill a shape like the screen's, downwards and then across. */
export function arranged(model: WiringModel, document?: SystemDocument): Map<CardKey, Point> {
  // Those of one section stay together.
  const order = new Map(document?.sections?.map((s, i) => [s.id, i]));
  const section = (key: CardKey) => { const id = key.slice(2); return order.get(document?.inSection?.[key.startsWith("c:") ? id.slice(0, id.indexOf("/")) : id] ?? "") ?? order.size; };
  const load = loads(model);
  const up = new Map<string, string>();
  const root = (x: string): string => {
    let at = x;
    for (let p = up.get(at); p !== undefined; p = up.get(at)) at = p;
    for (let cur = x, p = up.get(cur); p !== undefined && p !== at; cur = p, p = up.get(cur)) up.set(cur, at);
    return at;
  };
  const join = (a: string, b: string) => { const [p, q] = [root(a), root(b)]; if (p !== q) up.set(p, q); };
  for (const r of model.runs) { join(r.a, r.b); if (r.harness) join(r.a, `of ${r.harness}`); }
  const groups = new Map<string, CardKey[]>();
  for (const key of model.cards) {
    const r = root(key);
    let list = groups.get(r);
    if (!list) groups.set(r, (list = []));
    list.push(key);
  }
  const groupRuns = new Map<string, Run[]>();
  for (const r of model.runs) {
    const g = root(r.a);
    let list = groupRuns.get(g);
    if (!list) groupRuns.set(g, (list = []));
    list.push(r);
  }
  const blocks: { places: [CardKey, Point][]; w: number; h: number }[] = [];
  for (const [g, keys] of groups) {
    const runs = groupRuns.get(g) ?? [];
    let last = 1;
    const column = new Map<CardKey, number>();
    for (const r of runs) if (r.index + 1 > last) last = r.index + 1;
    const adj = new Map<CardKey, CardKey[]>();
    for (const r of runs) {
      if (!column.has(r.a)) column.set(r.a, r.a.startsWith("p:") ? r.index : 0);
      if (!column.has(r.b)) column.set(r.b, r.b.startsWith("p:") ? r.index + 1 : last);
      let la = adj.get(r.a);
      if (!la) adj.set(r.a, (la = []));
      la.push(r.b);
      if (r.b !== r.a) {
        let lb = adj.get(r.b);
        if (!lb) adj.set(r.b, (lb = []));
        lb.push(r.a);
      }
    }
    const columns: CardKey[][] = Array.from({ length: last + 1 }, () => []);
    for (const key of keys) columns[column.get(key) ?? 0].push(key);
    // Next to what they join, so links cross as little as they can.
    const rank = new Map<string, number>();
    for (const c of columns) c.forEach((key, i) => rank.set(key, i));
    for (const pass of [columns.slice(1), [...columns].reverse().slice(1)]) {
      for (const c of pass) {
        const mean = new Map<CardKey, number>();
        for (const key of c) {
          const far = adj.get(key);
          if (far && far.length) {
            let sum = 0;
            for (const k of far) sum += rank.get(k)!;
            mean.set(key, sum / far.length);
          } else mean.set(key, rank.get(key)!);
        }
        c.sort((p, q) => section(p) - section(q) || mean.get(p)! - mean.get(q)!);
        c.forEach((key, i) => rank.set(key, i));
      }
    }
    const tall = columns.map((c) => c.reduce((sum, key) => sum + heightOf(load.get(key)!) + APART, -APART));
    const height = Math.max(...tall);
    const places: [CardKey, Point][] = [];
    columns.forEach((c, i) => {
      let y = (height - tall[i]) / 2;
      for (const key of c) {
        places.push([key, { x: i * COLUMN + (WIDTH.connector - widthOf(key)) / 2, y: Math.round(y) }]);
        y += heightOf(load.get(key)!) + APART;
      }
    });
    blocks.push({ places, w: last * COLUMN + WIDTH.connector, h: height });
  }
  const flow = (limit: number) => {
    const out = new Map<CardKey, Point>();
    let [x, y, w, h] = [0, 0, 0, 0];
    for (const b of blocks) {
      if (y && y + b.h > limit) { x += w + 130; y = 0; w = 0; }
      for (const [key, at] of b.places) out.set(key, { x: at.x + x, y: at.y + y });
      w = Math.max(w, b.w);
      h = Math.max(h, y + b.h);
      y += b.h + 100;
    }
    return { out, size: Math.max((x + w) / 1.5, h) };
  };
  const all = blocks.reduce((sum, b) => sum + b.h + 100, 0);
  const maxBlock = Math.max(...blocks.map((b) => b.h));
  return [1, 2, 3, 4, 5, 6, 8].map((n) => flow(Math.max(all / n, maxBlock))).reduce((best, x) => (x.size < best.size ? x : best)).out;
}

/** A place for every card: where it was put, else where `held` has it, else a tidy one clear of the rest. */
export function placesOf(document: SystemDocument, model: WiringModel, held?: ReadonlyMap<CardKey, Point>): Map<CardKey, Point> {
  const out = new Map<CardKey, Point>();
  for (const key of model.cards) { const at = storedPlace(document, key) ?? held?.get(key); if (at) out.set(key, at); }
  if (out.size === model.cards.length) return out;
  if (!out.size) return arranged(model, document);
  const load = loads(model);
  const box = (key: CardKey, at: Point) => ({ x: at.x, y: at.y, w: widthOf(key), h: heightOf(load.get(key)!) });
  const taken = [...out].map(([k, p]) => box(k, p));
  const clear = (key: CardKey, at: Point) => {
    const own = box(key, at);
    for (let i = 0; i <= taken.length; i += 1) {
      let hit: Box | undefined;
      for (const b of taken) {
        if (own.x < b.x + b.w + APART && own.x + own.w + APART > b.x && own.y < b.y + b.h + APART && own.y + own.h + APART > b.y) { hit = b; break; }
      }
      if (!hit) break;
      own.y = hit.y + hit.h + APART;
    }
    out.set(key, { x: own.x, y: own.y });
    taken.push(own);
  };
  const runsByCard = new Map<CardKey, Run[]>();
  for (const r of model.runs) {
    let la = runsByCard.get(r.a);
    if (!la) runsByCard.set(r.a, (la = []));
    la.push(r);
    if (r.b !== r.a) {
      let lb = runsByCard.get(r.b);
      if (!lb) runsByCard.set(r.b, (lb = []));
      lb.push(r);
    }
  }
  for (let before = -1; before !== out.size;) {
    before = out.size;
    for (const key of model.cards) {
      if (out.has(key)) continue;
      const next = runsByCard.get(key)?.find((r) => (r.a === key && out.has(r.b)) || (r.b === key && out.has(r.a)));
      if (!next) continue;
      const near = out.get(next.a === key ? next.b : next.a)!;
      clear(key, { x: near.x + (next.a === key ? -COLUMN : COLUMN), y: near.y });
    }
  }
  const rest = model.cards.filter((key) => !out.has(key));
  if (rest.length) {
    const restSet = new Set(rest);
    let below = -Infinity;
    for (const [key, at] of out) { const end = at.y + heightOf(load.get(key)!); if (end > below) below = end; }
    below += 100;
    const tidy = arranged({ runs: model.runs.filter((r) => restSet.has(r.a)), cards: rest });
    for (const [key, at] of tidy) out.set(key, { x: at.x, y: at.y + below });
  }
  return out;
}

/** Keeps every card where it is now with the edit that is being made, so nothing moves by itself after it. */
export function holdPlaces(document: SystemDocument, model: WiringModel, after: SystemDocument, extra: [CardKey, Point][] = []): Op[] {
  const extraSet = new Set(extra.map(([k]) => k));
  const occIds = new Set(after.occurrences?.map((x) => x.id));
  const patchIds = new Set(after.patches?.map((x) => x.id));
  const harnessIds = new Set(after.harnesses?.map((x) => x.id));
  const loose = [...placesOf(document, model)].filter(([key]) => {
    if (storedPlace(document, key) || extraSet.has(key)) return false;
    const id = key.slice(2).split("/")[0];
    return key.startsWith("c:") ? occIds.has(id) : key.startsWith("p:") ? patchIds.has(id) : harnessIds.has(id);
  });
  return placeCards(after, [...loose, ...extra]);
}

export function systemGeometry(model: WiringModel, places: ReadonlyMap<CardKey, Point>): SystemWiringGeometry {
  const load = loads(model);
  const cards = new Map<CardKey, SystemCard>();
  for (const key of model.cards) {
    const at = places.get(key)!;
    cards.set(key, { key, x: at.x, y: at.y, w: widthOf(key), h: heightOf(load.get(key)!), ports: new Map() });
  }
  const runsByCard = new Map<CardKey, Run[]>();
  for (const r of model.runs) {
    let la = runsByCard.get(r.a);
    if (!la) runsByCard.set(r.a, (la = []));
    la.push(r);
    if (r.b !== r.a) {
      let lb = runsByCard.get(r.b);
      if (!lb) runsByCard.set(r.b, (lb = []));
      lb.push(r);
    }
  }
  const seat = (card: SystemCard, level: (far: SystemCard, link: string) => number) => {
    const links = load.get(card.key)!;
    const sum = new Map<string, number>();
    const count = new Map<string, number>();
    const add = (link: string, v: number) => {
      sum.set(link, (sum.get(link) ?? 0) + v);
      count.set(link, (count.get(link) ?? 0) + 1);
    };
    for (const r of runsByCard.get(card.key) ?? []) {
      if (r.a === card.key) add(r.link, level(cards.get(r.b)!, r.link));
      if (r.b === card.key) add(r.link, level(cards.get(r.a)!, r.link));
    }
    const items = [...links].map(([link, n]) => ({ link, n, at: sum.get(link)! / count.get(link)! }));
    items.sort((p, q) => p.at - q.at);
    const ports = new Map<string, number>();
    let y = card.y + HEADER;
    for (const { link, n } of items) {
      ports.set(link, y);
      y += sizeOf(n) + GAP;
    }
    card.ports = ports;
  };
  for (const card of cards.values()) seat(card, (far) => far.y + far.h / 2);
  // Connectors again, now that the patch connectors have their order.
  for (const card of cards.values()) if (card.key.startsWith("c:")) seat(card, (far, link) => far.ports.get(link)!);
  const lines = new Map<string, RunLine>();
  for (const r of model.runs) {
    const [a, b] = [cards.get(r.a)!, cards.get(r.b)!];
    const d = a.x + a.w / 2 <= b.x + b.w / 2 ? 1 : -1;
    const half = sizeOf(r.strands.length) / 2;
    lines.set(r.key, { d, x1: d > 0 ? a.x + a.w : a.x, x2: d > 0 ? b.x : b.x + b.w, y1: a.ports.get(r.link)! + half, y2: b.ports.get(r.link)! + half });
  }
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const c of cards.values()) {
    if (c.x < minX) minX = c.x;
    if (c.y < minY) minY = c.y;
    if (c.x + c.w > maxX) maxX = c.x + c.w;
    if (c.y + c.h > maxY) maxY = c.y + c.h;
  }
  const bounds = cards.size ? { x: minX - 50, y: minY - 70, w: maxX + 50 - (minX - 50), h: maxY + 60 - (minY - 70) } : { x: 0, y: 0, w: 800, h: 500 };
  return { cards, lines, bounds };
}

/** The path of a run, or of one wire in it, `off` from its middle. */
export interface Box { x: number; y: number; w: number; h: number }

/** Where names go that would cover each other or a card: up, to the first free place. One that would end far from its
 *  own place stays on the cards and only clears the other names. */
export function clearNames(names: readonly Box[], cards: readonly Box[]): number[] {
  const put: Box[] = [];
  const rise = (y0: number, h: number, around: readonly Box[]) => {
    let y = y0;
    for (;;) {
      let hit: Box | undefined;
      for (const b of around) {
        if (y < b.y + b.h && b.y < y + h) { hit = b; break; }
      }
      if (!hit) return y;
      y = hit.y - h - 4;
    }
  };
  return names.map((name) => {
    const xEnd = name.x + name.w;
    const hitCards: Box[] = [];
    for (const b of cards) if (name.x < b.x + b.w && b.x < xEnd) hitCards.push(b);
    const hitPut: Box[] = [];
    for (const b of put) if (name.x < b.x + b.w && b.x < xEnd) hitPut.push(b);
    const freeY = rise(name.y, name.h, hitPut.length ? [...hitCards, ...hitPut] : hitCards);
    const y = name.y - freeY > name.h * 5 ? rise(name.y, name.h, hitPut) : freeY;
    put.push({ x: name.x, y, w: name.w, h: name.h });
    return y;
  });
}

export function runPath({ x1, y1, x2, y2, d }: RunLine, off = 0): string {
  const reach = Math.max(50, Math.abs(x2 - x1) / 2) * d;
  return `M${x1} ${y1 + off}C${x1 + reach} ${y1 + off} ${x2 - reach} ${y2 + off} ${x2} ${y2 + off}`;
}
/** The area a run covers, `grow` past its wires. */
export function runBand({ x1, y1, x2, y2, d }: RunLine, count: number, grow: number): string {
  const reach = Math.max(50, Math.abs(x2 - x1) / 2) * d;
  const half = sizeOf(count) / 2 + grow;
  return `M${x1} ${y1 - half}C${x1 + reach} ${y1 - half} ${x2 - reach} ${y2 - half} ${x2} ${y2 - half}V${y2 + half}C${x2 - reach} ${y2 + half} ${x1 + reach} ${y1 + half} ${x1} ${y1 + half}Z`;
}
/** How far wire `i` of `n` is from the middle of its run. */
export const offsetOf = (i: number, n: number) => (i + 0.5) * PITCH - (n * PITCH) / 2;

interface NetRow { name: string; count: number; /** The nets it stands for. */ nets: string[] }
/** The other net of a pair, `X_P` and `X_N`, whatever follows the letter. */
const partner = (net: string): string | null => {
  const at = [...net.matchAll(/_([PN])(?=$|_)/gi)].at(-1);
  if (!at) return null;
  const other = ({ P: "N", N: "P", p: "n", n: "p" } as Record<string, string>)[at[1]];
  return `${net.slice(0, at.index + 1)}${other}${net.slice(at.index + 2)}`;
};
/** The nets on a connector in pin order, one row each; the two of a pair share one. */
export function netRows(nets: readonly string[]): NetRow[] {
  const counts = new Map<string, number>();
  for (const net of nets) counts.set(net, (counts.get(net) ?? 0) + 1);
  const rows: NetRow[] = [];
  const told = new Set<string>();
  for (const [net, count] of counts) {
    if (told.has(net)) continue;
    const other = partner(net);
    if (other && counts.has(other)) {
      told.add(other);
      const at = [...net.matchAll(/_([PN])(?=$|_)/gi)].at(-1)!.index;
      rows.push({ name: `${net.slice(0, at)}_P/N${net.slice(at + 2)}`, count: count + counts.get(other)!, nets: [net, other] });
    } else rows.push({ name: net || "—", count, nets: [net] });
  }
  return rows;
}
/** The wires these stretches ask for, and how many there are. One wire of a link through a patch connector is two to make. */
export function wiredIn(runs: readonly Run[]): { done: number; of: number } {
  const wanted = runs.filter((r) => !r.testOnly);
  return { done: wanted.reduce((n, r) => n + r.done, 0), of: wanted.reduce((n, r) => n + r.strands.length, 0) };
}

/** Names cut to `room` letters so that no two different ones read the same: what first tells them apart stays. */
export function shortenedApart(names: readonly string[], room: number): Map<string, string> {
  const out = new Map([...new Set(names)].map((name) => [name, shortened(name, room)]));
  const alike = new Map<string, string[]>();
  for (const [name, text] of out) alike.set(text, [...(alike.get(text) ?? []), name]);
  for (const same of alike.values()) {
    if (same.length < 2) continue;
    let at = 0;
    while (same.every((name) => name[at] === same[0][at])) at += 1;
    for (const name of same) {
      const rest = name.slice(at);
      out.set(name, rest.length + 1 < room ? `${name.slice(0, room - 1 - rest.length)}…${rest}` : `…${shortened(rest, room - 1)}`);
    }
  }
  return out;
}
/** A name that fits `room` letters, cut in the middle: its end tells one net from the next. */
export function shortened(name: string, room: number): string {
  if (name.length <= room) return name;
  const tail = Math.max(1, Math.ceil((room - 1) / 2));
  return `${name.slice(0, Math.max(1, room - 1 - tail))}…${name.slice(-tail)}`;
}
