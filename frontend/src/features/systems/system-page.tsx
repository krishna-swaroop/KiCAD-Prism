import { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowLeft, GitPullRequestArrow, Loader2, Redo2, Search, Undo2 } from "lucide-react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { ResizablePanel } from "@/components/ui/resizable-panel";
import { useHotkeys } from "@/hooks/use-hotkeys";
import { canManageProjects } from "@/lib/roles";
import { shortcutKeys } from "@/lib/shortcuts";
import type { User } from "@/types/auth";

import { AddPalette } from "./add-palette";
import { freeName, nextId, usedIds, type Op, type SystemAddable, type SystemDocument } from "./api";
import { ChangeReview } from "./change-review";
import { ExportDialog } from "./export-dialog";
import { NetPalette } from "./net-palette";
import { ProblemsPanel } from "./problems-panel";
import { clearSpot } from "./sheet/rules";
import { sheetGeometry, type Point } from "./sheet/geometry";
import { sourceUrl, SystemRail } from "./system-rail";
import { SystemSheet, type SheetTool } from "./system-sheet";
import { readTraceParams, sheetTrace, withTrace, type TraceRequest } from "./trace";
import { TracePanel } from "./trace-panel";
import { useSystem, useTrace } from "./use-system";

const UNDO_KEYS = shortcutKeys("mod+z").join(" ");
const FIND_KEYS = shortcutKeys("mod+f").join(" ");
const REDO_KEYS = shortcutKeys("mod+shift+z").join(" ");

/** The ops that delete a selection: a block goes with its connections and exports, a sub-port with what uses it. */
export function deleteOps(document: SystemDocument, id: string): Op[] {
  if (document.connections?.some((c) => c.id === id)) return [{ op: "disconnect", id }];
  if (document.exports?.some((x) => x.id === id)) return [{ op: "unexport", id }];
  const block = document.occurrences?.some((o) => o.id === id);
  if (!block && !document.subports?.some((s) => s.id === id)) return [];
  const uses = (end: { occ: string; subport?: string | null }) => (block ? end.occ === id : end.subport === id);
  return [
    ...(document.connections ?? []).filter((c) => uses(c.a) || uses(c.b)).map((c) => ({ op: "disconnect", id: c.id })),
    ...(document.exports ?? []).filter((x) => uses(x.end)).map((x) => ({ op: "unexport", id: x.id })),
    { op: block ? "remove-occurrence" : "delete-subport", id },
  ];
}

function placeOp(document: SystemDocument, item: SystemAddable): { id: string; op: Op } {
  const base = item.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^[^a-z]+|-+$/g, "").slice(0, 40) || item.kind;
  const used = usedIds(document);
  const id = used.has(base) ? nextId(`${base}-`, used) : base;
  const name = freeName(item.name, (document.occurrences ?? []).map((o) => o.name));
  return { id, op: { op: "add-occurrence", id, kind: item.kind, name, source: item.source } };
}

/** A system: its sheet, what is selected, and what is wrong. */
export function SystemPage({ user }: { user: User | null }) {
  const { systemId = "" } = useParams();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const selected = params.get("select");
  const select = useCallback((id: string | null) => setParams((now) => {
    const next = new URLSearchParams(now);
    if (id) next.set("select", id); else next.delete("select");
    return next;
  }, { replace: true }), [setParams]);
  const { copy, record, view, saving, failure, notice, canUndo, canRedo, error, changes } = useSystem(systemId);
  const request = useMemo(() => readTraceParams(params), [params]);
  const follow = useCallback((next: TraceRequest | null) => setParams((now) => withTrace(now, next)), [setParams]);
  const { trace, error: untraced } = useTrace(systemId, record?.etag ?? null, request);
  const [finding, setFinding] = useState(false);
  const [tool, setTool] = useState<SheetTool>("select");
  const [adding, setAdding] = useState(false);
  const [placing, setPlacing] = useState<SystemAddable | null>(null);
  const [reviewing, setReviewing] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [fit, setFit] = useState(0);
  const [zoom, setZoom] = useState(0);
  // Bumped by Escape: the sheet drops whatever it was in the middle of.
  const [cancelled, setCancelled] = useState(0);
  const canEdit = canManageProjects(user?.role);
  const document = record?.document;
  const lit = useMemo(() => (trace && document ? sheetTrace(trace.segments, document) : null), [trace, document]);

  useEffect(() => { if (notice) toast.error(notice.message); }, [notice]);

  const remove = (id: string) => {
    const ops = document ? deleteOps(document, id) : [];
    if (!canEdit || !ops.length) return;
    copy.apply(ops);
    select(null);
  };
  const pickTool = (next: SheetTool) => { setPlacing(null); setTool(next); };
  const edits = (run: () => void) => () => { if (canEdit) run(); };
  useHotkeys([
    { combo: "v", handler: () => pickTool("select") },
    { combo: "w", handler: edits(() => pickTool("link")) },
    { combo: "b", handler: edits(() => pickTool("mate")) },
    { combo: "e", handler: edits(() => pickTool("export")) },
    { combo: "a", handler: edits(() => setAdding(true)) },
    { combo: "mod+f", handler: () => setFinding(true) },
    { combo: "f", handler: () => setFit((n) => n + 1) },
    { combo: "shift+f", handler: () => setZoom((n) => n + 1) },
    { combo: "mod+z", handler: copy.undo },
    { combo: "mod+shift+z", handler: copy.redo },
    { combo: "delete", handler: () => { if (selected) remove(selected); } },
    { combo: "backspace", handler: () => { if (selected) remove(selected); } },
    { combo: "escape", handler: () => {
      setCancelled((n) => n + 1);
      if (placing || tool !== "select") pickTool("select");
      else if (selected) select(null);
      else if (request) follow(null);
    } },
  ]);

  if (!record || !document || !view) {
    return (
      <div className="flex h-app-viewport items-center justify-center text-sm text-muted-foreground">
        {error ? <span className="text-destructive">{error.message}</span> : <Loader2 className="size-5 animate-spin" aria-label="Loading" />}
      </div>
    );
  }

  const place = (at: Point) => {
    if (!placing) return;
    const taken = sheetGeometry(document, view).items;
    const spot = clearSpot(at, { w: 30.48, h: 20.32 }, taken);
    const { id, op } = placeOp(document, placing);
    copy.apply([op, { op: "set-layout", items: { [id]: spot } }]);
    setPlacing(null);
    select(id);
  };
  const layout = (id: string, patch: object) => copy.apply([{ op: "set-layout", items: { [id]: { ...document.layout?.[id], ...patch } } }]);
  const show = (id: string) => { select(id); setZoom((n) => n + 1); };
  const revision = record.latestRevision ? `Revision ${record.latestRevision.number}${record.unexportedChanges ? " · edited" : ""}` : "Not exported";

  return (
    <div className="flex h-app-viewport flex-col bg-background text-foreground">
      <header className="flex h-12 shrink-0 items-center gap-2 border-b px-3">
        <Button variant="ghost" size="icon-sm" title="Systems" aria-label="Systems" onClick={() => navigate("/?section=systems")}><ArrowLeft /></Button>
        <h1 className="truncate text-sm font-semibold">{record.name}</h1>
        <span className="shrink-0 text-xs text-muted-foreground">{revision}</span>
        <div className="ml-auto flex items-center gap-1.5">
          <Button variant="outline" size="sm" title={FIND_KEYS} onClick={() => setFinding(true)}><Search /> Find net</Button>
          {view.status === "pending" ? <span className="flex items-center gap-1.5 text-xs text-muted-foreground"><Loader2 className="size-3 animate-spin" /> Reading boards</span> : null}
          {failure ? (
            <span role="alert" className="flex items-center gap-1.5 text-xs text-destructive">
              <span className="max-w-96 truncate" title={failure.message}>{`Not saved: ${failure.message}`}</span>
              <Button size="xs" variant="outline" onClick={copy.retry}>Retry</Button>
              <Button size="xs" variant="ghost" onClick={copy.discard}>Discard</Button>
            </span>
          ) : canEdit ? <span className="text-xs text-muted-foreground">{saving ? "Saving…" : "Saved"}</span> : null}
          <Button variant="ghost" size="icon-sm" title={`Undo (${UNDO_KEYS})`} aria-label="Undo" disabled={!canUndo} onClick={copy.undo}><Undo2 /></Button>
          <Button variant="ghost" size="icon-sm" title={`Redo (${REDO_KEYS})`} aria-label="Redo" disabled={!canRedo} onClick={copy.redo}><Redo2 /></Button>
          {changes.length > 0 ? (
            <Button variant="secondary" size="sm" onClick={() => setReviewing(true)}><GitPullRequestArrow /> {`Updates ${changes.length}`}</Button>
          ) : null}
          <Button size="sm" disabled={!canEdit || saving || failure !== null} onClick={() => setExporting(true)}>Export revision</Button>
        </div>
      </header>
      <div className="flex min-h-0 flex-1">
        <div className="flex min-w-0 flex-1 flex-col">
          <SystemSheet key={systemId} systemId={systemId} name={record.name} revision={revision} document={document} view={view}
            selected={selected} trace={lit} onSelect={select} tool={tool} onTool={setTool} canEdit={canEdit} cancelled={cancelled}
            placing={placing?.name ?? null} onPlace={place} onAdd={() => setAdding(true)}
            onMove={(id, at) => layout(id, at)}
            onConnect={(kind, a, b) => {
              const id = nextId(kind === "mate" ? "m" : "l", usedIds(document));
              copy.apply([{ op: "connect", id, kind, a, b }]);
              select(id);
            }}
            onUnfold={(occ, conn) => {
              const open = document.layout?.[occ]?.unfolded ?? [];
              layout(occ, { unfolded: open.includes(conn) ? open.filter((c) => c !== conn) : [...open, conn] });
            }}
            onGroup={(occ, conn, pins, name) => {
              const id = nextId("sp", usedIds(document));
              copy.apply([{ op: "add-subport", id, occ, conn, name, pins }]);
              select(id);
            }}
            onSetSubportPins={(id, pins) => copy.apply([{ op: "set-subport-pins", id, pins }])}
            onExport={(end, name) => {
              const id = nextId("x", usedIds(document));
              copy.apply([{ op: "export", id, name, end }]);
              select(id);
            }}
            onOpen={(id) => {
              const block = document.occurrences?.find((o) => o.id === id);
              const url = block && sourceUrl(block);
              if (url) navigate(url);
            }}
            onDelete={remove} fitRequest={fit} zoomRequest={zoom} onFit={() => setFit((n) => n + 1)} />
          <ProblemsPanel findings={view.findings} canEdit={canEdit} onShow={show} onApply={copy.apply} />
        </div>
        <ResizablePanel side="right" storageKey="prism.system.rail" defaultWidth={340} minWidth={280} maxWidth={640} aria-label="Selection"
          className="bg-card">
          <div className="min-h-0 flex-1 overflow-y-auto">
            {request ? (
              <TracePanel request={request} trace={trace} error={untraced} onSelect={show} onTrace={follow} onClose={() => follow(null)} />
            ) : (
              <SystemRail record={record} view={view} selected={selected} canEdit={canEdit} onSelect={select}
                onTrace={(start) => follow({ start, through: [] })} onApply={copy.apply} onDelete={remove} />
            )}
          </div>
        </ResizablePanel>
      </div>
      <AddPalette open={adding} onOpenChange={setAdding} systemId={systemId} onPick={(item) => { setTool("select"); setPlacing(item); }} />
      <NetPalette open={finding} onOpenChange={setFinding} systemId={systemId} etag={record.etag} onPick={(start) => follow({ start, through: [] })} />
      <ChangeReview open={reviewing} onOpenChange={setReviewing} changes={changes} canEdit={canEdit}
        onAccept={(change) => copy.apply([change.accept])} onSelect={show} />
      {exporting ? <ExportDialog record={record} onOpenChange={setExporting} /> : null}
    </div>
  );
}
