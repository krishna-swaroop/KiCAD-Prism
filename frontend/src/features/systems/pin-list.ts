/** A unit's pin list: what a table pasted from a spreadsheet or a CSV file says, and what it does to the unit's connectors. */
import type { SystemDocument, TypedConnector, TypedPin } from "./api";
import { same } from "./working-copy";

/** A pin of the list. No connector where the list names none, no number where it only gives names in order. */
interface ListedPin { conn: string | null; number: string | null; name: string; noConnect?: boolean }

const PIN_WORDS = /^(pins?|contacts?|cavity|cav|position|pos|no|#)( ?(no|number|#|id))?$/;
const CONN_WORDS = /^(conn|connectors?|plug|receptacle|jack|header|ref|reference|refdes)( ?(name|ref|id|no|number))?$/;
/** The most telling column first. */
const NAME_WORDS = [/^signals?( ?names?)?$/, /^pin ?(names?|functions?)$/, /^names?$/, /^net( ?names?)?$/, /^functions?$/, /^descriptions?$/];
/** What a maker writes on a pin to leave open. A pin that is only not connected inside is not one. */
const LEAVE_OPEN = /^(dnc|dnu|do not (connect|use))\b/i;
export const MAX_NUMBER = 40;
export const MAX_NAME = 120;

/** The cells of a table. A cell in quotes keeps its separators and line breaks. */
function cells(text: string): string[][] {
  const by = text.includes("\t") ? "\t" : /^[^",\n]*;/m.test(text) ? ";" : ",";
  const rows: string[][] = [[""]];
  let quoted = false;
  for (let i = 0; i < text.length; i += 1) {
    const row = rows.at(-1)!;
    const c = text[i];
    if (quoted) {
      if (c !== '"') row[row.length - 1] += c;
      else if (text[i + 1] === '"') { row[row.length - 1] += '"'; i += 1; } else quoted = false;
    } else if (c === '"' && !row.at(-1)) quoted = true;
    else if (c === by) row.push("");
    else if (c === "\n") rows.push([""]);
    else if (c !== "\r") row[row.length - 1] += c;
  }
  return rows.map((row) => row.map((c) => c.replace(/^\u200b/, "").replace(/\s+/g, " ").trim())).filter((row) => row.some(Boolean));
}

const plainWords = (row: string[]) => row.map((c) => c.toLowerCase().replace(/[.:_-]+/g, " ").trim());

/** How many rows are a title over the headings: none starts with a pin, and the row under them is headings for sure. */
function titleRows(rows: string[][]): number {
  const at = rows.slice(0, 6).findIndex((row) => {
    const words = plainWords(row);
    return [CONN_WORDS, PIN_WORDS].some((what) => words.some((w) => what.test(w))) && NAME_WORDS.some((what) => words.some((w) => what.test(w)));
  });
  return at > 0 && !rows.slice(0, at).some((row) => /^[a-z]{0,2}\d+$/i.test(row[0])) ? at : 0;
}

/** The pins a pasted table lists. `known` are the unit's connectors, by which a first column of names is told apart. */
export function parsePinList(text: string, known: readonly string[] = []): ListedPin[] {
  let rows = cells(text.replace(/^\uFEFF/, ""));
  if (!rows.length) return [];
  rows = rows.slice(titleRows(rows));
  const words = plainWords(rows[0]);
  const find = (what: RegExp) => words.findIndex((w) => what.test(w));
  const name = NAME_WORDS.map(find).find((i) => i >= 0) ?? -1;
  const pin = find(PIN_WORDS);
  let at = { conn: find(CONN_WORDS), pin, name };
  // One word may be a signal of that name; two of them, or a column of its own, is a heading.
  if ([at.conn, pin, name].filter((i) => i >= 0).length > 1 || (rows[0].length === 1 && name >= 0 && rows.length > 1)) rows = rows.slice(1);
  else {
    let wide = 0;
    for (let i = 0; i < rows.length; i += 1) {
      if (rows[i].length > wide) wide = rows[i].length;
      if (wide > 2) break;
    }
    if (wide === 1) at = { conn: -1, pin: -1, name: 0 };
    else if (wide > 2) {
      const knownLower = known.length ? new Set(known.map((k) => k.toLowerCase())) : null;
      const seenFirst = new Set<string>();
      let isKnown = false;
      let repeats = false;
      for (let i = 0; i < rows.length; i += 1) {
        const cell = rows[i][0] ?? "";
        if (knownLower?.has(cell.toLowerCase())) { isKnown = true; break; }
        if (seenFirst.has(cell)) { repeats = true; break; }
        seenFirst.add(cell);
      }
      at = isKnown || repeats ? { conn: 0, pin: 1, name: 2 } : { conn: -1, pin: 0, name: 1 };
    } else at = { conn: -1, pin: 0, name: 1 };
  }
  let conn: string | null = null;
  const pins: ListedPin[] = [];
  for (const row of rows) {
    if (at.conn >= 0 && row[at.conn]) conn = row[at.conn];
    const number = at.pin >= 0 ? row[at.pin] ?? "" : null;
    if (number === "") continue;
    const said = at.name >= 0 ? row[at.name] ?? "" : "";
    pins.push({ conn, number, name: /^[-–—]+$/.test(said) ? "" : said, ...(LEAVE_OPEN.test(said) ? { noConnect: true } : {}) });
  }
  return pins;
}

export const pinsOf = (c: TypedConnector): TypedPin[] => c.pins ?? Array.from({ length: c.pinCount }, (_, i) => ({ number: String(i + 1) }));
const typed = (number: string, name: string, noConnect?: boolean): TypedPin => ({ number, ...(name ? { name } : {}), ...(noConnect ? { noConnect } : {}) });

/** Another pin of the unit. */
export interface PinAt { conn: string; number: string }

/** All pins grouped by internal join label, built once per connector list. */
export function joinIndex(connectors: readonly TypedConnector[]): Map<string, PinAt[]> {
  const byLabel = new Map<string, PinAt[]>();
  for (const c of connectors) {
    for (const p of c.pins ?? []) {
      if (!p.joined) continue;
      let list = byLabel.get(p.joined);
      if (!list) byLabel.set(p.joined, (list = []));
      list.push({ conn: c.name, number: p.number });
    }
  }
  return byLabel;
}

/** The pins `at` is joined to inside the unit. */
export function joinedTo(connectors: readonly TypedConnector[], at: PinAt): PinAt[] {
  const label = connectors.find((c) => c.name === at.conn)?.pins?.find((p) => p.number === at.number)?.joined;
  if (!label) return [];
  return connectors.flatMap((c) => (c.pins ?? []).filter((p) => p.joined === label && !(c.name === at.conn && p.number === at.number)).map((p) => ({ conn: c.name, number: p.number })));
}

/** Labels only one pin has join nothing, so they go; so does one on a pin to leave open. */
export function tidyJoins(connectors: TypedConnector[]): TypedConnector[] {
  const count = new Map<string, number>();
  for (const p of connectors.flatMap((c) => c.pins ?? [])) if (p.joined && !p.noConnect) count.set(p.joined, (count.get(p.joined) ?? 0) + 1);
  const keep = (p: TypedPin): TypedPin => { if (!p.joined || (!p.noConnect && count.get(p.joined)! > 1)) return p; const { joined: _, ...rest } = p; return rest; };
  return connectors.map((c) => (c.pins ? { ...c, pins: c.pins.map(keep) } : c));
}

/** The connectors with `a` joined to `b` and to all `b` is joined to, or with `a` joined to nothing. */
export function join(connectors: TypedConnector[], a: PinAt, b: PinAt | null): TypedConnector[] {
  const is = (c: TypedConnector, p: TypedPin, at: PinAt | null) => c.name === at?.conn && p.number === at.number;
  const all = connectors.flatMap((c) => pinsOf(c).map((p) => ({ c, p })));
  const labelOf = (at: PinAt | null) => all.find(({ c, p }) => is(c, p, at))?.p.joined;
  const [own, other] = [labelOf(a), labelOf(b)];
  let n = 1;
  while (all.some(({ p }) => p.joined === `N${n}`)) n += 1;
  const label = other ?? own ?? `N${n}`;
  const next = (c: TypedConnector, p: TypedPin): TypedPin => {
    if (!b) { if (!is(c, p, a)) return p; const { joined: _, ...rest } = p; return rest; }
    return is(c, p, a) || is(c, p, b) || (own && p.joined === own) ? { ...p, joined: label } : p;
  };
  const touched = (c: TypedConnector) => c.pins || c.name === a.conn || c.name === b?.conn;
  return tidyJoins(connectors.map((c) => (touched(c) ? { ...c, pins: pinsOf(c).map((p) => next(c, p)) } : c)));
}

/** `connectors` with the pins of `list`; those it says no connector for are of `current`. A list of pins that are all there
 *  already names them; any other is the connector's new list. Also what could not be taken, and the first connector it is about. */
export function applyPinList(connectors: TypedConnector[], current: string | null, list: ListedPin[]): { connectors: TypedConnector[]; problems: string[]; first: string | null } {
  const next = connectors.map((c) => ({ ...c }));
  const problems: string[] = [];
  const groups = new Map<string, { name: string; pins: ListedPin[] }>();
  for (const pin of list) {
    const name = pin.conn ?? current ?? "J1";
    const own = next.find((c) => c.name.toLowerCase() === name.toLowerCase())?.name ?? name;
    const group = groups.get(own.toLowerCase()) ?? { name: own, pins: [] };
    group.pins.push(pin);
    groups.set(own.toLowerCase(), group);
  }
  for (const { name, pins } of groups.values()) {
    if (name.includes("/") || name.length > MAX_NAME) { problems.push(`${name} is no connector name`); continue; }
    const there = next.findIndex((c) => c.name === name);
    const before = there >= 0 ? pinsOf(next[there]) : [];
    const said = new Map<string, { name: string; noConnect?: boolean }>();
    pins.forEach((p, i) => {
      const number = p.number ?? before[i]?.number ?? String(i + 1);
      if (number.includes("/") || number.length > MAX_NUMBER) problems.push(`${name}: ${number} is no pin number`);
      else if (said.has(number)) problems.push(`${name} lists pin ${number} twice`);
      else said.set(number, { name: p.name.slice(0, MAX_NAME), noConnect: p.noConnect });
    });
    if (!said.size) continue;
    const names = before.length > 0 && [...said.keys()].every((n) => before.some((p) => p.number === n));
    const own = names ? before.map((p) => {
      const now = said.get(p.number);
      return now ? { ...typed(p.number, now.name, now.noConnect || p.noConnect), ...(p.joined ? { joined: p.joined } : {}) } : p;
    }) : [...said].map(([number, now]) => typed(number, now.name, now.noConnect));
    if (there >= 0 && !names && next[there].pins) problems.push(`${name}: ${before.length} ${before.length === 1 ? "pin" : "pins"} replaced by ${own.length}`);
    if (there >= 0) next[there] = { ...next[there], pinCount: own.length, pins: own };
    else next.push({ name, pinCount: own.length, pins: own });
  }
  return { connectors: tidyJoins(next), problems, first: [...groups.values()][0]?.name ?? null };
}

/** The connectors with the pin lists of another unit, where the two have a connector of one name. */
export function takePins(own: TypedConnector[], from: TypedConnector[]): TypedConnector[] {
  return tidyJoins(own.map((c) => {
    const pins = from.find((f) => f.name === c.name)?.pins;
    return pins ? { ...c, pinCount: pins.length, pins } : c;
  }));
}

/** Both changes to the connectors of `base`. `clash` names those both changed, which `keep` takes from one side. */
export function mergeConnectors(base: TypedConnector[], mine: TypedConnector[], theirs: TypedConnector[]) {
  const of = (all: TypedConnector[], name: string) => all.find((c) => c.name === name);
  const joins = (all: TypedConnector[], name: string) => of(all, name)?.pins?.flatMap((p) => (p.joined ? [[p.number, p.joined]] : [])) ?? [];
  const names = [...new Set([...theirs, ...mine, ...base].map((c) => c.name))];
  const changed = (all: TypedConnector[]) => names.filter((n) => !same(of(base, n), of(all, n)));
  const joined = (all: TypedConnector[]) => names.filter((n) => !same(joins(base, n), joins(all, n)));
  const [own, other, ownJoins, otherJoins] = [changed(mine), changed(theirs), joined(mine), joined(theirs)];
  // A join's label is the whole unit's, so two joins made apart could run into one.
  const both = ownJoins.length && otherJoins.length ? [...ownJoins, ...otherJoins] : [];
  const clash = names.filter((n) => (both.includes(n) || (own.includes(n) && other.includes(n))) && !same(of(mine, n), of(theirs, n)));
  const keep = (side: "mine" | "theirs") => tidyJoins(names.flatMap((n) => of(clash.includes(n) ? (side === "mine" ? mine : theirs) : own.includes(n) ? mine : theirs, n) ?? []));
  return { clash, keep };
}

/** What keeps the pins of a connector from being stored, or null. */
export function pinProblem(c: TypedConnector): string | null {
  const seen = new Set<string>();
  for (const { number } of c.pins ?? []) {
    if (!number.trim()) return `${c.name} has a pin without a number`;
    if (number.includes("/")) return `${c.name}: ${number} is no pin number`;
    if (seen.has(number.trim())) return `${c.name} has pin ${number} twice`;
    seen.add(number.trim());
  }
  return null;
}

/** The pins of `id` something uses, by connector: a link, a sub-port or a wire. */
export function usedPins(document: SystemDocument, id: string): Map<string, Set<string>> {
  const used = new Map<string, Set<string>>();
  const add = (conn: string, pins: Iterable<string>) => { const own = used.get(conn) ?? new Set(); for (const p of pins) own.add(p); used.set(conn, own); };
  for (const c of document.connections ?? []) {
    const map = c.mapping?.kind === "pin-map" ? c.mapping.pinMap : {};
    if (c.a.occ === id) add(c.a.conn, Object.keys(map));
    if (c.b.occ === id) add(c.b.conn, Object.values(map));
  }
  for (const s of document.subports ?? []) if (s.occ === id) add(s.conn, s.pins);
  for (const x of document.exports ?? []) if (x.end.occ === id) add(x.end.conn, []);
  for (const h of document.harnesses ?? []) for (const e of h.ends ?? []) if (e.occ === id && e.conn) {
    add(e.conn, (h.wires ?? []).flatMap((w) => [w.a, w.b]).flatMap((x) => (x.at === e.id && x.cavity ? [x.cavity] : [])));
  }
  return used;
}
