/** A wire list from a spreadsheet: which column is what, what each row would do to the harness, and the ops that do it. */
import type { Op, ViewHarness, ViewWire, Wire, WireEnd } from "../api";
import { MOST_SETS } from "./edits";
import { WIRE_COLOURS, designator, endOf, items, mm, parsePoint, pinOf, pointKey, pointName, readNumber, readSize, samePoint, setItems, sizeText } from "./model";

export const FIELDS = {
  wire: "Wire", from: "From", fromPin: "From pin", to: "To", toPin: "To pin", awg: "Size, AWG", mm2: "Size, mm²", color: "Color", stripe: "Stripe",
  part: "Part", lengthMm: "Cut length, mm", lengthIn: "Cut length, in", label: "Label", markers: "Markers", note: "Note",
} as const;
export type Field = keyof typeof FIELDS;
/** What each column holds; null for one that is not used. */
export type Mapping = (Field | null)[];

const SIDE = { from: "(?:from|source|start|origin|(?:end|side) ?(?:a|1)|a)", to: "(?:to|target|destination|dest|finish|(?:end|side) ?(?:b|2)|b)" };
const PIN = "(?:pin|cavity|cav|position|pos)(?: (?:no|number))?";
const PLACE = "(?:connector|conn|ref|refdes|designator|point|plug|device)";
/** Headings a field goes by, the surest first. */
const HEADINGS: Record<Field, string[]> = {
  wire: ["wire", "(?:wire|conductor) (?:id|no|number|name|ref)", "conductor|id"],
  fromPin: [`${SIDE.from} ${PIN}`, `${PIN} ${SIDE.from}`], toPin: [`${SIDE.to} ${PIN}`, `${PIN} ${SIDE.to}`],
  from: [SIDE.from, `${SIDE.from} ${PLACE}|${PLACE} ${SIDE.from}`], to: [SIDE.to, `${SIDE.to} ${PLACE}|${PLACE} ${SIDE.to}`],
  awg: ["(?:size |wire |gauge )?awg", "(?:wire )?(?:gauge|size|ga)"], mm2: ["(?:wire )?(?:size |area |csa )?mm2", "cross section(?: mm2)?|csa|area"],
  color: ["(?:wire )?colou?r(?: code)?"], stripe: ["stripe(?: colou?r)?|tracer"],
  part: ["(?:wire )?part", "wire (?:part number|pn|p n|mpn|type)", "part number|pn|p n|mpn"],
  lengthIn: ["(?:cut |wire )?(?:length )?(?:in|inch|inches)"], lengthMm: ["cut length(?: mm)?", "(?:cut |wire )?length(?: mm)?|cut(?: mm)?"],
  label: ["label", "name"], markers: ["markers?|marking"], note: ["notes?", "comments?|remarks?"],
};

const plain = (heading: string) => heading.toLowerCase().replace(/²/g, "2").replace(/mm\^2|sq ?mm/g, "mm2").replace(/[^a-z0-9]+/g, " ").trim();

/** What each column most likely holds, by its heading, and for a size without a unit by the `rows` under it. No field is
 * given twice. */
export function guessMapping(headings: readonly string[], rows: readonly string[][] = []): Mapping {
  const names = headings.map(plain);
  const out: Mapping = headings.map(() => null);
  for (const [field, tries] of Object.entries(HEADINGS) as [Field, string[]][]) {
    for (const wanted of tries) {
      const whole = new RegExp(`^(?:${wanted})$`);
      const at = names.findIndex((name, i) => out[i] === null && whole.test(name));
      if (at >= 0) { out[at] = field; break; }
    }
  }
  const size = out.indexOf("awg");
  // `Size` with a 0.5 among the numbers is in mm².
  if (size >= 0 && !out.includes("mm2") && !/awg|ga/.test(names[size]) && rows.some((row) => /^\d*[.,]\d*[1-9]\d*$/.test((row[size] ?? "").trim()))) out[size] = "mm2";
  return out;
}

/** Each row as long as the longest. */
export const squared = (rows: readonly string[][]): string[][] => {
  const width = rows.reduce((most, row) => Math.max(most, row.length), 0);
  return rows.map((row) => Array.from({ length: width }, (_, i) => row[i] ?? ""));
};

/** The row that holds the headings, under whatever title the sheet has; -1 for none. */
export function findHeader(rows: readonly string[][]): number {
  const found = rows.slice(0, 20).map((row) => guessMapping(row));
  const both = found.findIndex((m) => m.includes("from") && m.includes("to"));
  // A list may only name its wires and what changes on them.
  return both >= 0 ? both : found.findIndex((m) => m.includes("wire") && m.filter(Boolean).length > 1);
}

/** Whether both ends of a wire can be read. Without them, only wires it names can change. */
export const usable = (mapping: Mapping) => (mapping.includes("from") && mapping.includes("to")) || mapping.includes("wire");

export type Status = "refused" | "new" | "changed" | "same";
export interface Cell { text: string; /** What is there now, when this is another. */ was?: string; /** Not what the wire has now. */ changed?: boolean }
export type Shown = "from" | "to" | "size" | "color" | "part" | "length" | "label" | "markers" | "note";
export interface Row {
  key: number;
  status: Status;
  /** Why it cannot be used. */
  why?: string;
  wire: ViewWire | null;
  /** What the list calls it. */
  name: string;
  cells: Partial<Record<Shown, Cell>>;
  set: Record<string, unknown>;
}

const CODES: Record<string, string> = {
  bk: "black", blk: "black", bn: "brown", brn: "brown", br: "brown", rd: "red", r: "red", og: "orange", org: "orange", orn: "orange", or: "orange", o: "orange",
  ye: "yellow", yel: "yellow", y: "yellow", gn: "green", grn: "green", g: "green", bu: "blue", blu: "blue", bl: "blue", vt: "violet", vio: "violet", v: "violet", purple: "violet",
  gy: "grey", gry: "grey", gray: "grey", sl: "grey", slate: "grey", wh: "white", wht: "white", w: "white", pk: "pink", pnk: "pink", tn: "tan",
};
const colourOf = (word: string): string | null => (WIRE_COLOURS[word] ? word : CODES[word] ?? null);

/** `red`, `RD`, `WHT/BLK` or `Red w/ white stripe`. */
export function readColour(text: string): { color: string; stripe: string | null } | null {
  const words = text.toLowerCase().replace(/(?<=[a-z]\s+)w\/|\bwith\b|\bstripe\b/g, " ").split(/[^a-z]+/).filter(Boolean);
  const [color, stripe] = words.map(colourOf);
  return words.length > 2 || !color || (words.length === 2 && !stripe) ? null : { color, stripe: stripe ?? null };
}

const UNITS: Record<string, number> = { mm: 1, cm: 10, m: 1000, in: 25.4, inch: 25.4, inches: 25.4, "\"": 25.4, ft: 304.8, "'": 304.8 };

/** Millimetres, from a number in `unit` unless it names its own. */
export function readLength(text: string, unit: "mm" | "in"): number | null {
  const [, number, own] = /^(.*?)\s*(mm|cm|m|in|inch|inches|ft|"|')?$/i.exec(text.trim()) ?? [];
  const value = readNumber(number ?? "");
  return value === null || value < 0 ? null : Math.round(value * UNITS[own?.toLowerCase() ?? unit] * 100) / 100;
}

function readWireSize(text: string, metric: boolean) {
  const aught = /^#?\s*([1-4])\/0(?:\s*awg)?$/i.exec(text);
  return aught ? { awg: 1 - Number(aught[1]), mm2: null } : readSize(text.replace(/^#\s*/, "").replace(/\s*ga(uge)?\.?$/i, " AWG").replace(/sq\.? ?mm$/i, "mm²"), metric);
}

const blank = (text: string) => /^(?:|-+|–|—|n\/?a)$/i.test(text);

function readPoint(h: ViewHarness, at: string, pin: string): WireEnd | { error: string } {
  const land = pin || /\s(backshell|cut back|open)$/i.exec(at)?.[1] || "";
  if (/^cut back$/i.test(land)) return readPoint(h, pin ? at : at.slice(0, -land.length).trim(), "open");
  return parsePoint(h, at, pin);
}

/** What the engine takes at most. */
const MOST = { part: 120, label: 120, markers: 120, note: 2000, length: 1_000_000 };
const unique = (wire: { shared?: boolean }, h: ViewHarness, e: WireEnd) => !wire.shared && !!e.cavity && !!endOf(h, e.at);
const straight = (w: ViewWire, a: WireEnd, b: WireEnd) => samePoint(w.a, a) && samePoint(w.b, b);
const same = (a: number | null, b: number | null) => a === b || (a !== null && b !== null && Math.abs(a - b) <= 1e-5 * Math.abs(b));

/** A row's cells as they read, before it is known which wire it is. */
interface Read {
  name: string;
  /** What was given of each end, and the point it is; null for an end the row says nothing of. */
  ends: [WireEnd | null, WireEnd | null];
  /** A pin given without its connector, which is then the wire's own. */
  pins: [string, string];
  size?: { awg: number | null; mm2: number | null };
  color?: string; stripe?: string; part?: string; length?: number; label?: string; markers?: string[]; note?: string;
}

/** A cell as it reads: a list of ours puts a mark nobody sees before what a spreadsheet would take for a formula. */
const said = (cell: string | undefined) => (cell ?? "").replace(/^\u200b/, "").trim();

function readCells(h: ViewHarness, cells: readonly string[], mapping: Mapping, shown: Row["cells"]): Read | { why: string } {
  const raw = (field: Field) => { const at = mapping.indexOf(field); return at < 0 ? "" : said(cells[at]); };
  const given = (field: Field) => { const text = raw(field); return blank(text) ? "" : text; };
  const out: Read = { name: given("wire"), ends: [null, null], pins: ["", ""] };
  let why: string | undefined;
  for (const [side, field] of (["from", "to"] as const).entries()) {
    const at = given(field);
    // Some connector has a pin called `-`.
    const dash = raw(`${field}Pin`), pin = given(`${field}Pin`) || (dash && at && !("error" in readPoint(h, at, dash)) ? dash : "");
    if (at || pin) shown[field] = { text: [at, pin].filter(Boolean).join("-") };
    if (!at) { out.pins[side] = pin; continue; }
    const point = readPoint(h, at, pin);
    if ("error" in point) why ??= point.error;
    else out.ends[side] = point;
  }
  if (why) return { why };
  const [awg, mm2] = [given("awg"), given("mm2")];
  if (awg || mm2) {
    const size = readWireSize(awg || mm2, !awg);
    if (!size) return { why: `${awg || mm2} is not a wire size` };
    out.size = size;
  }
  [out.color, out.stripe] = [given("color").toLowerCase() || undefined, given("stripe").toLowerCase() || undefined];
  const [metric, inches] = [given("lengthMm"), given("lengthIn")];
  if (metric || inches) {
    const length = readLength(metric || inches, metric ? "mm" : "in");
    if (length === null || length > MOST.length) return { why: `${metric || inches} is ${length === null ? "not a length" : "too long"}` };
    out.length = length;
  }
  const markers = given("markers").split(" / ").map((m) => m.trim()).filter(Boolean);
  if (markers.length) out.markers = markers;
  for (const field of ["part", "label", "note"] as const) out[field] = given(field) || undefined;
  const long = (["part", "label", "note"] as const).find((field) => (out[field]?.length ?? 0) > MOST[field]) ?? (markers.some((m) => m.length > MOST.markers) ? "markers" : undefined);
  return long ? { why: `${FIELDS[long]} is over ${MOST[long].toLocaleString()} characters` } : out;
}

/** Which wire each row is of. One it names by its number is that one; then come wires between the same two points, those most
 * like the row first; then one that alone has the name the row gives, if it is at either of the row's ends. */
function match(h: ViewHarness, reads: readonly (Read | null)[]): (ViewWire | null)[] {
  const out: (ViewWire | null)[] = reads.map((r) => (r?.name && h.wires.find((w) => w.id === r.name.toLowerCase())) || null);
  const taken = new Set(out.map((w) => w?.id));
  const joined = new Map<string, ViewWire[]>();
  const between = (a: WireEnd, b: WireEnd) => [pointKey(a), pointKey(b)].sort().join(" ");
  for (const w of h.wires) if (!taken.has(w.id)) { const key = between(w.a, w.b); joined.set(key, [...(joined.get(key) ?? []), w]); }
  const pairs = reads.flatMap((r, row) => {
    if (!r || out[row] || !r.ends[0] || !r.ends[1]) return [];
    return (joined.get(between(r.ends[0], r.ends[1])) ?? []).map((w) => ({ row, w, like: [
      !!r.name && w.label?.toLowerCase() === r.name.toLowerCase() ? 9 : 0, !!r.label && w.label === r.label ? 4 : 0, !!r.size && same(w.gauge, r.size.awg) && same(w.sizeMm2, r.size.mm2),
      !!r.color && w.color === readColour(r.color)?.color, r.length !== undefined && w.cutMm !== null && Math.abs(w.cutMm - r.length) < 0.0501, !!r.part && w.cutFrom?.toLowerCase() === r.part.toLowerCase(), !!r.note && w.note === r.note,
    ].reduce<number>((n, x) => n + Number(x), 0) }));
  }).sort((p, q) => q.like - p.like || p.row - q.row);
  for (const { row, w } of pairs) if (!out[row] && !taken.has(w.id)) { out[row] = w; taken.add(w.id); }
  const count = <T,>(list: readonly T[], of: (x: T) => string | undefined) => { const n = new Map<string, number>(); for (const x of list) { const key = of(x)?.toLowerCase(); if (key) n.set(key, (n.get(key) ?? 0) + 1); } return n; };
  const [inList, inHarness] = [count(reads, (r) => r?.name), count(h.wires, (w) => w.label)];
  for (const [row, r] of reads.entries()) {
    const name = r?.name.toLowerCase();
    if (!r || !name || out[row] || inList.get(name) !== 1 || inHarness.get(name) !== 1) continue;
    const w = h.wires.find((x) => x.label?.toLowerCase() === name)!;
    const ends = r.ends.filter((e) => e !== null);
    if (!taken.has(w.id) && (!ends.length || ends.some((e) => samePoint(w.a, e) || samePoint(w.b, e)))) { out[row] = w; taken.add(w.id); }
  }
  return out;
}

/** What each row would do. Nothing is ever taken away: an empty cell leaves what is there. */
export function readRows(h: ViewHarness, rows: readonly string[][], mapping: Mapping): Row[] {
  const shown: Row["cells"][] = rows.map(() => ({}));
  const reads = rows.map((cells, key) => readCells(h, cells, mapping, shown[key]));
  const wires = match(h, reads.map((r) => ("why" in r ? null : r)));
  const seen = new Set<string>();
  const column = mapping.indexOf("wire");
  return settle(h, reads.map((r, key): Row => {
    const name = column < 0 ? "" : said(rows[key][column]);
    const named = name.toLowerCase();
    const row: Row = { key, status: "same", wire: wires[key] ?? h.wires.find((w) => w.id === named) ?? null, name, cells: shown[key], set: {} };
    const refuse = (why: string): Row => ({ ...row, status: "refused", why });
    if ("why" in r) return refuse(r.why);
    const { wire } = row;
    if (wire) {
      if (seen.has(wire.id)) return refuse(`${wire.designator} is in the list twice`);
      seen.add(wire.id);
    }
    for (const side of [0, 1] as const) {
      const pin = r.pins[side];
      if (!pin) continue;
      if (!wire) return refuse(`Which connector has pin ${pin}`);
      const point = readPoint(h, designator(wire[side ? "b" : "a"].at), pin);
      if ("error" in point) return refuse(point.error);
      r.ends[side] = point;
    }
    let [a, b] = r.ends;
    if (!wire && (!a || !b)) return refuse(r.name && !a && !b ? `No ${r.name} here` : "From and To are needed");
    // Written the other way round, it is turned to run as the wire does.
    // The same pin says more than the same connector.
    const near = (p: WireEnd, q: WireEnd | null) => (!q ? 0 : samePoint(p, q) ? 3 : Number(p.at === q.at));
    const meets = (x: WireEnd | null, y: WireEnd | null) => near(wire!.a, x) + near(wire!.b, y);
    const turned = !!wire && !!a && !!b && !straight(wire, a, b) && meets(b, a) > meets(a, b);
    if (turned) { [a, b] = [b, a]; [row.cells.from, row.cells.to] = [row.cells.to, row.cells.from]; r.markers?.reverse(); }
    const say = (cell: Shown, text: string, was: string | null, set: Record<string, unknown>, unchanged: boolean) => {
      row.cells[cell] = unchanged ? { text: was ?? text } : { text, ...(wire && was ? { was } : {}), ...(wire ? { changed: true } : {}) };
      if (!unchanged) Object.assign(row.set, set);
    };
    for (const [side, point, cell] of [["a", a, "from"], ["b", b, "to"]] as const) {
      if (point) say(cell, pointName(point), wire && pointName(wire[side]), { [side]: point }, !!wire && samePoint(wire[side], point));
    }
    if (r.size) say("size", sizeText(r.size.awg, r.size.mm2)!, wire && (sizeText(wire.gauge, wire.sizeMm2) ?? null), r.size, !!wire && same(wire.gauge, r.size.awg) && same(wire.sizeMm2, r.size.mm2));
    if (r.color || r.stripe) {
      const now = { color: wire?.color ?? null, stripe: wire?.stripe ?? null };
      // A colour Prism has no name for is fine where it is there already.
      const base = !r.color || r.color === now.color?.toLowerCase() ? { color: now.color, stripe: null } : readColour(r.color);
      const line = !r.stripe || r.stripe === now.stripe?.toLowerCase() ? { color: r.stripe ? now.stripe : null } : readColour(r.stripe);
      if (!base || !line) return refuse(`${base ? r.stripe : r.color} is not a color`);
      const to = { color: base.color, stripe: line.color ?? base.stripe ?? now.stripe };
      if (!to.color && !wire) return refuse("A stripe needs a color");
      const text = (c: { color: string | null; stripe: string | null }) => [c.color ?? "", c.stripe].filter((x) => x !== null).join("/");
      const set = { ...(to.color !== now.color ? { color: to.color } : {}), ...(to.stripe !== now.stripe ? { stripe: to.stripe } : {}) };
      say("color", text(to), wire && (now.color || now.stripe) ? text(now) : null, set, !!wire && !Object.keys(set).length);
    }
    const plainly = (cell: "part" | "label" | "note", text: string, now: string | null, unchanged = now === text) => say(cell, text, now, { [cell]: text }, unchanged);
    if (r.part) { const now = wire && (wire.cutFrom ?? wire.part ?? null); plainly("part", r.part, now, now?.toLowerCase() === r.part.toLowerCase()); }
    if (r.length !== undefined) {
      const now = wire?.cutMm ?? null;
      // Lists are printed to a tenth.
      say("length", `${mm(r.length)} mm`, now === null ? null : `${mm(now)} mm`, { lengthMm: r.length }, now !== null && Math.abs(now - r.length) < 0.0501);
    }
    if (r.markers) { const now = wire?.markers?.length ? wire.markers.join(" / ") : null; say("markers", r.markers.join(" / "), now, { markers: r.markers }, now === r.markers.join(" / ")); }
    // A name of the supplier's own is kept; one like Prism's would be taken for another wire.
    const label = r.label || (r.name && wire?.label?.toLowerCase() !== r.name.toLowerCase() && !/^w\d+$/i.test(r.name) ? r.name : "");
    if (label) plainly("label", label, wire?.label ?? null);
    if (r.note) plainly("note", r.note, wire?.note ?? null);
    row.status = !wire ? "new" : Object.keys(row.set).length ? "changed" : "same";
    return row;
  }));
}

/** Refuses rows that cannot be as they say once the others are. A refused wire stays where it is, which may refuse another. */
function settle(h: ViewHarness, rows: Row[]): Row[] {
  const moving = rows.filter((r) => r.status === "new" || (r.status === "changed" && !!(r.set.a || r.set.b)));
  const lifted = new Set(moving.map((r) => r.wire?.id));
  const why = new Map<Row, string>();
  /** Connector pin → what is on it: a wire that stays, by its number, or a row. */
  const held = new Map<string, string | Row>();
  for (const w of h.wires) if (!lifted.has(w.id)) for (const e of [w.a, w.b]) if (unique(w, h, e)) held.set(pointKey(e), w.designator);
  const after = (r: Row) => ({ a: (r.set.a ?? r.wire?.a) as WireEnd, b: (r.set.b ?? r.wire?.b) as WireEnd, shared: r.wire?.shared, note: (r.set.note ?? r.wire?.note) as string | undefined });
  const mine = (r: Row) => { const to = after(r); return [to.a, to.b].filter((e) => unique(to, h, e)); };
  const calledBy = (x: string | Row) => (typeof x === "string" ? x : x.wire?.designator ?? "another row's wire");
  const refuse = (first: Row, because: string) => {
    const waiting: [Row, string][] = [[first, because]];
    for (let next = waiting.pop(); next; next = waiting.pop()) {
      const [row, reason] = next;
      if (why.has(row)) continue;
      why.set(row, reason);
      for (const e of mine(row)) if (held.get(pointKey(e)) === row) held.delete(pointKey(e));
      if (!row.wire) continue;
      for (const e of [row.wire.a, row.wire.b]) {
        if (!unique(row.wire, h, e)) continue;
        const there = held.get(pointKey(e));
        held.set(pointKey(e), row.wire.designator);
        if (there && typeof there !== "string") waiting.push([there, `${pointName(e)} has ${row.wire.designator}`]);
      }
    }
  };
  /** Rows that want a pin another row had. */
  let waiting: Row[] = [];
  for (const row of moving) {
    if (why.has(row)) continue;
    const to = after(row);
    const taken = mine(row).find((e) => held.has(pointKey(e)));
    if (taken && typeof held.get(pointKey(taken)) !== "string") waiting.push(row);
    const reserved = to.note ? undefined : [to.a, to.b].find((e) => pinOf(h, e)?.reserved);
    if (samePoint(to.a, to.b)) refuse(row, "From and To are the same");
    else if (reserved) refuse(row, `${pointName(reserved)} is reserved`);
    else if (taken) refuse(row, `${pointName(taken)} has ${calledBy(held.get(pointKey(taken))!)}`);
    else for (const e of mine(row)) held.set(pointKey(e), row);
  }
  // That row may have been refused since.
  for (let more = true; more;) {
    more = false;
    waiting = waiting.filter((row) => {
      const to = after(row);
      const own = (x: string | Row | undefined) => x === undefined || (!!row.wire && x === row.wire.designator);
      if (samePoint(to.a, to.b) || (!to.note && [to.a, to.b].some((e) => pinOf(h, e)?.reserved)) || !mine(row).every((e) => own(held.get(pointKey(e))))) return true;
      if (row.wire) for (const e of [row.wire.a, row.wire.b]) if (held.get(pointKey(e)) === row.wire.designator) held.delete(pointKey(e));
      for (const e of mine(row)) held.set(pointKey(e), row);
      why.delete(row);
      more = true;
      return false;
    });
  }
  return rows.map((r) => (why.has(r) ? { ...r, status: "refused", why: why.get(r) } : r));
}

/** The ops of all rows that can be used. `stored` are the harness's wires as the document has them. */
export function importOps(h: ViewHarness, rows: readonly Row[], stored: readonly Wire[]): Op[] {
  const changed = rows.filter((r) => r.status === "changed");
  const moved = changed.filter((r) => r.set.a || r.set.b);
  const now = new Set(moved.flatMap((r) => [pointKey(r.wire!.a), pointKey(r.wire!.b)]));
  const sets = new Set(changed.map((r) => JSON.stringify(r.set)));
  // Wires that take each other's pins are lifted together and put back: one after the other would find the pin in use. So are
  // too many different changes, as one batch takes only so many ops.
  const many = sets.size > MOST_SETS;
  const lift = many || moved.some((r) => [r.set.a, r.set.b].some((e) => e && now.has(pointKey(e as WireEnd))));
  // The engine puts no wire without a note on a reserved pin, not even back.
  const goes = new Set(moved);
  const stays = (r: Row) => !goes.has(r) && !r.wire!.note && [r.wire!.a, r.wire!.b].some((e) => pinOf(h, e)?.reserved);
  const lifted = many ? changed.filter((r) => !stays(r)) : moved;
  const up = new Set(lifted);
  const ops: Op[] = [];
  const full = (r: Row) => Object.fromEntries(Object.entries({ ...stored.find((w) => w.id === r.wire!.id), ...r.set }).filter(([, v]) => v !== null && v !== undefined));
  if (lift) {
    ops.push({ op: "remove-harness-items", harness: h.id, list: "wires", ids: lifted.map((r) => r.wire!.id) });
    ops.push({ op: "add-harness-items", harness: h.id, list: "wires", items: lifted.map(full), restore: true });
  }
  const alike = new Map<string, { set: Record<string, unknown>; ids: string[] }>();
  for (const r of lift ? changed.filter((x) => !up.has(x)) : changed) {
    const key = JSON.stringify(r.set);
    alike.set(key, { set: r.set, ids: [...(alike.get(key)?.ids ?? []), r.wire!.id] });
  }
  for (const { set, ids } of alike.values()) ops.push(setItems(h, "wires", ids, set));
  const fresh = rows.flatMap((r) => (r.status !== "new" ? [] : [Object.fromEntries(Object.entries(r.set).filter(([, v]) => v !== null))]));
  if (fresh.length) ops.push(items(h, "wires", fresh));
  return ops;
}
