/** A wire list from a spreadsheet: which column is what, what each row would do to the harness, and the ops that do it. */
import type { Op, ViewHarness, ViewWire, Wire, WireEnd } from "../api";
import { WIRE_COLOURS, endOf, items, mm, parsePoint, pinOf, pointKey, pointName, readNumber, readSize, samePoint, setItems, sizeText } from "./model";

export const FIELDS = {
  wire: "Wire", from: "From", fromPin: "From pin", to: "To", toPin: "To pin", awg: "Size, AWG", mm2: "Size, mm²", color: "Colour", stripe: "Stripe",
  part: "Part", lengthMm: "Cut length, mm", lengthIn: "Cut length, in", label: "Label", markers: "Markers", note: "Note",
} as const;
export type Field = keyof typeof FIELDS;
/** What each column holds; null for one that is not used. */
export type Mapping = (Field | null)[];

const SIDE = { from: "(?:from|source|start|origin|(?:end|side) ?(?:a|1)|a)", to: "(?:to|target|destination|dest|finish|(?:end|side) ?(?:b|2)|b)" };
const PIN = "(?:pin|cavity|cav|contact|terminal|position|pos)(?: (?:no|number))?";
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

/** What each column most likely holds, by its heading. No field is given twice. */
export function guessMapping(headings: readonly string[]): Mapping {
  const names = headings.map(plain);
  const out: Mapping = headings.map(() => null);
  for (const [field, tries] of Object.entries(HEADINGS) as [Field, string[]][]) {
    for (const wanted of tries) {
      const whole = new RegExp(`^(?:${wanted})$`);
      const at = names.findIndex((name, i) => out[i] === null && whole.test(name));
      if (at >= 0) { out[at] = field; break; }
    }
  }
  return out;
}

/** Each row as long as the longest. */
export const squared = (rows: readonly string[][]): string[][] => {
  const width = rows.reduce((most, row) => Math.max(most, row.length), 0);
  return rows.map((row) => Array.from({ length: width }, (_, i) => row[i] ?? ""));
};

/** The row that holds the headings, under whatever title the sheet has; -1 for none. */
export function findHeader(rows: readonly string[][]): number {
  return rows.slice(0, 20).findIndex((row) => { const found = guessMapping(row); return found.includes("from") && found.includes("to"); });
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
  const words = text.toLowerCase().replace(/\bw\/|\bwith\b|\bstripe\b/g, " ").split(/[^a-z]+/).filter(Boolean);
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
  return parsePoint(h, pin ? `${at}-${pin}` : at);
}

const unique = (wire: { shared?: boolean }, h: ViewHarness, e: WireEnd) => !wire.shared && !!e.cavity && !!endOf(h, e.at);

/** What each row would do. Nothing is ever taken away: an empty cell leaves what is there. */
export function readRows(h: ViewHarness, rows: readonly string[][], mapping: Mapping): Row[] {
  const claimed = new Map<string, number>();
  const out = rows.map((cells, key): Row => {
    const given = (field: Field) => { const at = mapping.indexOf(field); const text = at < 0 ? "" : (cells[at] ?? "").trim(); return blank(text) ? "" : text; };
    const row: Row = { key, status: "same", wire: null, cells: {}, set: {} };
    const refuse = (why: string): Row => ({ ...row, status: "refused", why });
    const name = given("wire");
    const needle = name.toLowerCase();
    const known = name ? h.wires.find((w) => w.id === needle) ?? h.wires.find((w) => w.label?.toLowerCase() === needle) : undefined;
    row.wire = known ?? null;
    const ends = (["from", "to"] as const).map((side) => {
      const [at, pin] = [given(side), given(`${side}Pin`)];
      if (at || pin) row.cells[side] = { text: [at, pin].filter(Boolean).join("-") };
      return at ? readPoint(h, at, pin) : null;
    });
    const wrong = ends.find((e) => e && "error" in e);
    if (wrong && "error" in wrong) return refuse(wrong.error);
    const [a, b] = ends as (WireEnd | null)[];
    const joins = (w: ViewWire) => !!a && !!b && ((samePoint(w.a, a) && samePoint(w.b, b)) || (samePoint(w.a, b) && samePoint(w.b, a)));
    const wire = known ?? h.wires.find((w) => joins(w) && !claimed.has(w.id)) ?? null;
    if (!wire && (!a || !b)) return refuse(name && !a && !b ? `No ${name} here` : "From and To are needed");
    row.wire = wire;
    if (wire) {
      if (claimed.has(wire.id)) return refuse(`${wire.designator} is in the list twice`);
      claimed.set(wire.id, key);
    }
    const say = (cell: Shown, text: string, was: string | null, set: Record<string, unknown>, same: boolean) => {
      row.cells[cell] = same ? { text: was ?? text } : { text, ...(wire && was ? { was } : {}), ...(wire ? { changed: true } : {}) };
      if (!same) Object.assign(row.set, set);
    };
    const turned = !!wire && joins(wire);
    for (const [side, point, cell] of [["a", a, "from"], ["b", b, "to"]] as const) {
      if (point) say(cell, pointName(point), wire && pointName(wire[side]), { [side]: point }, !!wire && (turned || samePoint(wire[side], point)));
    }
    const [awg, mm2] = [given("awg"), given("mm2")];
    if (awg || mm2) {
      const size = readWireSize(awg || mm2, !awg);
      if (!size) return refuse(`${awg || mm2} is not a wire size`);
      say("size", sizeText(size.awg, size.mm2)!, wire && (sizeText(wire.gauge, wire.sizeMm2) ?? null), size, !!wire && wire.gauge === size.awg && wire.sizeMm2 === size.mm2);
    }
    const [color, stripe] = [given("color"), given("stripe")];
    if (color || stripe) {
      const base = color ? readColour(color) : { color: wire?.color ?? "", stripe: null };
      const line = stripe ? readColour(stripe) : null;
      if (!base || !base.color || (stripe && !line)) return refuse(`${!base ? color : stripe} is not a colour`);
      const to = { color: base.color, stripe: line?.color ?? base.stripe };
      const text = (c: { color?: string; stripe?: string | null }) => [c.color, c.stripe].filter(Boolean).join("/");
      // A list without stripes says nothing about them.
      const same = !!wire && wire.color === to.color && (to.stripe === null || wire.stripe === to.stripe);
      say("color", text(to), wire && text(wire), { color: to.color, ...(to.stripe ? { stripe: to.stripe } : {}) }, same);
    }
    const part = given("part");
    if (part) { const now = wire && (wire.cutFrom ?? wire.part ?? null); say("part", part, now, { part }, now?.toLowerCase() === part.toLowerCase()); }
    const [metric, inches] = [given("lengthMm"), given("lengthIn")];
    if (metric || inches) {
      const length = readLength(metric || inches, metric ? "mm" : "in");
      if (length === null) return refuse(`${metric || inches} is not a length`);
      const now = wire?.cutMm ?? null;
      // Lists are printed to a tenth.
      say("length", `${mm(length)} mm`, now === null ? null : `${mm(now)} mm`, { lengthMm: length }, now !== null && Math.abs(now - length) < 0.0501);
    }
    const markers = given("markers").split(" / ").map((m) => m.trim()).filter(Boolean);
    if (markers.length) { const now = wire?.markers?.join(" / ") ?? null; say("markers", markers.join(" / "), now, { markers }, now === markers.join(" / ")); }
    // A name of the supplier's own is kept; one like Prism's would be taken for another wire.
    const label = given("label") || (name && !known && !/^w\d+$/i.test(name) ? name : "");
    if (label) say("label", label, wire?.label ?? null, { label }, wire?.label === label);
    const note = given("note");
    if (note) say("note", note, wire?.note ?? null, { note }, wire?.note === note);
    row.status = !wire ? "new" : Object.keys(row.set).length ? "changed" : "same";
    return row;
  });
  return settle(h, out);
}

/** Refuses rows that cannot be as they say once the others are. A refused wire stays where it is, which may refuse another. */
function settle(h: ViewHarness, rows: Row[]): Row[] {
  const moves = (r: Row) => r.status === "new" || (r.status === "changed" && !!(r.set.a || r.set.b));
  const after = (r: Row) => ({ a: (r.set.a ?? r.wire?.a) as WireEnd, b: (r.set.b ?? r.wire?.b) as WireEnd, shared: r.wire?.shared, note: (r.set.note ?? r.wire?.note) as string | undefined });
  for (;;) {
    const moving = rows.filter(moves);
    const lifted = new Set(moving.map((r) => r.wire?.id));
    const held = new Map<string, string>();
    for (const w of h.wires) if (!lifted.has(w.id)) for (const e of [w.a, w.b]) if (unique(w, h, e)) held.set(pointKey(e), w.designator);
    let again = false;
    for (const row of moving) {
      const to = after(row);
      const mine = [to.a, to.b].filter((e) => unique(to, h, e));
      const taken = mine.find((e) => held.has(pointKey(e)));
      const reserved = to.note ? undefined : ([[row.set.a, to.a], [row.set.b, to.b]] as const).find(([set, e]) => set && pinOf(h, e)?.reserved)?.[1];
      const why = samePoint(to.a, to.b) ? "From and To are the same" : reserved ? `${pointName(reserved)} is reserved`
        : taken ? `${pointName(taken)} has ${held.get(pointKey(taken))}` : null;
      if (why) { rows = rows.map((r) => (r === row ? { ...r, status: "refused", why } : r)); again = true; break; }
      for (const e of mine) held.set(pointKey(e), row.wire?.designator ?? "another row's wire");
    }
    if (!again) return rows;
  }
}

const MOST_SETS = 100;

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
  const lifted = many ? changed : moved;
  const ops: Op[] = [];
  const full = (r: Row) => Object.fromEntries(Object.entries({ ...stored.find((w) => w.id === r.wire!.id), ...r.set }).filter(([, v]) => v !== null && v !== undefined));
  if (lift) {
    ops.push({ op: "remove-harness-items", harness: h.id, list: "wires", ids: lifted.map((r) => r.wire!.id) });
    ops.push({ op: "add-harness-items", harness: h.id, list: "wires", items: lifted.map(full), restore: true });
  }
  const alike = new Map<string, { set: Record<string, unknown>; ids: string[] }>();
  for (const r of lift ? changed.filter((x) => !lifted.includes(x)) : changed) {
    const key = JSON.stringify(r.set);
    alike.set(key, { set: r.set, ids: [...(alike.get(key)?.ids ?? []), r.wire!.id] });
  }
  for (const { set, ids } of alike.values()) ops.push(setItems(h, "wires", ids, set));
  const fresh = rows.filter((r) => r.status === "new").map((r) => Object.fromEntries(Object.entries(r.set).filter(([, v]) => v !== null)));
  if (fresh.length) ops.push(items(h, "wires", fresh));
  return ops;
}
