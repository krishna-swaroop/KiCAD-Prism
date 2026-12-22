import { Waypoints } from "lucide-react";
import { useNavigate } from "react-router-dom";

import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { systemsAvailable } from "@/lib/roles";
import { useServerState } from "@/lib/server-state";

import { listPlacements, type SystemPlacement } from "./api";
import { withTrace } from "./trace";

/** From a board's own viewer: follow a net in the systems the board is placed in. Absent when it is in none. */
export function TraceInSystem({ projectId, net }: { projectId: string; net: string }) {
  const navigate = useNavigate();
  const { data } = useServerState(
    systemsAvailable() ? ["systems", "placements", projectId] : null, (signal) => listPlacements(projectId, signal), { retainMs: 60_000 },
  );
  const places = data?.items ?? [];
  if (places.length === 0) return null;
  const open = (place: SystemPlacement) => navigate(
    `/system/${encodeURIComponent(place.systemId)}?${withTrace(new URLSearchParams(), { start: { at: place.at, net }, through: [] })}`);
  const button = (
    <Button type="button" variant="outline" size="sm" className="h-6 px-2 text-xs" onClick={places.length === 1 ? () => open(places[0]) : undefined}>
      <Waypoints className="size-3" aria-hidden /> Trace in system
    </Button>
  );
  if (places.length === 1) return button;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>{button}</DropdownMenuTrigger>
      <DropdownMenuContent align="start">
        {places.map((place) => (
          <DropdownMenuItem key={`${place.systemId}/${place.at}`} onSelect={() => open(place)}>
            {[place.system, ...place.path].join(" › ")}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
