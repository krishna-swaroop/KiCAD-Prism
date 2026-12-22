/** A unit's pin list: what a table pasted from a spreadsheet or a CSV file says, and what it does to the unit's connectors. */
import type { SystemDocument, TypedConnector, TypedPin } from "./api";

/** A pin of the list. No connector where the list names none, no number where it only gives names in order. */
export interface ListedPin { conn: string | null; number: string | null; name: string }

const PIN_WORDS = /^(pins?|contacts?|cavity|cav|position|pos|no|#)( ?(no|number|#|id))?$/;
const CONN_WORDS = /^(conn|connectors?|plug|receptacle|jack|header|ref|reference|refdes)( ?(name|ref|id|no|number))?$/;
/** The most telling column first. */
const NAME_WORDS = [/^signals?( ?names?)?$/, /^pin ?(names?|functions?)$/, /^names?$/, /^net( ?names?)?$/, /^functions?$/, /^descriptions?$/];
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
  return rows.map((row) => row.map((c) => c.replace(/\s+/g, " ").trim())).filter((row) => row.some(Boolean));
}

/** The pins a pasted table lists. `known` are the unit's connectors, by which a first column of names is told apart. */
export function parsePinList(text: string, known: readonly string[] = []): ListedPin[] {
  let rows = cells(text.replace(/^\uFEFF/, ""));
  if (!rows.length) return [];
  const words = rows[0].map((c) => c.toLowerCase().replace(/[.:_-]+/g, " ").trim());
  const find = (what: RegExp) => words.findIndex((w) => what.test(w));
  const name = NAME_WORDS.map(find).find((i) => i >= 0) ?? -1;
  const pin = find(PIN_WORDS);
  let at = { conn: find(CONN_WORDS), pin, name };
  // One word may be a signal of that name; two of them, or a column of its own, is a heading.
  if ([at.conn, pin, name].filter((i) => i >= 0).length > 1 || (rows[0].length === 1 && name >= 0 && rows.length > 1)) rows = rows.slice(1);
  else {
    const wide = Math.max(...rows.map((r) => r.length));
    const first = rows.map((r) => r[0] ?? "");
    const isKnown = first.some((c) => known.some((k) => k.toLowerCase() === c.toLowerCase()));
    if (wide === 1) at = { conn: -1, pin: -1, name: 0 };
    else if (wide > 2 && (isKnown || new Set(first).size < first.length)) at = { conn: 0, pin: 1, name: 2 };
    else at = { conn: -1, pin: 0, name: 1 };
  }
  let conn: string | null = null;
  const pins: ListedPin[] = [];
  for (const row of rows) {
    if (at.conn >= 0 && row[at.conn]) conn = row[at.conn];
    const number = at.pin >= 0 ? row[at.pin] ?? "" : null;
    if (number === "") continue;
    const said = at.name >= 0 ? row[at.name] ?? "" : "";
    pins.push({ conn, number, name: /^[-–—]+$/.test(said) ? "" : said });
  }
  return pins;
}

export const pinsOf = (c: TypedConnector): TypedPin[] => c.pins ?? Array.from({ length: c.pinCount }, (_, i) => ({ number: String(i + 1) }));
const typed = (number: string, name: string): TypedPin => (name ? { number, name } : { number });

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
    const said = new Map<string, string>();
    pins.forEach((p, i) => {
      const number = p.number ?? before[i]?.number ?? String(i + 1);
      if (number.includes("/") || number.length > MAX_NUMBER) problems.push(`${name}: ${number} is no pin number`);
      else if (said.has(number)) problems.push(`${name} lists pin ${number} twice`);
      else said.set(number, p.name.slice(0, MAX_NAME));
    });
    if (!said.size) continue;
    const names = before.length > 0 && [...said.keys()].every((n) => before.some((p) => p.number === n));
    const own = names ? before.map((p) => (said.has(p.number) ? typed(p.number, said.get(p.number)!) : p)) : [...said].map(([number, called]) => typed(number, called));
    if (there >= 0) next[there] = { ...next[there], pinCount: own.length, pins: own };
    else next.push({ name, pinCount: own.length, pins: own });
  }
  return { connectors: next, problems, first: [...groups.values()][0]?.name ?? null };
}

/** The connectors with the pin lists of another unit, where the two have a connector of one name. */
export function takePins(own: TypedConnector[], from: TypedConnector[]): TypedConnector[] {
  return own.map((c) => {
    const pins = from.find((f) => f.name === c.name)?.pins;
    return pins ? { ...c, pinCount: pins.length, pins } : c;
  });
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
  for (const h of document.harnesses ?? []) for (const e of h.ends ?? []) if (e.occ === id && e.conn) {
    add(e.conn, (h.wires ?? []).flatMap((w) => [w.a, w.b]).flatMap((x) => (x.at === e.id && x.cavity ? [x.cavity] : [])));
  }
  return used;
}
