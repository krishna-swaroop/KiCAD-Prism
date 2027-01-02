/** The wiring table's cells as text: what one shows, what typing one means, and what a pasted block makes. */
import type { Op, ViewHarness, ViewWire, WireEnd } from "../api";
import { WIRE_COLOURS, items, mm, readNumber, readSize, sizeText, parsePoint, pinOf, pointKey, pointName, refusal, samePoint, setItems } from "./model";

export type Column = "from" | "to" | "size" | "color" | "stripe" | "part" | "lengthMm" | "label";
export const COLUMNS: { key: Column; title: string; width: string }[] = [
  { key: "from", title: "From", width: "w-28" }, { key: "to", title: "To", width: "w-28" }, { key: "size", title: "Size", width: "w-20" },
  { key: "color", title: "Colour", width: "w-20" }, { key: "stripe", title: "Stripe", width: "w-20" }, { key: "part", title: "Part", width: "w-36" },
  { key: "lengthMm", title: "Length mm", width: "w-20" }, { key: "label", title: "Label", width: "w-32" },
];

export function cellText(wire: ViewWire, column: Column): string {
  if (column === "from") return pointName(wire.a);
  if (column === "to") return pointName(wire.b);
  if (column === "size") return sizeText(wire.awg, wire.mm2) ?? "";
  return String(wire[column] ?? "");
}

/** What a wire takes when the cell is empty. */
export function inherited(wire: ViewWire, column: Column, defaults: ViewHarness["defaults"]): string {
  if (column === "part") return defaults.part ?? "";
  if (column === "size") return sizeText(wire.gauge, wire.sizeMm2) ?? "";
  if (column === "lengthMm") return wire.cutMm === null ? "" : mm(wire.cutMm);
  return "";
}

type Parsed = { set: Record<string, unknown> } | { error: string };

/** `text` in `column` of `wire`, or of a new one. Empty takes the value away. */
export function parseCell(h: ViewHarness, wire: ViewWire | null, column: Column, text: string): Parsed {
  const value = text.trim();
  if (column === "from" || column === "to") {
    const point = parsePoint(h, value);
    if ("error" in point) return point;
    if (!wire) return { set: { [column === "from" ? "a" : "b"]: point } };
    const [own, other] = column === "from" ? [wire.a, wire.b] : [wire.b, wire.a];
    if (samePoint(own, point)) return { set: {} };
    const why = refusal(h, other, point, [wire.id]);
    if (why && !(why.fix === "share" && wire.shared) && !(why.fix === "note" && wire.note)) return { error: why.message };
    return { set: { [column === "from" ? "a" : "b"]: point } };
  }
  if (column === "size") {
    const size = value ? readSize(value, wire && wire.gauge !== null ? false : (wire?.sizeMm2 ?? h.defaults.mm2) != null) : { awg: null, mm2: null };
    return size ? { set: size } : { error: `${value} is not a wire size` };
  }
  if (!value) return { set: { [column]: null } };
  if (column === "lengthMm") {
    const length = readNumber(value, "mm");
    return length !== null && length >= 0 ? { set: { lengthMm: length } } : { error: `${value} is not a length` };
  }
  if (column === "color" || column === "stripe") {
    const [base, stripe] = value.toLowerCase().split("/").map((v) => v.trim());
    const wrong = [base, stripe].find((c) => c && !WIRE_COLOURS[c === "gray" ? "grey" : c]);
    if (wrong) return { error: `${wrong} is not a colour` };
    const name = (c: string) => (c === "gray" ? "grey" : c);
    return { set: { [column]: name(base), ...(stripe && column === "color" ? { stripe: name(stripe) } : {}) } };
  }
  return { set: { [column]: value } };
}

export interface Pasted { ops: Op[]; added: number; changed: number; refused: string[] }

/** A spreadsheet block pasted at a cell: rows on wires change them, rows past the last make new ones. */
export function pasteRows(h: ViewHarness, wires: ViewWire[], text: string, row: number, column: Column): Pasted {
  const lines = text.replace(/\r/g, "").split("\n");
  const heading = lines.findIndex((line) => line.trim());
  const first = COLUMNS.findIndex((c) => c.key === column);
  const out: Pasted = { ops: [], added: 0, changed: 0, refused: [] };
  const taken = new Set<string>();
  const fresh: Record<string, unknown>[] = [];
  lines.forEach((line, i) => {
    if (!line.trim()) return;
    const cells = line.split("\t");
    if (i === heading && COLUMNS.slice(first).some((c, j) => cells[j]?.trim().toLowerCase() === c.title.toLowerCase())) { row -= i + 1; return; }
    const wire = wires[row + i] ?? null;
    const set: Record<string, unknown> = {};
    const refuse = (why: string) => { out.refused.push(`Row ${i + 1}: ${why}`); };
    for (const [j, cell] of cells.entries()) {
      const at = COLUMNS[first + j];
      if (!at || (!wire && !cell.trim() && at.key !== "from" && at.key !== "to")) continue;
      const parsed = parseCell(h, wire, at.key, cell);
      if ("error" in parsed) return refuse(parsed.error);
      Object.assign(set, parsed.set);
    }
    const ends = [set.a ?? wire?.a, set.b ?? wire?.b].filter(Boolean) as WireEnd[];
    if (ends.length === 2 && samePoint(ends[0], ends[1])) return refuse("Same pin");
    const twice = ends.find((e) => pinOf(h, e) && taken.has(pointKey(e)));
    if (twice) return refuse(`${pointName(twice)} is used twice`);
    if (!wire) {
      if (!set.a || !set.b) return refuse("From and To are needed");
      const why = refusal(h, set.a as WireEnd, set.b as WireEnd) ?? refusal(h, set.b as WireEnd, set.a as WireEnd);
      if (why) return refuse(why.message);
      fresh.push(Object.fromEntries(Object.entries(set).filter(([, v]) => v !== null)));
      out.added += 1;
    } else if (Object.keys(set).length) {
      out.ops.push(setItems(h, "wires", [wire.id], set));
      out.changed += 1;
    }
    for (const e of ends) taken.add(pointKey(e));
  });
  if (fresh.length) out.ops.push(items(h, "wires", fresh));
  return out;
}
