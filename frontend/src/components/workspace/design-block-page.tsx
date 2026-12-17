import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { ArrowLeft, Boxes, CircleAlert, Download, ExternalLink, FileUp, History, Pencil, Workflow } from "lucide-react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PermissionHint } from "@/components/ui/permission-hint";
import { StudioTabsList, StudioTabsTrigger } from "@/components/ui/studio-tabs";
import { Tabs } from "@/components/ui/tabs";
import { WORKFLOW_LABEL } from "@/lib/catalog-badges";
import { allowedWorkflowTransitionsFrom, canWriteCatalog } from "@/lib/roles";
import { invalidateServerState, useServerState } from "@/lib/server-state";
import type { User } from "@/types/auth";
import type { WorkflowStage } from "@/types/catalog";
import type { DesignBlock, DesignBlockPart, DesignBlockPartStatus } from "@/types/design-blocks";
import { DesignBlockFilesDialog, DesignBlockMetadataDialog, DesignBlockTransitionDialog } from "./design-block-dialogs";
import { DesignBlockStageBadge } from "./design-block-list";
import { DesignBlockViewer } from "./design-block-viewer";
import {
  designBlockFileUrl,
  getDesignBlock,
  getDesignBlockAudit,
  getDesignBlockUsage,
  listDesignBlockRevisions,
} from "./design-blocks-client";
import { DefinitionRows, EmptyState, LoadingState, PanelCard, formatDate, humanize, shortHash } from "./library-component-chrome";

type BlockTab = "overview" | "revisions" | "usage" | "audit";
const TABS: Array<[BlockTab, string]> = [["overview", "Overview"], ["revisions", "Revisions"], ["usage", "Where used"], ["audit", "Audit"]];

const PART_STATUS: Record<DesignBlockPartStatus, { label: string; variant: "success" | "warning" | "destructive" | "secondary" }> = {
  current: { label: "Released", variant: "success" },
  update_available: { label: "Newer release", variant: "warning" },
  unreleased: { label: "Not released", variant: "warning" },
  retired: { label: "Retired", variant: "destructive" },
  unknown_revision: { label: "Unknown revision", variant: "destructive" },
  unknown_component: { label: "Unknown component", variant: "destructive" },
  not_in_catalog: { label: "Not in catalog", variant: "warning" },
};

const refreshBlocks = () => void invalidateServerState(["catalog", "design-blocks"]);

/** One design block: its files in the viewer, metadata, catalog links, workflow, history and use. */
export function DesignBlockPage({
  blockId,
  user,
  onBack,
  onOpenComponent,
}: {
  blockId: string;
  user: User | null;
  onBack: () => void;
  onOpenComponent: (componentId: string) => void;
}) {
  const [searchParams, setSearchParams] = useSearchParams();
  const tab = (TABS.find(([value]) => value === searchParams.get("blockTab"))?.[0] ?? "overview") as BlockTab;
  const read = useServerState(["catalog", "design-blocks", blockId], (signal) => getDesignBlock(blockId, signal));
  // Each dialog keeps the block as it was when it opened: a decision names the
  // revision the user saw, and the server refuses it once another is current.
  const [dialog, setDialog] = useState<{ kind: "metadata" | "files" | WorkflowStage; block: DesignBlock } | null>(null);

  const setTab = (next: BlockTab) =>
    setSearchParams((current) => {
      const updated = new URLSearchParams(current);
      updated.set("blockTab", next);
      return updated;
    });

  if (read.error && !read.data) {
    return (
      <div className="p-4">
        <Button size="sm" variant="ghost" onClick={onBack}><ArrowLeft className="h-4 w-4" /> Design blocks</Button>
        <Alert variant="destructive" className="mt-4 max-w-xl"><CircleAlert /><AlertTitle>Design block not loaded</AlertTitle><AlertDescription>{read.error.message}</AlertDescription></Alert>
      </div>
    );
  }
  const block = read.data;
  if (!block) return <LoadingState label="Loading design block" />;

  const revision = block.current_revision;
  const canEdit = canWriteCatalog(user?.role);
  const transitions = allowedWorkflowTransitionsFrom(user?.role, revision.workflow_stage);

  return (
    <div className="flex h-full min-h-0 flex-col">
      <header className="flex shrink-0 flex-wrap items-center gap-2 border-b px-3 py-2">
        <Button size="icon-sm" variant="ghost" aria-label="Back to design blocks" onClick={onBack}><ArrowLeft className="h-4 w-4" /></Button>
        <div className="min-w-0">
          <h1 className="truncate text-sm font-semibold">{block.name}</h1>
          <p className="truncate text-xs text-muted-foreground" title="KiCad library ID after the desktop agent installs it">{block.kicad_lib_id}</p>
        </div>
        <DesignBlockStageBadge stage={revision.workflow_stage} />
        <Badge variant="outline">v{revision.version}</Badge>
        {block.released_revision_id && block.released_revision_id !== revision.id ? <Badge variant="secondary" title="KiCad gets the released revision until this one is released">An earlier revision is released</Badge> : null}
        <div className="ml-auto flex flex-wrap items-center gap-1.5">
          <PermissionHint blocked={!canEdit} action="edit design blocks" allowedRoles={["designer", "admin"]}>
            <Button size="sm" variant="outline" disabled={!canEdit} onClick={() => setDialog({ kind: "metadata", block })}><Pencil className="h-3.5 w-3.5" /> Edit</Button>
          </PermissionHint>
          <PermissionHint blocked={!canEdit} action="replace design block files" allowedRoles={["designer", "admin"]}>
            <Button size="sm" variant="outline" disabled={!canEdit} onClick={() => setDialog({ kind: "files", block })}><FileUp className="h-3.5 w-3.5" /> Replace files</Button>
          </PermissionHint>
          {transitions.map((target) => (
            <Button key={target} size="sm" variant={target === "archived" ? "outline" : "default"} onClick={() => setDialog({ kind: target, block })}>
              <Workflow className="h-3.5 w-3.5" /> {target === "in_progress" && revision.workflow_stage === "qa_review" ? "Request changes" : `Move to ${WORKFLOW_LABEL[target]}`}
            </Button>
          ))}
        </div>
      </header>
      <Tabs value={tab} activationMode="manual" className="shrink-0 border-b px-2">
        <StudioTabsList aria-label="Design block sections">
          {TABS.map(([value, label]) => <StudioTabsTrigger key={value} value={value} onClick={() => setTab(value)}>{label}</StudioTabsTrigger>)}
        </StudioTabsList>
      </Tabs>
      <div className="min-h-0 flex-1 overflow-auto">
        {tab === "overview" ? <OverviewTab block={block} onOpenComponent={onOpenComponent} /> : null}
        {tab === "revisions" ? <RevisionsTab block={block} /> : null}
        {tab === "usage" ? <UsageTab blockId={block.id} /> : null}
        {tab === "audit" ? <AuditTab blockId={block.id} /> : null}
      </div>

      <DesignBlockTransitionDialog
        block={dialog?.block ?? block}
        target={dialog && dialog.kind !== "metadata" && dialog.kind !== "files" ? dialog.kind : null}
        user={user}
        onClose={() => setDialog(null)}
        onChanged={refreshBlocks}
      />
      {dialog?.kind === "metadata" ? <DesignBlockMetadataDialog block={dialog.block} open onClose={() => setDialog(null)} onChanged={refreshBlocks} /> : null}
      {dialog?.kind === "files" ? <DesignBlockFilesDialog block={dialog.block} open onClose={() => setDialog(null)} onChanged={refreshBlocks} /> : null}
    </div>
  );
}

function OverviewTab({ block, onOpenComponent }: { block: DesignBlock; onOpenComponent: (componentId: string) => void }) {
  const revision = block.current_revision;
  const parts = revision.parts ?? [];
  const attention = parts.filter((part) => part.status !== "current").length;
  return (
    <div className="grid min-h-full gap-3 p-3 xl:grid-cols-[minmax(0,2fr)_minmax(20rem,1fr)]">
      <div className="h-[70vh] min-h-[24rem] overflow-hidden border">
        <DesignBlockViewer blockId={block.id} revisionId={revision.id} blockName={block.name} hasBoard={revision.has_board} />
      </div>
      <div className="space-y-3">
        <PanelCard title="Block">
          <DefinitionRows rows={[
            { label: "Library", value: block.library },
            { label: "Description", value: revision.description },
            { label: "Keywords", value: revision.keywords },
            ...Object.entries(revision.fields).map(([name, value]) => ({ label: name, value })),
            { label: "Content", value: revision.has_board ? "Schematic and board" : "Schematic" },
            { label: "Manifest", value: <span className="font-mono" title={revision.manifest_hash}>{shortHash(revision.manifest_hash)}</span> },
          ]} />
          <div className="mt-3 flex flex-wrap gap-1.5">
            <FileLink block={block} kind="schematic" label=".kicad_sch" />
            {revision.has_board ? <FileLink block={block} kind="board" label=".kicad_pcb" /> : null}
            <FileLink block={block} kind="metadata" label=".json" />
          </div>
        </PanelCard>
        <PanelCard title={attention ? `Catalog parts (${attention} need attention)` : "Catalog parts"}>
          {parts.length === 0 ? <EmptyState icon={Boxes} title="No parts in this block" /> : (
            <ul className="divide-y text-xs">
              {parts.map((part) => <PartRow key={`${part.symbol_uuid}:${part.reference}`} part={part} onOpenComponent={onOpenComponent} />)}
            </ul>
          )}
        </PanelCard>
      </div>
    </div>
  );
}

function FileLink({ block, kind, label }: { block: DesignBlock; kind: "schematic" | "board" | "metadata"; label: string }) {
  return (
    <Button asChild size="sm" variant="outline">
      <a href={designBlockFileUrl(block.id, block.current_revision.id, kind)} download><Download className="h-3.5 w-3.5" /> {label}</a>
    </Button>
  );
}

function PartRow({ part, onOpenComponent }: { part: DesignBlockPart; onOpenComponent: (componentId: string) => void }) {
  const status = PART_STATUS[part.status];
  return (
    <li className="flex items-center gap-2 py-1.5">
      <span className="w-12 shrink-0 font-medium">{part.reference}</span>
      <span className="min-w-0 flex-1 truncate" title={part.lib_id}>
        {part.component_id && part.component_name ? (
          <button type="button" className="truncate text-left underline-offset-2 hover:underline" onClick={() => onOpenComponent(part.component_id)}>
            {part.component_name}{part.component_mpn ? ` · ${part.component_mpn}` : ""}
          </button>
        ) : part.lib_id}
      </span>
      <Badge variant={status.variant} title={part.basis ? `Matched by ${humanize(part.basis)}` : undefined}>{status.label}</Badge>
    </li>
  );
}

function RevisionsTab({ block }: { block: DesignBlock }) {
  const read = useServerState(["catalog", "design-blocks", block.id, "revisions"], (signal) => listDesignBlockRevisions(block.id, signal));
  if (read.error) return <EmptyState icon={History} title={read.error.message} />;
  if (!read.data) return <LoadingState label="Loading revisions" />;
  return (
    <ul className="divide-y p-3 text-sm">
      {read.data.map((revision) => (
        <li key={revision.id} className="flex flex-wrap items-center gap-2 py-2">
          <Badge variant="outline">v{revision.version}</Badge>
          <DesignBlockStageBadge stage={revision.workflow_stage} />
          {revision.id === block.released_revision_id ? <Badge variant="success">In KiCad</Badge> : null}
          <span className="min-w-0 flex-1 truncate">{revision.change_summary}</span>
          <span className="font-mono text-xs text-muted-foreground" title={`Manifest ${revision.manifest_hash}`}>{shortHash(revision.manifest_hash, 12)}</span>
          <span className="text-xs text-muted-foreground">{revision.created_by || "—"} · {formatDate(revision.created_at)}</span>
        </li>
      ))}
    </ul>
  );
}

function UsageTab({ blockId }: { blockId: string }) {
  const read = useServerState(["catalog", "design-blocks", blockId, "usage"], (signal) => getDesignBlockUsage(blockId, signal));
  if (read.error) return <EmptyState icon={Boxes} title={read.error.message} />;
  if (!read.data) return <LoadingState label="Loading where used" />;
  if (read.data.length === 0) {
    return <EmptyState icon={Boxes} title="No scanned project places this block. KiCad records a block when it is placed as a group." />;
  }
  return (
    <ul className="divide-y p-3 text-sm">
      {read.data.map((use) => (
        <li key={use.project_id} className="flex flex-wrap items-center gap-2 py-2">
          <span className="min-w-0 flex-1 truncate font-medium">{use.project_name}</span>
          <span className="text-xs">{use.documents.map(humanize).join(" and ")} · {use.groups} {use.groups === 1 ? "placement" : "placements"}</span>
          <span className="font-mono text-xs text-muted-foreground" title={use.commit}>{shortHash(use.commit, 8)}</span>
          <span className="text-xs text-muted-foreground">scanned {formatDate(use.scanned_at)}</span>
          <Button asChild size="sm" variant="outline">
            <a href={`/project/${encodeURIComponent(use.project_id)}?commit=${encodeURIComponent(use.commit)}`}>Open project <ExternalLink className="h-3 w-3" /></a>
          </Button>
        </li>
      ))}
    </ul>
  );
}

function AuditTab({ blockId }: { blockId: string }) {
  const read = useServerState(["catalog", "design-blocks", blockId, "audit"], (signal) => getDesignBlockAudit(blockId, signal));
  if (read.error) return <EmptyState icon={History} title={read.error.message} />;
  if (!read.data) return <LoadingState label="Loading audit trail" />;
  return (
    <ol className="divide-y p-3 text-sm">
      {read.data.map((event) => (
        <li key={event.id} className="grid gap-1 py-2 sm:grid-cols-[3rem_12rem_1fr_auto] sm:items-center">
          <span className="text-xs text-muted-foreground">#{event.sequence}</span>
          <span className="font-medium">{humanize(event.event_type)}</span>
          <span className="truncate text-xs text-muted-foreground">{auditSummary(event.details)}</span>
          <span className="text-xs text-muted-foreground">{event.actor || "—"} · {formatDate(event.created_at)}</span>
        </li>
      ))}
    </ol>
  );
}

const stageLabel = (stage: string) => WORKFLOW_LABEL[stage as WorkflowStage] ?? humanize(stage);

function auditSummary(details: Record<string, unknown>): string {
  if (typeof details.from === "string" && typeof details.to === "string") {
    const note = typeof details.review_note === "string" && details.review_note ? ` — ${details.review_note}` : "";
    const override = typeof details.self_approval_override_reason === "string" && details.self_approval_override_reason
      ? ` (override: ${details.self_approval_override_reason})`
      : "";
    return `${stageLabel(details.from)} → ${stageLabel(details.to)}${note}${override}`;
  }
  return typeof details.change_summary === "string" ? `v${String(details.version ?? "")} ${details.change_summary}` : "";
}
