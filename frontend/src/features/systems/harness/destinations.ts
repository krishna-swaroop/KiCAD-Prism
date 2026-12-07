/**
 * Table entry on the Schematic cards (D-H12): each cavity row names its destination port and pin.
 * A choice writes add-wire or set-wire; clearing writes remove-wire; the far row follows from the view.
 */
import type { DocumentHarness, ViewHarness } from "../api";
import { innerId } from "./ops";

type Op = Record<string, unknown>;
export interface CavityRef {
  end: string;
  cavity: string;
}

export type DestTarget = CavityRef & { wire: string };

/** Map key for a cavity on an end. */
export function destKey(at: CavityRef): string {
  return `${at.end}:${at.cavity}`;
}

/** Single-pass lookup of every wired cavity's far end and wire id. */
export function destIndex(shown: ViewHarness): Map<string, DestTarget> {
  const out = new Map<string, DestTarget>();
  for (const { a, b, id } of shown.wires) {
    if (a.cavity) out.set(`${a.end}:${a.cavity}`, { end: b.end, cavity: b.cavity, wire: id });
    if (b.cavity) out.set(`${b.end}:${b.cavity}`, { end: a.end, cavity: a.cavity, wire: id });
  }
  return out;
}

/** The far end of the wire on a cavity, and that wire. */
export function destOf(shown: ViewHarness, at: CavityRef): DestTarget | null {
  for (const w of shown.wires) {
    if (w.a.end === at.end && w.a.cavity === at.cavity) return { end: w.b.end, cavity: w.b.cavity, wire: w.id };
    if (w.b.end === at.end && w.b.cavity === at.cavity) return { end: w.a.end, cavity: w.a.cavity, wire: w.id };
  }
  return null;
}

/** Comparable net key: `CAN-H`, `can_h` and `/Bus/CAN_H` agree. */
function key(name: string): string {
  return name.toUpperCase().replace(/\+/g, "P").replace(/-/g, "N").replace(/[^A-Z0-9]/g, "");
}

function netOf(net: string | null, name: string | null): string {
  return (net ? net.slice(net.lastIndexOf("/") + 1) : null) ?? name ?? "";
}

/** Display label for a destination pin cell. */
export function cavityLabel(cavity: { number: string; net: string | null; name: string | null }): string {
  const net = netOf(cavity.net, cavity.name);
  return net ? `${cavity.number} ${net}` : cavity.number;
}

export interface PinOption {
  cavity: string;
  label: string;
  /** Another wire holds it, or it is DNC. */
  disabled: boolean;
}

/** The pins of `target` for the row at `from`: free net matches first, then free pins, then taken and DNC ones, disabled. */
export function pinOptions(shown: ViewHarness, from: CavityRef, target: string, index?: ReadonlyMap<string, DestTarget>): PinOption[] {
  const here = shown.ends.find((e) => e.id === from.end)?.cavities.find((c) => c.number === from.cavity);
  const mine = key(here ? netOf(here.net, here.name) : "");
  const end = shown.ends.find((e) => e.id === target);
  if (!end) return [];
  const lookup = index ?? destIndex(shown);
  const options = end.cavities.map((c) => {
    const net = netOf(c.net, c.name);
    const holder = lookup.get(`${target}:${c.number}`) ?? null;
    const taken = holder !== null && !(holder.end === from.end && holder.cavity === from.cavity);
    const dnc = /^(DNC|NC)$/i.test(c.name ?? net);
    const k = key(net);
    const match = Boolean(k && mine && (k === mine || k.startsWith(mine) || mine.startsWith(k)));
    const rank = dnc ? 3 : taken ? 2 : match ? 0 : 1;
    return { rank, option: { cavity: c.number, label: `${c.number} ${net}${taken ? ` · ${holder!.wire}` : ""}`, disabled: taken || dnc } };
  });
  return options.sort((p, q) => p.rank - q.rank).map((o) => o.option);
}

/** The ops that make `from`'s destination `to`, or clear it with null. */
export function destOps(harness: DocumentHarness, shown: ViewHarness, from: CavityRef, to: CavityRef | null): Op[] {
  const current = destOf(shown, from);
  if (!to) return current ? [{ op: "remove-wire", harness: harness.id, id: current.wire }] : [];
  if (current && current.end === to.end && current.cavity === to.cavity) return [];
  const a = { end: from.end, cavity: from.cavity };
  const b = { end: to.end, cavity: to.cavity };
  if (current) return [{ op: "set-wire", harness: harness.id, id: current.wire, a, b }];
  return [{ op: "add-wire", harness: harness.id, id: innerId(harness, "w"), a, b }];
}

/** Pasted spreadsheet rows (`port<TAB>pin` per line) from `start` down the card's rows, as ops. */
export function pasteOps(harness: DocumentHarness, shown: ViewHarness, end: string, start: string, text: string): Op[] {
  const rows = shown.ends.find((e) => e.id === end)?.cavities ?? [];
  const first = rows.findIndex((c) => c.number === start);
  if (first < 0) return [];
  const portOf = (name: string) => shown.ends.find((e) => e.id !== end
    && [e.id, `${e.occurrence} ${e.conn}`, e.conn].some((n) => n.toLowerCase() === name.trim().toLowerCase()));
  const ops: Op[] = [];
  let used = harness;
  text.split(/\r?\n/).filter((line) => line.trim()).forEach((line, i) => {
    const row = rows[first + i];
    const [port, pin] = line.split("\t");
    const target = port ? portOf(port) : undefined;
    if (!row || !target || !pin?.trim()) return;
    const cavity = target.cavities.find((c) => c.number === pin.trim());
    if (!cavity) return;
    const made = destOps(used, shown, { end, cavity: row.number }, { end: target.id, cavity: cavity.number });
    ops.push(...made);
    // Later rows need fresh wire ids.
    for (const op of made) if (op.op === "add-wire") used = { ...used, wires: [...used.wires, { id: op.id as string } as never] };
  });
  return ops;
}
