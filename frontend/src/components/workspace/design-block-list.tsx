import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Blocks, CircleAlert, Loader2, RefreshCw, Search, Upload } from "lucide-react";
import { toast } from "sonner";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { FileInput } from "@/components/ui/file-input";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PermissionHint } from "@/components/ui/permission-hint";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { WORKFLOW_BADGE_TITLE, WORKFLOW_BADGE_VARIANT, WORKFLOW_LABEL } from "@/lib/catalog-badges";
import { invalidateServerState, useServerState } from "@/lib/server-state";
import { canWriteCatalog } from "@/lib/roles";
import { cn } from "@/lib/utils";
import type { User } from "@/types/auth";
import type { WorkflowStage } from "@/types/catalog";
import { importDesignBlocks, listDesignBlocks } from "./design-blocks-client";
import { EmptyState, formatDate } from "./library-component-chrome";
import { LibraryPager } from "./library-pager";

const PAGE_SIZE = 50;
const GRID = "minmax(12rem,2fr) minmax(8rem,1fr) minmax(10rem,2fr) 7rem 6rem 9rem";

export function DesignBlockStageBadge({ stage }: { stage: WorkflowStage }) {
  return <Badge variant={WORKFLOW_BADGE_VARIANT[stage]} title={WORKFLOW_BADGE_TITLE[stage]}>{WORKFLOW_LABEL[stage]}</Badge>;
}

/** Every design block in the library, filtered by the URL (`blocksQ`, `blocksStage`, `blocksPage`). */
export function DesignBlockList({ user, onOpenBlock }: { user: User | null; onOpenBlock: (blockId: string) => void }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const query = searchParams.get("blocksQ") ?? "";
  const stage = searchParams.get("blocksStage") ?? "";
  const page = Math.max(1, Number(searchParams.get("blocksPage") ?? "1") || 1);
  const [importOpen, setImportOpen] = useState(false);
  const canImport = canWriteCatalog(user?.role);

  const listing = useServerState(
    ["catalog", "design-blocks", "list", query, stage, page],
    (signal) => listDesignBlocks({ q: query, stage, limit: PAGE_SIZE, offset: (page - 1) * PAGE_SIZE }, signal),
    { keepPrevious: true },
  );
  const items = listing.data?.items ?? [];
  const total = listing.data?.total ?? 0;
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const updateParams = (changes: Record<string, string | null>) => {
    setSearchParams((current) => {
      const updated = new URLSearchParams(current);
      for (const [key, value] of Object.entries(changes)) {
        if (value) updated.set(key, value);
        else updated.delete(key);
      }
      return updated;
    }, { replace: true });
  };

  return (
    <div className="flex h-full min-h-0 flex-col">
      <header className="flex shrink-0 flex-wrap items-center gap-2 border-b px-4 py-2">
        <div className="relative w-72">
          <Search className="pointer-events-none absolute left-2 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <Input
            aria-label="Search design blocks"
            className="h-8 pl-7"
            placeholder="Name, library, description, keywords"
            value={query}
            onChange={(event) => updateParams({ blocksQ: event.target.value || null, blocksPage: null })}
          />
        </div>
        <Select value={stage || "all"} onValueChange={(value) => updateParams({ blocksStage: value === "all" ? null : value, blocksPage: null })}>
          <SelectTrigger size="sm" aria-label="Filter by workflow"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Any workflow</SelectItem>
            {Object.entries(WORKFLOW_LABEL).map(([value, label]) => <SelectItem key={value} value={value}>{label}</SelectItem>)}
          </SelectContent>
        </Select>
        <div className="ml-auto flex items-center gap-1.5">
          <Button size="icon-sm" variant="outline" aria-label="Refresh design blocks" title="Refresh" disabled={listing.fetching}
            onClick={() => void listing.refresh()}>
            <RefreshCw className={cn("h-3.5 w-3.5", listing.fetching && "animate-spin")} />
          </Button>
          <PermissionHint blocked={!canImport} action="import design blocks" allowedRoles={["designer", "admin"]}>
            <Button size="sm" disabled={!canImport} onClick={() => setImportOpen(true)}><Upload className="h-3.5 w-3.5" /> Import</Button>
          </PermissionHint>
        </div>
      </header>

      <div className="flex min-h-0 flex-1 flex-col p-4">
        {listing.error && !listing.data ? (
          <Alert variant="destructive" className="max-w-xl self-center">
            <CircleAlert />
            <AlertTitle>Design blocks not loaded</AlertTitle>
            <AlertDescription>{listing.error.message}</AlertDescription>
          </Alert>
        ) : listing.loading ? (
          <div className="flex min-h-64 flex-1 items-center justify-center text-muted-foreground" aria-label="Loading"><Loader2 className="h-4 w-4 animate-spin" /></div>
        ) : items.length === 0 ? (
          <EmptyState icon={Blocks} title={query || stage ? "No design block matches these filters" : "No design blocks yet. Import a KiCad design block library."} />
        ) : (
          <div className="flex min-h-0 flex-1 flex-col border">
            <div className="themed-scrollbar min-h-0 flex-1 overflow-auto">
              <div className="sticky top-0 z-10 grid items-center gap-3 border-b bg-muted px-3 py-2 text-xs font-medium text-muted-foreground" style={{ gridTemplateColumns: GRID }}>
                <span>Block</span><span>Library</span><span>Description</span><span>Workflow</span><span>Content</span><span>Revision / Updated</span>
              </div>
              {items.map((block) => (
                <button
                  key={block.id}
                  type="button"
                  className="grid h-14 w-full items-center gap-3 border-b px-3 text-left transition-colors hover:bg-muted/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
                  style={{ gridTemplateColumns: GRID }}
                  onClick={() => onOpenBlock(block.id)}
                >
                  <div className="min-w-0"><p className="truncate text-sm font-medium">{block.name}</p><p className="truncate text-xs text-muted-foreground" title="KiCad library ID after the desktop agent installs it">{block.kicad_lib_id}</p></div>
                  <span className="truncate text-xs">{block.library}</span>
                  <span className="truncate text-xs text-muted-foreground" title={block.description}>{block.description || "—"}</span>
                  <div className="flex min-w-0"><DesignBlockStageBadge stage={block.workflow_stage} /></div>
                  <span className="text-xs">{block.has_board ? "Schematic + board" : "Schematic"}</span>
                  <div className="min-w-0"><p className="text-xs font-medium">v{block.version}</p><p className="truncate text-xs text-muted-foreground">{formatDate(block.updated_at)}</p></div>
                </button>
              ))}
            </div>
            <LibraryPager
              label="Design block pagination"
              page={page}
              pages={pages}
              first={(page - 1) * PAGE_SIZE + 1}
              last={(page - 1) * PAGE_SIZE + items.length}
              total={total}
              disabled={listing.fetching}
              onPage={(target) => updateParams({ blocksPage: target > 1 ? String(target) : null })}
            />
          </div>
        )}
      </div>

      <ImportDesignBlocksDialog open={importOpen} onOpenChange={setImportOpen} onImported={(blockId) => { setImportOpen(false); onOpenBlock(blockId); }} />
    </div>
  );
}

function ImportDesignBlocksDialog({
  open,
  onOpenChange,
  onImported,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onImported: (firstBlockId: string) => void;
}) {
  const [archive, setArchive] = useState<File | null>(null);
  const [library, setLibrary] = useState("");
  const [importing, setImporting] = useState(false);

  const submit = async () => {
    if (!archive) return;
    setImporting(true);
    try {
      const blocks = await importDesignBlocks(archive, library.trim());
      toast.success(blocks.length === 1 ? `Imported ${blocks[0].name}.` : `Imported ${blocks.length} design blocks.`);
      await invalidateServerState(["catalog", "design-blocks"]);
      setArchive(null);
      setLibrary("");
      if (blocks[0]) onImported(blocks[0].id);
    } catch (reason) {
      toast.error(reason instanceof Error ? reason.message : String(reason));
    } finally {
      setImporting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(next) => { if (!importing) onOpenChange(next); }}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Import design blocks</DialogTitle>
          <DialogDescription>
            A zip of a KiCad <code>.kicad_blocks</code> library, or of one or more <code>.kicad_block</code> directories.
            Each block starts a new draft; Prism keeps its KiCad files byte for byte.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="design-block-archive">Archive</Label>
            <FileInput id="design-block-archive" accept=".zip,application/zip" value={archive} onValueChange={setArchive} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="design-block-library">Library</Label>
            <Input id="design-block-library" value={library} onChange={(event) => setLibrary(event.target.value)}
              placeholder="From the archive's .kicad_blocks name" />
            <p className="text-xs text-muted-foreground">Letters, digits, "_" and "-". KiCad shows the library as Prism_&lt;library&gt;.</p>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" disabled={importing} onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button disabled={!archive || importing} onClick={() => void submit()}>
            {importing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />} Import
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
