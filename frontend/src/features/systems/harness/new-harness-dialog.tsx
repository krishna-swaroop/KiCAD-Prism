import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import { connectionName, freeName, type SystemDocument } from "../api";
import { endName } from "../sheet/rules";

/** The links no harness carries yet. */
export const freeLinks = (document: SystemDocument) => (document.connections ?? [])
  .filter((c) => c.kind === "link" && !document.harnesses?.some((h) => h.links.includes(c.id)));

/** One harness from one or more links. */
export function NewHarnessDialog({ document, onOpenChange, onCreate }: {
  document: SystemDocument; onOpenChange: (open: boolean) => void; onCreate: (name: string, links: string[]) => void;
}) {
  const links = freeLinks(document);
  const [name, setName] = useState(() => freeName(`Harness ${(document.harnesses?.length ?? 0) + 1}`, (document.harnesses ?? []).map((h) => h.name)));
  const [picked, setPicked] = useState<string[]>(links.length === 1 ? [links[0].id] : []);
  const ready = name.trim().length > 0 && picked.length > 0;
  return (
    <Dialog open onOpenChange={onOpenChange}>
      <DialogContent aria-describedby={undefined}>
        <DialogHeader><DialogTitle>New harness</DialogTitle></DialogHeader>
        <form id="new-harness" className="space-y-3" onSubmit={(event) => { event.preventDefault(); if (ready) { onCreate(name.trim(), picked); onOpenChange(false); } }}>
          <div className="space-y-1.5">
            <Label htmlFor="harness-name">Name</Label>
            <Input id="harness-name" value={name} maxLength={120} onChange={(event) => setName(event.target.value)} />
          </div>
          <fieldset className="space-y-1">
            <legend className="mb-1.5 text-xs font-medium">Links</legend>
            {links.map((l) => (
              <label key={l.id} className="flex items-center gap-2 rounded px-1.5 py-1 text-xs hover:bg-accent">
                <Checkbox checked={picked.includes(l.id)} onCheckedChange={(on) => setPicked(on ? [...picked, l.id] : picked.filter((x) => x !== l.id))} />
                <span className="w-8 font-mono">{connectionName(l.id)}</span>
                <span className="min-w-0 truncate">{`${endName(document, l.a)} – ${endName(document, l.b)}`}</span>
              </label>
            ))}
          </fieldset>
        </form>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button type="submit" form="new-harness" disabled={!ready}>Create</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
