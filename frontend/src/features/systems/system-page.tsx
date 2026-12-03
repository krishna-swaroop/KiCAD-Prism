import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, MousePointer2, Plus } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { useHotkeys } from "@/hooks/use-hotkeys";
import { canManageProjects } from "@/lib/roles";
import { invalidateServerState, useServerState } from "@/lib/server-state";
import { cn } from "@/lib/utils";
import type { User } from "@/types/auth";

import { AddPalette } from "./add-palette";
import {
  applyOps, newOccurrenceId, placeOps, readSystem, readView, usedIds, type SystemAddable,
} from "./api";
import { SystemProperties } from "./system-properties";
import { SystemSheet } from "./system-sheet";
import { SYSTEMS_KEY } from "./systems-section";

type Tool = "select" | "add";

function Count({ label, value, tone }: { label: string; value: number | undefined; tone?: string }) {
  return (
    <span className="flex items-baseline gap-1 text-xs text-muted-foreground" title={label}>
      <span className={cn("tabular-nums font-medium text-foreground", value ? tone : undefined)}>{value ?? "—"}</span>
      {label}
    </span>
  );
}

/** A system's page (design note §10, D34): sheet | tools | properties. */
export function SystemPage({ user }: { user: User | null }) {
  const { systemId = "" } = useParams();
  const navigate = useNavigate();
  const canEdit = canManageProjects(user?.role);
  const system = useServerState(["systems", "one", systemId], (signal) => readSystem(systemId, signal));
  const record = system.data;
  const [retryMs, setRetryMs] = useState<number | null>(null);
  const view = useServerState(
    record ? ["systems", "view", systemId, record.revision] : null,
    (signal) => readView(systemId, signal),
    {
      keepPrevious: true,
      pollMs: retryMs ?? undefined,
      onData: (data) => setRetryMs(data.status === "pending" ? (data.retryAfterSeconds ?? 3) * 1000 : null),
    },
  );
  const [selected, setSelected] = useState<string | null>(null);
  const [tool, setTool] = useState<Tool>("select");
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [placing, setPlacing] = useState<SystemAddable | null>(null);

  const selectTool = () => {
    setTool("select");
    setPlacing(null);
  };
  const addTool = () => {
    if (!canEdit) return;
    setTool("add");
    setPaletteOpen(true);
  };
  useHotkeys([{ combo: "escape", handler: selectTool }, { combo: "a", handler: addTool }], { enabled: Boolean(record) });

  const place = async (at: { x: number; y: number }) => {
    if (!record || !placing) return;
    const id = newOccurrenceId(placing.name, usedIds(record.document));
    try {
      await applyOps(record.id, record.etag, placeOps(placing, id, at));
      setSelected(id);
      selectTool();
      await Promise.all([invalidateServerState(["systems", "one", systemId]), invalidateServerState(SYSTEMS_KEY)]);
    } catch (caught) {
      toast.error(caught instanceof Error ? caught.message : String(caught));
    }
  };

  const counts = view.data?.counts;
  return (
    <div className="h-app-viewport flex flex-col bg-background">
      <header className="flex min-h-12 items-center gap-3 border-b px-3 py-1.5 md:px-4">
        <Button variant="ghost" size="icon-sm" title="Back" aria-label="Back"
          onClick={() => navigate("/?section=systems")}>
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <h1 className="min-w-0 flex-1 truncate text-base font-semibold tracking-tight">
          {record?.name ?? ""}
          {record ? <span className="ml-2 text-xs font-normal text-muted-foreground">rev {record.revision}</span> : null}
        </h1>
        <div className="flex items-center gap-4">
          <Count label="occurrences" value={view.data?.occurrences.length} />
          <Count label="connections" value={view.data?.connections.length} />
          <Count label="errors" value={counts?.error} tone="text-destructive" />
          <Count label="warnings" value={counts?.warning} tone="text-warning" />
        </div>
      </header>
      {system.error && !record ? (
        <p className="p-6 text-sm text-destructive">{system.error.message}</p>
      ) : record ? (
        <div className="flex min-h-0 flex-1">
          <SystemSheet
            document={record.document}
            view={view.data}
            selected={selected}
            onSelect={setSelected}
            placing={placing !== null}
            onPlace={(at) => void place(at)}
          />
          <nav className="flex w-11 shrink-0 flex-col items-center gap-1 border-l bg-card py-2" aria-label="Tools">
            <Button variant={tool === "select" ? "secondary" : "ghost"} size="icon-sm" title="Select (Esc)"
              aria-label="Select" aria-pressed={tool === "select"} onClick={selectTool}>
              <MousePointer2 className="h-4 w-4" />
            </Button>
            <Button variant={tool === "add" ? "secondary" : "ghost"} size="icon-sm" title="Add (A)"
              aria-label="Add" aria-pressed={tool === "add"} disabled={!canEdit} onClick={addTool}>
              <Plus className="h-4 w-4" />
            </Button>
          </nav>
          <SystemProperties system={record} view={view.data} selected={selected} />
          <AddPalette
            open={paletteOpen}
            onOpenChange={(open) => {
              setPaletteOpen(open);
              if (!open && !placing) setTool("select");
            }}
            systemId={record.id}
            onPick={(item) => {
              setPlacing(item);
              setTool("add");
            }}
          />
        </div>
      ) : null}
    </div>
  );
}
