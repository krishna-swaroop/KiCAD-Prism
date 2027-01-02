import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { Boxes, Loader2, Plus } from "lucide-react";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { WorkspaceSectionHeading } from "@/components/workspace/workspace-section-heading";
import { formatDate } from "@/lib/format-date";
import { invalidateServerState, useServerState } from "@/lib/server-state";
import type { FolderTreeItem } from "@/types/project";

import { createSystem, listSystems, SYSTEMS_KEY, when, type SystemSummary } from "./api";

interface SystemsSectionProps {
  folderById: ReadonlyMap<string, FolderTreeItem>;
  canCreate: boolean;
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

/** Workspace → Systems: every system you can see, with its last exported revision. */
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
      {error && !data ? <Alert variant="destructive"><AlertDescription>{error.message}</AlertDescription></Alert> : null}
      <div className="shrink-0 overflow-hidden rounded-xl border">
        <div className="grid grid-cols-[minmax(0,1fr)_8rem] lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)_8rem] gap-x-3 border-b bg-muted/30 px-4 py-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          <div>Name</div>
          <div>Revision</div>
          <div className="max-lg:hidden">Changed by</div>
          <div className="max-lg:hidden">Changed</div>
        </div>
        {!data && !error ? <div className="flex justify-center p-10 text-muted-foreground"><Loader2 className="size-5 animate-spin" aria-label="Loading" /></div> : null}
        {data && systems.length === 0 ? (
          <div className="flex flex-col items-center gap-2 p-10 text-sm text-muted-foreground"><Boxes className="size-6" aria-hidden />No systems</div>
        ) : null}
        {groups.map(([path, rows]) => (
          <div key={path}>
            {path ? <div className="border-b bg-muted/10 px-4 py-1.5 text-xs text-muted-foreground">{path}</div> : null}
            {rows.map((system) => (
              <button
                key={system.id}
                type="button"
                onClick={() => navigate(`/system/${encodeURIComponent(system.id)}`)}
                className="grid w-full grid-cols-[minmax(0,1fr)_8rem] lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)_8rem] items-center gap-x-3 border-b px-4 py-2.5 text-left text-sm last:border-b-0 hover:bg-muted/40"
              >
                <span className="truncate font-medium">{system.name}</span>
                <span className="flex min-w-0 items-center gap-2">
                  <span className="truncate">
                    {system.latestRevision ? [system.latestRevision.number, system.latestRevision.label].filter(Boolean).join(" · ") : "Not exported"}
                  </span>
                  {system.latestRevision && system.unexportedChanges ? <Badge variant="outline">Edited</Badge> : null}
                </span>
                <span className="truncate text-muted-foreground max-lg:hidden">{system.updatedBy}</span>
                <span className="text-muted-foreground max-lg:hidden" title={when(system.updatedAt)}>{formatDate(system.updatedAt)}</span>
              </button>
            ))}
          </div>
        ))}
      </div>
      <NewSystemDialog folderById={folderById} open={creating} onOpenChange={setCreating} />
    </div>
  );
}

/** No folder: whoever can use Prism sees the system. */
const ANYONE = "none";

function NewSystemDialog({ folderById, open, onOpenChange }: { folderById: ReadonlyMap<string, FolderTreeItem>; open: boolean; onOpenChange: (open: boolean) => void }) {
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [folder, setFolder] = useState(ANYONE);
  const folders = [...folderById.keys()].map((id) => ({ id, path: folderPath(id, folderById) })).sort((a, b) => a.path.localeCompare(b.path));
  const [failure, setFailure] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setFailure(null);
    try {
      const made = await createSystem(name.trim(), folder === ANYONE ? null : folder);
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
          <div className="space-y-1.5">
          <Label htmlFor="system-name">Name</Label>
          <Input autoFocus id="system-name" maxLength={120} value={name} onChange={(event) => setName(event.target.value)} />
          </div>
          {folders.length ? (
            <Select value={folder} onValueChange={setFolder}>
              <SelectTrigger className="w-full" aria-label="Folder"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value={ANYONE}>No folder, everyone can see it</SelectItem>
                {folders.map((f) => <SelectItem key={f.id} value={f.id}>{f.path}</SelectItem>)}
              </SelectContent>
            </Select>
          ) : null}
          {failure ? <p className="text-sm text-destructive-text">{failure}</p> : null}
          <DialogFooter>
            <Button type="submit" disabled={busy || !name.trim()}>Create</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
