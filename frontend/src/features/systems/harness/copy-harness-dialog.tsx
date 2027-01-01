import { useState } from "react";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import { freeName, type DocumentHarness, type Op, type SystemDocument, type ViewOccurrence } from "../api";
import { NetsTable } from "../pin-nets";
import { endName } from "../sheet/rules";
import { ConnectorPick } from "./connector-pick";
import { copyOps, endsToPlace, otherNets } from "./copy";
import { designator } from "./model";

/** Where each connector of a harness goes in its copy. */
export function CopyHarnessDialog({ document, occurrences, harness, onOpenChange, onCopy }: {
  document: SystemDocument; occurrences: ViewOccurrence[]; harness: DocumentHarness; onOpenChange: (open: boolean) => void; /** `left` are the wires with no pin to go on. */ onCopy: (id: string, ops: Op[], left: string[]) => void;
}) {
  const ends = endsToPlace(harness);
  const [name, setName] = useState(() => freeName(harness.name.slice(0, 115).trim(), (document.harnesses ?? []).map((h) => h.name)));
  const [to, setTo] = useState<ReadonlyMap<string, string>>(new Map());
  const ready = name.trim().length > 0 && ends.every((e) => to.has(e.id));
  const made = ready ? copyOps(document, occurrences, harness, name.trim(), to) : null;
  const error = made && "error" in made ? made.error : null;
  return (
    <Dialog open onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[100dvh] overflow-y-auto" aria-describedby={undefined}>
        <DialogHeader><DialogTitle>{`Copy ${harness.name}`}</DialogTitle></DialogHeader>
        <form id="copy-harness" className="space-y-4" onSubmit={(event) => {
          event.preventDefault();
          if (!made || "error" in made) return;
          onOpenChange(false);
          onCopy(made.id, made.ops, made.left);
        }}>
          <div className="space-y-1.5">
            <Label htmlFor="copy-name">Name</Label>
            <Input id="copy-name" value={name} maxLength={120} onChange={(event) => setName(event.target.value)} />
          </div>
          {ends.map((e) => {
            const was = endName(document, { occ: e.occ!, conn: e.conn! });
            const key = to.get(e.id);
            const other = key ? otherNets(occurrences, harness, e, key) : [];
            return (
              <div key={e.id} className="space-y-1.5">
                <Label>{designator(e.id)} <span className="font-normal text-muted-foreground">{`in place of ${was}`}</span></Label>
                <ConnectorPick label={`In place of ${was}`} document={document} occurrences={occurrences} value={key ?? null}
                  without={[...to].flatMap(([id, taken]) => (id === e.id ? [] : [taken]))} onPick={(next) => setTo(new Map(to).set(e.id, next))} />
                {other.length ? (
                  <>
                    <p className="text-xs text-warning-text">{other.length === 1 ? "1 pin is on another net" : `${other.length} pins are on other nets`}</p>
                    <NetsTable className="max-h-36" heads={[was, endName(document, { occ: key!.slice(0, key!.indexOf("/")), conn: key!.slice(key!.indexOf("/") + 1) })]} rows={other} />
                  </>
                ) : null}
              </div>
            );
          })}
          {error ? <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert> : null}
        </form>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button type="submit" form="copy-harness" disabled={!made || error !== null}>Copy</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
