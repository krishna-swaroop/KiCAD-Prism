import type { DocumentHarness } from "../api";
import { WIRE_COLOURS } from "./geometry";
import { colourOption, gaugeOption } from "./rail-options";
import { GAUGES } from "./multi";
import { Choice, Field } from "./rail-fields";

type Op = Record<string, unknown>;

/** The value every one of `values` shares, else null (they differ or none is set). */
function shared(values: (string | null | undefined)[]): string | null {
  const first = values[0] ?? null;
  return values.every((v) => (v ?? null) === first) ? first : null;
}

/** Several wires at once: gauge, colour, stripe and type set on all of them in one batch. */
export function MultiWireFields({ harness, ids, canEdit, onApply }: {
  harness: DocumentHarness; ids: string[]; canEdit: boolean; onApply: (ops: Op[]) => Promise<boolean>;
}) {
  const wanted = new Set(ids);
  const wires = harness.wires.filter((w) => wanted.has(w.id));
  const all = (fields: (w: (typeof wires)[number]) => Op) =>
    void onApply(wires.map((w) => ({ harness: harness.id, op: "set-wire", id: w.id, ...fields(w) })));
  const base = shared(wires.map((w) => w.colour?.base));
  const stripe = shared(wires.map((w) => w.colour?.stripe));
  const awg = shared(wires.map((w) => (w.awg ? String(w.awg) : null)));
  return (
    <section className="space-y-2" aria-label="Selected wires">
      <Choice label="Gauge" value={awg} options={GAUGES.map(String)} render={gaugeOption} disabled={!canEdit}
        placeholder={harness.defaults?.awg ? String(harness.defaults.awg) : undefined}
        onChange={(v) => all(() => ({ awg: v === null ? null : Number(v) }))} />
      <Choice label="Colour" value={base} options={WIRE_COLOURS} render={colourOption} disabled={!canEdit}
        onChange={(v) => all((w) => ({ colour: v ? { base: v, ...(w.colour?.stripe ? { stripe: w.colour.stripe } : {}) } : null }))} />
      <Choice label="Stripe" value={stripe} options={WIRE_COLOURS} render={colourOption} disabled={!canEdit || wires.some((w) => !w.colour)}
        onChange={(v) => all((w) => ({ colour: { base: w.colour!.base, ...(v ? { stripe: v } : {}) } }))} />
      <Field label="Type" value={shared(wires.map((w) => w.type))} placeholder={harness.defaults?.type} disabled={!canEdit}
        onCommit={(type) => all(() => ({ type }))} />
    </section>
  );
}
