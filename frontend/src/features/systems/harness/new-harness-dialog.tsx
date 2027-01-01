import { useState } from "react";
import { X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import { connectionName, freeName, type Op, type Stretch, type SystemDocument, type ViewOccurrence } from "../api";
import { ConnectorPick, linkOps } from "./connector-pick";
import { freeStretches, linkOf, stretchKey, stretchName } from "./stretches";

/** One harness: from links the Sheet has, from connectors picked here, or both. `ops` draw the links that are new. */
export function NewHarnessDialog({ document, occurrences, onOpenChange, onCreate }: {
  document: SystemDocument; occurrences: ViewOccurrence[]; onOpenChange: (open: boolean) => void; onCreate: (name: string, links: Stretch[], ops: Op[]) => void;
}) {
  const links = freeStretches(document);
  const [name, setName] = useState(() => freeName(`Harness ${(document.harnesses?.length ?? 0) + 1}`, (document.harnesses ?? []).map((h) => h.name)));
  const [picked, setPicked] = useState<string[]>(links.length === 1 ? [stretchKey(links[0])] : []);
  const [from, setFrom] = useState<string | null>(null);
  const [to, setTo] = useState<string[]>([]);
  const half = (from === null) !== (to.length === 0);
  const ready = name.trim().length > 0 && !half && (picked.length > 0 || to.length > 0);
  const create = () => {
    if (!ready) return;
    const made = from ? linkOps(document, from, to) : { ops: [], links: [] };
    onCreate(name.trim(), [...links.filter((s) => picked.includes(stretchKey(s))), ...made.links.filter((s) => !picked.includes(stretchKey(s)))], made.ops);
    onOpenChange(false);
  };
  return (
    <Dialog open onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[100dvh] overflow-y-auto" aria-describedby={undefined}>
        <DialogHeader><DialogTitle>New harness</DialogTitle></DialogHeader>
        <form id="new-harness" className="space-y-4" onSubmit={(event) => { event.preventDefault(); create(); }}>
          <div className="space-y-1.5">
            <Label htmlFor="harness-name">Name</Label>
            <Input id="harness-name" value={name} maxLength={120} onChange={(event) => setName(event.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label>From</Label>
            <ConnectorPick label="From" document={document} occurrences={occurrences} value={from} without={to} onPick={setFrom} />
          </div>
          <div className="space-y-1.5">
            <Label>To</Label>
            {to.map((key, i) => (
              <div key={key} className="flex items-center gap-1">
                <div className="min-w-0 flex-1">
                  <ConnectorPick label={`To ${i + 1}`} document={document} occurrences={occurrences} value={key}
                    without={[...(from ? [from] : []), ...to.filter((k) => k !== key)]} onPick={(next) => setTo(to.map((k) => (k === key ? next : k)))} />
                </div>
                <Button type="button" size="icon-sm" variant="ghost" title="Take out" aria-label={`Take out connector ${i + 1}`} onClick={() => setTo(to.filter((k) => k !== key))}><X /></Button>
              </div>
            ))}
            <ConnectorPick key={to.length} label="To" document={document} occurrences={occurrences} value={null} without={[...(from ? [from] : []), ...to]} onPick={(key) => setTo([...to, key])} />
          </div>
          {links.length ? (
            <fieldset className="space-y-1">
              <legend className="mb-1.5 text-xs font-medium">Links on the Sheet</legend>
              {links.map((s) => {
                const key = stretchKey(s);
                return (
                  <label key={key} className="flex items-center gap-2 rounded-md px-1 py-1 text-sm hover:bg-accent">
                    <Checkbox checked={picked.includes(key)} onCheckedChange={(on) => setPicked(on ? [...picked, key] : picked.filter((x) => x !== key))} />
                    <span className="font-mono text-xs">{connectionName(s.link)}</span>
                    <span className="min-w-0 truncate">{stretchName(document, linkOf(document, s.link), s)}</span>
                  </label>
                );
              })}
            </fieldset>
          ) : null}
        </form>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button type="submit" form="new-harness" disabled={!ready}>Create</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
