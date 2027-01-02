import { useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";

import type { ProposedWire, ViewHarness } from "../api";
import { endOf, endTitle, netAt, netsDiffer, pointKey, pointName } from "./model";

const BASIS: Record<ProposedWire["basis"], string> = { link: "Link", name: "Net name", number: "Pin number" };
const keyOf = (w: ProposedWire) => `${pointKey(w.a)}>${pointKey(w.b)}`;

/** The wires Prism would draw, to check before any is added. */
export function AutowireDialog({ harness, onOpenChange, onAdd }: {
  harness: ViewHarness; onOpenChange: (open: boolean) => void; onAdd: (wires: ProposedWire[]) => void;
}) {
  const groups = useMemo(() => {
    const name = (at: string) => { const end = endOf(harness, at); return end ? endTitle(end) : ""; };
    const byBasis = { link: [], name: [], number: [] } as Record<ProposedWire["basis"], { w: ProposedWire; key: string; fromName: string; toName: string; differ: boolean; nets: string }[]>;
    for (const w of harness.proposed) {
      const differ = netsDiffer(harness, w.a, w.b);
      byBasis[w.basis].push({
        w, key: keyOf(w), fromName: name(w.a.at), toName: name(w.b.at), differ,
        nets: differ ? `${netAt(harness, w.a)} – ${netAt(harness, w.b)}` : w.signal ?? "",
      });
    }
    return byBasis;
  }, [harness]);
  // A guess that joins two nets is for the author to make.
  const [left, setLeft] = useState<ReadonlySet<string>>(() => {
    const out = new Set<string>();
    for (const r of groups.number) if (r.differ) out.add(r.key);
    return out;
  });
  const chosen = harness.proposed.filter((w) => !left.has(keyOf(w)));
  const flip = (keys: string[], on: boolean) => {
    const set = new Set(left);
    for (const k of keys) if (on) set.delete(k); else set.add(k);
    setLeft(set);
  };
  return (
    <Dialog open onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[100dvh] overflow-y-auto sm:max-w-3xl" aria-describedby={undefined}>
        <DialogHeader><DialogTitle>Autowire</DialogTitle></DialogHeader>
        <div className="max-h-[60vh] overflow-y-auto">
          {(["link", "name", "number"] as const).map((basis) => {
            const rows = groups[basis];
            const keys = rows.map((r) => r.key);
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
                  {rows.map(({ w, key: rowKey, fromName, toName, differ, nets }) => (
                    <tr key={rowKey} className="border-b last:border-b-0 [&>td]:py-0.5">
                      <td><Checkbox aria-label={`${pointName(w.a)} to ${pointName(w.b)}`} checked={!left.has(rowKey)} onCheckedChange={(v) => flip([rowKey], v === true)} /></td>
                      <td className="truncate"><span className="font-mono">{pointName(w.a)}</span> <span className="text-muted-foreground">{fromName}</span></td>
                      <td className="truncate"><span className="font-mono">{pointName(w.b)}</span> <span className="text-muted-foreground">{toName}</span></td>
                      <td className={basis !== "link" && differ ? "truncate text-warning-text" : "truncate"} title={nets}>{nets}</td>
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
