import { useState } from "react";

import { DefinitionRows } from "@/components/workspace/library-component-chrome";
import { PairDialog } from "@/components/workspace/catalog-pair-dialog";
import { Button } from "@/components/ui/button";

import type { ViewConnection, ViewConnector } from "./api";

type Part = NonNullable<ViewConnector["part"]>;

/** A mate's pair data (D29): read here, edited in the catalog's pair dialog when the viewer can write the
 * catalog. `offer` opens the dialog for a mate whose parts are not paired yet; `onOffered` says it was closed. */
export function MatePair({ connection, a, b, canPair, offer = false, onOffered, onSaved }: {
  connection: ViewConnection; a: Part | null; b: Part | null; canPair: boolean; offer?: boolean;
  onOffered?: () => void; onSaved: () => void;
}) {
  const pair = connection.pair;
  const [asked, setAsked] = useState(false);
  const can = canPair && Boolean(a && b);
  // A mate just drawn between unpaired parts opens the dialog until it is closed once.
  const open = asked || (offer && can && !pair);
  const close = () => {
    setAsked(false);
    onOffered?.();
  };
  const gap = pair?.matedGapMm == null
    ? "—"
    : `${pair.matedGapMm} mm${pair.matedGapTolMm == null ? "" : ` ± ${pair.matedGapTolMm}`}`;
  return (
    <>
      <DefinitionRows rows={[
        { label: "Parts", value: a && b ? `${a.mpn} · ${b.mpn}` : "—" },
        { label: "Mated gap", value: gap },
        { label: "Key relation", value: pair?.keyRelation ?? "—" },
      ]} />
      {can ? (
        <Button variant="outline" size="xs" onClick={() => setAsked(true)}>{pair ? "Edit pair" : "Pair parts"}</Button>
      ) : null}
      {open && a && b ? (
        <PairDialog componentId={a.componentId}
          partner={{
            componentId: b.componentId, name: b.name ?? b.mpn, mpn: b.mpn, manufacturer: b.manufacturer ?? "",
            matedGapMm: pair?.matedGapMm ?? null, matedGapTolMm: pair?.matedGapTolMm ?? null,
            keyRelation: (pair?.keyRelation as "aligned" | "opposite" | "either" | null) ?? null,
            pinMap: pair?.pinMap ?? null,
          }}
          onClose={close} onSaved={onSaved} />
      ) : null}
    </>
  );
}
