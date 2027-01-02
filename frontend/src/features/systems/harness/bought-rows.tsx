/** What the panels say of a part that is bought with its wires. */
import { useEffect, useRef } from "react";

import type { Op, Pinout, PinoutWire, ViewCable, ViewEnd, ViewHarness } from "../api";
import { Fact, Section } from "../rail-parts";
import { PartField } from "./fields";
import { pinText } from "./model";
import { boughtOps, findPinout, onEnd, pinoutText } from "./pinout";
import { WireSwatch } from "./wire-table";

const swatch = ({ color, stripe }: PinoutWire) => ({ color: color ?? undefined, stripe: stripe ?? undefined });
export const colourText = ({ color, stripe }: PinoutWire) => [color, stripe].filter(Boolean).join("/");

const idOf = (item: { end: ViewEnd } | { cable: ViewCable }) => ("end" in item ? item.end : item.cable).id;

/** Its part, and the wires in it. */
export function BoughtPart({ harness, item, pinout, canEdit, onApply }: { harness: ViewHarness; item: { end: ViewEnd } | { cable: ViewCable }; pinout: Pinout | undefined; canEdit: boolean; onApply: (ops: Op[]) => void }) {
  const { part } = "end" in item ? item.end : item.cable;
  // The catalog takes a moment to answer. By then the harness may have changed, or another part been chosen.
  const now = useRef({ harness, item, onApply, choice: 0 });
  useEffect(() => { Object.assign(now.current, { harness, item, onApply }); });
  const choose = async (mpn: string | null) => {
    const choice = now.current.choice += 1;
    const chosen = { harness, item, onApply };
    const pinout = mpn ? await findPinout(mpn).catch(() => null) : null;
    if (choice !== now.current.choice) return;
    // Clicking something else saves what was typed: it is for what was shown then.
    const { current } = now;
    const still = current.harness.id === harness.id && idOf(current.item) === idOf(item);
    const on = still ? current : chosen;
    on.onApply(boughtOps(on.harness, on.item, mpn, pinout));
  };
  return (
    <>
      <PartField label="Part" missing="No part" value={part} offered={"end" in item ? item.end.proposedParts : []} disabled={!canEdit} onSave={(mpn) => void choose(mpn)} />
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
