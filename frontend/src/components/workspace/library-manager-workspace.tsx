import { lazy, Suspense, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { Cable, Cpu, Database, DownloadCloud, PackageCheck, Table2, type LucideIcon } from "lucide-react";

import { StudioTabsList, StudioTabsTrigger } from "@/components/ui/studio-tabs";
import { Tabs } from "@/components/ui/tabs";
import { systemsAvailable } from "@/lib/roles";
import type { User } from "@/types/auth";
import type { Project } from "@/types/project";
import { LibraryCatalogWorkspace } from "./library-catalog-workspace";

const LibraryBulkEditWorkspace = lazy(() => import("./library-bulk-edit-workspace").then((module) => ({ default: module.LibraryBulkEditWorkspace })));
const LibraryComponentWorkspace = lazy(() => import("./library-component-workspace").then((module) => ({ default: module.LibraryComponentWorkspace })));
const LibraryDevicesWorkspace = lazy(() => import("./library-devices-workspace").then((module) => ({ default: module.LibraryDevicesWorkspace })));
const LibraryHarnessPartsWorkspace = lazy(() => import("./library-harness-parts-workspace").then((module) => ({ default: module.LibraryHarnessPartsWorkspace })));
const LibraryImportCenter = lazy(() => import("./library-import-center").then((module) => ({ default: module.LibraryImportCenter })));
const LibraryReleaseQueue = lazy(() => import("./library-release-queue").then((module) => ({ default: module.LibraryReleaseQueue })));

type LibraryView = "catalog" | "devices" | "harness-parts" | "bulk-edit" | "imports" | "releases";

const VIEW_LABELS: Record<LibraryView, string> = {
  catalog: "Components",
  devices: "Devices",
  "harness-parts": "Harness parts",
  "bulk-edit": "Bulk Edit",
  imports: "Import Center",
  releases: "Release Queue",
};

const VIEWS: LibraryView[] = ["catalog", "devices", "harness-parts", "bulk-edit", "imports", "releases"];
const MOVED_TO_SUPPLY: Readonly<Record<string, string>> = { ending: "dashboard", review: "review", connectors: "sources" };

const VIEW_ICONS: Record<LibraryView, LucideIcon> = {
  catalog: Database,
  devices: Cpu,
  "harness-parts": Cable,
  "bulk-edit": Table2,
  imports: DownloadCloud,
  releases: PackageCheck,
};

export function LibraryManagerWorkspace({ user, projects }: { user: User | null; projects: Project[] }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const componentId = searchParams.get("component") || "";
  const requestedView = searchParams.get("libraryView") as LibraryView | null;
  // Ending Parts became notifications on the Supply Dashboard; Review and Connectors moved to Supply (Connectors as Sources). An old
  // address, or a sign-in started before the move, goes there keeping its result.
  const movedTo = MOVED_TO_SUPPLY[(requestedView as string | null) ?? ""];
  useEffect(() => {
    if (!movedTo) return;
    setSearchParams((current) => {
      const updated = new URLSearchParams(current);
      updated.delete("libraryView");
      updated.set("section", "supply");
      updated.set("supplyView", movedTo);
      return updated;
    }, { replace: true });
  }, [movedTo, setSearchParams]);
  // Devices and harness parts are for the System Builder.
  const views = VIEWS.filter((item) => (item !== "devices" && item !== "harness-parts") || systemsAvailable());
  const view: LibraryView = requestedView && views.includes(requestedView) ? requestedView : "catalog";

  const setView = (next: LibraryView) => {
    setSearchParams((current) => {
      const updated = new URLSearchParams(current);
      updated.set("section", "library-manager");
      updated.set("libraryView", next);
      updated.delete("component");
      updated.delete("componentTab");
      updated.delete("revision");
      updated.delete("compare");
      return updated;
    });
  };

  const openComponent = (id: string, tab = "overview", returnView: LibraryView = "catalog") => {
    setSearchParams((current) => {
      const updated = new URLSearchParams(current);
      updated.set("section", "library-manager");
      updated.set("libraryView", returnView);
      updated.set("component", id);
      updated.set("componentTab", tab);
      updated.delete("revision");
      updated.delete("compare");
      return updated;
    });
  };

  const closeComponent = () => {
    setSearchParams((current) => {
      const updated = new URLSearchParams(current);
      updated.delete("component");
      updated.delete("componentTab");
      updated.delete("revision");
      updated.delete("compare");
      updated.set("section", "library-manager");
      if (!updated.get("libraryView")) updated.set("libraryView", "catalog");
      return updated;
    });
  };

  if (componentId) {
    return <Suspense fallback={<div className="flex h-full items-center justify-center text-sm text-muted-foreground">Opening component workspace…</div>}><LibraryComponentWorkspace componentId={componentId} user={user} projects={projects} onBack={closeComponent} /></Suspense>;
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      <header className="flex h-11 shrink-0 items-center overflow-x-auto border-b bg-card px-2">
        {/* Manual activation, as in the studios: arrows move focus, a click or
            Enter selects. */}
        <Tabs value={view} activationMode="manual" className="shrink-0">
          <StudioTabsList aria-label="Library Manager sections">
            {views.map((item) => {
              const Icon = VIEW_ICONS[item];
              return (
                <StudioTabsTrigger
                  key={item}
                  value={item}
                  className="gap-1.5"
                  onClick={() => setView(item)}
                >
                  <Icon className="size-3.5" aria-hidden />
                  {VIEW_LABELS[item]}
                </StudioTabsTrigger>
              );
            })}
          </StudioTabsList>
        </Tabs>
      </header>
      <Suspense fallback={<div className="flex h-full items-center justify-center text-sm text-muted-foreground">Loading library workspace…</div>}>
      <div className="min-h-0 flex-1 overflow-hidden">
        {view === "catalog" && <LibraryCatalogWorkspace user={user} onOpenComponent={(id) => openComponent(id, "overview", "catalog")} />}
        {view === "devices" && <LibraryDevicesWorkspace user={user} onOpenDevice={(id, tab) => openComponent(id, tab, "devices")} />}
        {view === "harness-parts" && <LibraryHarnessPartsWorkspace user={user} onOpenPart={(id) => openComponent(id, "overview", "harness-parts")} />}
        {view === "bulk-edit" && <LibraryBulkEditWorkspace user={user} />}
        {view === "imports" && <LibraryImportCenter projects={projects} user={user} initialSessionId={searchParams.get("session") || undefined} />}
        {view === "releases" && <LibraryReleaseQueue onOpenComponent={(id) => openComponent(id, "review", "releases")} />}
      </div>
      </Suspense>
    </div>
  );
}
