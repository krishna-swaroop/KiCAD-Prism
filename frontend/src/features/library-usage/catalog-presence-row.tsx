import { LibraryBig, LoaderCircle } from "lucide-react";
import { Link } from "react-router-dom";

import { Button } from "@/components/ui/button";
import { DesignDataPendingError } from "@/lib/api";
import { useServerState } from "@/lib/server-state";

import { AssetTicks, missingAssets } from "./asset-ticks";
import { catalogPresenceKey, getCatalogPresence, libraryComponentHref, type CatalogComponentSummary } from "./library-usage-api";

/**
 * Issue #157: whether the part picked in a viewer is in the component library, and which of
 * its symbol, footprint and 3D model the library has. A missing part or a missing asset can be
 * proposed; the proposal goes to Import Center for review like any other import.
 */
export function CatalogPresenceRow({
  projectId,
  commit,
  reference,
  canPropose,
  proposing,
  onPropose,
}: {
  projectId: string;
  commit: string | null;
  reference: string;
  canPropose: boolean;
  proposing: boolean;
  onPropose: () => void;
}) {
  const presence = useServerState(
    reference ? catalogPresenceKey(projectId, commit, reference) : null,
    (signal) => getCatalogPresence(projectId, commit, [reference], signal),
  );
  const item = presence.data?.items.find((entry) => entry.reference === reference);
  const pending = presence.loading || presence.error instanceof DesignDataPendingError;

  return (
    <div className="border-b py-2 last:border-b-0" data-testid="catalog-presence-row">
      <div className="flex items-center justify-between gap-2.5">
        <span className="flex min-w-0 items-center gap-2 text-sm">
          <LibraryBig className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
          <span className="font-medium">Library</span>
        </span>
        {pending ? (
          <LoaderCircle className="h-3.5 w-3.5 animate-spin text-muted-foreground" role="status" aria-label="Looking up" />
        ) : presence.error ? (
          <span className="text-xs text-muted-foreground" title={presence.error.message}>Lookup failed</span>
        ) : item?.component ? (
          <ComponentActions component={item.component} canPropose={canPropose} proposing={proposing} onPropose={onPropose} />
        ) : (
          <span className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground">Not in library</span>
            {canPropose ? (
              <ProposeButton label="Propose part" proposing={proposing} onPropose={onPropose} />
            ) : null}
          </span>
        )}
      </div>
      {!pending && item?.component ? <ComponentDetail component={item.component} /> : null}
    </div>
  );
}

function ComponentActions({ component, canPropose, proposing, onPropose }: {
  component: CatalogComponentSummary;
  canPropose: boolean;
  proposing: boolean;
  onPropose: () => void;
}) {
  if (!component.active) return <span className="text-xs text-destructive">Retired</span>;
  if (canPropose && missingAssets(component.assets).length > 0) {
    return <ProposeButton label="Propose missing" proposing={proposing} onPropose={onPropose} />;
  }
  return (
    <Button asChild size="sm" variant="outline">
      <Link to={libraryComponentHref(component.componentId)}>Open</Link>
    </Button>
  );
}

/** `v3`, `v3 · v4 in draft`, or `v4 in draft` for a part that never released. */
function versionText(component: CatalogComponentSummary): string {
  const released = component.releasedVersion != null ? `v${component.releasedVersion}` : "";
  const draft = component.draftVersion != null ? `v${component.draftVersion} in draft` : "";
  return [released, draft].filter(Boolean).join(" · ");
}

function ComponentDetail({ component }: { component: CatalogComponentSummary }) {
  const title = [component.name, component.manufacturer, component.mpn].filter(Boolean).join(" · ");
  const version = versionText(component);
  return (
    <div className="mt-1 flex items-center justify-between gap-3 pl-6">
      <div className="min-w-0">
        <Link
          to={libraryComponentHref(component.componentId)}
          className="block truncate text-sm hover:underline"
          title={title}
        >
          {component.name || component.mpn || component.componentId}
        </Link>
        {version ? <div className="text-xs tabular-nums text-muted-foreground">{version}</div> : null}
      </div>
      <AssetTicks assets={component.assets} className="shrink-0" />
    </div>
  );
}

function ProposeButton({ label, proposing, onPropose }: { label: string; proposing: boolean; onPropose: () => void }) {
  return (
    <Button size="sm" variant="outline" onClick={onPropose} disabled={proposing}>
      {proposing ? <LoaderCircle className="mr-1.5 h-3.5 w-3.5 animate-spin" aria-hidden /> : null}
      {label}
    </Button>
  );
}
