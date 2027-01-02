import { useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";

import { connectionName, readable, type ConnectorChange, type Source, type SystemChange } from "./api";

const SEVERITY_VARIANT = { error: "destructive", warning: "warning", info: "info" } as const;

/** A source's version, short: a commit's first 7, a package's or device's revision. */
function shortSource(source: Source): string {
  if (source.commit) return source.commit.slice(0, 7);
  return source.revision === undefined ? (source.revisionId ?? "—").slice(0, 8) : `revision ${source.revision}`;
}

function Heading({ children }: { children: React.ReactNode }) {
  return <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{children}</h4>;
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[6.5rem_minmax(0,1fr)] gap-2 py-0.5 text-xs">
      <span className="text-muted-foreground">{label}</span>
      <span className="min-w-0 break-words">{children}</span>
    </div>
  );
}

/** One newer version of one thing: a later one is another change. */
const versionOf = (c: SystemChange) => `${c.occurrence} ${JSON.stringify(c.to)}`;

function arrow(from: string | null, to: string | null): string {
  return `${from ?? "—"} → ${to ?? "—"}`;
}

/** A pin type as KiCad writes it, or null for none. */
const typeName = (type: string | null) => (type === "no_connect" ? "Do not connect" : type?.replaceAll("_", " ") || null);

function ConnectorDiff({ change }: { change: ConnectorChange }) {
  return (
    <div className="rounded-md border px-2 py-1.5">
      <div className="mb-1 text-xs font-medium">{change.name}</div>
      {change.pinsAdded.length > 0 ? <Row label="Pins added">{change.pinsAdded.join(", ")}</Row> : null}
      {change.pinsRemoved.length > 0 ? <Row label="Pins removed">{change.pinsRemoved.join(", ")}</Row> : null}
      {change.pinsRenamed.map((p) => <Row key={`r${p.pin}`} label={`Pin ${p.pin}`}>{arrow(p.from, p.to)}</Row>)}
      {change.netsChanged.map((p) => <Row key={`n${p.pin}`} label={`Net · ${p.pin}`}>{arrow(p.from, p.to)}</Row>)}
      {(change.pinTypesChanged ?? []).map((p) => <Row key={`t${p.pin}`} label={`Type · ${p.pin}`}>{arrow(typeName(p.from), typeName(p.to))}</Row>)}
      {(change.pinJoinsChanged ?? []).map((p) => <Row key={`j${p.pin}`} label={`Joined · ${p.pin}`}>{arrow(p.from, p.to)}</Row>)}
      {change.mpnChanged ? <Row label="Part">{arrow(change.mpnChanged.from, change.mpnChanged.to)}</Row> : null}
      {change.dnpChanged ? <Row label="Fitted">{arrow(change.dnpChanged.from ? "No" : "Yes", change.dnpChanged.to ? "No" : "Yes")}</Row> : null}
      {change.datumMoved ? <Row label="Position">Changed</Row> : null}
    </div>
  );
}

function ChangeItem({ change, canEdit, onAccept, onKeep, onSelect }: {
  change: SystemChange;
  canEdit: boolean;
  onAccept: () => void;
  onKeep: () => void;
  onSelect: (id: string) => void;
}) {
  const diff = change.interface;
  const { delta } = change;
  const counts = delta.counts;
  const ready = change.status === "ready";
  return (
    <article className="space-y-3 border-b pb-4 last:border-b-0" aria-label={change.name}>
      <header className="flex flex-wrap items-center gap-2">
        <button type="button" className="text-sm font-semibold hover:underline" onClick={() => onSelect(change.occurrence)}>
          {change.name}
        </button>
        <Badge variant="outline">{change.kind}</Badge>
        <span className="font-mono text-xs text-muted-foreground">
          {`${shortSource(change.from)} → ${shortSource(change.to)}`}
        </span>
        {!ready ? <Badge variant={change.status === "failed" ? "destructive" : "warning"}>{change.status}</Badge> : null}
      </header>
      {change.detail ? <p className="text-xs text-muted-foreground">{change.detail}</p> : null}

      {diff.connectorsAdded.length + diff.connectorsRemoved.length + diff.connectorsChanged.length > 0 ? (
        <section className="space-y-1.5">
          <Heading>Interface</Heading>
          {diff.connectorsAdded.length > 0 ? <Row label="Added">{diff.connectorsAdded.join(", ")}</Row> : null}
          {diff.connectorsRemoved.length > 0 ? <Row label="Removed">{diff.connectorsRemoved.join(", ")}</Row> : null}
          {diff.connectorsChanged.map((c) => <ConnectorDiff key={c.name} change={c} />)}
        </section>
      ) : null}

      {change.connections.length + change.exports.length + delta.connections.length > 0 ? (
        <section className="space-y-1.5">
          <Heading>Affected</Heading>
          {change.connections.length > 0 ? (
            <Row label="Connections">
              <span className="flex flex-wrap gap-1">
                {change.connections.map((id) => (
                  <button key={id} type="button" className="font-mono hover:underline" onClick={() => onSelect(id)}>{connectionName(id)}</button>
                ))}
              </span>
            </Row>
          ) : null}
          {change.exports.length > 0 ? <Row label="Exports">{change.exports.join(", ")}</Row> : null}
          {delta.connections.map((c) => <Row key={c.id} label={connectionName(c.id)}>{arrow(c.before, c.after)}</Row>)}
        </section>
      ) : null}

      <section className="space-y-1.5">
        <Heading>Findings</Heading>
        <Row label="Errors">{`${counts.before.error ?? 0} → ${counts.after.error ?? 0}`}</Row>
        <Row label="Warnings">{`${counts.before.warning ?? 0} → ${counts.after.warning ?? 0}`}</Row>
        {delta.findings.cleared.length > 0 ? <Row label="Cleared">{String(delta.findings.cleared.length)}</Row> : null}
        {delta.findings.raised.length > 0 ? (
          <ul className="space-y-1">
            {delta.findings.raised.map((f) => (
              <li key={f.key} className="flex items-start gap-2 text-xs">
                <Badge variant={SEVERITY_VARIANT[f.severity]} className="shrink-0">{f.severity}</Badge>
                <span className="min-w-0 break-words">{readable(f)}</span>
              </li>
            ))}
          </ul>
        ) : null}
      </section>

      <footer className="flex justify-end gap-2">
        <Button variant="ghost" size="sm" onClick={onKeep}>Not now</Button>
        <Button size="sm" disabled={!canEdit || !ready} onClick={onAccept}>Accept</Button>
      </footer>
    </article>
  );
}

interface ChangeReviewProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  changes: SystemChange[];
  canEdit: boolean;
  onAccept: (change: SystemChange) => void;
  onSelect: (id: string) => void;
}

/** Each newer source, what it changes and what that touches. Nothing changes until it is accepted. */
export function ChangeReview({ open, onOpenChange, changes, canEdit, onAccept, onSelect }: ChangeReviewProps) {
  // Not now changes nothing: the change leaves this list until the review is opened again.
  const [kept, setKept] = useState<ReadonlySet<string>>(new Set());
  // One accepted is gone at once, though the system takes a moment to say so.
  const [taken, setTaken] = useState<ReadonlySet<string>>(new Set());
  const waiting = changes.filter((c) => !taken.has(versionOf(c)));
  const shown = waiting.filter((c) => !kept.has(c.occurrence));
  const handleOpenChange = (next: boolean) => {
    if (!next) {
      setKept(new Set());
      setTaken(new Set());
    }
    onOpenChange(next);
  };
  return (
    <Sheet open={open} onOpenChange={handleOpenChange}>
      <SheetContent side="right" className="w-full gap-0 overflow-y-auto sm:max-w-lg" aria-describedby={undefined}>
        <SheetHeader className="border-b">
          <SheetTitle>{`Updates · ${waiting.length}`}</SheetTitle>
        </SheetHeader>
        <div className="space-y-4 p-4">
          {shown.length === 0 ? <p className="text-center text-sm text-muted-foreground">No changes</p> : null}
          {shown.map((change) => (
            <ChangeItem
              key={change.occurrence}
              change={change}
              canEdit={canEdit}
              onAccept={() => {
                setTaken(new Set([...taken, versionOf(change)]));
                onAccept(change);
                if (shown.length === 1) handleOpenChange(false);
              }}
              onKeep={() => setKept(new Set([...kept, change.occurrence]))}
              onSelect={(id) => {
                onSelect(id);
                handleOpenChange(false);
              }}
            />
          ))}
        </div>
      </SheetContent>
    </Sheet>
  );
}
