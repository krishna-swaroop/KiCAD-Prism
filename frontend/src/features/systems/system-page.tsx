import { useCallback, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft, ArrowRightFromLine, Cable, CheckCheck, GitPullRequestArrow, MousePointer2, Network, Plus, Tag,
  UnfoldVertical, Unplug,
} from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { useHotkeys } from "@/hooks/use-hotkeys";
import { VISUALIZER_DESIGN_SEARCH_SLOT_ID } from "@/lib/design-search";
import { canManageProjects, canWriteCatalog } from "@/lib/roles";
import { invalidateServerState, useServerState } from "@/lib/server-state";
import { cn } from "@/lib/utils";
import type { User } from "@/types/auth";

import { AddPalette } from "./add-palette";
import { ChangeReview } from "./change-review";
import {
  applyOps, connectorKey, listReleases, moveOps, reshapeOps, newConnectionId, newOccurrenceId, nextId, placeOps, readChanges, readSystem, readView,
  resizeOps, TRACE_PREFIX, unfoldOps, usedIds, type ConnectionEnd, type SystemAddable, type SystemView,
} from "./api";
import { HarnessInspector } from "./harness/harness-inspector";
import { useHarnessHistory } from "./harness/history";
import { HarnessPage, PageTabs, useHarnessTabs } from "./harness/harness-tabs";
import { addPortOps, bindOps, newBlockOps } from "./harness/ops";
import { bindTargets } from "./harness/end-binding";
import { ReleaseDialog } from "./release-dialog";
import { System3d } from "./scene/system-3d";
import { arrangeSystem } from "./sheet/arrange";
import type { SheetPin } from "./sheet/geometry";
import { SystemProperties } from "./system-properties";
import { SystemReleases } from "./system-releases";
import { SystemSheet, type SheetTool } from "./system-sheet";
import { SYSTEMS_KEY } from "./systems-section";
import { TracePanel } from "./trace-panel";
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
  { tool: "export", title: "Export (H)", label: "Export", icon: ArrowRightFromLine, edits: true },
  { tool: "add", title: "Add (A)", label: "Add", icon: Plus, edits: true },
];

/** Esc steps back out: a sub-port to its connector, anything else to nothing. */
function escapeFrom(subports: { id: string; occ: string; conn: string }[] | undefined, id: string | null): string | null {
  const sp = (subports ?? []).find((s) => s.id === id);
  return sp ? connectorKey(sp.occ, sp.conn) : null;
}

/** A system's page (design note §10, D34): sheet | tools | properties. */
/** The sheet's tool rail: the modal tools, then one-shot commands. */
function SheetTools({ tool, canEdit, onPick, onArrange }: {
  tool: SheetTool;
  canEdit: boolean;
  onPick: (tool: SheetTool) => void;
  onArrange: () => Promise<void>;
}) {
  const [arranging, setArranging] = useState(false);
  const arrange = () => {
    setArranging(true);
    void onArrange().finally(() => setArranging(false));
  };
  return (
    <nav className="flex w-11 shrink-0 flex-col items-center gap-1 border-l bg-card py-2" aria-label="Tools">
      {TOOLS.map(({ tool: t, title, label, icon: Icon, edits }) => (
        <Button key={t} variant={tool === t ? "secondary" : "ghost"} size="icon-sm" title={title} aria-label={label}
          aria-pressed={tool === t} disabled={edits && !canEdit} onClick={() => onPick(t)}>
          <Icon className="h-4 w-4" />
        </Button>
      ))}
      <div className="my-1 h-px w-6 bg-border" />
      <Button variant="ghost" size="icon-sm" title="Arrange" aria-label="Arrange" disabled={!canEdit || arranging} onClick={arrange}>
        <Network className="h-4 w-4" />
      </Button>
    </nav>
  );
}

/** The header's counts, then accept-all, changes and release. */
function HeaderStatus({ view, unambiguous, changeCount, canEdit, canRelease, onFindings, onAcceptAll, onChanges, onRelease }: {
  view: SystemView | undefined; unambiguous: number; changeCount: number; canEdit: boolean; canRelease: boolean;
  onFindings: () => void; onAcceptAll: () => void; onChanges: () => void; onRelease: () => void;
}) {
  const counts = view?.counts;
  return (
    <>
        <div className="flex items-center gap-4">
          <Count label="occurrences" value={view?.occurrences.length} />
          <Count label="connections" value={view?.connections.length} />
          <Count label="errors" value={counts?.error} tone="text-destructive" onClick={onFindings} />
          <Count label="warnings" value={counts?.warning} tone="text-warning" onClick={onFindings} />
        </div>
        <div className="flex items-center gap-1.5">
          {unambiguous > 0 ? (
            <Button variant="secondary" size="sm" className="gap-1.5" title="Accept all suggested mates"
              disabled={!canEdit} onClick={onAcceptAll}>
              <CheckCheck className="h-4 w-4" />
              <span className="tabular-nums">{unambiguous}</span>
            </Button>
          ) : null}
          <Button variant={changeCount ? "secondary" : "ghost"} size="sm" className="gap-1.5" title="Changes"
            disabled={!changeCount} onClick={onChanges}>
            <GitPullRequestArrow className="h-4 w-4" />
            <span className="tabular-nums">{changeCount}</span>
          </Button>
          <Button variant="outline" size="sm" className="gap-1.5" disabled={!canRelease || !canEdit}
            onClick={onRelease}>
            <Tag className="h-4 w-4" />
            Release
          </Button>
        </div>
    </>
  );
}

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
  // The traced pin (`occ/conn/number`): the rail shows its trace until closed.
  const [traced, setTraced] = useState<string | null>(null);
  /** Select an item; a `trace:` id opens that pin's trace instead. */
  const select = (id: string | null) => (id?.startsWith(TRACE_PREFIX) ? setTraced(id.slice(TRACE_PREFIX.length)) : setSelected(id));
  const [tool, setTool] = useState<SheetTool>("select");
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [placing, setPlacing] = useState<SystemAddable | null>(null);
  const [findOpen, setFindOpen] = useState(false);
  const [fitRequest, setFitRequest] = useState(0);
  const [drawn, setDrawn] = useState<string | null>(null);
  const clearDrawn = useCallback(() => setDrawn(null), []);
  const harnessTabs = useHarnessTabs(record, view.data, selected, setSelected);
  // Once opened, the 3D tab stays mounted (hidden) so switching back does not reload every board.
  const [sceneOpened, setSceneOpened] = useState(false);
  if (harnessTabs.scene && !sceneOpened) setSceneOpened(true);
  const activeTab = harnessTabs.active;
  const openHarness = harnessTabs.openHarness;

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
  const arrange = async () => {
    const ops = record ? await arrangeSystem(systemId, record.document, view.data) : [];
    if (ops.length > 0 && (await apply(ops))) setFitRequest((n) => n + 1);
  };

  // Edits inside an open harness go through its undo history (F23).
  const history = useHarnessHistory(record, activeTab, apply);

  const harnessOf = (id: string) => (record?.document.harnesses ?? []).find((h) => h.id === id);

  const remove = () => {
    if (!record || !selected || !canEdit) return;
    const [hid, end] = selected.split("/");
    const port = end ? harnessOf(hid)?.ends.find((e) => e.id === end) : undefined;
    if (port) {
      const op = port.occ ? "unbind-harness-end" : "remove-harness-end";
      void apply([{ op, harness: hid, end }]).then((done) => done && setSelected(op === "unbind-harness-end" ? selected : hid));
      return;
    }
    if ((record.document.harnesses ?? []).some((h) => h.id === selected)) {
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
    { combo: "escape", handler: () => (tool === "select" ? setSelected(escapeFrom(record?.document.subports, selected)) : pick("select")) },
    { combo: "m", handler: () => pick("mate") },
    { combo: "w", handler: () => pick("harness") },
    { combo: "a", handler: () => pick("add") },
    { combo: "u", handler: () => pick("unfold") },
    { combo: "h", handler: () => pick("export") },
    { combo: "delete", handler: remove },
    { combo: "backspace", handler: remove },
    { combo: "home", handler: () => setFitRequest((n) => n + 1) },
    { combo: "mod+f", handler: () => setFindOpen(true) },
  ], { enabled: Boolean(record) && activeTab === null && !harnessTabs.scene });

  const place = async (at: { x: number; y: number }) => {
    if (!record || !placing) return;
    const id = newOccurrenceId(placing.name, usedIds(record.document));
    if (await apply(placeOps(placing, id, at, (record.document.occurrences ?? []).map((o) => o.name)))) {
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

  const addHarness = async (at: { x: number; y: number }) => {
    if (!record) return;
    const made = newBlockOps(record.document, at);
    if (await apply(made.ops)) setSelected(made.id);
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

  const unambiguous = (view.data?.suggestions ?? []).filter((x) => !x.ambiguous).length;
  const changeCount = changes.data?.changes.length ?? 0;
  return (
    <div className="h-app-viewport flex flex-col bg-background">
      <header className="flex min-h-12 items-center gap-3 border-b px-3 py-1.5 md:px-4">
        <Button variant="ghost" size="icon-sm" title="Back" aria-label="Back"
          onClick={() => navigate("/?section=systems")}>
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <h1 className={`min-w-0 truncate text-base font-semibold tracking-tight ${harnessTabs.scene ? "max-w-[40%] shrink-0" : "flex-1"}`}>
          {record?.name ?? ""}
          {record ? <span className="ml-2 text-xs font-normal text-muted-foreground">rev {record.revision}</span> : null}
        </h1>
        {harnessTabs.scene ? (
          // The 3D tab's net search portals here, as the Visualiser's design search does.
          <div id={VISUALIZER_DESIGN_SEARCH_SLOT_ID}
            className="mx-auto flex w-full min-w-0 max-w-sm flex-1 justify-center px-2 transition-[max-width] duration-150 focus-within:max-w-lg" />
        ) : null}
        <HeaderStatus view={view.data} unambiguous={unambiguous} changeCount={changeCount} canEdit={canEdit} canRelease={Boolean(record)}
          onFindings={() => setSelected(null)} onAcceptAll={() => void acceptAll()} onChanges={() => setReviewOpen(true)}
          onRelease={() => setReleaseOpen(true)} />
      </header>
      {system.error && !record ? (
        <p className="p-6 text-sm text-destructive">{system.error.message}</p>
      ) : record ? (
        <div className="flex min-h-0 flex-1">
          <div className="flex min-h-0 min-w-0 flex-1 flex-col">
            <PageTabs record={record} tabs={harnessTabs} />
            {sceneOpened ? (
              <System3d record={record} view={view.data} selected={selected} onSelect={setSelected} canEdit={canEdit} onApply={apply}
                hidden={!harnessTabs.scene} />
            ) : null}
            {harnessTabs.scene ? null : activeTab ? (
              <HarnessPage record={record} tabs={harnessTabs} canEdit={canEdit} onSelect={setSelected} history={history} />
            ) : (
              <div className="flex min-h-0 min-w-0 flex-1">
                <SystemSheet
                  record={record}
                  view={view.data}
                  selected={selected}
                  onSelect={select}
                  tool={tool}
                  canEdit={canEdit}
                  onPlace={placing ? (at) => void place(at) : null}
                  onMove={(id, at) => void apply(moveOps(record.document, { [id]: at }))}
                  onResize={(id, size) => void apply(resizeOps(record.document, id, size))}
                  onReshape={(id, shape) => void apply(reshapeOps(record.document, id, shape))}
                  onMate={(a, b) => void mate(a, b)}
                  onAddHarness={(at) => void addHarness(at)}
                  onAddPort={(id, side) => {
                    const h = harnessOf(id);
                    if (h) void apply(addPortOps(h, side));
                  }}
                  onBind={(id, end, source) => {
                    const h = harnessOf(id);
                    if (h) void apply(bindOps(h, end, source)).then((done) => done && setSelected(`${id}/${end}`));
                  }}
                  onOpenHarness={openHarness}
                  onUnfold={(occ, conn) => void apply(unfoldOps(record.document, occ, conn))}
                  onGroup={group}
                  onSetSubportPins={(id, pins) => void apply([{ op: "set-subport-pins", id, pins }])}
                  onExport={exportEnd}
                  findOpen={findOpen}
                  onFindOpenChange={setFindOpen}
                  fitRequest={fitRequest}
                />
                <SheetTools tool={tool} canEdit={canEdit} onPick={pick} onArrange={arrange} />
              </div>
            )}
          </div>
          {traced ? (
            <TracePanel systemId={record.id} revision={record.revision} pin={traced} onSelect={setSelected}
              onOpenHarness={openHarness} onClose={() => setTraced(null)} />
          ) : harnessTabs.harness ? (
            <HarnessInspector harness={harnessTabs.harness} shown={harnessTabs.shown} item={harnessTabs.item}
              findings={harnessTabs.findings} canEdit={canEdit} names={harnessTabs.names} pathwayId={nextId("path", usedIds(record!.document))}
              targets={bindTargets(view.data?.occurrences ?? [], record!.document)}
              onApply={activeTab === harnessTabs.harness.id ? history.apply : apply} />
          ) : (
          <SystemProperties system={record} view={view.data} selected={selected} onSelect={select}
            onOpenHarness={openHarness}
            canEdit={canEdit} onApply={apply} canPair={canPair} offerPair={drawn}
            onPairOffered={clearDrawn}
            onCatalogChanged={() => void invalidateServerState(["systems", "view", systemId])}>
            <SystemReleases revision={record.revision} releases={releases.data?.items} busy={icd.busy}
              onDownload={(format, release, show) => void icd.download(format, release, show)}
              preview={icd.preview} onClosePreview={icd.closePreview} />
          </SystemProperties>
          )}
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
