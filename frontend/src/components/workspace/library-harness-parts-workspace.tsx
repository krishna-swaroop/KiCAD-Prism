import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Cable, CircleAlert, FilterX, Loader2, Plus, RefreshCw, Search, X } from "lucide-react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PermissionHint } from "@/components/ui/permission-hint";
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from "@/components/ui/select";
import { WORKFLOW_BADGE_TITLE, WORKFLOW_BADGE_VARIANT } from "@/lib/catalog-badges";
import { canWriteCatalog } from "@/lib/roles";
import { useServerState } from "@/lib/server-state";
import { cn } from "@/lib/utils";
import type { User } from "@/types/auth";
import type { WorkflowStage } from "@/types/catalog";

import { searchHarnessParts } from "./catalog-client";
import { formatDate } from "./library-component-chrome";
import { HarnessPartDialog } from "./library-harness-part-dialog";
import { HARNESS_TYPES, harnessTypeLabel, listCells } from "./library-harness-part-facts";
import { LibraryPager } from "./library-pager";

const PAGE_SIZE = 50;
const STAGES: Record<WorkflowStage, string> = { open: "Open", in_progress: "In progress", qa_review: "QA review", done: "Approved", released: "Released", archived: "Archived" };
const GRID = "minmax(200px,2fr) minmax(130px,1fr) minmax(100px,0.8fr) minmax(190px,1.5fr) minmax(130px,1fr) 100px minmax(150px,1fr)";
const SIZES = {
  AWG: [32, 30, 28, 26, 24, 22, 20, 18, 16, 14, 12, 10, 8, 6, 4, 2].map((awg) => `${awg} AWG`),
  "mm²": [0.05, 0.08, 0.14, 0.25, 0.35, 0.5, 0.75, 1, 1.5, 2.5, 4, 6, 10, 16, 25, 35].map((mm2) => `${mm2} mm²`),
};
/** The address keeps what is filtered by; another section's filters have their own names. */
const KEYS = { q: "harnessQ", type: "harnessType", size: "harnessSize", family: "harnessFamily", workflow_stage: "harnessWorkflow", page: "harnessPage" } as const;
type Filter = Exclude<keyof typeof KEYS, "q" | "page">;

/** Housings, contacts, wire, cables and everything else a harness is made of. */
export function LibraryHarnessPartsWorkspace({ user, onOpenPart }: { user: User | null; onOpenPart: (id: string) => void }) {
  const [params, setParams] = useSearchParams();
  const at = (name: keyof typeof KEYS) => params.get(KEYS[name]) ?? "";
  const query = at("q");
  const page = Math.max(1, Number.parseInt(at("page") || "1", 10) || 1);
  const [typed, setTyped] = useState(query);
  const [creating, setCreating] = useState(false);
  const canCreate = canWriteCatalog(user?.role);

  const update = (values: Partial<Record<keyof typeof KEYS, string>>) => setParams((now) => {
    const next = new URLSearchParams(now);
    for (const [name, value] of Object.entries({ page: "", ...values })) {
      const key = KEYS[name as keyof typeof KEYS];
      if (value) next.set(key, value); else next.delete(key);
    }
    return next;
  });
  useEffect(() => setTyped(query), [query]);
  useEffect(() => {
    if (typed.trim() === query) return undefined;
    const timer = window.setTimeout(() => setParams((now) => {
      const next = new URLSearchParams(now);
      if (typed.trim()) next.set(KEYS.q, typed.trim()); else next.delete(KEYS.q);
      next.delete(KEYS.page);
      return next;
    }, { replace: true }), 250);
    return () => window.clearTimeout(timer);
  }, [typed, query, setParams]);

  const filters = (["type", "size", "family", "workflow_stage"] as const).flatMap((name) => (at(name) ? [[name, at(name)]] : []));
  const asked = new URLSearchParams([...(query ? [["q", query]] : []), ...filters, ["page", String(page)], ["page_size", String(PAGE_SIZE)]]).toString();
  const read = useServerState(["catalog", "harness-parts", asked], (signal) => searchHarnessParts(new URLSearchParams(asked), signal), { keepPrevious: true });
  const parts = read.data?.items ?? [];
  const total = read.data?.total ?? 0;
  const busy = read.loading || read.fetching;
  const clear = () => { setTyped(""); update({ q: "", type: "", size: "", family: "", workflow_stage: "" }); };
  const choose = (name: Filter) => ({ value: at(name) || "all", onValueChange: (value: string) => update({ [name]: value === "all" ? "" : value }) });
  const family = at("family");
  const families = read.data?.families ?? [];

  return (
    <div className="flex h-full min-h-0 flex-col bg-background">
      <header className="flex shrink-0 flex-wrap items-center gap-2 border-b bg-card px-3 py-2">
        <div className="relative min-w-40 flex-1 lg:max-w-sm">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input data-shortcut-search aria-label="Search harness parts" value={typed} onChange={(event) => setTyped(event.target.value)} placeholder="Search" className="h-8 pl-8 pr-8 text-xs" />
          {typed ? <Button size="icon-sm" variant="ghost" aria-label="Clear search" title="Clear" className="absolute right-0.5 top-0" onClick={() => setTyped("")}><X className="h-3.5 w-3.5" /></Button> : null}
        </div>
        <Select {...choose("type")}>
          <SelectTrigger size="sm" aria-label="Filter by type"><SelectValue /></SelectTrigger>
          <SelectContent><SelectItem value="all">Any type</SelectItem>{Object.entries(HARNESS_TYPES).map(([value, label]) => <SelectItem key={value} value={value}>{label}</SelectItem>)}</SelectContent>
        </Select>
        <Select {...choose("size")}>
          <SelectTrigger size="sm" aria-label="Filter by wire size"><SelectValue>{at("size") || "Any wire size"}</SelectValue></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Any wire size</SelectItem>
            {Object.entries(SIZES).map(([unit, sizes]) => <SelectGroup key={unit}><SelectLabel>{unit}</SelectLabel>{sizes.map((size) => <SelectItem key={size} value={size}>{size}</SelectItem>)}</SelectGroup>)}
          </SelectContent>
        </Select>
        {families.length || family ? (
          <Select {...choose("family")}>
            <SelectTrigger size="sm" aria-label="Filter by contact family" className="max-w-48"><SelectValue>{family || "Any family"}</SelectValue></SelectTrigger>
            <SelectContent><SelectItem value="all">Any family</SelectItem>{families.map((name) => <SelectItem key={name} value={name}>{name}</SelectItem>)}</SelectContent>
          </Select>
        ) : null}
        <Select {...choose("workflow_stage")}>
          <SelectTrigger size="sm" aria-label="Filter by workflow"><SelectValue /></SelectTrigger>
          <SelectContent><SelectItem value="all">Any workflow</SelectItem>{Object.entries(STAGES).map(([value, label]) => <SelectItem key={value} value={value}>{label}</SelectItem>)}</SelectContent>
        </Select>
        {filters.length ? <Button size="icon-sm" variant="ghost" aria-label="Clear filters" title="Clear filters" onClick={clear}><FilterX className="h-3.5 w-3.5" /></Button> : null}
        <div className="ml-auto flex items-center gap-1.5">
          <Button size="icon-sm" variant="outline" aria-label="Refresh harness parts" title="Refresh" disabled={busy} onClick={() => void read.refresh()}><RefreshCw className={cn("h-3.5 w-3.5", busy && "animate-spin")} /></Button>
          <PermissionHint blocked={!canCreate} action="create harness parts" allowedRoles={["designer", "admin"]}>
            <Button size="sm" disabled={!canCreate} onClick={() => setCreating(true)}><Plus className="h-3.5 w-3.5" /> New</Button>
          </PermissionHint>
        </div>
      </header>
      <div className="flex min-h-0 flex-1 flex-col p-4">
        {read.error && !busy ? (
          <Alert variant="destructive" className="max-w-xl self-center">
            <CircleAlert />
            <AlertTitle>Harness parts not loaded</AlertTitle>
            <AlertDescription className="flex items-center justify-between gap-3"><span className="truncate" title={read.error.message}>{read.error.message}</span><Button size="sm" variant="outline" onClick={() => void read.refresh()}><RefreshCw className="h-3.5 w-3.5" /> Retry</Button></AlertDescription>
          </Alert>
        ) : !read.data ? (
          <div className="flex min-h-64 flex-1 items-center justify-center text-muted-foreground" aria-label="Loading"><Loader2 className="h-4 w-4 animate-spin" /></div>
        ) : !parts.length ? (
          <div className="flex min-h-64 flex-col items-center justify-center gap-2 text-sm text-muted-foreground">
            <Cable className="size-6" aria-hidden />
            {query || filters.length ? "No matches" : "No harness parts"}
            {query || filters.length ? <Button size="sm" variant="outline" onClick={clear}><FilterX className="h-3.5 w-3.5" /> Clear filters</Button> : null}
          </div>
        ) : (
          <div className={cn("flex min-h-0 flex-1 flex-col border transition-opacity", busy && "opacity-60")} aria-busy={busy}>
            <div className="themed-scrollbar min-h-0 flex-1 overflow-auto">
              <div className="min-w-[1100px]">
                <div className="sticky top-0 z-10 grid gap-3 border-b bg-muted px-3 py-2 text-xs font-medium text-muted-foreground" style={{ gridTemplateColumns: GRID }}>
                  <span>Part</span><span>Type</span><span>Contact family</span><span>Wire</span><span>Details</span><span>Workflow</span><span>Updated</span>
                </div>
                {parts.map((part) => {
                  const cells = listCells(part);
                  const stage = part.workflowStage as WorkflowStage;
                  return (
                    <button key={part.componentId} type="button" onClick={() => onOpenPart(part.componentId)} style={{ gridTemplateColumns: GRID }}
                      className="grid h-14 w-full items-center gap-3 border-b px-3 text-left text-xs transition-colors hover:bg-muted/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring">
                      <span className="min-w-0"><span className="block truncate font-mono text-sm font-medium">{part.mpn || part.name}</span><span className="block truncate text-muted-foreground">{[part.manufacturer, part.description].filter(Boolean).join(" · ")}</span></span>
                      <span className="truncate">{harnessTypeLabel(part.type)}</span>
                      {[cells.family, cells.wire, cells.details].map((cell, i) => <span key={["family", "wire", "details"][i]} title={cell.text || undefined} className={cn("truncate tabular-nums", cell.missing && "text-warning-text")}>{cell.missing ?? cell.text}</span>)}
                      <span className="flex min-w-0"><Badge variant={WORKFLOW_BADGE_VARIANT[stage]} title={WORKFLOW_BADGE_TITLE[stage]}>{STAGES[stage]}</Badge></span>
                      <span className="truncate text-muted-foreground" title={part.createdBy}>{`v${part.revision} · ${formatDate(part.updatedAt)}`}</span>
                    </button>
                  );
                })}
              </div>
            </div>
            <LibraryPager label="Harness parts pagination" page={page} pages={read.data.pages} first={(page - 1) * PAGE_SIZE + 1} last={Math.min(page * PAGE_SIZE, total)} total={total} disabled={busy}
              onPage={(target) => update({ page: target > 1 ? String(target) : "" })} />
          </div>
        )}
      </div>
      {creating ? <HarnessPartDialog onOpenChange={setCreating} onSaved={(part) => { setCreating(false); onOpenPart(part.id); }} /> : null}
    </div>
  );
}
