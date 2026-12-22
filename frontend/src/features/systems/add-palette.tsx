import { useDeferredValue, useState } from "react";
import { Box, CircuitBoard, Cpu } from "lucide-react";

import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useServerState } from "@/lib/server-state";
import { cn } from "@/lib/utils";

import { searchAddables, type OccurrenceKind, type SystemAddable } from "./api";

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

/** Add (A): boards, devices and packages in one search. */
export function AddPalette({ open, onOpenChange, systemId, onPick }: AddPaletteProps) {
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const deferred = useDeferredValue(query.trim());
  const { data, error } = useServerState(
    open ? ["systems", "addables", systemId, deferred] : null,
    (signal) => searchAddables(deferred, systemId, signal),
    { keepPrevious: true },
  );
  const items = data?.items ?? [];
  const orderedPickable = GROUPS.flatMap(({ kind }) => items.filter((item) => item.kind === kind && item.source));
  const safeIndex = orderedPickable.length ? Math.min(activeIndex, orderedPickable.length - 1) : 0;
  const activeItem = orderedPickable[safeIndex];

  const pick = (item: SystemAddable) => {
    onOpenChange(false);
    setQuery("");
    setActiveIndex(0);
    onPick(item);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="top-[12vh] translate-y-0 gap-0 p-0 sm:max-w-lg [&>button]:right-6 [&>button]:top-[22px]" aria-describedby={undefined}>
        <DialogTitle className="sr-only">Add</DialogTitle>
        <div className="border-b p-3">
          <Input
            autoFocus
            className="pr-9"
            aria-label="Search"
            placeholder="Search boards, devices, packages…"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setActiveIndex(0);
            }}
            onKeyDown={(event) => {
              if (event.key === "ArrowDown" && orderedPickable.length) {
                event.preventDefault();
                setActiveIndex((i) => (i + 1) % orderedPickable.length);
              } else if (event.key === "ArrowUp" && orderedPickable.length) {
                event.preventDefault();
                setActiveIndex((i) => (i - 1 + orderedPickable.length) % orderedPickable.length);
              } else if (event.key === "Enter" && activeItem) {
                event.preventDefault();
                pick(activeItem);
              }
            }}
          />
        </div>
        <div className="max-h-[60vh] overflow-y-auto p-2" role="listbox" aria-label="Addables">
          {error && !data ? <p className="p-2 text-sm text-destructive">{error.message}</p> : null}
          {data && items.length === 0 ? <p className="p-4 text-center text-sm text-muted-foreground">No matches</p> : null}
          {GROUPS.map(({ kind, title, icon: Icon }) => {
            const rows = items.filter((item) => item.kind === kind);
            if (rows.length === 0) return null;
            return (
              <div key={kind} className="py-1">
                <div className="px-2 py-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">{title}</div>
                {rows.map((item) => {
                  const pickIdx = orderedPickable.indexOf(item);
                  const isActive = pickIdx >= 0 && pickIdx === safeIndex;
                  return (
                    <button
                      key={`${kind}:${JSON.stringify(item.source)}:${item.name}`}
                      type="button"
                      role="option"
                      aria-selected={isActive}
                      disabled={!item.source}
                      onMouseEnter={() => { if (pickIdx >= 0) setActiveIndex(pickIdx); }}
                      onClick={() => pick(item)}
                      className={cn(
                        "flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm hover:bg-accent focus-visible:bg-accent focus-visible:outline-none disabled:opacity-50 disabled:hover:bg-transparent",
                        isActive && "bg-accent",
                      )}
                    >
                      <Icon className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
                      <span className="min-w-0 flex-1 truncate">{item.name}</span>
                      <span className="shrink-0 truncate font-mono text-xs text-muted-foreground">{item.detail ?? "—"}</span>
                    </button>
                  );
                })}
              </div>
            );
          })}
        </div>
      </DialogContent>
    </Dialog>
  );
}
