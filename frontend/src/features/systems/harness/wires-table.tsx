import { ArrowDown, ArrowUp, Search, TriangleAlert, X } from "lucide-react";
import { useState } from "react";

import { Input } from "@/components/ui/input";
import type { ViewHarness } from "../api";
import { connRows, sortRows, type ConnColumn, type ConnRow, type ConnSort, type Endpoint } from "./connections";
import { TD, TH, mm } from "./table-cells";
import { WireChip } from "./wire-chip";
import { adds, toggleWire, wiresOf } from "./multi";

function Conductor({ row }: { row: ConnRow }) {
  const base = row.colour?.base ?? null;
  return (
    <span className="flex items-center gap-2">
      <WireChip base={base} stripe={row.colour?.stripe} />
      <span className="rounded border px-1 font-mono text-xs">{row.ref}</span>
      <span className="capitalize">{row.colour ? (row.colour.stripe ? `${row.colour.base}/${row.colour.stripe}` : row.colour.base) : "—"}</span>
      <span className="text-muted-foreground">{row.awg ? `${row.awg} AWG` : ""}</span>
    </span>
  );
}

function End({ at }: { at: Endpoint }) {
  return (
    <span title={at.title}>
      <span className="font-mono">{at.label}</span>
      {at.signal ? <span className="text-muted-foreground">{` (${at.signal})`}</span> : null}
    </span>
  );
}

const COLUMNS: [ConnColumn, string][] = [
  ["conductor", "Conductor"], ["part", "Part"], ["from", "From"], ["to", "To"], ["cable", "Cable"],
  ["group", "Group"], ["net", "Net"], ["length", "Length"],
];

function rowMatches(row: ConnRow, needle: string): boolean {
  const parts = [
    row.ref, row.part ?? "", row.from.label, row.from.signal, row.to.label, row.to.signal,
    row.cable, row.group, row.net ?? "", row.colour?.base ?? "", row.colour?.stripe ?? "",
    row.awg ? `${row.awg} awg` : "",
  ];
  return parts.some((p) => p.toLowerCase().includes(needle));
}

/** The Connections view: the wiring table, one row per wire, filterable, multi-selectable, sortable by any column. */
export function WiresTable({ shown, selected, onSelect }: {
  shown: ViewHarness; selected: string | null; onSelect: (item: string | null) => void;
}) {
  const picked = new Set(wiresOf(selected, shown.wires));
  const [sort, setSort] = useState<ConnSort>({ column: "id", descending: false });
  const [filter, setFilter] = useState("");
  const needle = filter.trim().toLowerCase();
  const allRows = sortRows(connRows(shown), sort);
  const rows = needle ? allRows.filter((row) => rowMatches(row, needle)) : allRows;
  const allVisiblePicked = rows.length > 0 && rows.every((r) => picked.has(r.id));
  const toggleAllVisible = () => {
    if (allVisiblePicked) {
      const remaining = [...picked].filter((id) => !rows.some((r) => r.id === id));
      onSelect(remaining.length ? remaining.join("+") : null);
    } else {
      const combined = new Set([...picked, ...rows.map((r) => r.id)]);
      onSelect([...combined].join("+"));
    }
  };
  const Arrow = sort.descending ? ArrowDown : ArrowUp;
  return (
    <div className="flex min-h-full flex-col">
      <div className="flex shrink-0 items-center gap-2 border-b bg-card px-3 py-1.5">
        <div className="relative flex-1 max-w-xs">
          <Search className="pointer-events-none absolute left-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input value={filter} onChange={(event) => setFilter(event.target.value)}
            placeholder="Filter wires, signals, cavities, cables…" aria-label="Filter wires"
            className="h-7 pl-7 pr-7 text-xs" />
          {filter ? (
            <button type="button" aria-label="Clear filter" onClick={() => setFilter("")}
              className="absolute right-1.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
              <X className="h-3.5 w-3.5" />
            </button>
          ) : null}
        </div>
        <span className="text-xs text-muted-foreground tabular-nums">
          {needle ? `${rows.length} of ${allRows.length} wires` : `${allRows.length} wire${allRows.length === 1 ? "" : "s"}`}
        </span>
        {picked.size > 1 ? (
          <span className="ml-auto text-xs font-medium text-foreground">{`${picked.size} selected for batch edit`}</span>
        ) : null}
      </div>
      <table className="w-full text-sm">
        <thead className="sticky top-0 z-10 bg-card"><tr className="border-b">
          <th className={`${TH} w-8`}>
            <input type="checkbox" aria-label="Select all wires" checked={allVisiblePicked}
              onChange={toggleAllVisible} className="h-3.5 w-3.5 rounded border-input accent-primary" />
          </th>
          {COLUMNS.map(([column, label]) => (
            <th key={column} className={column === "length" ? `${TH} text-right` : TH}
              aria-sort={sort.column === column ? (sort.descending ? "descending" : "ascending") : undefined}>
              <button type="button" className="inline-flex items-center gap-1 hover:text-foreground"
                onClick={() => setSort({ column, descending: sort.column === column && !sort.descending })}>
                {label}
                {sort.column === column ? <Arrow className="h-3 w-3" /> : null}
              </button>
            </th>
          ))}
        </tr></thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id} aria-selected={picked.has(row.id)} className="border-b hover:bg-accent/60 aria-selected:bg-accent">
              <td className={TD}>
                <input type="checkbox" aria-label={`Select ${row.ref}`} checked={picked.has(row.id)}
                  onChange={() => onSelect(toggleWire(selected, row.id, shown.wires))}
                  className="h-3.5 w-3.5 rounded border-input accent-primary" />
              </td>
              <td className={TD}>
                <button type="button" className="hover:underline"
                  onClick={(event) => onSelect(adds(event) ? toggleWire(selected, row.id, shown.wires) : row.id)}>
                  <Conductor row={row} />
                </button>
              </td>
              <td className={`${TD} font-mono`}>{row.part ?? ""}</td>
              <td className={TD}><End at={row.from} /></td>
              <td className={TD}><End at={row.to} /></td>
              <td className={`${TD} font-mono`} title={row.twisted.join(" ") || undefined}>{row.cable}</td>
              <td className={TD}>{row.group}</td>
              <td className={`${TD} font-mono`}>
                <span className="inline-flex items-center gap-1.5">
                  {row.net ?? "—"}
                  {row.mismatch ? <span title={row.mismatch}><TriangleAlert className="h-3.5 w-3.5 text-warning" aria-label={row.mismatch} /></span> : null}
                </span>
              </td>
              <td className={`${TD} text-right font-mono`}>{row.lengthMm === null ? "—" : `${mm(row.lengthMm)} mm`}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
