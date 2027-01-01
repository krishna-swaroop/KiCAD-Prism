import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";

import type { ProposedWire, ViewHarness } from "../api";
import { endOf, endTitle, netAt, netsDiffer, pointKey, pointName } from "./model";

const BASIS: Record<ProposedWire["basis"], string> = { link: "Link", name: "Net name", number: "Pin number" };

/** The wires Prism would draw, to check before any is added. */
export function AutowireDialog({ harness, onOpenChange, onAdd }: {
  harness: ViewHarness; onOpenChange: (open: boolean) => void; onAdd: (wires: ProposedWire[]) => void;
}) {
  const key = (w: ProposedWire) => `${pointKey(w.a)}>${pointKey(w.b)}`;
  // A guess that joins two nets is for the author to make.
  const [left, setLeft] = useState<ReadonlySet<string>>(() => new Set(harness.proposed.filter((w) => w.basis === "number" && netsDiffer(harness, w.a, w.b)).map(key)));
  const chosen = harness.proposed.filter((w) => !left.has(key(w)));
  const flip = (keys: string[], on: boolean) => setLeft(new Set(on ? [...left].filter((k) => !keys.includes(k)) : [...left, ...keys]));
  const name = (w: ProposedWire["a"]) => { const end = endOf(harness, w.at); return end ? endTitle(end) : ""; };
  const nets = (w: ProposedWire) => (netsDiffer(harness, w.a, w.b) ? `${netAt(harness, w.a)} – ${netAt(harness, w.b)}` : w.signal ?? "");
  return (
    <Dialog open onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[100dvh] overflow-y-auto sm:max-w-3xl" aria-describedby={undefined}>
        <DialogHeader><DialogTitle>Autowire</DialogTitle></DialogHeader>
        <div className="max-h-[60vh] overflow-y-auto">
          {(["link", "name", "number"] as const).map((basis) => {
            const rows = harness.proposed.filter((w) => w.basis === basis);
            const keys = rows.map(key);
            const on = keys.filter((k) => !left.has(k)).length;
            return rows.length ? (
              <table key={basis} className="mb-3 w-full table-fixed text-xs" aria-label={BASIS[basis]}>
                <thead className="text-left">
                  <tr className="border-b [&>th]:py-1 [&>th]:font-medium">
                    <th className="w-8"><Checkbox aria-label={`All by ${BASIS[basis]}`} checked={on === rows.length ? true : on ? "indeterminate" : false} onCheckedChange={(v) => flip(keys, v === true)} /></th>
                    <th colSpan={3}>{`${BASIS[basis]} · ${rows.length}`}</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((w) => (
                    <tr key={key(w)} className="border-b last:border-b-0 [&>td]:py-0.5">
                      <td><Checkbox aria-label={`${pointName(w.a)} to ${pointName(w.b)}`} checked={!left.has(key(w))} onCheckedChange={(v) => flip([key(w)], v === true)} /></td>
                      <td className="truncate"><span className="font-mono">{pointName(w.a)}</span> <span className="text-muted-foreground">{name(w.a)}</span></td>
                      <td className="truncate"><span className="font-mono">{pointName(w.b)}</span> <span className="text-muted-foreground">{name(w.b)}</span></td>
                      <td className={basis !== "link" && netsDiffer(harness, w.a, w.b) ? "truncate text-warning-text" : "truncate"} title={nets(w)}>{nets(w)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : null;
          })}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button disabled={!chosen.length} onClick={() => { onAdd(chosen); onOpenChange(false); }}>{`Add ${chosen.length} ${chosen.length === 1 ? "wire" : "wires"}`}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
