import { useState } from "react";
import { Loader2 } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useServerState } from "@/lib/server-state";

import { readSystemDiff, type SystemDiff, type SystemRelease } from "./api";

const IMPACT_VARIANT: Record<string, "destructive" | "warning" | "success"> = {
  breaking: "destructive",
  additive: "warning",
  none: "success",
};

function DiffSection({ title, count, children }: { title: string; count: number; children: React.ReactNode }) {
  if (count === 0) return null;
  return (
    <section className="space-y-1.5">
      <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        {`${title} · ${count}`}
      </h4>
      <div className="space-y-1 rounded border p-2 text-xs">{children}</div>
    </section>
  );
}

function DiffBody({ diff }: { diff: SystemDiff }) {
  const { summary, occurrences, connections, harnesses, nets, findings } = diff;
  const occCount = occurrences.added.length + occurrences.changed.length + occurrences.removed.length;
  const connCount = connections.added.length + connections.changed.length + connections.removed.length;
  const harCount = harnesses.added.length + harnesses.changed.length + harnesses.removed.length;
  const netCount = nets.added.length + nets.changed.length + nets.removed.length;
  const findCount = findings.opened.length + findings.resolved.length;
  const empty = occCount + connCount + harCount + netCount + findCount === 0;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2 rounded-md border bg-muted/30 p-2.5 text-xs">
        <span className="text-muted-foreground">Firmware impact:</span>
        <Badge variant={IMPACT_VARIANT[summary.firmwareImpact] ?? "outline"}>{summary.firmwareImpact}</Badge>
        <span className="ml-2 text-muted-foreground">EAIT re-ring-out:</span>
        <Badge variant="outline" className="tabular-nums">{`${summary.reRingOutCount} paths`}</Badge>
        {summary.reworkHarnesses.length > 0 ? (
          <span className="text-muted-foreground">
            {`Rework harnesses: ${summary.reworkHarnesses.join(", ")}`}
          </span>
        ) : null}
        <span className="ml-auto tabular-nums text-muted-foreground">
          {`Findings +${summary.findingsOpened} / -${summary.findingsResolved}`}
        </span>
      </div>

      {empty ? <p className="py-6 text-center text-xs text-muted-foreground">No differences between these snapshots.</p> : null}

      <DiffSection title="Occurrences" count={occCount}>
        {occurrences.added.map((o) => <div key={`a:${o.id}`} className="text-emerald-600 dark:text-emerald-400">{`+ ${o.name} (${o.kind})`}</div>)}
        {occurrences.changed.map((o) => <div key={`c:${o.id}`} className="text-amber-600 dark:text-amber-400">{`~ ${o.name} source changed`}</div>)}
        {occurrences.removed.map((o) => <div key={`r:${o.id}`} className="text-destructive">{`- ${o.name} (${o.kind})`}</div>)}
      </DiffSection>

      <DiffSection title="B2B Connections" count={connCount}>
        {connections.added.map((c) => <div key={`a:${c.id}`} className="font-mono text-emerald-600 dark:text-emerald-400">{`+ ${c.id}`}</div>)}
        {connections.changed.map((c) => (
          <div key={`c:${c.id}`} className="font-mono text-amber-600 dark:text-amber-400">
            {`~ ${c.id} (${c.pinsChangedCount ?? 0} pin changes)`}
          </div>
        ))}
        {connections.removed.map((c) => <div key={`r:${c.id}`} className="font-mono text-destructive">{`- ${c.id}`}</div>)}
      </DiffSection>

      <DiffSection title="Harnesses & Wires" count={harCount}>
        {harnesses.added.map((h) => <div key={`a:${h.id}`} className="text-emerald-600 dark:text-emerald-400">{`+ ${h.name} (${h.wires} wires)`}</div>)}
        {harnesses.changed.map((h) => (
          <div key={`c:${h.id}`} className="text-amber-600 dark:text-amber-400">
            {`~ ${h.name}: +${h.wiresAdded.length} / ~${h.wiresChanged.length} / -${h.wiresRemoved.length} wires, ${h.bomChanged.length} BOM changes`}
          </div>
        ))}
        {harnesses.removed.map((h) => <div key={`r:${h.id}`} className="text-destructive">{`- ${h.name}`}</div>)}
      </DiffSection>

      <DiffSection title="System Nets" count={netCount}>
        {nets.added.map((n) => <div key={`a:${n.id}`} className="font-mono text-emerald-600 dark:text-emerald-400">{`+ ${n.label}`}</div>)}
        {nets.changed.map((n) => (
          <div key={`c:${n.id}`} className="font-mono text-amber-600 dark:text-amber-400">
            {`~ ${n.labelTo} (+${n.addedMembers.length} / -${n.removedMembers.length} members)`}
          </div>
        ))}
        {nets.removed.map((n) => <div key={`r:${n.id}`} className="font-mono text-destructive">{`- ${n.label}`}</div>)}
      </DiffSection>

      <DiffSection title="Findings" count={findCount}>
        {findings.opened.map((f) => <div key={`o:${f.key}`} className="text-destructive">{`+ [${f.severity}] ${f.message}`}</div>)}
        {findings.resolved.map((f) => <div key={`r:${f.key}`} className="text-emerald-600 dark:text-emerald-400">{`- [${f.severity}] ${f.message}`}</div>)}
      </DiffSection>
    </div>
  );
}

interface SystemDiffDialogProps {
  systemId: string;
  initialBase: string;
  releases: SystemRelease[];
  onClose: () => void;
}

/** Structured release / revision diff dialog for EE, EAIT, and Firmware review. */
export function SystemDiffDialog({ systemId, initialBase, releases, onClose }: SystemDiffDialogProps) {
  const [base, setBase] = useState(initialBase);
  const [head, setHead] = useState("working");
  const diff = useServerState(
    ["systems", "diff", systemId, base, head],
    (signal) => readSystemDiff(systemId, base, head, signal),
    { keepPrevious: true },
  );
  const options = [
    { value: "working", label: "Working revision" },
    ...releases.map((r) => ({ value: String(r.number), label: `r${r.number}${r.label ? ` — ${r.label}` : ""}` })),
  ];
  return (
    <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent className="flex max-h-[85vh] max-w-2xl flex-col">
        <DialogHeader>
          <DialogTitle>Compare System Snapshots</DialogTitle>
        </DialogHeader>
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <label className="flex items-center gap-1.5">
            <span className="text-muted-foreground">Base</span>
            <select aria-label="Base snapshot" value={base} onChange={(e) => setBase(e.target.value)}
              className="rounded border bg-background px-2 py-1 text-xs">
              {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </label>
          <span className="text-muted-foreground">→</span>
          <label className="flex items-center gap-1.5">
            <span className="text-muted-foreground">Target</span>
            <select aria-label="Target snapshot" value={head} onChange={(e) => setHead(e.target.value)}
              className="rounded border bg-background px-2 py-1 text-xs">
              {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </label>
          {diff.loading ? <Loader2 className="h-3.5 w-3.5 animate-spin text-muted-foreground" /> : null}
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto pr-1">
          {diff.error ? <p className="text-xs text-destructive">{diff.error.message}</p> : null}
          {diff.data ? <DiffBody diff={diff.data} /> : null}
        </div>
      </DialogContent>
    </Dialog>
  );
}
