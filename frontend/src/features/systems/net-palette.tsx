import { useDeferredValue, useMemo, useState } from "react";
import { Box, Cable, CircuitBoard, Cpu, Link2, Network, Plug, Spline, Unplug, type LucideIcon } from "lucide-react";

import { useServerState } from "@/lib/server-state";

import { searchNets, type SystemDocument, type SystemView, type TraceStart } from "./api";
import { findPlaces, type Place } from "./find-places";
import { SearchPalette } from "./search-palette";

const ICONS: Record<Place["kind"], LucideIcon> = {
  Board: CircuitBoard, Device: Cpu, Package: Box, Mate: Unplug, Link: Link2, Harness: Cable, Connector: Plug, "Patch connector": Unplug, Bundle: Spline,
};

/** Shown at once; typing more narrows the rest. */
const PLACES = 8;

interface NetPaletteProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  systemId: string;
  etag: string;
  document: SystemDocument;
  view: SystemView;
  onPick: (start: TraceStart) => void;
  /** Go to a connector or bundle. */
  onShow: (id: string) => void;
}

/** Find (Cmd+F): a net by its name on any board, by a connector and pin or by a wire's number; or a connector or bundle. */
export function NetPalette({ open, onOpenChange, systemId, etag, document, view, onPick, onShow }: NetPaletteProps) {
  const [query, setQuery] = useState("");
  const q = useDeferredValue(query.trim());
  const { data, error, placeholder } = useServerState(
    open && q ? ["systems", "nets", systemId, etag, q] : null,
    (signal) => searchNets(systemId, q, signal),
    { keepPrevious: true },
  );
  const found = useMemo(() => (open && q ? findPlaces(document, view, q) : []), [open, document, view, q]);
  const places = found.slice(0, PLACES);
  const nets = q ? data?.nets ?? [] : [];
  const status = !q ? null
    : !data || placeholder ? (places.length + nets.length || error ? null : "Searching")
    : nets.length + places.length === 0 ? (data.status === "pending" ? "Reading boards" : "No matches")
      : null;
  const name = (title: string, about: string[]) => (
    <>
      <span className="font-mono">{title}</span>
      <span className="ml-2 text-xs text-muted-foreground">{about.filter(Boolean).join(" · ")}</span>
    </>
  );
  return (
    <SearchPalette<TraceStart | string> title="Find" placeholder="Net, connector, pin or wire…" open={open} onOpenChange={onOpenChange}
      query={query} onQuery={setQuery} onPick={(to) => (typeof to === "string" ? onShow(to) : onPick(to))} stale={query.trim() !== q || placeholder || (q !== "" && !data && !error)} error={error?.message} status={status}
      groups={[{
        key: "places", icon: Plug, title: found.length > places.length ? `${places.length} of ${found.length}` : undefined,
        rows: places.map((p) => ({ key: p.id, name: name(p.label, [p.about]), detail: p.kind, value: p.id, icon: ICONS[p.kind] })),
      }, {
        key: "nets", icon: Network, title: data && q && data.total > nets.length ? `${nets.length} of ${data.total}` : undefined,
        rows: nets.map((net) => ({
          key: JSON.stringify(net.start), name: name(net.label, [net.board.join(" › "), ...net.names]),
          detail: !net.boards ? "Device" : net.boards === 1 ? "1 board" : `${net.boards} boards`, value: net.start,
        })),
      }]} />
  );
}
