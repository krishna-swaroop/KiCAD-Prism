import { useCallback, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft, ArrowRightFromLine, CheckCheck, GitPullRequestArrow, Link2, MousePointer2, Network, Plus, Tag,
  UnfoldVertical, Unplug,
} from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useCommittedRef } from "@/hooks/use-committed-ref";
import { useHotkeys } from "@/hooks/use-hotkeys";
import { VISUALIZER_DESIGN_SEARCH_SLOT_ID } from "@/lib/design-search";
import { canManageProjects, canWriteCatalog } from "@/lib/roles";
import { invalidateServerState, useServerState } from "@/lib/server-state";
import { cn } from "@/lib/utils";
import type { User } from "@/types/auth";

import { AddPalette } from "./add-palette";
import { ChangeReview } from "./change-review";
import {
  applyOps, connectorKey, listReleases, moveOps, reshapeOps, newConnectionId, newLogicalConnectionId, newOccurrenceId, nextId, placeOps, readChanges, readSystem, readView,
  realizeLogicalOps, resizeOps, TRACE_PREFIX, unfoldOps, usedIds, type ConnectionEnd, type SystemAddable, type SystemRecord, type SystemView, type ViewConnection,
} from "./api";
import { HarnessDesigner } from "./harness/harness-designer";
import { HarnessInspector } from "./harness/harness-inspector";
import { useHarnessHistory } from "./harness/history";
import { PageTabs, useHarnessTabs } from "./harness/harness-tabs";
import { bindTargets } from "./harness/end-binding";
import { ReleaseDialog } from "./release-dialog";
import { System3d } from "./scene/system-3d";
import { arrangeSystem } from "./sheet/arrange";
import type { SheetPin } from "./sheet/geometry";
import { useSheetHistory } from "./sheet/sheet-history";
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
  { tool: "link", title: "Logical Link (W)", label: "Link", icon: Link2, edits: true },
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
    <div className="flex shrink-0 items-center gap-3">
        <div className="flex items-center gap-3">
          <div className="hidden items-center gap-3 xl:flex">
            <Count label="occurrences" value={view?.occurrences.length} />
            <Count label="connections" value={view?.connections.length} />
          </div>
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
    </div>
  );
}

interface ConfirmDeleteState {
  kind: "harness" | "occurrence";
  id: string;
  label: string;
  detail: string;
  op: Record<string, unknown>;
}

function deleteTargetOf(record: SystemRecord, targetId: string): ConfirmDeleteState | { op: Record<string, unknown> } | null {
  const doc = record.document;
  const targetHarness = (doc.harnesses ?? []).find((h) => h.id === targetId);
  if (targetHarness) {
    const wireCount = targetHarness.wires.length;
    return {
      kind: "harness",
      id: targetId,
      label: targetHarness.name,
      detail: wireCount ? `This removes the harness and its ${wireCount} wire${wireCount === 1 ? "" : "s"}.` : "This removes the harness block.",
      op: { op: "remove-harness", harness: targetId },
    };
  }
  const targetOcc = (doc.occurrences ?? []).find((o) => o.id === targetId);
  if (targetOcc) {
    const mates = (doc.connections ?? []).filter((c) => c.a.occ === targetId || c.b.occ === targetId).length;
    return {
      kind: "occurrence",
      id: targetId,
      label: targetOcc.name,
      detail: mates ? `This removes ${targetOcc.name} and disconnects ${mates} mate${mates === 1 ? "" : "s"}.` : `This removes ${targetOcc.name} from the system.`,
      op: { op: "remove-occurrence", id: targetId },
    };
  }
  const op = (doc.connections ?? []).some((c) => c.id === targetId) ? { op: "disconnect", id: targetId }
    : (doc.subports ?? []).some((sp) => sp.id === targetId) ? { op: "delete-subport", id: targetId }
      : (doc.exports ?? []).some((x) => x.id === targetId) ? { op: "unexport", id: targetId }
        : null;
  return op ? { op } : null;
}

function SystemRightRail({ systemId, record, view, selected, traced, harnessTabs, activeTab, canEdit, canPair, drawn, releases, icd, historyApply, onApply, onSelect, onOpenHarness, onRouteIn3d, onCloseTrace, onPairOffered }: {
  systemId: string;
  record: SystemRecord;
  view: SystemView | undefined;
  selected: string | null;
  traced: string | null;
  harnessTabs: ReturnType<typeof useHarnessTabs>;
  activeTab: string | null;
  canEdit: boolean;
  canPair: boolean;
  drawn: string | null;
  releases: ReturnType<typeof useServerState<Awaited<ReturnType<typeof listReleases>>>>;
  icd: ReturnType<typeof useIcdDownload>;
  historyApply: (ops: Record<string, unknown>[]) => Promise<boolean>;
  onApply: (ops: Record<string, unknown>[]) => Promise<boolean>;
  onSelect: (id: string | null) => void;
  onOpenHarness: (id: string) => void;
  onRouteIn3d: (connection: ViewConnection) => void;
  onCloseTrace: () => void;
  onPairOffered: () => void;
}) {
  if (traced) {
    return (
      <TracePanel systemId={record.id} revision={record.revision} pin={traced}
        occurrences={record.document.occurrences} onSelect={onSelect}
        onOpenHarness={onOpenHarness} onClose={onCloseTrace} />
    );
  }
  if (harnessTabs.harness) {
    const hid = harnessTabs.harness.id;
    return (
      <HarnessInspector harness={harnessTabs.harness} shown={harnessTabs.shown} item={harnessTabs.item}
        findings={harnessTabs.findings} canEdit={canEdit} names={harnessTabs.names} pathwayId={nextId("path", usedIds(record.document))}
        targets={bindTargets(view?.occurrences ?? [], record.document)}
        onSelect={onSelect}
        onOpenDesigner={activeTab !== hid ? () => onOpenHarness(hid) : undefined}
        onApply={activeTab === hid ? historyApply : onApply} />
    );
  }
  return (
    <SystemProperties system={record} view={view} selected={selected} onSelect={onSelect}
      onOpenHarness={onOpenHarness}
      onRouteIn3d={onRouteIn3d}
      canEdit={canEdit} onApply={onApply} canPair={canPair} offerPair={drawn}
      onPairOffered={onPairOffered}
      onCatalogChanged={() => void invalidateServerState(["systems", "view", systemId])}>
      <SystemReleases systemId={record.id} revision={record.revision} releases={releases.data?.items} busy={icd.busy}
        onDownload={(format, release, show) => void icd.download(format, release, show)}
        preview={icd.preview} onClosePreview={icd.closePreview} />
    </SystemProperties>
  );
}

function DeleteConfirmDialog({ pending, onCancel, onConfirm }: {
  pending: ConfirmDeleteState | null;
  onCancel: () => void;
  onConfirm: (item: ConfirmDeleteState) => void;
}) {
  return (
    <Dialog open={Boolean(pending)} onOpenChange={(open) => { if (!open) onCancel(); }}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>{`Delete ${pending?.kind ?? "item"} ${pending?.label ?? ""}?`}</DialogTitle>
          <DialogDescription>{pending?.detail}</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="ghost" onClick={onCancel}>Cancel</Button>
          <Button variant="destructive" onClick={() => { if (pending) onConfirm(pending); }}>Delete</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function SystemDialogs({ systemId, record, view, changes, canEdit, reviewOpen, releaseOpen, paletteOpen, confirmDelete, onReviewOpenChange, onReleaseOpenChange, onPaletteOpenChange, onAcceptChange, onSelect, onPickAddable, onCancelDelete, onConfirmDelete }: {
  systemId: string;
  record: SystemRecord;
  view: SystemView | undefined;
  changes: { changes: Parameters<typeof ChangeReview>[0]["changes"] } | undefined;
  canEdit: boolean;
  reviewOpen: boolean;
  releaseOpen: boolean;
  paletteOpen: boolean;
  confirmDelete: ConfirmDeleteState | null;
  onReviewOpenChange: (open: boolean) => void;
  onReleaseOpenChange: (open: boolean) => void;
  onPaletteOpenChange: (open: boolean) => void;
  onAcceptChange: (change: { accept: Record<string, unknown> }) => Promise<void>;
  onSelect: (id: string | null) => void;
  onPickAddable: (item: SystemAddable) => void;
  onCancelDelete: () => void;
  onConfirmDelete: (pending: ConfirmDeleteState) => void;
}) {
  return (
    <>
      <ChangeReview
        open={reviewOpen}
        onOpenChange={onReviewOpenChange}
        changes={changes?.changes ?? []}
        canEdit={canEdit}
        onAccept={onAcceptChange}
        onSelect={(id) => onSelect(id)}
      />
      <ReleaseDialog
        open={releaseOpen}
        onOpenChange={onReleaseOpenChange}
        system={record}
        view={view}
        onSelectFinding={(finding) => {
          if (finding.items[0]) onSelect(finding.items[0]);
        }}
        onReleased={(release) => {
          toast.success(`Released r${release.number}`);
          void Promise.all([
            invalidateServerState(["systems", "releases", systemId]),
            invalidateServerState(["systems", "one", systemId]),
            invalidateServerState(SYSTEMS_KEY),
          ]);
        }}
      />
      <DeleteConfirmDialog pending={confirmDelete} onCancel={onCancelDelete} onConfirm={onConfirmDelete} />
      <AddPalette
        open={paletteOpen}
        onOpenChange={onPaletteOpenChange}
        systemId={record.id}
        onPick={onPickAddable}
      />
    </>
  );
}

function SystemHeader({ record, view, sceneActive, unambiguous, changeCount, canEdit, onBack, onFindings, onAcceptAll, onChanges, onRelease }: {
  record: SystemRecord | undefined;
  view: SystemView | undefined;
  sceneActive: boolean;
  unambiguous: number;
  changeCount: number;
  canEdit: boolean;
  onBack: () => void;
  onFindings: () => void;
  onAcceptAll: () => void;
  onChanges: () => void;
  onRelease: () => void;
}) {
  return (
    <header className="flex min-h-12 items-center gap-3 border-b px-3 py-1.5 md:px-4">
      <Button variant="ghost" size="icon-sm" title="Back" aria-label="Back" onClick={onBack}>
        <ArrowLeft className="h-4 w-4" />
      </Button>
      <h1 className={`min-w-0 truncate text-base font-semibold tracking-tight ${sceneActive ? "max-w-[32%] shrink" : "flex-1"}`}>
        {record?.name ?? ""}
        {record ? <span className="ml-2 text-xs font-normal text-muted-foreground">rev {record.revision}</span> : null}
      </h1>
      {sceneActive ? (
        // The 3D tab's net search portals here, as the Visualiser's design search does.
        <div id={VISUALIZER_DESIGN_SEARCH_SLOT_ID}
          className="mx-auto flex w-full min-w-0 max-w-sm flex-1 justify-center px-2 transition-[max-width] duration-150 focus-within:max-w-lg" />
      ) : null}
      <HeaderStatus view={view} unambiguous={unambiguous} changeCount={changeCount} canEdit={canEdit} canRelease={Boolean(record)}
        onFindings={onFindings} onAcceptAll={onAcceptAll} onChanges={onChanges} onRelease={onRelease} />
    </header>
  );
}

function SystemWorkspacePane({ record, view, selected, tool, canEdit, placing, harnessTabs, activeTab, history, sheetHistory, findOpen, fitRequest, onSelect, onSetSelected, onApply, onPlace, onMate, onLink, onGroup, onExport, onFindOpenChange, onRequestFit, onPickTool, onArrange, onDeleteItem }: {
  record: SystemRecord;
  view: SystemView | undefined;
  selected: string | null;
  tool: SheetTool;
  canEdit: boolean;
  placing: SystemAddable | null;
  harnessTabs: ReturnType<typeof useHarnessTabs>;
  activeTab: string | null;
  history: ReturnType<typeof useHarnessHistory>;
  sheetHistory: ReturnType<typeof useSheetHistory>;
  findOpen: boolean;
  fitRequest: number;
  onSelect: (id: string | null) => void;
  onSetSelected: (id: string | null) => void;
  onApply: (ops: Record<string, unknown>[]) => Promise<boolean>;
  onPlace: (at: { x: number; y: number }) => Promise<void>;
  onMate: (a: SheetPin, b: SheetPin) => Promise<void>;
  onLink: (a: ConnectionEnd, b: ConnectionEnd) => Promise<void>;
  onGroup: (occ: string, conn: string, pins: string[], name: string) => Promise<boolean>;
  onExport: (end: ConnectionEnd, name: string) => Promise<boolean>;
  onFindOpenChange: (open: boolean) => void;
  onRequestFit: () => void;
  onPickTool: (tool: SheetTool) => void;
  onArrange: () => Promise<void>;
  onDeleteItem: (id: string) => void;
}) {
  return (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col">
      <PageTabs record={record} tabs={harnessTabs} />
      {harnessTabs.sceneOpened ? (
        <System3d record={record} view={view} selected={selected} onSelect={onSetSelected} canEdit={canEdit} onApply={onApply}
          hidden={!harnessTabs.scene} />
      ) : null}
      {harnessTabs.scene ? null : activeTab ? (
        <HarnessDesigner key={activeTab} record={record} tabs={harnessTabs} canEdit={canEdit} onSelect={onSetSelected} history={history}
          onBack={() => harnessTabs.show(null)} />
      ) : (
        <div className="flex min-h-0 min-w-0 flex-1">
          <SystemSheet
            record={record}
            view={view}
            selected={selected}
            onSelect={onSelect}
            tool={tool}
            canEdit={canEdit}
            onPlace={placing ? (at) => void onPlace(at) : null}
            placingName={placing?.name ?? null}
            onMove={(id, at) => void sheetHistory.apply(moveOps(record.document, { [id]: at }))}
            onResize={(id, size) => void sheetHistory.apply(resizeOps(record.document, id, size))}
            onReshape={(id, shape) => void sheetHistory.apply(reshapeOps(record.document, id, shape))}
            onMate={(a, b) => void onMate(a, b)}
            onLink={(a, b) => void onLink(a, b)}
            onUnfold={(occ, conn) => void sheetHistory.apply(unfoldOps(record.document, occ, conn))}
            onGroup={onGroup}
            onSetSubportPins={(id, pins) => void sheetHistory.apply([{ op: "set-subport-pins", id, pins }])}
            onExport={onExport}
            findOpen={findOpen}
            onFindOpenChange={onFindOpenChange}
            fitRequest={fitRequest}
            canUndo={sheetHistory.canUndo}
            canRedo={sheetHistory.canRedo}
            onUndo={sheetHistory.undo}
            onRedo={sheetHistory.redo}
            onRequestFit={onRequestFit}
            onOpenAdd={() => onPickTool("add")}
            onDeleteItem={onDeleteItem}
            onCancelTool={() => onPickTool("select")}
          />
          <SheetTools tool={tool} canEdit={canEdit} onPick={onPickTool} onArrange={onArrange} />
        </div>
      )}
    </div>
  );
}

export function SystemPage({ user }: { user: User | null }) {
  const { systemId = "" } = useParams();
  // Keying the inner page by systemId resets all transient UI state cleanly on route navigation.
  return <SystemPageInner key={systemId} systemId={systemId} user={user} />;
}

function SystemPageInner({ systemId, user }: { systemId: string; user: User | null }) {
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
  const [confirmDelete, setConfirmDelete] = useState<ConfirmDeleteState | null>(null);
  const clearDrawn = useCallback(() => setDrawn(null), []);
  const harnessTabs = useHarnessTabs(record, view.data, selected, setSelected);
  const activeTab = harnessTabs.active;
  const openHarness = harnessTabs.openHarness;

  // Serialize op batches and carry the latest ETag forward so rapid edits don't collide with 412.
  const recordEtagRef = useCommittedRef(record?.etag ?? "");
  const optimisticEtag = useRef<{ revision: number; etag: string } | null>(null);
  const writeQueue = useRef<Promise<unknown> | null>(null);

  const pick = (next: SheetTool) => {
    if (next !== "select" && !canEdit) return;
    setTool(next);
    if (next !== "add") setPlacing(null);
    if (next === "add") setPaletteOpen(true);
  };

  /** Apply ops serially at the latest known revision; true when they were stored. */
  const apply = (ops: Record<string, unknown>[]): Promise<boolean> => {
    if (!record) return Promise.resolve(false);
    const run = async (): Promise<boolean> => {
      const opt = optimisticEtag.current;
      const etag = opt && opt.revision >= record.revision ? opt.etag : recordEtagRef.current || record.etag;
      try {
        const updated = await applyOps(record.id, etag, ops);
        if (updated?.etag) optimisticEtag.current = { revision: updated.revision, etag: updated.etag };
        await Promise.all([invalidateServerState(["systems", "one", systemId]), invalidateServerState(SYSTEMS_KEY)]);
        return true;
      } catch (caught) {
        optimisticEtag.current = null;
        toast.error(caught instanceof Error ? caught.message : String(caught));
        await invalidateServerState(["systems", "one", systemId]);
        return false;
      }
    };
    const next = (writeQueue.current ?? Promise.resolve()).then(run, run);
    writeQueue.current = next;
    return next;
  };

  // Edits inside an open harness go through its undo history (F23); Sheet edits go through Sheet history.
  const history = useHarnessHistory(record, activeTab, apply);
  const sheetHistory = useSheetHistory(record, apply);

  const arrange = async () => {
    const ops = record ? await arrangeSystem(systemId, record.document, view.data) : [];
    if (ops.length > 0 && (await sheetHistory.apply(ops))) setFitRequest((n) => n + 1);
  };

  const harnessOf = (id: string) => (record?.document.harnesses ?? []).find((h) => h.id === id);

  const removeById = (targetId: string | null) => {
    if (!record || !targetId || !canEdit) return;
    const [hid, end] = targetId.split("/");
    const port = end ? harnessOf(hid)?.ends.find((e) => e.id === end) : undefined;
    if (port) {
      const op = port.occ ? "unbind-harness-end" : "remove-harness-end";
      void sheetHistory.apply([{ op, harness: hid, end }]).then((done) => done && setSelected(op === "unbind-harness-end" ? targetId : hid));
      return;
    }
    const target = deleteTargetOf(record, targetId);
    if (!target) return;
    if ("kind" in target) setConfirmDelete(target);
    else void sheetHistory.apply([target.op]).then((done) => done && setSelected(null));
  };

  const remove = () => removeById(selected);

  useHotkeys([
    { combo: "escape", handler: () => (tool === "select" ? setSelected(escapeFrom(record?.document.subports, selected)) : pick("select")) },
    { combo: "mod+z", handler: sheetHistory.undo },
    { combo: "mod+shift+z", handler: sheetHistory.redo },
    { combo: "mod+y", handler: sheetHistory.redo },
    { combo: "m", handler: () => pick("mate") },
    { combo: "w", handler: () => pick("link") },
    { combo: "a", handler: () => pick("add") },
    { combo: "u", handler: () => pick("unfold") },
    { combo: "h", handler: () => pick("export") },
    { combo: "delete", handler: remove },
    { combo: "backspace", handler: remove },
    { combo: "f", handler: () => setFitRequest((n) => n + 1) },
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
    if (await sheetHistory.apply([op])) {
      setSelected(id);
      setDrawn(id);
    }
  };

  const link = async (a: ConnectionEnd, b: ConnectionEnd) => {
    if (!record) return;
    const id = newLogicalConnectionId(usedIds(record.document));
    const endOf = (e: ConnectionEnd) => (e.subport ? { occ: e.occ, conn: e.conn, subport: e.subport } : { occ: e.occ, conn: e.conn });
    const op = { op: "connect", id, kind: "logical", a: endOf(a), b: endOf(b) };
    if (await sheetHistory.apply([op])) {
      setSelected(id);
    }
  };

  const routeIn3d = async (connection: ViewConnection) => {
    if (!record) return;
    const alloc = connection.allocation;
    if (alloc?.status === "routed" && alloc.harnessIds[0]) {
      const hid = alloc.harnessIds[0];
      const h = (record.document.harnesses ?? []).find((x) => x.id === hid);
      const firstBundle = h?.bundles[0]?.id;
      harnessTabs.showScene();
      setSelected(firstBundle ? `${hid}/${firstBundle}` : hid);
      return;
    }
    if (!canEdit) return;
    const realized = realizeLogicalOps(record.document, connection);
    if (realized.ops.length > 0) {
      const ok = await apply(realized.ops);
      if (!ok) return;
      toast.success(`Created ${realized.harnessId} from ${connection.id} — ready to route in 3D`);
    }
    harnessTabs.showScene();
    setSelected(realized.bundleId ? `${realized.harnessId}/${realized.bundleId}` : realized.harnessId);
  };

  const group = async (occ: string, conn: string, pins: string[], name: string) => {
    if (!record) return false;
    const id = nextId("sp", usedIds(record.document));
    const done = await sheetHistory.apply([{ op: "add-subport", id, occ, conn, name, pins }]);
    if (done) setSelected(id);
    return done;
  };

  const exportEnd = async (end: ConnectionEnd, name: string) => {
    if (!record) return false;
    const id = nextId("x", usedIds(record.document));
    const done = await sheetHistory.apply([{ op: "export", id, name, end: end.subport ? end : { occ: end.occ, conn: end.conn } }]);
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
      <SystemHeader
        record={record}
        view={view.data}
        sceneActive={harnessTabs.scene}
        unambiguous={unambiguous}
        changeCount={changeCount}
        canEdit={canEdit}
        onBack={() => navigate("/?section=systems")}
        onFindings={() => setSelected(null)}
        onAcceptAll={() => void acceptAll()}
        onChanges={() => setReviewOpen(true)}
        onRelease={() => setReleaseOpen(true)}
      />
      {system.error && !record ? (
        <p className="p-6 text-sm text-destructive">{system.error.message}</p>
      ) : record ? (
        <div className="flex min-h-0 flex-1">
          <SystemWorkspacePane
            record={record}
            view={view.data}
            selected={selected}
            tool={tool}
            canEdit={canEdit}
            placing={placing}
            harnessTabs={harnessTabs}
            activeTab={activeTab}
            history={history}
            sheetHistory={sheetHistory}
            findOpen={findOpen}
            fitRequest={fitRequest}
            onSelect={select}
            onSetSelected={setSelected}
            onApply={apply}
            onPlace={place}
            onMate={mate}
            onLink={link}
            onGroup={group}
            onExport={exportEnd}
            onFindOpenChange={setFindOpen}
            onRequestFit={() => setFitRequest((n) => n + 1)}
            onPickTool={pick}
            onArrange={arrange}
            onDeleteItem={removeById}
          />
          <SystemRightRail
            systemId={systemId}
            record={record}
            view={view.data}
            selected={selected}
            traced={traced}
            harnessTabs={harnessTabs}
            activeTab={activeTab}
            canEdit={canEdit}
            canPair={canPair}
            drawn={drawn}
            releases={releases}
            icd={icd}
            historyApply={history.apply}
            onApply={apply}
            onSelect={select}
            onOpenHarness={openHarness}
            onRouteIn3d={(c) => void routeIn3d(c)}
            onCloseTrace={() => setTraced(null)}
            onPairOffered={clearDrawn}
          />
          <SystemDialogs
            systemId={systemId}
            record={record}
            view={view.data}
            changes={changes.data}
            canEdit={canEdit}
            reviewOpen={reviewOpen}
            releaseOpen={releaseOpen}
            paletteOpen={paletteOpen}
            confirmDelete={confirmDelete}
            onReviewOpenChange={setReviewOpen}
            onReleaseOpenChange={setReleaseOpen}
            onPaletteOpenChange={(open) => {
              setPaletteOpen(open);
              if (!open && !placing) setTool("select");
            }}
            onAcceptChange={accept}
            onSelect={select}
            onPickAddable={(item) => {
              setPlacing(item);
              setTool("add");
            }}
            onCancelDelete={() => setConfirmDelete(null)}
            onConfirmDelete={(pending) => {
              setConfirmDelete(null);
              void apply([pending.op]).then((done) => done && setSelected(null));
            }}
          />
        </div>
      ) : null}
    </div>
  );
}
