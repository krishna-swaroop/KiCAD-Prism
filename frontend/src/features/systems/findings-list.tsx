import { useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

import type { ViewFinding } from "./api";

const SEVERITY_VARIANT = { error: "destructive", warning: "warning", info: "info" } as const;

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
      <ul className="space-y-0.5">
        {findings.map((finding) => {
          const accepted = Boolean(finding.accepted);
          const op = finding.action?.op;
          return (
            <li key={finding.key}>
              <div className="flex items-start gap-1">
                <button type="button" disabled={!onSelect || !finding.items[0]}
                  onClick={() => finding.items[0] && onSelect?.(finding.items[0])}
                  className="flex min-w-0 flex-1 items-start gap-2 rounded px-1 py-1 text-left text-xs enabled:hover:bg-accent">
                  {accepted ? (
                    <Badge variant="outline" className="shrink-0" title={acceptedNote(finding.accepted)}>accepted</Badge>
                  ) : (
                    <Badge variant={SEVERITY_VARIANT[finding.severity]} className="shrink-0">{finding.severity}</Badge>
                  )}
                  <span className={accepted ? "min-w-0 break-words text-muted-foreground" : "min-w-0 break-words"}>
                    {finding.message}
                  </span>
                </button>
                {editable && op && !accepted ? (
                  <Button variant="outline" size="xs" className="mt-0.5" onClick={() => void onApply([op])}>Apply</Button>
                ) : null}
                {editable && accepted ? (
                  <Button variant="ghost" size="xs" className="mt-0.5"
                    onClick={() => void onApply(acceptFindingOps(finding.key, null))}>Reopen</Button>
                ) : null}
                {editable && !accepted && noting !== finding.key ? (
                  <Button variant="ghost" size="xs" className="mt-0.5" onClick={() => setNoting(finding.key)}>Accept</Button>
                ) : null}
              </div>
              {editable && noting === finding.key ? (
                <NoteField onSubmit={(note) => onApply(acceptFindingOps(finding.key, note))} onCancel={() => setNoting(null)} />
              ) : null}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
