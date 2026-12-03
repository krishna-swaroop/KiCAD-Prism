import { useState, type FormEvent } from "react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { ApiHttpError } from "@/lib/api";

import { makeRelease, type ReleaseBlocker, type SystemRecord, type SystemRelease, type SystemView } from "./api";

interface ReleaseDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  system: SystemRecord;
  view: SystemView | undefined;
  onReleased: (release: SystemRelease) => void;
}

/** Release (design note §8): a label, and the unaccepted errors that block it. */
export function ReleaseDialog({ open, onOpenChange, system, view, onReleased }: ReleaseDialogProps) {
  const [label, setLabel] = useState("");
  const [busy, setBusy] = useState(false);
  const [refused, setRefused] = useState<{ blockers: ReleaseBlocker[]; message: string } | null>(null);
  const errors = (view?.findings ?? []).filter((f) => f.severity === "error" && !f.accepted);
  const pending = view?.status === "pending";
  const blocked = errors.length > 0 || pending || !view;

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setRefused(null);
    try {
      const release = await makeRelease(system.id, system.etag, label.trim());
      setLabel("");
      onOpenChange(false);
      onReleased(release);
    } catch (caught) {
      const blockers = caught instanceof ApiHttpError && Array.isArray(caught.payload.blockers)
        ? (caught.payload.blockers as ReleaseBlocker[])
        : [];
      setRefused({ blockers, message: caught instanceof Error ? caught.message : String(caught) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(next) => {
      if (!next) setRefused(null);
      onOpenChange(next);
    }}>
      <DialogContent className="sm:max-w-md" aria-describedby={undefined}>
        <form onSubmit={(event) => void submit(event)} className="space-y-4">
          <DialogHeader>
            <DialogTitle>{`Release ${system.name} · rev ${system.revision}`}</DialogTitle>
          </DialogHeader>
          <Input autoFocus aria-label="Label" placeholder="Label" maxLength={200} value={label}
            onChange={(event) => setLabel(event.target.value)} />
          {pending ? (
            <div className="rounded-md border border-warning/40 bg-warning/10 px-3 py-2 text-xs text-warning">Boards pending</div>
          ) : null}
          {errors.length > 0 ? (
            <div className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2" aria-label="Blocking errors">
              <div className="mb-1 text-xs font-semibold text-destructive">{`${errors.length} unaccepted error${errors.length === 1 ? "" : "s"}`}</div>
              <ul className="max-h-48 space-y-0.5 overflow-y-auto text-xs">
                {errors.map((f) => <li key={f.key}>{f.message}</li>)}
              </ul>
            </div>
          ) : null}
          {refused ? (
            <div className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive" role="alert">
              {refused.blockers.length > 0
                ? <ul className="space-y-0.5">{refused.blockers.map((b) => <li key={b.reason}>{b.detail}</li>)}</ul>
                : refused.message}
            </div>
          ) : null}
          <DialogFooter>
            <Button type="submit" disabled={busy || blocked}>Release</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
