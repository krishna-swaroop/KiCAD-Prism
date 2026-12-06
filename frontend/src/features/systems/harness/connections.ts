/**
 * The Connections and Parts views' rows (HB-5), from `ViewHarness`: one row per wire with short
 * endpoints, its twin wires, its group and one net; the BOM in harness.design's categories.
 */
import { designator, type ViewHarness, type ViewHarnessBomLine, type ViewHarnessWireEnd, type WireColour } from "../api";

export interface Endpoint {
  /** `J201.1` */
  label: string;
  /** The wire's typed signal, else the pin's net, short, or its name. */
  signal: string;
  /** The occurrence and connector, for the native tooltip. */
  title: string;
}

export interface ConnRow {
  id: string;
  /** Its designator (F16), `W3`. */
  ref: string;
  colour: WireColour | null;
  awg: number | null;
  part: string | null;
  from: Endpoint;
  to: Endpoint;
  /** `CB1.2`; empty when loose. */
  cable: string;
  /** The other cores of its cable. */
  twisted: string[];
  /** The assemblies its segments belong to, by name. */
  group: string;
  net: string | null;
  /** Both pins have nets and their names differ. */
  mismatch: string | null;
  lengthMm: number | null;
}

function short(net: string | null): string | null {
  return net ? net.slice(net.lastIndexOf("/") + 1) || net : null;
}

function key(name: string): string {
  return name.toUpperCase().replace(/[^A-Z0-9]/g, "");
}

function endpoint(at: ViewHarnessWireEnd, occurrence: string, typed: string | null): Endpoint {
  const place = at.termination ? `${at.conn} ${at.termination}` : `${at.conn}.${at.cavity}`;
  return {
    label: place,
    signal: typed ?? short(at.pin?.net ?? null) ?? at.pin?.name ?? "",
    title: `${occurrence} ${place}`,
  };
}

export function connRows(shown: ViewHarness): ConnRow[] {
  const occurrence = new Map(shown.ends.map((e) => [e.id, e.occurrence]));
  const assembly = new Map(shown.assemblies.map((a) => [a.id, a.name]));
  return shown.wires.map((w) => {
    const [na, nb] = [short(w.a.pin?.net ?? null), short(w.b.pin?.net ?? null)];
    const typed = w.signalTyped ? w.signal : null;
    const groups = [...new Set(w.segments.flatMap((s) => (s.assembly ? [assembly.get(s.assembly) ?? s.assembly] : [])))];
    return {
      id: w.id, ref: designator(shown, w.id), colour: w.colour, awg: w.awg, part: w.type,
      from: endpoint(w.a, occurrence.get(w.a.end) ?? w.a.occ, typed), to: endpoint(w.b, occurrence.get(w.b.end) ?? w.b.occ, typed),
      cable: w.cable?.label ?? "",
      twisted: w.cable ? shown.wires.flatMap((t) => (t.cable?.id === w.cable?.id && t.id !== w.id ? [designator(shown, t.id)] : [])) : [],
      group: groups.join(" + "),
      net: na ?? nb ?? short(w.net),
      mismatch: na && nb && key(na) !== key(nb) ? `${na} / ${nb}` : null,
      lengthMm: w.lengthMm,
    };
  });
}

export type ConnColumn = "id" | "conductor" | "part" | "from" | "to" | "cable" | "group" | "net" | "length";
export interface ConnSort {
  column: ConnColumn;
  descending: boolean;
}

const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: "base" });

function sortKey(row: ConnRow, column: ConnColumn): string | number | null {
  switch (column) {
    case "id": return row.ref;
    case "conductor": return row.colour ? `${row.colour.base} ${row.awg ?? ""}` : null;
    case "part": return row.part;
    case "from": return row.from.label;
    case "to": return row.to.label;
    case "cable": return row.cable || null;
    case "group": return row.group || null;
    case "net": return row.net;
    case "length": return row.lengthMm;
  }
}

/** Rows in `sort` order; blanks last either way. */
export function sortRows(rows: ConnRow[], sort: ConnSort): ConnRow[] {
  return [...rows].sort((p, q) => {
    const [a, b] = [sortKey(p, sort.column), sortKey(q, sort.column)];
    if (a === null || b === null) return a === b ? 0 : a === null ? 1 : -1;
    const order = typeof a === "number" && typeof b === "number" ? a - b : collator.compare(String(a), String(b));
    return sort.descending ? -order : order;
  });
}

export const BOM_CATEGORIES = ["Connectors", "Terminals", "Accessories", "Wires", "Cables", "Coverings", "Splices", "Other"] as const;
export type BomCategory = (typeof BOM_CATEGORIES)[number];

const CATEGORY: Record<string, BomCategory> = {
  housing: "Connectors", backshell: "Connectors", plug: "Connectors", receptacle: "Connectors",
  "patch-plug": "Connectors", "patch-receptacle": "Connectors",
  contact: "Terminals", wire: "Wires", cable: "Cables", splice: "Splices", covering: "Coverings",
  boot: "Accessories", "dust-cover": "Accessories", lock: "Accessories", seal: "Accessories", "cavity-plug": "Accessories",
};

/** The BOM by category, in harness.design's order; empty categories left out. */
export function bomGroups(bom: ViewHarnessBomLine[]): [BomCategory, ViewHarnessBomLine[]][] {
  const by = new Map<BomCategory, ViewHarnessBomLine[]>();
  for (const line of bom) {
    const category = CATEGORY[line.kind] ?? "Other";
    by.set(category, [...(by.get(category) ?? []), line]);
  }
  return BOM_CATEGORIES.flatMap((c) => {
    const lines = by.get(c);
    return lines ? [[c, lines] as [BomCategory, ViewHarnessBomLine[]]] : [];
  });
}

/** One cavity's wiring on its card (F14): the wire, where it goes, its gauge and length. */
export interface WiringCell {
  ref: string;
  to: string;
  awg: number | null;
  lengthMm: number | null;
}

/** Each wired cavity of `end`, by cavity number, read-only from the view (F14). */
export function wiringOf(shown: ViewHarness, end: string): Map<string, WiringCell> {
  const out = new Map<string, WiringCell>();
  for (const w of shown.wires) {
    for (const [here, there] of [[w.a, w.b], [w.b, w.a]] as const) {
      if (here.end !== end || !here.cavity || out.has(here.cavity)) continue;
      const to = there.cavity ? `${designator(shown, there.end)}:${there.cavity}` : designator(shown, there.end);
      out.set(here.cavity, { ref: designator(shown, w.id), to, awg: w.awg, lengthMm: w.lengthMm });
    }
  }
  return out;
}
