import { useCallback, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft, ArrowRightFromLine, Brackets, Cable, CheckCheck, GitPullRequestArrow, MousePointer2, Plus, Tag, UnfoldVertical,
  Unplug, X,
} from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { useHotkeys } from "@/hooks/use-hotkeys";
import { canManageProjects, canWriteCatalog } from "@/lib/roles";
import { invalidateServerState, useServerState } from "@/lib/server-state";
import { cn } from "@/lib/utils";
import type { User } from "@/types/auth";

import { AddPalette } from "./add-palette";
import { ChangeReview } from "./change-review";
import {
  applyOps, listReleases, moveOps, newConnectionId, newOccurrenceId, nextId, placeOps, readChanges, readSystem, readView,
  unfoldOps, usedIds, type ConnectionEnd, type SystemAddable,
} from "./api";
import { HarnessEditor } from "./harness/harness-editor";
import { newHarnessOps } from "./harness/ops";
import { ReleaseDialog } from "./release-dialog";
import type { SheetPin } from "./sheet/geometry";
import { SystemProperties } from "./system-properties";
import { SystemReleases } from "./system-releases";
import { SystemSheet, type SheetTool } from "./system-sheet";
import { SYSTEMS_KEY } from "./systems-section";
import { useIcdDownload } from "./use-icd-download";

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
  { tool: "harness", title: "Harness (W)", label: "Harness", icon: Cable, edits: true },
  { tool: "unfold", title: "Unfold (U)", label: "Unfold", icon: UnfoldVertical, edits: true },
  { tool: "group", title: "Group (G)", label: "Group", icon: Brackets, edits: true },
  { tool: "export", title: "Export (H)", label: "Export", icon: ArrowRightFromLine, edits: true },
  { tool: "add", title: "Add (A)", label: "Add", icon: Plus, edits: true },
];

/** A system's page (design note §10, D34): sheet | tools | properties. */
export function SystemPage({ user }: { user: User | null }) {
  const { systemId = "" } = useParams();
  const navigate = useNavigate();
  const canEdit = canManageProjects(user?.role);
  const canPair = canWriteCatalog(user?.role);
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
  const changes = useServerState(
    record ? ["systems", "changes", systemId, record.revision] : null,
    (signal) => readChanges(systemId, signal),
    { keepPrevious: true },
  );
  const releases = useServerState(["systems", "releases", systemId], (signal) => listReleases(systemId, signal));
  const icd = useIcdDownload(record ?? { id: systemId, name: "", revision: 0, etag: "" });
  const [reviewOpen, setReviewOpen] = useState(false);
  const [releaseOpen, setReleaseOpen] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const [tool, setTool] = useState<SheetTool>("select");
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [placing, setPlacing] = useState<SystemAddable | null>(null);
  const [findOpen, setFindOpen] = useState(false);
  const [fitRequest, setFitRequest] = useState(0);
  const [drawn, setDrawn] = useState<string | null>(null);
  const clearDrawn = useCallback(() => setDrawn(null), []);
  // Harness tabs beside the sheet (PHASE2-DESIGN §6); `tab` null is the sheet.
  const [tabs, setTabs] = useState<string[]>([]);
  const [tab, setTab] = useState<string | null>(null);
  const harnesses = record?.document.harnesses ?? [];
  const openTabs = tabs.filter((id) => harnesses.some((h) => h.id === id));
  const activeTab = tab && openTabs.includes(tab) ? tab : null;
  const openHarness = (id: string) => {
    setTabs((current) => (current.includes(id) ? current : [...current, id]));
    setTab(id);
    setSelected(id);
  };
  const closeTab = (id: string) => {
    setTabs((current) => current.filter((t) => t !== id));
    if (tab === id) setTab(null);
  };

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
    if (harnesses.some((h) => h.id === selected)) {
      void apply([{ op: "remove-harness", harness: selected }]).then((done) => done && setSelected(null));
      return;
    }
    if ((record.document.connections ?? []).some((c) => c.id === selected)) {
      void apply([{ op: "disconnect", id: selected }]).then((done) => done && setSelected(null));
    } else if ((record.document.occurrences ?? []).some((o) => o.id === selected)) {
      void apply([{ op: "remove-occurrence", id: selected }]).then((done) => done && setSelected(null));
    } else if ((record.document.subports ?? []).some((sp) => sp.id === selected)) {
      void apply([{ op: "delete-subport", id: selected }]).then((done) => done && setSelected(null));
    } else if ((record.document.exports ?? []).some((x) => x.id === selected)) {
      void apply([{ op: "unexport", id: selected }]).then((done) => done && setSelected(null));
    }
  };

  useHotkeys([
    { combo: "escape", handler: () => pick("select") },
    { combo: "m", handler: () => pick("mate") },
    { combo: "w", handler: () => pick("harness") },
    { combo: "a", handler: () => pick("add") },
    { combo: "u", handler: () => pick("unfold") },
    { combo: "g", handler: () => pick("group") },
    { combo: "h", handler: () => pick("export") },
    { combo: "delete", handler: remove },
    { combo: "backspace", handler: remove },
    { combo: "home", handler: () => setFitRequest((n) => n + 1) },
    { combo: "mod+f", handler: () => setFindOpen(true) },
  ], { enabled: Boolean(record) && activeTab === null });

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
    if (await apply([op])) {
      setSelected(id);
      setDrawn(id);
    }
  };

  const harness = async (a: SheetPin, b: SheetPin) => {
    if (!record) return;
    const made = newHarnessOps(record.document, a, b, `${a.conn} to ${b.conn}`);
    if (await apply(made.ops)) {
      pick("select");
      openHarness(made.id);
    }
  };

  const group = async (occ: string, conn: string, pins: string[], name: string) => {
    if (!record) return false;
    const id = nextId("sp", usedIds(record.document));
    const done = await apply([{ op: "add-subport", id, occ, conn, name, pins }]);
    if (done) setSelected(id);
    return done;
  };

  const exportEnd = async (end: ConnectionEnd, name: string) => {
    if (!record) return false;
    const id = nextId("x", usedIds(record.document));
    const done = await apply([{ op: "export", id, name, end: end.subport ? end : { occ: end.occ, conn: end.conn } }]);
    if (done) setSelected(id);
    return done;
  };

  const accept = async (change: { accept: Record<string, unknown> }) => {
    await apply([change.accept]);
  };

  const acceptAll = async () => {
    if (await apply([{ op: "accept-suggestions", all: true }])) toast.success(`Connected ${unambiguous}`);
  };

  const counts = view.data?.counts;
  const unambiguous = (view.data?.suggestions ?? []).filter((x) => !x.ambiguous).length;
  const changeCount = changes.data?.changes.length ?? 0;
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
        <div className="flex items-center gap-1.5">
          {unambiguous > 0 ? (
            <Button variant="secondary" size="sm" className="gap-1.5" title="Accept all suggested mates"
              disabled={!canEdit} onClick={() => void acceptAll()}>
              <CheckCheck className="h-4 w-4" />
              <span className="tabular-nums">{unambiguous}</span>
            </Button>
          ) : null}
          <Button variant={changeCount ? "secondary" : "ghost"} size="sm" className="gap-1.5" title="Changes"
            disabled={!changeCount} onClick={() => setReviewOpen(true)}>
            <GitPullRequestArrow className="h-4 w-4" />
            <span className="tabular-nums">{changeCount}</span>
          </Button>
          <Button variant="outline" size="sm" className="gap-1.5" disabled={!record || !canEdit}
            onClick={() => setReleaseOpen(true)}>
            <Tag className="h-4 w-4" />
            Release
          </Button>
        </div>
      </header>
      {system.error && !record ? (
        <p className="p-6 text-sm text-destructive">{system.error.message}</p>
      ) : record ? (
        <div className="flex min-h-0 flex-1">
          <div className="flex min-h-0 min-w-0 flex-1 flex-col">
            {openTabs.length > 0 ? (
              <div className="flex h-9 shrink-0 items-center gap-1 border-b bg-card px-2" role="tablist" aria-label="Pages">
                <Button variant={activeTab === null ? "secondary" : "ghost"} size="sm" role="tab" aria-selected={activeTab === null}
                  onClick={() => setTab(null)}>Sheet</Button>
                {openTabs.map((id) => (
                  <div key={id} className="flex items-center">
                    <Button variant={activeTab === id ? "secondary" : "ghost"} size="sm" role="tab" aria-selected={activeTab === id}
                      className="gap-1.5 pr-1" onClick={() => setTab(id)}>
                      <Cable className="h-3.5 w-3.5" />
                      {harnesses.find((h) => h.id === id)?.name ?? id}
                    </Button>
                    <Button variant="ghost" size="icon-sm" title="Close" aria-label="Close" onClick={() => closeTab(id)}>
                      <X className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                ))}
              </div>
            ) : null}
            {activeTab ? (
              <HarnessEditor record={record} view={view.data} harnessId={activeTab} canEdit={canEdit} selected={selected}
                onSelect={setSelected} onApply={apply} />
            ) : (
              <div className="flex min-h-0 min-w-0 flex-1">
                <SystemSheet
                  record={record}
                  view={view.data}
                  selected={selected}
                  onSelect={setSelected}
                  tool={tool}
                  canEdit={canEdit}
                  onPlace={placing ? (at) => void place(at) : null}
                  onMove={(id, at) => void apply(moveOps(record.document, { [id]: at }))}
                  onMate={(a, b) => void mate(a, b)}
                  onHarness={(a, b) => void harness(a, b)}
                  onUnfold={(occ, conn) => void apply(unfoldOps(record.document, occ, conn))}
                  onGroup={group}
                  onExport={exportEnd}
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
              </div>
            )}
          </div>
          <SystemProperties system={record} view={view.data} selected={selected} onSelect={setSelected}
            onOpenHarness={openHarness}
            canEdit={canEdit} onApply={apply} canPair={canPair} offerPair={drawn}
            onPairOffered={clearDrawn}
            onCatalogChanged={() => void invalidateServerState(["systems", "view", systemId])}>
            <SystemReleases revision={record.revision} releases={releases.data?.items} busy={icd.busy}
              onDownload={(format, release) => void icd.download(format, release)} />
          </SystemProperties>
          <ChangeReview
            open={reviewOpen}
            onOpenChange={setReviewOpen}
            changes={changes.data?.changes ?? []}
            canEdit={canEdit}
            onAccept={accept}
            onSelect={(id) => setSelected(id)}
          />
          <ReleaseDialog
            open={releaseOpen}
            onOpenChange={setReleaseOpen}
            system={record}
            view={view.data}
            onReleased={(release) => {
              toast.success(`Released r${release.number}`);
              void Promise.all([
                invalidateServerState(["systems", "releases", systemId]),
                invalidateServerState(["systems", "one", systemId]),
                invalidateServerState(SYSTEMS_KEY),
              ]);
            }}
          />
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
