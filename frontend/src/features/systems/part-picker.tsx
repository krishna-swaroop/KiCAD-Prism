import { useEffect, useMemo, useRef, useState } from "react";

import { Input } from "@/components/ui/input";
import { useServerState } from "@/lib/server-state";
import { cn } from "@/lib/utils";

import { listParts, type ViewConnector } from "./api";
import { focusSoon } from "./focus";
import { useRetry } from "./use-system";

const SHOWN = 50;

/** A board's connectors, then its other parts: picking one the board data did not call a connector makes it one here. */
export function PartPicker({ systemId, occ, connectors, at, size, onPick, onClose }: {
  systemId: string; occ: string; connectors: ViewConnector[]; at: { left: number; top: number }; size: { w: number; h: number };
  onPick: (reference: string) => void; onClose: () => void;
}) {
  // Include whether connectors have arrived so a picker opened while the board was reading refreshes as soon as it becomes ready.
  const parts = useServerState(["systems", "parts", systemId, occ, connectors.length > 0 ? "r" : "p"], (signal) => listParts(systemId, occ, signal), {
    keepPrevious: true,
  });
  const pending = parts.data?.status === "pending";
  const retryable = useMemo(() => (pending ? { status: "pending", retryAfterSeconds: null } : undefined), [pending]);
  useRetry(retryable, parts.refresh);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const needle = query.trim().toLowerCase();
  const known = useMemo(() => new Set(connectors.map((c) => c.name)), [connectors]);
  const all = useMemo(() => [
    ...connectors.map((c) => ({ reference: c.name, label: c.mpn ?? "", pins: c.pinCount })),
    ...(parts.data?.items ?? []).filter((p) => !known.has(p.reference)).map((p) => ({ reference: p.reference, label: p.mpn || p.value, pins: p.pins })),
  ].filter((p) => !needle || `${p.reference} ${p.label}`.toLowerCase().includes(needle)), [connectors, parts.data?.items, known, needle]);
  const hits = all.slice(0, SHOWN);
  const index = Math.min(active, Math.max(0, hits.length - 1));
  const row = useRef<HTMLLIElement>(null);
  useEffect(() => { row.current?.scrollIntoView({ block: "nearest" }); }, [index]);
  return (
    <div data-overlay className="absolute z-10 w-80 rounded-lg border bg-popover p-1.5 shadow-md"
      style={{ left: Math.max(8, Math.min(at.left, size.w - 328)), top: Math.max(8, Math.min(at.top, size.h - 320)) }}>
      <Input ref={focusSoon} className="h-7" aria-label="Part" placeholder="Reference or part number" value={query}
        onChange={(event) => { setQuery(event.target.value); setActive(0); }}
        onKeyDown={(event) => {
          if (event.key === "Escape") { event.stopPropagation(); onClose(); }
          if (event.key === "ArrowDown") { event.preventDefault(); setActive(Math.min(index + 1, hits.length - 1)); }
          if (event.key === "ArrowUp") { event.preventDefault(); setActive(Math.max(index - 1, 0)); }
          if (event.key === "Enter" && hits[index]) onPick(hits[index].reference);
        }} />
      <ul className="mt-1 max-h-64 overflow-y-auto" aria-label="Parts">
        {hits.map((part, i) => (
          <li key={part.reference} ref={i === index ? row : undefined}>
            <button type="button" onClick={() => onPick(part.reference)} onMouseEnter={() => setActive(i)}
              className={cn("flex w-full items-center gap-2 rounded px-2 py-1 text-left text-xs", i === index && "bg-accent")}>
              <span className={cn("w-12 shrink-0 font-mono", known.has(part.reference) && "font-semibold")}>{part.reference}</span>
              <span className="min-w-0 flex-1 truncate text-muted-foreground">{part.label}</span>
              <span className="shrink-0 tabular-nums">{part.pins}</span>
            </button>
          </li>
        ))}
        {all.length > SHOWN ? <li className="px-2 py-1 text-xs text-muted-foreground">{`${all.length - SHOWN} more`}</li> : null}
        {hits.length && parts.error ? <li className="px-2 py-1 text-xs text-destructive-text">{parts.error.message}</li> : null}
        {hits.length === 0 ? <li className="px-2 py-1 text-xs text-muted-foreground">{parts.loading ? "Loading…" : pending ? "Reading board…" : parts.error?.message ?? "No matches"}</li> : null}
      </ul>
    </div>
  );
}
