import { AlertTriangle, ChevronDown, ChevronUp, Route, Spline, X } from "lucide-react";
import { useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import type { ViewConnection, ViewCorridor, ViewOccurrence } from "../api";

export interface RoutingQueueProps {
  connections: ViewConnection[];
  corridors: ViewCorridor[];
  occurrences: ViewOccurrence[];
  selected: string | null;
  canEdit: boolean;
  onSelect: (id: string) => void;
  onRouteLink: (connection: ViewConnection) => void;
  onClose?: () => void;
}

/**
 * 3D Routing Queue & Shared Corridors panel inside the 3D tab.
 * Anchored in the bottom-right corner clear of the top-right XYZ orientation gizmo.
 */
export function RoutingQueue({ connections, corridors, occurrences, selected, canEdit, onSelect, onRouteLink, onClose }: RoutingQueueProps) {
  const unrouted = connections.filter((c) => c.kind === "logical" && c.allocation?.status !== "routed");
  const [open, setOpen] = useState(true);
  if (unrouted.length === 0 && corridors.length === 0) return null;

  const names = new Map(occurrences.map((o) => [o.id, o.name]));
  const emcAlerts = corridors.filter((c) => Boolean(c.emcConflict)).length;
  const expanded = onClose ? true : open;

  return (
    <aside
      className="pointer-events-auto absolute bottom-3 right-3 z-30 w-80 overflow-hidden rounded-lg border bg-card/95 text-xs shadow-lg backdrop-blur-md"
      aria-label="3D Routing Queue"
    >
      <div className="flex items-center justify-between gap-2 px-3 py-2 font-medium">
        <span className="flex items-center gap-1.5">
          <Route className="h-3.5 w-3.5 text-sky-500" />
          <span>Routing Queue</span>
          {unrouted.length > 0 ? <Badge variant="secondary" className="h-4 px-1.5 text-[10px]">{unrouted.length}</Badge> : null}
          {emcAlerts > 0 ? <Badge variant="warning" className="h-4 px-1.5 text-[10px]">{`${emcAlerts} EMC`}</Badge> : null}
        </span>
        {onClose ? (
          <Button variant="ghost" size="icon-xs" aria-label="Close routing queue" onClick={onClose}>
            <X className="h-3.5 w-3.5" />
          </Button>
        ) : (
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-label={expanded ? "Collapse routing queue" : "Expand routing queue"}
            className="text-muted-foreground hover:text-foreground"
          >
            {expanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
          </button>
        )}
      </div>

      {expanded ? (
        <div className="max-h-72 divide-y overflow-y-auto border-t">
          {unrouted.length > 0 ? (
            <ul className="divide-y" aria-label="Unrouted logical links">
              {unrouted.map((c) => {
                const aLabel = `${names.get(c.a.occ) ?? c.a.occ}/${c.a.conn}`;
                const bLabel = `${names.get(c.b.occ) ?? c.b.occ}/${c.b.conn}`;
                const alloc = c.allocation;
                const title = c.requirements?.signalClass ? `${c.requirements.signalClass} (${c.id})` : c.id;
                return (
                  <li key={c.id} className={cn("flex items-center gap-2 px-2.5 py-2", selected === c.id && "bg-accent/60")}>
                    <button type="button" onClick={() => onSelect(c.id)} className="min-w-0 flex-1 text-left">
                      <div className="flex items-center gap-1.5">
                        <span className="truncate font-medium text-foreground">{title}</span>
                        <span className="shrink-0 font-mono text-[10px] text-muted-foreground">{`${c.pins.length}p`}</span>
                        {alloc?.estimatedOdMm ? (
                          <span className="shrink-0 font-mono text-[10px] text-muted-foreground">{`Ø${alloc.estimatedOdMm.toFixed(1)}`}</span>
                        ) : null}
                      </div>
                      <div className="truncate text-[10px] text-muted-foreground">{`${aLabel} ↔ ${bLabel}`}</div>
                    </button>
                    {canEdit ? (
                      <Button size="xs" variant="secondary" className="shrink-0 gap-1" onClick={() => onRouteLink(c)}>
                        <Spline className="h-3 w-3" />
                        Route
                      </Button>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          ) : null}

          {corridors.length > 0 ? (
            <div className="space-y-1.5 px-2.5 py-2" aria-label="Shared corridors">
              <div className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">Shared Corridors</div>
              {corridors.map((cor) => (
                <div key={cor.pathwayId} className="space-y-1 rounded border bg-background/60 px-2 py-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate font-medium text-foreground">{cor.name}</span>
                    <span className="shrink-0 font-mono text-[10px] text-muted-foreground">
                      {`${cor.bundleIds.length}b · Ø${cor.combinedOdMm.toFixed(1)}mm`}
                    </span>
                  </div>
                  {cor.emcConflict ? (
                    <div className="flex items-start gap-1 text-[10px] text-amber-600 dark:text-amber-400">
                      <AlertTriangle className="mt-0.5 h-3 w-3 shrink-0" />
                      <span>{cor.emcConflict}</span>
                    </div>
                  ) : cor.emcClasses.length > 0 ? (
                    <div className="text-[10px] text-muted-foreground">{`EMC: ${cor.emcClasses.join(", ")}`}</div>
                  ) : null}
                </div>
              ))}
            </div>
          ) : null}
        </div>
      ) : null}
    </aside>
  );
}
