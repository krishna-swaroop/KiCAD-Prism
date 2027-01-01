import { sizeText } from "@/features/systems/harness/model";

/** What a harness part is: its harness role, or what its pinout makes of it. */
export const HARNESS_TYPES = {
  housing: "Housing",
  contact: "Contact",
  seal: "Seal",
  backshell: "Backshell",
  "pre-wired-connector": "Pre-wired connector",
  wire: "Wire",
  cable: "Cable",
  "ready-made-cable": "Ready-made cable",
  terminal: "Terminal",
  splice: "Splice",
  sleeve: "Sleeve",
  "heat-shrink": "Heat shrink",
  tape: "Tape",
  "zip-ties": "Zip ties",
  label: "Label",
  marker: "Marker",
  other: "Other",
} as const;
export type HarnessType = keyof typeof HARNESS_TYPES;
export const harnessTypeLabel = (type: string): string => HARNESS_TYPES[type as HarnessType] ?? type;
/** Bought with its wires, which its pinout lists. */
export const hasWires = (type: string) => type === "pre-wired-connector" || type === "ready-made-cable";

/** Harness facts by name, as numbers from a list or as text from a part's fields. */
export type Facts = Readonly<Record<string, unknown>>;
export interface WireSize { awg: number | null; mm2: number | null }

/** A fact by the metadata field that holds it. */
const KEYS = {
  cavities: "harness_cavities", contactFamily: "harness_contact_family", gaugeMinAwg: "harness_gauge_min_awg", gaugeMaxAwg: "harness_gauge_max_awg",
  areaMinMm2: "harness_area_min_mm2", areaMaxMm2: "harness_area_max_mm2", conductors: "harness_conductors", shielded: "harness_shielded", odMm: "harness_od_mm",
  diameterMinMm: "harness_diameter_min_mm", diameterMaxMm: "harness_diameter_max_mm", shrinkRatio: "harness_shrink_ratio", stripMm: "harness_strip_mm",
  insertionMm: "harness_insertion_mm", entryMm: "harness_entry_mm", wallMm: "harness_wall_mm", jacket: "harness_jacket", voltageV: "harness_voltage_v",
  temperatureMinC: "harness_temperature_min_c", temperatureMaxC: "harness_temperature_max_c", massGPerM: "harness_mass_g_per_m",
  bendRadiusMm: "harness_bend_radius_mm", markings: "harness_markings",
} as const;
type Fact = keyof typeof KEYS;

export function factsOf(extra: Readonly<Record<string, unknown>>): Facts {
  return Object.fromEntries(Object.entries(KEYS).flatMap(([fact, key]) => (String(extra[key] ?? "").trim() ? [[fact, String(extra[key]).trim()]] : [])));
}

const text = (facts: Facts, fact: Fact): string => (facts[fact] === undefined || facts[fact] === null ? "" : String(facts[fact]));

/** `a–b unit`, or the end that is known. */
function span(low: string, high: string, unit: string): string {
  if (low && high) return low === high ? `${low} ${unit}` : `${low}${/^-/.test(low) || /^-/.test(high) ? " to " : "–"}${high} ${unit}`.replace(/(^| )-/g, "$1−");
  return low ? `≥ ${low} ${unit}` : high ? `≤ ${high} ${unit}` : "";
}

/** The wire sizes a part takes, or the one it has. */
export function wireRange(facts: Facts): string {
  const [thin, thick] = [text(facts, "gaugeMinAwg"), text(facts, "gaugeMaxAwg")];
  const gauge = thin || thick ? (thin && thick && thin !== thick ? `${thin}–${thick} AWG` : `${thin || thick} AWG`) : "";
  return [gauge, span(text(facts, "areaMinMm2"), text(facts, "areaMaxMm2"), "mm²")].filter(Boolean).join(", ");
}

/** One or more facts shown and typed as one value. */
interface FactRow {
  label: string;
  unit?: string;
  kind: "text" | "count" | "measure" | "size" | "span" | "yes-no";
  facts: readonly Fact[];
  /** System Builder has nothing to go by without it. */
  needed?: boolean;
}

const row = (label: string, kind: FactRow["kind"], facts: Fact | readonly Fact[], unit?: string): FactRow => ({ label, kind, unit, facts: typeof facts === "string" ? [facts] : facts });
const needed = (r: FactRow): FactRow => ({ ...r, needed: true });
const FAMILY = row("Contact family", "text", "contactFamily");
const CAVITIES = row("Cavities", "count", "cavities");
const SIZE = row("Wire size", "size", ["gaugeMinAwg", "gaugeMaxAwg", "areaMinMm2", "areaMaxMm2"]);
const INSULATION = row("Insulation diameter", "span", ["diameterMinMm", "diameterMaxMm"], "mm");
const FITS = row("Fits diameter", "span", ["diameterMinMm", "diameterMaxMm"], "mm");
const STRIP = row("Strip length", "measure", "stripMm", "mm");
const INSERTION = row("Insertion depth", "measure", "insertionMm", "mm");
const OUTER = row("Outer diameter", "measure", "odMm", "mm");
const WALL = row("Wall thickness", "measure", "wallMm", "mm");
const MASS = row("Mass per metre", "measure", "massGPerM", "g/m");
const RATINGS = [row("Rated voltage", "measure", "voltageV", "V"), row("Temperature", "span", ["temperatureMinC", "temperatureMaxC"], "°C")];
const COVERING = [needed(FITS), WALL, MASS, RATINGS[1]];
const JACKET = [needed(OUTER), row("Jacket", "text", "jacket"), ...RATINGS, row("Least bend radius", "measure", "bendRadiusMm", "mm"), MASS, row("Markings", "text", "markings")];
const SHIELDED = row("Shielded", "yes-no", "shielded");

const ROWS: Record<HarnessType, readonly FactRow[]> = {
  housing: [needed(FAMILY), needed(CAVITIES), ...RATINGS],
  contact: [needed(FAMILY), needed(SIZE), INSULATION, needed(STRIP), needed(INSERTION)],
  seal: [needed(FAMILY), needed(INSULATION)],
  backshell: [needed(row("Entry length", "measure", "entryMm", "mm")), FITS],
  "pre-wired-connector": [CAVITIES, OUTER, ...RATINGS],
  wire: [needed(SIZE), ...JACKET],
  cable: [needed(row("Conductors", "count", "conductors")), needed(SIZE), SHIELDED, ...JACKET],
  "ready-made-cable": [SHIELDED, ...JACKET.slice(0, -1).map((r) => ({ ...r, needed: false }))],
  terminal: [needed(SIZE), INSULATION, needed(STRIP), needed(INSERTION)],
  splice: [needed(SIZE), INSULATION, needed(STRIP), needed(INSERTION)],
  sleeve: COVERING,
  "heat-shrink": [needed(FITS), row("Shrink ratio", "measure", "shrinkRatio"), ...COVERING.slice(1)],
  tape: [WALL, MASS, RATINGS[1]],
  "zip-ties": [FITS],
  label: [FITS],
  marker: [FITS],
  other: [],
};
export const rowsOf = (type: string): readonly FactRow[] => ROWS[type as HarnessType] ?? [];

/** The label of a stored field, for a list of changes; undefined for any other field. */
const FIELD_LABELS: Readonly<Record<string, string>> = {
  harness_role: "Type", harness_gauge_min_awg: "Thinnest wire (AWG)", harness_gauge_max_awg: "Thickest wire (AWG)", harness_area_min_mm2: "Thinnest wire (mm²)",
  harness_area_max_mm2: "Thickest wire (mm²)", harness_diameter_min_mm: "Smallest diameter (mm)", harness_diameter_max_mm: "Largest diameter (mm)",
  harness_temperature_min_c: "Lowest temperature (°C)", harness_temperature_max_c: "Highest temperature (°C)",
  ...Object.fromEntries(Object.values(ROWS).flat().flatMap((r) => (r.facts.length === 1 ? [[KEYS[r.facts[0]], r.unit ? `${r.label} (${r.unit})` : r.label]] : []))),
};
export const harnessFieldLabel = (field: string): string | undefined => FIELD_LABELS[field.replace(/^field:/, "")];

/** What a row says, as it is shown and typed; empty without a value. */
export function rowText(facts: Facts, { kind, facts: names, unit }: FactRow): string {
  const [first, second] = names.map((name) => text(facts, name));
  switch (kind) {
    case "size": return wireRange(facts);
    case "span": return span(first, second, unit!);
    case "yes-no": return first ? (/^(1|true|yes|y)$/i.test(first) ? "Yes" : "No") : "";
    default: return first && unit ? `${first} ${unit}` : first;
  }
}

const NUMBER = String.raw`[-−]?\d+(?:\.\d+)?`;
const plain = (number: string) => number.replace("−", "-");
/** A decimal comma is a point. A comma between two sizes has a space or a unit before it. */
const pointed = (typed: string) => typed.replace(/(\d),(\d{1,2})(?!\d)/g, "$1.$2");

/** Two ends typed as `a–b`, `a to b`, `≤ b`, `≥ a` or one value; null for anything else. */
function readSpan(typed: string, unit: string): [string, string] | null {
  const bare = typed.trim().replace(/[⌀ø]/gi, "").replace(new RegExp(`\\s*(?:${unit})$`, "i"), "").trim();
  const limit = new RegExp(`^(≤|<=|≥|>=)\\s*(${NUMBER})$`).exec(bare);
  if (limit) return /≤|<=/.test(limit[1]) ? ["", plain(limit[2])] : [plain(limit[2]), ""];
  const both = new RegExp(`^(${NUMBER})(?:\\s*(?:–|-|to|…)\\s*(${NUMBER}))?$`, "i").exec(bare);
  if (!both) return null;
  const [low, high] = [plain(both[1]), plain(both[2] ?? both[1])];
  return Number(low) <= Number(high) ? [low, high] : [high, low];
}

const gaugeNumber = (gauge: string) => (gauge.endsWith("/0") ? 1 - Number(gauge.slice(0, -2)) : Number(gauge));

/** The two ends of each unit in `32–28 AWG`, `0.5–1.5 mm²` or both with a comma between. */
function readSizes(typed: string): Partial<Record<Fact, string>> | null {
  const found: Partial<Record<Fact, string>> = { gaugeMinAwg: "", gaugeMaxAwg: "", areaMinMm2: "", areaMaxMm2: "" };
  for (const one of typed.split(",").map((s) => s.trim()).filter(Boolean)) {
    const metric = /mm(?:²|2)$/i.test(one);
    if (metric) {
      const ends = readSpan(one, "mm(?:²|2)");
      if (!ends || ends.some((end) => end && Number(end) <= 0) || found.areaMinMm2 || found.areaMaxMm2) return null;
      [found.areaMinMm2, found.areaMaxMm2] = ends;
    } else {
      const ends = /^(\d+(?:\/0)?)(?:\s*(?:–|-|to)\s*(\d+(?:\/0)?))?\s*(?:awg)?$/i.exec(one);
      if (!ends || found.gaugeMinAwg) return null;
      // The thinner wire has the larger gauge, and comes first.
      const [thin, thick] = [ends[1], ends[2] ?? ends[1]].sort((a, b) => gaugeNumber(b) - gaugeNumber(a));
      [found.gaugeMinAwg, found.gaugeMaxAwg] = [thin, thick];
    }
  }
  return found;
}

/** What a row's field holds: its label names the unit already. */
export function editText(facts: Facts, r: FactRow): string {
  const value = rowText(facts, r);
  return r.kind !== "size" && r.unit && value.endsWith(` ${r.unit}`) ? value.slice(0, -r.unit.length - 1) : value;
}

/** The metadata fields a typed row fills; null when it cannot be read. Blank clears them. */
export function readRow(typed: string, { kind, facts, unit }: FactRow): Record<string, string> | null {
  const fields = (values: readonly string[]) => Object.fromEntries(facts.map((fact, i) => [KEYS[fact], values[i] ?? ""]));
  const value = kind === "text" ? typed.trim() : pointed(typed.trim());
  if (!value) return fields([]);
  if (kind === "size") {
    const sizes = readSizes(value);
    return sizes && Object.fromEntries(facts.map((fact) => [KEYS[fact], sizes[fact] ?? ""]));
  }
  if (kind === "span") {
    const ends = readSpan(value, unit!);
    return ends && (unit === "°C" || ends.every((end) => !end || Number(end) > 0)) ? fields(ends) : null;
  }
  if (kind === "yes-no") return fields([/^yes$/i.test(value) ? "true" : "false"]);
  if (kind === "text") return fields([value]);
  const number = unit && value.toLowerCase().endsWith(unit.toLowerCase()) ? value.slice(0, -unit.length).trim() : value;
  const good = kind === "count" ? /^[1-9]\d*$/.test(number) : /^\d+(?:\.\d+)?$/.test(number) && Number(number) > 0;
  return good ? fields([number]) : null;
}

/** A part as the harness parts list has it. */
export interface HarnessPart {
  componentId: string;
  revisionId: string;
  revision: number;
  type: string;
  name: string;
  mpn: string;
  manufacturer: string;
  description: string;
  facts: Facts;
  wires: number;
  lengthMm: number | null;
  wireSizes: WireSize[];
  workflowStage: string;
  updatedAt: string;
  createdBy: string;
}

/** A cell of the list; `missing` names what the part should say and does not. */
type Cell = { text: string; missing?: undefined } | { text?: undefined; missing: string };
const cell = (value: string, lacks = ""): Cell => (value || !lacks ? { text: value } : { missing: lacks });
const wants = (type: string, r: FactRow) => rowsOf(type).some((own) => own.needed && own.facts === r.facts);

/** What the list says of a part beside its name and type. */
export function listCells(part: HarnessPart): { family: Cell; wire: Cell; details: Cell } {
  const { type, facts } = part;
  const bought = part.wireSizes.flatMap(({ awg, mm2 }) => sizeText(awg, mm2) ?? []).join(", ");
  const say = (r: FactRow) => rowText(facts, r);
  const details = (): Cell => {
    if (hasWires(type)) return cell(part.wires ? [part.wires === 1 ? "1 wire" : `${part.wires} wires`, part.lengthMm ? `${part.lengthMm} mm` : ""].filter(Boolean).join(", ") : "", "No pinout");
    switch (type) {
      case "housing": return cell(say(CAVITIES) && (say(CAVITIES) === "1" ? "1 cavity" : `${say(CAVITIES)} cavities`), "No cavities");
      case "contact": case "terminal": case "splice": return say(STRIP) && !say(INSERTION) ? { missing: "No insertion depth" } : cell(say(STRIP) && `Strip ${say(STRIP)}`, "No strip length");
      case "wire": return cell(say(OUTER) && `⌀ ${say(OUTER)}`, "No diameter");
      case "cable": return cell(text(facts, "conductors") && `${text(facts, "conductors")} cores`, "No conductors");
      case "backshell": return cell(text(facts, "entryMm") && `Entry ${text(facts, "entryMm")} mm`, "No entry length");
      case "tape": case "other": return cell("");
      default: return cell(say(FITS) && `⌀ ${say(FITS)}`, wants(type, FITS) ? "No diameter" : "");
    }
  };
  return {
    family: cell(say(FAMILY), wants(type, FAMILY) ? "No family" : ""),
    wire: cell(bought || wireRange(facts), wants(type, SIZE) ? "No wire size" : ""),
    details: details(),
  };
}
