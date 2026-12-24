import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { ApiHttpError } from "@/lib/api";
import { invalidateServerState } from "@/lib/server-state";

import { exportSystem, readSystem, SYSTEMS_KEY, type SystemRecord } from "./api";

/** Freezes the working copy as the next revision. */
export function ExportDialog({ record, onOpenChange }: { record: SystemRecord; onOpenChange: (open: boolean) => void }) {
  const [label, setLabel] = useState("");
  const [failure, setFailure] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const next = (record.latestRevision?.number ?? 0) + 1;
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setFailure([]);
    try {
      const made = await exportSystem(record.id, record.etag, label.trim());
      toast.success(made.created ? `Exported revision ${made.number}` : `Nothing changed since revision ${made.number}`);
      onOpenChange(false);
      void invalidateServerState(["systems", "one", record.id]);
      void invalidateServerState(["systems", "revisions", record.id]);
      void invalidateServerState(SYSTEMS_KEY);
    } catch (error) {
      const blockers = error instanceof ApiHttpError ? error.payload.blockers : undefined;
      // Read again at once: the next press exports what is there now.
      if (error instanceof ApiHttpError && error.status === 412) {
        const now = await readSystem(record.id).catch(() => null);
        void invalidateServerState(["systems", "one", record.id]);
        setFailure([`${now?.updatedBy ?? "Someone else"} has just changed the system`]);
        return;
      }
      setFailure(Array.isArray(blockers) && blockers.length ? blockers.map(blockerText) : [error instanceof Error ? error.message : String(error)]);
    } finally {
      setBusy(false);
    }
  };
  return (
    <Dialog open onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-sm" aria-describedby={undefined}>
        <form onSubmit={(event) => void submit(event)} className="space-y-4">
          <DialogHeader><DialogTitle>{`Export revision ${next}`}</DialogTitle></DialogHeader>
          <Input autoFocus aria-label="Label" placeholder="Label" maxLength={120} value={label} onChange={(event) => setLabel(event.target.value)} />
          {failure.length ? (
            <ul role="alert" className="max-h-48 space-y-1 overflow-y-auto text-xs text-destructive-text">{failure.map((line) => <li key={line}>{line}</li>)}</ul>
          ) : null}
          <DialogFooter><Button type="submit" disabled={busy}>Export</Button></DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function blockerText(blocker: unknown): string {
  if (typeof blocker === "string") return blocker;
  const { message, detail } = blocker as { message?: string; detail?: string };
  return message ?? detail ?? JSON.stringify(blocker);
}
