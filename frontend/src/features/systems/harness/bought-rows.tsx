/** What the panels say of a part that is bought with its wires. */
import type { Op, Pinout, PinoutWire, ViewCable, ViewEnd, ViewHarness } from "../api";
import { Fact, Section } from "../rail-parts";
import { PartField } from "./fields";
import { pinText } from "./model";
import { boughtOps, onEnd, pinoutText } from "./pinout";
import { WireSwatch } from "./wire-table";

const swatch = ({ color, stripe }: PinoutWire) => ({ color: color ?? undefined, stripe: stripe ?? undefined });
export const colourText = ({ color, stripe }: PinoutWire) => [color, stripe].filter(Boolean).join("/");

/** Its part, and the wires in it. */
export function BoughtPart({ harness, item, pinout, canEdit, onApply }: { harness: ViewHarness; item: { end: ViewEnd } | { cable: ViewCable }; pinout: Pinout | undefined; canEdit: boolean; onApply: (ops: Op[]) => void }) {
  const { part } = "end" in item ? item.end : item.cable;
  return (
    <>
      <PartField label="Part" missing="No part" value={part} offered={"end" in item ? item.end.proposedParts : []} disabled={!canEdit} onSave={(mpn) => void boughtOps(harness, item, mpn).then(onApply)} />
      {part ? <Fact label="Wires">{pinout ? pinoutText(pinout) : "No pinout in the catalog"}</Fact> : null}
    </>
  );
}

/** The wires of a pre-wired connector that the harness has no use for. */
export function UnusedWires({ harness, end }: { harness: ViewHarness; end: ViewEnd }) {
  if (!end.pinout) return null;
  const used = new Set(onEnd(harness, end, end.pinout).map(([, p]) => p));
  const unused = end.pinout.wires.filter((p) => !used.has(p));
  if (!unused.length) return null;
  return (
    <Section title="Not used" count={unused.length}>
      <ul className="text-xs">
        {unused.map((p) => (
          <li key={p.pin} className="flex min-h-7 items-center gap-2"><span className="w-8 shrink-0 truncate font-mono">{pinText(p.pin)}</span><WireSwatch wire={swatch(p)} /><span className="truncate capitalize text-muted-foreground">{colourText(p)}</span></li>
        ))}
      </ul>
    </Section>
  );
}
