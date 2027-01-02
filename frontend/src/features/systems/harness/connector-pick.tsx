import { useMemo, useState } from "react";
import { ChevronDown } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

import { connectionName, nextId, usedIds, type ConnectionEnd, type Op, type SystemDocument, type Stretch, type ViewHarness, type ViewOccurrence } from "../api";
import { endName, nameOf, refusal } from "../sheet/rules";
import type { Option } from "./destinations";
import { PickList } from "./pick-list";
import { isCarried } from "./stretches";

const keyOf = (e: ConnectionEnd) => `${e.occ}/${e.conn}`;
const endFrom = (key: string): ConnectionEnd => { const at = key.indexOf("/"); return { occ: key.slice(0, at), conn: key.slice(at + 1) }; };

/** Every connector of the system by board; one that is mated says so. */
function connectorOptions(document: SystemDocument, occurrences: ViewOccurrence[], without: string[]): Option[] {
  const all = occurrences.flatMap((o) => o.connectors.map((c): Option => {
    const end = { occ: o.id, conn: c.name };
    const mated = refusal("link", end, null, { document, occurrences });
    const link = document.connections?.find((x) => x.kind === "link" && [x.a, x.b].some((e) => keyOf(e) === keyOf(end)));
    return { value: keyOf(end), code: c.name, group: nameOf(document, o.id), label: [`${c.pinCount} pins`, c.mpn].filter(Boolean).join(" · "), ...(mated ? { detail: "Mated", held: true } : link ? { detail: connectionName(link.id) } : {}) };
  }));
  return all.filter((o) => !without.includes(o.value));
}

/** A connector of any board, from a list that narrows as one types. */
export function ConnectorPick({ label, document, occurrences, value, without, onPick }: {
  label: string; document: SystemDocument; occurrences: ViewOccurrence[]; value: string | null; without: string[]; onPick: (key: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const button = (
    <Button type="button" variant="outline" className="w-full justify-between font-normal" aria-label={label} aria-haspopup="listbox" aria-expanded={open} onClick={() => setOpen(!open)}>
      <span className={cn("truncate", !value && "text-muted-foreground")}>{value ? endName(document, endFrom(value)) : "Connector"}</span><ChevronDown />
    </Button>
  );
  const options = useMemo(() => (open ? connectorOptions(document, occurrences, without) : []), [open, document, occurrences, without]);
  if (!open) return button;
  return (
    <PickList modal label={label} options={options} value={value ?? undefined} onClose={() => setOpen(false)} onPick={(key) => {
      const why = refusal("link", endFrom(key), null, { document, occurrences });
      if (why) { toast.warning(why); return; }
      setOpen(false);
      onPick(key);
    }}>{button}</PickList>
  );
}

/** Links between `from` and each of `to`: those the Sheet has and no harness carries, else new ones. */
export function linkOps(document: SystemDocument, from: string, to: string[]): { ops: Op[]; links: Stretch[] } {
  const used = usedIds(document);
  const ops: Op[] = [];
  const links = to.map((far): Stretch => {
    const known = document.connections?.find((c) => c.kind === "link" && !c.through?.length && !isCarried(document, c.id)
      && [keyOf(c.a), keyOf(c.b)].sort().join() === [from, far].sort().join());
    if (known) return { link: known.id };
    const id = nextId("l", used);
    used.add(id);
    ops.push({ op: "connect", id, kind: "link", a: endFrom(from), b: endFrom(far) });
    return { link: id };
  });
  return { ops, links };
}

/** Adds a connector to a harness, linked to one that is in it. */
export function AddConnectorDialog({ document, occurrences, harness, onOpenChange, onApply }: {
  document: SystemDocument; occurrences: ViewOccurrence[]; harness: ViewHarness; onOpenChange: (open: boolean) => void; onApply: (ops: Op[]) => void;
}) {
  const here = harness.ends.flatMap((e) => (e.occ && e.conn ? [`${e.occ}/${e.conn}`] : []));
  const [added, setAdded] = useState<string | null>(null);
  const [to, setTo] = useState<string | null>(here.length === 1 ? here[0] : null);
  const outside = occurrences.flatMap((o) => o.connectors.map((c) => `${o.id}/${c.name}`)).filter((key) => !here.includes(key));
  const ready = added !== null && to !== null;
  return (
    <Dialog open onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[100dvh] overflow-y-auto" aria-describedby={undefined}>
        <DialogHeader><DialogTitle>Add connector</DialogTitle></DialogHeader>
        <form id="add-connector" className="space-y-3" onSubmit={(event) => {
          event.preventDefault();
          if (!ready) return;
          const { ops, links } = linkOps(document, to, [added]);
          onApply([...ops, { op: "set-harness", id: harness.id, links: [...harness.links, ...links] }]);
          onOpenChange(false);
        }}>
          <div className="space-y-1.5"><Label>Connector</Label><ConnectorPick label="Connector" document={document} occurrences={occurrences} value={added} without={here} onPick={setAdded} /></div>
          <div className="space-y-1.5"><Label>Linked to</Label><ConnectorPick label="Linked to" document={document} occurrences={occurrences} value={to} without={outside} onPick={setTo} /></div>
        </form>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button type="submit" form="add-connector" disabled={!ready}>Add</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
