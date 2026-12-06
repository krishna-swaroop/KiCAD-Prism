import { useState } from "react";

import { CircleCheck, CircleX, Info, TriangleAlert } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

import type { ViewFinding } from "./api";

const SEVERITY_ICON = {
  error: [CircleX, "text-destructive"], warning: [TriangleAlert, "text-warning"], info: [Info, "text-primary"],
} as const;

function Mark({ finding }: { finding: ViewFinding }) {
  if (finding.accepted) {
    return <CircleCheck className="mt-px size-3.5 shrink-0 text-muted-foreground" aria-label="accepted" role="img">
      <title>{acceptedNote(finding.accepted)}</title>
    </CircleCheck>;
  }
  const [Icon, tone] = SEVERITY_ICON[finding.severity];
  return <Icon className={`mt-px size-3.5 shrink-0 ${tone}`} aria-label={finding.severity} role="img" />;
}

/** An accepted finding's note, as the view stores it. */
function acceptedNote(accepted: unknown): string {
  const note = (accepted as { note?: unknown } | null)?.note;
  return typeof note === "string" ? note : "";
}

/** The ops that accept a finding with a note, or reopen it. */
export function acceptFindingOps(key: string, note: string | null): Record<string, unknown>[] {
  return note === null ? [{ op: "unaccept-finding", key }] : [{ op: "accept-finding", key, note }];
}

export function NoteField({ onSubmit, onCancel }: { onSubmit: (note: string) => Promise<boolean>; onCancel: () => void }) {
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async () => {
    if (!note.trim() || busy) return;
    setBusy(true);
    let done = false;
    try {
      done = await onSubmit(note.trim());
    } finally {
      setBusy(false);
    }
    if (done) onCancel();
  };
  return (
    <div className="flex items-center gap-1 px-1 pb-1">
      <Input autoFocus value={note} placeholder="Note" aria-label="Note" className="h-7 text-xs"
        onChange={(event) => setNote(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter") void submit();
          if (event.key === "Escape") onCancel();
        }} />
      <Button size="xs" disabled={!note.trim() || busy} onClick={() => void submit()}>Accept</Button>
    </div>
  );
}

/** Findings with their severity; an editor accepts one with a note, reopens it, or applies its fix. */
export function FindingsList({ findings, canEdit = false, onSelect, onApply }: {
  findings: ViewFinding[]; canEdit?: boolean; onSelect?: (id: string) => void;
  onApply?: (ops: Record<string, unknown>[]) => Promise<boolean>;
}) {
  const [noting, setNoting] = useState<string | null>(null);
  if (findings.length === 0) return null;
  const editable = canEdit && onApply;
  return (
    <section className="space-y-1.5">
      <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Findings</h3>
      <ul className="-mx-1.5 space-y-0.5">
        {findings.map((finding) => {
          const accepted = Boolean(finding.accepted);
          const op = finding.action?.op;
          return (
            <li key={finding.key} className="rounded-md px-1.5 py-1 hover:bg-accent/50">
              <button type="button" disabled={!onSelect || !finding.items[0]} title={finding.message}
                onClick={() => finding.items[0] && onSelect?.(finding.items[0])}
                className="flex w-full min-w-0 items-start gap-2 text-left text-xs enabled:cursor-pointer">
                <Mark finding={finding} />
                <span className={`line-clamp-3 min-w-0 break-words ${accepted ? "text-muted-foreground" : ""}`}>{finding.message}</span>
              </button>
              {editable && noting !== finding.key ? (
                <div className="mt-1 flex gap-1 pl-5">
                  {op && !accepted ? <Button variant="outline" size="xs" onClick={() => void onApply([op])}>Apply</Button> : null}
                  {accepted ? (
                    <Button variant="ghost" size="xs" onClick={() => void onApply(acceptFindingOps(finding.key, null))}>Reopen</Button>
                  ) : (
                    <Button variant="ghost" size="xs" onClick={() => setNoting(finding.key)}>Accept</Button>
                  )}
                </div>
              ) : null}
              {editable && noting === finding.key ? (
                <div className="mt-1 pl-4">
                  <NoteField onSubmit={(note) => onApply(acceptFindingOps(finding.key, note))} onCancel={() => setNoting(null)} />
                </div>
              ) : null}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
