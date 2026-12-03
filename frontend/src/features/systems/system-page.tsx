import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, MousePointer2, Plus, Unplug } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { useHotkeys } from "@/hooks/use-hotkeys";
import { canManageProjects } from "@/lib/roles";
import { invalidateServerState, useServerState } from "@/lib/server-state";
import { cn } from "@/lib/utils";
import type { User } from "@/types/auth";

import { AddPalette } from "./add-palette";
import {
  applyOps, moveOps, newConnectionId, newOccurrenceId, placeOps, readSystem, readView, usedIds, type SystemAddable,
} from "./api";
import type { SheetPin } from "./sheet/geometry";
import { SystemProperties } from "./system-properties";
import { SystemSheet, type SheetTool } from "./system-sheet";
import { SYSTEMS_KEY } from "./systems-section";

function Count({ label, value, tone, onClick }: { label: string; value: number | undefined; tone?: string; onClick?: () => void }) {
  return (
    <button type="button" onClick={onClick} disabled={!onClick}
      className="flex items-baseline gap-1 text-xs text-muted-foreground enabled:hover:text-foreground">
      <span className={cn("tabular-nums font-medium text-foreground", value ? tone : undefined)}>{value ?? "—"}</span>
      {label}
    </button>
  );
}

const TOOLS: { tool: SheetTool; title: string; label: string; icon: typeof Plus; edits: boolean }[] = [
  { tool: "select", title: "Select (Esc)", label: "Select", icon: MousePointer2, edits: false },
  { tool: "mate", title: "Mate B2B (M)", label: "Mate", icon: Unplug, edits: true },
  { tool: "add", title: "Add (A)", label: "Add", icon: Plus, edits: true },
];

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
  const [tool, setTool] = useState<SheetTool>("select");
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [placing, setPlacing] = useState<SystemAddable | null>(null);
  const [findOpen, setFindOpen] = useState(false);
  const [fitRequest, setFitRequest] = useState(0);

  const pick = (next: SheetTool) => {
    if (next !== "select" && !canEdit) return;
    setTool(next);
    if (next !== "add") setPlacing(null);
    if (next === "add") setPaletteOpen(true);
  };

  /** Apply ops at the shown revision; true when they were stored. */
  const apply = async (ops: Record<string, unknown>[]): Promise<boolean> => {
    if (!record) return false;
    try {
      await applyOps(record.id, record.etag, ops);
      await Promise.all([invalidateServerState(["systems", "one", systemId]), invalidateServerState(SYSTEMS_KEY)]);
      return true;
    } catch (caught) {
      toast.error(caught instanceof Error ? caught.message : String(caught));
      await invalidateServerState(["systems", "one", systemId]);
      return false;
    }
  };

  const remove = () => {
    if (!record || !selected || !canEdit) return;
    if ((record.document.connections ?? []).some((c) => c.id === selected)) {
      void apply([{ op: "disconnect", id: selected }]).then((done) => done && setSelected(null));
    } else if ((record.document.occurrences ?? []).some((o) => o.id === selected)) {
      void apply([{ op: "remove-occurrence", id: selected }]).then((done) => done && setSelected(null));
    }
  };

  useHotkeys([
    { combo: "escape", handler: () => pick("select") },
    { combo: "m", handler: () => pick("mate") },
    { combo: "a", handler: () => pick("add") },
    { combo: "delete", handler: remove },
    { combo: "backspace", handler: remove },
    { combo: "home", handler: () => setFitRequest((n) => n + 1) },
    { combo: "mod+f", handler: () => setFindOpen(true) },
  ], { enabled: Boolean(record) });

  const place = async (at: { x: number; y: number }) => {
    if (!record || !placing) return;
    const id = newOccurrenceId(placing.name, usedIds(record.document));
    if (await apply(placeOps(placing, id, at))) {
      setSelected(id);
      pick("select");
    }
  };

  const mate = async (a: SheetPin, b: SheetPin) => {
    if (!record) return;
    const id = newConnectionId(usedIds(record.document));
    const op = { op: "connect", id, kind: "b2b", a: { occ: a.occ, conn: a.conn }, b: { occ: b.occ, conn: b.conn } };
    if (await apply([op])) setSelected(id);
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
          <Count label="errors" value={counts?.error} tone="text-destructive" onClick={() => setSelected(null)} />
          <Count label="warnings" value={counts?.warning} tone="text-warning" onClick={() => setSelected(null)} />
        </div>
      </header>
      {system.error && !record ? (
        <p className="p-6 text-sm text-destructive">{system.error.message}</p>
      ) : record ? (
        <div className="flex min-h-0 flex-1">
          <SystemSheet
            record={record}
            view={view.data}
            selected={selected}
            onSelect={setSelected}
            tool={tool}
            canEdit={canEdit}
            onPlace={placing ? (at) => void place(at) : null}
            onMove={(id, at) => void apply(moveOps({ [id]: at }))}
            onMate={(a, b) => void mate(a, b)}
            findOpen={findOpen}
            onFindOpenChange={setFindOpen}
            fitRequest={fitRequest}
          />
          <nav className="flex w-11 shrink-0 flex-col items-center gap-1 border-l bg-card py-2" aria-label="Tools">
            {TOOLS.map(({ tool: t, title, label, icon: Icon, edits }) => (
              <Button key={t} variant={tool === t ? "secondary" : "ghost"} size="icon-sm" title={title} aria-label={label}
                aria-pressed={tool === t} disabled={edits && !canEdit} onClick={() => pick(t)}>
                <Icon className="h-4 w-4" />
              </Button>
            ))}
          </nav>
          <SystemProperties system={record} view={view.data} selected={selected} onSelect={setSelected} />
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
