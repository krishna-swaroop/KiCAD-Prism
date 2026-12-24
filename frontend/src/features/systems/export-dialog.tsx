import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ApiHttpError } from "@/lib/api";
import { invalidateServerState } from "@/lib/server-state";

import { exportSystem, readable, readSystem, SYSTEMS_KEY, type SystemRecord, type ViewFinding } from "./api";

/** Freezes the working copy as the next revision. Open errors keep it from that, and each opens what it is about. */
export function ExportDialog({ record, errors, onShow, onOpenChange }: {
  record: SystemRecord; errors: ViewFinding[]; onShow: (items: string[]) => void; onOpenChange: (open: boolean) => void;
}) {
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
      const all: unknown[] = Array.isArray(blockers) ? blockers : [];
      const listed = errors.length > 0 && all.some(isErrors);
      setFailure(all.length ? all.filter((b) => !listed || !isErrors(b)).map(blockerText) : [error instanceof Error ? error.message : String(error)]);
    } finally {
      setBusy(false);
    }
  };
  return (
    <Dialog open onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-sm" aria-describedby={undefined}>
        <form onSubmit={(event) => void submit(event)} className="space-y-4">
          <DialogHeader><DialogTitle>{`Export revision ${next}`}</DialogTitle></DialogHeader>
          <div className="space-y-1.5">
            <Label htmlFor="revision-label">Label</Label>
            <Input autoFocus id="revision-label" maxLength={120} value={label} onChange={(event) => setLabel(event.target.value)} />
          </div>
          {failure.length ? (
            <ul role="alert" className="max-h-48 space-y-1 overflow-y-auto text-xs text-destructive-text">{failure.map((line) => <li key={line}>{line}</li>)}</ul>
          ) : null}
          {errors.length ? (
            <ul role="alert" className="max-h-48 overflow-y-auto text-xs">
              {errors.map((f) => (
                <li key={f.key}>
                  <Button type="button" variant="ghost" size="sm" disabled={!f.items.length} onClick={() => { onOpenChange(false); onShow(f.items); }}
                    className="h-auto w-full justify-start whitespace-normal px-2 py-1 text-left text-xs font-normal text-destructive-text">{readable(f)}</Button>
                </li>
              ))}
            </ul>
          ) : null}
          <DialogFooter><Button type="submit" disabled={busy}>Export</Button></DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

const isErrors = (blocker: unknown) => (blocker as { reason?: string } | null)?.reason === "errors";

function blockerText(blocker: unknown): string {
  if (typeof blocker === "string") return blocker;
  const { message, detail } = blocker as { message?: string; detail?: string };
  return message ?? detail ?? JSON.stringify(blocker);
}
