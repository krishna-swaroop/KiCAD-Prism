import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { CircleAlert, FilterX, Loader2, Plus, RefreshCw, Satellite, Search, X } from "lucide-react";
import { toast } from "sonner";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PermissionHint } from "@/components/ui/permission-hint";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { WORKFLOW_BADGE_TITLE, WORKFLOW_BADGE_VARIANT } from "@/lib/catalog-badges";
import { canWriteCatalog } from "@/lib/roles";
import { useServerState } from "@/lib/server-state";
import { cn } from "@/lib/utils";
import type { User } from "@/types/auth";
import type { CatalogComponent, WorkflowStage } from "@/types/catalog";

import { createDevice, listComponents } from "./catalog-client";
import { formatDate } from "./library-component-chrome";
import { connectorsOf, missing } from "./library-device-record";
import { LibraryPager } from "./library-pager";

const PAGE_SIZE = 50;
const STAGES: Record<WorkflowStage, string> = { open: "Open", in_progress: "In progress", qa_review: "QA review", done: "Approved", released: "Released", archived: "Archived" };
const GRID = "minmax(200px,2.4fr) minmax(140px,1.4fr) minmax(140px,1.4fr) minmax(120px,1fr) 120px minmax(150px,1.3fr)";

const EMPTY = { manufacturer: "", mpn: "", name: "", description: "", datasheet_url: "" };

function NewDeviceDialog({ onOpenChange, onCreated }: { onOpenChange: (open: boolean) => void; onCreated: (device: CatalogComponent) => void }) {
  const [form, setForm] = useState(EMPTY);
  const [busy, setBusy] = useState(false);
  const ready = Boolean(form.manufacturer.trim() && form.mpn.trim() && form.description.trim());
  const field = (key: keyof typeof EMPTY, label: string, placeholder: string) => (
    <div className="space-y-2">
      <Label htmlFor={`device-${key}`}>{label}</Label>
      <Input id={`device-${key}`} autoFocus={key === "manufacturer"} value={form[key]} placeholder={placeholder} onChange={(event) => setForm({ ...form, [key]: event.target.value })} />
    </div>
  );
  const create = async () => {
    setBusy(true);
    try {
      onCreated(await createDevice(Object.fromEntries(Object.entries(form).map(([key, value]) => [key, value.trim()]))));
    } catch (failure) {
      toast.error(failure instanceof Error ? failure.message : "Could not create the device");
      setBusy(false);
    }
  };
  return (
    <Dialog open onOpenChange={(open) => { if (!busy) onOpenChange(open); }}>
      <DialogContent aria-describedby={undefined} className="sm:max-w-xl">
        <DialogHeader><DialogTitle>New device</DialogTitle></DialogHeader>
        <form id="new-device" className="grid gap-4 sm:grid-cols-2" onSubmit={(event) => { event.preventDefault(); if (ready && !busy) void create(); }}>
          {field("manufacturer", "Manufacturer *", "")}
          {field("mpn", "Part number *", "")}
          {field("name", "Name", "Reaction wheel")}
          {field("datasheet_url", "ICD link", "https://…")}
          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="device-description">Description *</Label>
            <Textarea id="device-description" rows={2} value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} />
          </div>
        </form>
        <DialogFooter>
          <Button variant="outline" disabled={busy} onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button type="submit" form="new-device" disabled={!ready || busy}>{busy ? <Loader2 className="animate-spin" /> : <Plus />} Create</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** Bought-out devices: units known by their maker's ICD rather than a symbol and footprint. */
export function LibraryDevicesWorkspace({ user, onOpenDevice }: { user: User | null; onOpenDevice: (id: string, tab?: string) => void }) {
  const [params, setParams] = useSearchParams();
  const query = params.get("deviceQ") ?? "";
  const stage = params.get("deviceWorkflow") as WorkflowStage | null;
  const page = Math.max(1, Number.parseInt(params.get("devicePage") ?? "1", 10) || 1);
  const [typed, setTyped] = useState(query);
  const [creating, setCreating] = useState(false);
  const canCreate = canWriteCatalog(user?.role);

  const update = (values: Record<string, string | null>, replace = false) => setParams((now) => {
    const next = new URLSearchParams(now);
    for (const [key, value] of Object.entries(values)) if (value) next.set(key, value); else next.delete(key);
    return next;
  }, { replace });
  useEffect(() => setTyped(query), [query]);
  useEffect(() => {
    if (typed.trim() === query) return undefined;
    const timer = window.setTimeout(() => setParams((now) => {
      const next = new URLSearchParams(now);
      if (typed.trim()) next.set("deviceQ", typed.trim()); else next.delete("deviceQ");
      next.delete("devicePage");
      return next;
    }, { replace: true }), 250);
    return () => window.clearTimeout(timer);
  }, [typed, query, setParams]);

  const asked = new URLSearchParams({ kind: "device", page: String(page), page_size: String(PAGE_SIZE), sort_by: "updated_at", sort_dir: "desc", ...(query ? { q: query } : {}), ...(stage ? { workflow_stage: stage } : {}) }).toString();
  const read = useServerState(["catalog", "devices", asked], (signal) => listComponents(new URLSearchParams(asked), signal), { keepPrevious: true });
  const devices = read.data?.items ?? [];
  const total = read.data?.total ?? 0;
  const busy = read.loading || read.fetching;
  const filtered = Boolean(query || stage);

  return (
    <div className="flex h-full min-h-0 flex-col bg-background">
      <header className="flex shrink-0 flex-wrap items-center gap-2 border-b bg-card px-3 py-2">
        <div className="relative min-w-48 flex-1 lg:max-w-sm">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input data-shortcut-search aria-label="Search devices" value={typed} onChange={(event) => setTyped(event.target.value)} placeholder="Search" className="h-8 pl-8 pr-8 text-xs" />
          {typed ? <Button size="icon-sm" variant="ghost" aria-label="Clear search" title="Clear" className="absolute right-0.5 top-0" onClick={() => setTyped("")}><X className="h-3.5 w-3.5" /></Button> : null}
        </div>
        <Select value={stage ?? "all"} onValueChange={(value) => update({ deviceWorkflow: value === "all" ? null : value, devicePage: null })}>
          <SelectTrigger size="sm" aria-label="Filter by workflow"><SelectValue /></SelectTrigger>
          <SelectContent><SelectItem value="all">Any workflow</SelectItem>{Object.entries(STAGES).map(([value, label]) => <SelectItem key={value} value={value}>{label}</SelectItem>)}</SelectContent>
        </Select>
        <div className="ml-auto flex items-center gap-1.5">
          <Button size="icon-sm" variant="outline" aria-label="Refresh devices" title="Refresh" disabled={busy} onClick={() => void read.refresh()}><RefreshCw className={cn("h-3.5 w-3.5", busy && "animate-spin")} /></Button>
          <PermissionHint blocked={!canCreate} action="create devices" allowedRoles={["designer", "admin"]}>
            <Button size="sm" disabled={!canCreate} onClick={() => setCreating(true)}><Plus className="h-3.5 w-3.5" /> New</Button>
          </PermissionHint>
        </div>
      </header>
      <div className="flex min-h-0 flex-1 flex-col p-4">
        {read.error && !busy ? (
          <Alert variant="destructive" className="max-w-xl self-center">
            <CircleAlert />
            <AlertTitle>Devices not loaded</AlertTitle>
            <AlertDescription className="flex items-center justify-between gap-3"><span className="truncate" title={read.error.message}>{read.error.message}</span><Button size="sm" variant="outline" onClick={() => void read.refresh()}><RefreshCw className="h-3.5 w-3.5" /> Retry</Button></AlertDescription>
          </Alert>
        ) : !read.data ? (
          <div className="flex min-h-64 flex-1 items-center justify-center text-muted-foreground" aria-label="Loading"><Loader2 className="h-4 w-4 animate-spin" /></div>
        ) : !devices.length ? (
          <div className="flex min-h-64 flex-col items-center justify-center gap-2 text-sm text-muted-foreground">
            <Satellite className="size-6" aria-hidden />
            {filtered ? "No matches" : "No devices"}
            {filtered ? <Button size="sm" variant="outline" onClick={() => { setTyped(""); update({ deviceQ: null, deviceWorkflow: null, devicePage: null }); }}><FilterX className="h-3.5 w-3.5" /> Clear filters</Button> : null}
          </div>
        ) : (
          <div className={cn("flex min-h-0 flex-1 flex-col border transition-opacity", busy && "opacity-60")} aria-busy={busy}>
            <div className="themed-scrollbar min-h-0 flex-1 overflow-auto">
              <div className="min-w-[900px]">
                <div className="sticky top-0 z-10 grid gap-3 border-b bg-muted px-3 py-2 text-xs font-medium text-muted-foreground" style={{ gridTemplateColumns: GRID }}>
                  <span>Device</span><span>Manufacturer</span><span>Part number</span><span>Connectors</span><span>Workflow</span><span>Updated</span>
                </div>
                {devices.map((device) => {
                  const connectors = connectorsOf(device);
                  const lacks = connectors.length ? connectors.flatMap(missing)[0] : "No connectors";
                  return (
                    <button key={device.id} type="button" onClick={() => onOpenDevice(device.id)} style={{ gridTemplateColumns: GRID }}
                      className="grid h-14 w-full items-center gap-3 border-b px-3 text-left text-xs transition-colors hover:bg-muted/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring">
                      <span className="min-w-0"><span className="block truncate text-sm font-medium">{device.name}</span><span className="block truncate text-muted-foreground">{device.description}</span></span>
                      <span className="truncate">{device.manufacturer}</span>
                      <span className="truncate font-mono">{device.mpn}</span>
                      <span className="min-w-0">{connectors.length ? <span className="block tabular-nums">{connectors.length}</span> : null}{lacks ? <span className="block truncate text-warning-text">{lacks}</span> : null}</span>
                      <span className="flex min-w-0"><Badge variant={WORKFLOW_BADGE_VARIANT[device.workflow_stage]} title={WORKFLOW_BADGE_TITLE[device.workflow_stage]}>{STAGES[device.workflow_stage]}</Badge></span>
                      <span className="truncate text-muted-foreground" title={device.created_by}>{`v${device.revision} · ${formatDate(device.revision_updated_at)}`}</span>
                    </button>
                  );
                })}
              </div>
            </div>
            <LibraryPager label="Devices pagination" page={page} pages={read.data.pages} first={(page - 1) * PAGE_SIZE + 1} last={Math.min(page * PAGE_SIZE, total)} total={total} disabled={busy}
              onPage={(target) => update({ devicePage: target > 1 ? String(target) : null })} />
          </div>
        )}
      </div>
      {creating ? <NewDeviceDialog onOpenChange={setCreating} onCreated={(device) => { setCreating(false); onOpenDevice(device.id, "connectors"); }} /> : null}
    </div>
  );
}
