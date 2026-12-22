import { useDeferredValue, useState } from "react";
import { Network } from "lucide-react";

import { useServerState } from "@/lib/server-state";

import { searchNets, type TraceStart } from "./api";
import { SearchPalette } from "./search-palette";

interface NetPaletteProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  systemId: string;
  etag: string;
  onPick: (start: TraceStart) => void;
}

/** Find net (Cmd+F): a net by its name on any board, or by a connector and pin. */
export function NetPalette({ open, onOpenChange, systemId, etag, onPick }: NetPaletteProps) {
  const [query, setQuery] = useState("");
  const q = useDeferredValue(query.trim());
  const { data, error, placeholder } = useServerState(
    open && q ? ["systems", "nets", systemId, etag, q] : null,
    (signal) => searchNets(systemId, q, signal),
    { keepPrevious: true },
  );
  const nets = q ? data?.nets ?? [] : [];
  const status = !q || !data || placeholder ? null
    : nets.length === 0 ? (data.status === "pending" ? "Reading boards" : "No matches")
      : null;
  return (
    <SearchPalette title="Find net" placeholder="Net, or connector and pin…" open={open} onOpenChange={onOpenChange}
      query={query} onQuery={setQuery} onPick={onPick} stale={query.trim() !== q || placeholder || (q !== "" && !data && !error)} error={error?.message} status={status}
      groups={[{
        key: "nets", icon: Network, title: data && q && data.total > nets.length ? `${nets.length} of ${data.total}` : undefined,
        rows: nets.map((net) => ({
          key: JSON.stringify(net.start),
          name: (
            <>
              <span className="font-mono">{net.label}</span>
              <span className="ml-2 text-xs text-muted-foreground">{[net.board.join(" › "), ...net.names].join(" · ")}</span>
            </>
          ),
          detail: net.boards === 1 ? "1 board" : `${net.boards} boards`,
          value: net.start,
        })),
      }]} />
  );
}
