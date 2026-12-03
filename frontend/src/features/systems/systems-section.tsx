import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { Boxes, Plus } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { WorkspaceSectionHeading } from "@/components/workspace/workspace-section-heading";
import { invalidateServerState, useServerState } from "@/lib/server-state";
import type { FolderTreeItem } from "@/types/project";

import { createSystem, listSystems, type SystemSummary } from "./api";

export const SYSTEMS_KEY = ["systems", "list"] as const;

interface SystemsSectionProps {
  folderById: ReadonlyMap<string, FolderTreeItem>;
  canCreate: boolean;
}

function Count({ value, tone }: { value: number | undefined; tone: string }) {
  if (value === undefined) return <span className="text-muted-foreground">—</span>;
  return <span className={value > 0 ? tone : "text-muted-foreground"}>{value}</span>;
}

function folderPath(folderId: string | null, folderById: ReadonlyMap<string, FolderTreeItem>): string {
  const names: string[] = [];
  for (let id = folderId; id; id = folderById.get(id)?.parent_id ?? null) {
    const folder = folderById.get(id);
    if (!folder) break;
    names.unshift(folder.name);
  }
  return names.join(" / ");
}

/** Workspace → Systems: every visible system with its revision, findings and latest release. */
export function SystemsSection({ folderById, canCreate }: SystemsSectionProps) {
  const navigate = useNavigate();
  const { data, error } = useServerState(SYSTEMS_KEY, (signal) => listSystems(signal));
  const [creating, setCreating] = useState(false);
  const systems = data?.items ?? [];
  const byFolder = new Map<string, SystemSummary[]>();
  for (const system of systems) {
    const path = folderPath(system.folderId, folderById);
    byFolder.set(path, [...(byFolder.get(path) ?? []), system]);
  }
  const groups = [...byFolder.entries()].sort(([a], [b]) => a.localeCompare(b));

  return (
    <div className="flex h-full min-h-0 flex-col gap-4 overflow-y-auto p-6">
      <WorkspaceSectionHeading icon={Boxes} title="Systems" count={data ? systems.length : undefined}>
        {canCreate && (
          <Button size="sm" variant="outline" className="gap-1.5" onClick={() => setCreating(true)}>
            <Plus className="h-3.5 w-3.5" /> New system
          </Button>
        )}
      </WorkspaceSectionHeading>
      {error && !data ? <p className="text-sm text-destructive">{error.message}</p> : null}
      <div className="overflow-hidden rounded-xl border">
        <div className="grid grid-cols-[minmax(0,2fr)_5rem_5rem_5rem_minmax(0,1.5fr)] gap-x-3 border-b bg-muted/30 px-4 py-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          <div>Name</div>
          <div className="text-right">Revision</div>
          <div className="text-right">Errors</div>
          <div className="text-right">Warnings</div>
          <div>Latest release</div>
        </div>
        {data && systems.length === 0 ? (
          <div className="p-10 text-center text-sm text-muted-foreground">No systems</div>
        ) : null}
        {groups.map(([path, rows]) => (
          <div key={path}>
            {path ? <div className="border-b bg-muted/10 px-4 py-1.5 text-xs text-muted-foreground">{path}</div> : null}
            {rows.map((system) => (
              <button
                key={system.id}
                type="button"
                onClick={() => navigate(`/system/${encodeURIComponent(system.id)}`)}
                className="grid w-full grid-cols-[minmax(0,2fr)_5rem_5rem_5rem_minmax(0,1.5fr)] items-center gap-x-3 border-b px-4 py-2.5 text-left text-sm last:border-b-0 hover:bg-muted/40"
              >
                <span className="truncate font-medium">{system.name}</span>
                <span className="text-right tabular-nums text-muted-foreground">{system.revision}</span>
                <span className="text-right tabular-nums"><Count value={system.counts?.error} tone="text-destructive" /></span>
                <span className="text-right tabular-nums"><Count value={system.counts?.warning} tone="text-warning" /></span>
                <span className="truncate text-muted-foreground">
                  {system.latestRelease
                    ? `${system.latestRelease.number}${system.latestRelease.label ? ` · ${system.latestRelease.label}` : ""}`
                    : "—"}
                </span>
              </button>
            ))}
          </div>
        ))}
      </div>
      <NewSystemDialog open={creating} onOpenChange={setCreating} />
    </div>
  );
}

function NewSystemDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [failure, setFailure] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setFailure(null);
    try {
      const made = await createSystem(name.trim(), null);
      void invalidateServerState(SYSTEMS_KEY);
      onOpenChange(false);
      setName("");
      navigate(`/system/${encodeURIComponent(made.id)}`);
    } catch (caught) {
      setFailure(caught instanceof Error ? caught.message : String(caught));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-sm">
        <form onSubmit={(event) => void submit(event)} className="space-y-4">
          <DialogHeader>
            <DialogTitle>New system</DialogTitle>
          </DialogHeader>
          <Input autoFocus aria-label="Name" placeholder="Name" maxLength={120} value={name}
            onChange={(event) => setName(event.target.value)} />
          {failure ? <p className="text-sm text-destructive">{failure}</p> : null}
          <DialogFooter>
            <Button type="submit" disabled={busy || !name.trim()}>Create</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
