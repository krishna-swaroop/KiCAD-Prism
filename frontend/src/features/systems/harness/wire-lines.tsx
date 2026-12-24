/** The wires of a connector in the side panel, with those its links ask for and nobody has made. */
import { toast } from "sonner";

import { Button } from "@/components/ui/button";

import type { Op, SystemDocument, ViewWire, WireEnd } from "../api";
import { Section } from "../rail-parts";
import { wireEach, type Missing } from "./missing";
import { designator, pinText, unconnected } from "./model";
import { NetList, lookOf, type WireLine } from "./net-list";
import type { LinkPins } from "./route";

const plural = (n: number) => (n === 1 ? "" : "s");
/** `50 pins, 32 unused`. */
export const pinCount = (all: number, unused: number) => `${all} pin${plural(all)}${unused ? `, ${unused} unused` : ""}`;

/** A net by what each end calls it: one name when they agree, `NEAR → FAR` when not, `—` where a pin has none. */
export function netTitle(ends: readonly [string, string] | undefined, net: string): string {
  if (!ends || ends[0] === ends[1]) return net;
  return `${ends[0] || "—"} → ${ends[1] || "—"}`;
}

export const SelectAll = ({ wires, onSelect }: { wires: readonly { id: string }[]; onSelect: (ids: string[]) => void }) => (
  wires.length > 1 ? <Button size="xs" variant="ghost" onClick={() => onSelect(wires.map((w) => w.id))}>Select all</Button> : null);

/** Wires by net, with this end's pin first when they are looked at from one. */
export function wireLines(wires: readonly ViewWire[], from?: string): WireLine[] {
  const code = (e: WireEnd) => ({ place: designator(e.at), pin: e.cavity ? pinText(e.cavity) : e.land ? "shield" : "" });
  const all = wires.map((w): WireLine => {
    const [here, there] = w.a.at === from ? [w.a, w.b] : [w.b, w.a];
    return { id: w.id, net: w.signal ?? (w.core === "S" ? "Shield" : ""), look: lookOf(w), wire: w, stops: from ? [{ pin: code(here).pin }, code(there)] : [{ pin: w.designator }] };
  });
  return from ? inOrder(all) : all;
}
const inOrder = (lines: WireLine[]) => lines.sort((p, q) => (p.stops[0].pin ?? "").localeCompare(q.stops[0].pin ?? "", undefined, { numeric: true }));

function missingLines(missing: readonly Missing[], from: string): WireLine[] {
  return missing.filter((m) => m.a.at === from || m.b.at === from).map((m) => {
    const [here, there] = m.a.at === from ? [m.a, m.b] : [m.b, m.a];
    return { id: m.id, net: unconnected(m.net) ? "" : m.net, look: lookOf(undefined), stops: [{ pin: pinText(here.cavity!) }, { place: designator(there.at), pin: pinText(there.cavity!) }] };
  });
}

/** Says which wires could not be made. */
export function sayRefused(refused: readonly string[], of: number) {
  if (!refused.length) return;
  toast.warning(of > 1 ? `${refused.length} of ${of} not wired` : refused[0], of > 1 ? { description: [...refused.slice(0, 5), ...(refused.length > 5 ? [`+${refused.length - 5}`] : [])].join("\n"), descriptionClassName: "whitespace-pre-line" } : undefined);
}

/** `Wire` for wires that are missing. */
export function WireThese({ document, pins, wanted, harness, onApply }: { document: SystemDocument; pins: LinkPins; wanted: readonly { link: string; pin: string }[]; harness?: string; onApply: (ops: Op[]) => void }) {
  return (
    <Button size="xs" variant="outline" onClick={() => {
      const { ops, refused } = wireEach(document, pins, wanted, harness);
      if (ops.length) onApply(ops);
      sayRefused(refused, wanted.length);
    }}>Wire</Button>
  );
}

export function EndWires({ document, pins, harness, end, wires, missing, canEdit, title = "Wires", onPick, onMissing, onApply }: {
  document: SystemDocument; pins: LinkPins; harness: string; /** The connector they are looked at from. */ end: string; wires: readonly ViewWire[]; missing: readonly Missing[];
  canEdit: boolean; title?: string; onPick: (wires: string[]) => void; /** Goes to a wire nobody has made. */ onMissing?: (wire: Missing) => void; onApply: (ops: Op[]) => void;
}) {
  const own = wires.filter((w) => w.a.at === end || w.b.at === end);
  const lines = inOrder([...wireLines(own, end), ...missingLines(missing, end)]);
  if (!lines.length) return null;
  const made = new Set(own.map((w) => w.id));
  return (
    <Section title={title} count={lines.length > own.length ? `${own.length} / ${lines.length}` : own.length} action={<SelectAll wires={own} onSelect={onPick} />}>
      <NetList label="Wires" lines={lines} onPick={(ids) => { const some = ids.filter((id) => made.has(id)); if (some.length) { onPick(some); return; } const open = missing.find((m) => m.id === ids[0]); if (open) onMissing?.(open); }}
        action={(some) => { const open = some.filter((l) => !l.wire); return canEdit && open.length ? <WireThese document={document} pins={pins} harness={harness} wanted={open.map((l) => missing.find((m) => m.id === l.id)!)} onApply={onApply} /> : null; }} />
    </Section>
  );
}
