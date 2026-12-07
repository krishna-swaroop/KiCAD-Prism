/** Autowire two ports: the wires it would add, each marked by name or by pin number, added on Apply. */
import { Loader2 } from "lucide-react";
import { useEffect, useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { isAbortError } from "@/lib/jobs";

import { previewOps, type DocumentHarness, type SystemRecord, type ViewHarness } from "../api";
import { proposedWires, type ProposedWire } from "./autowire";

type Op = Record<string, unknown>;

export function AutowireDialog({ record, harness, shown, pair, onApply, onClose }: {
  record: SystemRecord; harness: DocumentHarness; shown: ViewHarness; pair: [string, string];
  onApply: (ops: Op[]) => Promise<boolean>; onClose: () => void;
}) {
  const [from, to] = pair;
  const [wires, setWires] = useState<ProposedWire[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    const abort = new AbortController();
    const op = (fallback: string): Op => ({ op: "autowire", harness: harness.id, from, to, fallback });
    // The names-only run may find nothing while the full one does: that refusal just means no name pairs.
    const byName = previewOps(record.id, record.etag, [op("none")], abort.signal).catch((caught: unknown) => {
      if (isAbortError(caught)) throw caught;
      return null;
    });
    Promise.all([previewOps(record.id, record.etag, [op("number")], abort.signal), byName])
      .then(([full, named]) => setWires(proposedWires(harness, shown, full, named)))
      .catch((caught: unknown) => {
        if (!isAbortError(caught)) setError(caught instanceof Error ? caught.message : String(caught));
      });
    return () => abort.abort();
  }, [record.id, record.etag, harness, shown, from, to]);

  const apply = async () => {
    if (await onApply([{ op: "autowire", harness: harness.id, from, to, fallback: "number" }])) onClose();
  };
  return (
    <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent className="max-w-lg">
        <DialogHeader><DialogTitle>{`Autowire ${from} ↔ ${to}`}</DialogTitle></DialogHeader>
        {error ? <p className="text-sm text-destructive">{error}</p> : null}
        {!wires && !error ? (
          <div className="flex items-center gap-2 py-6 text-xs text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" />
            Computing matching wires…
          </div>
        ) : null}
        {wires ? (
          <div className="max-h-72 overflow-y-auto">
            <table className="w-full text-xs" aria-label="Proposed wires">
              <thead className="sticky top-0 bg-background text-left text-muted-foreground">
                <tr><th className="font-medium">{from}</th><th className="font-medium">{to}</th><th className="w-20 font-medium" /></tr>
              </thead>
              <tbody className="divide-y">
                {wires.map((w) => (
                  <tr key={w.id}>
                    <td className="py-1 font-mono">{w.a}<span className="ml-1.5 text-muted-foreground">{w.aLabel}</span></td>
                    <td className="py-1 font-mono">{w.b}<span className="ml-1.5 text-muted-foreground">{w.bLabel}</span></td>
                    <td className="py-1 text-right">
                      <Badge variant={w.by === "number" ? "outline" : "secondary"} className={w.by === "number" ? "text-warning" : undefined}>
                        {w.by === "number" ? "by number" : "by name"}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}
        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button disabled={!wires?.length} onClick={() => void apply()}>{`Add ${wires?.length ?? 0} wires`}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
