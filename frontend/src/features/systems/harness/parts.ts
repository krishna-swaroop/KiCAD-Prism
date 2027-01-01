/** The parts list as it is read: by kind, what is not chosen first, and items that follow on as one. */
import type { BomItem, SystemBomLine } from "../api";

/** Connectors first, then what goes in them, then what is cut, then what covers it. */
const ORDER = ["housing", "pre-wired connector", "contact", "seal", "plug", "terminal", "ring terminal", "spade terminal", "ferrule", "backshell", "strain relief", "wire", "cable", "ready-made cable", "splice", "resistor", "diode", "fuse holder", "fuse", "braid", "sleeve", "heat-shrink", "tape", "boot", "label", "feed-through", "connector-saver", "other"];
const rank = (kind: string) => { const at = ORDER.indexOf(kind); return at < 0 ? ORDER.length : at; };

export function kindName(kind: string): string {
  const words = kind === "connector-saver" ? "connector saver" : kind;
  return words.charAt(0).toUpperCase() + words.slice(1);
}

export function kinds(lines: readonly SystemBomLine[]): { kind: string; lines: SystemBomLine[] }[] {
  return [...new Set(lines.map((l) => l.kind))].sort((p, q) => rank(p) - rank(q) || p.localeCompare(q)).map((kind) => ({
    kind, lines: lines.filter((l) => l.kind === kind).sort((p, q) => Number(p.mpn !== null) - Number(q.mpn !== null)),
  }));
}

/** `W1 W2 W3 W7` as `W1–W3` and `W7`. */
export function itemRuns(items: readonly BomItem[]): { text: string; ids: string[] }[] {
  const runs: BomItem[][] = [];
  const split = (name: string) => /^([A-Z]+)(\d+)$/.exec(name);
  const sorted = [...items].sort((p, q) => p.name.localeCompare(q.name, undefined, { numeric: true }));
  for (const item of sorted) {
    const [last, now] = [runs.at(-1)?.at(-1), split(item.name)];
    const was = last && split(last.name);
    if (was && now && was[1] === now[1] && Number(now[2]) === Number(was[2]) + 1) runs.at(-1)!.push(item);
    else runs.push([item]);
  }
  return runs.map((run) => ({ text: run.length > 1 ? `${run[0].name}–${run.at(-1)!.name}` : run[0].name, ids: run.map((x) => x.id) }));
}
