import { useDeferredValue, useState } from "react";
import { Box, CircuitBoard, Cpu } from "lucide-react";

import { useServerState } from "@/lib/server-state";

import { searchAddables, type OccurrenceKind, type SystemAddable } from "./api";
import { SearchPalette } from "./search-palette";

const GROUPS: { kind: OccurrenceKind; title: string; icon: typeof Box }[] = [
  { kind: "board", title: "Boards", icon: CircuitBoard },
  { kind: "device", title: "Devices", icon: Cpu },
  { kind: "package", title: "Packages", icon: Box },
];

interface AddPaletteProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  systemId: string;
  onPick: (item: SystemAddable) => void;
}

/** The server answers with at most this many of a kind. */
const MOST = 20;

/** Add (A): boards, devices and packages in one search. */
export function AddPalette({ open, onOpenChange, systemId, onPick }: AddPaletteProps) {
  const [query, setQuery] = useState("");
  const deferred = useDeferredValue(query.trim());
  const { data, error, placeholder } = useServerState(
    open ? ["systems", "addables", systemId, deferred] : null,
    (signal) => searchAddables(deferred, systemId, signal),
    { keepPrevious: true },
  );
  const items = data?.items ?? [];
  return (
    <SearchPalette title="Add" placeholder="Search boards, devices, packages…" open={open} onOpenChange={onOpenChange}
      query={query} onQuery={setQuery} onPick={onPick} stale={query.trim() !== deferred || placeholder || (!data && !error)} error={data ? undefined : error?.message}
      status={data && items.length === 0 ? "No matches" : null}
      groups={GROUPS.map(({ kind, title, icon }) => ({
        key: kind, title: items.filter((item) => item.kind === kind).length >= MOST ? `${title} · first ${MOST}` : title, icon,
        rows: items.filter((item) => item.kind === kind).map((item) => ({
          key: `${JSON.stringify(item.source)}:${item.name}`, name: item.name, detail: item.detail ?? (item.source ? "—" : "No commits"), value: item, disabled: !item.source,
        })),
      }))} />
  );
}
